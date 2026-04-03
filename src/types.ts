export interface User {
    id: string;
    username: string;
    password?: string;
    role: 'super_admin' | 'admin' | 'manager' | 'supervisor' | 'user' | 'purchase' | 'accounts' | 'hr' | 'common';
    name: string;
    lastLogin?: string;
    permissions?: string[];
    createdAt?: string;
    isActive?: boolean;
    organizationId?: string;
}

export interface LoginCredentials {
    username: string;
    password: string;
}

export interface Project {
    id: string;
    name: string;
    clientId: string;
    poNumber?: string;
    startDate: string;
    endDate: string;
    budget: number;
    totalReceived: number;
    status: 'planning' | 'active' | 'completed' | 'on-hold';
    description: string;
    variations: Variation[];
    paymentReceipts: PaymentReceipt[];
    location?: string;
    projectManager?: string;
    contractValue?: number;
    completedPercentage?: number;
    totalSpent?: number;
    profit?: number;
    includeVAT?: boolean;
    vatAmount?: number;
}

export interface PaymentReceipt {
    id: string;
    amount: number;
    date: string;
    description: string;
    projectId: string;
    includeVAT?: boolean;
    vatAmount?: number;
}

export interface Variation {
    id: string;
    projectId: string;
    description: string;
    amount: number;
    date: string;
    status: 'pending' | 'approved' | 'rejected';
    type: 'additional' | 'reduction';
    includeVAT?: boolean;
    vatAmount?: number;
    requiresInvoice?: boolean;
    invoiceAttachment?: string;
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
    abn?: string;
    insuranceExpiry?: string;
    address?: string;
    bankDetails?: {
        accountName: string;
        bsb: string;
        accountNumber: string;
    };
    includeVAT?: boolean;
    vatAmount?: number;
    vendorId?: string;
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
    includeVAT?: boolean;
    vatAmount?: number;
    requiresInvoice?: boolean;
    invoiceAttachment?: string;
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
    workerId?: string;
    taxDeductions?: number;
    netAmount?: number;
    weekEnding?: string;
    includeVAT?: boolean;
    vatAmount?: number;
    requiresInvoice?: boolean;
    invoiceAttachment?: string;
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
    notes?: string;
    date?: string;
    includeVAT?: boolean;
    vatAmount?: number;
    allocatedBy?: string;
    requiresInvoice?: boolean;
    invoiceAttachment?: string;
    invoiceNumber?: string;
}
export interface StaffSalary {
    id: string;
    staffId: string;
    date: string;
    basicSalary: number;
    otherAllowance?: number;
    absentDays?: number;
    overtimeHours?: number;
    totalAmount: number;
    projectId?: string;
    outstandingDeduction?: number;
    advanceDeduction?: number;
    advanceDeductionReason?: string;
    includeVAT?: boolean;
    vatAmount?: number;
    salaryMonthEnd?: string;
}

export interface PettyCashEntry {
    id: string;
    description: string;
    date: string;
    amount: number;
    allocationType: 'company-expense' | 'project' | 'amc' | '';
    allocatedToId?: string;
    expenseCategory?: string;
    issuedTo: 'staff' | 'general';
    staffId?: string;
    staffName?: string;
    isOutstanding: boolean;
    outstandingAmount?: number;
    projectId?: string;
    includeVAT?: boolean;
    vatAmount?: number;
}

export interface CashClearanceEntry {
    id: string;
    isCashClearance: boolean;
    description: string;
    date: string;
    amount: number;
    allocationType: 'company-expense' | 'project' | 'amc' | undefined;
    allocatedToId?: string;
    expenseCategory?: string;
    clearedStaffId?: string;
    includeVAT?: boolean;
    vatAmount?: number;
    requiresInvoice?: boolean;
    invoiceAttachment?: string;
    clearanceFormAttachment?: string;
}

export interface CompanyExpense {
    id: string;
    category: 'salary' | 'tools-machinery' | 'stationary' | 'rent' | 'utilities' | 'marketing' | 'other';
    description: string;
    amount: number;
    date: string;
    vendor: string;
    receiptNumber: string;
    invoiceNumber?: string;
    status: 'pending' | 'approved' | 'rejected';
    projectId?: string;
    paymentMethod?: 'cash' | 'bank_transfer' | 'cheque' | 'card';
    paidBy?: string;
    taxAmount?: number;
    includeVAT?: boolean;
    vatAmount?: number;
    requiresInvoice?: boolean;
    invoiceAttachment?: string;
}

export interface Staff {
    id: string;
    name: string;
    position: string;
    email: string;
    phone: string;
    salary: number;
    joinDate: string;
    joiningDate?: string; // Alternative name for joinDate
    status: 'active' | 'inactive' | 'terminated' | 'resigned';
    department?: string;
    managerId?: string;
    emergencyContact?: {
        name: string;
        phone: string;
    };
    bankDetails?: {
        accountName: string;
        bsb: string;
        accountNumber: string;
    };
    staffCode?: string;
    basicSalary?: number;
    otherAllowance?: number;
    resignationDate?: string;
    terminationDate?: string;
    lastWorkingDate?: string;
    role?: string; // Role field used in the form
    iqamaNumber?: string; // IQAMA number field
    hasCompanyInsurance?: boolean; // Insurance status
    insuranceCompany?: string; // Insurance company name
    insuranceStartDate?: string;
    insuranceEndDate?: string;
    insuranceAmount?: number;
    insuranceType?: string;
    insuranceProvider?: string;
    medicalHistory?: string;
    insuranceStatus?: 'active' | 'inactive' | 'pending';
    includeVAT?: boolean;
    vatAmount?: number;
}

