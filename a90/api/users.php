<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);

header("Content-Type: application/json");

require "db.php";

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
    // Test/debug endpoint
    if ($method === 'GET' && isset($_GET['debug'])) {
        $debug = [
            "php_version" => phpversion(),
            "db_connected" => isset($conn),
            "db_error" => $conn->connect_error ?? null
        ];
        
        // Get table schema
        $schema = [];
        $result = $conn->query("DESCRIBE users");
        if ($result) {
            while ($row = $result->fetch_assoc()) {
                $schema[] = $row;
            }
        }
        $debug["table_schema"] = $schema;
        
        // Get existing users count
        $result = $conn->query("SELECT COUNT(*) as cnt FROM users");
        $row = $result->fetch_assoc();
        $debug["users_count"] = $row['cnt'];
        
        json_response($debug);
    }

    if ($method === 'GET') {
        $res = $conn->query("SELECT id, username, role, name, isActive FROM users ORDER BY id DESC");
        $rows = $res ? $res->fetch_all(MYSQLI_ASSOC) : [];
        json_response($rows);
    }

    if ($method === 'POST') {
        $raw = file_get_contents('php://input');
        log_msg("POST raw body: $raw");
        
        $data = json_decode($raw, true);
        if (!$data) {
            log_msg("JSON decode failed");
            json_response(["error"=>"Invalid JSON"], 400);
        }

        $username = trim($data['username'] ?? '');
        $password = $data['password'] ?? '';
        $role = $data['role'] ?? 'user';
        $name = $data['name'] ?? '';
        $isActive = isset($data['isActive']) ? ($data['isActive'] ? 1 : 0) : 1;

        log_msg("POST data: username=$username, password=$password, role=$role, name=$name, isActive=$isActive");

        if ($username === '' || $password === '') {
            log_msg("Validation failed: username or password empty");
            json_response(["error"=>"username and password required"], 400);
        }

        // ensure unique username
        $stmt = $conn->prepare("SELECT id FROM users WHERE username = ? LIMIT 1");
        if (!$stmt) {
            log_msg("Prepare failed (check unique): " . $conn->error);
            json_response(["error"=>"Prepare failed","db"=>$conn->error], 500);
        }
        $stmt->bind_param("s", $username);
        $stmt->execute();
        $result = $stmt->get_result();
        if ($result && $result->fetch_assoc()) {
            log_msg("Username already exists: $username");
            json_response(["error"=>"username exists"], 400);
        }
        $stmt->close();

        log_msg("Attempting INSERT with: username=$username, role=$role, name=$name, isActive=$isActive");
        $passwordHash = password_hash((string)$password, PASSWORD_DEFAULT);
        
        $stmt = $conn->prepare("INSERT INTO users (username, password, role, name, isActive) VALUES (?,?,?,?,?)");
        if (!$stmt) {
            log_msg("Prepare failed (INSERT): " . $conn->error);
            json_response(["error"=>"Prepare failed","db"=>$conn->error], 500);
        }
        
        if (!$stmt->bind_param("ssssi", $username, $passwordHash, $role, $name, $isActive)) {
            log_msg("bind_param failed: " . $stmt->error);
            json_response(["error"=>"bind_param failed","db"=>$stmt->error], 500);
        }
        
        if (!$stmt->execute()) {
            log_msg("execute failed: " . $stmt->error);
            json_response(["error"=>"Execute failed","db"=>$stmt->error], 500);
        }

        $new_id = $stmt->insert_id;
        $stmt->close();
        
        log_msg("INSERT successful: new_id=$new_id");
        json_response(["success"=>true, "id"=>$new_id], 201);
    }

    if ($method === 'PUT') {
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data) json_response(["error"=>"Invalid JSON"], 400);
        
        $id = intval($data['id'] ?? 0);
        if ($id <= 0) json_response(["error"=>"Invalid id"], 400);

        $username = $data['username'] ?? null;
        $password = $data['password'] ?? null;
        $role = $data['role'] ?? null;
        $name = $data['name'] ?? null;
        $isActive = isset($data['isActive']) ? ($data['isActive'] ? 1 : 0) : null;

        // Build update dynamically with only supported fields
        $fields = [];
        $types = '';
        $values = [];
        
        if ($username !== null) { 
            $fields[] = 'username=?'; 
            $types .= 's'; 
            $values[] = $username; 
        }
        if ($password !== null) {
            $password = password_hash((string)$password, PASSWORD_DEFAULT);
            $fields[] = 'password=?'; 
            $types .= 's'; 
            $values[] = $password; 
        }
        if ($role !== null) { 
            $fields[] = 'role=?'; 
            $types .= 's'; 
            $values[] = $role; 
        }
        if ($name !== null) { 
            $fields[] = 'name=?'; 
            $types .= 's'; 
            $values[] = $name; 
        }
        if ($isActive !== null) { 
            $fields[] = 'isActive=?'; 
            $types .= 'i'; 
            $values[] = $isActive; 
        }

        if (count($fields) === 0) {
            json_response(["error"=>"No fields to update"], 400);
        }

        $sql = "UPDATE users SET " . implode(', ', $fields) . " WHERE id=?";
        $types .= 'i';
        $values[] = $id;

        $stmt = $conn->prepare($sql);
        if (!$stmt) json_response(["error"=>"Prepare failed","db"=>$conn->error, "sql"=>$sql], 500);

        // bind_param requires references
        $bind_params = [$types];
        foreach ($values as $i => $v) {
            $bind_params[] = &$values[$i];
        }
        call_user_func_array([$stmt, 'bind_param'], $bind_params);

        if (!$stmt->execute()) json_response(["error"=>"Execute failed","db"=>$stmt->error], 500);
        
        $stmt->close();
        json_response(["success"=>true]);
    }

    if ($method === 'DELETE') {
        if (!isset($_GET['id']) || !is_numeric($_GET['id'])) {
            json_response(["error"=>"Invalid id"], 400);
        }
        $id = intval($_GET['id']);
        
        $stmt = $conn->prepare("DELETE FROM users WHERE id=?");
        if (!$stmt) json_response(["error"=>"Prepare failed","db"=>$conn->error], 500);
        $stmt->bind_param('i', $id);
        if (!$stmt->execute()) json_response(["error"=>"Execute failed","db"=>$stmt->error], 500);
        
        $stmt->close();
        json_response(["success"=>true]);
    }

    json_response(["error"=>"Unsupported method"], 405);

} catch (Throwable $ex) {
    log_msg("Exception: " . $ex->getMessage() . "\nTrace: " . $ex->getTraceAsString());
    http_response_code(500);
    echo json_encode([
        "error"=>"Exception", 
        "message"=>$ex->getMessage(),
        "trace"=>$ex->getTraceAsString()
    ]);
    exit;
}
?>
