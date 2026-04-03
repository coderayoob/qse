<?php
ini_set("display_errors", 0);
error_reporting(E_ALL);

if (session_status() === PHP_SESSION_NONE) {
    $httpsOn = (!empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off");
    session_set_cookie_params(array(
        "lifetime" => 0,
        "path" => "/",
        "domain" => "",
        "secure" => $httpsOn,
        "httponly" => true,
        "samesite" => "Lax"
    ));
    session_start();
}

header("Content-Type: application/json; charset=utf-8");
header("X-Content-Type-Options: nosniff");
header("X-Frame-Options: DENY");
header("Referrer-Policy: no-referrer");
header("Permissions-Policy: geolocation=(), microphone=(), camera=()");

$origin = isset($_SERVER["HTTP_ORIGIN"]) ? (string)$_SERVER["HTTP_ORIGIN"] : "";
$host = isset($_SERVER["HTTP_HOST"]) ? (string)$_SERVER["HTTP_HOST"] : "";
$allowOrigin = "";
if ($origin !== "" && $host !== "") {
    $originHost = parse_url($origin, PHP_URL_HOST);
    if (is_string($originHost) && strtolower($originHost) === strtolower($host)) {
        $allowOrigin = $origin;
    }
}
if ($allowOrigin !== "") {
    header("Access-Control-Allow-Origin: " . $allowOrigin);
    header("Vary: Origin");
    header("Access-Control-Allow-Credentials: true");
}
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-User-Id, X-User-Name, X-User-Role, X-Tenant-Id");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");

if (($_SERVER["REQUEST_METHOD"] ?? "") === "OPTIONS") {
    http_response_code(200);
    echo json_encode(["ok" => true]);
    exit;
}

set_exception_handler(function ($e) {
    if (!headers_sent()) http_response_code(500);
    echo json_encode([
        "error" => "Internal server error",
        "message" => "Request failed"
    ]);
    exit;
});

if (!isset($GLOBALS["__activity_log_written"])) {
    $GLOBALS["__activity_log_written"] = false;
}

set_error_handler(function ($severity, $message, $file, $line) {
    if (!(error_reporting() & $severity)) return false;
    if (!headers_sent()) http_response_code(500);
    echo json_encode([
        "error" => "Internal server error",
        "message" => "Request failed"
    ]);
    exit;
});

