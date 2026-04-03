<?php
/**
 * Test script to diagnose users.php API issues
 * Upload this to your server and visit it in browser, then paste the output here
 */

ini_set('display_errors', 1);
error_reporting(E_ALL);

$host = "localhost";
$db   = "a90_in001_BAV";
$user = "a90_in001_bav";
$pass = "Bluearrow@26";

echo "=== Users API Diagnostic ===\n\n";

// Test 1: DB connection
echo "1. Testing database connection...\n";
$conn = new mysqli($host, $user, $pass, $db);
if ($conn->connect_error) {
    echo "ERROR: " . $conn->connect_error . "\n";
    exit;
}
echo "✓ Connected\n\n";

// Test 2: Check users table schema
echo "2. Checking users table schema...\n";
$result = $conn->query("DESCRIBE users");
if (!$result) {
    echo "ERROR: " . $conn->error . "\n";
    exit;
}
echo "Columns in users table:\n";
while ($row = $result->fetch_assoc()) {
    echo "  - {$row['Field']} ({$row['Type']}) " . ($row['Null'] === 'YES' ? 'NULL' : 'NOT NULL') . "\n";
}
echo "\n";

// Test 3: List existing users
echo "3. Existing users in database:\n";
$result = $conn->query("SELECT id, username, role FROM users");
if (!$result) {
    echo "ERROR: " . $conn->error . "\n";
} else {
    $count = 0;
    while ($row = $result->fetch_assoc()) {
        echo "  - ID:{$row['id']}, Username:{$row['username']}, Role:{$row['role']}\n";
        $count++;
    }
    echo "  Total: $count users\n";
}
echo "\n";

// Test 4: Try INSERT
echo "4. Testing INSERT (creating testuser1)...\n";
$username = 'testuser1_' . time();
$password = 'TestPass123';
$role = 'user';
$name = 'Test User';
$isActive = 1;

$stmt = $conn->prepare("INSERT INTO users (username, password, role, name, isActive) VALUES (?,?,?,?,?)");
if (!$stmt) {
    echo "ERROR preparing statement: " . $conn->error . "\n";
    echo "SQL: INSERT INTO users (username, password, role, name, isActive) VALUES (?,?,?,?,?)\n";
} else {
    $stmt->bind_param("ssssi", $username, $password, $role, $name, $isActive);
    if (!$stmt->execute()) {
        echo "ERROR executing statement: " . $stmt->error . "\n";
    } else {
        $new_id = $stmt->insert_id;
        echo "✓ Successfully inserted user ID $new_id\n";
        echo "  Username: $username\n";
        echo "  Password: $password\n";
    }
    $stmt->close();
}

$conn->close();
?>
