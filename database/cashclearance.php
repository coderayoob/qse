<?php
header("Content-Type: application/json");
require "db.php";
$method=$_SERVER["REQUEST_METHOD"];
$data=json_decode(file_get_contents("php://input"),true);

if($method==="GET"){
 $r=$conn->query("SELECT * FROM cash_clearance");
 echo json_encode($r->fetch_all(MYSQLI_ASSOC));
 exit;
}

if($method==="POST"){
 $stmt=$conn->prepare("INSERT INTO cash_clearance (id,description,date,amount) VALUES (?,?,?,?)");
 $stmt->bind_param("ssss",$data["id"],$data["description"],$data["date"],$data["amount"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="PUT"){
 $stmt=$conn->prepare("UPDATE cash_clearance SET description=?,date=?,amount=? WHERE id=?");
 $stmt->bind_param("ssss",$data["description"],$data["date"],$data["amount"],$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="DELETE"){
 $stmt=$conn->prepare("DELETE FROM cash_clearance WHERE id=?");
 $stmt->bind_param("s",$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}
?>