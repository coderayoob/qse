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

function detect_invoice_table($conn) {
    $fallback = "";
    $bestTable = "";
    $bestCount = -1;

    foreach (array("invoices", "Invoices") as $table) {
        $probe = @$conn->query("SELECT 1 FROM `" . $table . "` LIMIT 1");
        if ($probe === false) continue;
        if ($fallback === "") $fallback = $table;

        $count = 0;
        $countRes = @$conn->query("SELECT COUNT(*) AS c FROM `" . $table . "`");
        if ($countRes && ($row = $countRes->fetch_assoc())) {
            $count = (int)($row["c"] ?? 0);
        }
        if ($count > $bestCount) {
            $bestCount = $count;
            $bestTable = $table;
        }
    }

    return $bestTable !== "" ? $bestTable : $fallback;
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

function map_invoice_row($row) {
    return array(
        "id" => (string)($row["id"] ?? $row["Id"] ?? ""),
        "projectId" => (string)($row["project_id"] ?? $row["projectId"] ?? ""),
        "documentType" => (string)($row["document_type"] ?? $row["documentType"] ?? "invoice"),
        "invoiceNo" => (string)($row["invoice_no"] ?? $row["invoiceNo"] ?? ""),
        "invoiceDate" => (string)($row["invoice_date"] ?? $row["invoiceDate"] ?? ""),
        "invoiceTime" => (string)($row["invoice_time"] ?? $row["invoiceTime"] ?? ""),
        "invoiceType" => (string)($row["invoice_type"] ?? $row["invoiceType"] ?? "tax"),
        "customerPoNo" => (string)($row["customer_po_no"] ?? $row["customerPoNo"] ?? ""),
        "referenceInvoiceNo" => (string)($row["reference_invoice_no"] ?? $row["referenceInvoiceNo"] ?? ""),
        "noteReason" => (string)($row["note_reason"] ?? $row["noteReason"] ?? ""),
        "agreementNo" => (string)($row["agreement_no"] ?? $row["agreementNo"] ?? ""),
        "vendorNo" => (string)($row["vendor_no"] ?? $row["vendorNo"] ?? ""),
        "bankAccountNo" => (string)($row["bank_account_no"] ?? $row["bankAccountNo"] ?? ""),
        "bankName" => (string)($row["bank_name"] ?? $row["bankName"] ?? ""),
        "esvNo" => (string)($row["esv_no"] ?? $row["esvNo"] ?? ""),
        "periodFrom" => (string)($row["period_from"] ?? $row["periodFrom"] ?? ""),
        "periodTo" => (string)($row["period_to"] ?? $row["periodTo"] ?? ""),
        "orderNo" => (string)($row["order_no"] ?? $row["orderNo"] ?? ""),
        "shippingDate" => (string)($row["shipping_date"] ?? $row["shippingDate"] ?? ""),
        "deliveryDate" => (string)($row["delivery_date"] ?? $row["deliveryDate"] ?? ""),
        "paymentTerm" => (string)($row["payment_term"] ?? $row["paymentTerm"] ?? ""),
        "deliveryNoteNo" => (string)($row["delivery_note_no"] ?? $row["deliveryNoteNo"] ?? ""),
        "salesPerson" => (string)($row["sales_person"] ?? $row["salesPerson"] ?? ""),
        "customerNo" => (string)($row["customer_no"] ?? $row["customerNo"] ?? ""),
        "customerName" => (string)($row["customer_name"] ?? $row["customerName"] ?? ""),
        "customerAddress" => (string)($row["customer_address"] ?? $row["customerAddress"] ?? ""),
        "customerVat" => (string)($row["customer_vat"] ?? $row["customerVat"] ?? ""),
        "discount" => (float)($row["discount"] ?? 0),
        "advancedRecovery" => (float)($row["advanced_recovery"] ?? $row["advancedRecovery"] ?? 0),
        "vatAmountRecovery" => (float)($row["vat_amount_recovery"] ?? $row["vatAmountRecovery"] ?? 0),
        "subtotal" => (float)($row["subtotal"] ?? 0),
        "discountedSubtotal" => (float)($row["discounted_subtotal"] ?? $row["discountedSubtotal"] ?? 0),
        "vatTotal" => (float)($row["vat_total"] ?? $row["vatTotal"] ?? 0),
        "netTotal" => (float)($row["net_total"] ?? $row["netTotal"] ?? 0),
        "status" => (string)($row["status"] ?? "draft"),
        "items" => normalize_items($row["items_json"] ?? $row["items"] ?? null),
        "tenantId" => (string)($row["tenant_id"] ?? $row["tenantId"] ?? ""),
        "createdAt" => (string)($row["created_at"] ?? ""),
        "updatedAt" => (string)($row["updated_at"] ?? "")
    );
}

function fetch_invoice_by_id($conn, $table, $idCol, $id) {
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

$table = detect_invoice_table($conn);
if ($table === "") json_response(array("error" => "invoices table not found"), 500);

$cols = table_columns($conn, $table);
$idCol = first_existing_col($cols, array("id", "Id"));
if ($idCol === "") json_response(array("error" => "Invoice primary key column missing"), 500);

if ($method === "GET") {
    if (isset($_GET["id"]) && trim((string)$_GET["id"]) !== "") {
        $id = trim((string)$_GET["id"]);
        $row = fetch_invoice_by_id($conn, $table, $idCol, $id);
        if (!$row) json_response(array("error" => "Invoice not found"), 404);
        json_response(map_invoice_row($row));
    }

    $where = array();
    $types = "";
    $vals = array();

    $dateCol = first_existing_col($cols, array("invoice_date", "invoiceDate", "date"));
    $statusCol = first_existing_col($cols, array("status", "Status"));
    $customerCol = first_existing_col($cols, array("customer_name", "customerName"));
    $invoiceNoCol = first_existing_col($cols, array("invoice_no", "invoiceNo"));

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
        if ($invoiceNoCol !== "") $parts[] = "`" . $invoiceNoCol . "` LIKE ?";
        if ($customerCol !== "") $parts[] = "`" . $customerCol . "` LIKE ?";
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
            $items[] = map_invoice_row($row);
        }
    }
    json_response($items);
}

