<?php
header("Content-Type: application/json");
require "db.php";
$method=$_SERVER["REQUEST_METHOD"];
$data=json_decode(file_get_contents("php://input"),true);

if($method==="GET"){
 $r=$conn->query("SELECT * FROM petty_cash");
 echo json_encode($r->fetch_all(MYSQLI_ASSOC));
 exit;
}

if($method==="POST"){
 $stmt=$conn->prepare("INSERT INTO petty_cash (id,description,date,amount,allocation_type) VALUES (?,?,?,?,?)");
 $stmt->bind_param("sssss",$data["id"],$data["description"],$data["date"],$data["amount"],$data["allocation_type"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="PUT"){
 $stmt=$conn->prepare("UPDATE petty_cash SET description=?,date=?,amount=?,allocation_type=? WHERE id=?");
 $stmt->bind_param("sssss",$data["description"],$data["date"],$data["amount"],$data["allocation_type"],$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="DELETE"){
 $stmt=$conn->prepare("DELETE FROM petty_cash WHERE id=?");
 $stmt->bind_param("s",$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}
?>