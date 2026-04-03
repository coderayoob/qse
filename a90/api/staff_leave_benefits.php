<?php
header("Content-Type: application/json");
require "db.php";

$method = $_SERVER["REQUEST_METHOD"] ?? "GET";
$raw = file_get_contents("php://input");
$data = json_decode($raw, true);
if (!is_array($data)) $data = array();

function table_columns($conn, $table) {
    $safe = preg_replace('/[^a-zA-Z0-9_]/', '', $table);
    $res = $conn->query("SHOW COLUMNS FROM `$safe`");
    if (!$res) return array();
    $cols = array();
    while ($row = $res->fetch_assoc()) $cols[] = $row["Field"];
    return $cols;
}
function table_column_meta($conn, $table) {
    $safe = preg_replace('/[^a-zA-Z0-9_]/', '', $table);
    $res = $conn->query("SHOW COLUMNS FROM `$safe`");
    if (!$res) return array();
    $meta = array();
    while ($row = $res->fetch_assoc()) $meta[$row["Field"]] = $row;
    return $meta;
}
function pick_value($data, $keys, $default = null) {
    foreach ($keys as $k) {
        if (array_key_exists($k, $data) && $data[$k] !== null) return $data[$k];
    }
    return $default;
}
function set_param(&$params, $columns, $column, $value) {
    if (in_array($column, $columns, true) && $value !== null) $params[$column] = $value;
}
function set_first_param(&$params, $columns, $aliases, $value) {
    foreach ($aliases as $column) {
        if (in_array($column, $columns, true) && $value !== null) {
            $params[$column] = $value;
            return;
        }
    }
}
function fetch_row_by_id($conn, $table, $id) {
    $stmt = $conn->prepare("SELECT * FROM `$table` WHERE id=? LIMIT 1");
    if (!$stmt) return null;
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) return null;
    $res = $stmt->get_result();
    if (!$res) return null;
    $row = $res->fetch_assoc();
    return $row ? $row : null;
}

$table = "staff_leave_benefits";
$columns = table_columns($conn, $table);
$columnMeta = table_column_meta($conn, $table);
if (empty($columns)) {
    http_response_code(500);
    echo json_encode(array("error" => "Table not found or not readable", "table" => $table));
    exit;
}

if ($method === "GET") {
    $r = $conn->query("SELECT * FROM `$table`");
    if (!$r) {
        http_response_code(500);
        echo json_encode(array("error" => "Query failed", "db_error" => $conn->error));
        exit;
    }
    echo json_encode($r->fetch_all(MYSQLI_ASSOC));
    exit;
}

