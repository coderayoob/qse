<?php
header("Content-Type: application/json");
require "db.php";

$result = $conn->query("SELECT * FROM general_expenses ORDER BY expenseDate DESC");

$expenses = [];

while ($row = $result->fetch_assoc()) {
    $expenses[] = [
        "id" => $row["id"],
        "date" => $row["expenseDate"],
        "category" => $row["category"],
        "description" => $row["description"],
        "vendor" => $row["vendor"],
        "invoiceNumber" => $row["invoiceNumber"],
        "amount" => (float)$row["amount"],
        "projectId" => $row["projectId"],
        "status" => $row["status"],
        "includeVAT" => (bool)$row["includeVAT"],
        "vatAmount" => (float)$row["vatAmount"],
        "receiptNumber" => $row["receiptNumber"]
    ];
}

echo json_encode($expenses);
?>