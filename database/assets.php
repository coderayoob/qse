<?php
header("Content-Type: application/json");
require "db.php";
$method=$_SERVER["REQUEST_METHOD"];
$data=json_decode(file_get_contents("php://input"),true);

if($method==="GET"){
 $r=$conn->query("SELECT * FROM assets");
 echo json_encode($r->fetch_all(MYSQLI_ASSOC));
 exit;
}

if($method==="POST"){
 $stmt=$conn->prepare("INSERT INTO assets (id,name,category,purchase_date,purchase_value,current_value,status) VALUES (?,?,?,?,?,?,?)");
 $stmt->bind_param("sssssss",$data["id"],$data["name"],$data["category"],$data["purchase_date"],$data["purchase_value"],$data["current_value"],$data["status"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="PUT"){
 $stmt=$conn->prepare("UPDATE assets SET name=?,category=?,purchase_date=?,purchase_value=?,current_value=?,status=? WHERE id=?");
 $stmt->bind_param("sssssss",$data["name"],$data["category"],$data["purchase_date"],$data["purchase_value"],$data["current_value"],$data["status"],$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="DELETE"){
 $stmt=$conn->prepare("DELETE FROM assets WHERE id=?");
 $stmt->bind_param("s",$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}
?>