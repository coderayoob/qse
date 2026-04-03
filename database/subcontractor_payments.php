<?php
header("Content-Type: application/json");
require "db.php";

$method = $_SERVER["REQUEST_METHOD"];

function json_response($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function detect_table($conn) {
    $candidates = [
        "subcontractor_payment",
        "subcontractor_payments",
        "subcontractorpayment",
        "subcontractor_payment_details"
    ];

    foreach ($candidates as $table) {
        $sql = "SELECT * FROM `" . $table . "` LIMIT 1";
        $res = @$conn->query($sql);
        if ($res !== false) return $table;
    }
    return "";
}

function get_table_columns($conn, $table) {
    $cols = [];
    $res = @$conn->query("SHOW COLUMNS FROM `" . $table . "`");
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $cols[$row["Field"]] = true;
        }
    }
    return $cols;
}

function detect_id_col($columns) {
    foreach (["id", "payment_id", "paymentId"] as $candidate) {
        if (isset($columns[$candidate])) return $candidate;
    }
    return "";
}

function map_payment_row($row) {
    $id = $row["id"] ?? ($row["payment_id"] ?? ($row["paymentId"] ?? ""));
    return [
        "id" => (string)$id,
        "subcontractorId" => (string)($row["subcontractorId"] ?? ($row["subcontractor_id"] ?? "")),
        "projectId" => (string)($row["projectId"] ?? ($row["project_id"] ?? "")),
        "amount" => (float)($row["amount"] ?? 0),
        "date" => (string)($row["date"] ?? ""),
        "description" => (string)($row["description"] ?? ""),
        "status" => (string)($row["status"] ?? "pending"),
        "invoiceNumber" => (string)($row["invoiceNumber"] ?? ($row["invoice_number"] ?? "")),
        "includeVAT" => (bool)($row["includeVAT"] ?? ($row["include_vat"] ?? false)),
        "vatAmount" => (float)($row["vatAmount"] ?? ($row["vat_amount"] ?? 0)),
        "requiresInvoice" => (bool)($row["requiresInvoice"] ?? ($row["requires_invoice"] ?? false)),
        "invoiceAttachment" => (string)($row["invoiceAttachment"] ?? ($row["invoice_attachment"] ?? ""))
    ];
}

if ($method === "OPTIONS") {
    http_response_code(200);
    exit;
}

$table = detect_table($conn);
if ($table === "") {
    if ($method === "GET") json_response([]);
    json_response(["error" => "subcontractor payment table not found"], 500);
}

$columns = get_table_columns($conn, $table);
$idCol = detect_id_col($columns);

if ($method === "GET") {
    $sql = "SELECT * FROM `" . $table . "`";

    if (isset($_GET["id"]) && $idCol !== "") {
        $id = trim((string)$_GET["id"]);
        $stmt = $conn->prepare($sql . " WHERE `" . $idCol . "` = ?");
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
        $stmt->bind_param("s", $id);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        $res = $stmt->get_result();
        $row = $res ? $res->fetch_assoc() : null;
        if (!$row) json_response(["error" => "Payment not found"], 404);
        json_response(map_payment_row($row));
    }

    $orderBy = isset($columns["date"]) ? "date DESC" : ($idCol !== "" ? ("`" . $idCol . "` DESC") : "1");
    $res = @$conn->query($sql . " ORDER BY " . $orderBy);
    if (!$res) json_response(["error" => "Query failed", "db_error" => $conn->error], 500);

    $items = [];
    while ($row = $res->fetch_assoc()) {
        $items[] = map_payment_row($row);
    }
    json_response($items);
}

