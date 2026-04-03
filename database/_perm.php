<?php
require_once "_auth.php";

function require_role($roles) {
    require_login();

    if (!in_array($_SESSION['role'], (array)$roles)) {
        http_response_code(403);
        echo json_encode(["error"=>"Forbidden"]);
        exit;
    }
}