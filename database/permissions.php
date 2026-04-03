<?php
header("Content-Type: application/json");
require_once "db.php";

$method=$_SERVER["REQUEST_METHOD"];

switch($method){

case "GET":
  $stmt=sqlsrv_query($conn,"SELECT * FROM permissions");
  $data=[];
  while($r=sqlsrv_fetch_array($stmt,SQLSRV_FETCH_ASSOC))$data[]=$r;
  echo json_encode($data);
break;

}
?>