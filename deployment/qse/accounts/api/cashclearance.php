<?php
header("Content-Type: application/json");
require "db.php";

$method = $_SERVER["REQUEST_METHOD"];
$raw = file_get_contents("php://input");
$data = json_decode($raw, true);
if (!is_array($data)) $data = array();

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

function table_columns($conn, $table) {
    $cols = array();
    $res = $conn->query("SHOW COLUMNS FROM `$table`");
    if (!$res) return $cols;
    while ($row = $res->fetch_assoc()) {
        if (isset($row["Field"])) $cols[$row["Field"]] = true;
    }
    return $cols;
}

function pick_value($data, $keys, $default = null) {
    foreach ($keys as $k) {
        if (array_key_exists($k, $data)) return $data[$k];
    }
    return $default;
}

function set_first_param(&$params, $columns, $aliases, $value) {
    foreach ($aliases as $col) {
        if (isset($columns[$col])) {
            $params[$col] = $value;
            return;
        }
    }
}

function normalize_bool_to_int($value) {
    if (is_bool($value)) return $value ? 1 : 0;
    if (is_numeric($value)) return intval($value) ? 1 : 0;
    if (is_string($value)) {
        $v = strtolower(trim($value));
        if ($v === "true" || $v === "yes" || $v === "y" || $v === "on") return 1;
        if ($v === "false" || $v === "no" || $v === "n" || $v === "off" || $v === "") return 0;
        return intval($v) ? 1 : 0;
    }
    return 0;
}

function normalize_fk_id($value) {
    $v = trim((string)$value);
    return $v === "" ? null : $v;
}

function detect_projects_table($conn) {
    foreach (array("projects", "Projects") as $table) {
        $res = @$conn->query("SELECT * FROM `" . $table . "` LIMIT 1");
        if ($res !== false) return $table;
    }
    return "";
}

function detect_projects_id_col($conn, $projectsTable) {
    if ($projectsTable === "") return "";
    $cols = table_columns($conn, $projectsTable);
    if (isset($cols["id"])) return "id";
    if (isset($cols["Id"])) return "Id";
    return "";
}

function project_exists($conn, $projectId) {
    if ($projectId === null || $projectId === "") return true;
    static $projectsTable = null;
    static $projectsIdCol = null;
    if ($projectsTable === null) $projectsTable = detect_projects_table($conn);
    if ($projectsIdCol === null) $projectsIdCol = detect_projects_id_col($conn, (string)$projectsTable);
    if ($projectsTable === "" || $projectsIdCol === "") return false;
    $stmt = $conn->prepare("SELECT `" . $projectsIdCol . "` FROM `" . $projectsTable . "` WHERE `" . $projectsIdCol . "`=? LIMIT 1");
    if (!$stmt) return false;
    $stmt->bind_param("s", $projectId);
    if (!$stmt->execute()) return false;
    $res = $stmt->get_result();
    return $res && $res->num_rows > 0;
}

$table = "cash_clearance";
$columns = table_columns($conn, $table);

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

