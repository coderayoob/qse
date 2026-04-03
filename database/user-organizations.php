<?php
header("Content-Type: application/json");
require_once "db.php";

$method=$_SERVER["REQUEST_METHOD"];

switch($method){

case "GET":
  $user=$_GET["userId"]??null;

  $sql="SELECT * FROM user_organizations";
  $params=[];

  if($user){$sql.=" WHERE user_id=?";$params[]=$user;}

  $stmt=sqlsrv_query($conn,$sql,$params);
  $data=[];
  while($r=sqlsrv_fetch_array($stmt,SQLSRV_FETCH_ASSOC))$data[]=$r;
  echo json_encode($data);
break;

case "POST":
  $d=json_decode(file_get_contents("php://input"),true);

  $sql="INSERT INTO user_organizations (id,user_id,organization_id,role_id,branch_id,department_id,position_id,joined_at,is_active)
        VALUES (NEWID(),?,?,?,?,?,?,GETDATE(),1)";

  $ok=sqlsrv_query($conn,$sql,[
    $d["userId"],
    $d["organizationId"],
    $d["roleId"],
    $d["branchId"]??null,
    $d["departmentId"]??null,
    $d["positionId"]??null
  ]);

  echo json_encode(["success"=>$ok?true:false]);
break;

}
?>