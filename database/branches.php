<?php
header("Content-Type: application/json");
require_once "db.php";

$method = $_SERVER["REQUEST_METHOD"];

switch ($method) {

  case "GET":
    $org = $_GET["organizationId"] ?? null;
    $sql = "SELECT * FROM branches";
    $params = [];

    if ($org) {
      $sql .= " WHERE organization_id=?";
      $params[] = $org;
    }

    $stmt = sqlsrv_query($conn, $sql, $params);
    $data=[];
    while($r=sqlsrv_fetch_array($stmt,SQLSRV_FETCH_ASSOC)) $data[]=$r;
    echo json_encode($data);
    break;

  case "POST":
    $d=json_decode(file_get_contents("php://input"),true);

    $sql="INSERT INTO branches (id,organization_id,name,address,phone,email,created_at,updated_at,is_active)
          VALUES (NEWID(),?,?,?,?,?,GETDATE(),GETDATE(),1)";

    $params=[
      $d["organizationId"],
      $d["name"],
      $d["address"]??"",
      $d["phone"]??"",
      $d["email"]??""
    ];

    $ok=sqlsrv_query($conn,$sql,$params);
    echo json_encode(["success"=>$ok?true:false]);
    break;

  case "PUT":
    $d=json_decode(file_get_contents("php://input"),true);

    $sql="UPDATE branches SET name=?,address=?,phone=?,email=?,updated_at=GETDATE()
          WHERE id=?";

    $params=[
      $d["name"],
      $d["address"],
      $d["phone"],
      $d["email"],
      $d["id"]
    ];

    $ok=sqlsrv_query($conn,$sql,$params);
    echo json_encode(["success"=>$ok?true:false]);
    break;

  case "DELETE":
    $id=$_GET["id"];
    $ok=sqlsrv_query($conn,"DELETE FROM branches WHERE id=?",[$id]);
    echo json_encode(["success"=>$ok?true:false]);
    break;
}
?>