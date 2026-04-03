<?php
// Enable CORS for React frontend
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Include the existing database configuration
include_once 'config.php';

// Establish database connection
try {
    $pdo = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME, DB_USER, DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed: ' . $e->getMessage()]);
    exit();
}

// Parse the request
$request = explode('/', trim($_SERVER['REQUEST_URI'], '/'));
$endpoint = isset($request[1]) ? $request[1] : '';
$action = $_SERVER['REQUEST_METHOD'];

// Route handling
switch ($endpoint) {
    case 'api':
        $resource = isset($request[2]) ? $request[2] : '';
        $id = isset($request[3]) ? $request[3] : null;
        
        switch ($resource) {
            case 'staff':
                handleStaff($pdo, $action, $id);
                break;
            case 'projects':
                handleProjects($pdo, $action, $id);
                break;
            case 'vendors':
                handleVendors($pdo, $action, $id);
                break;
            case 'company-expenses':
                handleCompanyExpenses($pdo, $action, $id);
                break;
            case 'staff-salaries':
                handleStaffSalaries($pdo, $action, $id);
                break;
            case 'petty-cash':
                handlePettyCash($pdo, $action, $id);
                break;
            case 'cash-clearance':
                handleCashClearance($pdo, $action, $id);
                break;
            case 'subcontractors':
                handleSubcontractors($pdo, $action, $id);
                break;
            case 'labour-payments':
                handleLabourPayments($pdo, $action, $id);
                break;
            case 'purchases':
                handlePurchases($pdo, $action, $id);
                break;
            case 'amc-contracts':
                handleAMCContracts($pdo, $action, $id);
                break;
            case 'shareholders':
                handleShareholders($pdo, $action, $id);
                break;
            case 'assets':
                handleAssets($pdo, $action, $id);
                break;
            case 'leave-records':
                handleLeaveRecords($pdo, $action, $id);
                break;
            case 'leave-salary-records':
                handleLeaveSalaryRecords($pdo, $action, $id);
                break;
            case 'users':
                handleUsers($pdo, $action, $id);
                break;
            default:
                http_response_code(404);
                echo json_encode(['error' => 'Resource not found']);
        }
        break;
    case '':
        echo json_encode(['message' => 'WCC Backend API is running!', 'timestamp' => date('Y-m-d H:i:s')]);
        break;
    default:
        http_response_code(404);
        echo json_encode(['error' => 'Endpoint not found']);
}

function handleStaff($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                // Get specific staff member
                $stmt = $pdo->prepare("SELECT * FROM staff WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Staff not found']);
                }
            } else {
                // Get all staff members
                $stmt = $pdo->query("SELECT * FROM staff ORDER BY created_at DESC");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        case 'POST':
            $data = json_decode(file_get_contents('php://input'), true);
            
            $stmt = $pdo->prepare("INSERT INTO staff (id, staffCode, name, position, email, phone, basicSalary, otherAllowance, joinDate, status, department, managerId, resignationDate, terminationDate, lastWorkingDate, iqamaNumber, hasCompanyInsurance, insuranceCompany, insuranceStartDate, insuranceEndDate, insuranceAmount, insuranceType, insuranceProvider, insuranceStatus, medicalHistory) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            
            $params = [
                $data['id'] ?? uniqid(),
                $data['staffCode'] ?? null,
                $data['name'] ?? '',
                $data['position'] ?? '',
                $data['email'] ?? '',
                $data['phone'] ?? '',
                $data['basicSalary'] ?? 0,
                $data['otherAllowance'] ?? 0,
                $data['joinDate'] ?? null,
                $data['status'] ?? 'active',
                $data['department'] ?? null,
                $data['managerId'] ?? null,
                $data['resignationDate'] ?? null,
                $data['terminationDate'] ?? null,
                $data['lastWorkingDate'] ?? null,
                $data['iqamaNumber'] ?? null,
                $data['hasCompanyInsurance'] ?? false,
                $data['insuranceCompany'] ?? null,
                $data['insuranceStartDate'] ?? null,
                $data['insuranceEndDate'] ?? null,
                $data['insuranceAmount'] ?? null,
                $data['insuranceType'] ?? null,
                $data['insuranceProvider'] ?? null,
                $data['insuranceStatus'] ?? null,
                $data['medicalHistory'] ?? null
            ];
            
            if ($stmt->execute($params)) {
                echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
            } else {
                http_response_code(500);
                echo json_encode(['error' => 'Failed to create staff']);
            }
            break;
        case 'PUT':
            if ($id) {
                $data = json_decode(file_get_contents('php://input'), true);
                
                $stmt = $pdo->prepare("UPDATE staff SET name = ?, position = ?, email = ?, phone = ?, basicSalary = ?, otherAllowance = ?, joinDate = ?, status = ?, updatedAt = NOW() WHERE id = ?");
                
                $params = [
                    $data['name'] ?? '',
                    $data['position'] ?? '',
                    $data['email'] ?? '',
                    $data['phone'] ?? '',
                    $data['basicSalary'] ?? 0,
                    $data['otherAllowance'] ?? 0,
                    $data['joinDate'] ?? null,
                    $data['status'] ?? 'active',
                    $id
                ];
                
                if ($stmt->execute($params)) {
                    echo json_encode(['success' => true]);
                } else {
                    http_response_code(500);
                    echo json_encode(['error' => 'Failed to update staff']);
                }
            } else {
                http_response_code(400);
                echo json_encode(['error' => 'ID required for update']);
            }
            break;
        case 'DELETE':
            if ($id) {
                $stmt = $pdo->prepare("DELETE FROM staff WHERE id = ?");
                if ($stmt->execute([$id])) {
                    echo json_encode(['success' => true]);
                } else {
                    http_response_code(500);
                    echo json_encode(['error' => 'Failed to delete staff']);
                }
            } else {
                http_response_code(400);
                echo json_encode(['error' => 'ID required for delete']);
            }
            break;
    }
}

function handleProjects($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM projects WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Project not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM projects ORDER BY created_at DESC");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleVendors($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM vendors WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Vendor not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM vendors ORDER BY created_at DESC");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleCompanyExpenses($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM expenses WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Expense not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM expenses ORDER BY date DESC, created_at DESC");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleStaffSalaries($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM salaries WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Salary record not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM salaries ORDER BY date DESC, created_at DESC");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handlePettyCash($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM petty_cash WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Petty cash record not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM petty_cash ORDER BY date DESC, created_at DESC");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleCashClearance($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM cash_clearance WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Cash clearance record not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM cash_clearance ORDER BY date DESC, created_at DESC");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleSubcontractors($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM subcontractors WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Subcontractor not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM subcontractors");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleLabourPayments($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM labour_payments WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Labour payment not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM labour_payments");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handlePurchases($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM purchases WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Purchase not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM purchases");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleAMCContracts($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM amc_contracts WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'AMC Contract not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM amc_contracts");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleShareholders($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM shareholders WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Shareholder not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM shareholders");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleAssets($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM assets WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Asset not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM assets");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleLeaveRecords($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM leave_records WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Leave record not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM leave_records");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleLeaveSalaryRecords($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM leave_salary_records WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Leave salary record not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM leave_salary_records");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleUsers($pdo, $action, $id) {
    switch ($action) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'User not found']);
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM users");
                $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode($results);
            }
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
}
?>