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
    $org = trim((string)($_GET["organizationId"] ?? $_GET["organization_id"] ?? ""));
    if ($org !== "") {
        $stmt = $conn->prepare("SELECT * FROM positions WHERE organization_id=? ORDER BY name ASC");
        if (!$stmt) json_response(["error"=>"Prepare failed", "db_error"=>$conn->error], 500);
        $stmt->bind_param("s", $org);
        if (!$stmt->execute()) json_response(["error"=>"Execute failed", "db_error"=>$stmt->error], 500);
        $res = $stmt->get_result();
        json_response($res ? $res->fetch_all(MYSQLI_ASSOC) : []);
    }
    $res = $conn->query("SELECT * FROM positions ORDER BY name ASC");
    if (!$res) json_response(["error"=>"Query failed", "db_error"=>$conn->error], 500);
    json_response($res->fetch_all(MYSQLI_ASSOC));
}

$data = json_decode(file_get_contents("php://input"), true);
if (!is_array($data)) $data = [];

if ($method === "POST") {
    $id = (string)($data["id"] ?? round(microtime(true) * 1000));
    $org = trim((string)($data["organizationId"] ?? $data["organization_id"] ?? ""));
    $name = trim((string)($data["name"] ?? ""));
    if ($org === "" || $name === "") json_response(["error"=>"organizationId and name required"], 400);

    $description = (string)($data["description"] ?? "");
    $departmentId = (string)($data["departmentId"] ?? $data["department_id"] ?? "");
    $reportTo = (string)($data["reportTo"] ?? $data["report_to"] ?? "");
    $isActive = !isset($data["is_active"]) ? 1 : ((int)!empty($data["is_active"]));

    $stmt = $conn->prepare("INSERT INTO positions (id,organization_id,name,description,department_id,report_to,is_active) VALUES (?,?,?,?,?,?,?)");
    if (!$stmt) json_response(["error"=>"Prepare failed", "db_error"=>$conn->error], 500);
    $stmt->bind_param("ssssssi", $id, $org, $name, $description, $departmentId, $reportTo, $isActive);
    if (!$stmt->execute()) json_response(["error"=>"Execute failed", "db_error"=>$stmt->error], 500);
    json_response(["success"=>true, "id"=>$id], 201);
}

if ($method === "PUT") {
    $id = trim((string)($data["id"] ?? ""));
    if ($id === "") json_response(["error"=>"id required"], 400);
    $name = trim((string)($data["name"] ?? ""));
    if ($name === "") json_response(["error"=>"name required"], 400);

    $description = (string)($data["description"] ?? "");
    $departmentId = (string)($data["departmentId"] ?? $data["department_id"] ?? "");
    $reportTo = (string)($data["reportTo"] ?? $data["report_to"] ?? "");
    $isActive = !isset($data["is_active"]) ? 1 : ((int)!empty($data["is_active"]));

    $stmt = $conn->prepare("UPDATE positions SET name=?, description=?, department_id=?, report_to=?, is_active=? WHERE id=?");
    if (!$stmt) json_response(["error"=>"Prepare failed", "db_error"=>$conn->error], 500);
    $stmt->bind_param("ssssis", $name, $description, $departmentId, $reportTo, $isActive, $id);
    if (!$stmt->execute()) json_response(["error"=>"Execute failed", "db_error"=>$stmt->error], 500);
    json_response(["success"=>true]);
}

if ($method === "DELETE") {
    $id = trim((string)($_GET["id"] ?? ($data["id"] ?? "")));
    if ($id === "") json_response(["error"=>"id required"], 400);
    $stmt = $conn->prepare("DELETE FROM positions WHERE id=?");
    if (!$stmt) json_response(["error"=>"Prepare failed", "db_error"=>$conn->error], 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(["error"=>"Execute failed", "db_error"=>$stmt->error], 500);
    json_response(["success"=>true]);
}

json_response(["error"=>"Unsupported method"], 405);
?>
