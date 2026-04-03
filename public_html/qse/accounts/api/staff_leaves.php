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

$table = "staff_leaves";
$columns = table_columns($conn, $table);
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
    if ($method === "POST" && $id === "") $id = strval(round(microtime(true) * 1000));

    set_first_param($params, $columns, array("id"), $id);
    set_first_param($params, $columns, array("tenant_id", "tenantId"), pick_value($data, array("tenant_id", "tenantId"), ""));
    set_first_param($params, $columns, array("staff_id", "staffId"), pick_value($data, array("staff_id", "staffId"), ""));
    set_first_param($params, $columns, array("start_date", "startDate"), pick_value($data, array("start_date", "startDate"), ""));
    set_first_param($params, $columns, array("end_date", "endDate"), pick_value($data, array("end_date", "endDate"), ""));
    set_first_param($params, $columns, array("leave_type", "leaveType"), pick_value($data, array("leave_type", "leaveType"), ""));
    set_param($params, $columns, "status", pick_value($data, array("status"), "pending"));
    set_param($params, $columns, "reason", pick_value($data, array("reason"), ""));
    set_first_param($params, $columns, array("days_requested", "daysRequested", "days"), pick_value($data, array("days_requested", "daysRequested", "days"), 0));
    set_first_param($params, $columns, array("applied_date", "appliedDate"), pick_value($data, array("applied_date", "appliedDate"), ""));
    set_first_param($params, $columns, array("approved_days", "approvedDays"), pick_value($data, array("approved_days", "approvedDays"), null));
    set_first_param($params, $columns, array("approved_by", "approvedBy"), pick_value($data, array("approved_by", "approvedBy"), null));
    set_first_param($params, $columns, array("approved_date", "approvedDate"), pick_value($data, array("approved_date", "approvedDate"), null));
    set_param($params, $columns, "notes", pick_value($data, array("notes"), ""));
    set_param($params, $columns, "year", pick_value($data, array("year"), null));
    set_first_param($params, $columns, array("include_vat", "includeVAT"), pick_value($data, array("include_vat", "includeVAT"), 0));
    set_first_param($params, $columns, array("vat_amount", "vatAmount"), pick_value($data, array("vat_amount", "vatAmount"), 0));

    if ($method === "POST") {
        $keys = array_keys($params);
        $placeholders = implode(",", array_fill(0, count($keys), "?"));
        $sql = "INSERT INTO `$table` (" . implode(",", $keys) . ") VALUES ($placeholders)";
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
        write_activity_log($conn, array(
            "tenant_id" => (string)pick_value($data, array("tenant_id", "tenantId"), ""),
            "action" => "create",
            "endpoint" => basename(__FILE__),
            "table_name" => $table,
            "record_id" => (string)$id,
            "old_data" => null,
            "new_data" => $params,
            "request_data" => $data
        ));
        echo json_encode(array("success" => true, "id" => $id));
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
    $assignments = implode(",", array_map(function ($k) { return "$k=?"; }, $keys));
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
