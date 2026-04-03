<?php
header("Content-Type: application/json");
require "db.php";

$method = $_SERVER["REQUEST_METHOD"] ?? "GET";
$raw = file_get_contents("php://input");
$data = json_decode($raw, true);
if (!is_array($data)) $data = array();

function json_response($payload, $status = 200) {
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

function pick($arr, $keys, $default = null) {
    foreach ($keys as $k) {
        if (is_array($arr) && array_key_exists($k, $arr)) return $arr[$k];
    }
    return $default;
}

function table_columns($conn, $table) {
    $cols = array();
    $res = @$conn->query("SHOW COLUMNS FROM `" . $table . "`");
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            if (isset($row["Field"])) $cols[$row["Field"]] = true;
        }
    }
    return $cols;
}

function ensure_staff_salaries_columns($conn) {
    $table = "staff_salaries";
    $cols = table_columns($conn, $table);
    if (empty($cols)) return;

    $required = array(
        "other_allowance" => "ALTER TABLE `staff_salaries` ADD COLUMN `other_allowance` DECIMAL(14,2) NULL DEFAULT 0",
        "absent_days" => "ALTER TABLE `staff_salaries` ADD COLUMN `absent_days` DECIMAL(8,2) NULL DEFAULT 0",
        "overtime_hours" => "ALTER TABLE `staff_salaries` ADD COLUMN `overtime_hours` DECIMAL(8,2) NULL DEFAULT 0",
        "overtime_rate" => "ALTER TABLE `staff_salaries` ADD COLUMN `overtime_rate` DECIMAL(14,4) NULL DEFAULT 0",
        "project_id" => "ALTER TABLE `staff_salaries` ADD COLUMN `project_id` VARCHAR(64) NULL",
        "outstanding_deduction" => "ALTER TABLE `staff_salaries` ADD COLUMN `outstanding_deduction` DECIMAL(14,2) NULL DEFAULT 0",
        "advance_deduction" => "ALTER TABLE `staff_salaries` ADD COLUMN `advance_deduction` DECIMAL(14,2) NULL DEFAULT 0",
        "advance_deduction_reason" => "ALTER TABLE `staff_salaries` ADD COLUMN `advance_deduction_reason` LONGTEXT NULL",
        "include_vat" => "ALTER TABLE `staff_salaries` ADD COLUMN `include_vat` TINYINT(1) NULL DEFAULT 0",
        "vat_amount" => "ALTER TABLE `staff_salaries` ADD COLUMN `vat_amount` DECIMAL(14,2) NULL DEFAULT 0",
        "salary_month_end" => "ALTER TABLE `staff_salaries` ADD COLUMN `salary_month_end` DATE NULL",
        "tenant_id" => "ALTER TABLE `staff_salaries` ADD COLUMN `tenant_id` VARCHAR(128) NULL"
    );

    foreach ($required as $col => $sql) {
        if (!isset($cols[$col])) {
            @$conn->query($sql);
        }
    }
}

if ($method === "OPTIONS") {
    http_response_code(200);
    exit;
}

ensure_staff_salaries_columns($conn);
$cols = table_columns($conn, "staff_salaries");
if (empty($cols)) json_response(array("error" => "staff_salaries table not found"), 500);

if ($method === "GET") {
    $orderBy = isset($cols["date"]) ? "`date` DESC" : "`id` DESC";
    $r = $conn->query("SELECT * FROM `staff_salaries` ORDER BY " . $orderBy);
    if (!$r) {
        json_response(array("error" => "Query failed", "db_error" => $conn->error), 500);
    }
    json_response($r->fetch_all(MYSQLI_ASSOC));
}

