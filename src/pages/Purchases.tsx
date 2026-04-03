import React, { useState, useEffect, useMemo } from 'react';
import { Purchase, CompanyExpense } from '../types';
import { calculateVAT } from '../utils/vat';
import { FontCurrency, RiyalSymbol } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';

interface PurchaseOrderListItem {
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

const RAW_API = (import.meta.env as any).VITE_API_URL || 'https://a90.in/qse/accounts/api';
const API = String(RAW_API).replace(/\/+$/, '');
const API_CANDIDATES = (() => {
    const list: string[] = [];
    const add = (v?: string) => {
        const x = String(v || '').replace(/\/+$/, '');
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
    add('/qse/accounts/api');
    return list;
})();

// Define a common interface for form data that includes all possible fields
interface PurchaseFormData {
    projectId: string;
    itemName: string;
    quantity: number;
    unitPrice: number;
    supplier: string;
    orderDate: string;
    deliveryDate: string;
    status: 'ordered' | 'delivered' | 'cancelled' | 'pending' | 'approved' | 'rejected';
    notes: string;
    date: string;
    includeVAT: boolean;
    vatAmount: number;
    invoiceNumber: string;
    allocatedBy: string;
    requiresInvoice: boolean;
    invoiceAttachment: string;
}

// Helper function to format date as dd/mm/yyyy
const formatDate = (dateString: string): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString; // Return original if invalid date
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
};

// Helper function to format month name
const formatMonth = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', { month: 'long', year: 'numeric' });
};



interface PurchasesProps {
    isDarkMode?: boolean;
}

