<?php
header("Content-Type: application/json");
require "db.php";

$method = $_SERVER["REQUEST_METHOD"];

function json_response($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function get_expense_columns($conn) {
    $cols = [];
    $res = $conn->query("SHOW COLUMNS FROM expenses");
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $cols[$row["Field"]] = true;
        }
    }
    return $cols;
}

function map_expense_row($row) {
    return [
        "id" => $row["id"] ?? "",
        "date" => $row["date"] ?? ($row["expenseDate"] ?? ""),
        "category" => $row["category"] ?? "",
        "description" => $row["description"] ?? "",
        "vendor" => $row["vendor"] ?? ($row["vendor_id"] ?? ""),
        "invoiceNumber" => $row["invoiceNumber"] ?? ($row["invoice_number"] ?? ""),
        "amount" => (float)($row["amount"] ?? 0),
        "projectId" => $row["projectId"] ?? ($row["project_id"] ?? ""),
        "status" => $row["status"] ?? "pending",
        "includeVAT" => (bool)($row["includeVAT"] ?? ($row["include_vat"] ?? 0)),
        "vatAmount" => (float)($row["vatAmount"] ?? ($row["vat_amount"] ?? 0)),
        "receiptNumber" => $row["receiptNumber"] ?? ($row["receipt_number"] ?? ""),
        "paymentMethod" => $row["paymentMethod"] ?? ($row["payment_method"] ?? "")
    ];
}

if ($method === "OPTIONS") {
    http_response_code(200);
    exit;
}

$columns = get_expense_columns($conn);
if (empty($columns)) {
    json_response(["error" => "expenses table not found"], 500);
}

if ($method === "GET") {
    $sql = "SELECT * FROM expenses";
    if (isset($_GET["id"])) {
        $id = trim((string)$_GET["id"]);
        $stmt = $conn->prepare($sql . " WHERE id = ?");
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
        $stmt->bind_param("s", $id);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        $res = $stmt->get_result();
        $row = $res ? $res->fetch_assoc() : null;
        if (!$row) json_response(["error" => "Expense not found"], 404);
        json_response(map_expense_row($row));
    }

    $orderBy = isset($columns["date"]) ? "date DESC" : "id DESC";
    $res = $conn->query($sql . " ORDER BY " . $orderBy);
    if (!$res) json_response(["error" => "Query failed", "db_error" => $conn->error], 500);

    $items = [];
    while ($row = $res->fetch_assoc()) {
        $items[] = map_expense_row($row);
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

    $payload = [
        "id" => $id,
        "date" => $data["date"] ?? date("Y-m-d"),
        "description" => $data["description"] ?? "",
        "amount" => (float)($data["amount"] ?? 0),
        "category" => $data["category"] ?? "",
        "project_id" => $data["project_id"] ?? ($data["projectId"] ?? null),
        "vendor_id" => $data["vendor_id"] ?? ($data["vendor"] ?? null),
        "payment_method" => $data["payment_method"] ?? ($data["paymentMethod"] ?? null),
        "receipt_number" => $data["receipt_number"] ?? ($data["receiptNumber"] ?? null),
        "invoice_number" => $data["invoice_number"] ?? ($data["invoiceNumber"] ?? null),
        "status" => $data["status"] ?? "pending",
        "include_vat" => !empty($data["includeVAT"]) ? 1 : (!empty($data["include_vat"]) ? 1 : 0),
        "vat_amount" => (float)($data["vatAmount"] ?? ($data["vat_amount"] ?? 0))
    ];

    // Keep only table columns
    $filtered = [];
    foreach ($payload as $key => $value) {
        if (isset($columns[$key])) {
            $filtered[$key] = $value;
        }
    }

    if (!isset($filtered["id"])) {
        json_response(["error" => "expenses.id column is required"], 500);
    }

    // Upsert behavior for both POST/PUT
    $checkStmt = $conn->prepare("SELECT 1 FROM expenses WHERE id = ? LIMIT 1");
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

        $sql = "UPDATE expenses SET " . implode(", ", $sets) . " WHERE id = ?";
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

        $sql = "INSERT INTO expenses (" . implode(", ", $cols) . ") VALUES (" . implode(", ", $marks) . ")";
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

    $stmt = $conn->prepare("DELETE FROM expenses WHERE id = ?");
    if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
    json_response(["success" => true]);
}

json_response(["error" => "Unsupported method"], 405);

