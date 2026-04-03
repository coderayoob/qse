<?php
header("Content-Type: application/json");
require "db.php";
$method=$_SERVER["REQUEST_METHOD"];
$data=json_decode(file_get_contents("php://input"),true);

if($method==="GET"){
 $r=$conn->query("SELECT * FROM staff_salaries");
 echo json_encode($r->fetch_all(MYSQLI_ASSOC));
 exit;
}

if($method==="POST"){
 $stmt=$conn->prepare("INSERT INTO staff_salaries (id,staff_id,date,basic_salary,total_amount) VALUES (?,?,?,?,?)");
 $stmt->bind_param("sssss",$data["id"],$data["staff_id"],$data["date"],$data["basic_salary"],$data["total_amount"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="PUT"){
 $stmt=$conn->prepare("UPDATE staff_salaries SET staff_id=?,date=?,basic_salary=?,total_amount=? WHERE id=?");
 $stmt->bind_param("sssss",$data["staff_id"],$data["date"],$data["basic_salary"],$data["total_amount"],$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}

if($method==="DELETE"){
 $stmt=$conn->prepare("DELETE FROM staff_salaries WHERE id=?");
 $stmt->bind_param("s",$data["id"]);
 $stmt->execute();
 echo json_encode(["success"=>true]);
 exit;
}
?>