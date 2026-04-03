<?php
require "db.php";

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'OPTIONS') {
    // Handle preflight request
    http_response_code(200);
    exit();
}

function detect_table($conn, $candidates) {
    foreach ($candidates as $table) {
        $res = @$conn->query("SELECT * FROM `" . $table . "` LIMIT 1");
        if ($res !== false) return $table;
    }
    return "";
}

function get_cols($conn, $table) {
    $cols = array();
    $res = @$conn->query("SHOW COLUMNS FROM `" . $table . "`");
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $cols[$row["Field"]] = true;
        }
    }
    return $cols;
}

function pick_col($cols, $candidates) {
    foreach ($candidates as $c) {
        if (isset($cols[$c])) return $c;
    }
    return "";
}

function pick_val($row, $candidates, $default = null) {
    foreach ($candidates as $c) {
        if (isset($row[$c]) && $row[$c] !== null) return $row[$c];
    }
    return $default;
}

function parse_json_array_safe($value) {
    if (is_array($value)) return $value;
    if (!is_string($value) || trim($value) === "") return array();
    $decoded = json_decode($value, true);
    return is_array($decoded) ? $decoded : array();
}

function is_variation_payment_row($row) {
    if (!is_array($row)) return false;
    $id = (string)(pick_val($row, array("id", "Id"), ""));
    $desc = strtolower((string)(pick_val($row, array("description", "Description"), "")));
    $paymentType = strtolower((string)(pick_val($row, array("payment_type", "paymentType", "type"), "")));
    $isVariation = pick_val($row, array("is_variation", "isVariation"), false);
    if (strpos($id, "VARPAY-") === 0) return true;
    if (strpos($desc, "[variation]") !== false) return true;
    if ($paymentType === "variation") return true;
    if (!empty($isVariation)) return true;
    return false;
}

