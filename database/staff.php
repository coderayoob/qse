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

function pick($arr, $keys, $default = null) {
    foreach ($keys as $k) {
        if (is_array($arr) && array_key_exists($k, $arr)) return $arr[$k];
    }
    return $default;
}

function fetch_staff_row($conn, $id) {
    $stmt = $conn->prepare("SELECT * FROM `staff` WHERE `id`=? LIMIT 1");
    if (!$stmt) return null;
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) return null;
    $res = $stmt->get_result();
    return $res ? $res->fetch_assoc() : null;
}

if ($method === "OPTIONS") {
    http_response_code(200);
    exit;
}

$cols = table_columns($conn, "staff");
if (empty($cols)) json_response(array("error" => "staff table not found"), 500);

if ($method === "GET") {
    if (isset($_GET["id"]) && trim((string)$_GET["id"]) !== "") {
        $row = fetch_staff_row($conn, trim((string)$_GET["id"]));
        if (!$row) json_response(array("error" => "Staff not found"), 404);
        json_response($row);
    }
    $order = isset($cols["created_at"]) ? "`created_at` DESC" : "`id` DESC";
    $res = $conn->query("SELECT * FROM `staff` ORDER BY " . $order);
    if (!$res) json_response(array("error" => "Query failed", "db_error" => $conn->error), 500);
    json_response($res->fetch_all(MYSQLI_ASSOC));
}

if ($method === "POST" || $method === "PUT") {
    $id = trim((string)pick($data, array("id"), ""));
    if ($id === "") $id = (string)round(microtime(true) * 1000);

    $payload = array();
    $payload["id"] = $id;
    if (isset($cols["staffCode"])) $payload["staffCode"] = (string)pick($data, array("staffCode", "staff_code"), "");
    if (isset($cols["name"])) $payload["name"] = (string)pick($data, array("name"), "");
    if (isset($cols["position"])) $payload["position"] = (string)pick($data, array("position", "role"), "");
    if (isset($cols["email"])) $payload["email"] = (string)pick($data, array("email"), "");
    if (isset($cols["phone"])) $payload["phone"] = (string)pick($data, array("phone"), "");
    if (isset($cols["status"])) $payload["status"] = (string)pick($data, array("status"), "active");
    if (isset($cols["basicSalary"])) $payload["basicSalary"] = (string)pick($data, array("basicSalary", "salary"), "0");
    if (isset($cols["otherAllowance"])) $payload["otherAllowance"] = (string)pick($data, array("otherAllowance"), "0");
    if (isset($cols["joinDate"])) $payload["joinDate"] = (string)pick($data, array("joinDate", "joiningDate"), "");
    if (isset($cols["department"])) $payload["department"] = (string)pick($data, array("department"), "");
    if (isset($cols["managerId"])) $payload["managerId"] = (string)pick($data, array("managerId"), "");
    if (isset($cols["resignationDate"])) $payload["resignationDate"] = (string)pick($data, array("resignationDate"), "");
    if (isset($cols["terminationDate"])) $payload["terminationDate"] = (string)pick($data, array("terminationDate"), "");
    if (isset($cols["lastWorkingDate"])) $payload["lastWorkingDate"] = (string)pick($data, array("lastWorkingDate"), "");
    if (isset($cols["iqamaNumber"])) $payload["iqamaNumber"] = (string)pick($data, array("iqamaNumber"), "");
    if (isset($cols["hasCompanyInsurance"])) $payload["hasCompanyInsurance"] = (string)(pick($data, array("hasCompanyInsurance"), 0) ? 1 : 0);
    if (isset($cols["insuranceCompany"])) $payload["insuranceCompany"] = (string)pick($data, array("insuranceCompany"), "");
    if (isset($cols["insuranceStartDate"])) $payload["insuranceStartDate"] = (string)pick($data, array("insuranceStartDate"), "");
    if (isset($cols["insuranceEndDate"])) $payload["insuranceEndDate"] = (string)pick($data, array("insuranceEndDate"), "");
    if (isset($cols["insuranceAmount"])) $payload["insuranceAmount"] = (string)pick($data, array("insuranceAmount"), "0");
    if (isset($cols["insuranceType"])) $payload["insuranceType"] = (string)pick($data, array("insuranceType"), "");
    if (isset($cols["insuranceProvider"])) $payload["insuranceProvider"] = (string)pick($data, array("insuranceProvider"), "");
    if (isset($cols["insuranceStatus"])) $payload["insuranceStatus"] = (string)pick($data, array("insuranceStatus"), "");
    if (isset($cols["medicalHistory"])) $payload["medicalHistory"] = (string)pick($data, array("medicalHistory"), "");
    if (isset($cols["tenant_id"])) $payload["tenant_id"] = (string)pick($data, array("tenant_id", "tenantId"), "");

    $existing = fetch_staff_row($conn, $id);
    if ($existing) {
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
        $sql = "UPDATE `staff` SET " . implode(",", $sets) . " WHERE `id`=?";
        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
        $stmt->bind_param($types, ...$vals);
        if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
        json_response(array("success" => true, "id" => $id, "mode" => "updated"));
    } else {
        $keys = array_keys($payload);
        $vals = array_values($payload);
        $marks = array_fill(0, count($keys), "?");
        $types = str_repeat("s", count($vals));
        $sql = "INSERT INTO `staff` (`" . implode("`,`", $keys) . "`) VALUES (" . implode(",", $marks) . ")";
        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
        $stmt->bind_param($types, ...$vals);
        if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
        json_response(array("success" => true, "id" => $id, "mode" => "inserted"));
    }
}

if ($method === "DELETE") {
    $id = trim((string)($_GET["id"] ?? pick($data, array("id"), "")));
    if ($id === "") json_response(array("error" => "id required"), 400);
    $stmt = $conn->prepare("DELETE FROM `staff` WHERE `id`=?");
    if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
    json_response(array("success" => true));
}

json_response(array("error" => "Unsupported method"), 405);
?>
