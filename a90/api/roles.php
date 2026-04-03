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
    $res = $conn->query("SELECT * FROM roles ORDER BY name ASC");
    if (!$res) json_response(["error"=>"Query failed", "db_error"=>$conn->error], 500);
    json_response($res->fetch_all(MYSQLI_ASSOC));
}

$data = json_decode(file_get_contents("php://input"), true);
if (!is_array($data)) $data = [];

if ($method === "POST") {
    $id = (string)($data["id"] ?? round(microtime(true) * 1000));
    $name = trim((string)($data["name"] ?? ""));
    if ($name === "") json_response(["error"=>"name required"], 400);

    $description = (string)($data["description"] ?? "");
    $organizationId = (string)($data["organizationId"] ?? $data["organization_id"] ?? "");
    $isActive = !isset($data["is_active"]) ? 1 : ((int)!empty($data["is_active"]));

    $stmt = $conn->prepare("INSERT INTO roles (id,name,description,organization_id,is_active) VALUES (?,?,?,?,?)");
    if (!$stmt) json_response(["error"=>"Prepare failed", "db_error"=>$conn->error], 500);
    $stmt->bind_param("ssssi", $id, $name, $description, $organizationId, $isActive);
    if (!$stmt->execute()) json_response(["error"=>"Execute failed", "db_error"=>$stmt->error], 500);
    json_response(["success"=>true, "id"=>$id], 201);
}

if ($method === "PUT") {
    $id = trim((string)($data["id"] ?? ""));
    if ($id === "") json_response(["error"=>"id required"], 400);
    $name = trim((string)($data["name"] ?? ""));
    if ($name === "") json_response(["error"=>"name required"], 400);

    $description = (string)($data["description"] ?? "");
    $organizationId = (string)($data["organizationId"] ?? $data["organization_id"] ?? "");
    $isActive = !isset($data["is_active"]) ? 1 : ((int)!empty($data["is_active"]));

    $stmt = $conn->prepare("UPDATE roles SET name=?, description=?, organization_id=?, is_active=? WHERE id=?");
    if (!$stmt) json_response(["error"=>"Prepare failed", "db_error"=>$conn->error], 500);
    $stmt->bind_param("sssis", $name, $description, $organizationId, $isActive, $id);
    if (!$stmt->execute()) json_response(["error"=>"Execute failed", "db_error"=>$stmt->error], 500);
    json_response(["success"=>true]);
}

if ($method === "DELETE") {
    $id = trim((string)($_GET["id"] ?? ($data["id"] ?? "")));
    if ($id === "") json_response(["error"=>"id required"], 400);
    $stmt = $conn->prepare("DELETE FROM roles WHERE id=?");
    if (!$stmt) json_response(["error"=>"Prepare failed", "db_error"=>$conn->error], 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(["error"=>"Execute failed", "db_error"=>$stmt->error], 500);
    json_response(["success"=>true]);
}

json_response(["error"=>"Unsupported method"], 405);
?>