if ($method === "POST" || $method === "PUT") {
    $data = json_decode(file_get_contents("php://input"), true);
    if (!is_array($data)) json_response(["error" => "Invalid JSON"], 400);

    $id = trim((string)($data["id"] ?? ""));
    if ($id === "") $id = (string)round(microtime(true) * 1000);

    $payload = [
        "id" => $id,
        "payment_id" => $id,
        "paymentId" => $id,
        "subcontractorId" => $data["subcontractorId"] ?? ($data["subcontractor_id"] ?? ""),
        "subcontractor_id" => $data["subcontractor_id"] ?? ($data["subcontractorId"] ?? ""),
        "projectId" => $data["projectId"] ?? ($data["project_id"] ?? ""),
        "project_id" => $data["project_id"] ?? ($data["projectId"] ?? ""),
        "amount" => (float)($data["amount"] ?? 0),
        "date" => $data["date"] ?? "",
        "description" => $data["description"] ?? "",
        "status" => $data["status"] ?? "pending",
        "invoiceNumber" => $data["invoiceNumber"] ?? ($data["invoice_number"] ?? ""),
        "invoice_number" => $data["invoice_number"] ?? ($data["invoiceNumber"] ?? ""),
        "includeVAT" => !empty($data["includeVAT"]) ? 1 : 0,
        "include_vat" => (!empty($data["include_vat"]) || !empty($data["includeVAT"])) ? 1 : 0,
        "vatAmount" => (float)($data["vatAmount"] ?? ($data["vat_amount"] ?? 0)),
        "vat_amount" => (float)($data["vat_amount"] ?? ($data["vatAmount"] ?? 0)),
        "requiresInvoice" => !empty($data["requiresInvoice"]) ? 1 : 0,
        "requires_invoice" => (!empty($data["requires_invoice"]) || !empty($data["requiresInvoice"])) ? 1 : 0,
        "invoiceAttachment" => $data["invoiceAttachment"] ?? ($data["invoice_attachment"] ?? ""),
        "invoice_attachment" => $data["invoice_attachment"] ?? ($data["invoiceAttachment"] ?? "")
    ];

    $filtered = [];
    foreach ($payload as $key => $value) {
        if (isset($columns[$key])) $filtered[$key] = $value;
    }

    $exists = false;
    if ($idCol !== "") {
        $checkStmt = $conn->prepare("SELECT 1 FROM `" . $table . "` WHERE `" . $idCol . "` = ? LIMIT 1");
        if (!$checkStmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
        $checkStmt->bind_param("s", $id);
        if (!$checkStmt->execute()) json_response(["error" => "Execute failed", "db_error" => $checkStmt->error], 500);
        $exists = $checkStmt->get_result()->num_rows > 0;
        $checkStmt->close();
    }

    if ($exists) {
        $sets = [];
        $types = "";
        $values = [];

        foreach ($filtered as $col => $val) {
            if ($col === $idCol) continue;
            $sets[] = "`" . $col . "` = ?";
            if (is_float($val) || is_int($val)) {
                $types .= "d";
                $values[] = (float)$val;
            } else {
                $types .= "s";
                $values[] = ($val === null ? "" : (string)$val);
            }
        }

        if (count($sets) === 0) json_response(["success" => true, "id" => $id]);

        $sql = "UPDATE `" . $table . "` SET " . implode(", ", $sets) . " WHERE `" . $idCol . "` = ?";
        $types .= "s";
        $values[] = $id;

        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error, "sql" => $sql], 500);
        $stmt->bind_param($types, ...$values);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        json_response(["success" => true, "id" => $id, "mode" => "updated"]);
    } else {
        $cols = array_keys($filtered);
        if (empty($cols)) json_response(["error" => "No matching columns in table"], 500);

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

        $sql = "INSERT INTO `" . $table . "` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(", ", $marks) . ")";
        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error, "sql" => $sql], 500);
        $stmt->bind_param($types, ...$values);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        json_response(["success" => true, "id" => $id, "mode" => "inserted"]);
    }
}

if ($method === "DELETE") {
    if ($idCol === "") json_response(["error" => "No id column found in table"], 500);

    $id = trim((string)($_GET["id"] ?? ""));
    if ($id === "" || strtolower($id) === "nan" || strtolower($id) === "undefined" || strtolower($id) === "null") {
        json_response(["error" => "Invalid id"], 400);
    }

    $stmt = $conn->prepare("DELETE FROM `" . $table . "` WHERE `" . $idCol . "` = ?");
    if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
    json_response(["success" => true]);
}

json_response(["error" => "Unsupported method"], 405);
?>
