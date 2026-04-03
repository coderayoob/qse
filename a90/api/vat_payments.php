<?php
header("Content-Type: application/json");
require "db.php";

$method = $_SERVER["REQUEST_METHOD"] ?? "GET";

function json_response($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function get_columns($conn, $table) {
    $cols = [];
    $safeTable = preg_replace('/[^a-zA-Z0-9_]/', '', (string)$table);
    $res = $conn->query("SHOW COLUMNS FROM `" . $safeTable . "`");
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $cols[$row["Field"]] = true;
        }
    }
    return $cols;
}

function keep_existing_columns($payload, $columns) {
    $filtered = [];
    foreach ($payload as $k => $v) {
        if (isset($columns[$k])) $filtered[$k] = $v;
    }
    return $filtered;
}

function first_non_empty($arr, $keys, $default = null) {
    foreach ($keys as $k) {
        if (array_key_exists($k, $arr) && $arr[$k] !== null && $arr[$k] !== "") return $arr[$k];
    }
    return $default;
}

function bind_dynamic($stmt, $values) {
    $types = "";
    $bindValues = [];
    foreach ($values as $v) {
        if (is_int($v)) {
            $types .= "i";
            $bindValues[] = $v;
        } elseif (is_float($v)) {
            $types .= "d";
            $bindValues[] = $v;
        } else {
            $types .= "s";
            $bindValues[] = ($v === null ? "" : (string)$v);
        }
    }
    if ($types === "") return true;
    return $stmt->bind_param($types, ...$bindValues);
}

function upsert_by_id($conn, $table, $id, $payload, $columns) {
    $tableSafe = "`" . preg_replace('/[^a-zA-Z0-9_]/', '', (string)$table) . "`";
    $filtered = keep_existing_columns($payload, $columns);
    $filtered["id"] = (string)$id;

    $check = $conn->prepare("SELECT 1 FROM " . $tableSafe . " WHERE id = ? LIMIT 1");
    if (!$check) return ["ok" => false, "error" => $conn->error];
    $idStr = (string)$id;
    $check->bind_param("s", $idStr);
    if (!$check->execute()) return ["ok" => false, "error" => $check->error];
    $exists = $check->get_result()->num_rows > 0;
    $check->close();

    if ($exists) {
        $sets = [];
        $values = [];
        foreach ($filtered as $col => $val) {
            if ($col === "id") continue;
            $sets[] = "`" . $col . "` = ?";
            $values[] = $val;
        }
        if (count($sets) === 0) return ["ok" => true];

        $sql = "UPDATE " . $tableSafe . " SET " . implode(", ", $sets) . " WHERE id = ?";
        $values[] = (string)$id;
        $stmt = $conn->prepare($sql);
        if (!$stmt) return ["ok" => false, "error" => $conn->error];
        if (!bind_dynamic($stmt, $values)) return ["ok" => false, "error" => $stmt->error];
        if (!$stmt->execute()) return ["ok" => false, "error" => $stmt->error];
        return ["ok" => true];
    }

    $cols = array_keys($filtered);
    $marks = array_fill(0, count($cols), "?");
    $values = array_values($filtered);
    $sql = "INSERT INTO " . $tableSafe . " (" . implode(",", array_map(function($c){ return "`".$c."`"; }, $cols)) . ")
            VALUES (" . implode(",", $marks) . ")";
    $stmt = $conn->prepare($sql);
    if (!$stmt) return ["ok" => false, "error" => $conn->error];
    if (!bind_dynamic($stmt, $values)) return ["ok" => false, "error" => $stmt->error];
    if (!$stmt->execute()) return ["ok" => false, "error" => $stmt->error];
    return ["ok" => true];
}

function map_vat_payment_row($row) {
    return [
        "id" => (string)($row["id"] ?? ""),
        "tenantId" => (string)($row["tenant_id"] ?? ""),
        "year" => (int)($row["year"] ?? 0),
        "quarter" => (int)($row["quarter"] ?? 0),
        "amount" => (float)($row["amount"] ?? 0),
        "paymentDate" => (string)($row["payment_date"] ?? ""),
        "status" => (string)($row["status"] ?? "paid"),
        "description" => (string)($row["description"] ?? ""),
        "referenceNo" => (string)($row["reference_no"] ?? ""),
        "createdAt" => (string)($row["created_at"] ?? ""),
        "updatedAt" => (string)($row["updated_at"] ?? "")
    ];
}