export interface AMCContract {
    id: string;
    contractTitle: string;
    contractNumber?: string;
    clientId: string;
    clientName?: string;
    startDate: string;
    endDate: string;
    contractValue: number;
    description: string;
    status: 'active' | 'expired' | 'terminated';
    terms: string;
    vendorId?: string;
    paymentReceived?: number;
    payments?: AMCContractPayment[];
    variations?: Variation[];
    includeVAT?: boolean;
    vatAmount?: number;
}

export interface AMCContractPayment {
    id: string;
    contractId: string;
    amount: number;
    date: string;
    description: string;
    status: 'pending' | 'paid';
    invoiceNumber?: string;
    includeVAT?: boolean;
    vatAmount?: number;
    requiresInvoice?: boolean;
    invoiceAttachment?: string;
}

export interface Vendor {
    id: string;
    name?: string;
    company: string;
    contactPerson?: string;
    email: string;
    phone: string;
    type: 'client' | 'subcontractor' | 'supplier';
    specialty?: string;
    rate?: number;
    status: 'active' | 'inactive';
    vatNumber?: string;
    address?: string;
    requiresInvoice?: boolean;
    invoiceAttachment?: string;
    commercialRegistration?: string;
    abn?: string;
    paymentTerms?: string;
    taxRate?: number;
    payments: any[]; // Can be refined based on specific payment types
    projects: any[]; // Can be refined based on specific project types
    bankDetails?: {
        accountName: string;
        bsb: string;
        accountNumber: string;
    };
    includeVAT?: boolean;
    vatAmount?: number;
}

export interface Shareholder {
    id: string;
    name: string;
    email: string;
    phone: string;
    sharePercentage: number;
    totalShares: number;
    dividends: ShareholderDividend[];
    status: 'active' | 'inactive';
}

export interface ShareholderDividend {
    id: string;
    shareholderId: string;
    amount: number;
    date: string;
    period: string; // e.g., 'Q1 2024', '2024', etc.
    status: 'declared' | 'paid' | 'pending';
    notes?: string;
}

// Enhanced types for better type safety
export enum ProjectStatus {
    PLANNING = 'planning',
    ACTIVE = 'active',
    COMPLETED = 'completed',
    ON_HOLD = 'on-hold'
}

export enum ExpenseCategory {
    SALARY = 'salary',
    TOOLS_MACHINERY = 'tools-machinery',
    STATIONARY = 'stationary',
    RENT = 'rent',
    UTILITIES = 'utilities',
    MARKETING = 'marketing',
    OTHER = 'other'
}

export enum PaymentStatus {
    PENDING = 'pending',
    PAID = 'paid',
    APPROVED = 'approved',
    REJECTED = 'rejected'
}

// API Response types
export interface ApiResponse<T> {
    data: T;
    success: boolean;
    message?: string;
}

export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
}

// Form data types (for forms without IDs)
export type ProjectFormData = Omit<Project, 'id' | 'variations' | 'paymentReceipts'>;
export type SubcontractorFormData = Omit<Subcontractor, 'id' | 'payments'>;
export type LabourPaymentFormData = Omit<LabourPayment, 'id'>;
export type PurchaseFormData = Omit<Purchase, 'id'>;

// Dashboard summary types
export interface FinancialSummary {
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    outstandingInvoices: number;
    projectCounts: {
        active: number;
        completed: number;
        planning: number;
        onHold: number;
    };
}

// Chart data types
export interface ChartData {
    period: string;
    income: number;
    expenses: number;
    profit: number;
}

// Export data types
export interface Asset {
    id: string;
    name: string;
    category: string;
    purchaseDate: string;
    purchaseValue: number;
    currentValue: number;
    depreciationMethod: string;
    depreciationRate: number;
    usefulLife: number;
    status: 'active' | 'inactive' | 'disposed';
    serialNumber?: string;
    location?: string;
    assignedTo?: string;
    warrantyExpiry?: string;
    notes?: string;
}

export interface StaffLeave {
    id: string;
    staffId: string;
    leaveType: 'annual' | 'sick' | 'casual' | 'maternity' | 'paternity' | 'unpaid' | 'emergency';
    startDate: string;
    endDate: string;
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    daysRequested: number;
    approvedDays?: number;
    appliedDate: string;
    approvedBy?: string;
    approvedDate?: string;
    notes?: string;
    days?: number;
    year?: number;
    includeVAT?: boolean;
    vatAmount?: number;
}

export interface StaffLeaveSalary {
    id: string;
    staffId: string;
    leaveId: string;
    date: string;
    basicSalary: number;
    otherAllowance?: number;
    absentDays?: number;
    overtimeHours?: number;
    totalAmount: number;
    projectId?: string;
    outstandingDeduction?: number;
    status: 'pending' | 'processed' | 'paid' | 'claimed';
    notes?: string;
    days?: number;
    amount?: number;
    year?: number;
    includeVAT?: boolean;
    vatAmount?: number;
}

export interface ExportData {
    projects: Project[];
    subcontractors: Subcontractor[];
    labourPayments: LabourPayment[];
    purchases: Purchase[];
    staffSalaries: StaffSalary[];
    pettyCash: PettyCashEntry[];
    companyExpenses: CompanyExpense[];
    staff?: Staff[];
    amcContracts?: AMCContract[];
    vendors?: Vendor[];
    assets?: Asset[];
    staffLeaves?: StaffLeave[];
    staffLeaveSalaries?: StaffLeaveSalary[];
}
