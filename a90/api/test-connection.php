<?php
// Test API connection
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");

// Include database configuration
require_once "db.php";

// Test database connection
$response = [
    "status" => "success",
    "message" => "API is working",
    "timestamp" => date('Y-m-d H:i:s'),
    "database" => [
        "connected" => $conn ? true : false,
        "host" => defined('DB_HOST') ? DB_HOST : 'localhost',
        "database" => defined('DB_NAME') ? DB_NAME : '',
        "user" => defined('DB_USER') ? DB_USER : ''
    ]
];

// Test a simple query
if ($conn) {
    try {
        $result = $conn->query("SELECT 1 as test");
        if ($result) {
            $response["database"]["query_test"] = "passed";
        } else {
            $response["database"]["query_test"] = "failed";
            $response["database"]["error"] = $conn->error;
        }
    } catch (Exception $e) {
        $response["database"]["query_test"] = "error";
        $response["database"]["error"] = $e->getMessage();
    }
}

echo json_encode($response);
?>
