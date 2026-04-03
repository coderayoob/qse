<?php
header("Content-Type: application/json");
require_once "db.php";

$method = $_SERVER["REQUEST_METHOD"];

switch ($method) {

  case "GET":
    $stmt = sqlsrv_query($conn, "SELECT * FROM organizations ORDER BY name");
    $data = [];
    while ($row = sqlsrv_fetch_array($stmt, SQLSRV_FETCH_ASSOC)) {
      $data[] = $row;
    }
    echo json_encode($data);
    break;

  case "POST":
    $d = json_decode(file_get_contents("php://input"), true);

    $sql = "INSERT INTO organizations (id,name,description,address,phone,email,created_at,updated_at,is_active)
            VALUES (NEWID(),?,?,?,?,?,GETDATE(),GETDATE(),1)";

    $params = [
      $d["name"],
      $d["description"] ?? "",
      $d["address"] ?? "",
      $d["phone"] ?? "",
      $d["email"] ?? ""
    ];

    $ok = sqlsrv_query($conn, $sql, $params);
    echo json_encode(["success"=>$ok?true:false]);
    break;

  case "PUT":
    $d = json_decode(file_get_contents("php://input"), true);

    $sql = "UPDATE organizations
            SET name=?,description=?,address=?,phone=?,email=?,updated_at=GETDATE()
            WHERE id=?";

    $params = [
      $d["name"],
      $d["description"],
      $d["address"],
      $d["phone"],
      $d["email"],
      $d["id"]
    ];

    $ok = sqlsrv_query($conn, $sql, $params);
    echo json_encode(["success"=>$ok?true:false]);
    break;

  case "DELETE":
    $id = $_GET["id"];
    $ok = sqlsrv_query($conn,"DELETE FROM organizations WHERE id=?",[$id]);
    echo json_encode(["success"=>$ok?true:false]);
    break;
}
?>