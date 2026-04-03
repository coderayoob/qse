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

function detect_purchase_order_table($conn) {
    foreach (array("purchase_orders", "PurchaseOrders") as $table) {
        $probe = @$conn->query("SELECT 1 FROM `" . $table . "` LIMIT 1");
        if ($probe !== false) return $table;
    }
    return "";
}

function pick($arr, $keys, $default = null) {
    foreach ($keys as $k) {
        if (is_array($arr) && array_key_exists($k, $arr)) return $arr[$k];
    }
    return $default;
}

function normalize_items($value) {
    if (is_array($value)) return $value;
    if ($value === null || $value === "") return array();
    $decoded = json_decode((string)$value, true);
    return is_array($decoded) ? $decoded : array();
}

function first_existing_col($cols, $candidates) {
    foreach ($candidates as $col) {
        if (isset($cols[$col])) return $col;
    }
    return "";
}

function map_purchase_order_row($row) {
    return array(
        "id" => (string)($row["id"] ?? ""),
        "projectId" => (string)($row["project_id"] ?? $row["projectId"] ?? ""),
        "orderNo" => (string)($row["order_no"] ?? $row["orderNo"] ?? ""),
        "orderDate" => (string)($row["order_date"] ?? $row["orderDate"] ?? ""),
        "orderType" => (string)($row["order_type"] ?? $row["orderType"] ?? "project"),
        "supplierId" => (string)($row["supplier_id"] ?? $row["supplierId"] ?? ""),
        "supplierName" => (string)($row["supplier_name"] ?? $row["supplierName"] ?? ""),
        "supplierAddress" => (string)($row["supplier_address"] ?? $row["supplierAddress"] ?? ""),
        "supplierVat" => (string)($row["supplier_vat"] ?? $row["supplierVat"] ?? ""),
        "supplierCr" => (string)($row["supplier_cr"] ?? $row["supplierCr"] ?? ""),
        "contactPerson" => (string)($row["contact_person"] ?? $row["contactPerson"] ?? ""),
        "expectedDeliveryDate" => (string)($row["expected_delivery_date"] ?? $row["expectedDeliveryDate"] ?? ""),
        "paymentTerm" => (string)($row["payment_term"] ?? $row["paymentTerm"] ?? ""),
        "deliveryLocation" => (string)($row["delivery_location"] ?? $row["deliveryLocation"] ?? ""),
        "referenceNo" => (string)($row["reference_no"] ?? $row["referenceNo"] ?? ""),
        "notes" => (string)($row["notes"] ?? ""),
        "subtotal" => (float)($row["subtotal"] ?? 0),
        "vatTotal" => (float)($row["vat_total"] ?? $row["vatTotal"] ?? 0),
        "netTotal" => (float)($row["net_total"] ?? $row["netTotal"] ?? 0),
        "status" => (string)($row["status"] ?? "draft"),
        "items" => normalize_items($row["items_json"] ?? $row["items"] ?? null),
        "tenantId" => (string)($row["tenant_id"] ?? $row["tenantId"] ?? ""),
        "createdAt" => (string)($row["created_at"] ?? ""),
        "updatedAt" => (string)($row["updated_at"] ?? "")
    );
}

