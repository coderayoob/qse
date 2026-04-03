import React, { createContext, useContext, useState, ReactNode, useEffect } from "react";
import {
  StaffSalary,
  PettyCashEntry,
  Subcontractor,
  SubcontractorPayment,
  LabourPayment,
  Purchase,
  AMCContract,
  CashClearanceEntry,
  Asset,
  User
} from "../types";
import { Leave, LeaveSalary, Shareholder } from "../types/models";
import {
  TenantAwareProject,
  TenantAwareStaff,
  TenantAwareVendor,
  TenantAwareCompanyExpense,
  Organization
} from "../types/MasterFiles";
import { useAuth } from "./AuthContext";

// =============================
// API BASE (CRA)
// =============================
const RAW_API = (import.meta.env as any).VITE_API_URL || "https://a90.in/qse/accounts/api";
const API = String(RAW_API).replace(/\/+$/, "");
const API_CANDIDATES = (() => {
  const list: string[] = [];
  const add = (v?: string) => {
    const x = String(v || "").replace(/\/+$/, "");
    if (!x) return;
    if (!list.includes(x)) list.push(x);
  };
  add(API);
  try {
    if (/^https?:\/\//i.test(API)) {
      const origin = new URL(API).origin;
      add(`${origin}/qse/accounts/api`);
    }
  } catch {}
  add("/qse/accounts/api");
  return list;
})();
const DATE_SORT_KEYS = [
  "entryDate",
  "entry_date",
  "date",
  "createdAt",
  "created_at",
  "appliedDate",
  "applied_date",
  "orderDate",
  "order_date",
  "purchaseDate",
  "purchase_date",
  "startDate",
  "start_date",
  "renewalDate",
  "renewal_date",
  "endDate",
  "end_date",
  "updatedAt",
  "updated_at"
];

const toTimestamp = (value: any): number => {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const str = String(value).trim();
  if (!str) return 0;
  const ts = Date.parse(str);
  return Number.isFinite(ts) ? ts : 0;
};

const getEntryTimestamp = (row: any): number => {
  if (!row || typeof row !== "object") return 0;
  for (const key of DATE_SORT_KEYS) {
    if (Object.prototype.hasOwnProperty.call(row, key)) {
      const ts = toTimestamp((row as any)[key]);
      if (ts > 0) return ts;
    }
  }
  return 0;
};

const sortByEntryDateDesc = <T,>(rows: T[]): T[] => {
  if (!Array.isArray(rows)) return [];
  return [...rows].sort((a: any, b: any) => getEntryTimestamp(b) - getEntryTimestamp(a));
};

// =============================
// CONTEXT TYPE
// =============================
interface AppContextType {
  loading: boolean;
  error: string | null;

  staffList: TenantAwareStaff[];
  expenses: TenantAwareCompanyExpense[];
  salaries: StaffSalary[];
  pettyCashRecords: PettyCashEntry[];
  cashClearanceRecords: CashClearanceEntry[];
  projects: TenantAwareProject[];
  subcontractors: Subcontractor[];
  labourPayments: LabourPayment[];
  purchases: Purchase[];
  vendors: TenantAwareVendor[];
  amcContracts: AMCContract[];
  shareholders: Shareholder[];
  leaveRecords: Leave[];
  leaveSalaryRecords: LeaveSalary[];
  assets: Asset[];

  tenantId: string;
  currentUser: User | null;
  organizations: Organization[];

  reloadAll: () => void;
  // state setters (allow pages to update local state directly)
  setStaffList: React.Dispatch<React.SetStateAction<TenantAwareStaff[]>>;
  setExpenses: React.Dispatch<React.SetStateAction<TenantAwareCompanyExpense[]>>;
  setSalaries: React.Dispatch<React.SetStateAction<StaffSalary[]>>;
  setPettyCashRecords: React.Dispatch<React.SetStateAction<PettyCashEntry[]>>;
  setCashClearanceRecords: React.Dispatch<React.SetStateAction<CashClearanceEntry[]>>;
  setProjects: React.Dispatch<React.SetStateAction<TenantAwareProject[]>>;
  setSubcontractors: React.Dispatch<React.SetStateAction<Subcontractor[]>>;
  setLabourPayments: React.Dispatch<React.SetStateAction<LabourPayment[]>>;
  setPurchases: React.Dispatch<React.SetStateAction<Purchase[]>>;
  setVendors: React.Dispatch<React.SetStateAction<TenantAwareVendor[]>>;
  setAmcContracts: React.Dispatch<React.SetStateAction<AMCContract[]>>;
  setShareholders: React.Dispatch<React.SetStateAction<Shareholder[]>>;
  setLeaveRecords: React.Dispatch<React.SetStateAction<Leave[]>>;
  setLeaveSalaryRecords: React.Dispatch<React.SetStateAction<LeaveSalary[]>>;
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>;
  setOrganizations: React.Dispatch<React.SetStateAction<Organization[]>>;
  setTenantId: React.Dispatch<React.SetStateAction<string>>;

