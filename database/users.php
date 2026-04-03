<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);

header("Content-Type: application/json");

session_start();
require "db.php";

/* =========================
   AUTHORIZATION
========================= */

// must be logged in
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(["error" => "Unauthorized"]);
    exit;
}

// admin only
if (($_SESSION['role'] ?? '') !== 'admin') {
    http_response_code(403);
    echo json_encode(["error" => "Forbidden"]);
    exit;
}

/* =========================
   HELPERS
========================= */

$method = $_SERVER["REQUEST_METHOD"];
$log_file = __DIR__ . '/users-api.log';

function log_msg($msg) {
    global $log_file;
    file_put_contents($log_file, date('Y-m-d H:i:s') . " | " . $msg . "\n", FILE_APPEND);
}

function json_response($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

log_msg("REQUEST: $method " . json_encode($_REQUEST));

try {

    /* =========================
       GET USERS (SAFE)
    ========================= */
    if ($method === 'GET') {

        $res = $conn->query("
            SELECT id, username, role, name, isActive
            FROM users
            ORDER BY id DESC
        ");

        $rows = $res ? $res->fetch_all(MYSQLI_ASSOC) : [];
        json_response($rows);
    }

    /* =========================
       CREATE USER
    ========================= */
    if ($method === 'POST') {

        $raw = file_get_contents('php://input');
        log_msg("POST raw: $raw");

        $data = json_decode($raw, true);
        if (!$data) json_response(["error"=>"Invalid JSON"], 400);

        $username = trim($data['username'] ?? '');
        $passwordPlain = $data['password'] ?? '';
        $role = $data['role'] ?? 'user';
        $name = $data['name'] ?? '';
        $isActive = isset($data['isActive']) ? ($data['isActive'] ? 1 : 0) : 1;

        if ($username === '' || $passwordPlain === '') {
            json_response(["error"=>"username and password required"], 400);
        }

        // check unique username
        $stmt = $conn->prepare("SELECT id FROM users WHERE username=? LIMIT 1");
        $stmt->bind_param("s", $username);
        $stmt->execute();
        if ($stmt->get_result()->fetch_assoc()) {
            json_response(["error"=>"username exists"], 400);
        }
        $stmt->close();

        // hash password
        $password = password_hash($passwordPlain, PASSWORD_DEFAULT);

        $stmt = $conn->prepare("
            INSERT INTO users (username, password, role, name, isActive)
            VALUES (?,?,?,?,?)
        ");

        $stmt->bind_param("ssssi", $username, $password, $role, $name, $isActive);

        if (!$stmt->execute()) {
            json_response(["error"=>"Insert failed","db"=>$stmt->error], 500);
        }

        json_response(["success"=>true, "id"=>$stmt->insert_id], 201);
    }

    /* =========================
       UPDATE USER
    ========================= */
    if ($method === 'PUT') {

        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data) json_response(["error"=>"Invalid JSON"], 400);

        $id = intval($data['id'] ?? 0);
        if ($id <= 0) json_response(["error"=>"Invalid id"], 400);

        $fields = [];
        $types = '';
        $values = [];

        if (isset($data['username'])) {
            $fields[] = 'username=?';
            $types .= 's';
            $values[] = $data['username'];
        }

        if (isset($data['password']) && $data['password'] !== '') {
            $fields[] = 'password=?';
            $types .= 's';
            $values[] = password_hash($data['password'], PASSWORD_DEFAULT);
        }

        if (isset($data['role'])) {
            $fields[] = 'role=?';
            $types .= 's';
            $values[] = $data['role'];
        }

        if (isset($data['name'])) {
            $fields[] = 'name=?';
            $types .= 's';
            $values[] = $data['name'];
        }

        if (isset($data['isActive'])) {
            $fields[] = 'isActive=?';
            $types .= 'i';
            $values[] = $data['isActive'] ? 1 : 0;
        }

        if (!$fields) json_response(["error"=>"No fields"], 400);

        $sql = "UPDATE users SET " . implode(', ', $fields) . " WHERE id=?";
        $types .= 'i';
        $values[] = $id;

        $stmt = $conn->prepare($sql);

        $bind = [$types];
        foreach ($values as $k=>$v) $bind[] = &$values[$k];
        call_user_func_array([$stmt,'bind_param'],$bind);

        if (!$stmt->execute()) {
            json_response(["error"=>"Update failed","db"=>$stmt->error], 500);
        }

        json_response(["success"=>true]);
    }

    /* =========================
       DELETE USER
    ========================= */
    if ($method === 'DELETE') {

        if (!isset($_GET['id']) || !is_numeric($_GET['id'])) {
            json_response(["error"=>"Invalid id"], 400);
        }

        $id = intval($_GET['id']);

        $stmt = $conn->prepare("DELETE FROM users WHERE id=?");
        $stmt->bind_param("i", $id);

        if (!$stmt->execute()) {
            json_response(["error"=>"Delete failed","db"=>$stmt->error], 500);
        }

        json_response(["success"=>true]);
    }

    json_response(["error"=>"Unsupported method"], 405);

} catch (Throwable $ex) {

    log_msg("Exception: ".$ex->getMessage());

    http_response_code(500);
    echo json_encode([
        "error"=>"Exception",
        "message"=>$ex->getMessage()
    ]);
}
?>