function getProjectData($conn, $projectId, $projectsTable, $projectIdCol, $variationsTable, $paymentsTable, $variationPaymentsTable = "") {
    $stmt = $conn->prepare("SELECT * FROM `" . $projectsTable . "` WHERE `" . $projectIdCol . "` = ?");
    if (!$stmt) return null;
    $stmt->bind_param("s", $projectId);
    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();

    if (!$row) {
        return null;
    }

    // Use prepared statements to prevent SQL injection
    $projectCols = get_cols($conn, $projectsTable);
    $variationCols = $variationsTable !== "" ? get_cols($conn, $variationsTable) : array();
    $paymentCols = $paymentsTable !== "" ? get_cols($conn, $paymentsTable) : array();
    $variationPaymentCols = $variationPaymentsTable !== "" ? get_cols($conn, $variationPaymentsTable) : array();

    $variationProjectIdCol = pick_col($variationCols, array("ProjectId", "project_id", "projectId"));
    $paymentProjectIdCol = pick_col($paymentCols, array("ProjectId", "project_id", "projectId"));
    $variationPaymentProjectIdCol = pick_col($variationPaymentCols, array("ProjectId", "project_id", "projectId"));

    // --- Variations ---
    $variations = [];
    if ($variationsTable !== "" && $variationProjectIdCol !== "") {
        $vstmt = $conn->prepare("SELECT * FROM `" . $variationsTable . "` WHERE `" . $variationProjectIdCol . "` = ?");
        if ($vstmt) {
            $vstmt->bind_param("s", $projectId);
            $vstmt->execute();
            $vres = $vstmt->get_result();
            if($vres){
                while($v = $vres->fetch_assoc()){
                    $variations[] = [
                        "id" => pick_val($v, array("Id", "id"), ""),
                        "project_id" => pick_val($v, array("ProjectId", "project_id", "projectId"), $projectId),
                        "description" => pick_val($v, array("Description", "description"), ""),
                        "amount" => (float)pick_val($v, array("Amount", "amount"), 0),
                        "date" => pick_val($v, array("Date", "date"), ""),
                        "status" => pick_val($v, array("Status", "status"), "pending"),
                        "type" => pick_val($v, array("Type", "type"), "additional"),
                        "include_vat" => (bool)pick_val($v, array("IncludeVAT", "include_vat", "includeVAT"), false),
                        "vat_amount" => (float)pick_val($v, array("VATAmount", "vat_amount", "vatAmount"), 0)
                    ];
                }
            }
        }
    }

    // --- Payments ---
    $payments = [];
    if ($paymentsTable !== "" && $paymentProjectIdCol !== "") {
        $pstmt = $conn->prepare("SELECT * FROM `" . $paymentsTable . "` WHERE `" . $paymentProjectIdCol . "` = ?");
        if ($pstmt) {
            $pstmt->bind_param("s", $projectId);
            $pstmt->execute();
            $pres = $pstmt->get_result();
            if($pres){
                while($p = $pres->fetch_assoc()){
                    $payments[] = [
                        "id" => pick_val($p, array("Id", "id"), ""),
                        "amount" => (float)pick_val($p, array("Amount", "amount"), 0),
                        "date" => pick_val($p, array("Date", "date"), ""),
                        "description" => pick_val($p, array("Description", "description"), ""),
                        "project_id" => pick_val($p, array("ProjectId", "project_id", "projectId"), $projectId),
                        "include_vat" => (bool)pick_val($p, array("IncludeVAT", "include_vat", "includeVAT"), false),
                        "vat_amount" => (float)pick_val($p, array("VATAmount", "vat_amount", "vatAmount"), 0)
                    ];
                }
            }
        }
    }

    // --- Variation Payments (separate table) ---
    $variationPayments = [];
    if ($variationPaymentsTable !== "" && $variationPaymentProjectIdCol !== "") {
        $vpstmt = $conn->prepare("SELECT * FROM `" . $variationPaymentsTable . "` WHERE `" . $variationPaymentProjectIdCol . "` = ?");
        if ($vpstmt) {
            $vpstmt->bind_param("s", $projectId);
            $vpstmt->execute();
            $vpres = $vpstmt->get_result();
            if($vpres){
                while($vp = $vpres->fetch_assoc()){
                    $id = (string)pick_val($vp, array("Id", "id"), "");
                    if ($id === "") $id = "VARPAY-" . round(microtime(true) * 1000) . "-" . mt_rand(100, 999);
                    if (strpos($id, "VARPAY-") !== 0) $id = "VARPAY-" . $id;
                    $desc = (string)pick_val($vp, array("Description", "description"), "");
                    if (strpos(strtolower($desc), "[variation]") === false) {
                        $desc = trim($desc) === "" ? "[VARIATION] Variation Payment" : "[VARIATION] " . $desc;
                    }
                    $variationPayments[] = [
                        "id" => $id,
                        "amount" => (float)pick_val($vp, array("Amount", "amount"), 0),
                        "date" => pick_val($vp, array("Date", "date"), ""),
                        "description" => $desc,
                        "project_id" => pick_val($vp, array("ProjectId", "project_id", "projectId"), $projectId),
                        "include_vat" => (bool)pick_val($vp, array("IncludeVAT", "include_vat", "includeVAT"), false),
                        "vat_amount" => (float)pick_val($vp, array("VATAmount", "vat_amount", "vatAmount"), 0)
                    ];
                }
            }
        }
    }

    // Fallback: some schemas keep payments JSON in the project row itself.
    if (empty($payments)) {
        $embeddedPayments = pick_val($row, array("payment_receipts", "paymentReceipts", "payments"), array());
        foreach (parse_json_array_safe($embeddedPayments) as $p) {
            if (!is_array($p)) continue;
            $payments[] = [
                "id" => pick_val($p, array("id", "Id"), ""),
                "amount" => (float)pick_val($p, array("amount", "Amount"), 0),
                "date" => pick_val($p, array("date", "Date"), ""),
                "description" => pick_val($p, array("description", "Description"), ""),
                "project_id" => pick_val($p, array("project_id", "projectId", "ProjectId"), $projectId),
                "include_vat" => (bool)pick_val($p, array("include_vat", "includeVAT", "IncludeVAT"), false),
                "vat_amount" => (float)pick_val($p, array("vat_amount", "vatAmount", "VATAmount"), 0)
            ];
        }
    }

    // --- Main project ---
    return [
        "id" => pick_val($row, array("Id", "id"), ""),
        "name" => pick_val($row, array("Name", "name"), ""),
        "client_id" => pick_val($row, array("ClientId", "client_id", "clientId"), ""),
        "po_number" => pick_val($row, array("PONumber", "po_number", "poNumber"), ""),
        "start_date" => pick_val($row, array("StartDate", "start_date", "startDate"), ""),
        "end_date" => pick_val($row, array("EndDate", "end_date", "endDate"), ""),
        "budget" => (float)pick_val($row, array("Budget", "budget"), 0),
        "total_received" => (float)pick_val($row, array("TotalReceived", "total_received", "totalReceived"), 0),
        "status" => pick_val($row, array("Status", "status"), "planning"),
        "description" => pick_val($row, array("Description", "description"), ""),
        "include_vat" => (bool)pick_val($row, array("IncludeVAT", "include_vat", "includeVAT"), false),
        "vat_amount" => (float)pick_val($row, array("VATAmount", "vat_amount", "vatAmount"), 0),
        "variations" => $variations,
        "payment_receipts" => $payments,
        "variation_payments" => $variationPayments
    ];
}

