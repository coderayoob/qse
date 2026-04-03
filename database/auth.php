<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);

header("Content-Type: application/json");
session_start();

require "db.php";

// Read JSON or POST
$raw = file_get_contents("php://input");
$data = json_decode($raw, true);
if (!is_array($data)) $data = $_POST;

$username = trim($data["username"] ?? '');
$password = $data["password"] ?? '';

if ($username === '' || $password === '') {
    echo json_encode(["success"=>false,"message"=>"username and password required"]);
    exit;
}

// Get user
$stmt = $conn->prepare("
    SELECT id, username, password, role, name, isActive
    FROM users
    WHERE username = ?
    LIMIT 1
");

$stmt->bind_param("s", $username);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();

if (!$user) {
    echo json_encode(["success"=>false,"message"=>"User not found"]);
    exit;
}

// Check active
if (!$user['isActive']) {
    echo json_encode(["success"=>false,"message"=>"Account disabled"]);
    exit;
}

// Verify password (hashed)
if (!password_verify($password, $user['password'])) {
    echo json_encode(["success"=>false,"message"=>"Wrong password"]);
    exit;
}

// LOGIN SUCCESS → create session
$_SESSION['user_id'] = $user['id'];
$_SESSION['username'] = $user['username'];
$_SESSION['role'] = $user['role'];
$_SESSION['name'] = $user['name'];

// Return safe user object
echo json_encode([
    "success" => true,
    "user" => [
        "id" => $user['id'],
        "username" => $user['username'],
        "role" => $user['role'],
        "name" => $user['name']
    ]
]);