if ($method === "POST" || $method === "PUT") {
    $params = array();
    $id = strval(pick_value($data, array("id"), ""));
    if ($method === "POST" && $id === "" && isset($columnMeta["id"])) {
        $idInfo = $columnMeta["id"];
        $isAutoInc = isset($idInfo["Extra"]) && stripos((string)$idInfo["Extra"], "auto_increment") !== false;
        if (!$isAutoInc) $id = strval(round(microtime(true) * 1000));
    }
    if ($id !== "") set_first_param($params, $columns, array("id"), $id);

    set_first_param($params, $columns, array("tenant_id", "tenantId"), pick_value($data, array("tenant_id", "tenantId"), ""));
    set_first_param($params, $columns, array("staff_id", "staffId"), pick_value($data, array("staff_id", "staffId"), ""));
    set_first_param($params, $columns, array("leave_id", "leaveId"), pick_value($data, array("leave_id", "leaveId"), ""));
    set_param($params, $columns, "days", pick_value($data, array("days"), 0));
    set_param($params, $columns, "amount", pick_value($data, array("amount"), 0));
    set_param($params, $columns, "date", pick_value($data, array("date"), ""));
    set_param($params, $columns, "status", pick_value($data, array("status"), "pending"));
    set_param($params, $columns, "year", pick_value($data, array("year"), null));
    set_first_param($params, $columns, array("basic_salary", "basicSalary"), pick_value($data, array("basic_salary", "basicSalary"), 0));
    set_first_param($params, $columns, array("other_allowance", "otherAllowance"), pick_value($data, array("other_allowance", "otherAllowance"), 0));
    set_first_param($params, $columns, array("absent_days", "absentDays"), pick_value($data, array("absent_days", "absentDays"), 0));
    set_first_param($params, $columns, array("overtime_hours", "overtimeHours"), pick_value($data, array("overtime_hours", "overtimeHours"), 0));
    set_first_param($params, $columns, array("total_amount", "totalAmount"), pick_value($data, array("total_amount", "totalAmount"), 0));
    set_first_param($params, $columns, array("project_id", "projectId"), pick_value($data, array("project_id", "projectId"), ""));
    set_first_param($params, $columns, array("outstanding_deduction", "outstandingDeduction"), pick_value($data, array("outstanding_deduction", "outstandingDeduction"), 0));
    set_param($params, $columns, "notes", pick_value($data, array("notes"), ""));
    set_first_param($params, $columns, array("include_vat", "includeVAT"), pick_value($data, array("include_vat", "includeVAT"), 0));
    set_first_param($params, $columns, array("vat_amount", "vatAmount"), pick_value($data, array("vat_amount", "vatAmount"), 0));

    if ($method === "POST") {
        $keys = array_keys($params);
        $placeholders = implode(",", array_fill(0, count($keys), "?"));
        $quotedKeys = implode(",", array_map(function ($k) { return "`$k`"; }, $keys));
        $sql = "INSERT INTO `$table` ($quotedKeys) VALUES ($placeholders)";
        $stmt = $conn->prepare($sql);
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(array("error" => "Prepare failed", "db_error" => $conn->error));
            exit;
        }
        $types = str_repeat("s", count($keys));
        $vals = array_values($params);
        $stmt->bind_param($types, ...$vals);
        if (!$stmt->execute()) {
            http_response_code(500);
            echo json_encode(array("error" => "Execute failed", "db_error" => $stmt->error));
            exit;
        }
        $recordId = ($id !== "" ? $id : (string)$stmt->insert_id);
        write_activity_log($conn, array(
            "tenant_id" => (string)pick_value($data, array("tenant_id", "tenantId"), ""),
            "action" => "create",
            "endpoint" => basename(__FILE__),
            "table_name" => $table,
            "record_id" => $recordId,
            "old_data" => null,
            "new_data" => $params,
            "request_data" => $data
        ));
        echo json_encode(array("success" => true, "id" => ($id !== "" ? $id : null)));
        exit;
    }

    if ($id === "") {
        http_response_code(400);
        echo json_encode(array("error" => "id required"));
        exit;
    }
    $oldRow = fetch_row_by_id($conn, $table, $id);
    unset($params["id"]);
    $keys = array_keys($params);
    $assignments = implode(",", array_map(function ($k) { return "`$k`=?"; }, $keys));
    $sql = "UPDATE `$table` SET $assignments WHERE id=?";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        http_response_code(500);
        echo json_encode(array("error" => "Prepare failed", "db_error" => $conn->error));
        exit;
    }
    $vals = array_values($params);
    $vals[] = $id;
    $types = str_repeat("s", count($vals));
    $stmt->bind_param($types, ...$vals);
    if (!$stmt->execute()) {
        http_response_code(500);
        echo json_encode(array("error" => "Execute failed", "db_error" => $stmt->error));
        exit;
    }
    $newRow = fetch_row_by_id($conn, $table, $id);
    write_activity_log($conn, array(
        "tenant_id" => (string)pick_value($data, array("tenant_id", "tenantId"), (is_array($oldRow) && isset($oldRow["tenant_id"]) ? $oldRow["tenant_id"] : "")),
        "action" => "update",
        "endpoint" => basename(__FILE__),
        "table_name" => $table,
        "record_id" => (string)$id,
        "old_data" => $oldRow,
        "new_data" => $newRow ? $newRow : $params,
        "request_data" => $data
    ));
    echo json_encode(array("success" => true));
    exit;
}

if ($method === "DELETE") {
    $id = isset($_GET["id"]) ? $_GET["id"] : (isset($data["id"]) ? $data["id"] : "");
    if ($id === "") {
        http_response_code(400);
        echo json_encode(array("error" => "id required"));
        exit;
    }
    $oldRow = fetch_row_by_id($conn, $table, $id);
    $stmt = $conn->prepare("DELETE FROM `$table` WHERE id=?");
    if (!$stmt) {
        http_response_code(500);
        echo json_encode(array("error" => "Prepare failed", "db_error" => $conn->error));
        exit;
    }
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) {
        http_response_code(500);
        echo json_encode(array("error" => "Execute failed", "db_error" => $stmt->error));
        exit;
    }
    write_activity_log($conn, array(
        "tenant_id" => is_array($oldRow) && isset($oldRow["tenant_id"]) ? (string)$oldRow["tenant_id"] : (string)pick_value($data, array("tenant_id", "tenantId"), ""),
        "action" => "delete",
        "endpoint" => basename(__FILE__),
        "table_name" => $table,
        "record_id" => (string)$id,
        "old_data" => $oldRow,
        "new_data" => null,
        "request_data" => $data
    ));
    echo json_encode(array("success" => true));
    exit;
}

http_response_code(405);
echo json_encode(array("error" => "Unsupported method"));
?>
