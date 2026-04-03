// Master Files Types for Multi-Tenant System

export interface Organization {
  id: string;
  name: string;
  description?: string;
  address?: string;
  phone?: string;
  email?: string;
  logo?: string;
  settings?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface Branch {
  id: string;
  organizationId: string;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  managerId?: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface Department {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  headId?: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface Position {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  departmentId?: string;
  reportTo?: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface Permission {
  id: string;
  name: string;
  description?: string;
  resource: string; // e.g., 'projects', 'staff', 'expenses'
  action: 'create' | 'read' | 'update' | 'delete' | 'manage';
  createdAt: string;
  updatedAt: string;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  organizationId?: string; // null for system-wide roles
  permissions: string[]; // Array of permission IDs
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface UserOrganization {
  id: string;
  userId: string;
  organizationId: string;
  roleId: string;
  branchId?: string;
  departmentId?: string;
  positionId?: string;
  joinedAt: string;
  isActive: boolean;
}

// Tenant-aware data types
export interface TenantAwareEntity {
  tenantId: string; // Organization ID
  branchId?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy?: string;
}

export interface TenantAwareProject extends TenantAwareEntity {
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
  variations: any[]; // Variation[]
  paymentReceipts: any[]; // PaymentReceipt[]
  location?: string;
  projectManager?: string;
  contractValue?: number;
  completedPercentage?: number;
  totalSpent?: number;
  profit?: number;
  includeVAT?: boolean;
  vatAmount?: number;
}

export interface TenantAwareStaff extends TenantAwareEntity {
  id: string;
  name: string;
  position: string;
  email: string;
  phone: string;
  salary: number;
  joinDate: string;
  joiningDate?: string;
  status: 'active' | 'inactive' | 'terminated' | 'resigned';
  departmentId?: string;
  branchId?: string;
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
  role?: string;
  iqamaNumber?: string;
  hasCompanyInsurance?: boolean;
  insuranceCompany?: string;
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

export interface TenantAwareVendor extends TenantAwareEntity {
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

export interface TenantAwareCompanyExpense extends TenantAwareEntity {
  id: string;
  category: 'salary' | 'tools-machinery' | 'stationary' | 'rent' | 'utilities' | 'marketing' | 'vat-payment' | 'other';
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
