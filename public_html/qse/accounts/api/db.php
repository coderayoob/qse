<?php
ini_set("display_errors", 0);
error_reporting(E_ALL);

if (session_status() === PHP_SESSION_NONE) {
    $httpsOn = (!empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off");
    session_set_cookie_params(array(
        "lifetime" => 0,
        "path" => "/",
        "domain" => "",
        "secure" => $httpsOn,
        "httponly" => true,
        "samesite" => "Lax"
    ));
    session_start();
}
if (!isset($GLOBALS["__request_started_at"])) {
    $GLOBALS["__request_started_at"] = microtime(true);
}

header("Content-Type: application/json; charset=utf-8");
header("X-Content-Type-Options: nosniff");
header("X-Frame-Options: DENY");
header("Referrer-Policy: no-referrer");
header("Permissions-Policy: geolocation=(), microphone=(), camera=()");

$origin = isset($_SERVER["HTTP_ORIGIN"]) ? (string)$_SERVER["HTTP_ORIGIN"] : "";
$hostHeader = isset($_SERVER["HTTP_HOST"]) ? (string)$_SERVER["HTTP_HOST"] : "";
$serverName = isset($_SERVER["SERVER_NAME"]) ? (string)$_SERVER["SERVER_NAME"] : "";
$allowOrigin = "";
if ($origin !== "") {
    $originHost = parse_url($origin, PHP_URL_HOST);
    $originScheme = parse_url($origin, PHP_URL_SCHEME);
    $requestHostOnly = strtolower(trim((string)preg_replace('/:\d+$/', '', $hostHeader)));
    $serverHostOnly = strtolower(trim((string)$serverName));
    $originHostOnly = strtolower(trim((string)$originHost));
    $isSameHost = (
        ($originHostOnly !== "" && $requestHostOnly !== "" && $originHostOnly === $requestHostOnly) ||
        ($originHostOnly !== "" && $serverHostOnly !== "" && $originHostOnly === $serverHostOnly)
    );
    $isLocalDev = in_array($originHostOnly, array("localhost", "127.0.0.1"), true);
    $isHttpOrHttps = in_array(strtolower((string)$originScheme), array("http", "https"), true);
    if (($isSameHost || $isLocalDev) && $isHttpOrHttps) {
        $allowOrigin = $origin;
    }
}
if ($allowOrigin !== "") {
    header("Access-Control-Allow-Origin: " . $allowOrigin);
    header("Vary: Origin");
    header("Access-Control-Allow-Credentials: true");
}
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-User-Id, X-User-Name, X-User-Role, X-Tenant-Id");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");

if (($_SERVER["REQUEST_METHOD"] ?? "") === "OPTIONS") {
    http_response_code(200);
    echo json_encode(["ok" => true]);
    exit;
}

set_exception_handler(function ($e) {
    error_log("API exception: " . (is_object($e) && method_exists($e, "getMessage") ? $e->getMessage() : "unknown"));
    if (!headers_sent()) http_response_code(500);
    echo json_encode([
        "error" => "Internal server error",
        "message" => "Request failed"
    ]);
    exit;
});

if (!isset($GLOBALS["__activity_log_written"])) {
    $GLOBALS["__activity_log_written"] = false;
}

set_error_handler(function ($severity, $message, $file, $line) {
    if (!(error_reporting() & $severity)) return false;
    error_log("API PHP error [$severity] $message in $file:$line");

    // Do not convert warnings/notices/deprecations into API 500 responses.
    if (in_array($severity, [E_WARNING, E_NOTICE, E_USER_WARNING, E_USER_NOTICE, E_DEPRECATED, E_USER_DEPRECATED, E_STRICT], true)) {
        return true;
    }

    if (!headers_sent()) http_response_code(500);
    echo json_encode([
        "error" => "Internal server error",
        "message" => "Request failed"
    ]);
    exit;
});

