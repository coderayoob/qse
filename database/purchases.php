<?php
header("Content-Type: application/json");
require "db.php";
$method=$_SERVER["REQUEST_METHOD"];
$data=json_decode(file_get_contents("php://input"),true);

if($method==="GET"){
 $r=$conn->query("SELECT * FROM purchases");
 echo json_encode($r->fetch_all(MYSQLI_ASSOC));
 exit;
}

if($method==="POST"){
 $stmt=$conn->prepare("INSERT INTO purchases (id,project_id,item_name,quantity,unit_price,total_price,supplier,status) VALUES (?,?,?,?,?,?,?,?)");
 $stmt->bind_param("ssssssss",$data["id"],$data["project_id"],$data["item_name"],$data["quantity"],$data["unit_price"],$data["total_price"],$data["supplier"],$data["status"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="PUT"){
 $stmt=$conn->prepare("UPDATE purchases SET project_id=?,item_name=?,quantity=?,unit_price=?,total_price=?,supplier=?,status=? WHERE id=?");
 $stmt->bind_param("ssssssss",$data["project_id"],$data["item_name"],$data["quantity"],$data["unit_price"],$data["total_price"],$data["supplier"],$data["status"],$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="DELETE"){
 $stmt=$conn->prepare("DELETE FROM purchases WHERE id=?");
 $stmt->bind_param("s",$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}
?>