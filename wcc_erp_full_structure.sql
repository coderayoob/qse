
-- =========================================
-- WCC ERP COMPLETE DATABASE STRUCTURE
-- =========================================


-- ================= STAFF =================
CREATE TABLE staff (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    position VARCHAR(100),
    email VARCHAR(150),
    phone VARCHAR(50),
    salary DECIMAL(12,2) DEFAULT 0,
    joinDate DATE,
    status VARCHAR(50) DEFAULT 'active',
    department VARCHAR(100),
    managerId VARCHAR(50),
    staffCode VARCHAR(50),
    basicSalary DECIMAL(12,2) DEFAULT 0,
    otherAllowance DECIMAL(12,2) DEFAULT 0,
    resignationDate DATE,
    terminationDate DATE,
    lastWorkingDate DATE,
    iqamaNumber VARCHAR(50),
    hasCompanyInsurance BOOLEAN DEFAULT FALSE,
    insuranceCompany VARCHAR(150),
    insuranceStartDate DATE,
    insuranceEndDate DATE,
    insuranceAmount DECIMAL(12,2),
    insuranceType VARCHAR(100),
    insuranceProvider VARCHAR(150),
    insuranceStatus VARCHAR(100),
    medicalHistory TEXT,
    emergencyContact TEXT,
    bankDetails JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ================= PROJECTS =================
CREATE TABLE projects (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    clientId VARCHAR(100),
    startDate DATE,
    endDate DATE,
    budget DECIMAL(15,2),
    totalReceived DECIMAL(15,2),
    status VARCHAR(50),
    description TEXT,
    location VARCHAR(200),
    projectManager VARCHAR(150),
    contractValue DECIMAL(15,2),
    completedPercentage INT,
    totalSpent DECIMAL(15,2),
    profit DECIMAL(15,2),
    includeVAT BOOLEAN,
    vatAmount DECIMAL(12,2),
    variations JSON,
    paymentReceipts JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ================= VENDORS =================
CREATE TABLE vendors (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(200),
    company VARCHAR(200),
    contactPerson VARCHAR(150),
    email VARCHAR(150),
    phone VARCHAR(50),
    type VARCHAR(100),
    specialty VARCHAR(150),
    rate DECIMAL(12,2),
    status VARCHAR(50),
    vatNumber VARCHAR(100),
    address TEXT,
    requiresInvoice BOOLEAN,
    invoiceAttachment TEXT,
    commercialRegistration VARCHAR(100),
    abn VARCHAR(100),
    paymentTerms VARCHAR(150),
    taxRate DECIMAL(5,2),
    payments JSON,
    projects JSON,
    bankDetails JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ================= EXPENSES =================
CREATE TABLE expenses (
    id VARCHAR(50) PRIMARY KEY,
    category VARCHAR(100),
    description TEXT,
    amount DECIMAL(15,2),
    date DATE,
    vendor VARCHAR(200),
    receiptNumber VARCHAR(100),
    invoiceNumber VARCHAR(100),
    status VARCHAR(50),
    projectId VARCHAR(50),
    paymentMethod VARCHAR(100),
    paidBy VARCHAR(150),
    taxAmount DECIMAL(12,2),
    includeVAT BOOLEAN,
    vatAmount DECIMAL(12,2),
    requiresInvoice BOOLEAN,
    invoiceAttachment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ================= SALARIES =================
CREATE TABLE salaries (
    id VARCHAR(50) PRIMARY KEY,
    staffId VARCHAR(50),
    date DATE,
    basicSalary DECIMAL(12,2),
    otherAllowance DECIMAL(12,2),
    absentDays INT,
    overtimeHours DECIMAL(10,2),
    totalAmount DECIMAL(15,2),
    projectId VARCHAR(50),
    outstandingDeduction DECIMAL(12,2),
    advanceDeduction DECIMAL(12,2),
    advanceDeductionReason TEXT,
    includeVAT BOOLEAN,
    vatAmount DECIMAL(12,2)
);

-- ================= PETTY CASH =================
CREATE TABLE petty_cash (
    id VARCHAR(50) PRIMARY KEY,
    description TEXT,
    date DATE,
    amount DECIMAL(12,2),
    allocationType VARCHAR(100),
    allocatedToId VARCHAR(50),
    expenseCategory VARCHAR(100),
    issuedTo VARCHAR(100),
    staffId VARCHAR(50),
    staffName VARCHAR(150),
    isOutstanding BOOLEAN,
    outstandingAmount DECIMAL(12,2),
    projectId VARCHAR(50),
    includeVAT BOOLEAN,
    vatAmount DECIMAL(12,2)
);

-- ================= CASH CLEARANCE =================
CREATE TABLE cash_clearance (
    id VARCHAR(50) PRIMARY KEY,
    isCashClearance BOOLEAN,
    description TEXT,
    date DATE,
    amount DECIMAL(12,2),
    allocationType VARCHAR(100),
    allocatedToId VARCHAR(50),
    expenseCategory VARCHAR(100),
    clearedStaffId VARCHAR(50),
    includeVAT BOOLEAN,
    vatAmount DECIMAL(12,2),
    requiresInvoice BOOLEAN,
    invoiceAttachment TEXT,
    clearanceFormAttachment TEXT
);

-- ================= SUBCONTRACTORS =================
CREATE TABLE subcontractors (
    id VARCHAR(50) PRIMARY KEY,
    company VARCHAR(200),
    email VARCHAR(150),
    phone VARCHAR(50),
    specialty VARCHAR(150),
    rate DECIMAL(12,2),
    payments JSON,
    abn VARCHAR(100),
    insuranceExpiry DATE,
    address TEXT,
    bankDetails JSON,
    includeVAT BOOLEAN,
    vatAmount DECIMAL(12,2)
);

-- ================= LABOUR PAYMENTS =================
CREATE TABLE labour_payments (
    id VARCHAR(50) PRIMARY KEY,
    projectId VARCHAR(50),
    workerName VARCHAR(150),
    hoursWorked DECIMAL(10,2),
    hourlyRate DECIMAL(10,2),
    date DATE,
    description TEXT,
    totalAmount DECIMAL(12,2),
    status VARCHAR(50),
    workerId VARCHAR(50),
    taxDeductions DECIMAL(12,2),
    netAmount DECIMAL(12,2),
    weekEnding DATE,
    includeVAT BOOLEAN,
    vatAmount DECIMAL(12,2),
    requiresInvoice BOOLEAN,
    invoiceAttachment TEXT
);

-- ================= AMC CONTRACTS =================
CREATE TABLE amc_contracts (
    id VARCHAR(50) PRIMARY KEY,
    contractTitle VARCHAR(200),
    contractNumber VARCHAR(100),
    clientId VARCHAR(100),
    clientName VARCHAR(200),
    startDate DATE,
    endDate DATE,
    contractValue DECIMAL(15,2),
    description TEXT,
    status VARCHAR(50),
    terms TEXT,
    vendorId VARCHAR(50),
    paymentReceived DECIMAL(15,2),
    payments JSON,
    variations JSON,
    includeVAT BOOLEAN,
    vatAmount DECIMAL(12,2)
);

-- ================= SHAREHOLDERS =================
CREATE TABLE shareholders (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150),
    email VARCHAR(150),
    phone VARCHAR(50),
    sharePercentage DECIMAL(5,2),
    totalShares INT,
    dividends JSON,
    status VARCHAR(50)
);

-- ================= ASSETS =================
CREATE TABLE assets (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(200),
    category VARCHAR(100),
    purchaseDate DATE,
    purchaseValue DECIMAL(15,2),
    currentValue DECIMAL(15,2),
    depreciationMethod VARCHAR(100),
    depreciationRate DECIMAL(5,2),
    usefulLife INT,
    status VARCHAR(50),
    serialNumber VARCHAR(100),
    location VARCHAR(200),
    assignedTo VARCHAR(150),
    warrantyExpiry DATE,
    notes TEXT
);

-- ================= LEAVE RECORDS =================
CREATE TABLE leave_records (
    id VARCHAR(50) PRIMARY KEY,
    staffId VARCHAR(50),
    leaveType VARCHAR(100),
    startDate DATE,
    endDate DATE,
    reason TEXT,
    status VARCHAR(50),
    daysRequested INT,
    approvedDays INT,
    appliedDate DATE,
    approvedBy VARCHAR(150),
    approvedDate DATE,
    notes TEXT,
    days INT,
    year INT,
    includeVAT BOOLEAN,
    vatAmount DECIMAL(12,2)
);

-- ================= LEAVE SALARY RECORDS =================
CREATE TABLE leave_salary_records (
    id VARCHAR(50) PRIMARY KEY,
    staffId VARCHAR(50),
    leaveId VARCHAR(50),
    date DATE,
    basicSalary DECIMAL(12,2),
    otherAllowance DECIMAL(12,2),
    absentDays INT,
    overtimeHours DECIMAL(10,2),
    totalAmount DECIMAL(15,2),
    projectId VARCHAR(50),
    outstandingDeduction DECIMAL(12,2),
    status VARCHAR(50),
    notes TEXT,
    days INT,
    amount DECIMAL(12,2),
    year INT,
    includeVAT BOOLEAN,
    vatAmount DECIMAL(12,2)
);
