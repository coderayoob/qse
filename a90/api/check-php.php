<?php
// Simple PHP Error Checker
error_reporting(E_ALL);
ini_set('display_errors', 1);

header("Content-Type: text/plain");

echo "=== PHP Error Check ===\n";
echo "PHP Version: " . phpversion() . "\n";
echo "Current Directory: " . __DIR__ . "\n";
echo "Script Filename: " . ($_SERVER['SCRIPT_FILENAME'] ?? 'unknown') . "\n";
echo "\n";

// Check if db.php exists
$db_file = __DIR__ . '/db.php';
echo "DB File Check:\n";
echo "- File exists: " . (file_exists($db_file) ? 'YES' : 'NO') . "\n";
echo "- File readable: " . (is_readable($db_file) ? 'YES' : 'NO') . "\n";

if (file_exists($db_file)) {
    echo "- File size: " . filesize($db_file) . " bytes\n";
    echo "- Last modified: " . date('Y-m-d H:i:s', filemtime($db_file)) . "\n";
    
    // Try to read first few lines
    $content = file_get_contents($db_file);
    echo "\nFirst 200 characters of db.php:\n";
    echo substr($content, 0, 200) . "\n...\n";
    
    // Try to parse for syntax errors
    echo "\n=== Attempting to include db.php ===\n";
    try {
        ob_start();
        include "db.php";
        $output = ob_get_clean();
        echo "Include successful!\n";
        echo "Output: " . ($output ? $output : '(no output)') . "\n";
        echo "Connection variable \$conn: " . (isset($conn) ? 'SET' : 'NOT SET') . "\n";
        if (isset($conn)) {
            echo "Connection error: " . ($conn->connect_error ?? 'NONE') . "\n";
        }
    } catch (ParseError $e) {
        echo "PARSE ERROR: " . $e->getMessage() . "\n";
        echo "Line: " . $e->getLine() . "\n";
    } catch (Error $e) {
        echo "FATAL ERROR: " . $e->getMessage() . "\n";
        echo "Line: " . $e->getLine() . "\n";
    } catch (Exception $e) {
        echo "EXCEPTION: " . $e->getMessage() . "\n";
    }
} else {
    echo "ERROR: db.php file not found!\n";
}

echo "\n=== PHP Configuration ===\n";
echo "MySQLi extension: " . (extension_loaded('mysqli') ? 'LOADED' : 'NOT LOADED') . "\n";
echo "PDO extension: " . (extension_loaded('pdo') ? 'LOADED' : 'NOT LOADED') . "\n";
echo "PDO MySQL: " . (extension_loaded('pdo_mysql') ? 'LOADED' : 'NOT LOADED') . "\n";

echo "\n=== End of Check ===\n";
?>