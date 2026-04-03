import React, { useState, useMemo } from 'react';
import { Receipt, Calendar, Download, TrendingUp } from 'lucide-react';
import { calculateVAT } from '../utils/vat';
import { FontCurrency } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';

const RAW_API = (import.meta as any).env?.VITE_API_URL || 'https://a90.in/qse/accounts/api';
const API_BASE = String(RAW_API).replace(/\/+$/, '');
const API_CANDIDATES = (() => {
    const list: string[] = [];
    const add = (v?: string) => {
        const x = String(v || '').replace(/\/+$/, '');
        if (!x) return;
        if (!list.includes(x)) list.push(x);
    };
    add(API_BASE);
    try {
        if (/^https?:\/\//i.test(API_BASE)) {
            const origin = new URL(API_BASE).origin;
            add(`${origin}/qse/accounts/api`);
        }
    } catch {}
    add('/qse/accounts/api');
    return list;
})();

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

interface VATReportsProps {
    isDarkMode: boolean; // Add this line
}

interface PurchaseOrderVATItem {
    id: string;
    projectId: string;
    orderNo: string;
    orderDate: string;
    supplierName: string;
    status: string;
    subtotal: number;
    vatTotal: number;
    netTotal: number;
}

const VATReports: React.FC<VATReportsProps> = ({ isDarkMode }) => {
    const { projects, subcontractors, purchases, expenses, cashClearanceRecords, tenantId, reloadAll } = useAppContext();
    const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderVATItem[]>([]);

    React.useEffect(() => {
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
                        netTotal: Number(row.netTotal ?? row.net_total ?? 0)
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
    
    const availableYears = useMemo(() => {
        const years = new Set<number>();
        projects.forEach(p => {
            if (p.startDate) {
                const year = new Date(p.startDate).getFullYear();
                if (!isNaN(year)) years.add(year);
            }
            // Add years from variations
            p.variations.forEach(v => {
                if (v.date) {
                    const year = new Date(v.date).getFullYear();
                    if (!isNaN(year)) years.add(year);
                }
            });
            // Add years from payment receipts
            p.paymentReceipts.forEach(pr => {
                if (pr.date) {
                    const year = new Date(pr.date).getFullYear();
                    if (!isNaN(year)) years.add(year);
                }
            });
        });
        subcontractors.forEach(s => {
            s.payments.forEach(p => {
                if (p.date) {
                    const year = new Date(p.date).getFullYear();
                    if (!isNaN(year)) years.add(year);
                }
            });
        });
        purchases.forEach(p => {
            if (p.orderDate) {
                const year = new Date(p.orderDate).getFullYear();
                if (!isNaN(year)) years.add(year);
            }
        });
        purchaseOrders.forEach((p) => {
            if (p.orderDate) {
                const year = new Date(p.orderDate).getFullYear();
                if (!isNaN(year)) years.add(year);
            }
        });
        expenses.forEach(e => {
            if (e.date) {
                const year = new Date(e.date).getFullYear();
                if (!isNaN(year)) years.add(year);
            }
        });
        // Add years from cash clearance records
        cashClearanceRecords.forEach(c => {
            if (c.date) {
                const year = new Date(c.date).getFullYear();
                if (!isNaN(year)) years.add(year);
            }
        });
        
        // Convert to array and sort in descending order
        const yearsArray = Array.from(years).sort((a, b) => b - a);
        
        // If no years found, add current year as default
        if (yearsArray.length === 0) {
            yearsArray.push(new Date().getFullYear());
        }
        
        return yearsArray;
    }, [projects, subcontractors, purchases, purchaseOrders, expenses, cashClearanceRecords]);
    
    // Set initial selected year to the most recent available year
    const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
    
    // Update selected year when available years change
    React.useEffect(() => {
        if (availableYears.length > 0 && !availableYears.includes(selectedYear)) {
            // If current selected year is not in available years, select the most recent one
            setSelectedYear(availableYears[0]);
        } else if (availableYears.length > 0 && selectedYear === new Date().getFullYear()) {
            // If selected year is current year, check if we have data for it
            // If not, select the most recent year with data
            if (!availableYears.includes(selectedYear)) {
                setSelectedYear(availableYears[0]);
            }
        }
    }, [availableYears, selectedYear]);
    
    const [selectedQuarter, setSelectedQuarter] = useState<number | 'all'>('all');
    const [vatPayingQuarter, setVatPayingQuarter] = useState<number | null>(null);
    const [vatPaymentMessage, setVatPaymentMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    // Calculate quarter from date
    const getQuarter = (dateString: string): number => {
        const month = new Date(dateString).getMonth();
        return Math.floor(month / 3) + 1;
    };

    // Get quarter label
    const getQuarterLabel = (quarter: number): string => {
        const quarters = ['Q1 (Jan-Mar)', 'Q2 (Apr-Jun)', 'Q3 (Jul-Sep)', 'Q4 (Oct-Dec)'];
        return quarters[quarter - 1];
    };

    // Calculate quarterly VAT data
    const quarterlyVATData = useMemo(() => {
        const quarters = [1, 2, 3, 4];
        
        return quarters.map(quarter => {
            // Output VAT (to be paid to government - added to total)
            // Variations VAT (customer variations - we collect VAT from customers)
            const variationVAT = projects
                .flatMap(p => p.variations)
                .filter(v => {
                    const year = new Date(v.date).getFullYear();
                    const varQuarter = getQuarter(v.date);
                    return year === selectedYear && varQuarter === quarter && 
                           v.includeVAT && v.status === 'approved';
                })
                .reduce((sum, v) => sum + calculateVAT(v.amount, true), 0);

            // Payment Receipts VAT (customer payments - we collect VAT from customers)
            const paymentReceiptVAT = projects
                .flatMap(p => p.paymentReceipts)
                .filter(pr => {
                    const year = new Date(pr.date).getFullYear();
                    const prQuarter = getQuarter(pr.date);
                    return year === selectedYear && prQuarter === quarter && pr.includeVAT;
                })
                .reduce((sum, pr) => sum + calculateVAT(pr.amount, true), 0);

            // Input VAT (can be reclaimed - deducted from total)
            // Subcontractor payments VAT (we pay VAT to subcontractors - can reclaim)
            const subcontractorVAT = subcontractors
                .flatMap(s => s.payments)
                .filter(payment => {
                    const year = new Date(payment.date).getFullYear();
                    const paymentQuarter = getQuarter(payment.date);
                    return year === selectedYear && paymentQuarter === quarter && 
                           payment.includeVAT && payment.status === 'paid';
                })
                .reduce((sum, payment) => sum + calculateVAT(payment.amount, true), 0);

            // Purchases VAT (we pay VAT on purchases - can reclaim)
            const purchaseVAT = purchases
                .filter(purchase => {
                    const year = new Date(purchase.orderDate).getFullYear();
                    const purchaseQuarter = getQuarter(purchase.orderDate);
                    return year === selectedYear && purchaseQuarter === quarter && 
                           purchase.includeVAT && purchase.status === 'delivered';
                })
                .reduce((sum, purchase) => sum + calculateVAT(purchase.totalPrice, true), 0);

            const purchaseOrderVAT = purchaseOrders
                .filter((order) => {
                    const year = new Date(order.orderDate).getFullYear();
                    const purchaseQuarter = getQuarter(order.orderDate);
                    return year === selectedYear && purchaseQuarter === quarter &&
                           String(order.status).toLowerCase() === 'delivered' && Number(order.vatTotal || 0) > 0;
                })
                .reduce((sum, order) => sum + Number(order.vatTotal || 0), 0);

            // Company Expenses VAT (we pay VAT on expenses - can reclaim)
            const expenseVAT = expenses
                .filter(expense => {
                    const year = new Date(expense.date).getFullYear();
                    const expenseQuarter = getQuarter(expense.date);
                    return year === selectedYear && expenseQuarter === quarter && 
                           expense.includeVAT && expense.status === 'approved';
                })
                .reduce((sum, expense) => sum + calculateVAT(expense.amount, true), 0);

            // Cash Clearance VAT (we pay VAT on cash clearance - can reclaim)
            const cashClearanceVAT = cashClearanceRecords
                .filter(record => {
                    const year = new Date(record.date).getFullYear();
                    const recordQuarter = getQuarter(record.date);
                    return year === selectedYear && recordQuarter === quarter && 
                           record.includeVAT;
                })
                .reduce((sum, record) => sum + (record.vatAmount || 0), 0);

            // Calculate net VAT (Output VAT - Input VAT)
            // Output VAT (collected from customers) - Input VAT (paid to suppliers) = VAT payable/receivable
            const outputVAT = variationVAT + paymentReceiptVAT; // VAT we collected
            const inputVAT = subcontractorVAT + purchaseVAT + purchaseOrderVAT + expenseVAT + cashClearanceVAT; // VAT we paid (can reclaim)
            const total = outputVAT - inputVAT; // Net VAT payable (positive) or reclaimable (negative)

            return {
                quarter,
                label: getQuarterLabel(quarter),
                variationVAT,
                paymentReceiptVAT,
                subcontractorVAT,
                purchaseVAT: purchaseVAT + purchaseOrderVAT,
                expenseVAT,
                cashClearanceVAT, // Add cash clearance VAT
                outputVAT, // New field for clarity
                inputVAT,  // New field for clarity
                total
            };
        });
    }, [selectedYear, projects, subcontractors, purchases, purchaseOrders, expenses, cashClearanceRecords]);
    
    // Get detailed transactions for selected quarter
    const quarterTransactions = useMemo(() => {
        if (selectedQuarter === 'all') return [];

        const transactions: Array<{
            date: string;
            type: string;
            description: string;
            baseAmount: number;
            vatAmount: number;
            totalAmount: number;
            vatType: 'input' | 'output'; // New field to distinguish input vs output VAT
        }> = [];

        // Project transactions (Output VAT - collected from customers)
        projects
            .filter(p => {
                const year = new Date(p.startDate).getFullYear();
                const quarter = getQuarter(p.startDate);
                return year === selectedYear && quarter === selectedQuarter && p.includeVAT;
            })
            .forEach(p => {
                const vatAmount = calculateVAT(p.budget, true);
                transactions.push({
                    date: p.startDate,
                    type: 'Project Budget',
                    description: `${p.name} - ${p.clientId}`,
                    baseAmount: p.budget / 1.15,
                    vatAmount: vatAmount,
                    totalAmount: p.budget,
                    vatType: 'output' // Output VAT
                });
            });

        // Variation transactions (Output VAT - collected from customers)
        projects.forEach(p => {
            p.variations
                .filter(v => {
                    const year = new Date(v.date).getFullYear();
                    const quarter = getQuarter(v.date);
                    return year === selectedYear && quarter === selectedQuarter && 
                           v.includeVAT && v.status === 'approved';
                })
                .forEach(v => {
                    const vatAmount = calculateVAT(v.amount, true);
                    transactions.push({
                        date: v.date,
                        type: 'Variation',
                        description: `${p.name} - ${v.description} (${v.type})`,
                        baseAmount: v.amount / 1.15,
                        vatAmount: vatAmount,
                        totalAmount: v.amount,
                        vatType: 'output' // Output VAT
                    });
                });
        });

        // Payment Receipt transactions (Output VAT - collected from customers)
        projects.forEach(p => {
            p.paymentReceipts
                .filter(pr => {
                    const year = new Date(pr.date).getFullYear();
                    const quarter = getQuarter(pr.date);
                    return year === selectedYear && quarter === selectedQuarter && pr.includeVAT;
                })
                .forEach(pr => {
                    const vatAmount = calculateVAT(pr.amount, true);
                    transactions.push({
                        date: pr.date,
                        type: 'Payment Receipt',
                        description: `${p.name} - ${pr.description}`,
                        baseAmount: pr.amount / 1.15,
                        vatAmount: vatAmount,
                        totalAmount: pr.amount,
                        vatType: 'output' // Output VAT
                    });
                });
        });

        // Subcontractor payment transactions (Input VAT - paid to suppliers, can reclaim)
        subcontractors.forEach(sub => {
            sub.payments
                .filter(payment => {
                    const year = new Date(payment.date).getFullYear();
                    const quarter = getQuarter(payment.date);
                    return year === selectedYear && quarter === selectedQuarter && 
                           payment.includeVAT && payment.status === 'paid';
                })
                .forEach(payment => {
                    const vatAmount = calculateVAT(payment.amount, true);
                    transactions.push({
                        date: payment.date,
                        type: 'Subcontractor',
                        description: `${sub.company} - ${payment.description}`,
                        baseAmount: payment.amount / 1.15,
                        vatAmount: vatAmount,
                        totalAmount: payment.amount,
                        vatType: 'input' // Input VAT
                    });
                });
        });

        // Purchase transactions (Input VAT - paid on purchases, can reclaim)
        purchases
            .filter(purchase => {
                const year = new Date(purchase.orderDate).getFullYear();
                const quarter = getQuarter(purchase.orderDate);
                return year === selectedYear && quarter === selectedQuarter && 
                       purchase.includeVAT && purchase.status === 'delivered';
            })
            .forEach(purchase => {
                const vatAmount = calculateVAT(purchase.totalPrice, true);
                transactions.push({
                    date: purchase.orderDate,
                    type: 'Purchase',
                    description: `${purchase.itemName} - ${purchase.supplier}`,
                    baseAmount: purchase.totalPrice / 1.15,
                    vatAmount: vatAmount,
                    totalAmount: purchase.totalPrice,
                    vatType: 'input' // Input VAT
                });
            });

        purchaseOrders
            .filter((order) => {
                const year = new Date(order.orderDate).getFullYear();
                const quarter = getQuarter(order.orderDate);
                return year === selectedYear && quarter === selectedQuarter &&
                       String(order.status).toLowerCase() === 'delivered' && Number(order.vatTotal || 0) > 0;
            })
            .forEach((order) => {
                transactions.push({
                    date: order.orderDate,
                    type: 'Purchase',
                    description: `${order.orderNo || 'Purchase Order'} - ${order.supplierName || 'Supplier'}`,
                    baseAmount: Number(order.subtotal || 0),
                    vatAmount: Number(order.vatTotal || 0),
                    totalAmount: Number(order.netTotal || (Number(order.subtotal || 0) + Number(order.vatTotal || 0))),
                    vatType: 'input'
                });
            });

        // Company Expense transactions (Input VAT - paid on expenses, can reclaim)
        expenses
            .filter(expense => {
                const year = new Date(expense.date).getFullYear();
                const quarter = getQuarter(expense.date);
                return year === selectedYear && quarter === selectedQuarter && 
                       expense.includeVAT && expense.status === 'approved';
            })
            .forEach(expense => {
                const vatAmount = calculateVAT(expense.amount, true);
                transactions.push({
                    date: expense.date,
                    type: 'General Expenses',
                    description: `${expense.category} - ${expense.description}`,
                    baseAmount: expense.amount / 1.15,
                    vatAmount: vatAmount,
                    totalAmount: expense.amount,
                    vatType: 'input' // Input VAT
                });
            });

        // Cash Clearance transactions (Input VAT - paid on cash clearance, can reclaim)
        cashClearanceRecords
            .filter(record => {
                const year = new Date(record.date).getFullYear();
                const quarter = getQuarter(record.date);
                return year === selectedYear && quarter === selectedQuarter && 
                       record.includeVAT;
            })
            .forEach(record => {
                transactions.push({
                    date: record.date,
                    type: 'Cash Clearance',
                    description: `${record.description}`,
                    baseAmount: (record.amount || 0) / 1.15,
                    vatAmount: record.vatAmount || 0,
                    totalAmount: record.amount || 0,
                    vatType: 'input' // Input VAT
                });
            });

        return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [selectedYear, selectedQuarter, projects, subcontractors, purchases, purchaseOrders, expenses, cashClearanceRecords]);

    // Calculate annual totals
    const annualTotals = useMemo(() => {
        const total = quarterlyVATData.reduce((sum, q) => ({
            variationVAT: sum.variationVAT + q.variationVAT,
            paymentReceiptVAT: sum.paymentReceiptVAT + q.paymentReceiptVAT,
            subcontractorVAT: sum.subcontractorVAT + q.subcontractorVAT,
            purchaseVAT: sum.purchaseVAT + q.purchaseVAT,
            expenseVAT: sum.expenseVAT + q.expenseVAT,
            cashClearanceVAT: sum.cashClearanceVAT + q.cashClearanceVAT, // Add cash clearance VAT
            outputVAT: sum.outputVAT + q.outputVAT,
            inputVAT: sum.inputVAT + q.inputVAT,
            total: sum.total + q.total
        }), { 
            variationVAT: 0, 
            paymentReceiptVAT: 0, 
            subcontractorVAT: 0, 
            purchaseVAT: 0, 
            expenseVAT: 0, 
            cashClearanceVAT: 0, // Add cash clearance VAT
            outputVAT: 0,
            inputVAT: 0,
            total: 0 
        });

        return total;
    }, [quarterlyVATData]);

    const handleExport = () => {
        // Export functionality can be added here
        alert('VAT Report export functionality - Coming soon!');
    };

    const normalizeVatCategory = (category: string | undefined): string => {
        return String(category || '').trim().toLowerCase().replace(/\s+/g, '-');
    };

    const hasQuarterVatPayment = (quarter: number): boolean => {
        const prefix = `vat payment - q${quarter} ${selectedYear}`.toLowerCase();
        return expenses.some((expense) => {
            const year = new Date(expense.date).getFullYear();
            const expenseQuarter = getQuarter(expense.date);
            const category = normalizeVatCategory(expense.category);
            const description = String(expense.description || '').toLowerCase();
            return (
                year === selectedYear &&
                expenseQuarter === quarter &&
                expense.status === 'approved' &&
                (category === 'vat-payment' || category === 'vatpayment') &&
                description.includes(prefix)
            );
        });
    };

    const handlePayQuarterVAT = async (quarter: number, vatAmount: number) => {
        setVatPaymentMessage(null);
        let roundedAmount = Number(vatAmount.toFixed(2));
        if (!(roundedAmount > 0)) {
            const input = window.prompt(`Q${quarter} ${selectedYear} has no payable net VAT. Enter VAT payment amount:`, '');
            if (input === null) return;
            const manualAmount = Number(input);
            if (!Number.isFinite(manualAmount) || manualAmount <= 0) {
                setVatPaymentMessage({ type: 'error', text: 'Enter a valid payment amount greater than 0.' });
                return;
            }
            roundedAmount = Number(manualAmount.toFixed(2));
        }
        if (hasQuarterVatPayment(quarter)) {
            setVatPaymentMessage({ type: 'error', text: `VAT payment for Q${quarter} ${selectedYear} already exists.` });
            return;
        }

        try {
            setVatPayingQuarter(quarter);
            const currentUserRaw = localStorage.getItem('currentUser');
            let currentUser: { id?: string | number; name?: string; role?: string } | null = null;
            try {
                currentUser = currentUserRaw ? JSON.parse(currentUserRaw) : null;
            } catch {
                currentUser = null;
            }

            const payload = {
                tenantId: tenantId || '',
                year: selectedYear,
                quarter,
                amount: roundedAmount,
                paymentDate: new Date().toISOString().split('T')[0],
                status: 'paid',
                description: `VAT payment - Q${quarter} ${selectedYear}`,
                referenceNo: `VAT-Q${quarter}-${selectedYear}`
            };

            let saved = false;
            let lastError = '';
            for (const base of API_CANDIDATES) {
                const response = await fetch(`${base}/vat_payments.php`, {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(currentUser?.id ? { 'X-User-Id': String(currentUser.id) } : {}),
                        ...(currentUser?.name ? { 'X-User-Name': String(currentUser.name) } : {}),
                        ...(currentUser?.role ? { 'X-User-Role': String(currentUser.role) } : {}),
                        ...(tenantId ? { 'X-Tenant-Id': String(tenantId) } : {})
                    },
                    body: JSON.stringify(payload)
                });
                const text = await response.text().catch(() => '');
                if (response.ok) {
                    saved = true;
                    break;
                }
                lastError = text || `HTTP ${response.status}`;
            }

            if (!saved) throw new Error(lastError || 'Failed to save VAT payment');
            await reloadAll();
            setVatPaymentMessage({ type: 'success', text: `VAT payment for Q${quarter} ${selectedYear} was posted to General Expenses.` });
        } catch (err: any) {
            setVatPaymentMessage({ type: 'error', text: err?.message || 'Failed to post VAT payment.' });
        } finally {
            setVatPayingQuarter(null);
        }
    };

    return (
        <div className={`p-4 min-h-screen transition-colors duration-300 ${
            isDarkMode 
                ? 'bg-gradient-to-br from-gray-900 via-slate-900 to-gray-800' 
                : 'bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50'
        }`}>
            {/* Header */}
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h1 className={`text-xl font-bold flex items-center ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                        <Receipt className="mr-2 text-blue-600" size={24} />
                        VAT Reports & Monitoring
                    </h1>
                    <p className={`text-xs ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Quarterly VAT tracking and compliance reports</p>
                </div>
                <div className="flex items-center space-x-2">
                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                        className={`border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                            isDarkMode 
                                ? 'bg-gray-700 border-gray-600 text-white' 
                                : 'bg-white border-gray-300 text-gray-800'
                        }`}
                    >
                        {availableYears.map(year => (
                            <option 
                                key={year} 
                                value={year}
                                className={isDarkMode ? 'bg-gray-700 text-white' : 'bg-white text-gray-800'}
                            >
                                {year}
                            </option>
                        ))}
                    </select>
                    <button
                        onClick={handleExport}
                        className="bg-green-500 text-white px-3 py-1.5 text-sm rounded-lg hover:bg-green-600 transition-colors flex items-center"
                    >
                        <Download size={14} className="mr-1" />
                        Export
                    </button>
                </div>
            </div>

            {/* Annual Summary Card */}
            <div className={`rounded-xl shadow-lg border p-4 mb-4 ${
                isDarkMode 
                    ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                    : 'bg-white/80 backdrop-blur-sm border-white/20'
            }`}>
                <h2 className="text-base font-bold mb-3 flex items-center">
                    <Calendar className="mr-2 text-blue-600" size={16} />
                    Annual VAT Summary - {selectedYear}
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-2">
                    <div className={`rounded-md p-2 border ${
                        isDarkMode 
                            ? 'bg-gradient-to-br from-indigo-900/50 to-indigo-800/50 border-indigo-700/50' 
                            : 'bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200'
                    }`}>
                        <p className={`text-xs mb-1 ${isDarkMode ? 'text-indigo-200' : 'text-gray-600'}`}>Variations</p>
                        <p className={`text-sm font-bold ${isDarkMode ? 'text-indigo-100' : 'text-indigo-600'}`}>
                            <FontCurrency amount={annualTotals.variationVAT} />
                        </p>
                    </div>
                    <div className={`rounded-md p-2 border ${
                        isDarkMode 
                            ? 'bg-gradient-to-br from-cyan-900/50 to-cyan-800/50 border-cyan-700/50' 
                            : 'bg-gradient-to-br from-cyan-50 to-cyan-100 border-cyan-200'
                    }`}>
                        <p className={`text-xs mb-1 ${isDarkMode ? 'text-cyan-200' : 'text-gray-600'}`}>Payments</p>
                        <p className={`text-sm font-bold ${isDarkMode ? 'text-cyan-100' : 'text-cyan-600'}`}>
                            <FontCurrency amount={annualTotals.paymentReceiptVAT} />
                        </p>
                    </div>
                    <div className={`rounded-md p-2 border ${
                        isDarkMode 
                            ? 'bg-gradient-to-br from-purple-900/50 to-purple-800/50 border-purple-700/50' 
                            : 'bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200'
                    }`}>
                        <p className={`text-xs mb-1 ${isDarkMode ? 'text-purple-200' : 'text-gray-600'}`}>Subcontractors</p>
                        <p className={`text-sm font-bold ${isDarkMode ? 'text-purple-100' : 'text-purple-600'}`}>
                            <FontCurrency amount={annualTotals.subcontractorVAT} />
                        </p>
                    </div>
                    <div className={`rounded-md p-2 border ${
                        isDarkMode 
                            ? 'bg-gradient-to-br from-orange-900/50 to-orange-800/50 border-orange-700/50' 
                            : 'bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200'
                    }`}>
                        <p className={`text-xs mb-1 ${isDarkMode ? 'text-orange-200' : 'text-gray-600'}`}>Purchases</p>
                        <p className={`text-sm font-bold ${isDarkMode ? 'text-orange-100' : 'text-orange-600'}`}>
                            <FontCurrency amount={annualTotals.purchaseVAT} />
                        </p>
                    </div>
                    <div className={`rounded-md p-2 border ${
                        isDarkMode 
                            ? 'bg-gradient-to-br from-red-900/50 to-red-800/50 border-red-700/50' 
                            : 'bg-gradient-to-br from-red-50 to-red-100 border-red-200'
                    }`}>
                        <p className={`text-xs mb-1 ${isDarkMode ? 'text-red-200' : 'text-gray-600'}`}>Expenses</p>
                        <p className={`text-sm font-bold ${isDarkMode ? 'text-red-100' : 'text-red-600'}`}>
                            <FontCurrency amount={annualTotals.expenseVAT} />
                        </p>
                    </div>
                    <div className={`rounded-md p-2 border ${
                        isDarkMode 
                            ? 'bg-gradient-to-br from-green-900/50 to-green-800/50 border-green-700/50' 
                            : 'bg-gradient-to-br from-green-50 to-green-100 border-green-200'
                    }`}>
                        <p className={`text-xs mb-1 ${isDarkMode ? 'text-green-200' : 'text-gray-600'}`}>Cash Clearance</p>
                        <p className={`text-sm font-bold ${isDarkMode ? 'text-green-100' : 'text-green-600'}`}>
                            <FontCurrency amount={annualTotals.cashClearanceVAT} />
                        </p>
                    </div>
                    <div className={`rounded-lg p-3 border ${
                        isDarkMode 
                            ? 'bg-gradient-to-br from-blue-900/50 to-blue-800/50 border-blue-700/50' 
                            : 'bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200'
                    }`}>
                        <p className={`text-xs mb-1 ${isDarkMode ? 'text-blue-200' : 'text-gray-600'}`}>Net VAT</p>
                        <p className={`text-lg font-bold ${
                            annualTotals.total < 0 
                                ? isDarkMode ? 'text-blue-400' : 'text-blue-600' 
                                : annualTotals.total > 0
                                    ? isDarkMode ? 'text-red-400' : 'text-red-600'
                                    : isDarkMode ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                            <FontCurrency amount={annualTotals.total} />
                        </p>
                        <p className={`text-xs mt-1 ${
                            annualTotals.total < 0 
                                ? isDarkMode ? 'text-blue-300' : 'text-blue-500' 
                                : annualTotals.total > 0
                                    ? isDarkMode ? 'text-red-300' : 'text-red-500'
                                    : isDarkMode ? 'text-gray-300' : 'text-gray-500'
                        }`}>
                            {annualTotals.total < 0 ? 'Reclaimable' : annualTotals.total > 0 ? 'Payable' : 'Balanced'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Quarterly Breakdown */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                {quarterlyVATData.map((qData) => (
                    <div
                        key={qData.quarter}
                        className={`rounded-xl shadow-md border p-3 cursor-pointer transition-all duration-300 hover:scale-105 ${
                            selectedQuarter === qData.quarter
                                ? isDarkMode 
                                    ? 'border-blue-500 ring-1 ring-blue-900/50' 
                                    : 'border-blue-500 ring-1 ring-blue-200'
                                : isDarkMode 
                                    ? 'border-gray-700 hover:border-blue-400' 
                                    : 'border-white/20 hover:border-blue-300'
                        } ${
                            isDarkMode ? 'bg-gray-800' : 'bg-white'
                        }`}
                        onClick={() => setSelectedQuarter(selectedQuarter === qData.quarter ? 'all' : qData.quarter)}
                    >
                        <div className="flex items-center justify-between mb-2">
                            <h3 className={`text-sm font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>{qData.label}</h3>
                            <TrendingUp className={isDarkMode ? 'text-blue-400' : 'text-blue-600'} size={16} />
                        </div>
                        
                        <div className="space-y-1 mb-2">
                            <div className="flex justify-between text-xs">
                                <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Variations:</span>
                                <span className={`font-semibold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-600'}`}>
                                    <FontCurrency amount={qData.variationVAT} />
                                </span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Payments:</span>
                                <span className={`font-semibold ${isDarkMode ? 'text-cyan-300' : 'text-cyan-600'}`}>
                                    <FontCurrency amount={qData.paymentReceiptVAT} />
                                </span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Subcontractors:</span>
                                <span className={`font-semibold ${isDarkMode ? 'text-purple-300' : 'text-purple-600'}`}>
                                    <FontCurrency amount={qData.subcontractorVAT} />
                                </span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Purchases:</span>
                                <span className={`font-semibold ${isDarkMode ? 'text-orange-300' : 'text-orange-600'}`}>
                                    <FontCurrency amount={qData.purchaseVAT} />
                                </span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Expenses:</span>
                                <span className={`font-semibold ${isDarkMode ? 'text-red-300' : 'text-red-600'}`}>
                                    <FontCurrency amount={qData.expenseVAT} />
                                </span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Cash Clearance:</span>
                                <span className={`font-semibold ${isDarkMode ? 'text-green-300' : 'text-green-600'}`}>
                                    <FontCurrency amount={qData.cashClearanceVAT} />
                                </span>
                            </div>
                        </div>

                        <div className={`border-t pt-2 ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                            <div className="flex justify-between items-center">
                                <span className={`text-xs font-semibold ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>Net VAT:</span>
                                <span className={`text-sm font-bold ${
                                    qData.total < 0 
                                        ? isDarkMode ? 'text-blue-400' : 'text-blue-600' 
                                        : qData.total > 0
                                            ? isDarkMode ? 'text-red-400' : 'text-red-600'
                                            : isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                }`}>
                                    <FontCurrency amount={qData.total} />
                                </span>
                            </div>
                            <div className={`text-xs mt-1 text-right ${
                                qData.total < 0 
                                    ? isDarkMode ? 'text-blue-300' : 'text-blue-500' 
                                    : qData.total > 0
                                        ? isDarkMode ? 'text-red-300' : 'text-red-500'
                                        : isDarkMode ? 'text-gray-300' : 'text-gray-500'
                            }`}>
                                {qData.total < 0 ? 'Reclaimable' : qData.total > 0 ? 'Payable' : 'Balanced'}
                            </div>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handlePayQuarterVAT(qData.quarter, qData.total);
                                }}
                                disabled={vatPayingQuarter === qData.quarter || hasQuarterVatPayment(qData.quarter)}
                                className={`mt-2 w-full rounded-md px-2 py-1 text-xs font-semibold transition ${
                                    hasQuarterVatPayment(qData.quarter)
                                        ? isDarkMode
                                            ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        : isDarkMode
                                            ? 'bg-green-700 hover:bg-green-600 text-white'
                                            : 'bg-green-600 hover:bg-green-700 text-white'
                                }`}
                            >
                                {hasQuarterVatPayment(qData.quarter)
                                    ? 'VAT Paid'
                                    : vatPayingQuarter === qData.quarter
                                        ? 'Paying VAT...'
                                        : `Pay VAT - Q${qData.quarter}`}
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {vatPaymentMessage && (
                <div
                    className={`mb-4 rounded-lg border px-3 py-2 text-sm ${
                        vatPaymentMessage.type === 'success'
                            ? isDarkMode
                                ? 'bg-green-900/40 border-green-700 text-green-200'
                                : 'bg-green-50 border-green-200 text-green-700'
                            : isDarkMode
                                ? 'bg-red-900/40 border-red-700 text-red-200'
                                : 'bg-red-50 border-red-200 text-red-700'
                    }`}
                >
                    {vatPaymentMessage.text}
                </div>
            )}

            {/* Detailed Transactions Table */}
            {selectedQuarter !== 'all' && (
                <div className={`rounded-xl shadow-lg border p-4 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <h2 className={`text-base font-bold mb-3 flex items-center ${
                        isDarkMode ? 'text-gray-100' : 'text-gray-800'
                    }`}>
                        <Receipt className="mr-2 text-blue-600" size={16} />
                        {getQuarterLabel(selectedQuarter as number)} - Detailed Transactions
                    </h2>

                    {quarterTransactions.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className={isDarkMode ? 'bg-gray-700 border-b border-gray-600' : 'bg-gray-50 border-b border-gray-200'}>
                                    <tr>
                                        <th className={`px-3 py-2 text-right text-xs font-medium uppercase ${
                                            isDarkMode ? 'text-gray-300' : 'text-gray-500'
                                        }`}>S.No</th>
                                        <th className={`px-3 py-2 text-right text-xs font-medium uppercase ${
                                            isDarkMode ? 'text-gray-300' : 'text-gray-500'
                                        }`}>Date</th>
                                        <th className={`px-3 py-2 text-right text-xs font-medium uppercase ${
                                            isDarkMode ? 'text-gray-300' : 'text-gray-500'
                                        }`}>Type</th>
                                        <th className={`px-3 py-2 text-right text-xs font-medium uppercase ${
                                            isDarkMode ? 'text-gray-300' : 'text-gray-500'
                                        }`}>Description</th>
                                        <th className={`px-3 py-2 text-right text-xs font-medium uppercase ${
                                            isDarkMode ? 'text-gray-300' : 'text-gray-500'
                                        }`}>Base Amount</th>
                                        <th className={`px-3 py-2 text-right text-xs font-medium uppercase ${
                                            isDarkMode ? 'text-gray-300' : 'text-gray-500'
                                        }`}>VAT (15%)</th>
                                        <th className={`px-3 py-2 text-right text-xs font-medium uppercase ${
                                            isDarkMode ? 'text-gray-300' : 'text-gray-500'
                                        }`}>VAT Type</th>
                                        <th className={`px-3 py-2 text-right text-xs font-medium uppercase ${
                                            isDarkMode ? 'text-gray-300' : 'text-gray-500'
                                        }`}>Total</th>
                                    </tr>
                                </thead>
                                <tbody className={isDarkMode ? 'divide-y divide-gray-700' : 'divide-y divide-gray-200'}>
                                    {quarterTransactions.map((transaction, index) => (
                                        <tr 
                                            key={index} 
                                            className={isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}
                                        >
                                            <td className={`px-3 py-2 whitespace-nowrap text-right text-xs ${
                                                isDarkMode ? 'text-gray-200' : 'text-gray-900'
                                            }`}>
                                                {index + 1}
                                            </td>
                                            <td className={`px-3 py-2 whitespace-nowrap text-right text-xs ${
                                                isDarkMode ? 'text-gray-200' : 'text-gray-900'
                                            }`}>
                                                {formatDate(transaction.date)}
                                            </td>
                                            <td className="px-3 py-2 whitespace-nowrap text-right">
                                                <span className={`px-1.5 py-0.5 rounded-full text-xs font-semibold ${
                                                    transaction.type === 'Project Budget' 
                                                        ? isDarkMode ? 'bg-blue-900/50 text-blue-200' : 'bg-blue-100 text-blue-800' :
                                                    transaction.type === 'Variation' 
                                                        ? isDarkMode ? 'bg-indigo-900/50 text-indigo-200' : 'bg-indigo-100 text-indigo-800' :
                                                    transaction.type === 'Payment Receipt' 
                                                        ? isDarkMode ? 'bg-cyan-900/50 text-cyan-200' : 'bg-cyan-100 text-cyan-800' :
                                                    transaction.type === 'Subcontractor' 
                                                        ? isDarkMode ? 'bg-purple-900/50 text-purple-200' : 'bg-purple-100 text-purple-800' :
                                                    transaction.type === 'Purchase' 
                                                        ? isDarkMode ? 'bg-orange-900/50 text-orange-200' : 'bg-orange-100 text-orange-800' :
                                                    transaction.type === 'General Expenses' 
                                                        ? isDarkMode ? 'bg-red-900/50 text-red-200' : 'bg-red-100 text-red-800' :
                                                    transaction.type === 'Cash Clearance' 
                                                        ? isDarkMode ? 'bg-green-900/50 text-green-200' : 'bg-green-100 text-green-800' :
                                                    isDarkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-100 text-gray-800'
                                                }`}>
                                                    {transaction.type}
                                                </span>
                                            </td>
                                            <td className={`px-3 py-2 text-right text-xs ${
                                                isDarkMode ? 'text-gray-200' : 'text-gray-900'
                                            }`}>
                                                {transaction.description}
                                            </td>
                                            <td className={`px-3 py-2 whitespace-nowrap text-right text-xs font-medium ${
                                                isDarkMode ? 'text-gray-200' : 'text-gray-900'
                                            }`}>
                                                <FontCurrency amount={transaction.baseAmount} />
                                            </td>
                                            <td className={`px-3 py-2 whitespace-nowrap text-right text-xs font-medium ${
                                                isDarkMode ? 'text-gray-200' : 'text-gray-900'
                                            }`}>
                                                <FontCurrency amount={transaction.vatAmount} />
                                            </td>
                                            <td className="px-3 py-2 whitespace-nowrap text-right">
                                                <span className={`px-1.5 py-0.5 rounded-full text-xs font-semibold ${
                                                    transaction.vatType === 'output'
                                                        ? isDarkMode ? 'bg-red-900/50 text-red-200' : 'bg-red-100 text-red-800' :
                                                    transaction.vatType === 'input'
                                                        ? isDarkMode ? 'bg-blue-900/50 text-blue-200' : 'bg-blue-100 text-blue-800' :
                                                    isDarkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-100 text-gray-800'
                                                }`}>
                                                    {transaction.vatType === 'output' ? 'Output' : 'Input'}
                                                </span>
                                            </td>
                                            <td className={`px-3 py-2 whitespace-nowrap text-right text-xs font-medium ${
                                                isDarkMode ? 'text-gray-200' : 'text-gray-900'
                                            }`}>
                                                <FontCurrency amount={transaction.totalAmount} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <Receipt size={32} className="mx-auto text-gray-400 mb-2" />
                            <p className="text-gray-500 text-sm">No VAT transactions found for this quarter</p>
                        </div>
                    )}
                </div>
            )}

            {/* Info Box */}
            <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                    <strong>â„¹ Note:</strong> This report shows VAT amounts from all transactions where VAT was enabled. 
                    Click on a quarter card to view detailed transactions for that period.
                </p>
            </div>
        </div>
    );
};

export default VATReports;