function fetch_by_id($conn, $table, $idCol, $id) {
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

$table = detect_purchase_order_table($conn);
if ($table === "") json_response(array("error" => "purchase_orders table not found"), 500);

$cols = table_columns($conn, $table);
$idCol = first_existing_col($cols, array("id", "Id"));
if ($idCol === "") json_response(array("error" => "Purchase order primary key column missing"), 500);

if ($method === "GET") {
    if (isset($_GET["id"]) && trim((string)$_GET["id"]) !== "") {
        $id = trim((string)$_GET["id"]);
        $row = fetch_by_id($conn, $table, $idCol, $id);
        if (!$row) json_response(array("error" => "Purchase order not found"), 404);
        json_response(map_purchase_order_row($row));
    }

    $where = array();
    $types = "";
    $vals = array();

    $dateCol = first_existing_col($cols, array("order_date", "orderDate", "date"));
    $statusCol = first_existing_col($cols, array("status", "Status"));
    $supplierCol = first_existing_col($cols, array("supplier_name", "supplierName"));
    $orderNoCol = first_existing_col($cols, array("order_no", "orderNo"));

    $from = trim((string)($_GET["from"] ?? ""));
    $to = trim((string)($_GET["to"] ?? ""));
    $status = trim((string)($_GET["status"] ?? ""));
    $q = trim((string)($_GET["q"] ?? ""));

    if ($dateCol !== "" && preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) {
        $where[] = "DATE(`" . $dateCol . "`) >= ?";
        $types .= "s";
        $vals[] = $from;
    }
    if ($dateCol !== "" && preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) {
        $where[] = "DATE(`" . $dateCol . "`) <= ?";
        $types .= "s";
        $vals[] = $to;
    }
    if ($statusCol !== "" && $status !== "") {
        $where[] = "`" . $statusCol . "` = ?";
        $types .= "s";
        $vals[] = $status;
    }
    if ($q !== "") {
        $parts = array();
        if ($orderNoCol !== "") $parts[] = "`" . $orderNoCol . "` LIKE ?";
        if ($supplierCol !== "") $parts[] = "`" . $supplierCol . "` LIKE ?";
        if (count($parts) > 0) {
            $where[] = "(" . implode(" OR ", $parts) . ")";
            foreach ($parts as $_) {
                $types .= "s";
                $vals[] = "%" . $q . "%";
            }
        }
    }

    $order = $dateCol !== "" ? "`" . $dateCol . "` DESC" : "`" . $idCol . "` DESC";
    $sql = "SELECT * FROM `" . $table . "`";
    if (count($where) > 0) $sql .= " WHERE " . implode(" AND ", $where);
    $sql .= " ORDER BY " . $order;

    $stmt = $conn->prepare($sql);
    if (!$stmt) json_response(array("error" => "Prepare failed", "db_error" => $conn->error), 500);
    if ($types !== "") $stmt->bind_param($types, ...$vals);
    if (!$stmt->execute()) json_response(array("error" => "Execute failed", "db_error" => $stmt->error), 500);
    $res = $stmt->get_result();
    $items = array();
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $items[] = map_purchase_order_row($row);
        }
    }
    json_response($items);
}

if ($method === "POST" || $method === "PUT") {
    $id = trim((string)pick($data, array("id", "Id"), ""));
    if ($id === "") $id = (string)round(microtime(true) * 1000);

    $payload = array();
    if (isset($cols[$idCol])) $payload[$idCol] = $id;

    $fieldMap = array(
        "project_id" => array("projectId", "project_id"),
        "projectId" => array("projectId", "project_id"),
        "order_no" => array("orderNo", "order_no"),
        "order_date" => array("orderDate", "order_date"),
        "order_type" => array("orderType", "order_type"),
        "supplier_id" => array("supplierId", "supplier_id"),
        "supplier_name" => array("supplierName", "supplier_name"),
        "supplier_address" => array("supplierAddress", "supplier_address"),
        "supplier_vat" => array("supplierVat", "supplier_vat"),
        "supplier_cr" => array("supplierCr", "supplier_cr"),
        "contact_person" => array("contactPerson", "contact_person"),
        "expected_delivery_date" => array("expectedDeliveryDate", "expected_delivery_date"),
        "payment_term" => array("paymentTerm", "payment_term"),
        "delivery_location" => array("deliveryLocation", "delivery_location"),
        "reference_no" => array("referenceNo", "reference_no"),
        "notes" => array("notes"),
        "subtotal" => array("subtotal"),
        "vat_total" => array("vatTotal", "vat_total"),
        "net_total" => array("netTotal", "net_total"),
        "status" => array("status"),
        "tenant_id" => array("tenantId", "tenant_id")
    );

    foreach ($fieldMap as $dbCol => $keys) {
        if (!isset($cols[$dbCol])) continue;
        $value = pick($data, $keys, null);
        if ($value === null) continue;
        if (in_array($dbCol, array("subtotal", "vat_total", "net_total"), true)) {
            $payload[$dbCol] = (string)((float)$value);
        } else {
            $payload[$dbCol] = (string)$value;
        }
    }

    if (isset($cols["items_json"])) {
        $payload["items_json"] = json_encode(pick($data, array("items"), array()));
    }

    $existing = fetch_by_id($conn, $table, $idCol, $id);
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
    }

    $keys = array_keys($payload);
    if (count($keys) === 0) json_response(array("error" => "No purchase order fields provided"), 400);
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
