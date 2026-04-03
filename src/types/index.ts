// types.ts
export interface Project {
    id: string;
    name: string;
    clientId: string; // Changed from client: string to reference vendor ID
    poNumber?: string;
    startDate: string;
    endDate: string;
    budget: number;
    totalReceived: number;
    status: 'planning' | 'active' | 'completed' | 'on-hold';
    description: string;
    variations: Variation[];
    paymentReceipts: PaymentReceipt[];
    includeVAT: boolean; // VAT enabled for this project
    vatAmount?: number; // Calculated VAT amount (15%)
}

export interface PaymentReceipt {
    id: string;
    amount: number;
    date: string;
    description: string;
    projectId: string;
    includeVAT: boolean;
    vatAmount?: number;
    requiresInvoice?: boolean; // Add this line
    invoiceAttachment?: string; // Add this line
}

export interface Variation {
    id: string;
    projectId: string;
    description: string;
    amount: number;
    date: string;
    status: 'pending' | 'approved' | 'rejected';
    type: 'additional' | 'reduction';
    includeVAT: boolean;
    vatAmount?: number;
    requiresInvoice?: boolean; // Add this line
    invoiceAttachment?: string; // Add this line
}

// Unified Vendor interface to handle both subcontractors and clients
export interface Vendor {
    id: string;
    name?: string; // This will now be used for internal reference (optional)
    company: string; // Company name to be displayed
    email: string;
    phone: string;
    type: 'subcontractor' | 'client' | 'supplier'; // Distinguishes between subcontractors, clients, and suppliers
    specialty?: string; // For subcontractors
    rate?: number; // For subcontractors
    status: 'active' | 'inactive';
    payments: VendorPayment[]; // For subcontractor payments
    projects: string[]; // References to project IDs this vendor is associated with
    vatNumber?: string; // VAT number for the vendor
    commercialRegistration?: string; // Commercial Registration number
    address?: string; // Address of the vendor
    requiresInvoice?: boolean; // Whether this vendor requires invoices
    invoiceAttachment?: string; // Path or URL to invoice attachment
    contactPerson?: string; // Contact person name
}

export interface VendorPayment {
    id: string;
    vendorId: string;
    projectId: string;
    amount: number;
    date: string;
    description: string;
    status: 'pending' | 'paid';
    invoiceNumber: string;
    includeVAT: boolean;
    vatAmount?: number;
}

export interface Subcontractor {
    id: string;
    company: string;
    email: string;
    phone: string;
    specialty: string;
    rate: number;
    status: 'active' | 'inactive';
    payments: SubcontractorPayment[];
    vendorId?: string; // Reference to the vendor this subcontractor is based on
}

export interface SubcontractorPayment {
    id: string;
    subcontractorId: string;
    projectId: string;
    amount: number;
    date: string;
    description: string;
    status: 'pending' | 'paid';
    invoiceNumber: string;
    includeVAT: boolean;
    vatAmount?: number;
    requiresInvoice?: boolean; // Add this line
    invoiceAttachment?: string; // Add this line
}

export interface LabourPayment {
    id: string;
    projectId: string;
    workerName: string;
    hoursWorked: number;
    hourlyRate: number;
    date: string;
    description: string;
    totalAmount: number;
    status: 'pending' | 'paid';
    requiresInvoice?: boolean; // Add this line
    invoiceAttachment?: string; // Add this line
}

export interface Purchase {
    id: string;
    projectId: string;
    itemName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    supplier: string;
    orderDate: string;
    deliveryDate: string;
    status: 'ordered' | 'delivered' | 'cancelled';
    notes: string;
    date: string;
    includeVAT: boolean;
    vatAmount?: number;
    allocatedBy?: 'project' | 'pettycash'; // Purchase allocation type
    pettyCashStaffId?: string; // If allocated via petty cash, which staff member
    invoiceNumber?: string;
    requiresInvoice?: boolean; // Add this line
    invoiceAttachment?: string; // Add this line
}

export interface Staff {
    id: string;
    staffCode: string;
    name: string;
    role: string;
    basicSalary: number;
    otherAllowance: number;
    joiningDate: string;
    resignationDate?: string;
    terminationDate?: string;
    lastWorkingDate?: string; // Add this field
    status: 'active' | 'resigned' | 'terminated';
    iqamaNumber?: string; // Add iqama number
    hasCompanyInsurance?: boolean; // Add company insurance flag
    insuranceCompany?: string; // Add insurance company name
    insuranceStartDate?: string; // Add insurance start date
    insuranceEndDate?: string; // Add insurance end date
}

export interface StaffSalary {
    id: string;
    staffId: string; // Reference to Staff
    date: string;
    basicSalary: number;
    otherAllowance: number;
    absentDays: number;
    overtimeHours: number;
    overtimeRate?: number; // Make this optional since we calculate it
    totalAmount: number;
    projectId?: string;
    requiresInvoice?: boolean;
    invoiceAttachment?: string;
    outstandingDeduction?: number; // Add outstanding deduction field
    advanceDeduction?: number; // Add staff advance deduction field
    advanceDeductionReason?: string; // Add staff advance deduction reason field
    includeVAT?: boolean;
    vatAmount?: number;
    salaryMonthEnd?: string;
}

