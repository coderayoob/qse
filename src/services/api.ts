// API Service for Quick Safety ERP System
// Connects to PHP backend API

const RAW_API_BASE_URL = (import.meta as any)?.env?.VITE_API_URL || "https://a90.in/qse/accounts/api";
const API_BASE_URL = String(RAW_API_BASE_URL).replace(/\/+$/, "");
const API_CANDIDATES = (() => {
  const list: string[] = [];
  const add = (v?: string) => {
    const x = String(v || "").replace(/\/+$/, "");
    if (!x) return;
    if (!list.includes(x)) list.push(x);
  };
  add(API_BASE_URL);
  try {
    if (/^https?:\/\//i.test(API_BASE_URL)) {
      const origin = new URL(API_BASE_URL).origin;
      add(`${origin}/qse/accounts/api`);
    }
  } catch {}
  add("/qse/accounts/api");
  return list;
})();

// Define types for request options
interface ApiOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  [key: string]: any;
}

// Generic API call function
async function apiCall(endpoint: string, options: ApiOptions = {}): Promise<any> {
  const normalizedEndpoint = String(endpoint).replace(/^\/+/, '');
  const currentUserRaw = localStorage.getItem('currentUser');
  let currentUser: { id?: string | number; name?: string; role?: string } | null = null;
  try {
    currentUser = currentUserRaw ? JSON.parse(currentUserRaw) : null;
  } catch {
    currentUser = null;
  }
  
  const config: RequestInit = {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(currentUser?.id ? { 'X-User-Id': String(currentUser.id) } : {}),
      ...(currentUser?.name ? { 'X-User-Name': String(currentUser.name) } : {}),
      ...(currentUser?.role ? { 'X-User-Role': String(currentUser.role) } : {}),
      ...(options.headers || {}),
    },
    ...options,
  };

  try {
    let lastErr = '';
    for (const base of API_CANDIDATES) {
      const url = `${base}/${normalizedEndpoint}`;
      const response = await fetch(url, config);
      const probe = await response.clone().text().catch(() => '');
      const ct = String(response.headers.get('content-type') || '').toLowerCase();
      const looksHtml = ct.includes('text/html') || /^\s*<!doctype html/i.test(probe) || /^\s*<html/i.test(probe);
      if (response.ok && !looksHtml) {
        return probe ? JSON.parse(probe) : null;
      }
      lastErr = probe || `HTTP error! status: ${response.status}`;
    }
    throw new Error(lastErr || 'API request failed');
  } catch (error) {
    console.error('API call failed:', error);
    throw error;
  }
}