const Purchases: React.FC<PurchasesProps> = ({ isDarkMode = false }) => {
    const {
        purchases,
        setPurchases,
        projects,
        vendors,
        expenses: companyExpenses,
        setExpenses: setCompanyExpenses,
        savePurchase,
        deletePurchase
    } = useAppContext();
    
    // Filter company expenses to only show project-specific ones
    const projectCompanyExpenses = useMemo(() => {
        return companyExpenses.filter(expense => expense.projectId && expense.projectId !== '');
    }, [companyExpenses]);
    const [showForm, setShowForm] = useState(false);
    const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderListItem[]>([]);
    const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
    const [formData, setFormData] = useState<PurchaseFormData>({
        projectId: '',
        itemName: '',
        quantity: 1,
        unitPrice: 0,
        supplier: '',
        orderDate: new Date().toISOString().split('T')[0],
        deliveryDate: '',
        status: 'ordered',
        notes: '',
        date: new Date().toISOString().split('T')[0],
        includeVAT: false,
        vatAmount: 0,
        invoiceNumber: '',
        allocatedBy: 'project',
        requiresInvoice: false,
        invoiceAttachment: ''
    });
    
    // State to track if we're editing a company expense
    const [isEditingCompanyExpense, setIsEditingCompanyExpense] = useState(false);
    const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
    
    // State to track which months are expanded
    const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});

    // Add ESC key listener to close form
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowForm(false);
                setEditingPurchase(null);
            }
        };

        if (showForm) {
            window.addEventListener('keydown', handleEsc);
        }

        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [showForm]);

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

    const calculateTotal = (quantity: number, unitPrice: number): number => {
        return quantity * unitPrice;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (isEditingCompanyExpense && editingExpenseId) {
            // Handle company expense update
            const amount = formData.unitPrice * formData.quantity;
            const vatAmount = formData.includeVAT ? calculateVAT(amount, true) : 0;
            const updatedExpense: CompanyExpense = {
                id: editingExpenseId,
                category: 'other', // Default category
                description: formData.itemName,
                amount: amount,
                date: formData.date,
                vendor: formData.supplier,
                receiptNumber: formData.invoiceNumber || '',
                status: formData.status as 'pending' | 'approved' | 'rejected',
                projectId: formData.projectId,
                includeVAT: formData.includeVAT,
                vatAmount: vatAmount,
                invoiceNumber: formData.invoiceNumber || '',
                requiresInvoice: formData.requiresInvoice || false,
                invoiceAttachment: formData.invoiceAttachment || '',
                paymentMethod: 'bank_transfer' // Default payment method
            };
            
            setCompanyExpenses(companyExpenses.map(expense =>
                expense.id === editingExpenseId ? updatedExpense : expense
            ));
        } else if (editingPurchase) {
            // Handle purchase update
            const totalPrice = calculateTotal(formData.quantity, formData.unitPrice);
            const vatAmount = formData.includeVAT ? calculateVAT(totalPrice, true) : 0;
            
            const updatedPurchase: Purchase = {
                id: editingPurchase.id,
                projectId: formData.projectId,
                itemName: formData.itemName,
                quantity: formData.quantity,
                unitPrice: formData.unitPrice,
                totalPrice: totalPrice,
                supplier: formData.supplier,
                orderDate: formData.orderDate,
                deliveryDate: formData.deliveryDate || '',
                status: formData.status as 'ordered' | 'delivered' | 'cancelled',
                notes: formData.notes || '',
                date: formData.date || '',
                includeVAT: formData.includeVAT || false,
                vatAmount: vatAmount,
                allocatedBy: (formData.allocatedBy as 'project' | 'pettycash') || 'project',
                requiresInvoice: formData.requiresInvoice || false,
                invoiceAttachment: formData.invoiceAttachment || '',
                invoiceNumber: formData.invoiceNumber || ''
            };
            
            await savePurchase(updatedPurchase);
        } else {
            // Handle new creation
            const totalPrice = calculateTotal(formData.quantity, formData.unitPrice);
            const vatAmount = formData.includeVAT ? calculateVAT(totalPrice, true) : 0;
            
            const newPurchase: Purchase = {
                id: Date.now().toString(),
                projectId: formData.projectId,
                itemName: formData.itemName,
                quantity: formData.quantity,
                unitPrice: formData.unitPrice,
                totalPrice: totalPrice,
                supplier: formData.supplier,
                orderDate: formData.orderDate,
                deliveryDate: formData.deliveryDate || '',
                status: formData.status as 'ordered' | 'delivered' | 'cancelled',
                notes: formData.notes || '',
                date: formData.date || '',
                includeVAT: formData.includeVAT || false,
                vatAmount: vatAmount,
                allocatedBy: (formData.allocatedBy as 'project' | 'pettycash') || 'project',
                requiresInvoice: formData.requiresInvoice || false,
                invoiceAttachment: formData.invoiceAttachment || '',
                invoiceNumber: formData.invoiceNumber || ''
            };
            await savePurchase(newPurchase);
        }

        resetForm();
    };

    const handleEditPurchase = (purchase: Purchase) => {
        setEditingPurchase(purchase);
        setIsEditingCompanyExpense(false);
        setEditingExpenseId(null);
        setFormData({
            projectId: purchase.projectId,
            itemName: purchase.itemName,
            quantity: purchase.quantity,
            unitPrice: purchase.unitPrice,
            supplier: purchase.supplier,
            orderDate: purchase.orderDate,
            deliveryDate: purchase.deliveryDate || '',
            status: purchase.status,
            notes: purchase.notes || '',
            date: purchase.date || '',
            includeVAT: purchase.includeVAT || false,
            vatAmount: purchase.vatAmount || 0,
            invoiceNumber: purchase.invoiceNumber || '',
            allocatedBy: purchase.allocatedBy || 'project',
            requiresInvoice: purchase.requiresInvoice || false,
            invoiceAttachment: purchase.invoiceAttachment || ''
        });
        setShowForm(true);
    };
    
    const handleEditCompanyExpense = (expense: CompanyExpense) => {
        setEditingPurchase(null);
        setIsEditingCompanyExpense(true);
        setEditingExpenseId(expense.id);
        setFormData({
            projectId: expense.projectId || '',
            itemName: expense.description,
            quantity: 1,
            unitPrice: expense.amount,
            supplier: expense.vendor,
            orderDate: expense.date,
            deliveryDate: expense.date,
            status: expense.status,
            notes: '',
            date: expense.date,
            includeVAT: expense.includeVAT || false,
            vatAmount: expense.vatAmount || 0,
            invoiceNumber: expense.invoiceNumber || '',
            allocatedBy: 'project',
            requiresInvoice: expense.requiresInvoice || false,
            invoiceAttachment: expense.invoiceAttachment || ''
        });
        setShowForm(true);
    };
    


    const handleDeletePurchase = async (id: string) => {
        await deletePurchase(Number(id));
    };
    
    const handleDeleteCompanyExpense = (id: string) => {
        setCompanyExpenses(companyExpenses.filter(e => e.id !== id));
    };

    const resetForm = () => {
        setFormData({
            projectId: '',
            itemName: '',
            quantity: 1,
            unitPrice: 0,
            supplier: '',
            orderDate: new Date().toISOString().split('T')[0],
            deliveryDate: '',
            status: 'ordered',
            notes: '',
            date: new Date().toISOString().split('T')[0],
            includeVAT: false,
            vatAmount: 0,
            invoiceNumber: '',
            allocatedBy: 'project',
            requiresInvoice: false,
            invoiceAttachment: ''
        });
        setEditingPurchase(null);
        setIsEditingCompanyExpense(false);
        setEditingExpenseId(null);
        setShowForm(false);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'delivered': return 'bg-green-100 text-green-800';
            case 'cancelled': return 'bg-red-100 text-red-800';
            default: return 'bg-blue-100 text-blue-800';
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'delivered': return 'Delivered';
            case 'cancelled': return 'Cancelled';
            default: return 'Ordered';
        }
    };

    // Toggle month expansion
    const toggleMonth = (month: string) => {
        setExpandedMonths(prev => ({
            ...prev,
            [month]: !prev[month]
        }));
    };


    
    // Create a combined list of purchases and project company expenses for display
    // Define a common interface for combined entries
    interface CombinedEntry {
        id: string;
        type: 'purchase' | 'expense' | 'purchase-order';
        displayDate: string;
        itemName: string;
        unitPrice: number;
        totalPrice: number;
        quantity: number;
        allocatedBy?: 'project' | 'pettycash';
        projectId: string;
        supplier?: string; // Optional for expenses
        orderDate: string;
        status: string;
        notes?: string;
        date?: string;
        includeVAT?: boolean;
        vatAmount?: number;
        invoiceNumber?: string;
        deliveryDate?: string;
        description?: string;
        // Properties for CompanyExpense
        category?: 'salary' | 'tools-machinery' | 'stationary' | 'rent' | 'utilities' | 'marketing' | 'other';
        amount?: number;
        vendor?: string;
        receiptNumber?: string;
        paymentMethod?: 'cash' | 'bank_transfer' | 'cheque' | 'card';
        paidBy?: string;
        taxAmount?: number;
        requiresInvoice?: boolean;
        invoiceAttachment?: string;
        linkedOrderNo?: string;
    }
    
    const combinedEntries = useMemo(() => {
        // Convert purchases to a common format
        const purchaseEntries = purchases.map(purchase => ({
            ...purchase,
            type: 'purchase' as const,
            displayDate: purchase.orderDate,
            deliveryDate: purchase.deliveryDate || '',
            notes: purchase.notes || '',
            date: purchase.date || '',
            includeVAT: purchase.includeVAT || false,
            allocatedBy: purchase.allocatedBy || 'project'
        } as CombinedEntry));
        
        // Convert project company expenses to a similar format
        const expenseEntries = projectCompanyExpenses.map(expense => ({
            ...expense,
            type: 'expense' as const,
            itemName: expense.description,
            unitPrice: expense.amount,
            totalPrice: expense.amount,
            orderDate: expense.date,
            displayDate: expense.date,
            quantity: 1,
            allocatedBy: 'project' as const,
            deliveryDate: '',
            status: expense.status,
            invoiceNumber: expense.invoiceNumber || '',
            supplier: expense.vendor // Map vendor to supplier for consistency
        } as CombinedEntry));

        const purchaseOrderEntries = purchaseOrders.map(order => {
            const totalQuantity = order.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
            const itemSummary = order.items
                .map((item) => String(item.description || '').trim())
                .filter(Boolean)
                .slice(0, 2)
                .join(', ');

            return {
                id: order.id,
                type: 'purchase-order' as const,
                displayDate: order.orderDate,
                itemName: itemSummary || order.orderNo || 'Purchase Order',
                unitPrice: order.subtotal,
                totalPrice: order.netTotal || order.subtotal,
                quantity: totalQuantity || order.items.length || 1,
                projectId: order.projectId,
                supplier: order.supplierName,
                orderDate: order.orderDate,
                status: order.status,
                notes: order.orderNo,
                invoiceNumber: order.orderNo,
                linkedOrderNo: order.orderNo,
                includeVAT: (order.vatTotal || 0) > 0,
                vatAmount: order.vatTotal,
                deliveryDate: ''
            } as CombinedEntry;
        });
        
        // Combine and sort by date
        return [...purchaseEntries, ...expenseEntries, ...purchaseOrderEntries]
            .sort((a, b) => new Date(b.displayDate).getTime() - new Date(a.displayDate).getTime());
    }, [purchases, projectCompanyExpenses, purchaseOrders]);
    
    // Group combined entries by month
    const groupedCombinedEntries = useMemo(() => {
        const grouped: Record<string, CombinedEntry[]> = {};
                
        combinedEntries.forEach(entry => {
            const monthKey = formatMonth(entry.displayDate);
            if (!grouped[monthKey]) {
                grouped[monthKey] = [];
            }
            grouped[monthKey].push(entry);
        });
        
        // Sort months chronologically
        const sortedGrouped: Record<string, CombinedEntry[]> = {};
        Object.keys(grouped)
            .sort((a, b) => {
                const dateA = new Date(a);
                const dateB = new Date(b);
                return dateB.getTime() - dateA.getTime(); // Descending order (newest first)
            })
            .forEach(key => {
                sortedGrouped[key] = grouped[key];
            });
        
        return sortedGrouped;
    }, [combinedEntries]);

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Purchase</h1>
                <button
                    onClick={() => setShowForm(true)}
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                >
                    Add Purchase
                </button>
            </div>

            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingPurchase ? 'Edit Purchase' : 'Add Purchase'}
                            </h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Project</label>
                                        <select
                                            value={formData.projectId}
                                            onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        >
                                            <option value="">Select Project</option>
                                            {projects.map(project => (
                                                <option key={project.id} value={project.id}>{project.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Item Name / Description</label>
                                        <input
                                            type="text"
                                            value={formData.itemName}
                                            onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Number</label>
                                        <input
                                            type="text"
                                            value={formData.invoiceNumber}
                                            onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Supplier / Vendor</label>
                                        <select
                                            value={formData.supplier}
                                            onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        >
                                            <option value="">Select Supplier</option>
                                            {vendors.map(vendor => (
                                                <option key={vendor.id} value={vendor.company}>
                                                    {vendor.company} {vendor.contactPerson ? `(${vendor.contactPerson})` : ''}
                                                </option>
                                            ))}
                                        </select>
                                        {formData.supplier && vendors?.find(v => v.company === formData.supplier) && (
                                            <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                                                <h4 className="font-medium text-gray-800 mb-1">Supplier Details</h4>
                                                {(() => {
                                                    const selectedVendor = vendors?.find(v => v.company === formData.supplier);
                                                    return selectedVendor ? (
                                                        <div className="text-sm text-gray-600 space-y-1">
                                                            {selectedVendor.contactPerson && (
                                                                <p>Contact Person: {selectedVendor.contactPerson}</p>
                                                            )}
                                                            <p>Email: {selectedVendor.email}</p>
                                                            <p>Phone: {selectedVendor.phone}</p>
                                                            {selectedVendor.vatNumber && (
                                                                <p>VAT Number: {selectedVendor.vatNumber}</p>
                                                            )}
                                                            {selectedVendor.commercialRegistration && (
                                                                <p>Commercial Registration: {selectedVendor.commercialRegistration}</p>
                                                            )}
                                                            {selectedVendor.address && (
                                                                <p>Address: {selectedVendor.address}</p>
                                                            )}
                                                        </div>
                                                    ) : null;
                                                })()}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Quantity</label>
                                        <input
                                            type="number"
                                            value={formData.quantity}
                                            onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Unit Price (<RiyalSymbol />)</label>
                                        <input
                                            type="number"
                                            value={formData.unitPrice}
                                            onChange={(e) => {
                                                const unitPrice = Number(e.target.value);
                                                const totalPrice = calculateTotal(formData.quantity, unitPrice);
                                                setFormData({
                                                    ...formData, 
                                                    unitPrice,
                                                    vatAmount: formData.includeVAT ? calculateVAT(totalPrice, true) : 0
                                                });
                                            }}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Total Price</label>
                                        <div className={`w-full border rounded-lg px-3 py-2 text-right ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-300'}`}>
                                            <FontCurrency amount={calculateTotal(formData.quantity, formData.unitPrice)} />
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>VAT</label>
                                    <select
                                        value={formData.includeVAT ? 'yes' : 'no'}
                                        onChange={(e) => {
                                            const includeVAT = e.target.value === 'yes';
                                            const totalPrice = calculateTotal(formData.quantity, formData.unitPrice);
                                            setFormData({
                                                ...formData,
                                                includeVAT,
                                                vatAmount: includeVAT ? calculateVAT(totalPrice, true) : 0
                                            });
                                        }}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="no">No</option>
                                        <option value="yes">Yes</option>
                                    </select>
                                </div>

                                {formData.includeVAT && (
                                    <div className="border border-blue-200 bg-blue-50 rounded-lg p-4">
                                        <h3 className="text-sm font-semibold text-blue-900 mb-2">Purchase Breakdown (VAT Inclusive)</h3>
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-700">Total Price (Inc. VAT):</span>
                                                <span className="font-bold"><FontCurrency amount={calculateTotal(formData.quantity, formData.unitPrice)} /></span>
                                            </div>
                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-600">Base Amount:</span>
                                                <span><FontCurrency amount={calculateTotal(formData.quantity, formData.unitPrice) / 1.15} /></span>
                                            </div>
                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-600">VAT (15%):</span>
                                                <span className="text-blue-700"><FontCurrency amount={formData.vatAmount || 0} /></span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                        <select
                                            value={formData.status}
                                            onChange={(e) => setFormData({ ...formData, status: e.target.value as 'ordered' | 'delivered' | 'cancelled' | 'pending' | 'approved' | 'rejected' })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        >
                                            <option value="ordered">Ordered</option>
                                            <option value="delivered">Delivered</option>
                                            <option value="cancelled">Cancelled</option>
                                            <option value="pending">Pending</option>
                                            <option value="approved">Approved</option>
                                            <option value="rejected">Rejected</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Allocation</label>
                                        <select
                                            value={formData.allocatedBy || 'project'}
                                            onChange={(e) => setFormData({ ...formData, allocatedBy: e.target.value as 'project' | 'pettycash' })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        >
                                            <option value="project">Project</option>
                                            <option value="pettycash">Petty Cash</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Order Date</label>
                                        <input
                                            type="date"
                                            value={formData.orderDate}
                                            onChange={(e) => setFormData({ ...formData, orderDate: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Delivery Date</label>
                                        <input
                                            type="date"
                                            value={formData.deliveryDate}
                                            onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                </div>

                                {/* Invoice Option */}
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Required</label>
                                    <select
                                        value={formData.requiresInvoice ? 'yes' : 'no'}
                                        onChange={(e) => setFormData({ ...formData, requiresInvoice: e.target.value === 'yes' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="no">No</option>
                                        <option value="yes">Yes</option>
                                    </select>
                                </div>

                                {/* Invoice Attachment */}
                                {formData.requiresInvoice && (
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Attachment</label>
                                        <div className="flex space-x-2">
                                            <input
                                                type="text"
                                                value={formData.invoiceAttachment}
                                                onChange={(e) => setFormData(prev => ({ ...prev, invoiceAttachment: e.target.value }))}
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
                                                                    title: 'Select Invoice File',
                                                                    filters: [
                                                                        { name: 'All Files', extensions: ['*'] },
                                                                        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp'] },
                                                                        { name: 'Documents', extensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx'] }
                                                                    ],
                                                                    properties: ['openFile']
                                                                });
                                                                
                                                                if (!result.canceled && result.filePaths?.length && result.filePaths.length > 0) {
                                                                    setFormData(prev => ({ ...prev, invoiceAttachment: result.filePaths![0] }));
                                                                }
                                                            } catch (error) {
                                                                if (process.env.NODE_ENV === 'development') {
                                                                    console.error('File selection failed:', error);
                                                                }
                                                            }
                                                        }
                                                    }}
                                                    className="px-3 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
                                                >
                                                    Browse
                                                </button>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-500 mt-1">Enter the file path or URL to the invoice attachment</p>
                                    </div>
                                )}

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Notes</label>
                                    <textarea
                                        value={formData.notes}
                                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        rows={3}
                                    />
                                </div>

                                <div className="flex justify-end space-x-3">
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        className={`px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {isEditingCompanyExpense 
                                            ? 'Update Company Expense' 
                                            : editingPurchase 
                                                ? 'Update Purchase' 
                                                : 'Add Entry'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            <div className={`rounded-lg shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <table className="w-full">
                    <thead className={`${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                        <tr>
                            <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Month</th>
                            <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Monthly Expenses</th>
                            <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {Object.entries(groupedCombinedEntries).map(([month, monthEntries]) => {
                            const isExpanded = expandedMonths[month] || false;
                            const monthlyTotal = (monthEntries as CombinedEntry[]).reduce((sum, entry) => sum + entry.totalPrice, 0);
                            
                            return (
                                <React.Fragment key={month}>
                                    <tr 
                                        className={`hover:bg-gray-50 cursor-pointer ${isDarkMode ? 'hover:bg-gray-100' : ''}`}
                                        onClick={() => toggleMonth(month)}
                                    >
                                        <td className="px-6 py-4 whitespace-nowrap text-right font-medium">
                                            {month}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right font-semibold">
                                            <FontCurrency amount={monthlyTotal} />
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    toggleMonth(month);
                                                }}
                                                className="text-blue-600 hover:text-blue-900"
                                            >
                                                {isExpanded ? 'Collapse' : 'Expand'}
                                            </button>
                                        </td>
                                    </tr>
                                    
                                    {isExpanded && (
                                        <tr>
                                            <td colSpan={3} className={`px-6 py-4 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                                                <div className={`rounded-lg border overflow-hidden ${isDarkMode ? 'border-gray-600' : 'border-gray-200'}`}>
                                                    <table className="w-full">
                                                        <thead className={`${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                                            <tr>
                                                                <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>S.No</th>
                                                                <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Type</th>
                                                                <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Item</th>
                                                                <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Project</th>
                                                                <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Supplier</th>
                                                                <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Invoice Number</th>
                                                                <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Quantity</th>
                                                                <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Unit Price</th>
                                                                <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Total</th>
                                                                <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Status</th>
                                                                <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-gray-200">
                                                            {(monthEntries as CombinedEntry[]).map((entry, index) => (
                                                                <tr key={entry.id} className="hover:bg-white">
                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                                                                        {index + 1}
                                                                    </td>
                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                                                                        <span className={`px-2 py-1 rounded-full text-xs ${
                                                                            entry.type === 'purchase'
                                                                                ? 'bg-blue-100 text-blue-800'
                                                                                : entry.type === 'expense'
                                                                                    ? 'bg-green-100 text-green-800'
                                                                                    : 'bg-amber-100 text-amber-800'
                                                                        }`}>
                                                                            {entry.type === 'purchase'
                                                                                ? 'Purchase'
                                                                                : entry.type === 'expense'
                                                                                    ? 'Expense'
                                                                                    : 'Purchase Order'}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-4 py-2">
                                                                        <div className="text-right">
                                                                            <div className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{entry.itemName}</div>
                                                                            <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{formatDate(entry.displayDate)}</div>
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                                                                        {projects.find(p => p.id === entry.projectId)?.name || entry.projectId}
                                                                    </td>
                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                                                                        {entry.supplier}
                                                                    </td>
                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                                                                        {entry.linkedOrderNo || entry.invoiceNumber || '-'}
                                                                    </td>
                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                                                                        {entry.quantity}
                                                                    </td>
                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                                                                        <FontCurrency amount={entry.unitPrice} />
                                                                    </td>
                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm font-medium">
                                                                        <FontCurrency amount={entry.totalPrice} />
                                                                    </td>
                                                                    <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                        <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(entry.status)}`}>
                                                                            {getStatusText(entry.status)}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-4 py-2 whitespace-nowrap space-x-2 text-right">
                                                                        {entry.type === 'purchase' ? (
                                                                            <>
                                                                                <button
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        if (entry.type === 'purchase') {
                                                                                            handleEditPurchase(entry as Purchase);
                                                                                        }
                                                                                    }}
                                                                                    className="text-blue-600 hover:text-blue-900 ml-2"
                                                                                >
                                                                                    Edit
                                                                                </button>
                                                                                <button
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        handleDeletePurchase(entry.id);
                                                                                    }}
                                                                                    className="text-red-600 hover:text-red-900"
                                                                                >
                                                                                    Delete
                                                                                </button>
                                                                            </>
                                                                        ) : entry.type === 'expense' ? (
                                                                            <>
                                                                                <button
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        if (entry.type === 'expense') {
                                                                                            // Cast to CompanyExpense with all required fields
                                                                                            const companyExpense: CompanyExpense = {
                                                                                                id: entry.id,
                                                                                                category: entry.category || 'other',
                                                                                                description: entry.description || entry.itemName,
                                                                                                amount: entry.amount || entry.totalPrice,
                                                                                                date: entry.date || entry.orderDate,
                                                                                                vendor: entry.vendor || entry.supplier || '',
                                                                                                receiptNumber: entry.receiptNumber || '',
                                                                                                status: entry.status as 'pending' | 'approved' | 'rejected',
                                                                                                projectId: entry.projectId,
                                                                                                paymentMethod: entry.paymentMethod,
                                                                                                paidBy: entry.paidBy,
                                                                                                taxAmount: entry.taxAmount,
                                                                                                includeVAT: entry.includeVAT,
                                                                                                vatAmount: entry.vatAmount,
                                                                                                requiresInvoice: entry.requiresInvoice,
                                                                                                invoiceAttachment: entry.invoiceAttachment,
                                                                                                invoiceNumber: entry.invoiceNumber
                                                                                            };
                                                                                            handleEditCompanyExpense(companyExpense);
                                                                                        }
                                                                                    }}
                                                                                    className="text-blue-600 hover:text-blue-900 ml-2"
                                                                                >
                                                                                    Edit
                                                                                </button>
                                                                                <button
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        handleDeleteCompanyExpense(entry.id);
                                                                                    }}
                                                                                    className="text-red-600 hover:text-red-900"
                                                                                >
                                                                                    Delete
                                                                                </button>
                                                                            </>
                                                                        ) : (
                                                                            <button
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    window.dispatchEvent(new CustomEvent('navigate', { detail: 'purchase-orders' }));
                                                                                }}
                                                                                className="text-blue-600 hover:text-blue-900"
                                                                            >
                                                                                Open
                                                                            </button>
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            );
                        })}
                        
                        {combinedEntries.length === 0 && (
                            <tr>
                                <td colSpan={3} className="px-6 py-4 text-center text-gray-500">
                                    No entries found
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default Purchases;


