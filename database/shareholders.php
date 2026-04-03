<?php
header("Content-Type: application/json");
require "db.php";
$method=$_SERVER["REQUEST_METHOD"];
$data=json_decode(file_get_contents("php://input"),true);

if($method==="GET"){
 $r=$conn->query("SELECT * FROM shareholders");
 echo json_encode($r->fetch_all(MYSQLI_ASSOC));
 exit;
}

if($method==="POST"){
 $stmt=$conn->prepare("INSERT INTO shareholders (id,name,email,phone,share_percentage,total_shares,status) VALUES (?,?,?,?,?,?,?)");
 $stmt->bind_param("sssssss",$data["id"],$data["name"],$data["email"],$data["phone"],$data["share_percentage"],$data["total_shares"],$data["status"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="PUT"){
 $stmt=$conn->prepare("UPDATE shareholders SET name=?,email=?,phone=?,share_percentage=?,total_shares=?,status=? WHERE id=?");
 $stmt->bind_param("sssssss",$data["name"],$data["email"],$data["phone"],$data["share_percentage"],$data["total_shares"],$data["status"],$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="DELETE"){
 $stmt=$conn->prepare("DELETE FROM shareholders WHERE id=?");
 $stmt->bind_param("s",$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}
?>