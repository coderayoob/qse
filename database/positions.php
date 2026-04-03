<?php
header("Content-Type: application/json");
require_once "db.php";

$method=$_SERVER["REQUEST_METHOD"];

switch($method){

case "GET":
  $org=$_GET["organizationId"]??null;
  $sql="SELECT * FROM positions";
  $params=[];
  if($org){$sql.=" WHERE organization_id=?";$params[]=$org;}

  $stmt=sqlsrv_query($conn,$sql,$params);
  $data=[];
  while($r=sqlsrv_fetch_array($stmt,SQLSRV_FETCH_ASSOC))$data[]=$r;
  echo json_encode($data);
break;

case "POST":
  $d=json_decode(file_get_contents("php://input"),true);

  $sql="INSERT INTO positions (id,organization_id,name,description,department_id,report_to,created_at,updated_at,is_active)
        VALUES (NEWID(),?,?,?,?,?,GETDATE(),GETDATE(),1)";

  $ok=sqlsrv_query($conn,$sql,[
    $d["organizationId"],
    $d["name"],
    $d["description"]??"",
    $d["departmentId"]??null,
    $d["reportTo"]??null
  ]);

  echo json_encode(["success"=>$ok?true:false]);
break;

case "PUT":
  $d=json_decode(file_get_contents("php://input"),true);

  $sql="UPDATE positions SET name=?,description=?,department_id=?,report_to=?,updated_at=GETDATE()
        WHERE id=?";

  $ok=sqlsrv_query($conn,$sql,[
    $d["name"],
    $d["description"],
    $d["departmentId"],
    $d["reportTo"],
    $d["id"]
  ]);

  echo json_encode(["success"=>$ok?true:false]);
break;

case "DELETE":
  $id=$_GET["id"];
  $ok=sqlsrv_query($conn,"DELETE FROM positions WHERE id=?",[$id]);
  echo json_encode(["success"=>$ok?true:false]);
break;

}
?>