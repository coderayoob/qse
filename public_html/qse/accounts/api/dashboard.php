<?php
header("Content-Type: application/json");
require "db.php";

$totalRevenue = $conn->query("SELECT SUM(total_received) as v FROM projects")->fetch_assoc()["v"];
$totalExpenses = $conn->query("SELECT SUM(amount) as v FROM company_expenses")->fetch_assoc()["v"];

echo json_encode([
    "totalRevenue"=>$totalRevenue,
    "totalExpenses"=>$totalExpenses,
    "netProfit"=>$totalRevenue - $totalExpenses
]);
?>
