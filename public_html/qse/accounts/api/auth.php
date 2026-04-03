<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);

header("Content-Type: application/json");
require "db.php";

// Accept JSON or form-encoded POST
$raw = file_get_contents("php://input");
$data = json_decode($raw, true);
if (!is_array($data)) {
    // fallback to $_POST
    $data = $_POST;
}

$username = isset($data["username"]) ? trim($data["username"]) : '';
$password = isset($data["password"]) ? $data["password"] : '';

if ($username === '' || $password === '') {
    echo json_encode(["success" => false, "message" => "username and password required"]);
    exit;
}

// Lookup user (case-insensitive depending on collation)
$stmt = $conn->prepare("SELECT id, username, password, role, name FROM users WHERE username = ? LIMIT 1");
if (!$stmt) {
    echo json_encode(["success" => false, "message" => "Prepare failed", "db" => $conn->error]);
    exit;
}

$stmt->bind_param("s", $username);
$stmt->execute();
$result = $stmt->get_result();

if (!$result) {
    echo json_encode(["success" => false, "message" => "Query failed"]);
    exit;
}

$user = $result->fetch_assoc();
if (!$user) {
    echo json_encode(["success" => false, "message" => "User not found"]);
    exit;
}

// Support both hashed and legacy plain-text passwords.
$storedPassword = (string)$user['password'];
$passwordOk = false;
if ($storedPassword !== "" && password_verify($password, $storedPassword)) {
    $passwordOk = true;
} elseif ($password === $storedPassword) {
    $passwordOk = true;
}

if ($passwordOk) {
    // remove password before returning
    unset($user['password']);
    // normalize isActive
    $user['isActive'] = isset($user['isActive']) ? (bool)$user['isActive'] : true;
    echo json_encode(["success" => true, "user" => $user]);
    exit;
} else {
    echo json_encode(["success" => false, "message" => "Wrong password"]);
    exit;
}

?>