if ($method === "POST" || $method === "PUT") {
    if (!is_array($data)) json_response(array("error" => "Invalid JSON"), 400);

    $id = trim((string)pick($data, array("id", "Id"), ""));
    if ($id === "") $id = (string)round(microtime(true) * 1000);

    $payload = array();
    if (isset($cols[$idCol])) $payload[$idCol] = $id;

    $fieldMap = array(
        "project_id" => array("projectId", "project_id"),
        "projectId" => array("projectId", "project_id"),
        "document_type" => array("documentType", "document_type"),
        "invoice_no" => array("invoiceNo", "invoice_no"),
        "invoice_date" => array("invoiceDate", "invoice_date"),
        "invoice_time" => array("invoiceTime", "invoice_time"),
        "invoice_type" => array("invoiceType", "invoice_type"),
        "customer_po_no" => array("customerPoNo", "customer_po_no"),
        "reference_invoice_no" => array("referenceInvoiceNo", "reference_invoice_no"),
        "note_reason" => array("noteReason", "note_reason"),
        "agreement_no" => array("agreementNo", "agreement_no"),
        "vendor_no" => array("vendorNo", "vendor_no"),
        "bank_account_no" => array("bankAccountNo", "bank_account_no"),
        "bank_name" => array("bankName", "bank_name"),
        "esv_no" => array("esvNo", "esv_no"),
        "period_from" => array("periodFrom", "period_from"),
        "period_to" => array("periodTo", "period_to"),
        "order_no" => array("orderNo", "order_no"),
        "shipping_date" => array("shippingDate", "shipping_date"),
        "delivery_date" => array("deliveryDate", "delivery_date"),
        "payment_term" => array("paymentTerm", "payment_term"),
        "delivery_note_no" => array("deliveryNoteNo", "delivery_note_no"),
        "sales_person" => array("salesPerson", "sales_person"),
        "customer_no" => array("customerNo", "customer_no"),
        "customer_name" => array("customerName", "customer_name"),
        "customer_address" => array("customerAddress", "customer_address"),
        "customer_vat" => array("customerVat", "customer_vat"),
        "discount" => array("discount"),
        "advanced_recovery" => array("advancedRecovery", "advanced_recovery"),
        "vat_amount_recovery" => array("vatAmountRecovery", "vat_amount_recovery"),
        "subtotal" => array("subtotal"),
        "discounted_subtotal" => array("discountedSubtotal", "discounted_subtotal"),
        "vat_total" => array("vatTotal", "vat_total"),
        "net_total" => array("netTotal", "net_total"),
        "status" => array("status"),
        "tenant_id" => array("tenantId", "tenant_id")
    );

    foreach ($fieldMap as $dbCol => $keys) {
        if (!isset($cols[$dbCol])) continue;
        $value = pick($data, $keys, null);
        if ($value === null) continue;
        if (in_array($dbCol, array("discount", "advanced_recovery", "vat_amount_recovery", "subtotal", "discounted_subtotal", "vat_total", "net_total"), true)) {
            $payload[$dbCol] = (string)((float)$value);
        } else {
            $payload[$dbCol] = (string)$value;
        }
    }

    if (isset($cols["items_json"])) {
        $payload["items_json"] = json_encode(pick($data, array("items"), array()));
    }

    $existing = fetch_invoice_by_id($conn, $table, $idCol, $id);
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
        if (count($keys) === 0) json_response(array("error" => "No invoice fields provided"), 400);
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