register_shutdown_function(function () {
    $err = error_get_last();
    if ($err && in_array($err["type"], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) {
        if (!headers_sent()) http_response_code(500);
        echo json_encode([
            "error" => "Internal server error",
            "message" => "Request failed"
        ]);
    }
});

if (!extension_loaded("mysqli")) {
    http_response_code(500);
    echo json_encode(["error" => "mysqli extension not loaded"]);
    exit;
}
if (function_exists("mysqli_report")) {
    mysqli_report(MYSQLI_REPORT_OFF);
}

$host = "localhost";
$user = "a90_in001_BlueArrow";
$pass = "Bluearrowventures@2026";
$dbCandidates = ["a90_in001_Blue_Arrow"];

$conn = null;
$lastError = "";

foreach ($dbCandidates as $db) {
    $testConn = @new mysqli($host, $user, $pass, $db);
    if ($testConn && !$testConn->connect_error) {
        $conn = $testConn;
        break;
    }
    $lastError = $testConn ? (string)$testConn->connect_error : "Unknown DB connect error";
}

if (!$conn) {
    http_response_code(500);
    echo json_encode([
        "error" => "DB connection failed",
        "db_error" => $lastError
    ]);
    exit;
}

if (!$conn->set_charset("utf8mb4")) {
    http_response_code(500);
    echo json_encode([
        "error" => "Failed to set charset",
        "db_error" => $conn->error
    ]);
    exit;
}

function ensure_core_tables($conn) {
    static $checked = false;
    if ($checked) return;
    $checked = true;

    $queries = array(
        "CREATE TABLE IF NOT EXISTS `users` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `username` VARCHAR(100) NOT NULL,
            `password` VARCHAR(255) NOT NULL,
            `role` VARCHAR(64) NOT NULL DEFAULT 'user',
            `name` VARCHAR(255) NOT NULL DEFAULT '',
            `isActive` TINYINT(1) NOT NULL DEFAULT 1,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uk_users_username` (`username`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `staff` (
            `id` VARCHAR(64) NOT NULL,
            `staffCode` VARCHAR(64) NULL,
            `name` VARCHAR(255) NOT NULL DEFAULT '',
            `position` VARCHAR(255) NULL,
            `role` VARCHAR(255) NULL,
            `email` VARCHAR(255) NULL,
            `phone` VARCHAR(64) NULL,
            `basicSalary` DECIMAL(14,2) NULL DEFAULT 0,
            `otherAllowance` DECIMAL(14,2) NULL DEFAULT 0,
            `joinDate` DATE NULL,
            `status` VARCHAR(64) NULL DEFAULT 'active',
            `department` VARCHAR(128) NULL,
            `managerId` VARCHAR(64) NULL,
            `resignationDate` DATE NULL,
            `terminationDate` DATE NULL,
            `lastWorkingDate` DATE NULL,
            `iqamaNumber` VARCHAR(128) NULL,
            `hasCompanyInsurance` TINYINT(1) NULL DEFAULT 0,
            `insuranceCompany` VARCHAR(255) NULL,
            `insuranceStartDate` DATE NULL,
            `insuranceEndDate` DATE NULL,
            `insuranceAmount` DECIMAL(14,2) NULL DEFAULT 0,
            `insuranceType` VARCHAR(128) NULL,
            `insuranceProvider` VARCHAR(255) NULL,
            `insuranceStatus` VARCHAR(64) NULL,
            `medicalHistory` LONGTEXT NULL,
            `tenant_id` VARCHAR(128) NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `Projects` (
            `Id` VARCHAR(64) NOT NULL,
            `Name` VARCHAR(255) NOT NULL DEFAULT '',
            `ClientId` VARCHAR(64) NULL,
            `PONumber` VARCHAR(128) NULL,
            `StartDate` DATE NULL,
            `EndDate` DATE NULL,
            `Budget` DECIMAL(14,2) NULL DEFAULT 0,
            `TotalReceived` DECIMAL(14,2) NULL DEFAULT 0,
            `Status` VARCHAR(64) NULL DEFAULT 'planning',
            `Description` LONGTEXT NULL,
            `IncludeVAT` TINYINT(1) NULL DEFAULT 0,
            `VATAmount` DECIMAL(14,2) NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`Id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `ProjectVariations` (
            `Id` VARCHAR(64) NOT NULL,
            `ProjectId` VARCHAR(64) NOT NULL,
            `Description` LONGTEXT NULL,
            `Amount` DECIMAL(14,2) NULL DEFAULT 0,
            `Date` DATE NULL,
            `Status` VARCHAR(64) NULL DEFAULT 'pending',
            `Type` VARCHAR(64) NULL DEFAULT 'additional',
            `IncludeVAT` TINYINT(1) NULL DEFAULT 0,
            `VATAmount` DECIMAL(14,2) NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`Id`),
            KEY `idx_project_variations_project` (`ProjectId`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `ProjectPayments` (
            `Id` VARCHAR(64) NOT NULL,
            `ProjectId` VARCHAR(64) NOT NULL,
            `Amount` DECIMAL(14,2) NULL DEFAULT 0,
            `Date` DATE NULL,
            `Description` LONGTEXT NULL,
            `IncludeVAT` TINYINT(1) NULL DEFAULT 0,
            `VATAmount` DECIMAL(14,2) NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`Id`),
            KEY `idx_project_payments_project` (`ProjectId`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `ProjectVariationPayments` (
            `Id` VARCHAR(64) NOT NULL,
            `ProjectId` VARCHAR(64) NOT NULL,
            `Amount` DECIMAL(14,2) NULL DEFAULT 0,
            `Date` DATE NULL,
            `Description` LONGTEXT NULL,
            `IncludeVAT` TINYINT(1) NULL DEFAULT 0,
            `VATAmount` DECIMAL(14,2) NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`Id`),
            KEY `idx_project_var_payments_project` (`ProjectId`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `vendors` (
            `id` VARCHAR(64) NOT NULL,
            `company` VARCHAR(255) NULL,
            `name` VARCHAR(255) NULL,
            `commercial_registration` VARCHAR(128) NULL,
            `vat_number` VARCHAR(128) NULL,
            `address` LONGTEXT NULL,
            `email` VARCHAR(255) NULL,
            `phone` VARCHAR(64) NULL,
            `type` VARCHAR(64) NULL DEFAULT 'supplier',
            `status` VARCHAR(64) NULL DEFAULT 'active',
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `expenses` (
            `id` VARCHAR(64) NOT NULL,
            `date` DATE NULL,
            `category` VARCHAR(128) NULL,
            `description` LONGTEXT NULL,
            `vendor` VARCHAR(255) NULL,
            `vendor_id` VARCHAR(64) NULL,
            `invoiceNumber` VARCHAR(128) NULL,
            `invoice_number` VARCHAR(128) NULL,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `projectId` VARCHAR(64) NULL,
            `project_id` VARCHAR(64) NULL,
            `status` VARCHAR(64) NULL DEFAULT 'pending',
            `includeVAT` TINYINT(1) NULL DEFAULT 0,
            `include_vat` TINYINT(1) NULL DEFAULT 0,
            `vatAmount` DECIMAL(14,2) NULL DEFAULT 0,
            `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `receiptNumber` VARCHAR(128) NULL,
            `receipt_number` VARCHAR(128) NULL,
            `paymentMethod` VARCHAR(128) NULL,
            `payment_method` VARCHAR(128) NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `purchases` (
            `id` VARCHAR(64) NOT NULL,
            `project_id` VARCHAR(64) NULL,
            `projectId` VARCHAR(64) NULL,
            `item_name` VARCHAR(255) NULL,
            `itemName` VARCHAR(255) NULL,
            `quantity` DECIMAL(14,3) NULL DEFAULT 1,
            `unit_price` DECIMAL(14,2) NULL DEFAULT 0,
            `unitPrice` DECIMAL(14,2) NULL DEFAULT 0,
            `total_price` DECIMAL(14,2) NULL DEFAULT 0,
            `totalPrice` DECIMAL(14,2) NULL DEFAULT 0,
            `supplier` VARCHAR(255) NULL,
            `order_date` DATE NULL,
            `orderDate` DATE NULL,
            `delivery_date` DATE NULL,
            `deliveryDate` DATE NULL,
            `status` VARCHAR(64) NULL DEFAULT 'ordered',
            `notes` LONGTEXT NULL,
            `date` DATE NULL,
            `include_vat` TINYINT(1) NULL DEFAULT 0,
            `includeVAT` TINYINT(1) NULL DEFAULT 0,
            `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `vatAmount` DECIMAL(14,2) NULL DEFAULT 0,
            `invoice_number` VARCHAR(128) NULL,
            `invoiceNumber` VARCHAR(128) NULL,
            `allocated_by` VARCHAR(64) NULL DEFAULT 'project',
            `allocatedBy` VARCHAR(64) NULL DEFAULT 'project',
            `requires_invoice` TINYINT(1) NULL DEFAULT 0,
            `requiresInvoice` TINYINT(1) NULL DEFAULT 0,
            `invoice_attachment` LONGTEXT NULL,
            `invoiceAttachment` LONGTEXT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `invoices` (
            `id` VARCHAR(64) NOT NULL,
            `project_id` VARCHAR(64) NULL,
            `projectId` VARCHAR(64) NULL,
            `document_type` VARCHAR(32) NULL DEFAULT 'invoice',
            `invoice_no` VARCHAR(128) NULL,
            `invoice_date` DATE NULL,
            `invoice_time` VARCHAR(16) NULL,
            `invoice_type` VARCHAR(32) NULL DEFAULT 'tax',
            `customer_po_no` VARCHAR(128) NULL,
            `reference_invoice_no` VARCHAR(128) NULL,
            `note_reason` LONGTEXT NULL,
            `agreement_no` VARCHAR(128) NULL,
            `vendor_no` VARCHAR(128) NULL,
            `bank_account_no` VARCHAR(128) NULL,
            `bank_name` VARCHAR(255) NULL,
            `esv_no` VARCHAR(128) NULL,
            `period_from` DATE NULL,
            `period_to` DATE NULL,
            `order_no` VARCHAR(128) NULL,
            `shipping_date` DATE NULL,
            `delivery_date` DATE NULL,
            `payment_term` VARCHAR(128) NULL,
            `delivery_note_no` VARCHAR(128) NULL,
            `sales_person` VARCHAR(255) NULL,
            `customer_no` VARCHAR(128) NULL,
            `customer_name` VARCHAR(255) NULL,
            `customer_address` LONGTEXT NULL,
            `customer_vat` VARCHAR(128) NULL,
            `discount` DECIMAL(14,2) NULL DEFAULT 0,
            `advanced_recovery` DECIMAL(14,2) NULL DEFAULT 0,
            `vat_amount_recovery` DECIMAL(14,2) NULL DEFAULT 0,
            `subtotal` DECIMAL(14,2) NULL DEFAULT 0,
            `discounted_subtotal` DECIMAL(14,2) NULL DEFAULT 0,
            `vat_total` DECIMAL(14,2) NULL DEFAULT 0,
            `net_total` DECIMAL(14,2) NULL DEFAULT 0,
            `status` VARCHAR(64) NULL DEFAULT 'draft',
            `items_json` LONGTEXT NULL,
            `tenant_id` VARCHAR(128) NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_invoices_no` (`invoice_no`),
            KEY `idx_invoices_date` (`invoice_date`),
            KEY `idx_invoices_customer` (`customer_name`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `purchase_orders` (
            `id` VARCHAR(64) NOT NULL,
            `project_id` VARCHAR(64) NULL,
            `projectId` VARCHAR(64) NULL,
            `order_no` VARCHAR(128) NULL,
            `order_date` DATE NULL,
            `order_type` VARCHAR(32) NULL DEFAULT 'project',
            `supplier_id` VARCHAR(64) NULL,
            `supplier_name` VARCHAR(255) NULL,
            `supplier_address` LONGTEXT NULL,
            `supplier_vat` VARCHAR(128) NULL,
            `supplier_cr` VARCHAR(128) NULL,
            `contact_person` VARCHAR(255) NULL,
            `expected_delivery_date` DATE NULL,
            `payment_term` VARCHAR(128) NULL,
            `delivery_location` LONGTEXT NULL,
            `reference_no` VARCHAR(128) NULL,
            `notes` LONGTEXT NULL,
            `subtotal` DECIMAL(14,2) NULL DEFAULT 0,
            `vat_total` DECIMAL(14,2) NULL DEFAULT 0,
            `net_total` DECIMAL(14,2) NULL DEFAULT 0,
            `status` VARCHAR(64) NULL DEFAULT 'draft',
            `items_json` LONGTEXT NULL,
            `tenant_id` VARCHAR(128) NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_purchase_orders_no` (`order_no`),
            KEY `idx_purchase_orders_date` (`order_date`),
            KEY `idx_purchase_orders_supplier` (`supplier_name`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `labour_payments` (
            `id` VARCHAR(64) NOT NULL,
            `project_id` VARCHAR(64) NULL,
            `ProjectId` VARCHAR(64) NULL,
            `projectId` VARCHAR(64) NULL,
            `worker_name` VARCHAR(255) NULL,
            `WorkerName` VARCHAR(255) NULL,
            `workerName` VARCHAR(255) NULL,
            `hours_worked` DECIMAL(14,2) NULL DEFAULT 0,
            `HoursWorked` DECIMAL(14,2) NULL DEFAULT 0,
            `hoursWorked` DECIMAL(14,2) NULL DEFAULT 0,
            `hourly_rate` DECIMAL(14,2) NULL DEFAULT 0,
            `HourlyRate` DECIMAL(14,2) NULL DEFAULT 0,
            `hourlyRate` DECIMAL(14,2) NULL DEFAULT 0,
            `date` DATE NULL,
            `Date` DATE NULL,
            `description` LONGTEXT NULL,
            `Description` LONGTEXT NULL,
            `total_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `TotalAmount` DECIMAL(14,2) NULL DEFAULT 0,
            `totalAmount` DECIMAL(14,2) NULL DEFAULT 0,
            `status` VARCHAR(64) NULL DEFAULT 'pending',
            `Status` VARCHAR(64) NULL DEFAULT 'pending',
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `petty_cash` (
            `id` VARCHAR(64) NOT NULL,
            `description` LONGTEXT NULL,
            `date` DATE NULL,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `allocation_type` VARCHAR(64) NULL DEFAULT 'company-expense',
            `allocated_to_id` VARCHAR(64) NULL,
            `expense_category` VARCHAR(128) NULL,
            `issued_to` VARCHAR(255) NULL,
            `staff_id` VARCHAR(64) NULL,
            `staff_name` VARCHAR(255) NULL,
            `is_outstanding` TINYINT(1) NULL DEFAULT 0,
            `outstanding_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `project_id` VARCHAR(64) NULL,
            `include_vat` TINYINT(1) NULL DEFAULT 0,
            `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `tenant_id` VARCHAR(128) NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `cash_clearance` (
            `id` VARCHAR(64) NOT NULL,
            `description` LONGTEXT NULL,
            `date` DATE NULL,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `isCashClearance` TINYINT(1) NULL DEFAULT 1,
            `is_cash_clearance` TINYINT(1) NULL DEFAULT 1,
            `allocationType` VARCHAR(64) NULL,
            `allocation_type` VARCHAR(64) NULL,
            `allocatedToId` VARCHAR(64) NULL,
            `allocated_to_id` VARCHAR(64) NULL,
            `expenseCategory` VARCHAR(128) NULL,
            `expense_category` VARCHAR(128) NULL,
            `clearedStaffId` VARCHAR(64) NULL,
            `cleared_staff_id` VARCHAR(64) NULL,
            `clearedStaffName` VARCHAR(255) NULL,
            `cleared_staff_name` VARCHAR(255) NULL,
            `staff_id` VARCHAR(64) NULL,
            `staff_name` VARCHAR(255) NULL,
            `includeVAT` TINYINT(1) NULL DEFAULT 0,
            `include_vat` TINYINT(1) NULL DEFAULT 0,
            `vatAmount` DECIMAL(14,2) NULL DEFAULT 0,
            `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `requiresInvoice` TINYINT(1) NULL DEFAULT 0,
            `requires_invoice` TINYINT(1) NULL DEFAULT 0,
            `invoiceAttachment` LONGTEXT NULL,
            `invoice_attachment` LONGTEXT NULL,
            `clearanceFormAttachment` LONGTEXT NULL,
            `clearance_form_attachment` LONGTEXT NULL,
            `project_id` VARCHAR(64) NULL,
            `projectId` VARCHAR(64) NULL,
            `tenant_id` VARCHAR(128) NULL,
            `tenantId` VARCHAR(128) NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `subcontractors` (
            `id` VARCHAR(64) NOT NULL,
            `company` VARCHAR(255) NULL,
            `email` VARCHAR(255) NULL,
            `phone` VARCHAR(64) NULL,
            `specialty` VARCHAR(255) NULL,
            `rate` DECIMAL(14,2) NULL DEFAULT 0,
            `status` VARCHAR(64) NULL DEFAULT 'active',
            `vendorId` VARCHAR(64) NULL,
            `vendor_id` VARCHAR(64) NULL,
            `payments` LONGTEXT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `subcontractor_payments` (
            `id` VARCHAR(64) NOT NULL,
            `subcontractor_id` VARCHAR(64) NULL,
            `project_id` VARCHAR(64) NULL,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `date` DATE NULL,
            `description` LONGTEXT NULL,
            `status` VARCHAR(64) NULL DEFAULT 'pending',
            `invoice_number` VARCHAR(128) NULL,
            `include_vat` TINYINT(1) NULL DEFAULT 0,
            `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `requires_invoice` TINYINT(1) NULL DEFAULT 0,
            `invoice_attachment` LONGTEXT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `assets` (
            `id` VARCHAR(64) NOT NULL,
            `name` VARCHAR(255) NULL,
            `category` VARCHAR(128) NULL,
            `purchase_date` DATE NULL,
            `purchase_value` DECIMAL(14,2) NULL DEFAULT 0,
            `current_value` DECIMAL(14,2) NULL DEFAULT 0,
            `status` VARCHAR(64) NULL DEFAULT 'active',
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `staff_salaries` (
            `id` VARCHAR(64) NOT NULL,
            `staff_id` VARCHAR(64) NULL,
            `date` DATE NULL,
            `basic_salary` DECIMAL(14,2) NULL DEFAULT 0,
            `total_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `staff_leaves` (
            `id` VARCHAR(64) NOT NULL,
            `tenant_id` VARCHAR(128) NULL,
            `staff_id` VARCHAR(64) NULL,
            `start_date` DATE NULL,
            `end_date` DATE NULL,
            `leave_type` VARCHAR(64) NULL,
            `status` VARCHAR(64) NULL DEFAULT 'pending',
            `reason` LONGTEXT NULL,
            `days_requested` DECIMAL(8,2) NULL DEFAULT 0,
            `applied_date` DATE NULL,
            `approved_days` DECIMAL(8,2) NULL DEFAULT 0,
            `approved_by` VARCHAR(64) NULL,
            `approved_date` DATE NULL,
            `notes` LONGTEXT NULL,
            `year` INT NULL,
            `include_vat` TINYINT(1) NULL DEFAULT 0,
            `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `staff_leave_salaries` (
            `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            `tenant_id` VARCHAR(128) NULL,
            `staff_id` VARCHAR(64) NULL,
            `leave_id` VARCHAR(64) NULL,
            `days` DECIMAL(8,2) NULL DEFAULT 0,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `date` DATE NULL,
            `status` VARCHAR(64) NULL DEFAULT 'pending',
            `year` INT NULL,
            `basic_salary` DECIMAL(14,2) NULL DEFAULT 0,
            `other_allowance` DECIMAL(14,2) NULL DEFAULT 0,
            `absent_days` DECIMAL(8,2) NULL DEFAULT 0,
            `overtime_hours` DECIMAL(8,2) NULL DEFAULT 0,
            `total_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `project_id` VARCHAR(64) NULL,
            `outstanding_deduction` DECIMAL(14,2) NULL DEFAULT 0,
            `notes` LONGTEXT NULL,
            `include_vat` TINYINT(1) NULL DEFAULT 0,
            `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `staff_leave_benefits` (
            `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            `tenant_id` VARCHAR(128) NULL,
            `staff_id` VARCHAR(64) NULL,
            `leave_id` VARCHAR(64) NULL,
            `days` DECIMAL(8,2) NULL DEFAULT 0,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `date` DATE NULL,
            `status` VARCHAR(64) NULL DEFAULT 'pending',
            `year` INT NULL,
            `basic_salary` DECIMAL(14,2) NULL DEFAULT 0,
            `other_allowance` DECIMAL(14,2) NULL DEFAULT 0,
            `absent_days` DECIMAL(8,2) NULL DEFAULT 0,
            `overtime_hours` DECIMAL(8,2) NULL DEFAULT 0,
            `total_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `project_id` VARCHAR(64) NULL,
            `outstanding_deduction` DECIMAL(14,2) NULL DEFAULT 0,
            `notes` LONGTEXT NULL,
            `include_vat` TINYINT(1) NULL DEFAULT 0,
            `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `shareholders` (
            `id` VARCHAR(64) NOT NULL,
            `name` VARCHAR(255) NOT NULL DEFAULT '',
            `email` VARCHAR(255) NULL,
            `phone` VARCHAR(64) NULL,
            `sharePercentage` DECIMAL(8,4) NULL DEFAULT 0,
            `share_percentage` DECIMAL(8,4) NULL DEFAULT 0,
            `totalShares` INT NULL DEFAULT 0,
            `total_shares` INT NULL DEFAULT 0,
            `status` VARCHAR(64) NULL DEFAULT 'active',
            `dividends` LONGTEXT NULL,
            `investments` LONGTEXT NULL,
            `contact_info` LONGTEXT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `shareholder_dividends` (
            `id` VARCHAR(64) NOT NULL,
            `shareholder_id` VARCHAR(64) NOT NULL,
            `shareholderId` VARCHAR(64) NULL,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `date` DATE NULL,
            `period` VARCHAR(128) NULL,
            `status` VARCHAR(64) NULL DEFAULT 'declared',
            `notes` LONGTEXT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_shareholder_dividends_fk` (`shareholder_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `shareholder_investments` (
            `id` VARCHAR(64) NOT NULL,
            `shareholder_id` VARCHAR(64) NOT NULL,
            `shareholderId` VARCHAR(64) NULL,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `date` DATE NULL,
            `notes` LONGTEXT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_shareholder_investments_fk` (`shareholder_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `amc_contracts` (
            `id` VARCHAR(64) NOT NULL,
            `vendor_id` VARCHAR(64) NULL,
            `vendorId` VARCHAR(64) NULL,
            `vendor_name` VARCHAR(255) NULL,
            `contract_number` VARCHAR(128) NULL,
            `name` VARCHAR(255) NULL,
            `description` LONGTEXT NULL,
            `start_date` DATE NULL,
            `end_date` DATE NULL,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `status` VARCHAR(64) NULL DEFAULT 'active',
            `include_vat` TINYINT(1) NULL DEFAULT 0,
            `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `notes` LONGTEXT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `amc_visits` (
            `id` VARCHAR(64) NOT NULL,
            `contract_id` VARCHAR(64) NOT NULL,
            `contractId` VARCHAR(64) NULL,
            `date` DATE NULL,
            `status` VARCHAR(64) NULL DEFAULT 'scheduled',
            `description` LONGTEXT NULL,
            `notes` LONGTEXT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_amc_visits_contract` (`contract_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `amc_variations` (
            `id` VARCHAR(64) NOT NULL,
            `contract_id` VARCHAR(64) NOT NULL,
            `contractId` VARCHAR(64) NULL,
            `description` LONGTEXT NULL,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `date` DATE NULL,
            `status` VARCHAR(64) NULL DEFAULT 'pending',
            `type` VARCHAR(64) NULL DEFAULT 'additional',
            `include_vat` TINYINT(1) NULL DEFAULT 0,
            `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_amc_variations_contract` (`contract_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `amc_payments` (
            `id` VARCHAR(64) NOT NULL,
            `contract_id` VARCHAR(64) NOT NULL,
            `contractId` VARCHAR(64) NULL,
            `date` DATE NULL,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `status` VARCHAR(64) NULL DEFAULT 'paid',
            `description` LONGTEXT NULL,
            `receipt_number` VARCHAR(128) NULL,
            `include_vat` TINYINT(1) NULL DEFAULT 0,
            `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_amc_payments_contract` (`contract_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `company_expenses` (
            `id` VARCHAR(64) NOT NULL,
            `date` DATE NULL,
            `category` VARCHAR(128) NULL,
            `description` LONGTEXT NULL,
            `amount` DECIMAL(14,2) NULL DEFAULT 0,
            `status` VARCHAR(64) NULL DEFAULT 'pending',
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `vat_payments` (
            `id` VARCHAR(64) NOT NULL,
            `tenant_id` VARCHAR(128) NULL,
            `year` INT NOT NULL,
            `quarter` TINYINT UNSIGNED NOT NULL,
            `amount` DECIMAL(14,2) NOT NULL DEFAULT 0,
            `payment_date` DATE NOT NULL,
            `status` VARCHAR(64) NOT NULL DEFAULT 'paid',
            `description` LONGTEXT NULL,
            `reference_no` VARCHAR(128) NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_vat_payments_period` (`year`, `quarter`),
            KEY `idx_vat_payments_tenant` (`tenant_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `organizations` (
            `id` VARCHAR(64) NOT NULL,
            `name` VARCHAR(255) NOT NULL,
            `description` LONGTEXT NULL,
            `address` LONGTEXT NULL,
            `phone` VARCHAR(64) NULL,
            `email` VARCHAR(255) NULL,
            `is_active` TINYINT(1) NOT NULL DEFAULT 1,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `branches` (
            `id` VARCHAR(64) NOT NULL,
            `organization_id` VARCHAR(64) NOT NULL,
            `name` VARCHAR(255) NOT NULL,
            `address` LONGTEXT NULL,
            `phone` VARCHAR(64) NULL,
            `email` VARCHAR(255) NULL,
            `is_active` TINYINT(1) NOT NULL DEFAULT 1,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_branches_org` (`organization_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `departments` (
            `id` VARCHAR(64) NOT NULL,
            `organization_id` VARCHAR(64) NOT NULL,
            `name` VARCHAR(255) NOT NULL,
            `description` LONGTEXT NULL,
            `is_active` TINYINT(1) NOT NULL DEFAULT 1,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_departments_org` (`organization_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `positions` (
            `id` VARCHAR(64) NOT NULL,
            `organization_id` VARCHAR(64) NOT NULL,
            `name` VARCHAR(255) NOT NULL,
            `description` LONGTEXT NULL,
            `department_id` VARCHAR(64) NULL,
            `report_to` VARCHAR(64) NULL,
            `is_active` TINYINT(1) NOT NULL DEFAULT 1,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_positions_org` (`organization_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `roles` (
            `id` VARCHAR(64) NOT NULL,
            `name` VARCHAR(255) NOT NULL,
            `description` LONGTEXT NULL,
            `organization_id` VARCHAR(64) NULL,
            `is_active` TINYINT(1) NOT NULL DEFAULT 1,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_roles_org` (`organization_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `permissions` (
            `id` VARCHAR(64) NOT NULL,
            `name` VARCHAR(255) NOT NULL,
            `description` LONGTEXT NULL,
            `module` VARCHAR(128) NULL,
            `action` VARCHAR(128) NULL,
            `is_active` TINYINT(1) NOT NULL DEFAULT 1,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

        "CREATE TABLE IF NOT EXISTS `user_organizations` (
            `id` VARCHAR(64) NOT NULL,
            `user_id` VARCHAR(64) NOT NULL,
            `organization_id` VARCHAR(64) NOT NULL,
            `role_id` VARCHAR(64) NOT NULL,
            `branch_id` VARCHAR(64) NULL,
            `department_id` VARCHAR(64) NULL,
            `position_id` VARCHAR(64) NULL,
            `joined_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `is_active` TINYINT(1) NOT NULL DEFAULT 1,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_user_org_user` (`user_id`),
            KEY `idx_user_org_org` (`organization_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
    );

    foreach ($queries as $sql) {
        @$conn->query($sql);
    }
}

ensure_core_tables($conn);

function projects_has_column($conn, $column) {
    $safe = str_replace("`", "``", (string)$column);
    $res = @$conn->query("SHOW COLUMNS FROM `Projects` LIKE '" . $safe . "'");
    return ($res && $res->num_rows > 0);
}

function ensure_projects_columns($conn) {
    static $checked = false;
    if ($checked) return;
    $checked = true;

    $required = array(
        "PONumber" => "ALTER TABLE `Projects` ADD COLUMN `PONumber` VARCHAR(128) NULL AFTER `ClientId`"
    );

    foreach ($required as $col => $sql) {
        if (!projects_has_column($conn, $col)) {
            @$conn->query($sql);
        }
    }
}

ensure_projects_columns($conn);

function staff_has_column($conn, $column) {
    $safe = str_replace("`", "``", (string)$column);
    $res = @$conn->query("SHOW COLUMNS FROM `staff` LIKE '" . $safe . "'");
    return ($res && $res->num_rows > 0);
}

function ensure_staff_columns($conn) {
    static $checked = false;
    if ($checked) return;
    $checked = true;

    $required = array(
        "role" => "ALTER TABLE `staff` ADD COLUMN `role` VARCHAR(255) NULL AFTER `position`"
    );

    foreach ($required as $col => $sql) {
        if (!staff_has_column($conn, $col)) {
            @$conn->query($sql);
        }
    }
}

ensure_staff_columns($conn);

function vendors_has_column($conn, $column) {
    $safe = str_replace("`", "``", (string)$column);
    $res = @$conn->query("SHOW COLUMNS FROM `vendors` LIKE '" . $safe . "'");
    return ($res && $res->num_rows > 0);
}

function ensure_vendors_columns($conn) {
    static $checked = false;
    if ($checked) return;
    $checked = true;

    $required = array(
        "commercial_registration" => "ALTER TABLE `vendors` ADD COLUMN `commercial_registration` VARCHAR(128) NULL AFTER `name`",
        "vat_number" => "ALTER TABLE `vendors` ADD COLUMN `vat_number` VARCHAR(128) NULL AFTER `commercial_registration`",
        "address" => "ALTER TABLE `vendors` ADD COLUMN `address` LONGTEXT NULL AFTER `vat_number`"
    );

    foreach ($required as $col => $sql) {
        if (!vendors_has_column($conn, $col)) {
            @$conn->query($sql);
        }
    }
}

ensure_vendors_columns($conn);

function invoices_has_column($conn, $column) {
    $safe = str_replace("`", "``", (string)$column);
    $res = @$conn->query("SHOW COLUMNS FROM `invoices` LIKE '" . $safe . "'");
    return ($res && $res->num_rows > 0);
}

function ensure_invoices_columns($conn) {
    static $checked = false;
    if ($checked) return;
    $checked = true;

    // Ensure linkage field exists for project-level pending invoice tracking.
    $required = array(
        "project_id" => "ALTER TABLE `invoices` ADD COLUMN `project_id` VARCHAR(64) NULL AFTER `id`",
        "projectId" => "ALTER TABLE `invoices` ADD COLUMN `projectId` VARCHAR(64) NULL AFTER `project_id`",
        "document_type" => "ALTER TABLE `invoices` ADD COLUMN `document_type` VARCHAR(32) NULL DEFAULT 'invoice' AFTER `projectId`",
        "invoice_time" => "ALTER TABLE `invoices` ADD COLUMN `invoice_time` VARCHAR(16) NULL AFTER `invoice_date`",
        "invoice_type" => "ALTER TABLE `invoices` ADD COLUMN `invoice_type` VARCHAR(32) NULL DEFAULT 'tax' AFTER `invoice_time`",
        "reference_invoice_no" => "ALTER TABLE `invoices` ADD COLUMN `reference_invoice_no` VARCHAR(128) NULL AFTER `customer_po_no`",
        "note_reason" => "ALTER TABLE `invoices` ADD COLUMN `note_reason` LONGTEXT NULL AFTER `reference_invoice_no`"
    );

    foreach ($required as $col => $sql) {
        if (!invoices_has_column($conn, $col)) {
            @$conn->query($sql);
        }
    }
}

ensure_invoices_columns($conn);

function ensure_default_users($conn) {
    static $checked = false;
    if ($checked) return;
    $checked = true;

    $defaults = array(
        array(
            "username" => "superadmin",
            "password" => "SuperAdmin@123",
            "role" => "super_admin",
            "name" => "Super Admin",
            "isActive" => 1
        ),
        array(
            "username" => "admin",
            "password" => "Admin@123",
            "role" => "admin",
            "name" => "Admin",
            "isActive" => 1
        )
    );

    foreach ($defaults as $u) {
        $check = @$conn->prepare("SELECT id FROM `users` WHERE `username`=? LIMIT 1");
        if (!$check) continue;
        $check->bind_param("s", $u["username"]);
        if (!$check->execute()) continue;
        $res = $check->get_result();
        if ($res && $res->fetch_assoc()) {
            $upd = @$conn->prepare("UPDATE `users` SET `role`=?, `name`=?, `isActive`=? WHERE `username`=?");
            if ($upd) {
                $upd->bind_param("ssis", $u["role"], $u["name"], $u["isActive"], $u["username"]);
                @$upd->execute();
            }
            continue;
        }

        $passwordHash = password_hash((string)$u["password"], PASSWORD_DEFAULT);
        $ins = @$conn->prepare("INSERT INTO `users` (`username`,`password`,`role`,`name`,`isActive`) VALUES (?,?,?,?,?)");
        if (!$ins) continue;
        $ins->bind_param("ssssi", $u["username"], $passwordHash, $u["role"], $u["name"], $u["isActive"]);
        @$ins->execute();
    }
}

ensure_default_users($conn);

function ensure_activity_logs_table($conn) {
    static $checked = false;
    if ($checked) return;
    $checked = true;

    $sql = "CREATE TABLE IF NOT EXISTS `activity_logs` (
        `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        `tenant_id` VARCHAR(128) NULL,
        `actor_id` VARCHAR(128) NULL,
        `actor_name` VARCHAR(255) NULL,
        `actor_role` VARCHAR(128) NULL,
        `action` VARCHAR(32) NOT NULL,
        `endpoint` VARCHAR(255) NOT NULL,
        `table_name` VARCHAR(128) NOT NULL,
        `record_id` VARCHAR(128) NULL,
        `http_method` VARCHAR(16) NULL,
        `ip_address` VARCHAR(64) NULL,
        `user_agent` TEXT NULL,
        `old_data` LONGTEXT NULL,
        `new_data` LONGTEXT NULL,
        `request_data` LONGTEXT NULL,
        `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (`id`),
        KEY `idx_activity_tenant` (`tenant_id`),
        KEY `idx_activity_actor` (`actor_id`),
        KEY `idx_activity_table_record` (`table_name`, `record_id`),
        KEY `idx_activity_created_at` (`created_at`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

    @$conn->query($sql);
    ensure_activity_logs_columns($conn);
}

function activity_logs_has_column($conn, $column) {
    $safe = str_replace("`", "``", (string)$column);
    $res = @$conn->query("SHOW COLUMNS FROM `activity_logs` LIKE '" . $safe . "'");
    return ($res && $res->num_rows > 0);
}

function ensure_activity_logs_columns($conn) {
    static $checkedCols = false;
    if ($checkedCols) return;
    $checkedCols = true;

    $required = array(
        "module" => "ALTER TABLE `activity_logs` ADD COLUMN `module` VARCHAR(128) NULL AFTER `action`",
        "device_type" => "ALTER TABLE `activity_logs` ADD COLUMN `device_type` VARCHAR(64) NULL AFTER `user_agent`",
        "session_id" => "ALTER TABLE `activity_logs` ADD COLUMN `session_id` VARCHAR(255) NULL AFTER `device_type`",
        "source" => "ALTER TABLE `activity_logs` ADD COLUMN `source` VARCHAR(64) NULL AFTER `session_id`",
        "changed_fields" => "ALTER TABLE `activity_logs` ADD COLUMN `changed_fields` LONGTEXT NULL AFTER `request_data`",
        "status" => "ALTER TABLE `activity_logs` ADD COLUMN `status` VARCHAR(32) NULL AFTER `changed_fields`",
        "error_message" => "ALTER TABLE `activity_logs` ADD COLUMN `error_message` LONGTEXT NULL AFTER `status`",
        "execution_time_ms" => "ALTER TABLE `activity_logs` ADD COLUMN `execution_time_ms` INT NULL AFTER `error_message`",
        "app_version" => "ALTER TABLE `activity_logs` ADD COLUMN `app_version` VARCHAR(64) NULL AFTER `execution_time_ms`"
    );

    foreach ($required as $col => $sql) {
        if (!activity_logs_has_column($conn, $col)) {
            @$conn->query($sql);
        }
    }
}

function detect_device_type_from_user_agent($userAgent) {
    $ua = strtolower((string)$userAgent);
    if ($ua === "") return "unknown";
    if (strpos($ua, "ipad") !== false || strpos($ua, "tablet") !== false) return "tablet";
    if (strpos($ua, "mobile") !== false || strpos($ua, "android") !== false || strpos($ua, "iphone") !== false) return "mobile";
    return "desktop";
}

function compute_changed_fields($oldData, $newData) {
    if (!is_array($oldData) || !is_array($newData)) return array();
    $keys = array_unique(array_merge(array_keys($oldData), array_keys($newData)));
    $changed = array();
    foreach ($keys as $k) {
        $oldExists = array_key_exists($k, $oldData);
        $newExists = array_key_exists($k, $newData);
        $oldVal = $oldExists ? $oldData[$k] : null;
        $newVal = $newExists ? $newData[$k] : null;
        if (!$oldExists || !$newExists || json_encode($oldVal) !== json_encode($newVal)) {
            $changed[] = (string)$k;
        }
    }
    return $changed;
}

function cleanup_activity_logs($conn) {
    static $checked = false;
    if ($checked) return;
    $checked = true;
    ensure_activity_logs_table($conn);
    // Keep only the last 6 months of activity logs.
    @$conn->query("DELETE FROM `activity_logs` WHERE `created_at` < (NOW() - INTERVAL 6 MONTH)");
}

function get_request_actor() {
    $headerId = isset($_SERVER["HTTP_X_USER_ID"]) ? trim((string)$_SERVER["HTTP_X_USER_ID"]) : "";
    $headerName = isset($_SERVER["HTTP_X_USER_NAME"]) ? trim((string)$_SERVER["HTTP_X_USER_NAME"]) : "";
    $headerRole = isset($_SERVER["HTTP_X_USER_ROLE"]) ? trim((string)$_SERVER["HTTP_X_USER_ROLE"]) : "";

    $sessionUser = get_authenticated_user();
    $sessionId = (is_array($sessionUser) && isset($sessionUser["id"])) ? trim((string)$sessionUser["id"]) : "";
    $sessionName = (is_array($sessionUser) && isset($sessionUser["name"])) ? trim((string)$sessionUser["name"]) : "";
    $sessionRole = (is_array($sessionUser) && isset($sessionUser["role"])) ? trim((string)$sessionUser["role"]) : "";

    // Prefer explicit request actor headers first (current frontend user), then session fallback.
    return [
        "actor_id" => $headerId !== "" ? $headerId : $sessionId,
        "actor_name" => $headerName !== "" ? $headerName : $sessionName,
        "actor_role" => $headerRole !== "" ? $headerRole : $sessionRole
    ];
}

function get_authenticated_user() {
    if (!isset($_SESSION["auth_user"]) || !is_array($_SESSION["auth_user"])) return null;
    return $_SESSION["auth_user"];
}

function require_authenticated_user() {
    $user = get_authenticated_user();
    if (!is_array($user) || empty($user["id"])) {
        http_response_code(401);
        echo json_encode(["error" => "Unauthorized"]);
        exit;
    }
    return $user;
}

function require_roles(array $roles) {
    $user = require_authenticated_user();
    $role = isset($user["role"]) ? strtolower((string)$user["role"]) : "";
    $allowed = array_map(function ($r) { return strtolower((string)$r); }, $roles);
    if (!in_array($role, $allowed, true)) {
        http_response_code(403);
        echo json_encode(["error" => "Forbidden"]);
        exit;
    }
    return $user;
}

function write_activity_log($conn, $entry) {
    ensure_activity_logs_table($conn);
    cleanup_activity_logs($conn);
    $actor = get_request_actor();

    $tenantId = isset($entry["tenant_id"]) ? (string)$entry["tenant_id"] : "";
    $action = isset($entry["action"]) ? (string)$entry["action"] : "";
    $module = isset($entry["module"]) ? (string)$entry["module"] : "";
    $endpoint = isset($entry["endpoint"]) ? (string)$entry["endpoint"] : "";
    $tableName = isset($entry["table_name"]) ? (string)$entry["table_name"] : "";
    $recordId = isset($entry["record_id"]) ? (string)$entry["record_id"] : "";
    $httpMethod = isset($_SERVER["REQUEST_METHOD"]) ? (string)$_SERVER["REQUEST_METHOD"] : "";
    $ipAddress = isset($_SERVER["REMOTE_ADDR"]) ? (string)$_SERVER["REMOTE_ADDR"] : "";
    $userAgent = isset($_SERVER["HTTP_USER_AGENT"]) ? (string)$_SERVER["HTTP_USER_AGENT"] : "";
    $deviceType = isset($entry["device_type"]) ? (string)$entry["device_type"] : detect_device_type_from_user_agent($userAgent);
    $sessionId = isset($entry["session_id"]) ? (string)$entry["session_id"] : (session_id() ?: "");
    $source = isset($entry["source"]) ? (string)$entry["source"] : "web";

    $oldDataRaw = isset($entry["old_data"]) ? $entry["old_data"] : null;
    $newDataRaw = isset($entry["new_data"]) ? $entry["new_data"] : null;
    $requestDataRaw = isset($entry["request_data"]) ? $entry["request_data"] : null;
    $changedFieldsRaw = isset($entry["changed_fields"]) ? $entry["changed_fields"] : compute_changed_fields($oldDataRaw, $newDataRaw);
    $status = isset($entry["status"]) ? (string)$entry["status"] : "success";
    $errorMessage = isset($entry["error_message"]) ? (string)$entry["error_message"] : "";
    $executionTimeMs = isset($entry["execution_time_ms"]) ? (int)$entry["execution_time_ms"] : (int)round((microtime(true) - (float)$GLOBALS["__request_started_at"]) * 1000);
    $appVersion = isset($entry["app_version"]) ? (string)$entry["app_version"] : ((string)($_SERVER["HTTP_X_APP_VERSION"] ?? ""));

    $oldData = isset($oldDataRaw) ? json_encode($oldDataRaw, JSON_UNESCAPED_UNICODE) : null;
    $newData = isset($newDataRaw) ? json_encode($newDataRaw, JSON_UNESCAPED_UNICODE) : null;
    $requestData = isset($requestDataRaw) ? json_encode($requestDataRaw, JSON_UNESCAPED_UNICODE) : null;
    $changedFields = isset($changedFieldsRaw) ? json_encode($changedFieldsRaw, JSON_UNESCAPED_UNICODE) : null;

    if ($endpoint === "") {
        $scriptName = (string)($_SERVER["SCRIPT_NAME"] ?? "");
        $endpoint = basename($scriptName !== "" ? $scriptName : (string)($_SERVER["PHP_SELF"] ?? ""));
    }
    if ($tableName === "") {
        $tableName = preg_replace('/\.php$/i', '', $endpoint);
        if ($tableName === null || $tableName === "") $tableName = "unknown";
    }
    if ($module === "") {
        $module = $tableName;
    }
    if ($action === "") {
        $methodUp = strtoupper($httpMethod);
        $action = "update";
        if ($methodUp === "POST") $action = "create";
        if ($methodUp === "DELETE") $action = "delete";
        if ($methodUp === "GET") $action = "read";
    }

    $sql = "INSERT INTO `activity_logs`
        (`tenant_id`,`actor_id`,`actor_name`,`actor_role`,`action`,`module`,`endpoint`,`table_name`,`record_id`,`http_method`,`ip_address`,`user_agent`,`device_type`,`session_id`,`source`,`old_data`,`new_data`,`request_data`,`changed_fields`,`status`,`error_message`,`execution_time_ms`,`app_version`)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";

    $stmt = @$conn->prepare($sql);
    if (!$stmt) return false;

    $actorId = $actor["actor_id"];
    $actorName = $actor["actor_name"];
    $actorRole = $actor["actor_role"];
    $stmt->bind_param(
        "sssssssssssssssssssssis",
        $tenantId,
        $actorId,
        $actorName,
        $actorRole,
        $action,
        $module,
        $endpoint,
        $tableName,
        $recordId,
        $httpMethod,
        $ipAddress,
        $userAgent,
        $deviceType,
        $sessionId,
        $source,
        $oldData,
        $newData,
        $requestData,
        $changedFields,
        $status,
        $errorMessage,
        $executionTimeMs,
        $appVersion
    );

    $ok = @$stmt->execute();
    if ($ok) $GLOBALS["__activity_log_written"] = true;
    return $ok;
}

function auto_write_activity_log_if_needed($conn) {
    if (($GLOBALS["__activity_log_written"] ?? false) === true) return;
    $method = strtoupper((string)($_SERVER["REQUEST_METHOD"] ?? ""));
    if (!in_array($method, array("POST", "PUT", "PATCH", "DELETE"), true)) return;

    $scriptName = (string)($_SERVER["SCRIPT_NAME"] ?? "");
    $endpoint = basename($scriptName !== "" ? $scriptName : (string)($_SERVER["PHP_SELF"] ?? ""));
    if ($endpoint === "") return;
    if ($endpoint === "activity_logs.php") return;

    $tableName = preg_replace('/\.php$/i', '', $endpoint);
    if ($tableName === null || $tableName === "") $tableName = "unknown";

    $action = "update";
    if ($method === "POST") $action = "create";
    if ($method === "DELETE") $action = "delete";

    $tenantHeader = isset($_SERVER["HTTP_X_TENANT_ID"]) ? (string)$_SERVER["HTTP_X_TENANT_ID"] : "";

    $requestData = array(
        "auto_logged" => true,
        "query" => $_GET,
        "post" => $_POST
    );

    write_activity_log($conn, array(
        "tenant_id" => $tenantHeader,
        "action" => $action,
        "endpoint" => $endpoint,
        "table_name" => $tableName,
        "record_id" => isset($_GET["id"]) ? (string)$_GET["id"] : "",
        "old_data" => null,
        "new_data" => null,
        "request_data" => $requestData
    ));
}

register_shutdown_function(function () use ($conn) {
    if (isset($conn) && $conn instanceof mysqli) {
        auto_write_activity_log_if_needed($conn);
    }
});
