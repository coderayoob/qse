<?php
header("Content-Type: application/json");
require "db.php";

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'OPTIONS') {
    // Handle preflight request
    http_response_code(200);
    exit();
}

function getProjectData($conn, $projectId) {
    $stmt = $conn->prepare("SELECT * FROM Projects WHERE Id = ?");
    $stmt->bind_param("s", $projectId);
    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();

    if (!$row) {
        return null;
    }

    // Use prepared statements to prevent SQL injection
    // --- Variations ---
    $variations = [];
    $vstmt = $conn->prepare("SELECT * FROM ProjectVariations WHERE ProjectId = ?");
    $vstmt->bind_param("s", $projectId);
    $vstmt->execute();
    $vres = $vstmt->get_result();
    if($vres){
        while($v = $vres->fetch_assoc()){
            $variations[] = [
                "id" => $v["Id"],
                "project_id" => $v["ProjectId"],
                "description" => $v["Description"],
                "amount" => (float)$v["Amount"],
                "date" => $v["Date"],
                "status" => $v["Status"],
                "type" => $v["Type"],
                "include_vat" => (bool)$v["IncludeVAT"],
                "vat_amount" => (float)$v["VATAmount"]
            ];
        }
    }

    // --- Payments ---
    $payments = [];
    $pstmt = $conn->prepare("SELECT * FROM ProjectPayments WHERE ProjectId = ?");
    $pstmt->bind_param("s", $projectId);
    $pstmt->execute();
    $pres = $pstmt->get_result();
    if($pres){
        while($p = $pres->fetch_assoc()){
            $payments[] = [
                "id" => $p["Id"],
                "amount" => (float)$p["Amount"],
                "date" => $p["Date"],
                "description" => $p["Description"],
                "project_id" => $p["ProjectId"],
                "include_vat" => (bool)$p["IncludeVAT"],
                "vat_amount" => (float)$p["VATAmount"]
            ];
        }
    }

    // --- Main project ---
    return [
        "id" => $row["Id"],
        "name" => $row["Name"],
        "client_id" => $row["ClientId"],
        "start_date" => $row["StartDate"],
        "end_date" => $row["EndDate"],
        "budget" => (float)$row["Budget"],
        "total_received" => (float)$row["TotalReceived"],
        "status" => $row["Status"],
        "description" => $row["Description"],
        "include_vat" => (bool)$row["IncludeVAT"],
        "vat_amount" => (float)$row["VATAmount"],
        "variations" => $variations,
        "payment_receipts" => $payments
    ];
}

