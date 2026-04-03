import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Building } from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import { Project, Variation, PaymentReceipt, LabourPayment, Purchase, Subcontractor, SubcontractorPayment, CompanyExpense, PettyCashEntry } from '../types';
import { TenantAwareProject } from '../types/MasterFiles';
import { formatCurrency } from '../utils/currency';
import { calculateVAT } from '../utils/vat';
import { RiyalSymbol } from '../components/Currency';
import { ProjectDetail } from '../components/ProjectDetail';

interface LinkedInvoice {
  id: string;
  projectId?: string;
  project_id?: string;
  netTotal?: number;
  net_total?: number;
  status?: string;
  invoiceNo?: string;
  invoiceDate?: string;
  customerName?: string;
}

interface ProjectPurchaseOrder {
  id: string;
  projectId: string;
  orderNo: string;
  orderDate: string;
  supplierName: string;
  status: string;
  subtotal: number;
  vatTotal: number;
  netTotal: number;
  items: Array<{
    description?: string;
    quantity?: number;
  }>;
}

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

// Add this interface for the project form
interface ProjectFormData {
  id?: string;
  name: string;
  clientId: string;
  poNumber: string;
  startDate: string;
  endDate: string;
  budget: number;
  status: Project['status'];
  description: string;
  includeVAT: boolean;
}

// Status badge utility functions
const getStatusBadgeClass = (status: Project['status']) => {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800';
    case 'completed':
      return 'bg-blue-100 text-blue-800';
    case 'on-hold':
      return 'bg-yellow-100 text-yellow-800';
    case 'planning':
      return 'bg-purple-100 text-purple-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getStatusText = (status: Project['status']) => {
  switch (status) {
    case 'active':
      return 'Active';
    case 'completed':
      return 'Completed';
    case 'on-hold':
      return 'On Hold';
    case 'planning':
      return 'Planning';
    default:
      return status;
  }
};

const isVariationReceipt = (receipt: PaymentReceipt): boolean => {
  const id = String(receipt.id || '');
  const desc = String(receipt.description || '');
  return id.startsWith('VARPAY-') || desc.includes('[VARIATION]');
};

// Calculate project totals utility function
const calculateProjectTotals = (
  project: Project
) => {
  // Calculate approved variations (both positive and negative)
  const approvedVariations = project.variations
    .filter(v => v.status === 'approved')
    .reduce((sum, variation) => {
      if (variation.type === 'additional') {
        return sum + variation.amount;
      } else if (variation.type === 'reduction') {
        return sum - variation.amount;
      }
      return sum;
    }, 0);

  // Calculate total budget including all approved variations (positive and negative)
  // This ensures negative variations are subtracted from the project value
  const totalBudget = project.budget + approvedVariations;

  // Calculate total received payments (including variation payments)
  const receipts = Array.isArray(project.paymentReceipts) ? project.paymentReceipts : [];
  const mappedTotalReceived = receipts.reduce((sum, payment) => sum + payment.amount, 0);
  // Fallback for legacy/imported projects where only TotalReceived exists in DB.
  const totalReceived = mappedTotalReceived > 0 ? mappedTotalReceived : Number(project.totalReceived || 0);

  return {
    totalBudget,
    totalReceived,
    approvedVariations
  };
};

// Utility functions for ProjectDetail component
const calculateTotalBudgetWithVariations = (project: Project): number => {
  const approvedVariations = project.variations
    .filter(v => v.status === 'approved')
    .reduce((sum, variation) => {
      if (variation.type === 'additional') {
        return sum + variation.amount;
      } else if (variation.type === 'reduction') {
        return sum - variation.amount;
      }
      return sum;
    }, 0);
  // Include both positive and negative variations in the total project value
  return project.budget + approvedVariations;
};

