<?php
require_once("../config/db.php");

$data = json_decode(file_get_contents("php://input"));

if (!isset($data->email) || !isset($data->password)) {
    echo json_encode([
        "status" => false,
        "message" => "Invalid input"
    ]);
    exit();
}

$email = $conn->real_escape_string($data->email);
$password = $data->password;

$query = "SELECT * FROM users WHERE email='$email' LIMIT 1";
$result = $conn->query($query);

if ($result->num_rows > 0) {
    $user = $result->fetch_assoc();

    if (password_verify($password, $user['password'])) {
        unset($user['password']); // remove password from response

        echo json_encode([
            "status" => true,
            "message" => "Login successful",
            "user" => $user
        ]);
    } else {
        echo json_encode([
            "status" => false,
            "message" => "Incorrect password"
        ]);
    }
} else {
    echo json_encode([
        "status" => false,
        "message" => "User not found"
    ]);
}
?>