if ($method === "POST") {
    $id = strval(pick_value($data, array("id"), strval(round(microtime(true) * 1000))));
    $allocationType = strval(pick_value($data, array("allocationType", "allocation_type"), ""));

    $projectId = normalize_fk_id(pick_value($data, array("project_id", "projectId"), ""));
    if (($projectId === null || $projectId === "") && strtolower($allocationType) === "project") {
        $projectId = normalize_fk_id(pick_value($data, array("allocatedToId", "allocated_to_id"), ""));
    }
    if (!project_exists($conn, $projectId)) {
        http_response_code(400);
        echo json_encode(array("error" => "Invalid project_id", "project_id" => $projectId));
        exit;
    }

    $params = array();
    set_first_param($params, $columns, array("id"), $id);
    set_first_param($params, $columns, array("description"), strval(pick_value($data, array("description"), "")));
    set_first_param($params, $columns, array("date"), strval(pick_value($data, array("date"), "")));
    set_first_param($params, $columns, array("amount"), floatval(pick_value($data, array("amount"), 0)));

    set_first_param($params, $columns, array("isCashClearance", "is_cash_clearance"), normalize_bool_to_int(pick_value($data, array("isCashClearance", "is_cash_clearance"), 1)));
    set_first_param($params, $columns, array("allocationType", "allocation_type"), $allocationType);
    set_first_param($params, $columns, array("allocatedToId", "allocated_to_id"), strval(pick_value($data, array("allocatedToId", "allocated_to_id"), "")));
    set_first_param($params, $columns, array("expenseCategory", "expense_category"), strval(pick_value($data, array("expenseCategory", "expense_category"), "")));
    set_first_param($params, $columns, array("clearedStaffId", "cleared_staff_id", "staff_id"), strval(pick_value($data, array("clearedStaffId", "cleared_staff_id", "staffId", "staff_id"), "")));
    set_first_param($params, $columns, array("clearedStaffName", "cleared_staff_name", "staff_name"), strval(pick_value($data, array("clearedStaffName", "cleared_staff_name", "staffName", "staff_name"), "")));
    set_first_param($params, $columns, array("includeVAT", "include_vat"), normalize_bool_to_int(pick_value($data, array("includeVAT", "include_vat"), 0)));
    set_first_param($params, $columns, array("vatAmount", "vat_amount"), floatval(pick_value($data, array("vatAmount", "vat_amount"), 0)));
    set_first_param($params, $columns, array("requiresInvoice", "requires_invoice"), normalize_bool_to_int(pick_value($data, array("requiresInvoice", "requires_invoice"), 0)));
    set_first_param($params, $columns, array("invoiceAttachment", "invoice_attachment"), strval(pick_value($data, array("invoiceAttachment", "invoice_attachment"), "")));
    set_first_param($params, $columns, array("clearanceFormAttachment", "clearance_form_attachment"), strval(pick_value($data, array("clearanceFormAttachment", "clearance_form_attachment"), "")));

    set_first_param($params, $columns, array("project_id", "projectId"), $projectId);
    set_first_param($params, $columns, array("tenant_id", "tenantId"), strval(pick_value($data, array("tenant_id", "tenantId"), "")));

    if (!isset($params["id"])) {
        http_response_code(500);
        echo json_encode(array("error" => "cash_clearance.id column missing in database"));
        exit;
    }

    $insertCols = array_keys($params);
    $placeholders = implode(",", array_fill(0, count($insertCols), "?"));
    $sql = "INSERT INTO `$table` (`" . implode("`,`", $insertCols) . "`) VALUES (" . $placeholders . ")";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        http_response_code(500);
        echo json_encode(array("error" => "Prepare failed", "db_error" => $conn->error));
        exit;
    }

    $types = str_repeat("s", count($insertCols));
    $vals = array_values($params);
    $bind = array($types);
    foreach ($vals as $k => $v) $bind[] = &$vals[$k];
    call_user_func_array(array($stmt, "bind_param"), $bind);

    if (!$stmt->execute()) {
        http_response_code(500);
        echo json_encode(array("error" => "Execute failed", "db_error" => $stmt->error));
        exit;
    }

    $newRow = fetch_row_by_id($conn, $table, $id);
    write_activity_log($conn, array(
        "tenant_id" => strval(pick_value($data, array("tenant_id", "tenantId"), isset($params["tenant_id"]) ? $params["tenant_id"] : "")),
        "action" => "create",
        "endpoint" => basename(__FILE__),
        "table_name" => $table,
        "record_id" => $id,
        "old_data" => null,
        "new_data" => $newRow ? $newRow : $params,
        "request_data" => $data
    ));

    echo json_encode(array("success" => true, "id" => $id));
    exit;
}