export interface PettyCashEntry {
    id: string;
    description: string;
    date: string;
    amount: number;
    projectId?: string;
    issuedTo?: 'staff' | 'general'; // Who receives petty cash
    staffId?: string; // If issued to staff member
    staffName?: string; // Staff member name
    linkedToPurchase?: boolean; // Is this linked to a purchase
    purchaseId?: string; // Related purchase ID
    requiresInvoice?: boolean; // Add this line
    invoiceAttachment?: string; // Add this line
    isOutstanding?: boolean; // Track if this petty cash is outstanding for staff salary
    outstandingAmount?: number; // Amount outstanding for staff salary
    allocationType?: 'company-expense' | 'project' | 'amc'; // Allocation type
    allocatedToId?: string; // ID of the allocated entity (project ID, AMC contract ID, etc.)
    includeVAT?: boolean; // Add VAT inclusion support
    vatAmount?: number; // Add VAT amount
}

// Add CashClearanceEntry interface
export interface CashClearanceEntry {
    id: string;
    description: string;
    date: string;
    amount: number;
    allocationType?: 'company-expense' | 'project' | 'amc'; // Allocation type
    allocatedToId?: string; // ID of the allocated entity (project ID, AMC contract ID, etc.)
    expenseCategory?: string; // For company expense allocation
    clearedStaffId?: string; // ID of the staff whose outstanding is being cleared
    clearedStaffName?: string; // Name of the staff whose outstanding is being cleared
    includeVAT?: boolean; // Add VAT inclusion support
    vatAmount?: number; // Add VAT amount
    requiresInvoice?: boolean; // Whether an invoice is required
    invoiceAttachment?: string; // Path or URL to invoice attachment
    clearanceFormAttachment?: string; // Path or URL to clearance form attachment
    isCashClearance?: boolean; // Flag to identify cash clearance entries
}

export interface CompanyExpense {
    id: string;
    category: 'salary' | 'tools-machinery' | 'stationary' | 'rent' | 'utilities' | 'marketing' | 'vat-payment' | 'other';
    description: string;
    amount: number;
    date: string;
    vendor: string;
    receiptNumber: string;
    status: 'pending' | 'approved' | 'rejected';
    projectId?: string;
    includeVAT: boolean;
    vatAmount?: number;
    invoiceNumber?: string;
    requiresInvoice?: boolean; // Add this line
    invoiceAttachment?: string; // Add this line
    paymentMethod?: 'cash' | 'bank_transfer' | 'credit_card' | 'cheque'; // Add payment method field
}

export interface AMCVisit {
    id: string;
    contractId: string;
    scheduledDate: string;
    actualDate?: string;
    status: 'scheduled' | 'completed' | 'missed' | 'cancelled';
    assignedStaffId?: string;
    notes?: string;
    report?: string;
}

export interface AMCVariation {
    id: string;
    contractId: string;
    description: string;
    amount: number;
    date: string;
    status: 'pending' | 'approved' | 'rejected';
    type: 'additional' | 'reduction';
    includeVAT?: boolean;
    vatAmount?: number;
}

// Add AMC Payment interface
export interface AMCPayment {
    id: string;
    contractId: string;
    amount: number;
    baseAmount?: number; // Base amount without VAT
    vatAmount?: number; // VAT amount
    date: string;
    description: string;
    receiptNumber: string;
    includeVAT?: boolean; // Add VAT inclusion support
}

export interface AMCContract {
    id: string;
    vendorId: string; // Reference to Vendor
    contractNumber: string;
    startDate: string;
    endDate: string;
    renewalDate: string;
    contractValue: number;
    paymentReceived?: number; // Add payment received field
    includeVAT?: boolean; // Add VAT inclusion support
    status: 'active' | 'expired' | 'stopped';
    stoppedReason?: string;
    stoppedDate?: string;
    visitFrequency: 'monthly' | 'quarterly' | 'half-yearly' | 'yearly';
    nextVisitDate?: string;
    visits: AMCVisit[];
    variations: AMCVariation[];
    payments?: AMCPayment[]; // Add payments array
}

export interface User {
    id: string;
    username: string;
    password: string;
    role: 'admin' | 'Manager-Projects' | 'user';
    name: string;
    lastLogin?: string;
}

export interface Asset {
    id: string;
    name: string;
    category: 'equipment' | 'vehicle' | 'property' | 'furniture' | 'technology' | 'other';
    purchaseDate: string;
    purchaseValue: number;
    currentValue: number;
    depreciationMethod: 'straight-line' | 'declining-balance' | 'none';
    depreciationRate?: number; // Percentage
    usefulLife?: number; // In years
    location?: string;
    assignedTo?: string; // Staff ID or name
    status: 'active' | 'disposed' | 'maintenance';
    serialNumber?: string;
    warrantyExpiry?: string;
    notes?: string;
}

export interface BackupData {
    timestamp: string;
    version: string;
    data: {
        projects: Project[];
        subcontractors: Subcontractor[];
        labourPayments: LabourPayment[];
        purchases: Purchase[];
        staffSalaries: StaffSalary[];
        pettyCash: PettyCashEntry[];
        companyExpenses: CompanyExpense[];
        users: User[];
        vendors: Vendor[]; // Added vendors to backup data
        cashClearance?: CashClearanceEntry[]; // Add cash clearance records to backup data
    };
    metadata: {
        totalProjects: number;
        totalSubcontractors: number;
        totalLabourPayments: number;
        totalPurchases: number;
        totalRecords: number;
        totalVendors: number; // Added vendor count
        totalCashClearance?: number; // Add cash clearance count
    };
}
