<?php
ini_set("display_errors", 0);
error_reporting(E_ALL);
header("Content-Type: application/json");

register_shutdown_function(function () {
    $err = error_get_last();
    if ($err && in_array($err["type"], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
        if (!headers_sent()) http_response_code(500);
        echo json_encode([
            "error" => "Fatal PHP error",
            "message" => $err["message"] ?? "",
            "file" => $err["file"] ?? "",
            "line" => $err["line"] ?? 0
        ]);
    }
});

require "db.php";

$method = $_SERVER["REQUEST_METHOD"];

function json_response($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function detect_table($conn) {
    foreach (["labour_payments", "LabourPayments"] as $table) {
        $res = @$conn->query("SELECT * FROM `" . $table . "` LIMIT 1");
        if ($res !== false) return $table;
    }
    return "";
}

function get_cols($conn, $table) {
    $cols = [];
    $res = @$conn->query("SHOW COLUMNS FROM `" . $table . "`");
    if ($res) while ($row = $res->fetch_assoc()) $cols[$row["Field"]] = true;
    return $cols;
}

function fk_project_exists($conn, $projectId) {
    $projectId = trim((string)$projectId);
    if ($projectId === "") return false;
    $stmt = @$conn->prepare("SELECT 1 FROM `projects` WHERE `id` = ? LIMIT 1");
    if (!$stmt) return false;
    $stmt->bind_param("s", $projectId);
    if (!$stmt->execute()) return false;
    $res = $stmt->get_result();
    return $res && $res->num_rows > 0;
}

function map_row($r) {
    return [
        "id" => (string)($r["id"] ?? $r["Id"] ?? ""),
        "projectId" => (string)($r["project_id"] ?? $r["ProjectId"] ?? $r["projectId"] ?? ""),
        "workerName" => (string)($r["worker_name"] ?? $r["WorkerName"] ?? $r["workerName"] ?? ""),
        "hoursWorked" => (float)($r["hours_worked"] ?? $r["HoursWorked"] ?? $r["hoursWorked"] ?? 0),
        "hourlyRate" => (float)($r["hourly_rate"] ?? $r["HourlyRate"] ?? $r["hourlyRate"] ?? 0),
        "date" => (string)($r["date"] ?? $r["Date"] ?? ""),
        "description" => (string)($r["description"] ?? $r["Description"] ?? ""),
        "totalAmount" => (float)($r["total_amount"] ?? $r["TotalAmount"] ?? $r["totalAmount"] ?? 0),
        "status" => (string)($r["status"] ?? $r["Status"] ?? "pending")
    ];
}

if ($method === "OPTIONS") {
    http_response_code(200);
    exit;
}

$table = detect_table($conn);
if ($table === "") json_response(["error" => "labour payments table not found"], 500);
$cols = get_cols($conn, $table);

if ($method === "GET") {
    $sql = "SELECT * FROM `" . $table . "`";
    if (isset($_GET["id"])) {
        $id = trim((string)$_GET["id"]);
        $stmt = $conn->prepare($sql . " WHERE `id` = ?");
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
        $stmt->bind_param("s", $id);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        $res = $stmt->get_result();
        $row = $res ? $res->fetch_assoc() : null;
        if (!$row) json_response(["error" => "Labour payment not found"], 404);
        json_response(map_row($row));
    }

    $orderBy = isset($cols["date"]) ? "date DESC" : "id DESC";
    $res = $conn->query($sql . " ORDER BY " . $orderBy);
    if (!$res) json_response(["error" => "Query failed", "db_error" => $conn->error], 500);
    $out = [];
    while ($row = $res->fetch_assoc()) $out[] = map_row($row);
    json_response($out);
}

$raw = file_get_contents("php://input");
$data = json_decode($raw, true);
if (!is_array($data)) $data = [];

if ($method === "POST" || $method === "PUT") {
    $id = trim((string)($data["id"] ?? ""));
    if ($id === "") $id = (string)round(microtime(true) * 1000);
    $incomingProjectId = (string)($data["project_id"] ?? $data["projectId"] ?? "");
    $fkProjectId = fk_project_exists($conn, $incomingProjectId) ? trim($incomingProjectId) : null;

    $payload = [
        "id" => $id,
        "project_id" => $fkProjectId,
        "ProjectId" => (string)($data["projectId"] ?? $data["project_id"] ?? ""),
        "projectId" => (string)($data["projectId"] ?? $data["project_id"] ?? ""),
        "worker_name" => (string)($data["worker_name"] ?? $data["workerName"] ?? ""),
        "WorkerName" => (string)($data["workerName"] ?? $data["worker_name"] ?? ""),
        "workerName" => (string)($data["workerName"] ?? $data["worker_name"] ?? ""),
        "hours_worked" => (float)($data["hours_worked"] ?? $data["hoursWorked"] ?? 0),
        "HoursWorked" => (float)($data["hoursWorked"] ?? $data["hours_worked"] ?? 0),
        "hoursWorked" => (float)($data["hoursWorked"] ?? $data["hours_worked"] ?? 0),
        "hourly_rate" => (float)($data["hourly_rate"] ?? $data["hourlyRate"] ?? 0),
        "HourlyRate" => (float)($data["hourlyRate"] ?? $data["hourly_rate"] ?? 0),
        "hourlyRate" => (float)($data["hourlyRate"] ?? $data["hourly_rate"] ?? 0),
        "date" => (string)($data["date"] ?? ""),
        "Date" => (string)($data["date"] ?? ""),
        "description" => (string)($data["description"] ?? ""),
        "Description" => (string)($data["description"] ?? ""),
        "total_amount" => (float)($data["total_amount"] ?? $data["totalAmount"] ?? 0),
        "TotalAmount" => (float)($data["totalAmount"] ?? $data["total_amount"] ?? 0),
        "totalAmount" => (float)($data["totalAmount"] ?? $data["total_amount"] ?? 0),
        "status" => (string)($data["status"] ?? "pending"),
        "Status" => (string)($data["status"] ?? "pending")
    ];

    $filtered = [];
    foreach ($payload as $k => $v) if (isset($cols[$k])) $filtered[$k] = $v;

    $existsStmt = $conn->prepare("SELECT 1 FROM `" . $table . "` WHERE id = ? LIMIT 1");
    if (!$existsStmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
    $existsStmt->bind_param("s", $id);
    if (!$existsStmt->execute()) json_response(["error" => "Execute failed", "db_error" => $existsStmt->error], 500);
    $exists = $existsStmt->get_result()->num_rows > 0;
    $existsStmt->close();

    if ($exists) {
        $sets = [];
        $types = "";
        $vals = [];
        foreach ($filtered as $k => $v) {
            if ($k === "id") continue;
            $sets[] = "`" . $k . "` = ?";
            if (is_float($v) || is_int($v)) {
                $types .= "d";
                $vals[] = (float)$v;
            } elseif ($v === null) {
                $types .= "s";
                $vals[] = null;
            } else {
                $types .= "s";
                $vals[] = (string)$v;
            }
        }
        if (empty($sets)) json_response(["success" => true, "id" => $id]);
        $sql = "UPDATE `" . $table . "` SET " . implode(", ", $sets) . " WHERE id = ?";
        $types .= "s";
        $vals[] = $id;
        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error, "sql" => $sql], 500);
        $stmt->bind_param($types, ...$vals);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        json_response(["success" => true, "id" => $id, "mode" => "updated"]);
    } else {
        if (!isset($filtered["id"])) $filtered["id"] = $id;
        $colsList = array_keys($filtered);
        $marks = array_fill(0, count($colsList), "?");
        $types = "";
        $vals = [];
        foreach ($colsList as $c) {
            $v = $filtered[$c];
            if (is_float($v) || is_int($v)) {
                $types .= "d";
                $vals[] = (float)$v;
            } elseif ($v === null) {
                $types .= "s";
                $vals[] = null;
            } else {
                $types .= "s";
                $vals[] = (string)$v;
            }
        }
        $sql = "INSERT INTO `" . $table . "` (`" . implode("`, `", $colsList) . "`) VALUES (" . implode(", ", $marks) . ")";
        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error, "sql" => $sql], 500);
        $stmt->bind_param($types, ...$vals);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        json_response(["success" => true, "id" => $id, "mode" => "inserted"]);
    }
}

if ($method === "DELETE") {
    $id = trim((string)($_GET["id"] ?? ($data["id"] ?? "")));
    if ($id === "") json_response(["error" => "Invalid id"], 400);
    $stmt = $conn->prepare("DELETE FROM `" . $table . "` WHERE id = ?");
    if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
    json_response(["success" => true]);
}

json_response(["error" => "Unsupported method"], 405);
?>