// Staff API functions
export const staffApi = {
 getAll: () => apiCall('staff.php'),
  getById: (id: string) => apiCall(`staff.php?id=${encodeURIComponent(String(id))}`),
  create: (data: any) => apiCall('staff.php', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  update: (id: string, data: any) => apiCall(`staff.php?id=${encodeURIComponent(String(id))}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  delete: (id: string) => apiCall(`staff.php?id=${encodeURIComponent(String(id))}`, {
    method: 'DELETE',
  }),
};

// Projects API functions
export const projectsApi = {
  getAll: () => apiCall('projects.php'),
  getById: (id: string) => apiCall(`projects.php?id=${encodeURIComponent(String(id))}`),
};

// Vendors API functions
export const vendorsApi = {
  getAll: () => apiCall('vendors.php'),
  getById: (id: string) => apiCall(`vendors.php?id=${encodeURIComponent(String(id))}`),
};

export const invoicesApi = {
  getAll: () => apiCall('invoices.php'),
  getById: (id: string) => apiCall(`invoices.php?id=${encodeURIComponent(String(id))}`),
  create: (data: any) => apiCall('invoices.php', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  update: (data: any) => apiCall('invoices.php', {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  delete: (id: string) => apiCall(`invoices.php?id=${encodeURIComponent(String(id))}`, {
    method: 'DELETE',
  }),
};

// Company Expenses API functions
export const expensesApi = {
  getAll: () => apiCall('expenses.php'),
  getById: (id: string) => apiCall(`expenses.php?id=${encodeURIComponent(String(id))}`),
};

// Staff Salaries API functions
export const salariesApi = {
  getAll: () => apiCall('salaries.php'),
  getById: (id: string) => apiCall(`salaries.php?id=${encodeURIComponent(String(id))}`),
};

// Petty Cash API functions
export const pettyCashApi = {
  getAll: () => apiCall('pettycash.php'),
  getById: (id: string) => apiCall(`pettycash.php?id=${encodeURIComponent(String(id))}`),
};

// Cash Clearance API functions
export const cashClearanceApi = {
  getAll: () => apiCall('cashclearance.php'),
  getById: (id: string) => apiCall(`cashclearance.php?id=${encodeURIComponent(String(id))}`),
};

// Subcontractors API functions
export const subcontractorsApi = {
  getAll: () => apiCall('subcontractors.php'),
  getById: (id: string) => apiCall(`subcontractors.php?id=${encodeURIComponent(String(id))}`),
};

// Labour Payments API functions
export const labourPaymentsApi = {
  getAll: () => apiCall('labour.php'),
  getById: (id: string) => apiCall(`labour.php?id=${encodeURIComponent(String(id))}`),
};

// Purchases API functions
export const purchasesApi = {
  getAll: () => apiCall('purchases.php'),
  getById: (id: string) => apiCall(`purchases.php?id=${encodeURIComponent(String(id))}`),
};

// AMC Contracts API functions
export const amcContractsApi = {
  getAll: () => apiCall('amc.php'),
  getById: (id: string) => apiCall(`amc.php?id=${encodeURIComponent(String(id))}`),
};

// Shareholders API functions
export const shareholdersApi = {
  getAll: () => apiCall('shareholders.php'),
  getById: (id: string) => apiCall(`shareholders.php?id=${encodeURIComponent(String(id))}`),
};

// Assets API functions
export const assetsApi = {
  getAll: () => apiCall('assets.php'),
  getById: (id: string) => apiCall(`assets.php?id=${encodeURIComponent(String(id))}`),
};

// Leave Records API functions
export const leaveRecordsApi = {
  getAll: () => apiCall('staff_leaves.php'),
  getById: (id: string) => apiCall(`staff_leaves.php?id=${encodeURIComponent(String(id))}`),
};

// Leave Salary Records API functions
export const leaveSalaryRecordsApi = {
  getAll: () => apiCall('staff_leave_benefits.php'),
  getById: (id: string) => apiCall(`staff_leave_benefits.php?id=${encodeURIComponent(String(id))}`),
};

// Users API functions
export const usersApi = {
  getAll: () => apiCall('users.php'),
  getById: (id: string) => apiCall(`users.php?id=${id}`),
  create: (data: any) => apiCall('users.php', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string | number, data: any) => apiCall(`users.php?id=${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string | number) => apiCall(`users.php?id=${id}`, { method: 'DELETE' }),
};

// Auth API
export const authApi = {
  login: (data: any) => apiCall('auth.php', { method: 'POST', body: JSON.stringify(data) }),
  me: () => apiCall('auth.php', { method: 'GET' }),
  logout: () => apiCall('auth.php', { method: 'DELETE' }),
};

// Health check function
export const healthCheck = () => apiCall('');

export default {
  staff: staffApi,
  projects: projectsApi,
  vendors: vendorsApi,
  invoices: invoicesApi,
  expenses: expensesApi,
  salaries: salariesApi,
  pettyCash: pettyCashApi,
  cashClearance: cashClearanceApi,
  subcontractors: subcontractorsApi,
  labourPayments: labourPaymentsApi,
  purchases: purchasesApi,
  amcContracts: amcContractsApi,
  shareholders: shareholdersApi,
  assets: assetsApi,
  leaveRecords: leaveRecordsApi,
  leaveSalaryRecords: leaveSalaryRecordsApi,
  users: usersApi,
  healthCheck,
};

