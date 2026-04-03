<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

$host = "localhost";
$db   = "a90_in001_BAV";
$user = "a90_in001_bav";
$pass = "Bluearrow@26";

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

echo "Connected to database.\n";

// Create users table
$createTableSQL = "CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'user',
  name VARCHAR(255),
  isActive TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

if ($conn->query($createTableSQL) === TRUE) {
    echo "✓ users table created or already exists.\n";
} else {
    echo "✗ Error creating table: " . $conn->error . "\n";
    exit;
}

// Insert seed admin user
$insertSQL = "INSERT INTO users (username, password, role, name, isActive) 
              VALUES ('A90', 'A90@2026', 'super_admin', 'Super Admin A90', 1)
              ON DUPLICATE KEY UPDATE password=VALUES(password), role=VALUES(role), name=VALUES(name)";

if ($conn->query($insertSQL) === TRUE) {
    echo "✓ Seeded admin user (A90).\n";
} else {
    echo "✗ Error seeding user: " . $conn->error . "\n";
    exit;
}

// Verify
$result = $conn->query("SELECT id, username, role FROM users WHERE username='A90'");
if ($result && $result->num_rows > 0) {
    $row = $result->fetch_assoc();
    echo "✓ Verified: User " . $row['username'] . " (id=" . $row['id'] . ", role=" . $row['role'] . ")\n";
} else {
    echo "✗ Verification failed.\n";
}

echo "\nDone!\n";
$conn->close();
?>
