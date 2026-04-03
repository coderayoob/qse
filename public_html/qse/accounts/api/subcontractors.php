<?php
header("Content-Type: application/json");
require "db.php";

$method = $_SERVER["REQUEST_METHOD"];

function json_response($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function get_subcontractor_columns($conn) {
    $cols = [];
    $res = $conn->query("SHOW COLUMNS FROM subcontractors");
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $cols[$row["Field"]] = true;
        }
    }
    return $cols;
}

function decode_payments($value) {
    if (is_array($value)) return $value;
    if ($value === null || $value === "") return [];
    $decoded = json_decode((string)$value, true);
    return is_array($decoded) ? $decoded : [];
}

function map_subcontractor_row($row) {
    return [
        "id" => $row["id"] ?? "",
        "company" => $row["company"] ?? "",
        "email" => $row["email"] ?? "",
        "phone" => $row["phone"] ?? "",
        "specialty" => $row["specialty"] ?? "",
        "rate" => (float)($row["rate"] ?? 0),
        "status" => $row["status"] ?? "active",
        "vendorId" => $row["vendorId"] ?? ($row["vendor_id"] ?? ""),
        "payments" => decode_payments($row["payments"] ?? null)
    ];
}

if ($method === "OPTIONS") {
    http_response_code(200);
    exit;
}

$columns = get_subcontractor_columns($conn);
if (empty($columns)) {
    json_response(["error" => "subcontractors table not found"], 500);
}

if ($method === "GET") {
    $sql = "SELECT * FROM subcontractors";

    if (isset($_GET["id"])) {
        $id = trim((string)$_GET["id"]);
        $stmt = $conn->prepare($sql . " WHERE id = ?");
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
        $stmt->bind_param("s", $id);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        $res = $stmt->get_result();
        $row = $res ? $res->fetch_assoc() : null;
        if (!$row) json_response(["error" => "Subcontractor not found"], 404);
        json_response(map_subcontractor_row($row));
    }

    $orderBy = isset($columns["id"]) ? "id DESC" : "1";
    $res = $conn->query($sql . " ORDER BY " . $orderBy);
    if (!$res) json_response(["error" => "Query failed", "db_error" => $conn->error], 500);

    $items = [];
    while ($row = $res->fetch_assoc()) {
        $items[] = map_subcontractor_row($row);
    }
    json_response($items);
}

if ($method === "POST" || $method === "PUT") {
    $data = json_decode(file_get_contents("php://input"), true);
    if (!is_array($data)) json_response(["error" => "Invalid JSON"], 400);

    $id = trim((string)($data["id"] ?? ""));
    if ($id === "") {
        $id = (string)round(microtime(true) * 1000);
    }

    $paymentsJson = isset($data["payments"]) ? json_encode($data["payments"]) : json_encode([]);

    $payload = [
        "id" => $id,
        "company" => $data["company"] ?? "",
        "email" => $data["email"] ?? "",
        "phone" => $data["phone"] ?? "",
        "specialty" => $data["specialty"] ?? "",
        "rate" => (float)($data["rate"] ?? 0),
        "status" => $data["status"] ?? "active",
        "vendorId" => $data["vendorId"] ?? ($data["vendor_id"] ?? null),
        "vendor_id" => $data["vendor_id"] ?? ($data["vendorId"] ?? null),
        "payments" => $paymentsJson
    ];

    $filtered = [];
    foreach ($payload as $key => $value) {
        if (isset($columns[$key])) {
            $filtered[$key] = $value;
        }
    }

    if (!isset($filtered["id"])) {
        json_response(["error" => "subcontractors.id column is required"], 500);
    }

    $checkStmt = $conn->prepare("SELECT 1 FROM subcontractors WHERE id = ? LIMIT 1");
    if (!$checkStmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
    $checkStmt->bind_param("s", $id);
    if (!$checkStmt->execute()) json_response(["error" => "Execute failed", "db_error" => $checkStmt->error], 500);
    $exists = $checkStmt->get_result()->num_rows > 0;
    $checkStmt->close();

    if ($exists) {
        $sets = [];
        $types = "";
        $values = [];

        foreach ($filtered as $col => $val) {
            if ($col === "id") continue;
            $sets[] = $col . " = ?";
            if (is_float($val) || is_int($val)) {
                $types .= "d";
                $values[] = (float)$val;
            } else {
                $types .= "s";
                $values[] = ($val === null ? "" : (string)$val);
            }
        }

        if (count($sets) === 0) json_response(["success" => true, "id" => $id]);

        $sql = "UPDATE subcontractors SET " . implode(", ", $sets) . " WHERE id = ?";
        $types .= "s";
        $values[] = $id;

        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error, "sql" => $sql], 500);
        $stmt->bind_param($types, ...$values);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        json_response(["success" => true, "id" => $id, "mode" => "updated"]);
    } else {
        $cols = array_keys($filtered);
        $marks = array_fill(0, count($cols), "?");
        $types = "";
        $values = [];

        foreach ($cols as $col) {
            $val = $filtered[$col];
            if (is_float($val) || is_int($val)) {
                $types .= "d";
                $values[] = (float)$val;
            } else {
                $types .= "s";
                $values[] = ($val === null ? "" : (string)$val);
            }
        }

        $sql = "INSERT INTO subcontractors (" . implode(", ", $cols) . ") VALUES (" . implode(", ", $marks) . ")";
        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error, "sql" => $sql], 500);
        $stmt->bind_param($types, ...$values);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        json_response(["success" => true, "id" => $id, "mode" => "inserted"]);
    }
}

if ($method === "DELETE") {
    $id = trim((string)($_GET["id"] ?? ""));
    if ($id === "" || strtolower($id) === "nan" || strtolower($id) === "undefined" || strtolower($id) === "null") {
        json_response(["error" => "Invalid id"], 400);
    }

    $stmt = $conn->prepare("DELETE FROM subcontractors WHERE id = ?");
    if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
    json_response(["success" => true]);
}

json_response(["error" => "Unsupported method"], 405);
?>
