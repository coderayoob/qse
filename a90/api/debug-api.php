<?php
// Detailed API Debug Script
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");

$debug_info = [
    "timestamp" => date('Y-m-d H:i:s'),
    "php_version" => phpversion(),
    "current_directory" => __DIR__,
    "script_filename" => $_SERVER['SCRIPT_FILENAME'] ?? 'unknown',
    "request_uri" => $_SERVER['REQUEST_URI'] ?? 'unknown'
];

// Test 1: Check if db.php exists
$db_file = __DIR__ . '/db.php';
$debug_info["db_file_exists"] = file_exists($db_file);
$debug_info["db_file_readable"] = is_readable($db_file);

if (file_exists($db_file)) {
    $debug_info["db_file_size"] = filesize($db_file);
    $debug_info["db_file_modified"] = date('Y-m-d H:i:s', filemtime($db_file));
}

// Test 2: Try to include db.php and catch any errors
try {
    ob_start();
    require_once "db.php";
    $included_content = ob_get_clean();
    
    $debug_info["db_included"] = true;
    $debug_info["included_output"] = $included_content;
    $debug_info["connection_object"] = isset($conn) ? "exists" : "missing";
    
    if (isset($conn)) {
        $debug_info["connection_status"] = $conn->connect_error ? "failed" : "success";
        $debug_info["connection_error"] = $conn->connect_error;
        
        // Test a simple query
        if (!$conn->connect_error) {
            try {
                $result = $conn->query("SELECT 1 as test");
                $debug_info["query_result"] = $result ? "success" : "failed";
                $debug_info["query_error"] = $conn->error;
            } catch (Exception $e) {
                $debug_info["query_exception"] = $e->getMessage();
            }
        }
    }
} catch (Exception $e) {
    $debug_info["db_include_error"] = $e->getMessage();
    $debug_info["db_included"] = false;
}

// Test 3: Check database configuration
if (file_exists($db_file)) {
    $db_content = file_get_contents($db_file);
    $debug_info["db_content_preview"] = substr($db_content, 0, 500);
    
    // Look for database credentials
    if (preg_match('/\$host\s*=\s*"([^"]+)"/', $db_content, $matches)) {
        $debug_info["db_host"] = $matches[1];
    }
    if (preg_match('/\$db\s*=\s*"([^"]+)"/', $db_content, $matches)) {
        $debug_info["db_name"] = $matches[1];
    }
    if (preg_match('/\$user\s*=\s*"([^"]+)"/', $db_content, $matches)) {
        $debug_info["db_user"] = $matches[1];
    }
}

echo json_encode($debug_info, JSON_PRETTY_PRINT);
?>