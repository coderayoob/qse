-- Blue Arrow Ventures MySQL Bootstrap (Schema + minimal seed)
-- Generated: 2026-03-03

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `a90_in001_Blue_Arrow`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `a90_in001_Blue_Arrow`;

CREATE TABLE IF NOT EXISTS `users` (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `staff` (
  `id` VARCHAR(64) NOT NULL,
  `staffCode` VARCHAR(64) NULL,
  `name` VARCHAR(255) NOT NULL DEFAULT '',
  `position` VARCHAR(255) NULL,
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `Projects` (
  `Id` VARCHAR(64) NOT NULL,
  `Name` VARCHAR(255) NOT NULL DEFAULT '',
  `ClientId` VARCHAR(64) NULL,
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Lowercase compatibility table used by pettycash/cashclearance FK checks
CREATE TABLE IF NOT EXISTS `projects` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `client_id` VARCHAR(64) NULL,
  `start_date` DATE NULL,
  `end_date` DATE NULL,
  `budget` DECIMAL(14,2) NULL DEFAULT 0,
  `total_received` DECIMAL(14,2) NULL DEFAULT 0,
  `status` VARCHAR(64) NULL DEFAULT 'planning',
  `description` LONGTEXT NULL,
  `include_vat` TINYINT(1) NULL DEFAULT 0,
  `vat_amount` DECIMAL(14,2) NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `ProjectVariations` (
  `Id` VARCHAR(64) NOT NULL,
  `ProjectId` VARCHAR(64) NOT NULL,
  `Description` LONGTEXT NULL,
  `Amount` DECIMAL(14,2) NULL DEFAULT 0,
  `Date` DATE NULL,
  `Status` VARCHAR(64) NULL DEFAULT 'pending',
  `Type` VARCHAR(64) NULL DEFAULT 'additional',
  `IncludeVAT` TINYINT(1) NULL DEFAULT 0,
  `VATAmount` DECIMAL(14,2) NULL DEFAULT 0,
  PRIMARY KEY (`Id`),
  KEY `idx_project_variations_project` (`ProjectId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `ProjectPayments` (
  `Id` VARCHAR(64) NOT NULL,
  `ProjectId` VARCHAR(64) NOT NULL,
  `Amount` DECIMAL(14,2) NULL DEFAULT 0,
  `Date` DATE NULL,
  `Description` LONGTEXT NULL,
  `IncludeVAT` TINYINT(1) NULL DEFAULT 0,
  `VATAmount` DECIMAL(14,2) NULL DEFAULT 0,
  PRIMARY KEY (`Id`),
  KEY `idx_project_payments_project` (`ProjectId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `vendors` (
  `id` VARCHAR(64) NOT NULL,
  `company` VARCHAR(255) NULL,
  `name` VARCHAR(255) NULL,
  `email` VARCHAR(255) NULL,
  `phone` VARCHAR(64) NULL,
  `type` VARCHAR(64) NULL DEFAULT 'supplier',
  `status` VARCHAR(64) NULL DEFAULT 'active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `expenses` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `company_expenses` (
  `id` VARCHAR(64) NOT NULL,
  `date` DATE NULL,
  `category` VARCHAR(128) NULL,
  `description` LONGTEXT NULL,
  `amount` DECIMAL(14,2) NULL DEFAULT 0,
  `status` VARCHAR(64) NULL DEFAULT 'pending',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `purchases` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `labour_payments` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `petty_cash` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `cash_clearance` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `subcontractors` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `subcontractor_payments` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `assets` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `category` VARCHAR(128) NULL,
  `purchase_date` DATE NULL,
  `purchase_value` DECIMAL(14,2) NULL DEFAULT 0,
  `current_value` DECIMAL(14,2) NULL DEFAULT 0,
  `status` VARCHAR(64) NULL DEFAULT 'active',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `staff_salaries` (
  `id` VARCHAR(64) NOT NULL,
  `staff_id` VARCHAR(64) NULL,
  `date` DATE NULL,
  `basic_salary` DECIMAL(14,2) NULL DEFAULT 0,
  `total_amount` DECIMAL(14,2) NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `staff_leaves` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `staff_leave_salaries` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `staff_leave_benefits` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `leave_records` (
  `id` VARCHAR(64) NOT NULL,
  `staff_id` VARCHAR(64) NULL,
  `start_date` DATE NULL,
  `end_date` DATE NULL,
  `leave_type` VARCHAR(64) NULL,
  `status` VARCHAR(64) NULL,
  `reason` LONGTEXT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `leave_salary_records` (
  `id` VARCHAR(64) NOT NULL,
  `staff_id` VARCHAR(64) NULL,
  `date` DATE NULL,
  `amount` DECIMAL(14,2) NULL DEFAULT 0,
  `status` VARCHAR(64) NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `shareholders` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `shareholder_dividends` (
  `id` VARCHAR(64) NOT NULL,
  `shareholder_id` VARCHAR(64) NOT NULL,
  `shareholderId` VARCHAR(64) NULL,
  `amount` DECIMAL(14,2) NULL DEFAULT 0,
  `date` DATE NULL,
  `period` VARCHAR(128) NULL,
  `status` VARCHAR(64) NULL DEFAULT 'declared',
  `notes` LONGTEXT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_shareholder_dividends_fk` (`shareholder_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `shareholder_investments` (
  `id` VARCHAR(64) NOT NULL,
  `shareholder_id` VARCHAR(64) NOT NULL,
  `shareholderId` VARCHAR(64) NULL,
  `amount` DECIMAL(14,2) NULL DEFAULT 0,
  `date` DATE NULL,
  `notes` LONGTEXT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_shareholder_investments_fk` (`shareholder_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `amc_contracts` (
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `amc_visits` (
  `id` VARCHAR(64) NOT NULL,
  `contract_id` VARCHAR(64) NOT NULL,
  `contractId` VARCHAR(64) NULL,
  `date` DATE NULL,
  `status` VARCHAR(64) NULL DEFAULT 'scheduled',
  `description` LONGTEXT NULL,
  `notes` LONGTEXT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_amc_visits_contract` (`contract_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `amc_variations` (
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
  PRIMARY KEY (`id`),
  KEY `idx_amc_variations_contract` (`contract_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `amc_payments` (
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
  PRIMARY KEY (`id`),
  KEY `idx_amc_payments_contract` (`contract_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `timesheets` (
  `id` VARCHAR(64) NOT NULL,
  `tenant_id` VARCHAR(128) NULL,
  `staff_id` VARCHAR(64) NULL,
  `project_id` VARCHAR(64) NULL,
  `date` DATE NULL,
  `hours` DECIMAL(8,2) NULL DEFAULT 0,
  `overtime_hours` DECIMAL(8,2) NULL DEFAULT 0,
  `status` VARCHAR(64) NULL DEFAULT 'pending',
  `notes` LONGTEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_timesheets_date` (`date`),
  KEY `idx_timesheets_staff` (`staff_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `activity_logs` (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Default login (change password after first login)
-- username: superadmin
-- password: ChangeMe123!
INSERT INTO `users` (`username`, `password`, `role`, `name`, `isActive`)
SELECT 'superadmin', 'ChangeMe123!', 'super_admin', 'Super Admin', 1
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'superadmin');

SET FOREIGN_KEY_CHECKS = 1;
