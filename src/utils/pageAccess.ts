export type AppPage =
  | 'dashboard'
  | 'projects'
  | 'amc'
  | 'subcontractors'
  | 'labour-payments'
  | 'purchases'
  | 'vendors'
  | 'company-expenses'
  | 'general-expenses'
  | 'invoices'
  | 'purchase-orders'
  | 'assets'
  | 'cash-management'
  | 'timesheets'
  | 'staff-management'
  | 'staff'
  | 'staff-vacation'
  | 'shareholders'
  | 'vat-reports'
  | 'reports'
  | 'expenses-report'
  | 'settings'
  | 'user-management'
  | 'activity-log'
  | 'master-files';

type Role = string | undefined | null;

const ALL_PAGES: AppPage[] = [
  'dashboard',
  'projects',
  'amc',
  'subcontractors',
  'labour-payments',
  'purchases',
  'vendors',
  'company-expenses',
  'general-expenses',
  'invoices',
  'purchase-orders',
  'assets',
  'cash-management',
  'timesheets',
  'staff-management',
  'staff',
  'staff-vacation',
  'shareholders',
  'vat-reports',
  'reports',
  'expenses-report',
  'settings',
  'user-management',
  'activity-log',
  'master-files'
];

const PROJECT_OPS_PAGES: AppPage[] = [
  'dashboard',
  'projects',
  'amc',
  'subcontractors',
  'labour-payments',
  'purchases',
  'vendors',
  'timesheets'
];

const FINANCE_PAGES: AppPage[] = [
  'dashboard',
  'company-expenses',
  'general-expenses',
  'invoices',
  'purchase-orders',
  'cash-management',
  'assets',
  'shareholders',
  'vat-reports',
  'reports',
  'expenses-report'
];

const HR_PAGES: AppPage[] = [
  'staff-management',
  'staff',
  'staff-vacation',
  'timesheets'
];

const PURCHASE_PAGES: AppPage[] = [
  'purchases',
  'vendors',
  'invoices',
  'purchase-orders'
];

const COMMON_PAGES: AppPage[] = [
  'dashboard',
  'timesheets'
];

const ROLE_PAGES: Record<string, AppPage[]> = {
  super_admin: ALL_PAGES,
  admin: ALL_PAGES,
  manager: Array.from(new Set<AppPage>([...PROJECT_OPS_PAGES, ...FINANCE_PAGES, ...HR_PAGES])),
  supervisor: PROJECT_OPS_PAGES,
  purchase: PURCHASE_PAGES,
  accounts: FINANCE_PAGES,
  hr: HR_PAGES,
  common: COMMON_PAGES,
  user: COMMON_PAGES,
  'manager-projects': PROJECT_OPS_PAGES
};

const normalizeRole = (role: Role): string => String(role || '').trim().toLowerCase().replace(/_/g, '-');

export const getAllowedPages = (role: Role): AppPage[] => {
  const key = normalizeRole(role);
  if (key === 'super-admin') return ALL_PAGES;
  return ROLE_PAGES[key] || ROLE_PAGES.user;
};

export const canAccessPage = (role: Role, page: string): boolean => {
  const key = normalizeRole(role);
  if (key === 'super-admin') return true;
  const allowed = getAllowedPages(role);
  return allowed.includes(page as AppPage);
};

export const getDefaultPageForRole = (role: Role): AppPage => {
  const allowed = getAllowedPages(role);
  return allowed.includes('dashboard') ? 'dashboard' : (allowed[0] || 'dashboard');
};
