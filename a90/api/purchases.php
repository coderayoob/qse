<?php
header("Content-Type: application/json");
require "db.php";

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    $res = $conn->query("SELECT * FROM purchases");
    echo json_encode($res->fetch_all(MYSQLI_ASSOC));
}
?>
