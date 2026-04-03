-- WCC ERP System - Database Import Script
-- Generated from wcc-backup-2025-12-16.json
-- Date: 2026-02-12

-- Create database
CREATE DATABASE IF NOT EXISTS wcc_erp;
USE wcc_erp;

-- Drop existing tables if they exist
DROP TABLE IF EXISTS leave_salary_records;
DROP TABLE IF EXISTS leave_records;
DROP TABLE IF EXISTS shareholders;
DROP TABLE IF EXISTS amc_contracts;
DROP TABLE IF EXISTS vendors;
DROP TABLE IF EXISTS purchases;
DROP TABLE IF EXISTS labour_payments;
DROP TABLE IF EXISTS subcontractors;
DROP TABLE IF EXISTS cash_clearance;
DROP TABLE IF EXISTS petty_cash;
DROP TABLE IF EXISTS salaries;
DROP TABLE IF EXISTS expenses;
DROP TABLE IF EXISTS projects;
DROP TABLE IF EXISTS staff;

-- Create staff table
CREATE TABLE staff (
    id VARCHAR(50) PRIMARY KEY,
    staff_code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(255),
    basic_salary DECIMAL(10,2),
    other_allowance DECIMAL(10,2) DEFAULT 0,
    joining_date DATE,
    resignation_date DATE,
    termination_date DATE,
    last_working_date DATE,
    status ENUM('active', 'inactive', 'resigned', 'terminated') DEFAULT 'active',
    iqama_number VARCHAR(50),
    has_company_insurance BOOLEAN DEFAULT FALSE,
    insurance_company VARCHAR(255),
    insurance_start_date DATE,
    insurance_end_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create projects table
CREATE TABLE projects (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    client_name VARCHAR(255),
    project_value DECIMAL(15,2),
    start_date DATE,
    end_date DATE,
    status ENUM('active', 'completed', 'cancelled', 'on-hold') DEFAULT 'active',
    location VARCHAR(255),
    project_manager VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create vendors table
CREATE TABLE vendors (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    phone VARCHAR(50),
    email VARCHAR(255),
    address TEXT,
    category VARCHAR(100),
    gst_number VARCHAR(50),
    pan_number VARCHAR(50),
    payment_terms VARCHAR(255),
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create expenses table (company expenses)
CREATE TABLE expenses (
    id VARCHAR(50) PRIMARY KEY,
    date DATE NOT NULL,
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    category VARCHAR(100),
    project_id VARCHAR(50),
    vendor_id VARCHAR(50),
    payment_method VARCHAR(50),
    receipt_number VARCHAR(100),
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create salaries table
CREATE TABLE salaries (
    id VARCHAR(50) PRIMARY KEY,
    staff_id VARCHAR(50) NOT NULL,
    month_year VARCHAR(7) NOT NULL, -- Format: YYYY-MM
    basic_salary DECIMAL(10,2),
    allowance DECIMAL(10,2) DEFAULT 0,
    deductions DECIMAL(10,2) DEFAULT 0,
    total_salary DECIMAL(10,2),
    paid_date DATE,
    status ENUM('paid', 'pending', 'partial') DEFAULT 'pending',
    payment_method VARCHAR(50),
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (staff_id) REFERENCES staff(id)
);

-- Create petty_cash table
CREATE TABLE petty_cash (
    id VARCHAR(50) PRIMARY KEY,
    date DATE NOT NULL,
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    category VARCHAR(100),
    project_id VARCHAR(50),
    received_by VARCHAR(255),
    approved_by VARCHAR(255),
    status ENUM('approved', 'pending', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create cash_clearance table
CREATE TABLE cash_clearance (
    id VARCHAR(50) PRIMARY KEY,
    date DATE NOT NULL,
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    project_id VARCHAR(50),
    cleared_by VARCHAR(255),
    approved_by VARCHAR(255),
    status ENUM('cleared', 'pending', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create subcontractors table
CREATE TABLE subcontractors (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    phone VARCHAR(50),
    email VARCHAR(255),
    address TEXT,
    work_type VARCHAR(255),
    project_id VARCHAR(50),
    contract_amount DECIMAL(15,2),
    start_date DATE,
    end_date DATE,
    status ENUM('active', 'completed', 'cancelled') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create labour_payments table
CREATE TABLE labour_payments (
    id VARCHAR(50) PRIMARY KEY,
    date DATE NOT NULL,
    subcontractor_id VARCHAR(50),
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    project_id VARCHAR(50),
    paid_by VARCHAR(255),
    payment_method VARCHAR(50),
    status ENUM('paid', 'pending') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create purchases table
CREATE TABLE purchases (
    id VARCHAR(50) PRIMARY KEY,
    date DATE NOT NULL,
    vendor_id VARCHAR(50),
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    project_id VARCHAR(50),
    purchase_order_number VARCHAR(100),
    invoice_number VARCHAR(100),
    status ENUM('delivered', 'pending', 'cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create amc_contracts table
CREATE TABLE amc_contracts (
    id VARCHAR(50) PRIMARY KEY,
    vendor_id VARCHAR(50),
    description TEXT NOT NULL,
    contract_value DECIMAL(15,2) NOT NULL,
    start_date DATE,
    end_date DATE,
    renewal_date DATE,
    status ENUM('active', 'expired', 'cancelled') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create shareholders table
CREATE TABLE shareholders (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    share_percentage DECIMAL(5,2),
    investment_amount DECIMAL(15,2),
    joining_date DATE,
    status ENUM('active', 'inactive') DEFAULT 'active',
    contact_info TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create leave_records table
CREATE TABLE leave_records (
    id VARCHAR(50) PRIMARY KEY,
    staff_id VARCHAR(50) NOT NULL,
    leave_type VARCHAR(50) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_days INT,
    reason TEXT,
    status ENUM('approved', 'pending', 'rejected') DEFAULT 'pending',
    approved_by VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (staff_id) REFERENCES staff(id)
);

-- Create leave_salary_records table
CREATE TABLE leave_salary_records (
    id VARCHAR(50) PRIMARY KEY,
    staff_id VARCHAR(50) NOT NULL,
    leave_record_id VARCHAR(50),
    salary_amount DECIMAL(10,2) NOT NULL,
    payment_date DATE,
    status ENUM('paid', 'pending') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (staff_id) REFERENCES staff(id)
);

-- Add indexes for better performance
CREATE INDEX idx_staff_code ON staff(staff_code);
CREATE INDEX idx_staff_status ON staff(status);
CREATE INDEX idx_project_status ON projects(status);
CREATE INDEX idx_expense_date ON expenses(date);
CREATE INDEX idx_salary_month ON salaries(month_year);
CREATE INDEX idx_salary_staff ON salaries(staff_id);
CREATE INDEX idx_leave_staff ON leave_records(staff_id);

-- Data Insertion Script

-- Insert staff data
INSERT INTO staff (id, staff_code, name, role, basic_salary, other_allowance, joining_date, resignation_date, termination_date, last_working_date, status, iqama_number, has_company_insurance, insurance_company, insurance_start_date, insurance_end_date) VALUES ('1761814141513', '001', 'Ayoob Nadukkanchira', 'Manager - Projects', 7500, 0, '2024-12-14', NULL, NULL, NULL, 'active', '', 0, '', NULL, NULL);
INSERT INTO staff (id, staff_code, name, role, basic_salary, other_allowance, joining_date, resignation_date, termination_date, last_working_date, status, iqama_number, has_company_insurance, insurance_company, insurance_start_date, insurance_end_date) VALUES ('1761814339558', '002', 'Rasal Muhammed', 'Electrical Engineer', 3000, 0, '2024-12-28', NULL, NULL, NULL, 'active', '', 0, '', NULL, NULL);
INSERT INTO staff (id, staff_code, name, role, basic_salary, other_allowance, joining_date, resignation_date, termination_date, last_working_date, status, iqama_number, has_company_insurance, insurance_company, insurance_start_date, insurance_end_date) VALUES ('1761821889067', '003', 'Fahad Saud Najr Al Khuthaibi', 'Owner', 2000, 0, '2024-10-10', NULL, NULL, NULL, 'active', '', 0, '', NULL, NULL);

-- Insert projects data

-- Insert vendors data

-- Insert company expenses data
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763561946833', '2025-11-15', 'Petrol', 50, 'Travel', NULL, NULL, '', '000');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763562028423', '2025-11-10', 'Petrol', 50, 'Travel', NULL, NULL, '', '000');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763562177545', '2025-11-02', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763565111106', '2025-08-26', 'Data Entry Fee - Barakath', 1000, 'Other', NULL, NULL, '', '000');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763587453378', '2025-11-19', 'Petrol', 50, 'Travel', NULL, NULL, '', '0001');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763982322351', '2025-03-01', 'Laser Meter', 269, 'Equipment', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763982584125', '2025-03-04', 'Cleaning materials', 36, 'Maintenance', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763982704646', '2025-03-05', 'Petrol', 60, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763982875255', '2025-03-07', 'Cleaning material', 10, 'Maintenance', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763982940969', '2025-03-07', 'Staff Food', 24.5, 'Other', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763983279513', '2025-03-08', 'Material Purchase', 235.75, 'Equipment', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763983324780', '2025-03-08', 'Wood Material', 92, 'Other', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763983358286', '2025-03-08', 'Food for staff', 47, 'Other', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763983488054', '2025-03-09', 'Petrol', 50, 'Travel', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763983523449', '2025-03-09', 'Flooring and cleaning accessories', 40, 'Equipment', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763983571307', '2025-03-10', 'Electrical Material', 579, 'Other', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763983684602', '2025-03-10', 'Grinder Purchase', 200, 'Equipment', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763983843666', '2025-03-12', 'Metro', 10, 'Travel', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763983948687', '2025-03-12', 'Petrol', 70, 'Travel', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763984736580', '2025-03-13', 'Cooling Sticker', 550, 'Utilities', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763985258839', '2025-03-19', 'Petrol', 60, 'Travel', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763985313600', '2025-03-20', 'Rent A Car', 1043, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763985473500', '2025-03-20', 'Welding step', 200, 'Other', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763985665743', '2025-03-22', 'Light connector and paint', 34, 'Other', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763985700619', '2025-03-23', 'Petrol', 60, 'Travel', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763986062980', '2025-03-26', 'Cold Room Door', 2875, 'Maintenance', 'PROJ-WCC-010/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763986107554', '2025-03-26', 'Chain pulley', 2250, 'Utilities', 'PROJ-WCC-010/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763986228433', '2025-03-27', 'Material - Breaker', 1725, 'Maintenance', 'PROJ-WCC-010/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763986723880', '2025-02-22', 'Computer', 2905, 'Equipment', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763986838313', '2025-02-22', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763987109758', '2025-02-23', 'Wood', 998.2, 'Other', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763987156217', '2025-02-23', 'Food Staff', 43, 'Other', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763987330339', '2025-02-24', 'Paint Bill', 500, 'Utilities', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763987394786', '2025-02-25', 'Car Rental', 1275, 'Other', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763987499960', '2025-02-26', 'Petrol', 50, 'Travel', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763987543202', '2025-02-27', 'Wood Payment', 500, 'Utilities', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763987652139', '2025-02-28', 'Electrical Material', 49, 'Other', 'PROJ-WCC-009/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763987849383', '2025-04-03', 'Light Sample', 230, 'Other', 'PROJ-WCC-010/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763987897424', '2025-04-05', 'Petrol', 50, 'Travel', 'PROJ-WCC-012/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763987948105', '2025-04-05', 'Light Sample', 550, 'Utilities', 'PROJ-WCC-010/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763994698001', '2025-04-08', 'Light Purchase', 1435.2, 'Utilities', 'PROJ-WCC-010/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763994794177', '2025-04-08', 'Tools', 168, 'Equipment', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763994859422', '2025-04-08', 'Local Material', 90, 'Maintenance', 'PROJ-WCC-011/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763994907825', '2025-04-08', 'Material Local', 129, 'Maintenance', 'PROJ-WCC-010/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763994982785', '2025-04-08', 'Rent A Car', 974.15, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763995018570', '2025-04-08', 'Tools', 72, 'Equipment', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763995050280', '2025-04-08', 'Food for Staff', 17, 'Other', 'PROJ-WCC-011/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763995090056', '2025-04-09', 'Material Local', 330, 'Utilities', 'PROJ-WCC-011/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763995126164', '2025-04-09', 'Material Local', 257, 'Utilities', 'PROJ-WCC-011/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763995154221', '2025-04-09', 'Labour Taxi', 200, 'Travel', 'PROJ-WCC-011/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763995213968', '2025-04-10', 'Material Local', 25, 'Utilities', 'PROJ-WCC-011/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763995407462', '2025-04-10', 'Material Local', 25, 'Utilities', 'PROJ-WCC-011/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763995647007', '2025-04-11', 'Petrol', 25, 'Travel', 'PROJ-WCC-011/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763995858272', '2025-04-12', 'Petrol', 30, 'Travel', 'PROJ-WCC-010/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763996045331', '2025-04-13', 'Local Material', 20, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763996099109', '2025-04-13', 'Material Purchase', 7595, 'Utilities', 'PROJ-WCC-010/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763996304454', '2025-04-13', 'Food', 40, 'Other', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763996546712', '2025-04-15', 'Cat 6 cable - Local', 90, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763996634165', '2025-04-15', 'Petrol', 20, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763996666465', '2025-04-16', 'Rent A Car', 523, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763996730812', '2025-04-16', 'Food for staff', 40, 'Other', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763996852140', '2025-04-21', 'Petrol', 79, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763997421221', '2025-04-27', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763997453163', '2025-04-27', 'Additional light', 99, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763997646595', '2025-04-27', 'Food staff', 58, 'Other', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763997721529', '2025-04-30', 'Carpet', 1301.15, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763997772323', '2025-04-30', 'Zakat Payment', 245, 'Office Supplies', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763998718275', '2025-05-01', 'Accounts and Translation', 350, 'Utilities', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763998805177', '2025-05-02', 'Cleaning material', 36, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763998856247', '2025-05-02', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763998928150', '2025-05-03', 'Smoke Detector', 270, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763999075245', '2025-05-03', 'TV for office', 5218, 'Office Supplies', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763999195939', '2025-05-05', 'Kitchen Sink', 85, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763999262390', '2025-05-06', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1763999297584', '2025-05-07', 'TV bracket', 190, 'Office Supplies', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764054454677', '2025-05-07', 'Electrical material', 28, 'Utilities', 'PROJ-WCC-010/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764054490012', '2025-05-08', 'Laith Hole', 40, 'Maintenance', 'PROJ-WCC-010/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764054622382', '2025-05-10', 'Painting tool', 10, 'Office Supplies', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764054654572', '2025-05-12', 'Petrol', 50, 'Travel', NULL, NULL, '', '000');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764054689206', '2025-05-13', 'Tile skirting', 128, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764054742120', '2025-05-13', 'Material for BTU meter', 158, 'Utilities', 'PROJ-WCC-007/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764054786192', '2025-05-13', 'Tools', 50, 'Equipment', 'PROJ-WCC-007/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764055055021', '2025-05-14', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764055110895', '2025-05-14', 'Material', 40, 'Utilities', 'PROJ-WCC-007/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764055199182', '2025-05-14', 'Material', 50, 'Utilities', 'PROJ-WCC-007/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764055261732', '2025-05-14', 'Additional Tools', 85, 'Utilities', 'PROJ-WCC-007/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764056168394', '2025-05-22', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764056256288', '2025-05-22', 'Washbasin accessories', 157, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764056309416', '2025-05-27', 'Electrical', 60, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764056447681', '2025-05-22', 'Door Sensor', 70, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764056477575', '2025-05-24', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764056514326', '2025-05-24', 'Phone upgrading', 330, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764056589105', '2025-05-24', 'Silicon', 10, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764056761173', '2025-06-03', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764056813490', '2025-06-03', 'Material', 22, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764056945919', '2025-06-09', 'Staff food', 66, 'Other', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764056983204', '2025-06-11', 'Car Insurance', 1574.32, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764057018634', '2025-06-14', 'Carpet', 390, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764057071371', '2025-06-21', 'Petrol', 60, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764066639633', '2025-06-14', 'Petrol', 60, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764066703052', '2025-06-21', 'Material - Calm Spa', 184, 'Utilities', 'PROJ-WCC-013/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764066907555', '2025-06-27', 'BTU meter cables', 476, 'Utilities', 'PROJ-WCC-007/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764066933702', '2025-06-27', 'Petrol', 60, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764067039762', '2025-07-01', 'Petrol', 40, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764067130061', '2025-07-16', 'Food with Client', 77, 'Other', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764067164586', '2025-07-16', 'Car inspection', 115, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764067188621', '2025-07-17', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764067388362', '2025-07-21', 'Zakat Second Quarter', 3142.97, 'Maintenance', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764067482441', '2025-07-21', 'BTU meter accessories', 231.08, 'Utilities', 'PROJ-WCC-007/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764067508011', '2025-07-22', 'Petrol', 60, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764067541670', '2025-07-24', 'Sticker for office', 177, 'Office Supplies', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764067674658', '2025-07-26', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764067822321', '2025-07-27', 'Door Closer installation', 200, 'Utilities', 'PROJ-WCC-002/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764067944685', '2025-07-29', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764068151357', '2025-08-02', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764068194411', '2025-08-03', 'Staff food for site', 47, 'Other', 'PROJ-WCC-004/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764068304740', '2025-08-04', 'BTU meter controller', 165, 'Utilities', 'PROJ-WCC-007/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764068513050', '2025-08-05', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764068586114', '2025-08-05', 'Food', 11, 'Other', 'PROJ-WCC-001/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764068926293', '2025-08-09', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764068957007', '2025-08-09', 'Food for staff on site', 47, 'Other', 'PROJ-WCC-004/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764069784658', '2025-08-13', 'Petrol', 60, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134090919', '2025-08-05', 'Gosi payment', 300, 'Office Supplies', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134321071', '2025-08-19', 'Staff Food', 51, 'Other', 'PROJ-WCC-004/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134355874', '2025-08-19', 'Petrol', 50, 'Travel', 'PROJ-WCC-004/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134437345', '2025-08-20', 'Food staff', 30, 'Other', 'PROJ-WCC-004/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134497047', '2025-08-20', 'Flight fare to Jeddah site visit', 235.94, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134529856', '2025-08-20', 'Return to Riyadh - Bus', 185, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134595373', '2025-08-26', 'Company govt payment', 575, 'Office Supplies', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134662328', '2025-08-26', 'Petrol', 60, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134753892', '2025-09-02', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134774917', '2025-09-13', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134818200', '2025-09-16', 'GOSI', 60, 'Office Supplies', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134854212', '2025-09-24', 'Mobile Payment', 130, 'Office Supplies', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764134874733', '2025-09-26', 'Petrol', 60, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764135010853', '2025-10-01', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764135084762', '2025-10-05', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764135119123', '2025-05-10', 'Food', 30, 'Other', 'PROJ-WCC-004/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764135175924', '2025-10-05', 'Material', 90, 'Maintenance', 'PROJ-WCC-004/2025', NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764135784122', '2025-10-14', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764135876259', '2025-10-28', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1764138847983', '2025-11-24', 'Door closer', 30, 'Equipment', 'PROJ-WCC-022/2025', NULL, '', '0');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1765872154367', '2025-12-14', 'Insurance', 400.98, 'Office Supplies', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1765872177129', '2025-12-04', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1765872260074', '2025-12-04', 'Data Entry - Barakath
Sep, Oct, Nov', 600, 'Office Supplies', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1765872290884', '2025-12-02', 'Gosi', 83.2, 'Office Supplies', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1765872363774', '2025-11-26', 'Petrol', 50, 'Travel', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1765872459774', '2025-11-26', 'Trade License Renewal', 2124.74, 'Office Supplies', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1765872501413', '2025-11-26', 'Gosi - Payment', 161.6, 'Office Supplies', NULL, NULL, '', '00');
INSERT INTO expenses (id, date, description, amount, category, project_id, vendor_id, payment_method, receipt_number) VALUES ('1765872539056', '2025-11-26', 'VAT 3rd Quarter', 12302.27, 'Office Supplies', NULL, NULL, '', '00');

-- Insert salaries data
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1761821963915', '1761821889067', 'undefined', 1000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1761822001060', '1761821889067', 'undefined', 2000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1761822103132', '1761821889067', 'undefined', 2000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1761822157179', '1761821889067', 'undefined', 300, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1761822190891', '1761821889067', 'undefined', 100, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1761822230995', '1761821889067', 'undefined', 900, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1761822261468', '1761821889067', 'undefined', 600, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1761822450229', '1761821889067', 'undefined', 100, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1761822617163', '1761821889067', 'undefined', 1000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1761829184714', '1761814141513', 'undefined', 7500, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1761829208782', '1761814339558', 'undefined', 3000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763557552333', '1761821889067', 'undefined', 1000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564062096', '1761814141513', 'undefined', 7500, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564077999', '1761814339558', 'undefined', 3000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564150916', '1761814141513', 'undefined', 7500, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564165002', '1761814339558', 'undefined', 3000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564321118', '1761814141513', 'undefined', 7500, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564333605', '1761814339558', 'undefined', 3000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564351308', '1761814141513', 'undefined', 7500, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564360329', '1761814339558', 'undefined', 3000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564396337', '1761814141513', 'undefined', 7500, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564406455', '1761814339558', 'undefined', 3000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564432709', '1761814141513', 'undefined', 7500, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564445946', '1761814339558', 'undefined', 3000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564495957', '1761821889067', 'undefined', 2000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564514893', '1761821889067', 'undefined', 2000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564561404', '1761821889067', 'undefined', 1000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1763564619649', '1761821889067', 'undefined', 5000, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1765873641611', '1761814141513', 'undefined', 7500, 0, 0, undefined, NULL, 'pending', '');
INSERT INTO salaries (id, staff_id, month_year, basic_salary, allowance, deductions, total_salary, paid_date, status, payment_method) VALUES ('1765873660835', '1761814339558', 'undefined', 3000, 0, 0, undefined, NULL, 'pending', '');

