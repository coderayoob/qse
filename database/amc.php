<?php
ini_set("display_errors", 0);
error_reporting(E_ALL);
header("Content-Type: application/json; charset=utf-8");

register_shutdown_function(function () {
    $err = error_get_last();
    if ($err && in_array($err["type"], [E_ERROR,E_PARSE,E_CORE_ERROR,E_COMPILE_ERROR], true)) {
        if (!headers_sent()) http_response_code(500);
        echo json_encode([
            "error"=>"Fatal PHP error",
            "message"=>$err["message"]??"",
            "file"=>basename($err["file"]??""),
            "line"=>$err["line"]??0
        ]);
    }
});

require "db.php";

$method = $_SERVER["REQUEST_METHOD"] ?? "GET";

function json_response($d,$s=200){ http_response_code($s); echo json_encode($d); exit; }

function detect_table($conn){
    foreach(["amc_contracts","AMCContracts","amc"] as $t){
        $r=@$conn->query("SELECT 1 FROM `$t` LIMIT 1");
        if($r!==false) return $t;
    }
    return "";
}

function get_cols($conn,$t){
    $c=[]; $r=@$conn->query("SHOW COLUMNS FROM `$t`");
    if($r) while($row=$r->fetch_assoc()) $c[$row["Field"]]=true;
    return $c;
}

function pick($r,$keys,$d=""){
    foreach($keys as $k) if(isset($r[$k]) && $r[$k]!=="") return $r[$k];
    return $d;
}

function parse_json_array($v){
    if(is_array($v)) return $v;
    if(!is_string($v)||trim($v)=="") return [];
    $d=json_decode($v,true);
    return is_array($d)?$d:[];
}