  // CRUD
  saveProject: (p: Partial<TenantAwareProject>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  saveVendor: (v: Partial<TenantAwareVendor>) => Promise<any>;
  deleteVendor: (id: string | number) => Promise<void>;

  saveExpense: (e: Partial<TenantAwareCompanyExpense>) => Promise<void>;
  deleteExpense: (id: string | number) => Promise<void>;

  saveStaff: (s: Partial<TenantAwareStaff>) => Promise<void>;
  deleteStaff: (id: number) => Promise<void>;
  
  // additional CRUD for other pages
  savePurchase: (p: Partial<Purchase>) => Promise<void>;
  deletePurchase: (id: number) => Promise<void>;

  saveSubcontractor: (s: Partial<Subcontractor>) => Promise<void>;
  deleteSubcontractor: (id: string | number) => Promise<void>;
  saveSubcontractorPayment: (p: Partial<SubcontractorPayment>) => Promise<void>;
  deleteSubcontractorPayment: (id: string | number) => Promise<void>;

  saveAmcContract: (a: Partial<AMCContract>) => Promise<void>;
  deleteAmcContract: (id: string | number) => Promise<void>;

  saveShareholder: (s: Partial<Shareholder>) => Promise<void>;
  deleteShareholder: (id: string | number) => Promise<void>;

  saveAsset: (a: Partial<Asset>) => Promise<void>;
  deleteAsset: (id: string | number) => Promise<void>;

  saveLabourPayment: (l: Partial<LabourPayment>) => Promise<void>;
  deleteLabourPayment: (id: number) => Promise<void>;

  savePettyCash: (p: Partial<PettyCashEntry>) => Promise<void>;
  deletePettyCash: (id: number) => Promise<void>;

  saveCashClearance: (c: Partial<CashClearanceEntry>) => Promise<void>;
  deleteCashClearance: (id: number) => Promise<void>;

  saveSalary: (s: Partial<StaffSalary>) => Promise<void>;
  deleteSalary: (id: string | number) => Promise<void>;

  saveLeave: (l: Partial<Leave>) => Promise<void>;
  deleteLeave: (id: string | number) => Promise<void>;

  saveLeaveSalary: (l: Partial<LeaveSalary>) => Promise<void>;
  deleteLeaveSalary: (id: string | number) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const { currentUser } = useAuth();

  const [tenantId, setTenantId] = useState<string>("");
  const [organizations, setOrganizations] = useState<Organization[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [staffList, setStaffList] = useState<TenantAwareStaff[]>([]);
  const [expenses, setExpenses] = useState<TenantAwareCompanyExpense[]>([]);
  const [salaries, setSalaries] = useState<StaffSalary[]>([]);
  const [pettyCashRecords, setPettyCashRecords] = useState<PettyCashEntry[]>([]);
  const [cashClearanceRecords, setCashClearanceRecords] = useState<CashClearanceEntry[]>([]);
  const [projects, setProjects] = useState<TenantAwareProject[]>([]);
  const [subcontractors, setSubcontractors] = useState<Subcontractor[]>([]);
  const [labourPayments, setLabourPayments] = useState<LabourPayment[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [vendors, setVendors] = useState<TenantAwareVendor[]>([]);
  const [amcContracts, setAmcContracts] = useState<AMCContract[]>([]);
  const [shareholders, setShareholders] = useState<Shareholder[]>([]);
  const [leaveRecords, setLeaveRecords] = useState<Leave[]>([]);
  const [leaveSalaryRecords, setLeaveSalaryRecords] = useState<LeaveSalary[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);

  // =============================
  // GENERIC API
  // =============================
  const getAuditHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (currentUser?.id) headers["X-User-Id"] = String(currentUser.id);
    if (currentUser?.name) headers["X-User-Name"] = String(currentUser.name);
    if (currentUser?.role) headers["X-User-Role"] = String(currentUser.role);
    if (tenantId) headers["X-Tenant-Id"] = String(tenantId);
    return headers;
  };

  const apiGet = async (endpoint: string) => {
    let lastErr = "";
    for (const base of API_CANDIDATES) {
      const r = await fetch(`${base}/${endpoint}`, { headers: getAuditHeaders() });
      const probe = await r.clone().text().catch(() => "");
      const ct = String(r.headers.get("content-type") || "").toLowerCase();
      const looksHtml = ct.includes("text/html") || /^\s*<!doctype html/i.test(probe) || /^\s*<html/i.test(probe);
      if (r.ok && !looksHtml) {
        try {
          return await r.json();
        } catch {
          throw new Error("Invalid JSON response");
        }
      }
      lastErr = probe || `HTTP ${r.status} ${base}/${endpoint}`;
    }
    throw new Error(lastErr || endpoint);
  };

  const apiSend = async (endpoint: string, method: string, body: any) => {
    let lastErr = "";
    for (const base of API_CANDIDATES) {
      const r = await fetch(`${base}/${endpoint}`, {
        method,
        headers: { "Content-Type": "application/json", ...getAuditHeaders() },
        ...(method === "GET" || method === "DELETE" ? {} : { body: JSON.stringify(body) })
      });
      const probe = await r.clone().text().catch(() => "");
      const ct = String(r.headers.get("content-type") || "").toLowerCase();
      const looksHtml = ct.includes("text/html") || /^\s*<!doctype html/i.test(probe) || /^\s*<html/i.test(probe);
      if (r.ok && !looksHtml) {
        try {
          return await r.json();
        } catch {
          throw new Error("Invalid JSON response");
        }
      }
      lastErr = probe || `HTTP ${r.status} ${base}/${endpoint}`;
    }
    throw new Error(lastErr || endpoint);
  };

  const load = async (endpoint: string, setter: any, mapper?: (x: any) => any) => {
    if (!API) return;
    try {
      const data = await apiGet(endpoint);
      const mapped = mapper ? data.map(mapper) : data;
      const sorted = Array.isArray(mapped) ? sortByEntryDateDesc(mapped) : [];
      setter(sorted);
    } catch (e) {
      console.error(endpoint, e);
      setter([]);
    }
  };

  // =============================
  // LOAD ALL
  // =============================
  const loadAll = async () => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      await Promise.all([
        load("projects.php", setProjects, (p: any) => ({
          id: p.id,
          tenantId,
          name: p.name,
          clientId: p.client_id,
          poNumber: String(p.po_number ?? p.poNumber ?? ""),
          startDate: p.start_date,
          endDate: p.end_date,
          budget: Number(p.budget || 0),
          totalReceived: Number(p.total_received || 0),
          status: p.status,
          description: p.description || "",
          includeVAT: Boolean(p.include_vat),
          variations: Array.isArray(p.variations)
            ? sortByEntryDateDesc(p.variations.map((v: any) => ({
                id: String(v.id ?? ""),
                projectId: String(v.projectId ?? v.project_id ?? p.id ?? ""),
                description: String(v.description ?? ""),
                amount: Number(v.amount ?? 0),
                date: String(v.date ?? ""),
                status: v.status ?? "pending",
                type: v.type ?? "additional",
                includeVAT: Boolean(v.includeVAT ?? v.include_vat),
                vatAmount: Number(v.vatAmount ?? v.vat_amount ?? 0)
              })))
            : [],
          paymentReceipts: (() => {
            const standard = Array.isArray(p.paymentReceipts ?? p.payment_receipts)
              ? (p.paymentReceipts ?? p.payment_receipts)
              : [];
            const variation = Array.isArray(p.variationPayments ?? p.variation_payments)
              ? (p.variationPayments ?? p.variation_payments)
              : [];
            const normalizeReceipt = (r: any, asVariation: boolean) => {
              const rawId = String(r.id ?? "");
              const id = asVariation && !rawId.startsWith("VARPAY-") ? `VARPAY-${rawId || Date.now()}` : rawId;
              const rawDesc = String(r.description ?? "");
              const description = asVariation && !rawDesc.includes("[VARIATION]")
                ? `[VARIATION] ${rawDesc}`.trim()
                : rawDesc;
              return {
                id,
                amount: Number(r.amount ?? 0),
                date: String(r.date ?? ""),
                description,
                projectId: String(r.projectId ?? r.project_id ?? p.id ?? ""),
                includeVAT: Boolean(r.includeVAT ?? r.include_vat),
                vatAmount: Number(r.vatAmount ?? r.vat_amount ?? 0)
              };
            };
            const merged = [
              ...standard.map((r: any) => normalizeReceipt(r, false)),
              ...variation.map((r: any) => normalizeReceipt(r, true))
            ];
            return sortByEntryDateDesc(merged);
          })()
        })),
        load("vendors.php", setVendors, (v: any) => ({
          id: v.Id ?? v.id,
          tenantId: v.TenantId ?? v.tenantId ?? v.tenant_id ?? tenantId,

          company: v.Company ?? v.company ?? "",
          name: v.Name ?? v.name ?? "",
          email: v.Email ?? v.email ?? "",
          phone: v.Phone ?? v.phone ?? "",
          type: (v.Type ?? v.type ?? "supplier") as "client" | "subcontractor" | "supplier",
          status: (v.Status ?? v.status ?? "active") as "active" | "inactive",

          vatNumber: v.VATNumber ?? v.vatNumber ?? v.vat_number ?? "",
          specialty: v.Specialty ?? v.specialty ?? "",
          rate: Number(v.Rate ?? v.rate ?? 0),

          address: v.Address ?? v.address ?? "",
          requiresInvoice: Boolean(v.RequiresInvoice ?? v.requiresInvoice ?? v.requires_invoice),
          invoiceAttachment: v.InvoiceAttachment ?? v.invoiceAttachment ?? v.invoice_attachment ?? "",

          contactPerson: v.ContactPerson ?? v.contactPerson ?? v.contact_person ?? "",
          commercialRegistration: v.CommercialRegistration ?? v.commercialRegistration ?? v.commercial_registration ?? "",

          projects: [],
          payments: []
        })),
        load("expenses.php", setExpenses, (e: any) => ({
          id: e.id,
          tenantId,
          projectId: e.projectId ?? e.project_id ?? "",
          category: e.category ?? "other",
          amount: Number(e.amount || 0),
          description: e.description || "",
          date: e.date,
          vendor: e.vendor ?? e.vendor_id ?? "",
          receiptNumber: e.receiptNumber ?? e.receipt_number ?? "",
          invoiceNumber: e.invoiceNumber ?? e.invoice_number ?? "",
          status: e.status ?? "pending",
          includeVAT: Boolean(e.includeVAT ?? e.include_vat),
          vatAmount: Number(e.vatAmount ?? e.vat_amount ?? 0),
          paymentMethod: e.paymentMethod ?? e.payment_method ?? "bank_transfer",
          createdAt: e.createdAt || e.created_at || new Date().toISOString(),
          updatedAt: e.updatedAt || e.updated_at || new Date().toISOString(),
          createdBy: e.createdBy || e.created_by || ""
        })),
        load("staff.php", setStaffList, (s: any) => ({
          id: String(s.id ?? s.Id ?? ""),
          tenantId,
          name: s.name ?? s.Name ?? "",
          position: s.position || s.Position || s.role || s.Role || "",
          role: s.role || s.Role || s.position || s.Position || "",
          email: s.email || s.Email || "",
          phone: s.phone || s.Phone || "",
          salary: Number(s.salary ?? s.basicSalary ?? s.basic_salary ?? s.BasicSalary ?? 0),
          basicSalary: Number(s.basicSalary ?? s.basic_salary ?? s.BasicSalary ?? 0),
          otherAllowance: Number(s.otherAllowance ?? s.other_allowance ?? s.OtherAllowance ?? 0),
          joinDate: s.joinDate || s.JoinDate || s.joiningDate || s.join_date || "",
          joiningDate: s.joiningDate || s.joinDate || s.JoinDate || s.join_date || "",
          resignationDate: s.resignationDate || s.ResignationDate || "",
          terminationDate: s.terminationDate || s.TerminationDate || "",
          lastWorkingDate: s.lastWorkingDate || s.LastWorkingDate || "",
          staffCode: s.staffCode || s.staff_code || s.StaffCode || "",
          iqamaNumber: s.iqamaNumber || s.iqama_number || s.IqamaNumber || "",
          hasCompanyInsurance: Boolean(s.hasCompanyInsurance ?? s.has_company_insurance ?? s.HasCompanyInsurance),
          insuranceCompany: s.insuranceCompany || s.insurance_company || s.InsuranceCompany || "",
          insuranceStartDate: s.insuranceStartDate || s.insurance_start_date || s.InsuranceStartDate || "",
          insuranceEndDate: s.insuranceEndDate || s.insurance_end_date || s.InsuranceEndDate || "",
          status: s.status || s.Status || "active",
          createdAt: s.createdAt || s.created_at || new Date().toISOString(),
          updatedAt: s.updatedAt || s.updated_at || new Date().toISOString(),
          createdBy: s.createdBy || s.created_by || ""
        })),
        load("pettycash.php", setPettyCashRecords, (p: any) => ({
          id: String(p.id ?? ""),
          description: String(p.description ?? ""),
          date: String(p.date ?? ""),
          amount: Number(p.amount ?? 0),
          allocationType: (p.allocationType ?? p.allocation_type ?? "") as "company-expense" | "project" | "amc" | "",
          allocatedToId: String(p.allocatedToId ?? p.allocated_to_id ?? ""),
          expenseCategory: String(p.expenseCategory ?? p.expense_category ?? ""),
          issuedTo: (p.issuedTo ?? p.issued_to ?? "general") as "staff" | "general",
          staffId: String(p.staffId ?? p.staff_id ?? ""),
          staffName: String(p.staffName ?? p.staff_name ?? ""),
          isOutstanding: Boolean(p.isOutstanding ?? p.is_outstanding),
          outstandingAmount: Number(p.outstandingAmount ?? p.outstanding_amount ?? 0),
          projectId: String(p.projectId ?? p.project_id ?? ""),
          includeVAT: Boolean(p.includeVAT ?? p.include_vat),
          vatAmount: Number(p.vatAmount ?? p.vat_amount ?? 0)
        })),
        load("cashclearance.php", setCashClearanceRecords, (c: any) => ({
          id: String(c.id ?? ""),
          isCashClearance: Boolean(c.isCashClearance ?? c.is_cash_clearance ?? true),
          description: String(c.description ?? ""),
          date: String(c.date ?? ""),
          amount: Number(c.amount ?? 0),
          allocationType: (c.allocationType ?? c.allocation_type ?? undefined) as "company-expense" | "project" | "amc" | undefined,
          allocatedToId: String(c.allocatedToId ?? c.allocated_to_id ?? ""),
          expenseCategory: String(c.expenseCategory ?? c.expense_category ?? ""),
          clearedStaffId: String(c.clearedStaffId ?? c.cleared_staff_id ?? ""),
          includeVAT: Boolean(c.includeVAT ?? c.include_vat),
          vatAmount: Number(c.vatAmount ?? c.vat_amount ?? 0),
          requiresInvoice: Boolean(c.requiresInvoice ?? c.requires_invoice),
          invoiceAttachment: String(c.invoiceAttachment ?? c.invoice_attachment ?? ""),
          clearanceFormAttachment: String(c.clearanceFormAttachment ?? c.clearance_form_attachment ?? "")
        })),
        load("purchases.php", setPurchases, (p: any) => ({
          id: String(p.id ?? p.Id ?? ""),
          projectId: String(p.projectId ?? p.project_id ?? p.ProjectId ?? ""),
          itemName: String(p.itemName ?? p.item_name ?? p.ItemName ?? p.description ?? ""),
          quantity: Number(p.quantity ?? p.Quantity ?? 1),
          unitPrice: Number(p.unitPrice ?? p.unit_price ?? p.UnitPrice ?? p.amount ?? 0),
          totalPrice: Number(
            p.totalPrice ??
              p.total_price ??
              p.TotalPrice ??
              ((Number(p.quantity ?? p.Quantity ?? 1) || 1) * Number(p.unitPrice ?? p.unit_price ?? p.UnitPrice ?? p.amount ?? 0))
          ),
          supplier: String(p.supplier ?? p.vendor ?? p.Supplier ?? p.vendor_name ?? ""),
          orderDate: String(p.orderDate ?? p.order_date ?? p.OrderDate ?? p.date ?? ""),
          deliveryDate: String(p.deliveryDate ?? p.delivery_date ?? p.DeliveryDate ?? ""),
          status: (p.status ?? p.Status ?? "ordered") as "ordered" | "delivered" | "cancelled",
          notes: String(p.notes ?? p.Notes ?? ""),
          date: String(p.date ?? p.Date ?? p.orderDate ?? p.order_date ?? ""),
          includeVAT: Boolean(p.includeVAT ?? p.include_vat ?? p.IncludeVAT),
          vatAmount: Number(p.vatAmount ?? p.vat_amount ?? p.VATAmount ?? 0),
          invoiceNumber: String(p.invoiceNumber ?? p.invoice_number ?? p.InvoiceNumber ?? ""),
          allocatedBy: (p.allocatedBy ?? p.allocated_by ?? "project") as "project" | "pettycash",
          requiresInvoice: Boolean(p.requiresInvoice ?? p.requires_invoice ?? p.RequiresInvoice),
          invoiceAttachment: String(p.invoiceAttachment ?? p.invoice_attachment ?? p.InvoiceAttachment ?? "")
        })),
        load("labour.php", setLabourPayments, (l: any) => ({
          id: String(l.id ?? ""),
          projectId: String(l.projectId ?? l.project_id ?? ""),
          workerName: String(l.workerName ?? l.worker_name ?? ""),
          hoursWorked: Number(l.hoursWorked ?? l.hours_worked ?? 0),
          hourlyRate: Number(l.hourlyRate ?? l.hourly_rate ?? 0),
          date: String(l.date ?? ""),
          description: String(l.description ?? ""),
          totalAmount: Number(l.totalAmount ?? l.total_amount ?? 0),
          status: (l.status === "paid" ? "paid" : "pending")
        })),
        load("salaries.php", setSalaries, (s: any) => ({
          id: String(s.id ?? ""),
          staffId: String(s.staffId ?? s.staff_id ?? ""),
          date: String(s.date ?? ""),
          basicSalary: Number(s.basicSalary ?? s.basic_salary ?? 0),
          otherAllowance: Number(s.otherAllowance ?? s.other_allowance ?? 0),
          absentDays: Number(s.absentDays ?? s.absent_days ?? 0),
          overtimeHours: Number(s.overtimeHours ?? s.overtime_hours ?? 0),
          overtimeRate: Number(s.overtimeRate ?? s.overtime_rate ?? 0),
          totalAmount: Number(s.totalAmount ?? s.total_amount ?? 0),
          projectId: String(s.projectId ?? s.project_id ?? ""),
          outstandingDeduction: Number(s.outstandingDeduction ?? s.outstanding_deduction ?? 0),
          advanceDeduction: Number(s.advanceDeduction ?? s.advance_deduction ?? 0),
          advanceDeductionReason: String(s.advanceDeductionReason ?? s.advance_deduction_reason ?? ""),
          includeVAT: Boolean(s.includeVAT ?? s.include_vat),
          vatAmount: Number(s.vatAmount ?? s.vat_amount ?? 0),
          salaryMonthEnd: String(s.salaryMonthEnd ?? s.salary_month_end ?? "")
        })),
        load("staff_leaves.php", setLeaveRecords, (l: any) => ({
          id: String(l.id ?? ""),
          staffId: String(l.staffId ?? l.staff_id ?? ""),
          startDate: String(l.startDate ?? l.start_date ?? ""),
          endDate: String(l.endDate ?? l.end_date ?? ""),
          leaveType: String(l.leaveType ?? l.leave_type ?? "annual"),
          status: String(l.status ?? "pending"),
          reason: String(l.reason ?? ""),
          daysRequested: Number(l.daysRequested ?? l.days_requested ?? l.days ?? 0),
          days: Number(l.days ?? l.daysRequested ?? l.days_requested ?? 0),
          approvedDays: Number(l.approvedDays ?? l.approved_days ?? 0),
          appliedDate: String(l.appliedDate ?? l.applied_date ?? ""),
          notes: String(l.notes ?? ""),
          year: Number(l.year ?? 0),
          includeVAT: Boolean(l.includeVAT ?? l.include_vat),
          vatAmount: Number(l.vatAmount ?? l.vat_amount ?? 0)
        } as any)),
        load("staff_leave_benefits.php", setLeaveSalaryRecords, (l: any) => ({
          id: String(l.id ?? ""),
          staffId: String(l.staffId ?? l.staff_id ?? ""),
          leaveId: String(l.leaveId ?? l.leave_id ?? ""),
          days: Number(l.days ?? 0),
          amount: Number(l.amount ?? 0),
          date: String(l.date ?? ""),
          status: String(l.status ?? "pending"),
          year: Number(l.year ?? 0),
          basicSalary: Number(l.basicSalary ?? l.basic_salary ?? 0),
          otherAllowance: Number(l.otherAllowance ?? l.other_allowance ?? 0),
          absentDays: Number(l.absentDays ?? l.absent_days ?? 0),
          overtimeHours: Number(l.overtimeHours ?? l.overtime_hours ?? 0),
          totalAmount: Number(l.totalAmount ?? l.total_amount ?? 0),
          projectId: String(l.projectId ?? l.project_id ?? ""),
          outstandingDeduction: Number(l.outstandingDeduction ?? l.outstanding_deduction ?? 0),
          notes: String(l.notes ?? ""),
          includeVAT: Boolean(l.includeVAT ?? l.include_vat),
          vatAmount: Number(l.vatAmount ?? l.vat_amount ?? 0)
        } as any)),
        load("shareholders.php", setShareholders, (s: any) => ({
          id: String(s.id ?? ""),
          name: String(s.name ?? ""),
          email: String(s.email ?? ""),
          phone: String(s.phone ?? ""),
          sharePercentage: Number(s.sharePercentage ?? s.share_percentage ?? 0),
          totalShares: Number(s.totalShares ?? s.total_shares ?? 0),
          status: String(s.status ?? "active") as "active" | "inactive",
          dividends: Array.isArray(s.dividends) ? sortByEntryDateDesc(s.dividends) : [],
          investments: Array.isArray(s.investments) ? sortByEntryDateDesc(s.investments) : []
        })),
        load("assets.php", setAssets, (a: any) => ({
          id: String(a.id ?? ""),
          name: String(a.name ?? ""),
          category: (a.category ?? "other") as Asset["category"],
          purchaseDate: String(a.purchaseDate ?? a.purchase_date ?? ""),
          purchaseValue: Number(a.purchaseValue ?? a.purchase_value ?? 0),
          currentValue: Number(a.currentValue ?? a.current_value ?? 0),
          depreciationMethod: (a.depreciationMethod ?? a.depreciation_method ?? "none") as Asset["depreciationMethod"],
          depreciationRate: a.depreciationRate !== undefined || a.depreciation_rate !== undefined
            ? Number(a.depreciationRate ?? a.depreciation_rate ?? 0)
            : undefined,
          usefulLife: a.usefulLife !== undefined || a.useful_life !== undefined
            ? Number(a.usefulLife ?? a.useful_life ?? 0)
            : undefined,
          location: String(a.location ?? ""),
          assignedTo: String(a.assignedTo ?? a.assigned_to ?? ""),
          status: (a.status ?? "active") as Asset["status"],
          serialNumber: String(a.serialNumber ?? a.serial_number ?? ""),
          warrantyExpiry: String(a.warrantyExpiry ?? a.warranty_expiry ?? ""),
          notes: String(a.notes ?? "")
        })),
        load("amc.php", setAmcContracts, (a: any) => ({
          id: String(a.id ?? ""),
          vendorId: String(a.vendorId ?? a.vendor_id ?? a.clientId ?? a.client_id ?? ""),
          contractNumber: String(a.contractNumber ?? a.contract_number ?? a.contractTitle ?? a.contract_title ?? ""),
          startDate: String(a.startDate ?? a.start_date ?? ""),
          endDate: String(a.endDate ?? a.end_date ?? ""),
          renewalDate: String(a.renewalDate ?? a.renewal_date ?? a.endDate ?? a.end_date ?? ""),
          contractValue: Number(a.contractValue ?? a.contract_value ?? 0),
          paymentReceived: Number(a.paymentReceived ?? a.payment_received ?? 0),
          includeVAT: Boolean(a.includeVAT ?? a.include_vat ?? false),
          status: (a.status ?? "active") as "active" | "expired" | "stopped",
          stoppedReason: String(a.stoppedReason ?? a.stopped_reason ?? ""),
          stoppedDate: String(a.stoppedDate ?? a.stopped_date ?? ""),
          visitFrequency: (a.visitFrequency ?? a.visit_frequency ?? "monthly") as "monthly" | "quarterly" | "half-yearly" | "yearly",
          nextVisitDate: String(a.nextVisitDate ?? a.next_visit_date ?? ""),
          visits: Array.isArray(a.visits) ? sortByEntryDateDesc(a.visits) : [],
          variations: Array.isArray(a.variations) ? sortByEntryDateDesc(a.variations) : [],
          payments: Array.isArray(a.payments) ? sortByEntryDateDesc(a.payments) : []
        }))
      ]);

      try {
        const [subcontractorRows, paymentRows] = await Promise.all([
          apiGet("subcontractors.php"),
          apiGet("subcontractor_payments.php").catch(() => [])
        ]);

        const safeSubcontractors = Array.isArray(subcontractorRows) ? subcontractorRows : [];
        const safePayments = Array.isArray(paymentRows) ? paymentRows : [];

        const paymentsBySubcontractor = safePayments.reduce((acc: Record<string, SubcontractorPayment[]>, row: any) => {
          const subcontractorId = String(row.subcontractorId ?? row.subcontractor_id ?? "").trim();
          if (!subcontractorId) return acc;

          const payment: SubcontractorPayment = {
            id: String(row.id ?? ""),
            subcontractorId,
            projectId: String(row.projectId ?? row.project_id ?? ""),
            amount: Number(row.amount || 0),
            date: String(row.date ?? ""),
            description: String(row.description ?? ""),
            status: (row.status === "paid" ? "paid" : "pending"),
            invoiceNumber: String(row.invoiceNumber ?? row.invoice_number ?? ""),
            includeVAT: Boolean(row.includeVAT ?? row.include_vat),
            vatAmount: Number(row.vatAmount ?? row.vat_amount ?? 0),
            requiresInvoice: Boolean(row.requiresInvoice ?? row.requires_invoice),
            invoiceAttachment: String(row.invoiceAttachment ?? row.invoice_attachment ?? "")
          };

          const key = subcontractorId;
          if (!acc[key]) acc[key] = [];
          acc[key].push(payment);
          return acc;
        }, {});

        const mergedSubcontractors: Subcontractor[] = safeSubcontractors.map((s: any) => {
          const id = String(s.id ?? "").trim();
          return {
            id,
            company: s.company ?? "",
            email: s.email ?? "",
            phone: s.phone ?? "",
            specialty: s.specialty ?? "",
            rate: Number(s.rate || 0),
            status: s.status === "inactive" ? "inactive" : "active",
            vendorId: s.vendorId ?? s.vendor_id ?? "",
            payments: sortByEntryDateDesc(
              paymentsBySubcontractor[id] ?? (Array.isArray(s.payments) ? s.payments : [])
            )
          };
        });

        setSubcontractors(sortByEntryDateDesc(mergedSubcontractors));
      } catch (e) {
        console.error("subcontractors/payments load failed", e);
        setSubcontractors([]);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    loadAll();
  }, [currentUser, tenantId]);

  // =============================
  // CRUD HELPERS
  // =============================
  const saveProject = async (p: Partial<TenantAwareProject>) => {
    const isExisting = Boolean(p.id && projects.some((proj) => proj.id === p.id));
    await apiSend("projects.php", isExisting ? "PUT" : "POST", p);
    loadAll();
  };

  // =============================
  // LOAD ORG -> TENANT (API ONLY)
  // =============================
  useEffect(() => {
    if (!currentUser) return;
    const loadOrganizations = async () => {
      try {
        const rows = await apiGet("organizations.php");
        if (!Array.isArray(rows)) {
          setOrganizations([]);
          return;
        }
        const mapped: Organization[] = rows.map((o: any) => ({
          id: String(o.id ?? ""),
          name: String(o.name ?? ""),
          description: String(o.description ?? ""),
          isActive: Boolean(o.is_active ?? o.isActive ?? true),
          createdAt: String(o.created_at ?? o.createdAt ?? ""),
          updatedAt: String(o.updated_at ?? o.updatedAt ?? "")
        }));
        setOrganizations(mapped);
        if (!tenantId && mapped.length > 0) setTenantId(mapped[0].id);
      } catch (e) {
        console.error("organizations.php", e);
        setOrganizations([]);
      }
    };
    loadOrganizations();
  }, [currentUser]);

  const deleteProject = async (id: string) => {
    await fetch(`${API}/projects.php?id=${id}`, { method: "DELETE" });
    loadAll();
  };

  const saveVendor = async (v: Partial<TenantAwareVendor>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const payload: any = { ...v, tenantId: v.tenantId || tenantId };

      // Normalize/validate id: if present, must be numeric
      if (payload.id !== undefined && payload.id !== null && payload.id !== "") {
        const idNum = Number(payload.id);
        if (!Number.isFinite(idNum)) throw new Error("Invalid id");
        payload.id = idNum;
      } else {
        // ensure POST doesn't include id
        delete payload.id;
      }

      // log payload for debugging
      console.debug("saveVendor payload:", payload);

      const method = payload.id ? "PUT" : "POST";
      const res = await fetch(`${API}/vendors.php`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const raw = await res.text().catch(() => "");
      let json: any = null;

      try {
        json = raw ? JSON.parse(raw) : null;
      } catch (err) {
        console.error("saveVendor: failed to parse response as JSON", { status: res.status, raw });
        throw new Error(raw || `HTTP ${res.status}`);
      }

      if (!res.ok) {
        console.error("saveVendor: server error", { status: res.status, json });
        throw new Error((json && json.error) || raw || `HTTP ${res.status}`);
      }

      // success
      await loadAll();
      return json;
    } catch (e: any) {
      console.error("saveVendor", e);
      setError(e?.message || String(e));
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const deleteVendor = async (id: string | number) => {
    try {
      const normalizedId = String(id ?? "").trim();
      if (!normalizedId) throw new Error("Invalid vendor id");
      await apiSend(`vendors.php?id=${encodeURIComponent(normalizedId)}`, "DELETE", null);
      loadAll();
    } catch (e: any) {
      console.error("deleteVendor", e);
      setError(e?.message || String(e));
    }
  };

  const saveExpense = async (e: Partial<TenantAwareCompanyExpense>) => {
    await apiSend("expenses.php", e.id ? "PUT" : "POST", e);
    loadAll();
  };

  const deleteExpense = async (id: string | number) => {
    const normalizedId = String(id ?? "").trim();
    if (!normalizedId) throw new Error("Invalid expense id");
    await fetch(`${API}/expenses.php?id=${encodeURIComponent(normalizedId)}`, { method: "DELETE" });
    loadAll();
  };

  const saveStaff = async (s: Partial<TenantAwareStaff>) => {
    await apiSend("staff.php", s.id ? "PUT" : "POST", s);
    loadAll();
  };

  const deleteStaff = async (id: number) => {
    await apiSend(`staff.php?id=${encodeURIComponent(String(id))}`, "DELETE", null);
    loadAll();
  };

  // Additional CRUD helpers
  const savePurchase = async (p: Partial<Purchase>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const payload: any = { ...p, tenantId: (p as any).tenantId || tenantId };
      if (payload.id !== undefined && payload.id !== null && payload.id !== "") {
        const idNum = Number(payload.id);
        if (!Number.isFinite(idNum)) throw new Error("Invalid id");
        payload.id = idNum;
      } else delete payload.id;
      await apiSend("purchases.php", payload.id ? "PUT" : "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("savePurchase", e);
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const deletePurchase = async (id: number) => {
    try {
      await fetch(`${API}/purchases.php?id=${Number(id)}`, { method: "DELETE" });
      loadAll();
    } catch (e: any) {
      console.error("deletePurchase", e);
      setError(e?.message || String(e));
    }
  };

  const saveSubcontractor = async (s: Partial<Subcontractor>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const payload: any = { ...s, tenantId: (s as any).tenantId || tenantId };
      if (payload.id !== undefined && payload.id !== null) {
        payload.id = String(payload.id).trim();
      }
      if (!payload.id) delete payload.id;
      await apiSend("subcontractors.php", payload.id ? "PUT" : "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("saveSubcontractor", e);
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const deleteSubcontractor = async (id: string | number) => {
    try {
      const normalizedId = String(id ?? "").trim();
      if (!normalizedId) throw new Error("Invalid subcontractor id");
      await apiSend(`subcontractors.php?id=${encodeURIComponent(normalizedId)}`, "DELETE", null);
      loadAll();
    } catch (e: any) {
      console.error("deleteSubcontractor", e);
      setError(e?.message || String(e));
    }
  };

  const saveSubcontractorPayment = async (p: Partial<SubcontractorPayment>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const payload: any = { ...p };
      if (payload.id !== undefined && payload.id !== null) {
        payload.id = String(payload.id).trim();
      }
      if (!payload.id) delete payload.id;
      await apiSend("subcontractor_payments.php", payload.id ? "PUT" : "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("saveSubcontractorPayment", e);
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const deleteSubcontractorPayment = async (id: string | number) => {
    try {
      const normalizedId = String(id ?? "").trim();
      if (!normalizedId) throw new Error("Invalid subcontractor payment id");
      await fetch(`${API}/subcontractor_payments.php?id=${encodeURIComponent(normalizedId)}`, { method: "DELETE" });
      await loadAll();
    } catch (e: any) {
      console.error("deleteSubcontractorPayment", e);
      setError(e?.message || String(e));
    }
  };

  const saveAmcContract = async (a: Partial<AMCContract>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const payload: any = { ...a, tenantId: (a as any).tenantId || tenantId };
      if (payload.id !== undefined && payload.id !== null) payload.id = String(payload.id).trim();
      if (!payload.id) delete payload.id;
      // Use POST for both create/update to avoid hosting/proxy issues with PUT.
      // Backend amc.php already performs upsert based on payload.id.
      await apiSend("amc.php", "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("saveAmcContract", e);
      setError(e?.message || String(e));
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const deleteAmcContract = async (id: string | number) => {
    try {
      await fetch(`${API}/amc.php?id=${encodeURIComponent(String(id))}`, { method: "DELETE" });
      loadAll();
    } catch (e: any) {
      console.error("deleteAmcContract", e);
      setError(e?.message || String(e));
      throw e;
    }
  };

  const saveShareholder = async (s: Partial<Shareholder>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const payload: any = { ...s, tenantId: (s as any).tenantId || tenantId };
      if (payload.id !== undefined && payload.id !== null) payload.id = String(payload.id).trim();
      if (!payload.id) delete payload.id;
      await apiSend("shareholders.php", payload.id ? "PUT" : "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("saveShareholder", e);
      setError(e?.message || String(e));
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const deleteShareholder = async (id: string | number) => {
    try {
      await fetch(`${API}/shareholders.php?id=${encodeURIComponent(String(id))}`, { method: "DELETE" });
      loadAll();
    } catch (e: any) {
      console.error("deleteShareholder", e);
      setError(e?.message || String(e));
      throw e;
    }
  };

  const saveAsset = async (a: Partial<Asset>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const payload: any = {
        ...a,
        tenantId: (a as any).tenantId || tenantId,
        purchaseValue: Number((a as any).purchaseValue ?? (a as any).purchase_value ?? 0),
        currentValue: Number((a as any).currentValue ?? (a as any).current_value ?? 0),
        depreciationRate: (a as any).depreciationRate !== undefined ? Number((a as any).depreciationRate) : undefined,
        usefulLife: (a as any).usefulLife !== undefined ? Number((a as any).usefulLife) : undefined
      };
      if (payload.id !== undefined && payload.id !== null) payload.id = String(payload.id).trim();
      if (!payload.id) delete payload.id;
      await apiSend("assets.php", payload.id ? "PUT" : "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("saveAsset", e);
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const deleteAsset = async (id: string | number) => {
    try {
      await fetch(`${API}/assets.php?id=${encodeURIComponent(String(id))}`, { method: "DELETE" });
      loadAll();
    } catch (e: any) {
      console.error("deleteAsset", e);
      setError(e?.message || String(e));
    }
  };

  const saveLabourPayment = async (l: Partial<LabourPayment>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const payload: any = { ...l, tenantId: (l as any).tenantId || tenantId };
      if (payload.id !== undefined && payload.id !== null) payload.id = String(payload.id).trim();
      if (!payload.id) delete payload.id;
      await apiSend("labour.php", payload.id ? "PUT" : "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("saveLabourPayment", e);
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const deleteLabourPayment = async (id: number) => {
    try {
      await fetch(`${API}/labour.php?id=${encodeURIComponent(String(id))}`, { method: "DELETE" });
      loadAll();
    } catch (e: any) {
      console.error("deleteLabourPayment", e);
      setError(e?.message || String(e));
    }
  };

  const savePettyCash = async (p: Partial<PettyCashEntry>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const payload: any = {
        ...p,
        tenantId: (p as any).tenantId || tenantId,
        amount: Number((p as any).amount ?? 0),
        outstandingAmount: Number((p as any).outstandingAmount ?? 0),
        vatAmount: Number((p as any).vatAmount ?? 0),
        includeVAT: Boolean((p as any).includeVAT),
        isOutstanding: Boolean((p as any).isOutstanding)
      };
      if (payload.id !== undefined && payload.id !== null) payload.id = String(payload.id).trim();
      if (!payload.id) delete payload.id;
      await apiSend("pettycash.php", payload.id ? "PUT" : "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("savePettyCash", e);
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const deletePettyCash = async (id: number) => {
    try {
      await fetch(`${API}/pettycash.php?id=${encodeURIComponent(String(id))}`, { method: "DELETE" });
      loadAll();
    } catch (e: any) {
      console.error("deletePettyCash", e);
      setError(e?.message || String(e));
    }
  };

  const saveCashClearance = async (c: Partial<CashClearanceEntry>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const isExisting = Boolean(c.id && cashClearanceRecords.some((x: any) => String(x.id) === String(c.id)));
      const payload: any = {
        ...c,
        tenantId: (c as any).tenantId || tenantId,
        amount: Number((c as any).amount ?? 0),
        vatAmount: Number((c as any).vatAmount ?? 0),
        includeVAT: Boolean((c as any).includeVAT),
        requiresInvoice: Boolean((c as any).requiresInvoice)
      };
      if (payload.id !== undefined && payload.id !== null) payload.id = String(payload.id).trim();
      if (!payload.id || !isExisting) {
        // For new records, always create (POST) even if UI generated a temporary id.
        // This avoids accidental PUT with non-existing id.
      }
      await apiSend("cashclearance.php", isExisting ? "PUT" : "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("saveCashClearance", e);
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const deleteCashClearance = async (id: number) => {
    try {
      await fetch(`${API}/cashclearance.php?id=${encodeURIComponent(String(id))}`, { method: "DELETE" });
      loadAll();
    } catch (e: any) {
      console.error("deleteCashClearance", e);
      setError(e?.message || String(e));
    }
  };

  const saveSalary = async (s: Partial<StaffSalary>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const payload: any = { ...s, tenantId: (s as any).tenantId || tenantId };
      payload.includeVAT = Boolean((s as any).includeVAT ?? (s as any).include_vat ?? false);
      payload.vatAmount = Number((s as any).vatAmount ?? (s as any).vat_amount ?? 0);
      payload.salaryMonthEnd = String((s as any).salaryMonthEnd ?? (s as any).salary_month_end ?? "");
      if (payload.id !== undefined && payload.id !== null) payload.id = String(payload.id).trim();
      if (!payload.id) delete payload.id;
      await apiSend("salaries.php", payload.id ? "PUT" : "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("saveSalary", e);
      setError(e?.message || String(e));
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const deleteSalary = async (id: string | number) => {
    try {
      await apiSend(`salaries.php?id=${encodeURIComponent(String(id))}`, "DELETE", null);
      loadAll();
    } catch (e: any) {
      console.error("deleteSalary", e);
      setError(e?.message || String(e));
      throw e;
    }
  };

  const saveLeave = async (l: Partial<Leave>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const isExisting = Boolean(l.id && leaveRecords.some((x: any) => String(x.id) === String(l.id)));
      const payload: any = {
        ...l,
        tenantId: (l as any).tenantId || tenantId,
        daysRequested: Number((l as any).daysRequested ?? (l as any).days_requested ?? (l as any).days ?? 0),
        approvedDays: Number((l as any).approvedDays ?? (l as any).approved_days ?? 0),
        year: Number((l as any).year ?? 0),
        includeVAT: Boolean((l as any).includeVAT ?? (l as any).include_vat ?? false),
        vatAmount: Number((l as any).vatAmount ?? (l as any).vat_amount ?? 0)
      };
      if (payload.id !== undefined && payload.id !== null) payload.id = String(payload.id).trim();
      if (!payload.id || !isExisting) {
        // For new records, always create (POST) even if UI generated a temporary id.
        // This avoids accidental PUT with non-existing id.
      }
      await apiSend("staff_leaves.php", isExisting ? "PUT" : "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("saveLeave", e);
      setError(e?.message || String(e));
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const deleteLeave = async (id: string | number) => {
    try {
      await apiSend(`staff_leaves.php?id=${encodeURIComponent(String(id))}`, "DELETE", null);
      loadAll();
    } catch (e: any) {
      console.error("deleteLeave", e);
      setError(e?.message || String(e));
      throw e;
    }
  };

  const saveLeaveSalary = async (l: Partial<LeaveSalary>) => {
    if (!API) return;
    setLoading(true);
    setError(null);
    try {
      const isExisting = Boolean(l.id && leaveSalaryRecords.some((x: any) => String(x.id) === String(l.id)));
      const payload: any = {
        ...l,
        tenantId: (l as any).tenantId || tenantId,
        days: Number((l as any).days ?? 0),
        amount: Number((l as any).amount ?? 0),
        year: Number((l as any).year ?? 0),
        basicSalary: Number((l as any).basicSalary ?? (l as any).basic_salary ?? 0),
        otherAllowance: Number((l as any).otherAllowance ?? (l as any).other_allowance ?? 0),
        absentDays: Number((l as any).absentDays ?? (l as any).absent_days ?? 0),
        overtimeHours: Number((l as any).overtimeHours ?? (l as any).overtime_hours ?? 0),
        totalAmount: Number((l as any).totalAmount ?? (l as any).total_amount ?? 0),
        outstandingDeduction: Number((l as any).outstandingDeduction ?? (l as any).outstanding_deduction ?? 0),
        includeVAT: Boolean((l as any).includeVAT ?? (l as any).include_vat ?? false),
        vatAmount: Number((l as any).vatAmount ?? (l as any).vat_amount ?? 0)
      };
      if (!isExisting && !String(payload.leaveId ?? payload.leave_id ?? "").trim()) {
        throw new Error("leaveId is required for creating leave benefits");
      }
      if (isExisting) {
        if (payload.id !== undefined && payload.id !== null) payload.id = String(payload.id).trim();
      } else {
        // Let DB allocate PK if table uses AUTO_INCREMENT or strict numeric id.
        delete payload.id;
      }
      await apiSend("staff_leave_benefits.php", isExisting ? "PUT" : "POST", payload);
      await loadAll();
    } catch (e: any) {
      console.error("saveLeaveSalary", e);
      setError(e?.message || String(e));
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const deleteLeaveSalary = async (id: string | number) => {
    try {
      await apiSend(`staff_leave_benefits.php?id=${encodeURIComponent(String(id))}`, "DELETE", null);
      loadAll();
    } catch (e: any) {
      console.error("deleteLeaveSalary", e);
      setError(e?.message || String(e));
      throw e;
    }
  };

  return (
    <AppContext.Provider
      value={{
        loading,
        error,
        staffList,
        expenses,
        salaries,
        pettyCashRecords,
        cashClearanceRecords,
        projects,
        subcontractors,
        labourPayments,
        purchases,
        vendors,
        amcContracts,
        shareholders,
        leaveRecords,
        leaveSalaryRecords,
        assets,
        tenantId,
        currentUser,
        organizations,
        reloadAll: loadAll,
          // setters
          setStaffList,
          setExpenses,
          setSalaries,
          setPettyCashRecords,
          setCashClearanceRecords,
          setProjects,
          setSubcontractors,
          setLabourPayments,
          setPurchases,
          setVendors,
          setAmcContracts,
          setShareholders,
          setLeaveRecords,
          setLeaveSalaryRecords,
          setAssets,
          setOrganizations,
          setTenantId,

          // CRUD
          saveProject,
          deleteProject,
          saveVendor,
          deleteVendor,
          saveExpense,
          deleteExpense,
          saveStaff,
          deleteStaff,

          // purchases
          savePurchase,
          deletePurchase,

          // subcontractors
          saveSubcontractor,
          deleteSubcontractor,
          saveSubcontractorPayment,
          deleteSubcontractorPayment,

          // amc
          saveAmcContract,
          deleteAmcContract,

          // shareholders
          saveShareholder,
          deleteShareholder,

          // assets
          saveAsset,
          deleteAsset,

          // labour payments
          saveLabourPayment,
          deleteLabourPayment,

          // petty cash
          savePettyCash,
          deletePettyCash,

          // cash clearance
          saveCashClearance,
          deleteCashClearance,

          // salaries
          saveSalary,
          deleteSalary,

          // leaves
          saveLeave,
          deleteLeave,
          saveLeaveSalary,
          deleteLeaveSalary
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
};



