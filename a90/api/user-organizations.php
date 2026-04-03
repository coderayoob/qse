<?php
header("Content-Type: application/json");
require_once "db.php";

function json_response($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

$method = $_SERVER["REQUEST_METHOD"] ?? "GET";

if ($method === "GET") {
    $userId = trim((string)($_GET["userId"] ?? $_GET["user_id"] ?? ""));
    if ($userId !== "") {
        $stmt = $conn->prepare("SELECT * FROM user_organizations WHERE user_id=? ORDER BY joined_at DESC");
        if (!$stmt) json_response(["error"=>"Prepare failed", "db_error"=>$conn->error], 500);
        $stmt->bind_param("s", $userId);
        if (!$stmt->execute()) json_response(["error"=>"Execute failed", "db_error"=>$stmt->error], 500);
        $res = $stmt->get_result();
        json_response($res ? $res->fetch_all(MYSQLI_ASSOC) : []);
    }

    $res = $conn->query("SELECT * FROM user_organizations ORDER BY joined_at DESC");
    if (!$res) json_response(["error"=>"Query failed", "db_error"=>$conn->error], 500);
    json_response($res->fetch_all(MYSQLI_ASSOC));
}

$data = json_decode(file_get_contents("php://input"), true);
if (!is_array($data)) $data = [];

if ($method === "POST") {
    $id = (string)($data["id"] ?? round(microtime(true) * 1000));
    $userId = trim((string)($data["userId"] ?? $data["user_id"] ?? ""));
    $organizationId = trim((string)($data["organizationId"] ?? $data["organization_id"] ?? ""));
    $roleId = trim((string)($data["roleId"] ?? $data["role_id"] ?? ""));
    if ($userId === "" || $organizationId === "" || $roleId === "") {
        json_response(["error"=>"userId, organizationId and roleId required"], 400);
    }

    $branchId = (string)($data["branchId"] ?? $data["branch_id"] ?? "");
    $departmentId = (string)($data["departmentId"] ?? $data["department_id"] ?? "");
    $positionId = (string)($data["positionId"] ?? $data["position_id"] ?? "");
    $isActive = !isset($data["is_active"]) ? 1 : ((int)!empty($data["is_active"]));

    $stmt = $conn->prepare("INSERT INTO user_organizations (id,user_id,organization_id,role_id,branch_id,department_id,position_id,is_active) VALUES (?,?,?,?,?,?,?,?)");
    if (!$stmt) json_response(["error"=>"Prepare failed", "db_error"=>$conn->error], 500);
    $stmt->bind_param("sssssssi", $id, $userId, $organizationId, $roleId, $branchId, $departmentId, $positionId, $isActive);
    if (!$stmt->execute()) json_response(["error"=>"Execute failed", "db_error"=>$stmt->error], 500);
    json_response(["success"=>true, "id"=>$id], 201);
}

if ($method === "PUT") {
    $id = trim((string)($data["id"] ?? ""));
    if ($id === "") json_response(["error"=>"id required"], 400);

    $roleId = trim((string)($data["roleId"] ?? $data["role_id"] ?? ""));
    $branchId = (string)($data["branchId"] ?? $data["branch_id"] ?? "");
    $departmentId = (string)($data["departmentId"] ?? $data["department_id"] ?? "");
    $positionId = (string)($data["positionId"] ?? $data["position_id"] ?? "");
    $isActive = !isset($data["is_active"]) ? 1 : ((int)!empty($data["is_active"]));

    $stmt = $conn->prepare("UPDATE user_organizations SET role_id=?, branch_id=?, department_id=?, position_id=?, is_active=? WHERE id=?");
    if (!$stmt) json_response(["error"=>"Prepare failed", "db_error"=>$conn->error], 500);
    $stmt->bind_param("ssssis", $roleId, $branchId, $departmentId, $positionId, $isActive, $id);
    if (!$stmt->execute()) json_response(["error"=>"Execute failed", "db_error"=>$stmt->error], 500);
    json_response(["success"=>true]);
}

if ($method === "DELETE") {
    $id = trim((string)($_GET["id"] ?? ($data["id"] ?? "")));
    if ($id === "") json_response(["error"=>"id required"], 400);
    $stmt = $conn->prepare("DELETE FROM user_organizations WHERE id=?");
    if (!$stmt) json_response(["error"=>"Prepare failed", "db_error"=>$conn->error], 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(["error"=>"Execute failed", "db_error"=>$stmt->error], 500);
    json_response(["success"=>true]);
}

json_response(["error"=>"Unsupported method"], 405);
?>