if ($method === "PUT") {
    $id = strval(pick_value($data, array("id"), ""));
    if ($id === "") {
        http_response_code(400);
        echo json_encode(array("error" => "id required"));
        exit;
    }

    $oldRow = fetch_row_by_id($conn, $table, $id);
    $params = array();

    if (array_key_exists("description", $data) && isset($columns["description"])) $params["description"] = strval($data["description"]);
    if (array_key_exists("date", $data) && isset($columns["date"])) $params["date"] = strval($data["date"]);
    if (array_key_exists("amount", $data) && isset($columns["amount"])) $params["amount"] = floatval($data["amount"]);

    if ((array_key_exists("isCashClearance", $data) || array_key_exists("is_cash_clearance", $data))) {
        if (isset($columns["isCashClearance"])) $params["isCashClearance"] = normalize_bool_to_int(pick_value($data, array("isCashClearance", "is_cash_clearance"), 1));
        if (isset($columns["is_cash_clearance"])) $params["is_cash_clearance"] = normalize_bool_to_int(pick_value($data, array("isCashClearance", "is_cash_clearance"), 1));
    }

    if ((array_key_exists("allocationType", $data) || array_key_exists("allocation_type", $data))) {
        if (isset($columns["allocationType"])) $params["allocationType"] = strval(pick_value($data, array("allocationType", "allocation_type"), ""));
        if (isset($columns["allocation_type"])) $params["allocation_type"] = strval(pick_value($data, array("allocationType", "allocation_type"), ""));
    }

    if ((array_key_exists("allocatedToId", $data) || array_key_exists("allocated_to_id", $data))) {
        if (isset($columns["allocatedToId"])) $params["allocatedToId"] = strval(pick_value($data, array("allocatedToId", "allocated_to_id"), ""));
        if (isset($columns["allocated_to_id"])) $params["allocated_to_id"] = strval(pick_value($data, array("allocatedToId", "allocated_to_id"), ""));
    }

    if ((array_key_exists("expenseCategory", $data) || array_key_exists("expense_category", $data))) {
        if (isset($columns["expenseCategory"])) $params["expenseCategory"] = strval(pick_value($data, array("expenseCategory", "expense_category"), ""));
        if (isset($columns["expense_category"])) $params["expense_category"] = strval(pick_value($data, array("expenseCategory", "expense_category"), ""));
    }

    if ((array_key_exists("clearedStaffId", $data) || array_key_exists("cleared_staff_id", $data) || array_key_exists("staffId", $data) || array_key_exists("staff_id", $data))) {
        $sv = strval(pick_value($data, array("clearedStaffId", "cleared_staff_id", "staffId", "staff_id"), ""));
        if (isset($columns["clearedStaffId"])) $params["clearedStaffId"] = $sv;
        if (isset($columns["cleared_staff_id"])) $params["cleared_staff_id"] = $sv;
        if (isset($columns["staff_id"])) $params["staff_id"] = $sv;
    }

    if ((array_key_exists("clearedStaffName", $data) || array_key_exists("cleared_staff_name", $data) || array_key_exists("staffName", $data) || array_key_exists("staff_name", $data))) {
        $sn = strval(pick_value($data, array("clearedStaffName", "cleared_staff_name", "staffName", "staff_name"), ""));
        if (isset($columns["clearedStaffName"])) $params["clearedStaffName"] = $sn;
        if (isset($columns["cleared_staff_name"])) $params["cleared_staff_name"] = $sn;
        if (isset($columns["staff_name"])) $params["staff_name"] = $sn;
    }

    if ((array_key_exists("includeVAT", $data) || array_key_exists("include_vat", $data))) {
        $iv = normalize_bool_to_int(pick_value($data, array("includeVAT", "include_vat"), 0));
        if (isset($columns["includeVAT"])) $params["includeVAT"] = $iv;
        if (isset($columns["include_vat"])) $params["include_vat"] = $iv;
    }

    if ((array_key_exists("vatAmount", $data) || array_key_exists("vat_amount", $data))) {
        $va = floatval(pick_value($data, array("vatAmount", "vat_amount"), 0));
        if (isset($columns["vatAmount"])) $params["vatAmount"] = $va;
        if (isset($columns["vat_amount"])) $params["vat_amount"] = $va;
    }

    if ((array_key_exists("requiresInvoice", $data) || array_key_exists("requires_invoice", $data))) {
        $ri = normalize_bool_to_int(pick_value($data, array("requiresInvoice", "requires_invoice"), 0));
        if (isset($columns["requiresInvoice"])) $params["requiresInvoice"] = $ri;
        if (isset($columns["requires_invoice"])) $params["requires_invoice"] = $ri;
    }

    if ((array_key_exists("invoiceAttachment", $data) || array_key_exists("invoice_attachment", $data))) {
        $ia = strval(pick_value($data, array("invoiceAttachment", "invoice_attachment"), ""));
        if (isset($columns["invoiceAttachment"])) $params["invoiceAttachment"] = $ia;
        if (isset($columns["invoice_attachment"])) $params["invoice_attachment"] = $ia;
    }

    if ((array_key_exists("clearanceFormAttachment", $data) || array_key_exists("clearance_form_attachment", $data))) {
        $ca = strval(pick_value($data, array("clearanceFormAttachment", "clearance_form_attachment"), ""));
        if (isset($columns["clearanceFormAttachment"])) $params["clearanceFormAttachment"] = $ca;
        if (isset($columns["clearance_form_attachment"])) $params["clearance_form_attachment"] = $ca;
    }

    $incomingAllocationType = strval(pick_value($data, array("allocationType", "allocation_type"), ""));
    if (
        array_key_exists("project_id", $data) ||
        array_key_exists("projectId", $data) ||
        (strtolower($incomingAllocationType) === "project" && (array_key_exists("allocatedToId", $data) || array_key_exists("allocated_to_id", $data)))
    ) {
        $projectId = normalize_fk_id(pick_value($data, array("project_id", "projectId"), ""));
        if (($projectId === null || $projectId === "") && strtolower($incomingAllocationType) === "project") {
            $projectId = normalize_fk_id(pick_value($data, array("allocatedToId", "allocated_to_id"), ""));
        }
        if (!project_exists($conn, $projectId)) {
            http_response_code(400);
            echo json_encode(array("error" => "Invalid project_id", "project_id" => $projectId));
            exit;
        }
        if (isset($columns["project_id"])) $params["project_id"] = $projectId;
        if (isset($columns["projectId"])) $params["projectId"] = $projectId;
    }

    if ((array_key_exists("tenant_id", $data) || array_key_exists("tenantId", $data))) {
        $tv = strval(pick_value($data, array("tenant_id", "tenantId"), ""));
        if (isset($columns["tenant_id"])) $params["tenant_id"] = $tv;
        if (isset($columns["tenantId"])) $params["tenantId"] = $tv;
    }

    if (count($params) > 0) {
        $setParts = array();
        foreach ($params as $col => $val) $setParts[] = "`$col`=?";
        $sql = "UPDATE `$table` SET " . implode(",", $setParts) . " WHERE id=?";
        $stmt = $conn->prepare($sql);
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(array("error" => "Prepare failed", "db_error" => $conn->error));
            exit;
        }

        $types = str_repeat("s", count($params) + 1);
        $vals = array_values($params);
        $vals[] = $id;
        $bind = array($types);
        foreach ($vals as $k => $v) $bind[] = &$vals[$k];
        call_user_func_array(array($stmt, "bind_param"), $bind);

        if (!$stmt->execute()) {
            http_response_code(500);
            echo json_encode(array("error" => "Execute failed", "db_error" => $stmt->error));
            exit;
        }
    }

    $newRow = fetch_row_by_id($conn, $table, $id);
    write_activity_log($conn, array(
        "tenant_id" => strval(pick_value($data, array("tenant_id", "tenantId"), is_array($oldRow) && isset($oldRow["tenant_id"]) ? $oldRow["tenant_id"] : "")),
        "action" => "update",
        "endpoint" => basename(__FILE__),
        "table_name" => $table,
        "record_id" => $id,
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
        "tenant_id" => is_array($oldRow) && isset($oldRow["tenant_id"]) ? (string)$oldRow["tenant_id"] : (isset($data["tenant_id"]) ? (string)$data["tenant_id"] : (isset($data["tenantId"]) ? (string)$data["tenantId"] : "")),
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
