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

function detect_vendor_table($conn) {
    foreach (array("vendors", "Vendors") as $table) {
        $res = @$conn->query("SELECT * FROM `" . $table . "` LIMIT 1");
        if ($res !== false) return $table;
    }
    return "";
}

function pick($arr, $keys, $default = null) {
    foreach ($keys as $k) {
        if (is_array($arr) && array_key_exists($k, $arr)) return $arr[$k];
    }
    return $default;
}

function fetch_vendor_by_id($conn, $table, $idCol, $id) {
    $stmt = $conn->prepare("SELECT * FROM `" . $table . "` WHERE `" . $idCol . "`=? LIMIT 1");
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

$table = detect_vendor_table($conn);
if ($table === "") json_response(array("error" => "vendors table not found"), 500);

$cols = table_columns($conn, $table);
$idCol = isset($cols["id"]) ? "id" : (isset($cols["Id"]) ? "Id" : "");
if ($idCol === "") json_response(array("error" => "Vendor primary key column missing"), 500);

if ($method === "GET") {
    if (isset($_GET["id"]) && trim((string)$_GET["id"]) !== "") {
        $id = trim((string)$_GET["id"]);
        $row = fetch_vendor_by_id($conn, $table, $idCol, $id);
        if (!$row) json_response(array("error" => "Vendor not found"), 404);
        json_response($row);
    }

    $order = isset($cols["created_at"]) ? "`created_at` DESC" : "`" . $idCol . "` DESC";
    $res = $conn->query("SELECT * FROM `" . $table . "` ORDER BY " . $order);
    if (!$res) json_response(array("error" => "Query failed", "db_error" => $conn->error), 500);
    json_response($res->fetch_all(MYSQLI_ASSOC));
}

if ($method === "POST" || $method === "PUT") {
    if (!is_array($data)) json_response(array("error" => "Invalid JSON"), 400);

    $id = trim((string)pick($data, array("id", "Id"), ""));
    if ($id === "") $id = (string)round(microtime(true) * 1000);

    $payload = array();
    if (isset($cols[$idCol])) $payload[$idCol] = $id;
    if (isset($cols["company"])) $payload["company"] = (string)pick($data, array("company", "Company"), "");
    if (isset($cols["Company"])) $payload["Company"] = (string)pick($data, array("company", "Company"), "");
    if (isset($cols["name"])) $payload["name"] = (string)pick($data, array("name", "Name"), "");
    if (isset($cols["Name"])) $payload["Name"] = (string)pick($data, array("name", "Name"), "");
    if (isset($cols["contactPerson"])) $payload["contactPerson"] = (string)pick($data, array("contactPerson", "ContactPerson", "contact_person"), "");
    if (isset($cols["ContactPerson"])) $payload["ContactPerson"] = (string)pick($data, array("contactPerson", "ContactPerson", "contact_person"), "");
    if (isset($cols["contact_person"])) $payload["contact_person"] = (string)pick($data, array("contactPerson", "ContactPerson", "contact_person"), "");
    if (isset($cols["specialty"])) $payload["specialty"] = (string)pick($data, array("specialty", "Specialty"), "");
    if (isset($cols["Specialty"])) $payload["Specialty"] = (string)pick($data, array("specialty", "Specialty"), "");
    if (isset($cols["vatNumber"])) $payload["vatNumber"] = (string)pick($data, array("vatNumber", "VATNumber", "vat_number"), "");
    if (isset($cols["VATNumber"])) $payload["VATNumber"] = (string)pick($data, array("vatNumber", "VATNumber", "vat_number"), "");
    if (isset($cols["vat_number"])) $payload["vat_number"] = (string)pick($data, array("vatNumber", "VATNumber", "vat_number"), "");
    if (isset($cols["email"])) $payload["email"] = (string)pick($data, array("email", "Email"), "");
    if (isset($cols["Email"])) $payload["Email"] = (string)pick($data, array("email", "Email"), "");
    if (isset($cols["phone"])) $payload["phone"] = (string)pick($data, array("phone", "Phone"), "");
    if (isset($cols["Phone"])) $payload["Phone"] = (string)pick($data, array("phone", "Phone"), "");
    if (isset($cols["address"])) $payload["address"] = (string)pick($data, array("address", "Address"), "");
    if (isset($cols["Address"])) $payload["Address"] = (string)pick($data, array("address", "Address"), "");
    if (isset($cols["commercialRegistration"])) $payload["commercialRegistration"] = (string)pick($data, array("commercialRegistration", "CommercialRegistration", "commercial_registration"), "");
    if (isset($cols["CommercialRegistration"])) $payload["CommercialRegistration"] = (string)pick($data, array("commercialRegistration", "CommercialRegistration", "commercial_registration"), "");
    if (isset($cols["commercial_registration"])) $payload["commercial_registration"] = (string)pick($data, array("commercialRegistration", "CommercialRegistration", "commercial_registration"), "");
    if (isset($cols["payment_terms"])) $payload["payment_terms"] = (string)pick($data, array("paymentTerms", "payment_terms"), "");
    if (isset($cols["tax_rate"])) $payload["tax_rate"] = (string)pick($data, array("taxRate", "tax_rate"), "");
    if (isset($cols["include_vat"])) $payload["include_vat"] = (string)pick($data, array("includeVAT", "include_vat"), "");
    if (isset($cols["vat_amount"])) $payload["vat_amount"] = (string)pick($data, array("vatAmount", "vat_amount"), "");
    if (isset($cols["type"])) $payload["type"] = (string)pick($data, array("type", "Type"), "supplier");
    if (isset($cols["Type"])) $payload["Type"] = (string)pick($data, array("type", "Type"), "supplier");
    if (isset($cols["status"])) $payload["status"] = (string)pick($data, array("status", "Status"), "active");
    if (isset($cols["Status"])) $payload["Status"] = (string)pick($data, array("status", "Status"), "active");

    $existing = fetch_vendor_by_id($conn, $table, $idCol, $id);
    if ($existing) {
        $sets = array();
        $vals = array();
        foreach ($payload as $k => $v) {
            if ($k === $idCol) continue;
            $sets[] = "`" . $k . "`=?";
            $vals[] = (string)$v;
        }
        if (count($sets) === 0) json_response(array("success" => true, "id" => $id));
        $vals[] = $id;
        $types = str_repeat("s", count($vals));
        $sql = "UPDATE `" . $table . "` SET " . implode(",", $sets) . " WHERE `" . $idCol . "`=?";
        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
        $stmt->bind_param($types, ...$vals);
        if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
        json_response(array("success" => true, "id" => $id, "mode" => "updated"));
    } else {
        $keys = array_keys($payload);
        $marks = array_fill(0, count($keys), "?");
        $vals = array_values($payload);
        $types = str_repeat("s", count($vals));
        $sql = "INSERT INTO `" . $table . "` (`" . implode("`,`", $keys) . "`) VALUES (" . implode(",", $marks) . ")";
        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
        $stmt->bind_param($types, ...$vals);
        if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
        json_response(array("success" => true, "id" => $id, "mode" => "inserted"));
    }
}

if ($method === "DELETE") {
    $id = trim((string)($_GET["id"] ?? pick($data, array("id", "Id"), "")));
    if ($id === "") json_response(array("error" => "id required"), 400);
    $stmt = $conn->prepare("DELETE FROM `" . $table . "` WHERE `" . $idCol . "`=?");
    if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
    json_response(array("success" => true));
}

json_response(array("error" => "Unsupported method"), 405);
?>