register_shutdown_function(function () {
    $err = error_get_last();
    if ($err && in_array($err["type"], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) {
        if (!headers_sent()) http_response_code(500);
        echo json_encode([
            "error" => "Internal server error",
            "message" => "Request failed"
        ]);
    }
});

if (!extension_loaded("mysqli")) {
    http_response_code(500);
    echo json_encode(["error" => "mysqli extension not loaded"]);
    exit;
}

$host = "localhost";
$user = "a90_in001_bav";
$pass = "Bluearrow@26";
$dbCandidates = ["a90_in001_BAV", "a90_in001_bav"];

$conn = null;
$lastError = "";

foreach ($dbCandidates as $db) {
    $testConn = @new mysqli($host, $user, $pass, $db);
    if ($testConn && !$testConn->connect_error) {
        $conn = $testConn;
        break;
    }
    $lastError = $testConn ? (string)$testConn->connect_error : "Unknown DB connect error";
}

if (!$conn) {
    http_response_code(500);
    echo json_encode([
        "error" => "DB connection failed",
        "db_error" => $lastError
    ]);
    exit;
}

if (!$conn->set_charset("utf8mb4")) {
    http_response_code(500);
    echo json_encode([
        "error" => "Failed to set charset",
        "db_error" => $conn->error
    ]);
    exit;
}

function ensure_activity_logs_table($conn) {
    static $checked = false;
    if ($checked) return;
    $checked = true;

    $sql = "CREATE TABLE IF NOT EXISTS `activity_logs` (
        `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        `tenant_id` VARCHAR(128) NULL,
        `actor_id` VARCHAR(128) NULL,
        `actor_name` VARCHAR(255) NULL,
        `actor_role` VARCHAR(128) NULL,
        `action` VARCHAR(32) NOT NULL,
        `endpoint` VARCHAR(255) NOT NULL,
        `table_name` VARCHAR(128) NOT NULL,
        `record_id` VARCHAR(128) NULL,
        `http_method` VARCHAR(16) NULL,
        `ip_address` VARCHAR(64) NULL,
        `user_agent` TEXT NULL,
        `old_data` LONGTEXT NULL,
        `new_data` LONGTEXT NULL,
        `request_data` LONGTEXT NULL,
        `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (`id`),
        KEY `idx_activity_tenant` (`tenant_id`),
        KEY `idx_activity_actor` (`actor_id`),
        KEY `idx_activity_table_record` (`table_name`, `record_id`),
        KEY `idx_activity_created_at` (`created_at`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

    @$conn->query($sql);
}

function get_request_actor() {
    $sessionUser = get_authenticated_user();
    if (is_array($sessionUser) && !empty($sessionUser)) {
        return [
            "actor_id" => isset($sessionUser["id"]) ? (string)$sessionUser["id"] : "",
            "actor_name" => isset($sessionUser["name"]) ? (string)$sessionUser["name"] : "",
            "actor_role" => isset($sessionUser["role"]) ? (string)$sessionUser["role"] : ""
        ];
    }

    return [
        "actor_id" => isset($_SERVER["HTTP_X_USER_ID"]) ? (string)$_SERVER["HTTP_X_USER_ID"] : "",
        "actor_name" => isset($_SERVER["HTTP_X_USER_NAME"]) ? (string)$_SERVER["HTTP_X_USER_NAME"] : "",
        "actor_role" => isset($_SERVER["HTTP_X_USER_ROLE"]) ? (string)$_SERVER["HTTP_X_USER_ROLE"] : ""
    ];
}

function get_authenticated_user() {
    if (!isset($_SESSION["auth_user"]) || !is_array($_SESSION["auth_user"])) return null;
    return $_SESSION["auth_user"];
}

function require_authenticated_user() {
    $user = get_authenticated_user();
    if (!is_array($user) || empty($user["id"])) {
        http_response_code(401);
        echo json_encode(["error" => "Unauthorized"]);
        exit;
    }
    return $user;
}

function require_roles(array $roles) {
    $user = require_authenticated_user();
    $role = isset($user["role"]) ? strtolower((string)$user["role"]) : "";
    $allowed = array_map(function ($r) { return strtolower((string)$r); }, $roles);
    if (!in_array($role, $allowed, true)) {
        http_response_code(403);
        echo json_encode(["error" => "Forbidden"]);
        exit;
    }
    return $user;
}

function write_activity_log($conn, $entry) {
    ensure_activity_logs_table($conn);
    $actor = get_request_actor();

    $tenantId = isset($entry["tenant_id"]) ? (string)$entry["tenant_id"] : "";
    $action = isset($entry["action"]) ? (string)$entry["action"] : "";
    $endpoint = isset($entry["endpoint"]) ? (string)$entry["endpoint"] : "";
    $tableName = isset($entry["table_name"]) ? (string)$entry["table_name"] : "";
    $recordId = isset($entry["record_id"]) ? (string)$entry["record_id"] : "";
    $httpMethod = isset($_SERVER["REQUEST_METHOD"]) ? (string)$_SERVER["REQUEST_METHOD"] : "";
    $ipAddress = isset($_SERVER["REMOTE_ADDR"]) ? (string)$_SERVER["REMOTE_ADDR"] : "";
    $userAgent = isset($_SERVER["HTTP_USER_AGENT"]) ? (string)$_SERVER["HTTP_USER_AGENT"] : "";

    $oldData = isset($entry["old_data"]) ? json_encode($entry["old_data"], JSON_UNESCAPED_UNICODE) : null;
    $newData = isset($entry["new_data"]) ? json_encode($entry["new_data"], JSON_UNESCAPED_UNICODE) : null;
    $requestData = isset($entry["request_data"]) ? json_encode($entry["request_data"], JSON_UNESCAPED_UNICODE) : null;

    $sql = "INSERT INTO `activity_logs`
        (`tenant_id`,`actor_id`,`actor_name`,`actor_role`,`action`,`endpoint`,`table_name`,`record_id`,`http_method`,`ip_address`,`user_agent`,`old_data`,`new_data`,`request_data`)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)";

    $stmt = @$conn->prepare($sql);
    if (!$stmt) return false;

    $actorId = $actor["actor_id"];
    $actorName = $actor["actor_name"];
    $actorRole = $actor["actor_role"];
    $stmt->bind_param(
        "ssssssssssssss",
        $tenantId,
        $actorId,
        $actorName,
        $actorRole,
        $action,
        $endpoint,
        $tableName,
        $recordId,
        $httpMethod,
        $ipAddress,
        $userAgent,
        $oldData,
        $newData,
        $requestData
    );

    $ok = @$stmt->execute();
    if ($ok) $GLOBALS["__activity_log_written"] = true;
    return $ok;
}

function auto_write_activity_log_if_needed($conn) {
    if (($GLOBALS["__activity_log_written"] ?? false) === true) return;
    $method = strtoupper((string)($_SERVER["REQUEST_METHOD"] ?? ""));
    if (!in_array($method, array("POST", "PUT", "PATCH", "DELETE"), true)) return;

    $scriptName = (string)($_SERVER["SCRIPT_NAME"] ?? "");
    $endpoint = basename($scriptName !== "" ? $scriptName : (string)($_SERVER["PHP_SELF"] ?? ""));
    if ($endpoint === "") return;
    if ($endpoint === "activity_logs.php") return;

    $tableName = preg_replace('/\.php$/i', '', $endpoint);
    if ($tableName === null || $tableName === "") $tableName = "unknown";

    $action = "update";
    if ($method === "POST") $action = "create";
    if ($method === "DELETE") $action = "delete";

    $tenantHeader = isset($_SERVER["HTTP_X_TENANT_ID"]) ? (string)$_SERVER["HTTP_X_TENANT_ID"] : "";

    $requestData = array(
        "auto_logged" => true,
        "query" => $_GET,
        "post" => $_POST
    );

    write_activity_log($conn, array(
        "tenant_id" => $tenantHeader,
        "action" => $action,
        "endpoint" => $endpoint,
        "table_name" => $tableName,
        "record_id" => isset($_GET["id"]) ? (string)$_GET["id"] : "",
        "old_data" => null,
        "new_data" => null,
        "request_data" => $requestData
    ));
}

register_shutdown_function(function () use ($conn) {
    if (isset($conn) && $conn instanceof mysqli) {
        auto_write_activity_log_if_needed($conn);
    }
});