// Generate next project ID in format PROJ-BA-XXX/YYYY
const generateNextProjectId = (projects: Project[], startDate: string): string => {
  const currentPrefix = 'PROJ-BA-';
  const legacyPrefix = 'PROJ-WCC-';
  // Use the year from the project start date instead of current year
  const projectYear = new Date(startDate).getFullYear();
  
  if (projects.length === 0) {
    return `${currentPrefix}001/${projectYear}`;
  }
  
  // Extract the highest number from existing IDs (supports both new and legacy prefixes)
  const projectNumbers = projects
    .filter(project =>
      (project.id.startsWith(currentPrefix) || project.id.startsWith(legacyPrefix)) &&
      project.id.includes(`/${projectYear}`)
    )
    .map(project => {
      const numberPart = project.id
        .replace(currentPrefix, '')
        .replace(legacyPrefix, '')
        .split('/')[0];
      return parseInt(numberPart, 10);
    })
    .filter(num => !isNaN(num));
  
  const maxNumber = projectNumbers.length > 0 ? Math.max(...projectNumbers) : 0;
  const nextNumber = maxNumber + 1;
  
  // Format with leading zeros (e.g., 001, 002, etc.)
  const formattedNumber = nextNumber.toString().padStart(3, '0');
  
  return `${currentPrefix}${formattedNumber}/${projectYear}`;
};

const calculateTotalApprovedVariations = (project: Project): number => {
  // Return the sum of all approved variations (positive and negative)
  return project.variations
    .filter(v => v.status === 'approved')
    .reduce((sum, variation) => {
      if (variation.type === 'additional') {
        return sum + variation.amount;
      } else if (variation.type === 'reduction') {
        return sum - variation.amount;
      }
      return sum;
    }, 0);
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB');
};

const calculateRemainingDays = (endDate: string): number => {
  const today = new Date();
  const end = new Date(endDate);
  const diffTime = end.getTime() - today.getTime();
  return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
};

