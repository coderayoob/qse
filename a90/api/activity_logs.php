<?php
header("Content-Type: application/json");
require "db.php";

$method = $_SERVER["REQUEST_METHOD"] ?? "GET";

if ($method !== "GET") {
    http_response_code(405);
    echo json_encode(array("error" => "Unsupported method"));
    exit;
}

ensure_activity_logs_table($conn);

$tenantId = isset($_GET["tenantId"]) ? trim((string)$_GET["tenantId"]) : "";
$actorId = isset($_GET["actorId"]) ? trim((string)$_GET["actorId"]) : "";
$tableName = isset($_GET["table"]) ? trim((string)$_GET["table"]) : "";
$action = isset($_GET["action"]) ? trim((string)$_GET["action"]) : "";
$limit = isset($_GET["limit"]) ? max(1, min(500, (int)$_GET["limit"])) : 100;

$where = array();
$types = "";
$vals = array();

if ($tenantId !== "") {
    $where[] = "tenant_id=?";
    $types .= "s";
    $vals[] = $tenantId;
}
if ($actorId !== "") {
    $where[] = "actor_id=?";
    $types .= "s";
    $vals[] = $actorId;
}
if ($tableName !== "") {
    $where[] = "table_name=?";
    $types .= "s";
    $vals[] = $tableName;
}
if ($action !== "") {
    $where[] = "action=?";
    $types .= "s";
    $vals[] = $action;
}

$sql = "SELECT * FROM `activity_logs`";
if (!empty($where)) $sql .= " WHERE " . implode(" AND ", $where);
$sql .= " ORDER BY id DESC LIMIT ?";
$types .= "i";
$vals[] = $limit;

$stmt = $conn->prepare($sql);
if (!$stmt) {
    http_response_code(500);
    echo json_encode(array("error" => "Prepare failed", "db_error" => $conn->error));
    exit;
}

$stmt->bind_param($types, ...$vals);
if (!$stmt->execute()) {
    http_response_code(500);
    echo json_encode(array("error" => "Execute failed", "db_error" => $stmt->error));
    exit;
}

$res = $stmt->get_result();
$rows = $res ? $res->fetch_all(MYSQLI_ASSOC) : array();
echo json_encode($rows);
?>