switch ($method) {
    case 'GET':
        // Debug endpoint
        if (isset($_GET['debug'])) {
            $debug = [
                "php_version" => phpversion(),
                "db_connected" => isset($conn),
                "db_error" => $conn->connect_error ?? null
            ];
            
            // List all tables
            $result = $conn->query("SHOW TABLES");
            $tables = [];
            while ($row = $result->fetch_array()) {
                $tables[] = $row[0];
            }
            $debug["tables"] = $tables;
            
            // Check Projects table schema
            if (in_array('Projects', $tables)) {
                $result = $conn->query("DESCRIBE Projects");
                $schema = [];
                while ($row = $result->fetch_assoc()) {
                    $schema[] = $row;
                }
                $debug["Projects_schema"] = $schema;
            } else {
                $debug["Projects_schema"] = "Table does not exist";
            }
            
            // Check projects table schema (lowercase)
            if (in_array('projects', $tables)) {
                $result = $conn->query("DESCRIBE projects");
                $schema = [];
                while ($row = $result->fetch_assoc()) {
                    $schema[] = $row;
                }
                $debug["projects_schema"] = $schema;
            }
            
            echo json_encode($debug);
            exit;
        }
        
        if (isset($_GET['id'])) {
            $id = $_GET['id'];
            $project = getProjectData($conn, $id);
            if ($project) {
                echo json_encode($project);
            } else {
                http_response_code(404);
                echo json_encode(["error" => "Project not found"]);
            }
        } else {
            $r = $conn->query("SELECT * FROM Projects");
            $projects = [];
            while($row = $r->fetch_assoc()) {
                $project = getProjectData($conn, $row["Id"]);
                if ($project) $projects[] = $project;
            }
            echo json_encode($projects);
        }
        break;

    case 'POST':
        $raw = file_get_contents("php://input");
        $data = json_decode($raw, true);
        
        if (!$data) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "Invalid JSON"]);
            break;
        }

        // Generate project ID if not provided
        $projectId = $data['id'] ?? 'PROJ-WCC-' . str_pad(mt_rand(1, 999), 3, '0', STR_PAD_LEFT) . '/' . date('Y');
        $name = $data['name'] ?? '';
        $clientId = $data['client_id'] ?? $data['clientId'] ?? '';
        $startDate = $data['start_date'] ?? $data['startDate'] ?? date('Y-m-d');
        $endDate = $data['end_date'] ?? $data['endDate'] ?? date('Y-m-d');
        $budget = floatval($data['budget'] ?? 0);
        $totalReceived = floatval($data['total_received'] ?? $data['totalReceived'] ?? 0);
        $status = $data['status'] ?? 'pending';
        $description = $data['description'] ?? '';
        $includeVAT = isset($data['include_vat']) ? intval($data['include_vat']) : (isset($data['includeVAT']) ? intval($data['includeVAT']) : 0);
        
        $stmt = $conn->prepare("INSERT INTO Projects (Id, Name, ClientId, StartDate, EndDate, Budget, TotalReceived, Status, Description, IncludeVAT) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(["success" => false, "error" => "Prepare failed", "db_error" => $conn->error]);
            break;
        }
        
        $stmt->bind_param(
            "sssssddssi",
            $projectId,
            $name,
            $clientId,
            $startDate,
            $endDate,
            $budget,
            $totalReceived,
            $status,
            $description,
            $includeVAT
        );
        
        if ($stmt->execute()) {
            echo json_encode(["success" => true, "id" => $projectId]);
        } else {
            http_response_code(500);
            echo json_encode(["success" => false, "error" => "Execute failed", "db_error" => $stmt->error]);
        }
        break;

    case 'PUT':
        $raw = file_get_contents("php://input");
        $data = json_decode($raw, true);
        
        if (!$data) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "Invalid JSON"]);
            break;
        }
        
        $projectId = $data['id'] ?? null;
        if (!$projectId) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "Project id required"]);
            break;
        }
        
        $name = $data['name'] ?? null;
        $clientId = $data['client_id'] ?? $data['clientId'] ?? null;
        $startDate = $data['start_date'] ?? $data['startDate'] ?? null;
        $endDate = $data['end_date'] ?? $data['endDate'] ?? null;
        $budget = isset($data['budget']) ? floatval($data['budget']) : null;
        $totalReceived = isset($data['total_received']) || isset($data['totalReceived']) ? floatval($data['total_received'] ?? $data['totalReceived']) : null;
        $status = $data['status'] ?? null;
        $description = $data['description'] ?? null;
        $includeVAT = isset($data['include_vat']) ? intval($data['include_vat']) : (isset($data['includeVAT']) ? intval($data['includeVAT']) : null);
        
        $updates = [];
        $types = '';
        $values = [];
        
        if ($name !== null) { $updates[] = 'Name = ?'; $types .= 's'; $values[] = $name; }
        if ($clientId !== null) { $updates[] = 'ClientId = ?'; $types .= 's'; $values[] = $clientId; }
        if ($startDate !== null) { $updates[] = 'StartDate = ?'; $types .= 's'; $values[] = $startDate; }
        if ($endDate !== null) { $updates[] = 'EndDate = ?'; $types .= 's'; $values[] = $endDate; }
        if ($budget !== null) { $updates[] = 'Budget = ?'; $types .= 'd'; $values[] = $budget; }
        if ($totalReceived !== null) { $updates[] = 'TotalReceived = ?'; $types .= 'd'; $values[] = $totalReceived; }
        if ($status !== null) { $updates[] = 'Status = ?'; $types .= 's'; $values[] = $status; }
        if ($description !== null) { $updates[] = 'Description = ?'; $types .= 's'; $values[] = $description; }
        if ($includeVAT !== null) { $updates[] = 'IncludeVAT = ?'; $types .= 'i'; $values[] = $includeVAT; }
        
        if (count($updates) === 0) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "No fields to update"]);
            break;
        }
        
        $sql = "UPDATE Projects SET " . implode(', ', $updates) . " WHERE Id = ?";
        $types .= 's';
        $values[] = $projectId;
        
        $stmt = $conn->prepare($sql);
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(["success" => false, "error" => "Prepare failed", "db_error" => $conn->error, "sql" => $sql]);
            break;
        }
        
        $bind_params = [$types];
        foreach ($values as $i => $v) {
            $bind_params[] = &$values[$i];
        }
        call_user_func_array([$stmt, 'bind_param'], $bind_params);

        if ($stmt->execute()) {
            echo json_encode(["success" => true]);
        } else {
            http_response_code(500);
            echo json_encode(["success" => false, "error" => "Execute failed", "db_error" => $stmt->error]);
        }
        break;

    case 'DELETE':
        $id = $_GET['id'] ?? null;
        if (!$id) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "Project id required"]);
            break;
        }
        
        $conn->begin_transaction();
        try {
            $stmt_var = $conn->prepare("DELETE FROM ProjectVariations WHERE ProjectId = ?");
            if ($stmt_var) {
                $stmt_var->bind_param("s", $id);
                $stmt_var->execute();
                $stmt_var->close();
            }

            $stmt_pay = $conn->prepare("DELETE FROM ProjectPayments WHERE ProjectId = ?");
            if ($stmt_pay) {
                $stmt_pay->bind_param("s", $id);
                $stmt_pay->execute();
                $stmt_pay->close();
            }

            $stmt_proj = $conn->prepare("DELETE FROM Projects WHERE Id = ?");
            if (!$stmt_proj) {
                throw new Exception("Prepare failed: " . $conn->error);
            }
            $stmt_proj->bind_param("s", $id);
            if (!$stmt_proj->execute()) {
                throw new Exception("Execute failed: " . $stmt_proj->error);
            }
            $stmt_proj->close();

            $conn->commit();
            echo json_encode(["success" => true]);
        } catch (Exception $exception) {
            $conn->rollback();
            http_response_code(500);
            echo json_encode(["success" => false, "error" => $exception->getMessage()]);
        }
        break;
}
?>