const calculateProjectDuration = (startDate: string, endDate: string): number => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const Projects: React.FC = () => {
  const { projects, setProjects, subcontractors, vendors, labourPayments, purchases, expenses: companyExpenses, pettyCashRecords, saveProject, deleteProject } = useAppContext();
  const [selectedProject, setSelectedProject] = useState<TenantAwareProject | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<TenantAwareProject | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Add form state
  const [formData, setFormData] = useState<ProjectFormData>({
    name: '',
    clientId: '',
    poNumber: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    budget: 0,
    status: 'planning',
    description: '',
    includeVAT: false
  });
  
  // State for ProjectDetail component
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showVariationForm, setShowVariationForm] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentDescription, setPaymentDescription] = useState('');
  const [paymentIncludeVAT, setPaymentIncludeVAT] = useState(false);
  const [paymentVATAmount, setPaymentVATAmount] = useState(0);
  const [paymentIsVariation, setPaymentIsVariation] = useState(false);
  const [pendingInvoiceByProject, setPendingInvoiceByProject] = useState<Record<string, number>>({});
  const [linkedInvoices, setLinkedInvoices] = useState<LinkedInvoice[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<ProjectPurchaseOrder[]>([]);

  const [isAuthorized] = useState(false);
  const [, setShowAuthModal] = useState(false);
  
  // Dummy usage to prevent TypeScript unused variable warnings
  // These would be used in a full implementation of the authorization system
  useEffect(() => {
    // This is a placeholder for actual authorization logic
    // In a real implementation, this would check user permissions
    if (isAuthorized) {
      // Authorized user logic would go here
    }
  }, [isAuthorized]);

  const [variationForm, setVariationForm] = useState<Omit<Variation, 'id'>>({
    projectId: '',
    description: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    status: 'pending',
    type: 'additional',
    includeVAT: false,
    vatAmount: 0
  });

  useEffect(() => {
    const loadPendingInvoices = async () => {
      let loaded = false;
      for (const base of API_CANDIDATES) {
        try {
          const res = await fetch(`${base}/invoices.php`);
          const raw = await res.text().catch(() => '');
          const ct = String(res.headers.get('content-type') || '').toLowerCase();
          const looksHtml = ct.includes('text/html') || /^\s*<!doctype html/i.test(raw) || /^\s*<html/i.test(raw);
          if (!res.ok || looksHtml) continue;

          const rows: LinkedInvoice[] = raw ? JSON.parse(raw) : [];
          const map: Record<string, number> = {};
          (Array.isArray(rows) ? rows : []).forEach((inv) => {
            const status = String(inv.status || '').toLowerCase();
            if (status === 'paid' || status === 'cancelled') return;
            const pid = String(inv.projectId ?? inv.project_id ?? '').trim();
            if (!pid) return;
            const amt = Number(inv.netTotal ?? inv.net_total ?? 0);
            if (!Number.isFinite(amt) || amt <= 0) return;
            map[pid] = (map[pid] || 0) + amt;
          });
          setLinkedInvoices(Array.isArray(rows) ? rows : []);
          setPendingInvoiceByProject(map);
          loaded = true;
          break;
        } catch {
          // try next candidate
        }
      }
      if (!loaded) {
        setPendingInvoiceByProject({});
        setLinkedInvoices([]);
      }
    };

    void loadPendingInvoices();
  }, [projects]);

  useEffect(() => {
    const loadPurchaseOrders = async () => {
      for (const base of API_CANDIDATES) {
        try {
          const res = await fetch(`${base}/purchase_orders.php`);
          const raw = await res.text().catch(() => '');
          const ct = String(res.headers.get('content-type') || '').toLowerCase();
          const looksHtml = ct.includes('text/html') || /^\s*<!doctype html/i.test(raw) || /^\s*<html/i.test(raw);
          if (!res.ok || looksHtml) continue;

          const rows = raw ? JSON.parse(raw) : [];
          setPurchaseOrders(Array.isArray(rows) ? rows.map((row: any) => ({
            id: String(row.id ?? ''),
            projectId: String(row.projectId ?? row.project_id ?? ''),
            orderNo: String(row.orderNo ?? row.order_no ?? ''),
            orderDate: String(row.orderDate ?? row.order_date ?? ''),
            supplierName: String(row.supplierName ?? row.supplier_name ?? ''),
            status: String(row.status ?? 'draft'),
            subtotal: Number(row.subtotal ?? 0),
            vatTotal: Number(row.vatTotal ?? row.vat_total ?? 0),
            netTotal: Number(row.netTotal ?? row.net_total ?? 0),
            items: Array.isArray(row.items) ? row.items : []
          })) : []);
          return;
        } catch {
          // try next endpoint
        }
      }

      setPurchaseOrders([]);
    };

    void loadPurchaseOrders();
  }, []);

  // Filter projects based on search term
  const filteredProjects = projects.filter(project =>
    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(project.poNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.clientId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Update selectedProject when projects change
  useEffect(() => {
    if (selectedProject) {
      const updatedProject = projects.find(p => p.id === selectedProject.id);
      if (updatedProject && JSON.stringify(updatedProject) !== JSON.stringify(selectedProject)) {
        setSelectedProject(updatedProject);
      }
    }
  }, [projects, selectedProject]);

  // Calculate total expenses for a project
  const calculateTotalExpenses = (projectId: string) => {
    const getBaseAmount = (amount: number, includeVAT?: boolean, vatAmount?: number) => {
      if (!includeVAT) return amount;
      const safeVat = Number.isFinite(vatAmount as number) && (vatAmount as number) !== 0
        ? (vatAmount as number)
        : calculateVAT(amount, true);
      return amount - safeVat;
    };

    // Calculate labour expenses
    const labour = labourPayments
      .filter((payment: LabourPayment) => payment.projectId === projectId)
      .reduce((sum: number, payment: LabourPayment) => sum + payment.totalAmount, 0);

    // Calculate purchase expenses
    const purchasesTotal = purchases
      .filter((purchase: Purchase) => purchase.projectId === projectId)
      .reduce((sum: number, purchase: Purchase) => sum + getBaseAmount(purchase.totalPrice, purchase.includeVAT, purchase.vatAmount), 0);

    const purchaseOrdersTotal = purchaseOrders
      .filter((order) => order.projectId === projectId && String(order.status).toLowerCase() === 'delivered')
      .reduce((sum, order) => sum + getBaseAmount(order.netTotal || order.subtotal, (order.vatTotal || 0) > 0, order.vatTotal), 0);

    // Calculate subcontractor payments
    const subcontractorsTotal = subcontractors
      .filter((sub: Subcontractor) => sub.payments.some((payment: SubcontractorPayment) => payment.projectId === projectId))
      .flatMap((sub: Subcontractor) => sub.payments)
      .filter((payment: SubcontractorPayment) => payment.projectId === projectId)
      .reduce((sum: number, payment: SubcontractorPayment) => sum + getBaseAmount(payment.amount, payment.includeVAT, payment.vatAmount), 0);

    // Calculate company expenses
    const companyExpensesTotal = companyExpenses
      .filter((expense: CompanyExpense) => expense.projectId === projectId)
      .reduce((sum: number, expense: CompanyExpense) => sum + getBaseAmount(expense.amount, expense.includeVAT, expense.vatAmount), 0);

    // Calculate petty cash expenses
    const pettyCashTotal = pettyCashRecords
      .filter((record: PettyCashEntry) => record.projectId === projectId)
      .reduce((sum: number, record: PettyCashEntry) => sum + getBaseAmount(record.amount, record.includeVAT, record.vatAmount), 0);

    const total = labour + purchasesTotal + purchaseOrdersTotal + subcontractorsTotal + companyExpensesTotal + pettyCashTotal;

    return {
      total,
      labour,
      purchases: purchasesTotal,
      purchaseOrders: purchaseOrdersTotal,
      subcontractors: subcontractorsTotal,
      companyExpenses: companyExpensesTotal,
      pettyCash: pettyCashTotal
    };
  };

  const handleAddProject = async (newProject: TenantAwareProject) => {
    await saveProject(newProject);
    setIsFormOpen(false);
    setFormData({
      name: '',
      clientId: '',
      poNumber: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      budget: 0,
      status: 'planning',
      description: '',
      includeVAT: false
    });
  };

  const handleEditProject = async (updatedProject: TenantAwareProject) => {
    await saveProject(updatedProject);
    setIsFormOpen(false);
    setEditingProject(null);
    setFormData({
      name: '',
      clientId: '',
      poNumber: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      budget: 0,
      status: 'planning',
      description: '',
      includeVAT: false
    });
  };

  const handleDeleteProject = async (projectId: string) => {
    const confirmDelete = window.confirm('Are you sure you want to delete this project? This action cannot be undone.');
    if (confirmDelete) {
      await deleteProject(projectId);
      if (selectedProject?.id === projectId) setSelectedProject(null);
    }
  };

  const handleAddPayment = () => {
    if (selectedProject) {
      setShowPaymentForm(true);
      setPaymentDate(new Date().toISOString().split('T')[0]);
      setPaymentAmount(0);
      setPaymentDescription('');
      setPaymentIncludeVAT(selectedProject.includeVAT ?? false);
      setPaymentVATAmount(0);
      setPaymentIsVariation(false);
    }
  };

  const handleAddVariation = () => {
    if (selectedProject) {
      setShowVariationForm(true);
      setVariationForm({
        projectId: selectedProject.id,
        description: '',
        amount: 0,
        date: new Date().toISOString().split('T')[0],
        status: 'pending',
        type: 'additional',
        includeVAT: selectedProject.includeVAT,
        vatAmount: 0
      });
    }
  };

  const handleDeletePayment = async (projectId: string, receiptId: string) => {
    const target = projects.find(project => project.id === projectId);
    if (!target) return;
    const updatedReceipts = target.paymentReceipts.filter(receipt => receipt.id !== receiptId);
    const totalReceived = updatedReceipts.reduce((sum, payment) => sum + payment.amount, 0);
    const updatedProject = {
      ...target,
      paymentReceipts: updatedReceipts,
      totalReceived
    };
    await saveProject(updatedProject);
  };

  const handleDeleteVariation = async (projectId: string, variationId: string) => {
    const target = projects.find(project => project.id === projectId);
    if (!target) return;
    const updatedProject = {
      ...target,
      variations: target.variations.filter(variation => variation.id !== variationId)
    };
    await saveProject(updatedProject);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedProject) return;
    
    const variationPaymentId = `VARPAY-${Date.now()}`;
    const newPayment: PaymentReceipt = {
      id: paymentIsVariation ? variationPaymentId : `PAY-${Date.now()}`,
      amount: paymentAmount,
      date: paymentDate,
      description: paymentDescription,
      projectId: selectedProject.id,
      includeVAT: paymentIncludeVAT,
      vatAmount: paymentVATAmount
    };
    
    const updatedReceipts = [...selectedProject.paymentReceipts, newPayment];
    const totalReceived = updatedReceipts.reduce((sum, payment) => sum + payment.amount, 0);
    await saveProject({
      ...selectedProject,
      paymentReceipts: updatedReceipts,
      totalReceived
    });
    
    // Reset form
    setShowPaymentForm(false);
    setPaymentAmount(0);
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setPaymentDescription('');
    setPaymentIncludeVAT(false);
    setPaymentVATAmount(0);
    setPaymentIsVariation(false);
  };

  const handleVariationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedProject) return;
    
    const newVariation: Variation = {
      id: `VAR-${Date.now()}`,
      ...variationForm
    };
    
    await saveProject({
      ...selectedProject,
      variations: [...selectedProject.variations, newVariation]
    });
    
    // Reset form
    setShowVariationForm(false);
    setVariationForm({
      projectId: selectedProject.id,
      description: '',
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      status: 'pending',
      type: 'additional',
      includeVAT: selectedProject.includeVAT,
      vatAmount: 0
    });
  };

  const handleExport = (project: Project) => {
    // Export functionality would go here
    alert(`Export functionality for ${project.name} would be implemented here`);
  };

  const refreshLinkedInvoices = async () => {
    let loaded = false;
    for (const base of API_CANDIDATES) {
      try {
        const res = await fetch(`${base}/invoices.php`);
        const raw = await res.text().catch(() => '');
        const ct = String(res.headers.get('content-type') || '').toLowerCase();
        const looksHtml = ct.includes('text/html') || /^\s*<!doctype html/i.test(raw) || /^\s*<html/i.test(raw);
        if (!res.ok || looksHtml) continue;

        const rows: LinkedInvoice[] = raw ? JSON.parse(raw) : [];
        const map: Record<string, number> = {};
        (Array.isArray(rows) ? rows : []).forEach((inv) => {
          const status = String(inv.status || '').toLowerCase();
          if (status === 'paid' || status === 'cancelled') return;
          const pid = String(inv.projectId ?? inv.project_id ?? '').trim();
          if (!pid) return;
          const amt = Number(inv.netTotal ?? inv.net_total ?? 0);
          if (!Number.isFinite(amt) || amt <= 0) return;
          map[pid] = (map[pid] || 0) + amt;
        });
        setLinkedInvoices(Array.isArray(rows) ? rows : []);
        setPendingInvoiceByProject(map);
        loaded = true;
        break;
      } catch {
        // try next candidate
      }
    }
    if (!loaded) {
      setLinkedInvoices([]);
      setPendingInvoiceByProject({});
    }
  };

  const handleMarkInvoicePaid = async (invoice: LinkedInvoice) => {
    const invoiceId = String(invoice.id || '').trim();
    if (!invoiceId) return;

    let updated = false;
    let lastErr = '';
    for (const base of API_CANDIDATES) {
      try {
        const res = await fetch(`${base}/invoices.php`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: invoiceId,
            status: 'paid'
          })
        });
        const raw = await res.text().catch(() => '');
        if (!res.ok) {
          lastErr = raw || `HTTP ${res.status}`;
          continue;
        }
        updated = true;
        break;
      } catch (e: any) {
        lastErr = e?.message || String(e);
      }
    }

    if (!updated) {
      window.alert(lastErr || 'Failed to update invoice status');
      return;
    }

    if (selectedProject) {
      const invoiceAmount = Number(invoice.netTotal ?? invoice.net_total ?? 0);
      const marker = `[INVOICE:${invoiceId}]`;
      const alreadyRecorded = Array.isArray(selectedProject.paymentReceipts)
        ? selectedProject.paymentReceipts.some((receipt) => String(receipt.description || '').includes(marker))
        : false;

      if (invoiceAmount > 0 && !alreadyRecorded) {
        const newPayment: PaymentReceipt = {
          id: `INVPAY-${Date.now()}`,
          amount: invoiceAmount,
          date: new Date().toISOString().split('T')[0],
          description: `Invoice ${invoice.invoiceNo || invoiceId} payment received ${marker}`,
          projectId: selectedProject.id,
          includeVAT: selectedProject.includeVAT ?? false,
          vatAmount: 0
        };
        const updatedReceipts = [...(selectedProject.paymentReceipts || []), newPayment];
        const totalReceived = updatedReceipts.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
        await saveProject({
          ...selectedProject,
          paymentReceipts: updatedReceipts,
          totalReceived
        });
      }
    }

    await refreshLinkedInvoices();
  };

  // Update VAT amount when payment amount or VAT inclusion changes
  useEffect(() => {
    if (paymentIncludeVAT) {
      setPaymentVATAmount(paymentAmount * 0.15);
    } else {
      setPaymentVATAmount(0);
    }
  }, [paymentAmount, paymentIncludeVAT]);

  // Update VAT amount when variation amount or VAT inclusion changes
  useEffect(() => {
    if (variationForm.includeVAT) {
      setVariationForm(prev => ({
        ...prev,
        vatAmount: prev.amount * 0.15
      }));
    } else {
      setVariationForm(prev => ({
        ...prev,
        vatAmount: 0
      }));
    }
  }, [variationForm.amount, variationForm.includeVAT]);

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = type === 'checkbox' ? (e.target as HTMLInputElement).checked : undefined;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value
    }));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    if (!formData.name || !formData.clientId || !formData.startDate || !formData.endDate) {
      alert('Please fill in all required fields');
      return;
    }
    
    if (formData.startDate > formData.endDate) {
      alert('End date must be after start date');
      return;
    }
    
    // Create or update project
    try {
      if (editingProject) {
        const updatedProject: TenantAwareProject = {
          ...editingProject,
          name: formData.name,
          clientId: formData.clientId,
          poNumber: formData.poNumber,
          startDate: formData.startDate,
          endDate: formData.endDate,
          budget: formData.budget,
          status: formData.status,
          description: formData.description,
          includeVAT: formData.includeVAT,
          updatedAt: new Date().toISOString(),
          tenantId: editingProject.tenantId,
          createdAt: editingProject.createdAt,
          createdBy: editingProject.createdBy
        };
        await handleEditProject(updatedProject);
      } else {
        const nextId = generateNextProjectId(projects, formData.startDate);
        const newProject: TenantAwareProject = {
          id: nextId,
          name: formData.name,
          clientId: formData.clientId,
          poNumber: formData.poNumber,
          startDate: formData.startDate,
          endDate: formData.endDate,
          budget: formData.budget,
          totalReceived: 0,
          status: formData.status,
          description: formData.description,
          variations: [],
          paymentReceipts: [],
          includeVAT: formData.includeVAT,
          tenantId: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: ''
        };
        await handleAddProject(newProject);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save project';
      alert(message);
    }
  };

  // Populate form when editing
  useEffect(() => {
    if (editingProject) {
      setFormData({
        name: editingProject.name,
        clientId: editingProject.clientId,
        poNumber: editingProject.poNumber || '',
        startDate: editingProject.startDate,
        endDate: editingProject.endDate,
        budget: editingProject.budget,
        status: editingProject.status,
        description: editingProject.description,
        includeVAT: editingProject.includeVAT ?? false
      });
    } else if (!isFormOpen) {
      // Reset form when closing
      setFormData({
        name: '',
        clientId: '',
        poNumber: '',
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        budget: 0,
        status: 'planning',
        description: '',
        includeVAT: false
      });
    }
  }, [editingProject, isFormOpen]);

  const selectedProjectInvoices = selectedProject
    ? linkedInvoices.filter((inv) => String(inv.projectId ?? inv.project_id ?? '') === selectedProject.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
        <h1 className="text-2xl sm:text-3xl font-bold">Projects</h1>
        <button
          onClick={() => setIsFormOpen(true)}
          className="flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors w-full sm:w-auto"
        >
          <Plus size={16} className="mr-2" />
          Add Project
        </button>
      </div>

      <div className="flex items-center">
        <input
          type="text"
          placeholder="Search projects..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {selectedProject ? (
        <ProjectDetail
          key={selectedProject.id}
          project={selectedProject}
          linkedInvoices={selectedProjectInvoices}
          vendors={vendors}
          labourPayments={labourPayments}
          purchases={purchases}
          purchaseOrders={purchaseOrders}
          subcontractors={subcontractors}
          companyExpenses={companyExpenses}
          pettyCashRecords={pettyCashRecords}
          isDarkMode={false}
          onClose={() => setSelectedProject(null)}
          onEdit={(project) => {
            // Convert Project to TenantAwareProject if needed
            const tenantProject: TenantAwareProject = {
              ...project,
              tenantId: (project as unknown as TenantAwareProject).tenantId || '',
              createdAt: (project as unknown as TenantAwareProject).createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              createdBy: (project as unknown as TenantAwareProject).createdBy || ''
            };
            setEditingProject(tenantProject);
            setIsFormOpen(true);
          }}
          onExport={handleExport}
          onDelete={handleDeleteProject}
          onAddPayment={handleAddPayment}
          onAddVariation={handleAddVariation}
          onDeletePayment={handleDeletePayment}
          onDeleteVariation={handleDeleteVariation}
          calculateTotalBudgetWithVariations={calculateTotalBudgetWithVariations}
          calculateTotalApprovedVariations={calculateTotalApprovedVariations}
          calculateTotalExpenses={calculateTotalExpenses}
          calculateRemainingDays={calculateRemainingDays}
          calculateProjectDuration={calculateProjectDuration}
          getStatusBadgeClass={getStatusBadgeClass}
          getStatusText={getStatusText}
          formatDate={formatDate}
          isAuthorized={isAuthorized}
          setShowAuthModal={setShowAuthModal}
          showPaymentForm={showPaymentForm}
          setShowPaymentForm={setShowPaymentForm}
          showVariationForm={showVariationForm}
          setShowVariationForm={setShowVariationForm}
          paymentAmount={paymentAmount}
          setPaymentAmount={setPaymentAmount}
          paymentDate={paymentDate}
          setPaymentDate={setPaymentDate}
          paymentDescription={paymentDescription}
          setPaymentDescription={setPaymentDescription}
          paymentIncludeVAT={paymentIncludeVAT}
          setPaymentIncludeVAT={setPaymentIncludeVAT}
          paymentVATAmount={paymentVATAmount}
          setPaymentVATAmount={setPaymentVATAmount}
          paymentIsVariation={paymentIsVariation}
          setPaymentIsVariation={setPaymentIsVariation}
          variationForm={variationForm}
          setVariationForm={setVariationForm}
          handlePaymentSubmit={handlePaymentSubmit}
          handleVariationSubmit={handleVariationSubmit}
          onMarkInvoicePaid={handleMarkInvoicePaid}
        />
      ) : (
        <div className="rounded-xl shadow-md border overflow-hidden">
          <div className="md:hidden p-3 space-y-3">
            {filteredProjects.map((project) => {
              const client = vendors.find(v => v.id === project.clientId);
              const { totalBudget, totalReceived, approvedVariations } = calculateProjectTotals(project);
              const progress = totalBudget > 0 ? (totalReceived / totalBudget) * 100 : 0;
              return (
                <div
                  key={project.id}
                  className="rounded-lg border p-3 space-y-2"
                  onClick={() => setSelectedProject(project)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-gray-900">{project.name}</div>
                      <div className="text-xs text-gray-500">{project.id}</div>
                    </div>
                    <span className={`px-2 py-0.5 inline-flex text-xs font-semibold rounded-full ${getStatusBadgeClass(project.status)}`}>
                      {getStatusText(project.status)}
                    </span>
                  </div>

                  <div className="text-xs text-gray-600">
                    {client ? client.company : 'Unknown Client'}
                  </div>
                  <div className="text-xs text-gray-500">
                    {project.startDate} - {project.endDate}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <div className="text-gray-500">Budget</div>
                      <div className="font-medium">{formatCurrency(project.budget)}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Variations</div>
                      <div className="font-medium">{formatCurrency(approvedVariations)}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Total</div>
                      <div className="font-medium">{formatCurrency(totalBudget)}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Received</div>
                      <div className="font-medium">{formatCurrency(totalReceived)}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Pending Payment</div>
                      <div className="font-medium">{formatCurrency(pendingInvoiceByProject[project.id] || 0)}</div>
                    </div>
                  </div>

                  <div>
                    <div className="w-full rounded-full h-2 bg-gray-200">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                    </div>
                    <div className="text-xs text-gray-500 mt-1">{progress.toFixed(0)}% progress</div>
                  </div>

                  <div className="flex justify-end gap-3 pt-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingProject(project);
                        setIsFormOpen(true);
                      }}
                      className="text-indigo-600 hover:text-indigo-900"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteProject(project.id);
                      }}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Project ID
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Project
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Client
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Budget
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Variations
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Total Budget
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Received
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Pending Payment
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Progress
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredProjects.map((project) => {
                  const client = vendors.find(v => v.id === project.clientId);
                  const { totalBudget, totalReceived, approvedVariations } = calculateProjectTotals(project);
                  const progress = totalBudget > 0 ? (totalReceived / totalBudget) * 100 : 0;
                  return (
                    <tr 
                      key={project.id} 
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => setSelectedProject(project)}
                    >
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {project.id}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="text-sm font-medium">{project.name}</div>
                        <div className="text-sm text-gray-500">
                          {project.startDate} - {project.endDate}
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                        {client ? client.company : 'Unknown Client'}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(project.budget)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(approvedVariations)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(totalBudget)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(totalReceived)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-amber-700">
                        {formatCurrency(pendingInvoiceByProject[project.id] || 0)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(project.status)}`}>
                          {getStatusText(project.status)}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-full rounded-full h-2 bg-gray-200">
                            <div 
                              className="bg-blue-600 h-2 rounded-full" 
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            ></div>
                          </div>
                          <div className="ml-2 text-sm text-gray-500">
                            {progress.toFixed(0)}%
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingProject(project);
                            setIsFormOpen(true);
                          }}
                          className="text-indigo-600 hover:text-indigo-900 mr-3"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteProject(project.id);
                          }}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}

              </tbody>
            </table>
          </div>
          {filteredProjects.length === 0 && (
            <div className="text-center py-12">
              <Building className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No projects</h3>
              <p className="mt-1 text-sm text-gray-500">
                Get started by creating a new project.
              </p>
              <div className="mt-6">
                <button
                  onClick={() => setIsFormOpen(true)}
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Plus className="-ml-1 mr-2 h-5 w-5" />
                  New Project
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Project form */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingProject ? 'Edit Project' : 'Add Project'}
                </h2>
                <button
                  onClick={() => {
                    setIsFormOpen(false);
                    setEditingProject(null);
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                      Project Name *
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="clientId" className="block text-sm font-medium text-gray-700 mb-1">
                      Client *
                    </label>
                    <select
                      id="clientId"
                      name="clientId"
                      value={formData.clientId}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="">Select a client</option>
                      {vendors
                        .filter(vendor => vendor.type === 'client')
                        .map(client => (
                          <option key={client.id} value={client.id}>
                            {client.company}
                          </option>
                        ))}
                    </select>
                  </div>
                  
                  <div>
                    <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-1">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      id="startDate"
                      name="startDate"
                      value={formData.startDate}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="poNumber" className="block text-sm font-medium text-gray-700 mb-1">
                      P.O Number
                    </label>
                    <input
                      type="text"
                      id="poNumber"
                      name="poNumber"
                      value={formData.poNumber}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter P.O number"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-1">
                      End Date *
                    </label>
                    <input
                      type="date"
                      id="endDate"
                      name="endDate"
                      value={formData.endDate}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="budget" className="block text-sm font-medium text-gray-700 mb-1">
                      Budget (<RiyalSymbol />)
                    </label>
                    <input
                      type="number"
                      id="budget"
                      name="budget"
                      value={formData.budget || ''}
                      onChange={handleInputChange}
                      min="0"
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <select
                      id="status"
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="planning">Planning</option>
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="on-hold">On Hold</option>
                    </select>
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="flex items-center text-sm font-medium text-gray-700">
                      <input
                        type="checkbox"
                        name="includeVAT"
                        checked={formData.includeVAT}
                        onChange={handleInputChange}
                        className="mr-2 rounded text-blue-600 focus:ring-blue-500"
                      />
                      Include VAT (15%)
                    </label>
                  </div>
                </div>
                
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFormOpen(false);
                      setEditingProject(null);
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    {editingProject ? 'Update Project' : 'Create Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;