function resolve_vendor_id_for_fk($conn, $vendorId){
    $vendorId = trim((string)$vendorId);
    if($vendorId === "") return null;

    // Primary FK table in this schema.
    $vendorsExists = @$conn->query("SELECT 1 FROM `vendors` LIMIT 1");
    if($vendorsExists === false) return null;

    // 1) Direct match by vendors.id
    $stmt = $conn->prepare("SELECT `id` FROM `vendors` WHERE `id` = ? LIMIT 1");
    if($stmt){
        $stmt->bind_param("s", $vendorId);
        if($stmt->execute()){
            $row = $stmt->get_result()->fetch_assoc();
            if($row && isset($row["id"])) return (string)$row["id"];
        }
    }

    // 2) Match by optional code columns in vendors
    $cols = get_cols($conn, "vendors");
    foreach(["vendor_code","code","Id"] as $codeCol){
        if(!isset($cols[$codeCol])) continue;
        $sql = "SELECT `id` FROM `vendors` WHERE `$codeCol` = ? LIMIT 1";
        $stmt = $conn->prepare($sql);
        if(!$stmt) continue;
        $stmt->bind_param("s", $vendorId);
        if(!$stmt->execute()) continue;
        $row = $stmt->get_result()->fetch_assoc();
        if($row && isset($row["id"])) return (string)$row["id"];
    }

    // 3) Legacy mapping: incoming ID exists in `Vendors` table; map via business fields
    $legacyExists = @$conn->query("SELECT 1 FROM `Vendors` LIMIT 1");
    if($legacyExists !== false){
        $legacyCols = get_cols($conn, "Vendors");
        $legacyIdCol = isset($legacyCols["Id"]) ? "Id" : (isset($legacyCols["id"]) ? "id" : "");
        if($legacyIdCol !== ""){
            $stmt = $conn->prepare("SELECT * FROM `Vendors` WHERE `$legacyIdCol` = ? LIMIT 1");
            if($stmt){
                $stmt->bind_param("s", $vendorId);
                if($stmt->execute()){
                    $legacyRow = $stmt->get_result()->fetch_assoc();
                    if($legacyRow){
                        $pairs = [
                            ["Company","company"],
                            ["Email","email"],
                            ["Phone","phone"],
                            ["Name","name"]
                        ];
                        foreach($pairs as $pair){
                            $legacyCol = $pair[0];
                            $vendorsCol = $pair[1];
                            if(!isset($cols[$vendorsCol])) continue;
                            $val = trim((string)($legacyRow[$legacyCol] ?? ""));
                            if($val === "") continue;
                            $stmt2 = $conn->prepare("SELECT `id` FROM `vendors` WHERE `$vendorsCol` = ? LIMIT 1");
                            if(!$stmt2) continue;
                            $stmt2->bind_param("s", $val);
                            if(!$stmt2->execute()) continue;
                            $row2 = $stmt2->get_result()->fetch_assoc();
                            if($row2 && isset($row2["id"])) return (string)$row2["id"];
                        }

                        // If still not found, auto-create a minimal vendors row from legacy data.
                        $fieldMap = [
                            "company" => "Company",
                            "name" => "Name",
                            "email" => "Email",
                            "phone" => "Phone",
                            "type" => "Type",
                            "status" => "Status"
                        ];
                        $insertCols = [];
                        $insertVals = [];
                        foreach($fieldMap as $vendorsCol => $legacyCol){
                            if(!isset($cols[$vendorsCol])) continue;
                            $val = trim((string)($legacyRow[$legacyCol] ?? ""));
                            if($val === "") continue;
                            $insertCols[] = $vendorsCol;
                            $insertVals[] = $val;
                        }
                        if(!empty($insertCols)){
                            $marks = implode(", ", array_fill(0, count($insertCols), "?"));
                            $sqlInsert = "INSERT INTO `vendors` (`".implode("`, `", $insertCols)."`) VALUES (".$marks.")";
                            $stmtInsert = $conn->prepare($sqlInsert);
                            if($stmtInsert){
                                $types = str_repeat("s", count($insertVals));
                                $stmtInsert->bind_param($types, ...$insertVals);
                                if($stmtInsert->execute()){
                                    $newId = (string)$conn->insert_id;
                                    if($newId !== "" && $newId !== "0") return $newId;
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    return null;
}

/* ===========================
   AUTO VISIT GENERATOR
=========================== */
function generate_amc_visits($conn,$contractId,$startDate,$endDate,$freq){
    if(!$startDate||!$endDate) return;

    $map=["monthly"=>1,"quarterly"=>3,"half-yearly"=>6,"yearly"=>12];
    if(!isset($map[$freq])) return;

    $step=$map[$freq];
    $d=new DateTime($startDate);
    $end=new DateTime($endDate);
    $n=1;

    while($d<=$end){
        $visitId="visit-$contractId-$n";
        $date=$d->format("Y-m-d");

        $stmt=$conn->prepare("
            INSERT INTO amc_visits (id,contractId,scheduledDate,status)
            VALUES (?,?,?, 'pending')
            ON DUPLICATE KEY UPDATE scheduledDate=VALUES(scheduledDate)
        ");
        if($stmt){
            $stmt->bind_param("sss",$visitId,$contractId,$date);
            $stmt->execute();
        }
        $d->modify("+$step months");
        $n++;
    }
}

/* ===========================
   TABLE + COLS
=========================== */
$table=detect_table($conn);
if(!$table) json_response(["error"=>"AMC table not found"],500);
$cols=get_cols($conn,$table);

/* ===========================
   DASHBOARD
=========================== */
if($method==="GET" && isset($_GET["dashboard"])){
    $sql="SELECT 
        SUM(contract_value) totalAMC,
        SUM(payment_received) totalReceived,
        SUM(contract_value-payment_received) outstanding,
        COUNT(*) activeContracts
        FROM `$table` WHERE status='active'";
    $r=$conn->query($sql);
    $row=$r?$r->fetch_assoc():[];
    json_response(["success"=>true,"data"=>[
        "totalAMC"=>(float)($row["totalAMC"]??0),
        "totalReceived"=>(float)($row["totalReceived"]??0),
        "outstanding"=>(float)($row["outstanding"]??0),
        "activeContracts"=>(int)($row["activeContracts"]??0)
    ]]);
}

/* ===========================
   RENEWALS
=========================== */
if($method==="GET" && isset($_GET["renewals"])){
    $sql="SELECT id,vendor_id,contract_number,renewal_date
          FROM `$table`
          WHERE status='active'
          AND renewal_date<=DATE_ADD(CURDATE(),INTERVAL 30 DAY)
          ORDER BY renewal_date";
    $res=$conn->query($sql);
    $out=[];
    if($res) while($r=$res->fetch_assoc()) $out[]=$r;
    json_response(["success"=>true,"data"=>$out]);
}

/* ===========================
   UPCOMING VISITS
=========================== */
if($method==="GET" && isset($_GET["visits"])){
    $sql="SELECT v.*,c.contract_number,c.vendor_id
          FROM amc_visits v
          JOIN `$table` c ON c.id=v.contractId
          WHERE v.status='pending'
          AND v.scheduledDate BETWEEN CURDATE() AND DATE_ADD(CURDATE(),INTERVAL 30 DAY)
          ORDER BY v.scheduledDate";
    $res=$conn->query($sql);
    $out=[];
    if($res) while($r=$res->fetch_assoc()) $out[]=$r;
    json_response(["success"=>true,"data"=>$out]);
}

/* ===========================
   VISIT COMPLETE
=========================== */
if($method==="PUT" && isset($_GET["visitComplete"])){
    $d=json_decode(file_get_contents("php://input"),true);
    $id=$d["visitId"]??"";
    $notes=$d["notes"]??"";
    if(!$id) json_response(["error"=>"visitId required"],400);

    $stmt=$conn->prepare("
        UPDATE amc_visits
        SET status='completed', notes=?, completedDate=CURDATE()
        WHERE id=?
    ");
    $stmt->bind_param("ss",$notes,$id);
    $stmt->execute();
    json_response(["success"=>true]);
}

/* ===========================
   ASSIGN TECH
=========================== */
if($method==="PUT" && isset($_GET["assignTech"])){
    $d=json_decode(file_get_contents("php://input"),true);
    $id=$d["visitId"]??"";
    $tech=$d["technicianId"]??"";
    if(!$id||!$tech) json_response(["error"=>"visitId & technicianId required"],400);

    $stmt=$conn->prepare("UPDATE amc_visits SET technicianId=? WHERE id=?");
    $stmt->bind_param("ss",$tech,$id);
    $stmt->execute();
    json_response(["success"=>true]);
}

/* ===========================
   GENERATE INVOICE
=========================== */
if($method==="POST" && isset($_GET["generateInvoice"])){
    $d=json_decode(file_get_contents("php://input"),true);
    $cid=$d["contractId"]??"";
    if(!$cid) json_response(["error"=>"contractId required"],400);

    $stmt=$conn->prepare("SELECT contract_value,payment_received FROM `$table` WHERE id=?");
    $stmt->bind_param("s",$cid);
    $stmt->execute();
    $row=$stmt->get_result()->fetch_assoc();
    if(!$row) json_response(["error"=>"AMC not found"],404);

    $bal=$row["contract_value"]-$row["payment_received"];
    $inv="inv-".round(microtime(true)*1000);

    $stmt=$conn->prepare("
        INSERT INTO amc_invoices (id,contractId,invoiceDate,amount,status)
        VALUES (?, ?, CURDATE(), ?, 'unpaid')
    ");
    $stmt->bind_param("ssd",$inv,$cid,$bal);
    $stmt->execute();

    json_response(["success"=>true,"invoiceId"=>$inv,"amount"=>$bal]);
}

/* ===========================
   WHATSAPP REMINDER
=========================== */
if($method==="POST" && isset($_GET["sendReminder"])){
    $d=json_decode(file_get_contents("php://input"),true);
    $cid=$d["contractId"]??"";
    if(!$cid) json_response(["error"=>"contractId required"],400);

    $sql="SELECT c.contract_number,c.renewal_date,v.phone
          FROM `$table` c
          JOIN vendors v ON v.id=c.vendor_id
          WHERE c.id=?";
    $stmt=$conn->prepare($sql);
    $stmt->bind_param("s",$cid);
    $stmt->execute();
    $row=$stmt->get_result()->fetch_assoc();
    if(!$row) json_response(["error"=>"Data not found"],404);

    $msg="AMC Renewal Reminder\nContract: ".$row["contract_number"]."\nRenewal: ".$row["renewal_date"];

    json_response(["success"=>true,"to"=>$row["phone"],"message"=>$msg]);
}

/* ===========================
   CRUD AMC
=========================== */
if($method==="POST" || $method==="PUT"){
    $data=json_decode(file_get_contents("php://input"),true);
    if(!is_array($data)) $data=[];

    $id=$data["id"]??("amc-".round(microtime(true)*1000));
    $vendorId=$data["vendorId"]??"";
    $contractNumber=$data["contractNumber"]??"";
    $startDate=$data["startDate"]??"";
    $endDate=$data["endDate"]??"";
    $renewalDate=$data["renewalDate"]??$endDate;
    $contractValue=$data["contractValue"]??0;
    $paymentReceived=$data["paymentReceived"]??0;
    $includeVAT=!empty($data["includeVAT"])?1:0;
    $status=$data["status"]??"active";
    $visitFrequency=$data["visitFrequency"]??"monthly";
    $nextVisitDate=$data["nextVisitDate"]??"";

    $resolvedVendorId = resolve_vendor_id_for_fk($conn, $vendorId);
    if($resolvedVendorId === null || $resolvedVendorId === ""){
        json_response([
            "error"=>"Invalid vendor mapping for client_id foreign key",
            "vendorId"=>$vendorId
        ],400);
    }

    $exists=$conn->prepare("SELECT 1 FROM `$table` WHERE id=?");
    $exists->bind_param("s",$id);
    $exists->execute();
    $has=$exists->get_result()->num_rows>0;

    if($has){
        $stmt=$conn->prepare("
            UPDATE `$table`
            SET vendor_id=?,contract_number=?,start_date=?,end_date=?,
                renewal_date=?,contract_value=?,payment_received=?,
                include_vat=?,status=?,visit_frequency=?,next_visit_date=?
            WHERE id=?
        ");
        $stmt->bind_param("sssssddissss",
            $resolvedVendorId,$contractNumber,$startDate,$endDate,
            $renewalDate,$contractValue,$paymentReceived,
            $includeVAT,$status,$visitFrequency,$nextVisitDate,$id
        );
        $stmt->execute();
        json_response(["success"=>true,"id"=>$id,"mode"=>"updated"]);
    }

    $stmt=$conn->prepare("
        INSERT INTO `$table`
        (id,vendor_id,contract_number,start_date,end_date,
         renewal_date,contract_value,payment_received,
         include_vat,status,visit_frequency,next_visit_date)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    ");
    $stmt->bind_param("sssssddissss",
        $id,$resolvedVendorId,$contractNumber,$startDate,$endDate,
        $renewalDate,$contractValue,$paymentReceived,
        $includeVAT,$status,$visitFrequency,$nextVisitDate
    );
    $stmt->execute();

    generate_amc_visits($conn,$id,$startDate,$endDate,$visitFrequency);

    json_response(["success"=>true,"id"=>$id,"mode"=>"inserted"]);
}

/* ===========================
   GET ALL / SINGLE
=========================== */
if($method==="GET"){
    if(isset($_GET["id"])){
        $id=$_GET["id"];
        $stmt=$conn->prepare("SELECT * FROM `$table` WHERE id=?");
        $stmt->bind_param("s",$id);
        $stmt->execute();
        $row=$stmt->get_result()->fetch_assoc();
        json_response($row?:[]);
    }

    $res=$conn->query("SELECT * FROM `$table` ORDER BY start_date DESC");
    $out=[];
    while($r=$res->fetch_assoc()) $out[]=$r;
    json_response($out);
}

/* ===========================
   DELETE
=========================== */
if($method==="DELETE"){
    $id=$_GET["id"]??"";
    if(!$id) json_response(["error"=>"id required"],400);
    $stmt=$conn->prepare("DELETE FROM `$table` WHERE id=?");
    $stmt->bind_param("s",$id);
    $stmt->execute();
    json_response(["success"=>true]);
}

json_response(["error"=>"Unsupported"],405);
