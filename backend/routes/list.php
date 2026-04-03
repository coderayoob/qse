<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);

require_once("../config/db.php");
require_once("../helpers/response.php");

$sql = "SELECT * FROM projects ORDER BY id DESC";
$result = $conn->query($sql);

$projects = [];

while ($row = $result->fetch_assoc()) {
    $projects[] = $row;
}

sendResponse(true, "Projects fetched successfully", $projects);
?>
