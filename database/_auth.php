<?php
session_start();

function require_login() {
    if (!isset($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode(["error"=>"Unauthorized"]);
        exit;
    }
}

function require_admin() {
    if (!isset($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode(["error"=>"Unauthorized"]);
        exit;
    }

    if (($_SESSION['role'] ?? '') !== 'admin') {
        http_response_code(403);
        echo json_encode(["error"=>"Forbidden"]);
        exit;
    }
}