function sync_project_children($conn, $projectId, $data, $variationsTable, $paymentsTable) {
    $variationRows = null;
    if (isset($data["variations"]) && is_array($data["variations"])) {
        $variationRows = $data["variations"];
    }

    $paymentRows = null;
    if (isset($data["paymentReceipts"]) && is_array($data["paymentReceipts"])) {
        $paymentRows = $data["paymentReceipts"];
    } elseif (isset($data["payment_receipts"]) && is_array($data["payment_receipts"])) {
        $paymentRows = $data["payment_receipts"];
    }

    if ($variationRows !== null && $variationsTable !== "") {
        $del = $conn->prepare("DELETE FROM `" . $variationsTable . "` WHERE `ProjectId` = ?");
        if (!$del) return array("ok" => false, "error" => $conn->error);
        $del->bind_param("s", $projectId);
        if (!$del->execute()) return array("ok" => false, "error" => $del->error);
        $del->close();

        $ins = $conn->prepare("INSERT INTO `" . $variationsTable . "` (`Id`,`ProjectId`,`Description`,`Amount`,`Date`,`Status`,`Type`,`IncludeVAT`,`VATAmount`) VALUES (?,?,?,?,?,?,?,?,?)");
        if (!$ins) return array("ok" => false, "error" => $conn->error);
        foreach ($variationRows as $row) {
            if (!is_array($row)) continue;
            $id = isset($row["id"]) ? (string)$row["id"] : (isset($row["Id"]) ? (string)$row["Id"] : ("VAR-" . round(microtime(true) * 1000) . "-" . mt_rand(100, 999)));
            $desc = isset($row["description"]) ? (string)$row["description"] : (isset($row["Description"]) ? (string)$row["Description"] : "");
            $amount = (float)(isset($row["amount"]) ? $row["amount"] : (isset($row["Amount"]) ? $row["Amount"] : 0));
            $date = isset($row["date"]) ? (string)$row["date"] : (isset($row["Date"]) ? (string)$row["Date"] : date("Y-m-d"));
            $status = isset($row["status"]) ? (string)$row["status"] : (isset($row["Status"]) ? (string)$row["Status"] : "pending");
            $type = isset($row["type"]) ? (string)$row["type"] : (isset($row["Type"]) ? (string)$row["Type"] : "additional");
            $includeVAT = !empty($row["includeVAT"]) || !empty($row["include_vat"]) || !empty($row["IncludeVAT"]) ? 1 : 0;
            $vatAmount = (float)(isset($row["vatAmount"]) ? $row["vatAmount"] : (isset($row["vat_amount"]) ? $row["vat_amount"] : (isset($row["VATAmount"]) ? $row["VATAmount"] : 0)));

            $ins->bind_param("sssdsssid", $id, $projectId, $desc, $amount, $date, $status, $type, $includeVAT, $vatAmount);
            if (!$ins->execute()) {
                $err = $ins->error;
                $ins->close();
                return array("ok" => false, "error" => $err);
            }
        }
        $ins->close();
    }

    if ($paymentRows !== null && $paymentsTable !== "") {
        $normalPayments = array();
        $variationPayments = array();
        foreach ($paymentRows as $row) {
            if (!is_array($row)) continue;
            if (is_variation_payment_row($row)) {
                $variationPayments[] = $row;
            } else {
                $normalPayments[] = $row;
            }
        }

        $variationPaymentsTable = detect_table($conn, array("ProjectVariationPayments", "project_variation_payments", "variation_payments", "projectvariationpayments"));
        if ($variationPaymentsTable === "") {
            // Backward compatibility: if separate table does not exist, keep all in main payments table.
            $normalPayments = $paymentRows;
            $variationPayments = array();
        }

        $del = $conn->prepare("DELETE FROM `" . $paymentsTable . "` WHERE `ProjectId` = ?");
        if (!$del) return array("ok" => false, "error" => $conn->error);
        $del->bind_param("s", $projectId);
        if (!$del->execute()) return array("ok" => false, "error" => $del->error);
        $del->close();

        $ins = $conn->prepare("INSERT INTO `" . $paymentsTable . "` (`Id`,`ProjectId`,`Amount`,`Date`,`Description`,`IncludeVAT`,`VATAmount`) VALUES (?,?,?,?,?,?,?)");
        if (!$ins) return array("ok" => false, "error" => $conn->error);
        foreach ($normalPayments as $row) {
            if (!is_array($row)) continue;
            $id = isset($row["id"]) ? (string)$row["id"] : (isset($row["Id"]) ? (string)$row["Id"] : ("PAY-" . round(microtime(true) * 1000) . "-" . mt_rand(100, 999)));
            $amount = (float)(isset($row["amount"]) ? $row["amount"] : (isset($row["Amount"]) ? $row["Amount"] : 0));
            $date = isset($row["date"]) ? (string)$row["date"] : (isset($row["Date"]) ? (string)$row["Date"] : date("Y-m-d"));
            $desc = isset($row["description"]) ? (string)$row["description"] : (isset($row["Description"]) ? (string)$row["Description"] : "");
            $includeVAT = !empty($row["includeVAT"]) || !empty($row["include_vat"]) || !empty($row["IncludeVAT"]) ? 1 : 0;
            $vatAmount = (float)(isset($row["vatAmount"]) ? $row["vatAmount"] : (isset($row["vat_amount"]) ? $row["vat_amount"] : (isset($row["VATAmount"]) ? $row["VATAmount"] : 0)));

            $ins->bind_param("ssdssid", $id, $projectId, $amount, $date, $desc, $includeVAT, $vatAmount);
            if (!$ins->execute()) {
                $err = $ins->error;
                $ins->close();
                return array("ok" => false, "error" => $err);
            }
        }
        $ins->close();

        if ($variationPaymentsTable !== "") {
            $vdel = $conn->prepare("DELETE FROM `" . $variationPaymentsTable . "` WHERE `ProjectId` = ?");
            if (!$vdel) return array("ok" => false, "error" => $conn->error);
            $vdel->bind_param("s", $projectId);
            if (!$vdel->execute()) return array("ok" => false, "error" => $vdel->error);
            $vdel->close();

            $vins = $conn->prepare("INSERT INTO `" . $variationPaymentsTable . "` (`Id`,`ProjectId`,`Amount`,`Date`,`Description`,`IncludeVAT`,`VATAmount`) VALUES (?,?,?,?,?,?,?)");
            if (!$vins) return array("ok" => false, "error" => $conn->error);
            foreach ($variationPayments as $row) {
                if (!is_array($row)) continue;
                $id = isset($row["id"]) ? (string)$row["id"] : (isset($row["Id"]) ? (string)$row["Id"] : ("VARPAY-" . round(microtime(true) * 1000) . "-" . mt_rand(100, 999)));
                if (strpos($id, "VARPAY-") !== 0) $id = "VARPAY-" . $id;
                $amount = (float)(isset($row["amount"]) ? $row["amount"] : (isset($row["Amount"]) ? $row["Amount"] : 0));
                $date = isset($row["date"]) ? (string)$row["date"] : (isset($row["Date"]) ? (string)$row["Date"] : date("Y-m-d"));
                $desc = isset($row["description"]) ? (string)$row["description"] : (isset($row["Description"]) ? (string)$row["Description"] : "");
                if (strpos(strtolower($desc), "[variation]") === false) {
                    $desc = trim($desc) === "" ? "[VARIATION] Variation Payment" : "[VARIATION] " . $desc;
                }
                $includeVAT = !empty($row["includeVAT"]) || !empty($row["include_vat"]) || !empty($row["IncludeVAT"]) ? 1 : 0;
                $vatAmount = (float)(isset($row["vatAmount"]) ? $row["vatAmount"] : (isset($row["vat_amount"]) ? $row["vat_amount"] : (isset($row["VATAmount"]) ? $row["VATAmount"] : 0)));

                $vins->bind_param("ssdssid", $id, $projectId, $amount, $date, $desc, $includeVAT, $vatAmount);
                if (!$vins->execute()) {
                    $err = $vins->error;
                    $vins->close();
                    return array("ok" => false, "error" => $err);
                }
            }
            $vins->close();
        }
    }

    return array("ok" => true);
}