function sync_expense_mirror($conn, $vatData, $delete = false) {
    $expenseCols = get_columns($conn, "expenses");
    if (empty($expenseCols)) return ["ok" => true];

    $expenseId = "vatpay_" . (string)$vatData["id"];
    if ($delete) {
        $del = $conn->prepare("DELETE FROM `expenses` WHERE `id` = ?");
        if (!$del) return ["ok" => false, "error" => $conn->error];
        $del->bind_param("s", $expenseId);
        if (!$del->execute()) return ["ok" => false, "error" => $del->error];
        return ["ok" => true];
    }

    $description = trim((string)($vatData["description"] ?? ""));
    if ($description === "") {
        $description = "VAT payment - Q" . (int)$vatData["quarter"] . " " . (int)$vatData["year"];
    }

    $status = strtolower((string)($vatData["status"] ?? "paid"));
    $expenseStatus = ($status === "paid" || $status === "approved") ? "approved" : "pending";

    $expensePayload = [
        "id" => $expenseId,
        "date" => (string)$vatData["payment_date"],
        "category" => "vat-payment",
        "description" => $description,
        "amount" => (float)$vatData["amount"],
        "project_id" => null,
        "projectId" => null,
        "status" => $expenseStatus,
        "include_vat" => 0,
        "includeVAT" => 0,
        "vat_amount" => 0,
        "vatAmount" => 0,
        "payment_method" => "bank_transfer",
        "paymentMethod" => "bank_transfer",
        "receipt_number" => (string)($vatData["reference_no"] ?? ""),
        "receiptNumber" => (string)($vatData["reference_no"] ?? "")
    ];

    return upsert_by_id($conn, "expenses", $expenseId, $expensePayload, $expenseCols);
}

if ($method === "OPTIONS") {
    json_response(["ok" => true], 200);
}

$columns = get_columns($conn, "vat_payments");
if (empty($columns)) {
    json_response(["error" => "vat_payments table not found"], 500);
}

if ($method === "GET") {
    if (isset($_GET["id"])) {
        $id = trim((string)$_GET["id"]);
        $stmt = $conn->prepare("SELECT * FROM `vat_payments` WHERE `id` = ?");
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
        $stmt->bind_param("s", $id);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        $res = $stmt->get_result();
        $row = $res ? $res->fetch_assoc() : null;
        if (!$row) json_response(["error" => "VAT payment not found"], 404);
        json_response(map_vat_payment_row($row));
    }

    $sql = "SELECT * FROM `vat_payments` ORDER BY `payment_date` DESC, `created_at` DESC";
    $res = $conn->query($sql);
    if (!$res) json_response(["error" => "Query failed", "db_error" => $conn->error], 500);
    $items = [];
    while ($row = $res->fetch_assoc()) {
        $items[] = map_vat_payment_row($row);
    }
    json_response($items);
}

if ($method === "POST" || $method === "PUT") {
    $data = json_decode(file_get_contents("php://input"), true);
    if (!is_array($data)) json_response(["error" => "Invalid JSON"], 400);

    $id = trim((string)($data["id"] ?? ""));
    if ($id === "") $id = (string)round(microtime(true) * 1000);

    $year = (int)($data["year"] ?? date("Y"));
    $quarter = (int)($data["quarter"] ?? 0);
    $amount = (float)($data["amount"] ?? 0);
    $paymentDate = first_non_empty($data, ["paymentDate", "payment_date"], date("Y-m-d"));
    $status = (string)($data["status"] ?? "paid");
    $tenantId = first_non_empty($data, ["tenantId", "tenant_id"], "");
    $description = (string)($data["description"] ?? "");
    $referenceNo = first_non_empty($data, ["referenceNo", "reference_no"], "");

    if ($quarter < 1 || $quarter > 4) json_response(["error" => "Quarter must be between 1 and 4"], 400);
    if ($amount <= 0) json_response(["error" => "Amount must be greater than 0"], 400);

    $payload = [
        "id" => $id,
        "tenant_id" => $tenantId,
        "year" => $year,
        "quarter" => $quarter,
        "amount" => $amount,
        "payment_date" => $paymentDate,
        "status" => $status,
        "description" => $description,
        "reference_no" => $referenceNo
    ];

    $result = upsert_by_id($conn, "vat_payments", $id, $payload, $columns);
    if (!$result["ok"]) json_response(["error" => "Execute failed", "db_error" => $result["error"]], 500);

    $syncResult = sync_expense_mirror($conn, $payload, false);
    if (!$syncResult["ok"]) json_response(["error" => "VAT payment saved, expense sync failed", "db_error" => $syncResult["error"]], 500);

    json_response([
        "success" => true,
        "id" => $id,
        "message" => "VAT payment saved"
    ]);
}

if ($method === "DELETE") {
    $id = trim((string)($_GET["id"] ?? ""));
    if ($id === "") json_response(["error" => "Invalid id"], 400);

    $del = $conn->prepare("DELETE FROM `vat_payments` WHERE `id` = ?");
    if (!$del) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
    $del->bind_param("s", $id);
    if (!$del->execute()) json_response(["error" => "Execute failed", "db_error" => $del->error], 500);

    $syncResult = sync_expense_mirror($conn, ["id" => $id], true);
    if (!$syncResult["ok"]) json_response(["error" => "VAT payment deleted, expense cleanup failed", "db_error" => $syncResult["error"]], 500);

    json_response(["success" => true]);
}

json_response(["error" => "Unsupported method"], 405);

