import React, { useState, useEffect } from 'react';
import { Building, User, Truck, Plus, Edit3, Trash2, FileText } from 'lucide-react';
import { TenantAwareVendor } from '../types/MasterFiles';
import { RiyalSymbol } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';

declare const process: any;

interface VendorsProps {
    isDarkMode?: boolean;
}

interface VendorStatementEntry {
    id: string;
    source: string;
    date: string;
    description: string;
    status: string;
    debit: number;
    credit: number;
    runningBalance: number;
}

interface VendorStatementTotals {
    debit: number;
    credit: number;
    balance: number;
}

interface VendorInvoiceSummary {
    invoiced: number;
    cashReceived: number;
    pending: number;
    balance: number;
}

interface StatementInvoiceRow {
    id: string;
    projectId?: string;
    project_id?: string;
    invoiceNo?: string;
    invoiceDate?: string;
    netTotal?: number;
    net_total?: number;
    status?: string;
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

const Vendors: React.FC<VendorsProps> = ({ isDarkMode = false }) => {
    const { vendors, projects, amcContracts, saveVendor, deleteVendor, tenantId } = useAppContext();
    const [viewMode, setViewMode] = useState<'client' | 'subcontractor' | 'supplier'>('client');
    const [showVendorForm, setShowVendorForm] = useState(false);
    const [editingVendor, setEditingVendor] = useState<TenantAwareVendor | null>(null);
    const [statementVendor, setStatementVendor] = useState<TenantAwareVendor | null>(null);
    const [statementFrom, setStatementFrom] = useState<string>(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
    });
    const [statementTo, setStatementTo] = useState<string>(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    });
    const [statementLoading, setStatementLoading] = useState(false);
    const [statementError, setStatementError] = useState<string>("");
    const [statementEntries, setStatementEntries] = useState<VendorStatementEntry[]>([]);
    const [statementTotals, setStatementTotals] = useState<VendorStatementTotals>({ debit: 0, credit: 0, balance: 0 });
    const [invoiceSummary, setInvoiceSummary] = useState<VendorInvoiceSummary>({ invoiced: 0, cashReceived: 0, pending: 0, balance: 0 });
    const [sourceFilter, setSourceFilter] = useState<string>("all");
    const [statementView, setStatementView] = useState<'ledger' | 'payments'>('ledger');
    const [paymentEntityType, setPaymentEntityType] = useState<'project' | 'amc'>('project');
    const [selectedPaymentEntityId, setSelectedPaymentEntityId] = useState<string>('all');
    const [statementInvoices, setStatementInvoices] = useState<StatementInvoiceRow[]>([]);
    const [vendorForm, setVendorForm] = useState<Omit<TenantAwareVendor, 'id' | 'payments' | 'projects' | 'tenantId' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy' | 'branchId'>>({
        company: '',
        email: '',
        phone: '',
        type: 'client',
        specialty: '',
        rate: 0,
        status: 'active',
        vatNumber: '',
        address: '',
        requiresInvoice: false,
        invoiceAttachment: '',
        contactPerson: '',
        commercialRegistration: '',
        name: ''
    });

    // Add ESC key listener to close form
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowVendorForm(false);
                setEditingVendor(null);
            }
        };

        if (showVendorForm) {
            window.addEventListener('keydown', handleEsc);
        }

        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [showVendorForm]);

    // If selected tab has no data, switch to the first available vendor type.
    useEffect(() => {
        const hasCurrent = vendors.some(v => v.type === viewMode);
        if (hasCurrent) return;

        if (vendors.some(v => v.type === 'client')) {
            setViewMode('client');
            return;
        }
        if (vendors.some(v => v.type === 'supplier')) {
            setViewMode('supplier');
            return;
        }
        if (vendors.some(v => v.type === 'subcontractor')) {
            setViewMode('subcontractor');
        }
    }, [vendors, viewMode]);

    const handleVendorSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Compute next ID (start at 01051). Be robust against non-numeric ids.
        const nextId = (() => {
            if (editingVendor) {
                const idNum = Number(editingVendor.id);
                return Number.isFinite(idNum) ? idNum : 1051;
            }

            const numericIds = (vendors || [])
                .map(v => Number(v.id))
                .filter(n => Number.isFinite(n));

            const maxId = numericIds.length ? Math.max(...numericIds) : 0;
            return Math.max(1051, maxId + 1);
        })();

        const newVendor: Partial<TenantAwareVendor> = {
            id: String(nextId).padStart(5, '0'),
            ...vendorForm,
            payments: editingVendor ? editingVendor.payments : [],
            projects: editingVendor ? editingVendor.projects : [],
            tenantId: tenantId || 'default', // use tenantId from context
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            createdBy: 'user', // This should come from auth context
            updatedBy: 'user'
        };

        saveVendor(newVendor);

        resetVendorForm();
    };

    const resetVendorForm = () => {
        setVendorForm({
            company: '',
            email: '',
            phone: '',
            type: 'client',
            specialty: '',
            rate: 0,
            status: 'active',
            vatNumber: '',
            address: '',
            requiresInvoice: false,
            invoiceAttachment: '',
            contactPerson: '',
            commercialRegistration: '',
            name: ''
        });
        setEditingVendor(null);
        setShowVendorForm(false);
    };

    const handleEditVendor = (vendor: TenantAwareVendor) => {
        setEditingVendor(vendor);
        setVendorForm({
            name: vendor.name,
            company: vendor.company,
            email: vendor.email,
            phone: vendor.phone,
            type: vendor.type,
            specialty: vendor.specialty || '',
            rate: vendor.rate || 0,
            status: vendor.status,
            vatNumber: vendor.vatNumber || '',
            address: vendor.address || '',
            requiresInvoice: vendor.requiresInvoice || false,
            invoiceAttachment: vendor.invoiceAttachment || '',
            contactPerson: vendor.contactPerson || '',
            commercialRegistration: vendor.commercialRegistration || ''
        });
        setShowVendorForm(true);
    };

    const handleDeleteVendor = (vendorId: number | string) => {
        if (window.confirm('Are you sure you want to delete this vendor? This action cannot be undone.')) {
            const id = String(vendorId ?? '').trim();
            if (!id) {
                alert('Invalid vendor id');
                return;
            }
            deleteVendor(id);
        }
    };

    const fetchVendorStatement = async (vendorId: string, from: string, to: string) => {
        let lastErr = "";
        for (const base of API_CANDIDATES) {
            const url = `${base}/vendors.php?id=${encodeURIComponent(vendorId)}&statement=1&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
            try {
                const res = await fetch(url);
                const raw = await res.text().catch(() => "");
                const ct = String(res.headers.get("content-type") || "").toLowerCase();
                const looksHtml = ct.includes("text/html") || /^\s*<!doctype html/i.test(raw) || /^\s*<html/i.test(raw);
                if (!res.ok || looksHtml) {
                    lastErr = raw || `HTTP ${res.status}`;
                    continue;
                }
                const json = raw ? JSON.parse(raw) : {};
                return json;
            } catch (e: any) {
                lastErr = e?.message || String(e);
            }
        }
        throw new Error(lastErr || "Failed to load vendor statement");
    };

    const fetchInvoices = async () => {
        let lastErr = "";
        for (const base of API_CANDIDATES) {
            const url = `${base}/invoices.php`;
            try {
                const res = await fetch(url);
                const raw = await res.text().catch(() => "");
                const ct = String(res.headers.get("content-type") || "").toLowerCase();
                const looksHtml = ct.includes("text/html") || /^\s*<!doctype html/i.test(raw) || /^\s*<html/i.test(raw);
                if (!res.ok || looksHtml) {
                    lastErr = raw || `HTTP ${res.status}`;
                    continue;
                }
                const json = raw ? JSON.parse(raw) : [];
                return Array.isArray(json) ? json : [];
            } catch (e: any) {
                lastErr = e?.message || String(e);
            }
        }
        throw new Error(lastErr || "Failed to load invoices");
    };

    const openStatement = async (vendor: TenantAwareVendor) => {
        setStatementVendor(vendor);
        setStatementError("");
        setStatementEntries([]);
        setStatementTotals({ debit: 0, credit: 0, balance: 0 });
        setInvoiceSummary({ invoiced: 0, cashReceived: 0, pending: 0, balance: 0 });
        setSourceFilter("all");
        setStatementView("ledger");
        setPaymentEntityType("project");
        setSelectedPaymentEntityId("all");
        setStatementInvoices([]);
        await loadStatement(vendor, statementFrom, statementTo);
        try {
            const inv = await fetchInvoices();
            setStatementInvoices(inv.map((r: any) => ({
                id: String(r.id ?? ""),
                projectId: String(r.projectId ?? ""),
                project_id: String(r.project_id ?? ""),
                invoiceNo: String(r.invoiceNo ?? ""),
                invoiceDate: String(r.invoiceDate ?? ""),
                netTotal: Number(r.netTotal ?? 0),
                net_total: Number(r.net_total ?? 0),
                status: String(r.status ?? "")
            })));
        } catch {
            setStatementInvoices([]);
        }
    };

    const loadStatement = async (vendor: TenantAwareVendor, from: string, to: string) => {
        setStatementLoading(true);
        setStatementError("");
        try {
            const data = await fetchVendorStatement(String(vendor.id), from, to);
            const entries = Array.isArray(data?.statement?.entries) ? data.statement.entries : [];
            const totals = data?.statement?.totals || {};
            const invoices = data?.statement?.summary?.invoices || {};
            setStatementEntries(entries.map((e: any) => ({
                id: String(e.id ?? ""),
                source: String(e.source ?? ""),
                date: String(e.date ?? ""),
                description: String(e.description ?? ""),
                status: String(e.status ?? ""),
                debit: Number(e.debit ?? 0),
                credit: Number(e.credit ?? 0),
                runningBalance: Number(e.runningBalance ?? 0)
            })));
            setStatementTotals({
                debit: Number(totals.debit ?? 0),
                credit: Number(totals.credit ?? 0),
                balance: Number(totals.balance ?? 0)
            });
            setInvoiceSummary({
                invoiced: Number(invoices.invoiced ?? 0),
                cashReceived: Number(invoices.cashReceived ?? 0),
                pending: Number(invoices.pending ?? 0),
                balance: Number(invoices.balance ?? 0)
            });
        } catch (e: any) {
            setStatementError(e?.message || String(e));
        } finally {
            setStatementLoading(false);
        }
    };

    const refreshStatementData = async (vendor: TenantAwareVendor, from: string, to: string) => {
        await loadStatement(vendor, from, to);
        try {
            const rows = await fetchInvoices();
            setStatementInvoices((rows || []).map((r: any) => ({
                id: String(r.id ?? ""),
                projectId: String(r.projectId ?? ""),
                project_id: String(r.project_id ?? ""),
                invoiceNo: String(r.invoiceNo ?? ""),
                invoiceDate: String(r.invoiceDate ?? ""),
                netTotal: Number(r.netTotal ?? 0),
                net_total: Number(r.net_total ?? 0),
                status: String(r.status ?? "")
            })));
        } catch {
            setStatementInvoices([]);
        }
    };

    const filteredStatementEntries = sourceFilter === "all"
        ? statementEntries
        : statementEntries.filter(e => e.source === sourceFilter);

    const availableSources = Array.from(new Set(statementEntries.map(e => e.source).filter(Boolean)));

    const parseDay = (value: string) => {
        const d = new Date(String(value || ""));
        return Number.isNaN(d.getTime()) ? null : d;
    };

    const inDateRange = (value: string) => {
        const date = parseDay(value);
        const from = parseDay(statementFrom);
        const to = parseDay(statementTo);
        if (!date || !from || !to) return true;
        return date >= from && date <= to;
    };

    const isVariationReceipt = (receipt: any) => {
        const id = String(receipt?.id || "");
        const desc = String(receipt?.description || "");
        return id.startsWith("VARPAY-") || desc.includes("[VARIATION]");
    };

    const handlePrintStatement = async () => {
        if (window.electronAPI?.printPage) {
            const result = await window.electronAPI.printPage();
            if (!result?.success && result?.error) {
                setStatementError(result.error);
            }
            return;
        }
        window.print();
    };

    const vendorProjects = (statementVendor
        ? projects.filter((p: any) => String(p.clientId || "") === String(statementVendor.id || ""))
        : []);
    const vendorProjectIds = new Set(vendorProjects.map((p: any) => String(p.id)));

    const vendorAmcContracts = (statementVendor
        ? amcContracts.filter((a: any) => String(a.vendorId || "") === String(statementVendor.id || ""))
        : []);
    const vendorAmcIds = new Set(vendorAmcContracts.map((a: any) => String(a.id)));

    const relevantProjectInvoices = statementInvoices.filter((inv) => vendorProjectIds.has(String(inv.projectId || inv.project_id || "")));
    const relevantAmcInvoices = statementInvoices.filter((inv) => vendorAmcIds.has(String(inv.projectId || inv.project_id || "")));

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return 'bg-green-100 text-green-800';
            case 'inactive': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getTypeIcon = (type: 'client' | 'subcontractor' | 'supplier') => {
        return type === 'client' ? <Building size={20} /> : type === 'subcontractor' ? <User size={20} /> : <Truck size={20} />;
    };

    const getTypeColor = (type: 'client' | 'subcontractor' | 'supplier') => {
        return type === 'client' ? 'bg-blue-100 text-blue-800' : type === 'subcontractor' ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800';
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Vendors & Clients</h1>
                <button
                    onClick={() => setShowVendorForm(true)}
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors flex items-center"
                >
                    <Plus size={18} className="mr-2" />
                    Add Vendor
                </button>
            </div>

            {/* View Toggle */}
            <div className="flex mb-6">
                <button
                    onClick={() => setViewMode('client')}
                    className={`px-4 py-2 rounded-l-lg transition-colors ${
                        viewMode === 'client'
                            ? 'bg-blue-500 text-white'
                            : isDarkMode
                                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                >
                    Clients
                </button>
                <button
                    onClick={() => setViewMode('subcontractor')}
                    className={`px-4 py-2 transition-colors ${
                        viewMode === 'subcontractor'
                            ? 'bg-blue-500 text-white'
                            : isDarkMode
                                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                >
                    Subcontractors
                </button>
                <button
                    onClick={() => setViewMode('supplier')}
                    className={`px-4 py-2 rounded-r-lg transition-colors ${
                        viewMode === 'supplier'
                            ? 'bg-blue-500 text-white'
                            : isDarkMode
                                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                >
                    Suppliers
                </button>
            </div>

            {/* Vendor Form Modal */}
            {showVendorForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingVendor ? 'Edit Vendor' : 'Add Vendor'}
                            </h2>
                            <form onSubmit={handleVendorSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Type</label>
                                    <div className="flex space-x-4">
                                        <label className={`flex items-center ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            <input
                                                type="radio"
                                                name="type"
                                                value="client"
                                                checked={vendorForm.type === 'client'}
                                                onChange={() => setVendorForm({ ...vendorForm, type: 'client' })}
                                                className="mr-2"
                                            />
                                            <span>Client</span>
                                        </label>
                                        <label className={`flex items-center ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            <input
                                                type="radio"
                                                name="type"
                                                value="subcontractor"
                                                checked={vendorForm.type === 'subcontractor'}
                                                onChange={() => setVendorForm({ ...vendorForm, type: 'subcontractor' })}
                                                className="mr-2"
                                            />
                                            <span>Subcontractor</span>
                                        </label>
                                        <label className={`flex items-center ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            <input
                                                type="radio"
                                                name="type"
                                                value="supplier"
                                                checked={vendorForm.type === 'supplier'}
                                                onChange={() => setVendorForm({ ...vendorForm, type: 'supplier' })}
                                                className="mr-2"
                                            />
                                            <span>Supplier</span>
                                        </label>
                                    </div>
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Company Name</label>
                                    <input
                                        type="text"
                                        value={vendorForm.company}
                                        onChange={(e) => setVendorForm({ ...vendorForm, company: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Contact Person</label>
                                    <input
                                        type="text"
                                        value={vendorForm.contactPerson || ''}
                                        onChange={(e) => setVendorForm({ ...vendorForm, contactPerson: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Email</label>
                                        <input
                                            type="email"
                                            value={vendorForm.email}
                                            onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Phone</label>
                                        <input
                                            type="tel"
                                            value={vendorForm.phone}
                                            onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>VAT Number</label>
                                    <input
                                        type="text"
                                        value={vendorForm.vatNumber}
                                        onChange={(e) => setVendorForm({ ...vendorForm, vatNumber: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Commercial Registration (CR)</label>
                                    <input
                                        type="text"
                                        value={vendorForm.commercialRegistration || ''}
                                        onChange={(e) => setVendorForm({ ...vendorForm, commercialRegistration: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Address</label>
                                    <textarea
                                        value={vendorForm.address}
                                        onChange={(e) => setVendorForm({ ...vendorForm, address: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        rows={3}
                                    />
                                </div>

                                {vendorForm.type === 'subcontractor' && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Specialty</label>
                                            <input
                                                type="text"
                                                value={vendorForm.specialty}
                                                onChange={(e) => setVendorForm({ ...vendorForm, specialty: e.target.value })}
                                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Hourly Rate (<RiyalSymbol />)</label>
                                            <input
                                                type="number"
                                                value={vendorForm.rate}
                                                onChange={(e) => setVendorForm({ ...vendorForm, rate: Number(e.target.value) })}
                                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                                required
                                            />
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                    <select
                                        value={vendorForm.status}
                                        onChange={(e) => setVendorForm({ ...vendorForm, status: e.target.value as 'active' | 'inactive' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </div>

                                {/* Documents Option */}
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Documents</label>
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={vendorForm.requiresInvoice}
                                            onChange={(e) => setVendorForm({ ...vendorForm, requiresInvoice: e.target.checked })}
                                            className="mr-2"
                                        />
                                        <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>This vendor requires documents</span>
                                    </div>
                                </div>

                                {/* Document Attachment */}
                                {vendorForm.requiresInvoice && (
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Document Attachment</label>
                                        <div className="flex space-x-2">
                                            <input
                                                type="text"
                                                value={vendorForm.invoiceAttachment}
                                                onChange={(e) => setVendorForm(prev => ({ ...prev, invoiceAttachment: e.target.value }))}
                                                placeholder="Enter file path or URL"
                                                className={`flex-1 border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            />
                                            {window.electronAPI && (
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        if (window.electronAPI) {
                                                            try {
                                                                const result = await window.electronAPI.showOpenDialog({
                                                                    title: 'Select Document File',
                                                                    filters: [
                                                                        { name: 'All Files', extensions: ['*'] },
                                                                        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp'] },
                                                                        { name: 'Documents', extensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx'] }
                                                                    ],
                                                                    properties: ['openFile']
                                                                });
                                                                
                                                                if (!result.canceled && result.filePaths?.length && result.filePaths![0]) {
                                                                    setVendorForm(prev => ({ ...prev, invoiceAttachment: result.filePaths![0] }));
                                                                }
                                                            } catch (error) {
                                                                if (process.env.NODE_ENV === 'development') {
                                                                    console.error('File selection failed:', error);
                                                                }
                                                            }
                                                        }
                                                    }}
                                                    className={`px-3 py-2 rounded-lg transition-colors ${isDarkMode ? 'bg-gray-600 text-white hover:bg-gray-500' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                                                >
                                                    Browse
                                                </button>
                                            )}
                                        </div>
                                        <p className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Enter the file path or URL to the document attachment</p>
                                    </div>
                                )}

                                <div className="flex justify-end space-x-3">
                                    <button
                                        type="button"
                                        onClick={resetVendorForm}
                                        className={`px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingVendor ? 'Update Vendor' : 'Add Vendor'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Vendors Grid View */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {vendors
                    .filter(vendor => vendor.type === viewMode)
                    .map((vendor) => (
                        <div
                            key={vendor.id}
                            className={`rounded-lg shadow-lg p-6 hover:shadow-xl transition-all duration-300 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border border-gray-200'}`}
                        >
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center">
                                    <div className={`p-2 rounded-full mr-3 ${getTypeColor(vendor.type)}`}>
                                        {getTypeIcon(vendor.type)}
                                    </div>
                                    <div>
                                        <h3 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{vendor.company}</h3>
                                        {vendor.name && vendor.name !== vendor.company && (
                                            <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{vendor.name}</p>
                                        )}
                                    </div>
                                </div>
                                <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(vendor.status)}`}>
                                    {vendor.status}
                                </span>
                            </div>

                            <div className="space-y-2 mb-4">
                                {vendor.contactPerson && (
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Contact: {vendor.contactPerson}</p>
                                )}
                                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{vendor.email}</p>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{vendor.phone}</p>
                                {vendor.vatNumber && (
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>VAT: {vendor.vatNumber}</p>
                                )}
                                {vendor.commercialRegistration && (
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>CR: {vendor.commercialRegistration}</p>
                                )}
                                {vendor.address && (
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Address: {vendor.address}</p>
                                )}
                                {vendor.requiresInvoice && (
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                        Documents Required: Yes
                                        {vendor.invoiceAttachment && (
                                            <span> - <a href={vendor.invoiceAttachment} target="_blank" rel="noopener noreferrer" className={`hover:underline ${isDarkMode ? 'text-blue-400' : 'text-blue-500'}`}>View Document</a></span>
                                        )}
                                    </p>
                                )}
                                {vendor.type === 'subcontractor' && (
                                    <>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{vendor.specialty}</p>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Rate: {vendor.rate} <RiyalSymbol />/hour</p>
                                    </>
                                )}
                            </div>

                            <div className={`flex justify-between text-sm mb-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                <span>Projects: {vendor.projects.length}</span>
                                <span>Payments: {vendor.payments.length}</span>
                            </div>

                            <div className="flex space-x-2">
                                <button
                                    onClick={() => { void openStatement(vendor); }}
                                    className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition-colors text-sm flex items-center justify-center"
                                >
                                    <FileText size={14} className="mr-1" />
                                    Statement
                                </button>
                                <button
                                    onClick={() => handleEditVendor(vendor)}
                                    className="flex-1 bg-gray-500 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors text-sm flex items-center justify-center"
                                >
                                    <Edit3 size={14} className="mr-1" />
                                    Edit
                                </button>
                                <button
                                    onClick={() => handleDeleteVendor(vendor.id)}
                                    className="flex-1 bg-red-500 text-white py-2 rounded-lg hover:bg-red-600 transition-colors text-sm flex items-center justify-center"
                                >
                                    <Trash2 size={14} className="mr-1" />
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
            </div>

            {statementVendor && (
                <div className="statement-modal-overlay fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`statement-modal-card rounded-lg w-full max-w-5xl max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="statement-modal-content p-6">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <h2 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                        Vendor Statement
                                    </h2>
                                    <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                        {statementVendor.company}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 print:hidden">
                                    <button
                                        onClick={() => { void handlePrintStatement(); }}
                                        className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                                    >
                                        Print Statement
                                    </button>
                                    <button
                                        onClick={() => setStatementVendor(null)}
                                        className={`px-3 py-1 rounded ${isDarkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-100 text-gray-700'}`}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-6 gap-3 mb-4 print:hidden">
                                <div>
                                    <label className={`block text-sm mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>From</label>
                                    <input
                                        type="date"
                                        value={statementFrom}
                                        onChange={(e) => setStatementFrom(e.target.value)}
                                        className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>To</label>
                                    <input
                                        type="date"
                                        value={statementTo}
                                        onChange={(e) => setStatementTo(e.target.value)}
                                        className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>View</label>
                                    <select
                                        value={statementView}
                                        onChange={(e) => setStatementView(e.target.value as 'ledger' | 'payments')}
                                        className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="ledger">Ledger</option>
                                        <option value="payments">Payments</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{statementView === 'payments' ? 'Type' : 'Source'}</label>
                                    {statementView === 'payments' ? (
                                        <select
                                            value={paymentEntityType}
                                            onChange={(e) => {
                                                setPaymentEntityType(e.target.value as 'project' | 'amc');
                                                setSelectedPaymentEntityId('all');
                                            }}
                                            className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        >
                                            <option value="project">Project</option>
                                            <option value="amc">AMC</option>
                                        </select>
                                    ) : (
                                        <select
                                            value={sourceFilter}
                                            onChange={(e) => setSourceFilter(e.target.value)}
                                            className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        >
                                            <option value="all">All Sources</option>
                                            {availableSources.map((src) => (
                                                <option key={src} value={src}>{src}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                                <div>
                                    <label className={`block text-sm mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{paymentEntityType === 'project' ? 'Project' : 'AMC'}</label>
                                    <select
                                        value={selectedPaymentEntityId}
                                        onChange={(e) => setSelectedPaymentEntityId(e.target.value)}
                                        className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        disabled={statementView !== 'payments'}
                                    >
                                        <option value="all">All</option>
                                        {(paymentEntityType === 'project' ? vendorProjects : vendorAmcContracts).map((entity: any) => (
                                            <option key={entity.id} value={entity.id}>
                                                {paymentEntityType === 'project' ? `${entity.id} - ${entity.name}` : `${entity.contractNumber || entity.id}`}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="md:col-span-2 flex items-end">
                                    <button
                                        onClick={() => { void refreshStatementData(statementVendor, statementFrom, statementTo); }}
                                        disabled={statementLoading}
                                        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-60"
                                    >
                                        {statementLoading ? 'Loading...' : 'Load Statement'}
                                    </button>
                                </div>
                            </div>

                            {statementError && (
                                <div className="mb-4 text-sm text-red-600">{statementError}</div>
                            )}

                            <div className="statement-print-area">
                                <div className="statement-print-header hidden print:block mb-5 border-b border-slate-300 pb-4">
                                    <div className="flex justify-between items-start">
                                        <div className="text-[10px] text-slate-700 leading-relaxed">
                                            <p className="font-bold text-slate-900">Quick Safety Est.</p>
                                            <p>7854 Al Fawwaz St, Irqah Dist, Riyadh 12543</p>
                                            <p>info@bluearrowglobal.com</p>
                                            <p className="font-bold text-slate-900 mt-1">Vendor Statement</p>
                                        </div>
                                        <div className="text-center">
                                            <img
                                                src="/images/BA Logo bg.png"
                                                alt="Quick Safety Logo"
                                                className="w-20 h-20 object-contain mx-auto"
                                                onError={(e) => {
                                                    (e.currentTarget as HTMLImageElement).src = '/images/BA.png';
                                                }}
                                            />
                                        </div>
                                        <div className="text-right text-[10px] text-slate-700 leading-relaxed">
                                            <p>{statementVendor.company}</p>
                                            <p>From: {statementFrom || '-'}</p>
                                            <p>To: {statementTo || '-'}</p>
                                        </div>
                                    </div>
                                </div>

                            <div className="statement-print-body">
                            {statementView === 'ledger' ? (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full text-sm">
                                        <thead>
                                            <tr className={isDarkMode ? 'text-gray-300 border-b border-gray-600' : 'text-gray-700 border-b'}>
                                                <th className="text-left py-2 pr-3">Date</th>
                                                <th className="text-left py-2 pr-3">Source</th>
                                                <th className="text-left py-2 pr-3">Description</th>
                                                <th className="text-left py-2 pr-3">Status</th>
                                                <th className="text-right py-2 pr-3">Debit</th>
                                                <th className="text-right py-2 pr-3">Credit</th>
                                                <th className="text-right py-2">Balance</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredStatementEntries.map((entry) => (
                                                <tr key={`${entry.source}-${entry.id}-${entry.date}`} className={isDarkMode ? 'border-b border-gray-700 text-gray-200' : 'border-b text-gray-800'}>
                                                    <td className="py-2 pr-3">{entry.date || '-'}</td>
                                                    <td className="py-2 pr-3">{entry.source || '-'}</td>
                                                    <td className="py-2 pr-3">{entry.description || '-'}</td>
                                                    <td className="py-2 pr-3">{entry.status || '-'}</td>
                                                    <td className="py-2 pr-3 text-right">{entry.debit.toFixed(2)}</td>
                                                    <td className="py-2 pr-3 text-right">{entry.credit.toFixed(2)}</td>
                                                    <td className="py-2 text-right">{entry.runningBalance.toFixed(2)}</td>
                                                </tr>
                                            ))}
                                            {!statementLoading && filteredStatementEntries.length === 0 && (
                                                <tr>
                                                    <td colSpan={7} className={`py-6 text-center ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                        No statement entries found for selected period.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {(paymentEntityType === 'project' ? vendorProjects : vendorAmcContracts)
                                        .filter((entity: any) => selectedPaymentEntityId === 'all' || String(entity.id) === selectedPaymentEntityId)
                                        .map((entity: any) => {
                                            const entityId = String(entity.id);
                                            const entityInvoices = (paymentEntityType === 'project' ? relevantProjectInvoices : relevantAmcInvoices)
                                                .filter((inv) => String(inv.projectId || inv.project_id || '') === entityId);
                                            const pendingInvoices = entityInvoices.filter((inv) => {
                                                const s = String(inv.status || '').toLowerCase();
                                                return s !== 'paid' && s !== 'cancelled';
                                            });
                                            const today = new Date();

                                            const totalValue = paymentEntityType === 'project'
                                                ? Number(entity.budget || 0) + (Array.isArray(entity.variations) ? entity.variations
                                                    .filter((v: any) => v.status === 'approved')
                                                    .reduce((sum: number, v: any) => sum + (v.type === 'reduction' ? -Number(v.amount || 0) : Number(v.amount || 0)), 0) : 0)
                                                : Number(entity.contractValue || 0) + (Array.isArray(entity.variations) ? entity.variations
                                                    .filter((v: any) => v.status === 'approved')
                                                    .reduce((sum: number, v: any) => sum + (v.type === 'reduction' ? -Number(v.amount || 0) : Number(v.amount || 0)), 0) : 0);

                                            const paymentRows = paymentEntityType === 'project'
                                                ? (Array.isArray(entity.paymentReceipts) ? entity.paymentReceipts : [])
                                                    .filter((r: any) => inDateRange(String(r.date || '')))
                                                    .map((r: any) => ({
                                                        date: String(r.date || ''),
                                                        description: String(r.description || ''),
                                                        amount: Number(r.amount || 0),
                                                        action: isVariationReceipt(r) ? 'Variation Payment' : 'Project Payment'
                                                    }))
                                                : (Array.isArray(entity.payments) ? entity.payments : [])
                                                    .filter((p: any) => inDateRange(String(p.date || '')))
                                                    .map((p: any) => ({
                                                        date: String(p.date || ''),
                                                        description: String(p.description || ''),
                                                        amount: Number(p.amount || 0),
                                                        action: 'AMC Payment'
                                                    }));

                                            const paymentReceived = paymentRows.reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);

                                            return (
                                                <div key={entityId} className={`rounded-lg border p-4 ${isDarkMode ? 'border-gray-700 bg-gray-700/30' : 'border-gray-200 bg-gray-50'}`}>
                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                                                        <div>
                                                            <div className="text-xs text-gray-500">{paymentEntityType === 'project' ? 'Project' : 'AMC'}</div>
                                                            <div className="font-semibold">{paymentEntityType === 'project' ? `${entity.id} - ${entity.name}` : (entity.contractNumber || entity.id)}</div>
                                                        </div>
                                                        <div>
                                                            <div className="text-xs text-gray-500">{paymentEntityType === 'project' ? 'PO Number' : 'Contract No.'}</div>
                                                            <div className="font-semibold">{paymentEntityType === 'project' ? (entity.poNumber || '-') : (entity.contractNumber || entity.id)}</div>
                                                        </div>
                                                        <div className="text-right">
                                                            <div className="text-xs text-gray-500">Total Value / Payment Received</div>
                                                            <div className="font-semibold">{totalValue.toFixed(2)} / {paymentReceived.toFixed(2)}</div>
                                                        </div>
                                                    </div>

                                                    <div className="mb-3">
                                                        <h4 className="font-medium mb-2">Payment Received</h4>
                                                        <div className="overflow-x-auto">
                                                            <table className="min-w-full text-sm">
                                                                <thead>
                                                                    <tr className={isDarkMode ? 'text-gray-300 border-b border-gray-600' : 'text-gray-700 border-b'}>
                                                                        <th className="text-left py-2 pr-3">Date</th>
                                                                        <th className="text-left py-2 pr-3">Description</th>
                                                                        <th className="text-right py-2 pr-3">Amount</th>
                                                                        <th className="text-left py-2">Actions</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {paymentRows.map((row: any, idx: number) => (
                                                                        <tr key={`${entityId}-pay-${idx}`} className={isDarkMode ? 'border-b border-gray-700 text-gray-200' : 'border-b text-gray-800'}>
                                                                            <td className="py-2 pr-3">{row.date || '-'}</td>
                                                                            <td className="py-2 pr-3">{row.description || '-'}</td>
                                                                            <td className="py-2 pr-3 text-right">{Number(row.amount || 0).toFixed(2)}</td>
                                                                            <td className="py-2">{row.action}</td>
                                                                        </tr>
                                                                    ))}
                                                                    {paymentRows.length === 0 && (
                                                                        <tr>
                                                                            <td colSpan={4} className={`py-4 text-center ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                                                No payments in selected period.
                                                                            </td>
                                                                        </tr>
                                                                    )}
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <h4 className="font-medium mb-2">Pending Payments</h4>
                                                        <div className="overflow-x-auto">
                                                            <table className="min-w-full text-sm">
                                                                <thead>
                                                                    <tr className={isDarkMode ? 'text-gray-300 border-b border-gray-600' : 'text-gray-700 border-b'}>
                                                                        <th className="text-left py-2 pr-3">Date</th>
                                                                        <th className="text-left py-2 pr-3">Invoice Number</th>
                                                                        <th className="text-right py-2 pr-3">Amount</th>
                                                                        <th className="text-right py-2">Delays (days)</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {pendingInvoices.map((inv: any) => {
                                                                        const amount = Number(inv.netTotal ?? inv.net_total ?? 0);
                                                                        const invDate = parseDay(String(inv.invoiceDate || ''));
                                                                        const delay = invDate ? Math.max(0, Math.floor((today.getTime() - invDate.getTime()) / (1000 * 60 * 60 * 24))) : 0;
                                                                        return (
                                                                            <tr key={`${entityId}-inv-${inv.id}`} className={isDarkMode ? 'border-b border-gray-700 text-gray-200' : 'border-b text-gray-800'}>
                                                                                <td className="py-2 pr-3">{inv.invoiceDate || '-'}</td>
                                                                                <td className="py-2 pr-3">{inv.invoiceNo || inv.id || '-'}</td>
                                                                                <td className="py-2 pr-3 text-right">{amount.toFixed(2)}</td>
                                                                                <td className="py-2 text-right">{delay}</td>
                                                                            </tr>
                                                                        );
                                                                    })}
                                                                    {pendingInvoices.length === 0 && (
                                                                        <tr>
                                                                            <td colSpan={4} className={`py-4 text-center ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                                                No pending invoices.
                                                                            </td>
                                                                        </tr>
                                                                    )}
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}

                                    {(paymentEntityType === 'project' ? vendorProjects : vendorAmcContracts).filter((entity: any) => selectedPaymentEntityId === 'all' || String(entity.id) === selectedPaymentEntityId).length === 0 && (
                                        <div className={`py-6 text-center ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                            No {paymentEntityType === 'project' ? 'projects' : 'AMC contracts'} found for this vendor.
                                        </div>
                                    )}
                                </div>
                            )}
                            </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    html, body, #root {
                        height: auto !important;
                        max-height: none !important;
                        overflow: visible !important;
                    }
                    main, .h-screen, .overflow-auto, .overflow-hidden, .overflow-y-auto, .flex-1 {
                        height: auto !important;
                        max-height: none !important;
                        overflow: visible !important;
                    }
                    .statement-modal-overlay {
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100% !important;
                        inset: 0 !important;
                        padding: 0 !important;
                        background: #fff !important;
                        display: block !important;
                    }
                    .statement-modal-card {
                        width: auto !important;
                        max-width: none !important;
                        max-height: none !important;
                        height: auto !important;
                        overflow: visible !important;
                        border-radius: 0 !important;
                        box-shadow: none !important;
                        margin: 0 !important;
                    }
                    .statement-modal-content {
                        padding: 0 !important;
                        margin: 0 !important;
                    }
                    body * { visibility: hidden !important; }
                    .statement-print-area, .statement-print-area * { visibility: visible !important; }
                    .statement-print-area {
                        position: relative !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: auto !important;
                        background: #fff !important;
                        color: #111 !important;
                        padding: 0 !important;
                        margin: 0 !important;
                        overflow: visible !important;
                    }
                    .statement-print-header {
                        position: fixed !important;
                        left: 1cm !important;
                        right: 1cm !important;
                        top: 1cm !important;
                        background: #fff !important;
                        z-index: 9999 !important;
                        margin: 0 !important;
                        margin-top: 0 !important;
                        padding-bottom: 8px !important;
                        border-bottom: 1px solid #cbd5e1 !important;
                    }
                    .statement-print-area > * {
                        break-inside: auto !important;
                        page-break-inside: auto !important;
                    }
                    .statement-print-area .overflow-x-auto { overflow: visible !important; }
                    .statement-print-area table { width: 100% !important; border-collapse: collapse; }
                    .statement-print-area thead { display: table-header-group; }
                    .statement-print-area tr, .statement-print-area td, .statement-print-area th {
                        break-inside: avoid;
                        page-break-inside: avoid;
                    }
                    .statement-print-area .rounded-lg { break-inside: auto; page-break-inside: auto; }
                    .print\\:hidden { display: none !important; }
                    @page { margin: 4cm 1cm 1cm 1cm; size: A4; }
                }
            `}} />

            {vendors.filter(vendor => vendor.type === viewMode).length === 0 && (
                <div className="text-center py-12">
                    <div className="mb-4">
                        {viewMode === 'client' ? (
                            <Building size={48} className="mx-auto text-gray-400" />
                        ) : viewMode === 'subcontractor' ? (
                            <User size={48} className="mx-auto text-gray-400" />
                        ) : (
                            <Truck size={48} className="mx-auto text-gray-400" />
                        )}
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No {viewMode === 'client' ? 'clients' : viewMode === 'subcontractor' ? 'subcontractors' : 'suppliers'} found</h3>
                    <p className="text-gray-500">Get started by adding a new {viewMode === 'client' ? 'client' : viewMode === 'subcontractor' ? 'subcontractor' : 'supplier'}.</p>
                    <button
                        onClick={() => setShowVendorForm(true)}
                        className="mt-4 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                    >
                        <Plus size={16} className="inline mr-1" />
                        Add {viewMode === 'client' ? 'Client' : viewMode === 'subcontractor' ? 'Subcontractor' : 'Supplier'}
                    </button>
                </div>
            )}
        </div>
    );
};

export default Vendors;

