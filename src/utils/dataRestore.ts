import { 
  Project, 
  Vendor, 
  Staff, 
  Purchase, 
  Subcontractor, 
  CompanyExpense, 
  StaffSalary, 
  PettyCashEntry, 
  CashClearanceEntry, 
  LabourPayment, 
  AMCContract,
  Variation,
  PaymentReceipt,
  SubcontractorPayment
} from '../types';
import { 
  Leave, 
  LeaveSalary, 
  Shareholder
} from '../types/models';

// Define the data structure types with proper typing
export interface ProjectWithDetails extends Project {
  variations: Variation[];
  paymentReceipts: PaymentReceipt[];
}

export interface VendorWithDetails extends Vendor {
  payments: any[]; // Vendor payments type may need to be defined
}

export interface SubcontractorWithDetails extends Subcontractor {
  payments: SubcontractorPayment[];
}

export interface BackupData {
  staffList: Staff[];
  expenses: CompanyExpense[];
  salaries: StaffSalary[];
  pettyCashRecords: PettyCashEntry[];
  cashClearanceRecords: CashClearanceEntry[];
  projects: ProjectWithDetails[];
  subcontractors: SubcontractorWithDetails[];
  labourPayments: LabourPayment[];
  purchases: Purchase[];
  vendors: VendorWithDetails[];
  amcContracts: AMCContract[];
  shareholders: Shareholder[];
  leaveRecords: Leave[];
  leaveSalaryRecords: LeaveSalary[];
  companyExpenses: CompanyExpense[];
}