switch ($method) {
    case 'GET':
        $projectsTable = detect_table($conn, array("Projects", "projects"));
        $variationsTable = detect_table($conn, array("ProjectVariations", "project_variations", "projectvariations"));
        $paymentsTable = detect_table($conn, array("ProjectPayments", "project_payments", "projectpayments"));
        $variationPaymentsTable = detect_table($conn, array("ProjectVariationPayments", "project_variation_payments", "variation_payments", "projectvariationpayments"));
        if ($projectsTable === "") {
            http_response_code(500);
            echo json_encode(array("error" => "Projects table not found"));
            exit;
        }
        $projectCols = get_cols($conn, $projectsTable);
        $projectIdCol = pick_col($projectCols, array("Id", "id"));
        if ($projectIdCol === "") $projectIdCol = "Id";

        // Debug endpoint
        if (isset($_GET['debug'])) {
            $debug = [
                "php_version" => phpversion(),
                "db_connected" => isset($conn),
                "db_error" => $conn->connect_error ?? null,
                "resolved_projects_table" => $projectsTable,
                "resolved_variations_table" => $variationsTable,
                "resolved_payments_table" => $paymentsTable,
                "resolved_variation_payments_table" => $variationPaymentsTable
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
            $project = getProjectData($conn, $id, $projectsTable, $projectIdCol, $variationsTable, $paymentsTable, $variationPaymentsTable);
            if ($project) {
                echo json_encode($project);
            } else {
                http_response_code(404);
                echo json_encode(["error" => "Project not found"]);
            }
        } else {
            $r = $conn->query("SELECT * FROM `" . $projectsTable . "`");
            $projects = [];
            while($row = $r->fetch_assoc()) {
                $rowId = pick_val($row, array("Id", "id"), "");
                if ($rowId === "") continue;
                $project = getProjectData($conn, $rowId, $projectsTable, $projectIdCol, $variationsTable, $paymentsTable, $variationPaymentsTable);
                if ($project) $projects[] = $project;
            }
            echo json_encode($projects);
        }
        break;

    case 'POST':
        $raw = file_get_contents("php://input");
        $data = json_decode($raw, true);
        $variationsTable = detect_table($conn, array("ProjectVariations", "project_variations", "projectvariations"));
        $paymentsTable = detect_table($conn, array("ProjectPayments", "project_payments", "projectpayments"));
        
        if (!$data) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "Invalid JSON"]);
            break;
        }

        // Generate project ID if not provided
        $projectId = $data['id'] ?? 'PROJ-WCC-' . str_pad(mt_rand(1, 999), 3, '0', STR_PAD_LEFT) . '/' . date('Y');
        $name = $data['name'] ?? '';
        $clientId = $data['client_id'] ?? $data['clientId'] ?? '';
        $poNumber = $data['po_number'] ?? $data['poNumber'] ?? '';
        $startDate = $data['start_date'] ?? $data['startDate'] ?? date('Y-m-d');
        $endDate = $data['end_date'] ?? $data['endDate'] ?? date('Y-m-d');
        $budget = floatval($data['budget'] ?? 0);
        $totalReceived = floatval($data['total_received'] ?? $data['totalReceived'] ?? 0);
        $status = $data['status'] ?? 'pending';
        $description = $data['description'] ?? '';
        $includeVAT = isset($data['include_vat']) ? intval($data['include_vat']) : (isset($data['includeVAT']) ? intval($data['includeVAT']) : 0);
        
        $stmt = $conn->prepare("INSERT INTO Projects (Id, Name, ClientId, PONumber, StartDate, EndDate, Budget, TotalReceived, Status, Description, IncludeVAT) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(["success" => false, "error" => "Prepare failed", "db_error" => $conn->error]);
            break;
        }
        
        $stmt->bind_param(
            "ssssssddssi",
            $projectId,
            $name,
            $clientId,
            $poNumber,
            $startDate,
            $endDate,
            $budget,
            $totalReceived,
            $status,
            $description,
            $includeVAT
        );
        
        if ($stmt->execute()) {
            $sync = sync_project_children($conn, $projectId, $data, $variationsTable, $paymentsTable);
            if (!$sync["ok"]) {
                http_response_code(500);
                echo json_encode(["success" => false, "error" => "Project created but child save failed", "db_error" => $sync["error"]]);
                break;
            }
            echo json_encode(["success" => true, "id" => $projectId]);
        } else {
            http_response_code(500);
            echo json_encode(["success" => false, "error" => "Execute failed", "db_error" => $stmt->error]);
        }
        break;

    case 'PUT':
        $raw = file_get_contents("php://input");
        $data = json_decode($raw, true);
        $variationsTable = detect_table($conn, array("ProjectVariations", "project_variations", "projectvariations"));
        $paymentsTable = detect_table($conn, array("ProjectPayments", "project_payments", "projectpayments"));
        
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
        $poNumber = $data['po_number'] ?? $data['poNumber'] ?? null;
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
        if ($poNumber !== null) { $updates[] = 'PONumber = ?'; $types .= 's'; $values[] = $poNumber; }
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
            $sync = sync_project_children($conn, $projectId, $data, $variationsTable, $paymentsTable);
            if (!$sync["ok"]) {
                http_response_code(500);
                echo json_encode(["success" => false, "error" => "Project updated but child save failed", "db_error" => $sync["error"]]);
                break;
            }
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

            $stmt_vpay = $conn->prepare("DELETE FROM ProjectVariationPayments WHERE ProjectId = ?");
            if ($stmt_vpay) {
                $stmt_vpay->bind_param("s", $id);
                $stmt_vpay->execute();
                $stmt_vpay->close();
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
