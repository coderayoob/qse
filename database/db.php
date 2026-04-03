<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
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
    $lastError = $testConn ? $testConn->connect_error : "Unknown DB connect error";
}

if (!$conn) {
    http_response_code(500);
    echo json_encode(["error" => "DB connection failed", "db_error" => $lastError]);
    exit;
}

$conn->set_charset("utf8mb4");
?>