if ($method === "POST" || $method === "PUT") {
    $id = trim((string)pick($data, array("id"), ""));
    if ($method === "PUT" && $id === "") json_response(array("error" => "id required"), 400);
    if ($id === "") $id = (string)round(microtime(true) * 1000);

    $payload = array("id" => $id);

    if (isset($cols["staff_id"])) $payload["staff_id"] = (string)pick($data, array("staff_id", "staffId"), "");
    if (isset($cols["staffId"])) $payload["staffId"] = (string)pick($data, array("staffId", "staff_id"), "");

    if (isset($cols["date"])) $payload["date"] = (string)pick($data, array("date"), "");

    if (isset($cols["basic_salary"])) $payload["basic_salary"] = (string)pick($data, array("basic_salary", "basicSalary"), "0");
    if (isset($cols["basicSalary"])) $payload["basicSalary"] = (string)pick($data, array("basicSalary", "basic_salary"), "0");

    if (isset($cols["other_allowance"])) $payload["other_allowance"] = (string)pick($data, array("other_allowance", "otherAllowance"), "0");
    if (isset($cols["otherAllowance"])) $payload["otherAllowance"] = (string)pick($data, array("otherAllowance", "other_allowance"), "0");

    if (isset($cols["absent_days"])) $payload["absent_days"] = (string)pick($data, array("absent_days", "absentDays"), "0");
    if (isset($cols["absentDays"])) $payload["absentDays"] = (string)pick($data, array("absentDays", "absent_days"), "0");

    if (isset($cols["overtime_hours"])) $payload["overtime_hours"] = (string)pick($data, array("overtime_hours", "overtimeHours"), "0");
    if (isset($cols["overtimeHours"])) $payload["overtimeHours"] = (string)pick($data, array("overtimeHours", "overtime_hours"), "0");

    if (isset($cols["overtime_rate"])) $payload["overtime_rate"] = (string)pick($data, array("overtime_rate", "overtimeRate"), "0");
    if (isset($cols["overtimeRate"])) $payload["overtimeRate"] = (string)pick($data, array("overtimeRate", "overtime_rate"), "0");

    if (isset($cols["total_amount"])) $payload["total_amount"] = (string)pick($data, array("total_amount", "totalAmount"), "0");
    if (isset($cols["totalAmount"])) $payload["totalAmount"] = (string)pick($data, array("totalAmount", "total_amount"), "0");

    if (isset($cols["project_id"])) $payload["project_id"] = (string)pick($data, array("project_id", "projectId"), "");
    if (isset($cols["projectId"])) $payload["projectId"] = (string)pick($data, array("projectId", "project_id"), "");

    if (isset($cols["outstanding_deduction"])) $payload["outstanding_deduction"] = (string)pick($data, array("outstanding_deduction", "outstandingDeduction"), "0");
    if (isset($cols["outstandingDeduction"])) $payload["outstandingDeduction"] = (string)pick($data, array("outstandingDeduction", "outstanding_deduction"), "0");

    if (isset($cols["advance_deduction"])) $payload["advance_deduction"] = (string)pick($data, array("advance_deduction", "advanceDeduction"), "0");
    if (isset($cols["advanceDeduction"])) $payload["advanceDeduction"] = (string)pick($data, array("advanceDeduction", "advance_deduction"), "0");

    if (isset($cols["advance_deduction_reason"])) $payload["advance_deduction_reason"] = (string)pick($data, array("advance_deduction_reason", "advanceDeductionReason"), "");
    if (isset($cols["advanceDeductionReason"])) $payload["advanceDeductionReason"] = (string)pick($data, array("advanceDeductionReason", "advance_deduction_reason"), "");

    if (isset($cols["include_vat"])) $payload["include_vat"] = (string)((bool)pick($data, array("include_vat", "includeVAT"), false) ? "1" : "0");
    if (isset($cols["includeVAT"])) $payload["includeVAT"] = (string)((bool)pick($data, array("includeVAT", "include_vat"), false) ? "1" : "0");
    if (isset($cols["vat_amount"])) $payload["vat_amount"] = (string)pick($data, array("vat_amount", "vatAmount"), "0");
    if (isset($cols["vatAmount"])) $payload["vatAmount"] = (string)pick($data, array("vatAmount", "vat_amount"), "0");
    if (isset($cols["salary_month_end"])) $payload["salary_month_end"] = (string)pick($data, array("salary_month_end", "salaryMonthEnd"), "");
    if (isset($cols["salaryMonthEnd"])) $payload["salaryMonthEnd"] = (string)pick($data, array("salaryMonthEnd", "salary_month_end"), "");

    if (isset($cols["tenant_id"])) $payload["tenant_id"] = (string)pick($data, array("tenant_id", "tenantId"), "");
    if (isset($cols["tenantId"])) $payload["tenantId"] = (string)pick($data, array("tenantId", "tenant_id"), "");

    if ($method === "POST") {
        $keys = array_keys($payload);
        $vals = array_values($payload);
        $marks = array_fill(0, count($keys), "?");
        $types = str_repeat("s", count($vals));
        $sql = "INSERT INTO `staff_salaries` (`" . implode("`,`", $keys) . "`) VALUES (" . implode(",", $marks) . ")";
        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
        $stmt->bind_param($types, ...$vals);
        if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
        json_response(array("success" => true, "id" => $id));
    }

    $sets = array();
    $vals = array();
    foreach ($payload as $k => $v) {
        if ($k === "id") continue;
        $sets[] = "`" . $k . "`=?";
        $vals[] = (string)$v;
    }
    if (count($sets) === 0) json_response(array("success" => true, "id" => $id));
    $vals[] = $id;
    $types = str_repeat("s", count($vals));
    $sql = "UPDATE `staff_salaries` SET " . implode(",", $sets) . " WHERE `id`=?";
    $stmt = $conn->prepare($sql);
    if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
    $stmt->bind_param($types, ...$vals);
    if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
    json_response(array("success" => true, "id" => $id));
}

if ($method === "DELETE") {
    $id = (string)pick($_GET, array("id"), pick($data, array("id"), ""));
    $id = trim($id);
    if ($id === "") json_response(array("error" => "id required"), 400);

    $stmt = $conn->prepare("DELETE FROM `staff_salaries` WHERE `id`=?");
    if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
    json_response(array("success" => true));
}

json_response(array("error" => "Unsupported method"), 405);
?>
