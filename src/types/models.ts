export interface Project {
    id: number;
    name: string;
    client: string;
    value: number;
    startDate: string;
    endDate: string;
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
    advanceDeduction?: number; // Add advance deduction field
    advanceDeductionReason?: string; // Add advance deduction reason field
    includeVAT?: boolean;
    vatAmount?: number;
    salaryMonthEnd?: string;
}

// Add Leave interface
export interface Leave {
    id: string;
    staffId: string;
    startDate: string;
    endDate: string;
    leaveType: 'annual' | 'sick' | 'emergency' | 'unpaid';
    status: 'pending' | 'approved' | 'rejected';
    days: number;
    daysRequested?: number;
    approvedDays?: number;
    reason?: string;
    isLapsed?: boolean; // Mark if leave was lapsed
    lapsedDays?: number; // Number of days lapsed
    carriedForwardDays?: number; // Number of days carried forward to next year
    year: number; // Year for which the leave is claimed
    includeVAT?: boolean;
    vatAmount?: number;
}

// Add LeaveSalary interface
export interface LeaveSalary {
    id: string;
    staffId: string;
    leaveId: string; // Reference to Leave
    days: number;
    amount: number;
    date: string;
    status: 'pending' | 'claimed' | 'paid';
    year: number; // Year for which the leave salary is claimed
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
    isPersonal?: boolean; // Mark if this is a personal petty cash entry
}

export interface Shareholder {
    id: string;
    name: string;
    email: string;
    phone: string;
    sharePercentage: number;
    totalShares: number;
    dividends: ShareholderDividend[];
    investments: ShareholderInvestment[];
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

export interface ShareholderInvestment {
    id: string;
    shareholderId: string;
    amount: number;
    date: string;
    notes?: string;
}
