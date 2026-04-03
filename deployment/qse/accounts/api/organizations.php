<?php
header("Content-Type: application/json");
require_once "db.php";

function json_response($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function ensure_organizations_table($conn) {
    static $checked = false;
    if ($checked) return;
    $checked = true;

    $sql = "CREATE TABLE IF NOT EXISTS `organizations` (
        `id` VARCHAR(64) NOT NULL,
        `name` VARCHAR(255) NOT NULL,
        `description` LONGTEXT NULL,
        `address` LONGTEXT NULL,
        `phone` VARCHAR(64) NULL,
        `email` VARCHAR(255) NULL,
        `is_active` TINYINT(1) NOT NULL DEFAULT 1,
        `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (`id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

    if (!$conn->query($sql)) {
        json_response(["error" => "Failed to ensure organizations table", "db_error" => $conn->error], 500);
    }
}

function normalize_is_active($data) {
    $input = array_key_exists("is_active", $data) ? $data["is_active"] : ($data["isActive"] ?? 1);
    return (int)!empty($input);
}

ensure_organizations_table($conn);
$method = $_SERVER["REQUEST_METHOD"] ?? "GET";

if ($method === "GET") {
    $id = trim((string)($_GET["id"] ?? ""));
    if ($id !== "") {
        $stmt = $conn->prepare("SELECT * FROM organizations WHERE id = ? LIMIT 1");
        if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
        $stmt->bind_param("s", $id);
        if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
        $res = $stmt->get_result();
        $row = $res ? $res->fetch_assoc() : null;
        if (!$row) json_response(["error" => "Organization not found"], 404);
        json_response($row);
    }

    $res = $conn->query("SELECT * FROM organizations ORDER BY name ASC");
    if (!$res) json_response(["error" => "Query failed", "db_error" => $conn->error], 500);
    json_response($res->fetch_all(MYSQLI_ASSOC));
}

$data = json_decode(file_get_contents("php://input"), true);
if (!is_array($data)) $data = [];

if ($method === "POST") {
    $id = (string)($data["id"] ?? round(microtime(true) * 1000));
    $name = trim((string)($data["name"] ?? ""));
    if ($name === "") json_response(["error" => "name required"], 400);

    $description = (string)($data["description"] ?? "");
    $address = (string)($data["address"] ?? "");
    $phone = (string)($data["phone"] ?? "");
    $email = (string)($data["email"] ?? "");
    $isActive = normalize_is_active($data);

    $stmt = $conn->prepare("INSERT INTO organizations (id,name,description,address,phone,email,is_active) VALUES (?,?,?,?,?,?,?)");
    if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
    $stmt->bind_param("ssssssi", $id, $name, $description, $address, $phone, $email, $isActive);
    if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
    json_response(["success" => true, "id" => $id], 201);
}

if ($method === "PUT") {
    $id = trim((string)($data["id"] ?? ""));
    if ($id === "") json_response(["error" => "id required"], 400);

    $name = trim((string)($data["name"] ?? ""));
    if ($name === "") json_response(["error" => "name required"], 400);

    $description = (string)($data["description"] ?? "");
    $address = (string)($data["address"] ?? "");
    $phone = (string)($data["phone"] ?? "");
    $email = (string)($data["email"] ?? "");
    $isActive = normalize_is_active($data);

    $stmt = $conn->prepare("UPDATE organizations SET name=?, description=?, address=?, phone=?, email=?, is_active=? WHERE id=?");
    if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
    $stmt->bind_param("sssssis", $name, $description, $address, $phone, $email, $isActive, $id);
    if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
    json_response(["success" => true]);
}

if ($method === "DELETE") {
    $id = trim((string)($_GET["id"] ?? ($data["id"] ?? "")));
    if ($id === "") json_response(["error" => "id required"], 400);

    $stmt = $conn->prepare("DELETE FROM organizations WHERE id=?");
    if (!$stmt) json_response(["error" => "Prepare failed", "db_error" => $conn->error], 500);
    $stmt->bind_param("s", $id);
    if (!$stmt->execute()) json_response(["error" => "Execute failed", "db_error" => $stmt->error], 500);
    json_response(["success" => true]);
}

json_response(["error" => "Unsupported method"], 405);
?>
