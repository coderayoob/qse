import React, { useState, useMemo } from 'react';
import {
    TrendingUp,
    TrendingDown,
    Users,
    Briefcase,
    ArrowRight,
    Building,
    CreditCard,
    ChevronDown,
    ChevronUp,
    FileText,
    Sun,
    Moon,
    Printer
} from 'lucide-react';
import { Project, Variation, Staff, StaffSalary, PettyCashEntry, LabourPayment, Purchase, CompanyExpense, Subcontractor, SubcontractorPayment, AMCContract, Vendor } from '../types';
import { FontCurrency } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';
import { calculateVAT } from '../utils/vat';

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

interface PurchaseOrderDashboardItem {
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

interface PurchaseExpenseEntry {
    id: string;
    projectId: string;
    supplier: string;
    itemName: string;
    totalPrice: number;
    includeVAT: boolean;
    vatAmount: number;
    status: string;
    date: string;
    orderDate: string;
    sourceType: 'purchase' | 'purchase-order';
}

// Define DashboardProps interface
interface DashboardProps {
    onNavigate?: (page: string) => void;
    isDarkMode?: boolean;
    toggleDarkMode?: () => void;
    onPrintPreview?: () => void;
}

// Helper function to format date as dd/mm/yyyy
const formatDate = (dateString?: string): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString; // Return original if invalid date
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
};

type TimePeriod = 'monthly' | 'quarterly' | 'yearly';

// Enhanced StatCard with gradients and animations
const StatCard: React.FC<{
    title: string;
    value: number; // Change from string to number
    icon: React.ReactElement;
    trend?: string;
    trendValue?: string;
    gradient: string;
    delay?: number;
    onClick?: () => void;
    isDarkMode?: boolean;
    showCurrency?: boolean; // Add prop to control currency display
}> = ({ title, value, icon, trend, trendValue, gradient, delay = 0, onClick, isDarkMode = false, showCurrency = true }) => {
    const [isClicked, setIsClicked] = useState(false);

    const handleClick = () => {
        if (onClick) {
            setIsClicked(true);
            setTimeout(() => setIsClicked(false), 300);
            onClick();
        }
    };

    return (
        <div
            className={`rounded-2xl shadow-xl border p-6 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 hover:scale-105 ${
                isDarkMode 
                    ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                    : 'bg-white/80 backdrop-blur-sm border-white/20'
            } ${
                onClick ? 'cursor-pointer' : ''
            } ${isClicked ? 'scale-95' : ''}`}
            style={{
                animationDelay: `${delay}ms`,
                animation: 'fadeInUp 0.6s ease-out forwards'
            }}
            onClick={handleClick}
        >
            <div className="flex items-center justify-between">
                <div className="flex-1">
                    <p className={`text-sm font-semibold mb-3 ${
                        isDarkMode ? 'text-gray-400' : 'text-gray-600'
                    }`}>{title}</p>
                    <p className={`text-3xl font-bold mb-3 ${
                        isDarkMode 
                            ? 'bg-gradient-to-r from-gray-100 to-gray-300 bg-clip-text text-transparent'
                            : 'bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent'
                    }`}>
                        {showCurrency ? <FontCurrency amount={value} /> : <span>{value}</span>}
                    </p>
                    {trend && trendValue && (
                        <div className={`flex items-center text-sm font-semibold ${trend === 'up' ? 'text-green-600' : 'text-red-600'
                            }`}>
                            {trend === 'up' ?
                                <TrendingUp size={16} className="mr-1" /> :
                                <TrendingDown size={16} className="mr-1" />
                            }
                            <span>{trendValue}</span>
                            <span className="ml-2 text-xs text-gray-500">vs last month</span>
                        </div>
                    )}
                </div>
                <div className={`p-4 rounded-2xl bg-gradient-to-br ${gradient} shadow-lg`}>
                    {React.cloneElement(icon, { className: "text-white", size: 28 })}
                </div>
            </div>
        </div>
    );
};

// Quick Action Cards
const QuickActionCard: React.FC<{
    title: string;
    description: string;
    icon: React.ReactElement;
    color: string;
    onClick: () => void;
    isDarkMode?: boolean;
}> = ({ title, description, icon, color, onClick, isDarkMode = false }) => (
    <button
        onClick={onClick}
        className={`rounded-2xl shadow-lg border p-6 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 group text-left w-full ${
            isDarkMode 
                ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                : 'bg-white/80 backdrop-blur-sm border-white/20'
        }`}
    >
        <div className="flex items-start justify-between mb-4">
            <div className={`p-3 rounded-xl ${color} shadow-md`}>
                {React.cloneElement(icon, { className: "text-white", size: 24 })}
            </div>
            <ArrowRight size={18} className={`transition-all duration-300 transform group-hover:translate-x-1 ${
                isDarkMode ? 'text-gray-500 group-hover:text-blue-400' : 'text-gray-400 group-hover:text-blue-600'
            }`} />
        </div>
        <h3 className={`font-bold mb-2 text-lg ${
            isDarkMode ? 'text-gray-100' : 'text-gray-900'
        }`}>{title}</h3>
        <p className={`text-sm leading-relaxed ${
            isDarkMode ? 'text-gray-400' : 'text-gray-600'
        }`}>{description}</p>
    </button>
);

// Project Progress Bar
const ProjectProgress: React.FC<{ project: Project; onViewProject?: () => void; isDarkMode?: boolean }> = ({ project, onViewProject, isDarkMode = false }) => {
    const progress = (project.totalReceived / project.budget) * 100;
    const daysLeft = Math.ceil((new Date(project.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

    return (
        <div
            className={`rounded-2xl p-5 border ${
                isDarkMode 
                    ? 'bg-gradient-to-br from-gray-800 to-gray-700 border-gray-600/50' 
                    : 'bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-200/50'
            } ${
                onViewProject ? 'hover:shadow-lg transition-all duration-300 cursor-pointer' : ''
            }`}
            onClick={onViewProject}
        >
            <div className="flex justify-between items-start mb-4">
                <h4 className={`font-semibold ${
                    isDarkMode ? 'text-gray-100' : 'text-gray-900'
                }`}>{project.name}</h4>
                <span className={`text-sm font-medium ${
                    isDarkMode ? 'text-blue-400' : 'text-blue-600'
                }`}>{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 mb-3">
                <div
                    className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-1000 ease-out"
                    style={{ width: `${progress}%` }}
                ></div>
            </div>
            <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>
                    <FontCurrency amount={project.totalReceived} />
                </span>
                <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>
                    <FontCurrency amount={project.budget} />
                </span>
            </div>
            <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-200/50">
                <span className={`text-sm ${
                    isDarkMode ? 'text-gray-400' : 'text-gray-600'
                }`}>{project.clientId}</span>
                <span className={`text-xs px-3 py-1 rounded-full ${daysLeft > 30 ? 'bg-green-100 text-green-800' :
                    daysLeft > 7 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                    }`}>
                    {daysLeft > 0 ? `${daysLeft} days left` : 'Completed'}
                </span>
            </div>
        </div>
    );
};

// Simple Chart Component (keep the same)
const SimpleBarChart: React.FC<{ 
    data: { period: string; income: number; expenses: number; profit: number }[];
    onMonthClick?: (index: number) => void;
}> = ({ data, onMonthClick }) => {
    const maxValue = Math.max(...data.map(d => Math.max(d.income, d.expenses)));

    return (
        <div className="space-y-4">
            {data.map((item, index) => (
                <div 
                    key={item.period} 
                    className="flex items-center space-x-4"
                    onClick={() => onMonthClick?.(index)}
                    style={{ cursor: onMonthClick ? 'pointer' : 'default' }}
                >
                    <span className="text-sm font-medium text-gray-600 w-14">{item.period}</span>
                    <div className="flex-1 space-y-2">
                        <div className="flex items-center">
                            <div
                                className="bg-gradient-to-r from-green-500 to-green-600 rounded-l-full h-7 transition-all duration-1000 ease-out"
                                style={{ width: `${(item.income / maxValue) * 100}%` }}
                            ></div>
                            <span className="text-sm font-medium text-green-700 ml-3 min-w-24">
                                <FontCurrency amount={item.income} />
                            </span>
                        </div>
                        <div className="flex items-center">
                            <div
                                className="bg-gradient-to-r from-red-500 to-red-600 rounded-l-full h-7 transition-all duration-1000 ease-out delay-300"
                                style={{ width: `${(item.expenses / maxValue) * 100}%` }}
                            ></div>
                            <span className="text-sm font-medium text-red-700 ml-3 min-w-24">
                                <FontCurrency amount={item.expenses} />
                            </span>
                        </div>
                        <div className="flex items-center pt-2">
                            <div
                                className={`rounded-l-full h-5 transition-all duration-1000 ease-out ${item.profit >= 0 ? 'bg-green-400' : 'bg-red-400'}`}
                                style={{ width: '100%' }}
                            ></div>
                            <span className={`text-sm font-medium ml-3 min-w-24 ${item.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {item.profit >= 0 ? 'Profit: ' : 'Loss: '}
                                <FontCurrency amount={Math.abs(item.profit)} />
                            </span>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

const Dashboard: React.FC<DashboardProps> = ({
    onNavigate,
    isDarkMode = false,
    toggleDarkMode,
    onPrintPreview
}) => {
    const { projects, subcontractors, salaries: staffSalaries, pettyCashRecords: pettyCash, labourPayments, purchases, amcContracts = [], expenses: companyExpenses, shareholders, staffList } = useAppContext();
    const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderDashboardItem[]>([]);
    const [timePeriod, setTimePeriod] = useState<TimePeriod>('monthly');
    const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
    const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
    const [isProjectsExpanded, setIsProjectsExpanded] = useState<boolean>(true);
    const [isExpensesExpanded, setIsExpensesExpanded] = useState<boolean>(true);
    // Add separate state variables for individual control
    const [isYearWiseFinancialExpanded, setIsYearWiseFinancialExpanded] = useState<boolean>(true);
    const [isChartFinancialExpanded, setIsChartFinancialExpanded] = useState<boolean>(true);
    const [isYearWiseProjectExpanded, setIsYearWiseProjectExpanded] = useState<boolean>(true);
    
    // Date range state for custom date selection
    const [useCustomDateRange, setUseCustomDateRange] = useState<boolean>(false);
    const [startDate, setStartDate] = useState<string>(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);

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

    // Define years array for financial data
    const years = useMemo(() => {
        const currentYear = new Date().getFullYear();
        return Array.from({ length: 5 }, (_, i) => currentYear - i);
    }, []);
    
    // Helper function to check if a date is within the custom date range
    const isDateInRange = (dateString: string): boolean => {
        if (!useCustomDateRange || !startDate || !endDate) return true;
        const date = new Date(dateString);
        const start = new Date(startDate);
        const end = new Date(endDate);
        // Set time to beginning of day for comparison
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        return date >= start && date <= end;
    };

    const deliveredPurchaseOrders = useMemo(() =>
        (purchaseOrders || []).filter((order) => String(order.status || '').toLowerCase() === 'delivered'),
    [purchaseOrders]);

    const allPurchaseExpenses = useMemo<PurchaseExpenseEntry[]>(() => {
        const standardPurchases = (purchases || []).map((purchase) => ({
            id: String(purchase.id),
            projectId: String(purchase.projectId || ''),
            supplier: String(purchase.supplier || ''),
            itemName: String(purchase.itemName || ''),
            totalPrice: Number(purchase.totalPrice || 0),
            includeVAT: Boolean(purchase.includeVAT),
            vatAmount: Number(purchase.vatAmount || 0),
            status: String(purchase.status || ''),
            date: String(purchase.date || purchase.orderDate || ''),
            orderDate: String(purchase.orderDate || purchase.date || ''),
            sourceType: 'purchase' as const
        }));

        const orderPurchases = deliveredPurchaseOrders.map((order) => ({
            id: `po-${order.id}`,
            projectId: String(order.projectId || ''),
            supplier: String(order.supplierName || ''),
            itemName: String(order.orderNo || 'Purchase Order'),
            totalPrice: Number(order.netTotal || order.subtotal || 0),
            includeVAT: Number(order.vatTotal || 0) > 0,
            vatAmount: Number(order.vatTotal || 0),
            status: 'delivered',
            date: String(order.orderDate || ''),
            orderDate: String(order.orderDate || ''),
            sourceType: 'purchase-order' as const
        }));

        return [...standardPurchases, ...orderPurchases];
    }, [purchases, deliveredPurchaseOrders]);

    // Calculate all financial data with VAT support (VAT-inclusive calculation)
    // Calculate total project budget (with approved variations)
    const dashboardTotalIncome = useMemo(() =>
        (projects || []).reduce((sum: number, project: Project) => {
            // Start with the base budget
            let projectTotal = project.budget;
            
            // Add approved variations
            (project.variations || [])
                .filter(variation => variation.status === 'approved')
                .forEach((variation: Variation) => {
                    if (variation.type === 'additional') {
                        projectTotal += variation.amount;
                    } else if (variation.type === 'reduction') {
                        projectTotal -= variation.amount;
                    }
                });
            
            // If VAT is included, the budget IS the total (no need to add VAT)
            return sum + projectTotal;
        }, 0), [projects]
    );



    // Calculate total AMC amount received
    const totalAMCAmountReceived = useMemo(() =>
        (amcContracts || []).reduce((sum: number, contract: AMCContract) => {
            return sum + (contract.paymentReceived || 0);
        }, 0), [amcContracts]
    );

    // Update total received to include both projects and AMC amounts received
    const totalAmountReceived = useMemo(() =>
        (projects || []).reduce((sum: number, project: Project) => sum + project.totalReceived, 0) + totalAMCAmountReceived, 
        [projects, totalAMCAmountReceived]
    );

    const totalSalaryExpense = useMemo(() =>
        (staffSalaries || []).reduce((sum, salary) => sum + salary.totalAmount, 0), [staffSalaries]
    );

    const totalPettyCashExpense = useMemo(() =>
        (pettyCash || []).reduce((sum: number, entry: PettyCashEntry) => sum + entry.amount, 0), [pettyCash]
    );

    const totalLabourExpense = useMemo(() =>
        (labourPayments || []).reduce((sum: number, payment: LabourPayment) => sum + payment.totalAmount, 0), [labourPayments]
    );

    const totalPurchaseExpense = useMemo(() =>
        allPurchaseExpenses.reduce((sum: number, purchase) => sum + purchase.totalPrice, 0), [allPurchaseExpenses]
    );

    // Calculate general purchases (not allocated to a specific project) as company expenses
    const totalGeneralPurchaseExpense = useMemo(() =>
        allPurchaseExpenses
            .filter(purchase => !purchase.projectId || purchase.projectId === '')
            .reduce((sum: number, purchase) => sum + purchase.totalPrice, 0), [allPurchaseExpenses]
    );

    // Calculate net VAT from all sources
    const netVAT = useMemo(() => {
        const isVatPaymentCategory = (category: string | undefined) => {
            const normalized = String(category || '')
                .trim()
                .toLowerCase()
                .replace(/_/g, '-')
                .replace(/\s+/g, '-');
            return normalized === 'vat-payment' || normalized === 'vatpayment';
        };

        const vatPaymentsTotal = (companyExpenses || [])
            .filter(expense => (!expense.projectId || expense.projectId === ''))
            .filter(expense => expense.status === 'approved' && isVatPaymentCategory(expense.category))
            .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

        // Calculate total input VAT (VAT we paid that can be reclaimed)
        const subcontractorVAT = (subcontractors || [])
            .flatMap(s => s.payments || [])
            .filter(payment => payment.includeVAT && payment.status === 'paid')
            .reduce((sum, payment) => sum + calculateVAT(payment.amount, true), 0);

        const purchaseVAT = allPurchaseExpenses
            .filter(purchase => purchase.includeVAT && purchase.status === 'delivered')
            .reduce((sum, purchase) => sum + (purchase.vatAmount || calculateVAT(purchase.totalPrice, true)), 0);

        const expenseVAT = (companyExpenses || [])
            .filter(expense => expense.includeVAT && expense.status === 'approved')
            .reduce((sum, expense) => sum + calculateVAT(expense.amount, true), 0);

        // Calculate total output VAT (VAT we collected from customers)
        const variationVAT = (projects || [])
            .flatMap(p => p.variations || [])
            .filter(v => v.includeVAT && v.status === 'approved')
            .reduce((sum, v) => sum + calculateVAT(v.amount, true), 0);

        const paymentReceiptVAT = (projects || [])
            .flatMap(p => p.paymentReceipts || [])
            .filter(pr => pr.includeVAT)
            .reduce((sum, pr) => sum + calculateVAT(pr.amount, true), 0);

        // Calculate net VAT (Output VAT - Input VAT)
        const outputVAT = variationVAT + paymentReceiptVAT;
        const inputVAT = subcontractorVAT + purchaseVAT + expenseVAT;
        return (outputVAT - inputVAT) - vatPaymentsTotal;
    }, [projects, subcontractors, allPurchaseExpenses, companyExpenses]);



    // Calculate total company expenses (staff salaries + petty cash + general purchases + company expenses)
    const totalCompanyExpensesAll = useMemo(() =>
        totalSalaryExpense + totalPettyCashExpense + totalGeneralPurchaseExpense + (companyExpenses || []).reduce((sum: number, e: CompanyExpense) => sum + e.amount, 0), 
        [totalSalaryExpense, totalPettyCashExpense, totalGeneralPurchaseExpense, companyExpenses]
    );
    
    // Calculate adjusted total by adding net VAT to total company expenses
    const adjustedTotalCompanyExpenses = totalCompanyExpensesAll + netVAT;

    const totalSubcontractorPayments = useMemo(() =>
        (subcontractors || []).reduce((sum: number, sub: Subcontractor) =>
            sum + (sub.payments || []).reduce((paySum: number, payment: SubcontractorPayment) => {
                // If VAT is included, the amount IS already the final amount
                return paySum + payment.amount;
            }, 0), 0
        ), [subcontractors]
    );

    // Calculate total AMC value (contract values + all variations for active contracts only)
    const totalAMCValue = useMemo(() =>
        (amcContracts || [])
            .filter(contract => contract.status === 'active')
            .reduce((sum: number, contract: AMCContract) => {
                // Start with the base contract value
                let contractTotal = contract.contractValue;
                
                // Add all variations (both approved and pending)
                (contract.variations || [])
                    .forEach((variation: Variation) => {
                        if (variation.type === 'additional') {
                            contractTotal += variation.amount;
                        } else if (variation.type === 'reduction') {
                            contractTotal -= variation.amount;
                        }
                    });
                
                return sum + contractTotal;
            }, 0), [amcContracts]
    );

    // Count active AMC contracts
    const activeAMCCount = useMemo(() =>
        (amcContracts || []).filter((contract: AMCContract) => contract.status === 'active').length, [amcContracts]
    );

    // Calculate current month AMC contract values (contract values + all variations for contracts started this month)
    const currentMonthAMCValue = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        
        return (amcContracts || [])
            .filter((contract: AMCContract) => {
                const contractDate = new Date(contract.startDate);
                return contractDate.getMonth() === currentMonth && 
                       contractDate.getFullYear() === currentYear;
            })
            .reduce((sum: number, contract: AMCContract) => {
                // Start with the base contract value
                let contractTotal = contract.contractValue;
                
                // Add all variations (both approved and pending)
                (contract.variations || [])
                    .forEach((variation: Variation) => {
                        if (variation.type === 'additional') {
                            contractTotal += variation.amount;
                        } else if (variation.type === 'reduction') {
                            contractTotal -= variation.amount;
                        }
                    });
                
                return sum + contractTotal;
            }, 0);
    }, [amcContracts]);

    // Calculate previous month AMC contract values (contract values + all variations for contracts started last month)
    const previousMonthAMCValue = useMemo(() => {
        const now = new Date();
        let previousMonth = now.getMonth() - 1;
        let previousYear = now.getFullYear();
        
        if (previousMonth < 0) {
            previousMonth = 11;
            previousYear = previousYear - 1;
        }
        
        return (amcContracts || [])
            .filter((contract: AMCContract) => {
                const contractDate = new Date(contract.startDate);
                return contractDate.getMonth() === previousMonth && 
                       contractDate.getFullYear() === previousYear;
            })
            .reduce((sum: number, contract: AMCContract) => {
                // Start with the base contract value
                let contractTotal = contract.contractValue;
                
                // Add all variations (both approved and pending)
                (contract.variations || [])
                    .forEach((variation: Variation) => {
                        if (variation.type === 'additional') {
                            contractTotal += variation.amount;
                        } else if (variation.type === 'reduction') {
                            contractTotal -= variation.amount;
                        }
                    });
                
                return sum + contractTotal;
            }, 0);
    }, [amcContracts]);

    // Calculate AMC value trend
    const amcValueTrend = useMemo(() => {
        if (previousMonthAMCValue === 0) {
            return { direction: 'up', value: currentMonthAMCValue > 0 ? "+100%" : "+0%" };
        }
        
        const percentageChange = ((currentMonthAMCValue - previousMonthAMCValue) / previousMonthAMCValue) * 100;
        const direction = percentageChange >= 0 ? 'up' : 'down';
        const value = `${percentageChange >= 0 ? '+' : ''}${percentageChange.toFixed(0)}%`;
        
        return { direction, value };
    }, [currentMonthAMCValue, previousMonthAMCValue]);

    const totalExpenses = totalSalaryExpense + totalPettyCashExpense + totalLabourExpense +
        totalPurchaseExpense + 
        totalSubcontractorPayments + (companyExpenses || []).reduce((sum: number, e: CompanyExpense) => sum + e.amount, 0);

    // Calculate total paid dividends to adjust profit
    const totalPaidDividends = (shareholders || []).reduce((sum, shareholder) => {
        return sum + (shareholder.dividends || [])
            .filter(dividend => dividend.status === 'paid')
            .reduce((divSum, dividend) => divSum + dividend.amount, 0);
    }, 0);
    
    const profitLoss = totalAmountReceived - totalExpenses - totalPaidDividends;
    
    // Filtered calculations based on custom date range
    const filteredProjects = useMemo(() => {
        if (!useCustomDateRange) return projects || [];
        return (projects || []).filter(project => 
            isDateInRange(project.startDate) || 
            project.paymentReceipts.some(receipt => isDateInRange(receipt.date)) ||
            project.variations.some(variation => isDateInRange(variation.date))
        );
    }, [projects, useCustomDateRange, startDate, endDate]);
    
    const filteredStaffSalaries = useMemo(() => {
        if (!useCustomDateRange) return staffSalaries || [];
        return (staffSalaries || []).filter(salary => isDateInRange(salary.date));
    }, [staffSalaries, useCustomDateRange, startDate, endDate]);
    
    const filteredPettyCash = useMemo(() => {
        if (!useCustomDateRange) return pettyCash || [];
        return (pettyCash || []).filter(entry => isDateInRange(entry.date));
    }, [pettyCash, useCustomDateRange, startDate, endDate]);
    
    const filteredLabourPayments = useMemo(() => {
        if (!useCustomDateRange) return labourPayments || [];
        return (labourPayments || []).filter(payment => isDateInRange(payment.date));
    }, [labourPayments, useCustomDateRange, startDate, endDate]);
    
    const filteredPurchases = useMemo(() => {
        if (!useCustomDateRange) return allPurchaseExpenses;
        return allPurchaseExpenses.filter(purchase => purchase.date && isDateInRange(purchase.date));
    }, [allPurchaseExpenses, useCustomDateRange, startDate, endDate]);
    
    const filteredSubcontractors = useMemo(() => {
        if (!useCustomDateRange) return subcontractors || [];
        return (subcontractors || []).map(sub => ({
            ...sub,
            payments: (sub.payments || []).filter(payment => payment.date && isDateInRange(payment.date))
        })).filter(sub => sub.payments.length > 0);
    }, [subcontractors, useCustomDateRange, startDate, endDate]);
    
    const filteredCompanyExpenses = useMemo(() => {
        if (!useCustomDateRange) return companyExpenses || [];
        return (companyExpenses || []).filter(expense => isDateInRange(expense.date));
    }, [companyExpenses, useCustomDateRange, startDate, endDate]);
    
    const filteredAMCContracts = useMemo(() => {
        if (!useCustomDateRange) return amcContracts || [];
        return (amcContracts || []).filter(contract => 
            (contract.startDate && isDateInRange(contract.startDate)) || 
            contract.payments?.some(payment => payment.date && isDateInRange(payment.date)) ||
            contract.variations?.some((variation: Variation) => variation.date && isDateInRange(variation.date))
        );
    }, [amcContracts, useCustomDateRange, startDate, endDate]);
    
    const filteredShareholders = useMemo(() => {
        if (!useCustomDateRange) return shareholders || [];
        return (shareholders || []).map(shareholder => ({
            ...shareholder,
            dividends: (shareholder.dividends || []).filter(dividend => isDateInRange(dividend.date))
        })).filter(shareholder => shareholder.dividends.length > 0);
    }, [shareholders, useCustomDateRange, startDate, endDate]);
    
    // Calculate filtered financial data
    const filteredDashboardTotalIncome = useMemo(() =>
        (filteredProjects || []).reduce((sum: number, project: Project) => {
            // Start with the base budget
            let projectTotal = project.budget;
            
            // Add approved variations
            (project.variations || [])
                .filter(variation => variation.status === 'approved')
                .forEach((variation: Variation) => {
                    if (variation.type === 'additional') {
                        projectTotal += variation.amount;
                    } else if (variation.type === 'reduction') {
                        projectTotal -= variation.amount;
                    }
                });
            
            // If VAT is included, the budget IS the total (no need to add VAT)
            return sum + projectTotal;
        }, 0), [filteredProjects]
    );
    
    const filteredTotalAMCAmountReceived = useMemo(() =>
        (filteredAMCContracts || []).reduce((sum: number, contract: AMCContract) => {
            return sum + (contract.paymentReceived || 0);
        }, 0), [filteredAMCContracts]
    );
    
    const filteredTotalAmountReceived = useMemo(() =>
        (filteredProjects || []).reduce((sum: number, project: Project) => sum + project.totalReceived, 0) + filteredTotalAMCAmountReceived, 
        [filteredProjects, filteredTotalAMCAmountReceived]
    );
    
    const filteredTotalSalaryExpense = useMemo(() =>
        (filteredStaffSalaries || []).reduce((sum, salary) => sum + salary.totalAmount, 0), [filteredStaffSalaries]
    );
    
    const filteredTotalPettyCashExpense = useMemo(() =>
        (filteredPettyCash || []).reduce((sum: number, entry: PettyCashEntry) => sum + entry.amount, 0), [filteredPettyCash]
    );
    
    const filteredTotalLabourExpense = useMemo(() =>
        (filteredLabourPayments || []).reduce((sum: number, payment: LabourPayment) => sum + payment.totalAmount, 0), [filteredLabourPayments]
    );
    
    const filteredTotalPurchaseExpense = useMemo(() =>
        (filteredPurchases || []).reduce((sum: number, purchase) => sum + purchase.totalPrice, 0), [filteredPurchases]
    );
    
    // Calculate general purchases (not allocated to a specific project) as company expenses
    const filteredTotalGeneralPurchaseExpense = useMemo(() =>
        (filteredPurchases || [])
            .filter(purchase => !purchase.projectId || purchase.projectId === '')
            .reduce((sum: number, purchase) => sum + purchase.totalPrice, 0), [filteredPurchases]
    );
    
    // Calculate net VAT from all sources for filtered data
    const filteredNetVAT = useMemo(() => {
        const isVatPaymentCategory = (category: string | undefined) => {
            const normalized = String(category || '')
                .trim()
                .toLowerCase()
                .replace(/_/g, '-')
                .replace(/\s+/g, '-');
            return normalized === 'vat-payment' || normalized === 'vatpayment';
        };

        const filteredVatPaymentsTotal = (filteredCompanyExpenses || [])
            .filter(expense => (!expense.projectId || expense.projectId === ''))
            .filter(expense => expense.status === 'approved' && isVatPaymentCategory(expense.category))
            .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

        // Calculate total input VAT (VAT we paid that can be reclaimed)
        const subcontractorVAT = (filteredSubcontractors || [])
            .flatMap(s => s.payments || [])
            .filter(payment => payment.includeVAT && payment.status === 'paid')
            .reduce((sum, payment) => sum + calculateVAT(payment.amount, true), 0);
        
        const purchaseVAT = (filteredPurchases || [])
            .filter(purchase => purchase.includeVAT && purchase.status === 'delivered')
            .reduce((sum, purchase) => sum + (purchase.vatAmount || calculateVAT(purchase.totalPrice, true)), 0);
        
        const expenseVAT = (filteredCompanyExpenses || [])
            .filter(expense => expense.includeVAT && expense.status === 'approved')
            .reduce((sum, expense) => sum + calculateVAT(expense.amount, true), 0);
        
        // Calculate total output VAT (VAT we collected from customers)
        const variationVAT = (filteredProjects || [])
            .flatMap(p => p.variations || [])
            .filter(v => v.includeVAT && v.status === 'approved')
            .reduce((sum, v) => sum + calculateVAT(v.amount, true), 0);
        
        const paymentReceiptVAT = (filteredProjects || [])
            .flatMap(p => p.paymentReceipts || [])
            .filter(pr => pr.includeVAT)
            .reduce((sum, pr) => sum + calculateVAT(pr.amount, true), 0);
        
        // Calculate net VAT (Output VAT - Input VAT)
        const outputVAT = variationVAT + paymentReceiptVAT;
        const inputVAT = subcontractorVAT + purchaseVAT + expenseVAT;
        return (outputVAT - inputVAT) - filteredVatPaymentsTotal;
    }, [filteredProjects, filteredSubcontractors, filteredPurchases, filteredCompanyExpenses]);
    
    // Calculate total company expenses (staff salaries + petty cash + general purchases + company expenses)
    const filteredTotalCompanyExpensesAll = useMemo(() =>
        filteredTotalSalaryExpense + filteredTotalPettyCashExpense + filteredTotalGeneralPurchaseExpense + (filteredCompanyExpenses || []).reduce((sum: number, e: CompanyExpense) => sum + e.amount, 0), 
        [filteredTotalSalaryExpense, filteredTotalPettyCashExpense, filteredTotalGeneralPurchaseExpense, filteredCompanyExpenses]
    );
    
    // Calculate adjusted total by adding net VAT to total company expenses
    const filteredAdjustedTotalCompanyExpenses = filteredTotalCompanyExpensesAll + filteredNetVAT;
    
    const filteredTotalSubcontractorPayments = useMemo(() =>
        (filteredSubcontractors || []).reduce((sum: number, sub: Subcontractor) =>
            sum + (sub.payments || []).reduce((paySum: number, payment: SubcontractorPayment) => {
                // If VAT is included, the amount IS already the final amount
                return paySum + payment.amount;
            }, 0), 0
        ), [filteredSubcontractors]
    );
    
    // Calculate total AMC value (contract values + all variations for active contracts only)
    const filteredTotalAMCValue = useMemo(() =>
        (filteredAMCContracts || [])
            .filter(contract => contract.status === 'active')
            .reduce((sum: number, contract: AMCContract) => {
                // Start with the base contract value
                let contractTotal = contract.contractValue;
                
                // Add all variations (both approved and pending)
                (contract.variations || [])
                    .forEach((variation: Variation) => {
                        if (variation.type === 'additional') {
                            contractTotal += variation.amount;
                        } else if (variation.type === 'reduction') {
                            contractTotal -= variation.amount;
                        }
                    });
                
                return sum + contractTotal;
            }, 0), [filteredAMCContracts]
    );
    
    // Calculate total paid dividends to adjust profit
    const filteredTotalPaidDividends = (filteredShareholders || []).reduce((sum, shareholder) => {
        return sum + (shareholder.dividends || [])
            .filter(dividend => dividend.status === 'paid')
            .reduce((divSum, dividend) => divSum + dividend.amount, 0);
    }, 0);
    
    const filteredProfitLoss = filteredTotalAmountReceived - (filteredTotalSalaryExpense + filteredTotalPettyCashExpense + filteredTotalLabourExpense + filteredTotalPurchaseExpense + filteredTotalSubcontractorPayments + (filteredCompanyExpenses || []).reduce((sum: number, e: CompanyExpense) => sum + e.amount, 0)) - filteredTotalPaidDividends;

    // Quick Actions with safe navigation
    const quickActions = [
        {
            title: 'Manage Projects',
            description: 'View and manage construction projects',
            icon: <Building />,
            color: 'bg-blue-500',
            action: () => onNavigate?.('projects')
        },
        {
            title: 'AMC Management',
            description: 'View and manage AMC contracts',
            icon: <FileText />,
            color: 'bg-cyan-500',
            action: () => onNavigate?.('amc')
        },
        {
            title: 'Labour Management',
            description: 'Process worker payments and schedules',
            icon: <Users />,
            color: 'bg-green-500',
            action: () => onNavigate?.('labour-payments')
        },
        {
            title: 'Material Purchases',
            description: 'Track supplies and material orders',
            icon: <Building />,
            color: 'bg-orange-500',
            action: () => onNavigate?.('purchases')
        },
        {
            title: 'Expense Reports',
            description: 'View financial reports and analytics',
            icon: <CreditCard />,
            color: 'bg-purple-500',
            action: () => onNavigate?.('expenses')
        }
    ];

    // Recent transactions for the chart (keep the same)
    const recentTransactions = useMemo(() => {
        const allTransactions = [
            ...(staffSalaries || []),
            ...(pettyCash || []),
            ...(labourPayments || []),
            ...allPurchaseExpenses,
            ...(subcontractors || []).flatMap((s: Subcontractor) => s.payments || []),
            ...(companyExpenses || []) // Add company expenses to recent transactions
        ].filter(item => item.date) // Filter out items without dates
         .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 5);

        return allTransactions;
    }, [staffSalaries, pettyCash, labourPayments, allPurchaseExpenses, subcontractors, companyExpenses]);

    // Time-based data for charts (keep the same)
    const timeBasedData = useMemo(() => {
        const data: { period: string; income: number; expenses: number; profit: number }[] = [];
        const currentYear = selectedYear;

        if (timePeriod === 'monthly') {
            for (let month = 0; month < 12; month++) {
                const monthIncome = (projects || [])
                    .filter(p => new Date(p.startDate).getMonth() === month &&
                        new Date(p.startDate).getFullYear() === currentYear)
                    .reduce((sum, p) => sum + p.totalReceived, 0) +
                    (amcContracts || [])
                    .filter(contract => {
                        const paymentDate = new Date(contract.payments?.[0]?.date || contract.startDate);
                        return paymentDate.getMonth() === month && paymentDate.getFullYear() === currentYear;
                    })
                    .reduce((sum, contract) => sum + (contract.paymentReceived || 0), 0);

                // Calculate monthly expenses from all expense types
                const monthSalaries = (staffSalaries || [])
                    .filter((s: StaffSalary) => new Date(s.date).getMonth() === month &&
                        new Date(s.date).getFullYear() === currentYear)
                    .reduce((sum: number, s: StaffSalary) => sum + s.totalAmount, 0);

                const monthPettyCash = (pettyCash || [])
                    .filter((p: PettyCashEntry) => new Date(p.date).getMonth() === month &&
                        new Date(p.date).getFullYear() === currentYear)
                    .reduce((sum: number, p: PettyCashEntry) => sum + p.amount, 0);

                const monthLabour = (labourPayments || [])
                    .filter((l: LabourPayment) => new Date(l.date).getMonth() === month &&
                        new Date(l.date).getFullYear() === currentYear)
                    .reduce((sum: number, l: LabourPayment) => sum + l.totalAmount, 0);

                const monthPurchases = allPurchaseExpenses
                    .filter((p) => p.date && new Date(p.date).getMonth() === month &&
                        new Date(p.date).getFullYear() === currentYear)
                    .reduce((sum: number, p) => sum + p.totalPrice, 0);

                const monthSubcontractors = (subcontractors || [])
                    .flatMap((s: Subcontractor) => s.payments || [])
                    .filter((p: SubcontractorPayment) => new Date(p.date).getMonth() === month &&
                        new Date(p.date).getFullYear() === currentYear)
                    .reduce((sum: number, p: SubcontractorPayment) => sum + p.amount, 0);

                const monthCompanyExpenses = (companyExpenses || [])
                    .filter((e: CompanyExpense) => {
                        const transactionMonth = new Date(e.date).getMonth();
                        const transactionYear = new Date(e.date).getFullYear();
                        return transactionMonth === month && transactionYear === currentYear;
                    })
                    .reduce((sum: number, e: CompanyExpense) => sum + e.amount, 0);

                const monthExpenses = monthSalaries + monthPettyCash + monthLabour + 
                    monthPurchases + monthSubcontractors + monthCompanyExpenses;
                data.push({
                    period: new Date(currentYear, month).toLocaleDateString('en-US', { month: 'short' }),
                    income: monthIncome,
                    expenses: monthExpenses,
                    profit: monthIncome - monthExpenses
                });
            }
        } else if (timePeriod === 'quarterly') {
            for (let quarter = 0; quarter < 4; quarter++) {
                const startMonth = quarter * 3;
                const endMonth = startMonth + 2;
                
                const quarterIncome = (projects || [])
                    .filter(p => {
                        const projectMonth = new Date(p.startDate).getMonth();
                        const projectYear = new Date(p.startDate).getFullYear();
                        return projectMonth >= startMonth && projectMonth <= endMonth && projectYear === currentYear;
                    })
                    .reduce((sum, p) => sum + p.totalReceived, 0) +
                    (amcContracts || [])
                    .filter(contract => {
                        const paymentDate = new Date(contract.payments?.[0]?.date || contract.startDate);
                        const paymentMonth = paymentDate.getMonth();
                        const paymentYear = paymentDate.getFullYear();
                        return paymentMonth >= startMonth && paymentMonth <= endMonth && paymentYear === currentYear;
                    })
                    .reduce((sum, contract) => sum + (contract.paymentReceived || 0), 0);
                // Calculate quarterly expenses from all expense types
                const quarterSalaries = (staffSalaries || [])
                    .filter((s: StaffSalary) => {
                        const transactionMonth = new Date(s.date).getMonth();
                        const transactionYear = new Date(s.date).getFullYear();
                        return transactionMonth >= startMonth && transactionMonth <= endMonth && transactionYear === currentYear;
                    })
                    .reduce((sum: number, s: StaffSalary) => sum + s.totalAmount, 0);

                const quarterPettyCash = (pettyCash || [])
                    .filter((p: PettyCashEntry) => {
                        const transactionMonth = new Date(p.date).getMonth();
                        const transactionYear = new Date(p.date).getFullYear();
                        return transactionMonth >= startMonth && transactionMonth <= endMonth && transactionYear === currentYear;
                    })
                    .reduce((sum: number, p: PettyCashEntry) => sum + p.amount, 0);

                const quarterLabour = (labourPayments || [])
                    .filter((l: LabourPayment) => {
                        const transactionMonth = new Date(l.date).getMonth();
                        const transactionYear = new Date(l.date).getFullYear();
                        return transactionMonth >= startMonth && transactionMonth <= endMonth && transactionYear === currentYear;
                    })
                    .reduce((sum: number, l: LabourPayment) => sum + l.totalAmount, 0);

                const quarterPurchases = allPurchaseExpenses
                    .filter((p) => {
                        if (!p.date) return false;
                        const transactionMonth = new Date(p.date).getMonth();
                        const transactionYear = new Date(p.date).getFullYear();
                        return transactionMonth >= startMonth && transactionMonth <= endMonth && transactionYear === currentYear;
                    })
                    .reduce((sum: number, p) => sum + p.totalPrice, 0);

                const quarterSubcontractors = (subcontractors || [])
                    .flatMap((s: Subcontractor) => s.payments || [])
                    .filter((p: SubcontractorPayment) => {
                        const transactionMonth = new Date(p.date).getMonth();
                        const transactionYear = new Date(p.date).getFullYear();
                        return transactionMonth >= startMonth && transactionMonth <= endMonth && transactionYear === currentYear;
                    })
                    .reduce((sum: number, p: SubcontractorPayment) => sum + p.amount, 0);

                const quarterCompanyExpenses = (companyExpenses || [])
                    .filter((e: CompanyExpense) => {
                        const transactionMonth = new Date(e.date).getMonth();
                        const transactionYear = new Date(e.date).getFullYear();
                        return transactionMonth >= startMonth && transactionMonth <= endMonth && transactionYear === currentYear;
                    })
                    .reduce((sum, e: CompanyExpense) => sum + e.amount, 0);

                const quarterExpenses = quarterSalaries + quarterPettyCash + quarterLabour + 
                    quarterPurchases + quarterSubcontractors + quarterCompanyExpenses;
                
                // Calculate net VAT for the quarter
                // Calculate total input VAT (VAT we paid that can be reclaimed)
                const quarterSubcontractorVAT = (subcontractors || [])
                    .flatMap(s => s.payments || [])
                    .filter(payment => {
                        const paymentMonth = new Date(payment.date).getMonth();
                        const paymentYear = new Date(payment.date).getFullYear();
                        return payment.includeVAT && payment.status === 'paid' && 
                               paymentMonth >= startMonth && paymentMonth <= endMonth && paymentYear === currentYear;
                    })
                    .reduce((sum, payment) => sum + calculateVAT(payment.amount, true), 0);

                const quarterPurchaseVAT = allPurchaseExpenses
                    .filter(purchase => {
                        if (!purchase.date) return false;
                        const purchaseMonth = new Date(purchase.date).getMonth();
                        const purchaseYear = new Date(purchase.date).getFullYear();
                        return purchase.includeVAT && purchase.status === 'delivered' && 
                               purchaseMonth >= startMonth && purchaseMonth <= endMonth && purchaseYear === currentYear;
                    })
                    .reduce((sum, purchase) => sum + (purchase.vatAmount || calculateVAT(purchase.totalPrice, true)), 0);

                const quarterExpenseVAT = (companyExpenses || [])
                    .filter(expense => {
                        const expenseMonth = new Date(expense.date).getMonth();
                        const expenseYear = new Date(expense.date).getFullYear();
                        return expense.includeVAT && expense.status === 'approved' && 
                               expenseMonth >= startMonth && expenseMonth <= endMonth && expenseYear === currentYear;
                    })
                    .reduce((sum, expense) => sum + calculateVAT(expense.amount, true), 0);

                // Calculate total output VAT (VAT we collected from customers)
                const quarterVariationVAT = (projects || [])
                    .flatMap(p => p.variations || [])
                    .filter(v => {
                        const variationMonth = new Date(v.date).getMonth();
                        const variationYear = new Date(v.date).getFullYear();
                        return v.includeVAT && v.status === 'approved' && 
                               variationMonth >= startMonth && variationMonth <= endMonth && variationYear === currentYear;
                    })
                    .reduce((sum, v) => sum + calculateVAT(v.amount, true), 0);

                const quarterPaymentReceiptVAT = (projects || [])
                    .flatMap(p => p.paymentReceipts || [])
                    .filter(pr => {
                        const paymentMonth = new Date(pr.date).getMonth();
                        const paymentYear = new Date(pr.date).getFullYear();
                        return pr.includeVAT && 
                               paymentMonth >= startMonth && paymentMonth <= endMonth && paymentYear === currentYear;
                    })
                    .reduce((sum, pr) => sum + calculateVAT(pr.amount, true), 0);

                const quarterOutputVAT = quarterVariationVAT + quarterPaymentReceiptVAT;
                const quarterInputVAT = quarterSubcontractorVAT + quarterPurchaseVAT + quarterExpenseVAT;
                const quarterNetVAT = quarterOutputVAT - quarterInputVAT;

                data.push({
                    period: `Q${quarter + 1}`,
                    income: quarterIncome,
                    expenses: quarterExpenses + quarterNetVAT, // Include net VAT in expenses
                    profit: quarterIncome - (quarterExpenses + quarterNetVAT)
                });
            }
        } else if (timePeriod === 'yearly') {
            // Yearly data
            const yearlyIncome = (projects || [])
                .filter(p => new Date(p.startDate).getFullYear() === currentYear)
                .reduce((sum, p) => sum + p.totalReceived, 0) +
                (amcContracts || [])
                .filter(contract => {
                    const paymentDate = new Date(contract.payments?.[0]?.date || contract.startDate);
                    return paymentDate.getFullYear() === currentYear;
                })
                .reduce((sum, contract) => sum + (contract.paymentReceived || 0), 0);

            // Calculate yearly expenses from all expense types
            const yearlySalaries = (staffSalaries || [])
                .filter((s: StaffSalary) => new Date(s.date).getFullYear() === currentYear)
                .reduce((sum: number, s: StaffSalary) => sum + s.totalAmount, 0);

            const yearlyPettyCash = (pettyCash || [])
                .filter((p: PettyCashEntry) => new Date(p.date).getFullYear() === currentYear)
                .reduce((sum: number, p: PettyCashEntry) => sum + p.amount, 0);

            const yearlyLabour = (labourPayments || [])
                .filter((l: LabourPayment) => new Date(l.date).getFullYear() === currentYear)
                .reduce((sum: number, l: LabourPayment) => sum + l.totalAmount, 0);

            const yearlyPurchases = allPurchaseExpenses
                .filter((p) => p.date && new Date(p.date).getFullYear() === currentYear)
                .reduce((sum: number, p) => sum + p.totalPrice, 0);

            const yearlySubcontractors = (subcontractors || [])
                .flatMap((s: Subcontractor) => s.payments || [])
                .filter((p: SubcontractorPayment) => new Date(p.date).getFullYear() === currentYear)
                .reduce((sum: number, p: SubcontractorPayment) => sum + p.amount, 0);

            const yearlyCompanyExpenses = (companyExpenses || [])
                .filter((e: CompanyExpense) => new Date(e.date).getFullYear() === currentYear)
                .reduce((sum: number, e: CompanyExpense) => sum + e.amount, 0);

            const yearlyExpenses = yearlySalaries + yearlyPettyCash + yearlyLabour + 
                yearlyPurchases + yearlySubcontractors + yearlyCompanyExpenses;
            
            // Calculate net VAT for the year
            // Calculate total input VAT (VAT we paid that can be reclaimed)
            const yearlySubcontractorVAT = (subcontractors || [])
                .flatMap(s => s.payments || [])
                .filter(payment => payment.includeVAT && payment.status === 'paid' && 
                       new Date(payment.date).getFullYear() === currentYear)
                .reduce((sum, payment) => sum + calculateVAT(payment.amount, true), 0);

            const yearlyPurchaseVAT = allPurchaseExpenses
                .filter(purchase => purchase.includeVAT && purchase.status === 'delivered' && 
                       purchase.date && new Date(purchase.date).getFullYear() === currentYear)
                .reduce((sum, purchase) => sum + (purchase.vatAmount || calculateVAT(purchase.totalPrice, true)), 0);

            const yearlyExpenseVAT = (companyExpenses || [])
                .filter(expense => expense.includeVAT && expense.status === 'approved' && 
                       new Date(expense.date).getFullYear() === currentYear)
                .reduce((sum, expense) => sum + calculateVAT(expense.amount, true), 0);

            // Calculate total output VAT (VAT we collected from customers)
            const yearlyVariationVAT = (projects || [])
                .flatMap(p => p.variations || [])
                .filter(v => v.includeVAT && v.status === 'approved' && 
                       new Date(v.date).getFullYear() === currentYear)
                .reduce((sum, v) => sum + calculateVAT(v.amount, true), 0);

            const yearlyPaymentReceiptVAT = (projects || [])
                .flatMap(p => p.paymentReceipts || [])
                .filter(pr => pr.includeVAT && new Date(pr.date).getFullYear() === currentYear)
                .reduce((sum, pr) => sum + calculateVAT(pr.amount, true), 0);

            const yearlyOutputVAT = yearlyVariationVAT + yearlyPaymentReceiptVAT;
            const yearlyInputVAT = yearlySubcontractorVAT + yearlyPurchaseVAT + yearlyExpenseVAT;
            const yearlyNetVAT = yearlyOutputVAT - yearlyInputVAT;

            data.push({
                period: currentYear.toString(),
                income: yearlyIncome,
                expenses: yearlyExpenses + yearlyNetVAT, // Include net VAT in expenses
                profit: yearlyIncome - (yearlyExpenses + yearlyNetVAT)
            });
        }

        return data;
    }, [timePeriod, selectedYear, projects, amcContracts, staffSalaries, pettyCash, labourPayments, allPurchaseExpenses, subcontractors, companyExpenses]);



    // Calculate year-wise financial data
    const yearWiseFinancialData = useMemo(() => {
        // Calculate net VAT for each year
        const netVATByYear: Record<number, number> = {};
        
        years.forEach(year => {
            // Calculate total input VAT (VAT we paid that can be reclaimed)
            const subcontractorVAT = (subcontractors || [])
                .flatMap(s => s.payments || [])
                .filter(payment => {
                    const paymentYear = new Date(payment.date).getFullYear();
                    return payment.includeVAT && payment.status === 'paid' && paymentYear === year;
                })
                .reduce((sum, payment) => sum + calculateVAT(payment.amount, true), 0);

            const purchaseVAT = allPurchaseExpenses
                .filter(purchase => {
                    if (!purchase.date) return false;
                    const purchaseYear = new Date(purchase.date).getFullYear();
                    return purchase.includeVAT && purchase.status === 'delivered' && purchaseYear === year;
                })
                .reduce((sum, purchase) => sum + (purchase.vatAmount || calculateVAT(purchase.totalPrice, true)), 0);

            const expenseVAT = (companyExpenses || [])
                .filter(expense => {
                    const expenseYear = new Date(expense.date).getFullYear();
                    return expense.includeVAT && expense.status === 'approved' && expenseYear === year;
                })
                .reduce((sum, expense) => sum + calculateVAT(expense.amount, true), 0);

            // Calculate total output VAT (VAT we collected from customers)
            const variationVAT = (projects || [])
                .flatMap(p => p.variations || [])
                .filter(v => {
                    const variationYear = new Date(v.date).getFullYear();
                    return v.includeVAT && v.status === 'approved' && variationYear === year;
                })
                .reduce((sum, v) => sum + calculateVAT(v.amount, true), 0);

            const paymentReceiptVAT = (projects || [])
                .flatMap(p => p.paymentReceipts || [])
                .filter(pr => {
                    const receiptYear = new Date(pr.date).getFullYear();
                    return pr.includeVAT && receiptYear === year;
                })
                .reduce((sum, pr) => sum + calculateVAT(pr.amount, true), 0);

            // Calculate net VAT (Output VAT - Input VAT)
            const outputVAT = variationVAT + paymentReceiptVAT;
            const inputVAT = subcontractorVAT + purchaseVAT + expenseVAT;
            netVATByYear[year] = outputVAT - inputVAT;
        });

        return years.map(year => {
            // Calculate income for the year
            const yearIncome = (projects || [])
                .filter(p => new Date(p.startDate).getFullYear() === year)
                .reduce((sum, p) => {
                    const approvedVariationsTotal = (p.variations || [])
                        .filter(variation => variation.status === 'approved')
                        .reduce((vSum: number, variation: Variation) => {
                            // For additional variations, add to budget; for reductions, subtract
                            return variation.type === 'additional' 
                                ? vSum + variation.amount 
                                : vSum - variation.amount;
                        }, 0);
                    return sum + p.totalReceived + approvedVariationsTotal;
                }, 0) +
                (amcContracts || [])
                .filter(contract => {
                    const paymentDate = new Date(contract.payments?.[0]?.date || contract.startDate);
                    return paymentDate.getFullYear() === year;
                })
                .reduce((sum, contract) => sum + (contract.paymentReceived || 0), 0);
                
            // Calculate expenses for the year
            const yearSalaries = (staffSalaries || [])
                .filter(s => new Date(s.date).getFullYear() === year)
                .reduce((sum, s) => sum + s.totalAmount, 0);

            const yearPettyCash = (pettyCash || [])
                .filter((p: PettyCashEntry) => new Date(p.date).getFullYear() === year)
                .reduce((sum: number, p: PettyCashEntry) => sum + p.amount, 0);

            const yearLabour = (labourPayments || [])
                .filter((l: LabourPayment) => new Date(l.date).getFullYear() === year)
                .reduce((sum: number, l: LabourPayment) => sum + l.totalAmount, 0);

            const yearPurchases = allPurchaseExpenses
                .filter((p) => p.date && new Date(p.date).getFullYear() === year)
                .reduce((sum: number, p) => sum + p.totalPrice, 0);

            const yearSubcontractors = (subcontractors || [])
                .flatMap(s => s.payments || [])
                .filter((p: SubcontractorPayment) => new Date(p.date).getFullYear() === year)
                .reduce((sum, p) => sum + p.amount, 0);

            const yearCompanyExpenses = (companyExpenses || [])
                .filter((e: CompanyExpense) => new Date(e.date).getFullYear() === year)
                .reduce((sum, e: CompanyExpense) => sum + e.amount, 0);

            const totalExpenses = yearSalaries + yearPettyCash + yearLabour + yearPurchases + yearSubcontractors + yearCompanyExpenses;
            
            // Get net VAT for this year
            const yearNetVAT = netVATByYear[year] || 0;

            // Calculate adjusted total by adding net VAT to total expenses
            const adjustedTotalExpenses = totalExpenses + yearNetVAT;

            // Calculate total paid dividends for the year
            const yearPaidDividends = (shareholders || []).reduce((sum, shareholder) => {
                return sum + (shareholder.dividends || [])
                    .filter(dividend => dividend.status === 'paid' && new Date(dividend.date).getFullYear() === year)
                    .reduce((divSum, dividend) => divSum + dividend.amount, 0);
            }, 0);

            return {
                year,
                income: yearIncome,
                expenses: adjustedTotalExpenses,
                netProfit: yearIncome - adjustedTotalExpenses - yearPaidDividends
            };
        });
    }, [years, projects, staffSalaries, pettyCash, labourPayments, allPurchaseExpenses, companyExpenses, subcontractors, shareholders]);

    // Get detailed data for a specific month
    const getMonthlyDetails = (year: number, month: number) => {
        // Filter data for the selected month and year
        const monthProjects = (projects || []).filter(p => 
            new Date(p.startDate).getMonth() === month && 
            new Date(p.startDate).getFullYear() === year
        );
        
        const monthAMCIncome = (amcContracts || [])
            .filter(contract => {
                const paymentDate = new Date(contract.payments?.[0]?.date || contract.startDate);
                return paymentDate.getMonth() === month && paymentDate.getFullYear() === year;
            })
            .map(contract => ({
                contract,
                amount: contract.paymentReceived || 0
            }));
        
        const monthSalaries = (staffSalaries || []).filter(s => 
            new Date(s.date).getMonth() === month && 
            new Date(s.date).getFullYear() === year
        );
        
        const monthPettyCash = (pettyCash || []).filter(p => 
            new Date(p.date).getMonth() === month && 
            new Date(p.date).getFullYear() === year
        );
        
        const monthLabour = (labourPayments || []).filter(l => 
            new Date(l.date).getMonth() === month && 
            new Date(l.date).getFullYear() === year
        );
        
        const monthPurchases = allPurchaseExpenses.filter(p => 
            p.date && new Date(p.date).getMonth() === month && 
            new Date(p.date).getFullYear() === year
        );
        
        const monthSubcontractors = (subcontractors || []).flatMap(s => 
            (s.payments || []).filter(p => 
                new Date(p.date).getMonth() === month && 
                new Date(p.date).getFullYear() === year
            ).map(payment => ({ subcontractor: s, payment }))
        );
        
        const monthCompanyExpenses = (companyExpenses || []).filter(e => 
            new Date(e.date).getMonth() === month && 
            new Date(e.date).getFullYear() === year
        );
        
        // Calculate totals
        const monthlyTotalIncome = monthProjects.reduce((sum, p) => sum + p.totalReceived, 0) +
            monthAMCIncome.reduce((sum, item) => sum + item.amount, 0);
            
        const totalSalaries = (monthSalaries || []).reduce((sum, s) => sum + s.totalAmount, 0);
        const totalPettyCash = (monthPettyCash || []).reduce((sum, p) => sum + p.amount, 0);
        const totalLabour = (monthLabour || []).reduce((sum, l) => sum + l.totalAmount, 0);
        const totalPurchases = (monthPurchases || []).reduce((sum, p) => sum + p.totalPrice, 0);
        const totalSubcontractors = (monthSubcontractors || []).reduce((sum, item) => sum + (item.payment?.amount || 0), 0);
        const totalCompanyExpenses = (monthCompanyExpenses || []).reduce((sum, e) => sum + e.amount, 0);
        
        const totalExpenses = totalSalaries + totalPettyCash + totalLabour + 
            totalPurchases + totalSubcontractors + totalCompanyExpenses;
            
        return {
            monthProjects,
            monthAMCIncome,
            monthSalaries,
            monthPettyCash,
            monthLabour,
            monthPurchases,
            monthSubcontractors,
            monthCompanyExpenses,
            totalIncome: monthlyTotalIncome,
            totalExpenses,
            totalSalaries,
            totalPettyCash,
            totalLabour,
            totalPurchases,
            totalSubcontractors,
            totalCompanyExpenses,
            netProfit: monthlyTotalIncome - totalExpenses
        };
    };

    // Reset month selection
    const resetMonthSelection = () => {
        setSelectedMonth(null);
    };

    // Calculate year-wise project management data
    const yearWiseProjectData = useMemo(() => {
        return years.map(year => {
            const yearProjects = (projects || []).filter(p => new Date(p.startDate).getFullYear() === year);
            const totalBudget = (yearProjects || []).reduce((sum: number, p: Project) => {
                // Start with the base budget
                let projectTotal = p.budget;
                
                // Add approved variations
                (p.variations || [])
                    .filter(variation => variation.status === 'approved')
                    .forEach((variation: Variation) => {
                        if (variation.type === 'additional') {
                            projectTotal += variation.amount;
                        } else if (variation.type === 'reduction') {
                            projectTotal -= variation.amount;
                        }
                    });
                
                return sum + projectTotal;
            }, 0);
            const totalReceived = (yearProjects || []).reduce((sum: number, p: Project) => sum + p.totalReceived, 0);
            const activeProjects = (yearProjects || []).filter(p => p.status === 'active').length;
            const completedProjects = (yearProjects || []).filter(p => p.status === 'completed').length;

            return {
                year,
                totalProjects: yearProjects.length,
                activeProjects,
                completedProjects,
                totalBudget,
                totalReceived,
                progress: totalBudget > 0 ? (totalReceived / totalBudget) * 100 : 0
            };
        });
    }, [years, projects]);

    // Navigation handlers for stat cards
    const handleProjectsClick = () => onNavigate?.('projects');
    const handleSubcontractorsClick = () => onNavigate?.('subcontractors');
    const handleStaffClick = () => onNavigate?.('staff');

    // Handler for company expenses StatCard with visual feedback
    const handleCompanyExpensesClick = () => {
        // Navigate to the dedicated company expenses report page
        onNavigate?.('company-expenses-report');
    };

    return (
        <div className={`min-h-screen transition-colors duration-300 print-dashboard ${isDarkMode ? 'dark bg-gray-900' : 'bg-gray-50'}`}>
            {/* Header */}
            <div className={`z-10 backdrop-blur-md transition-all duration-300 ${
                isDarkMode 
                    ? 'bg-gray-800/90 border-gray-700/50' 
                    : 'bg-white/90 backdrop-blur-sm border-gray-200/50'
            } border-b shadow-sm`}>
                <div className="px-6 py-4">
                    <div className="flex items-center justify-center">
                        <div className="text-center">
                            <h1 className="text-3xl font-serif font-bold italic text-blue-600 bg-gradient-to-r from-gray-100 to-gray-300 px-6 py-3 rounded-lg shadow-md">
                                DASHBOARD
                            </h1>
                        </div>
                        {toggleDarkMode && (
                            <button
                                onClick={toggleDarkMode}
                                className={`p-2 rounded-full transition-all duration-300 absolute right-6 ${
                                    isDarkMode 
                                        ? 'bg-gray-700 text-yellow-400 hover:bg-gray-600 shadow-md' 
                                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300 shadow-sm'
                                }`}
                                aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
                            >
                                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                            </button>
                        )}
                        {/* Print Preview Button */}
                        <button
                            onClick={() => {
                                if (process.env.NODE_ENV === 'development') {
                                    console.log('=== DASHBOARD PRINT PREVIEW BUTTON CLICKED ===');
                                    console.log('onPrintPreview function available:', !!onPrintPreview);
                                }
                                onPrintPreview?.();
                            }}
                            className={`p-2 rounded-full transition-all duration-300 absolute right-20 ${
                                isDarkMode 
                                    ? 'bg-gray-700 text-blue-400 hover:bg-gray-600 shadow-md' 
                                    : 'bg-gray-200 text-blue-600 hover:bg-gray-300 shadow-sm'
                            }`}
                            aria-label="Print Preview"
                        >
                            <Printer size={20} />
                        </button>
                    </div>
                </div>
            </div>

            <div className="px-6 py-8">
                {/* Quick Actions Grid */}
                <div className="mb-12">
                    <h2 className={`text-2xl font-bold mb-6 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>Quick Actions</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                        {quickActions.map((action, index) => (
                            <div key={action.title} className="animate-fade-in-up" style={{ animationDelay: `${index * 50}ms` }}>
                                <QuickActionCard
                                    title={action.title}
                                    description={action.description}
                                    icon={action.icon}
                                    color={action.color}
                                    onClick={action.action}
                                    isDarkMode={isDarkMode}
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Main Stats Grid */}
                <div className="mb-8">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
                        <h2 className={`text-lg font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>Financial Overview</h2>
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center">
                                <input
                                    type="checkbox"
                                    id="customDateRange"
                                    checked={useCustomDateRange}
                                    onChange={(e) => setUseCustomDateRange(e.target.checked)}
                                    className="mr-2 h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                                />
                                <label htmlFor="customDateRange" className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                    Custom Date Range
                                </label>
                            </div>
                            
                            {useCustomDateRange && (
                                <div className="flex items-center gap-2">
                                    <input
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        className={`text-sm border rounded px-2 py-1 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                    <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>to</span>
                                    <input
                                        type="date"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                        className={`text-sm border rounded px-2 py-1 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="animate-zoom-in" style={{ animationDelay: '100ms' }}>
                            <StatCard
                                title="Total Project Value"
                                value={useCustomDateRange ? filteredDashboardTotalIncome : dashboardTotalIncome}
                                icon={<Building />}
                                trend="up"
                                trendValue="+12%"
                                gradient="from-green-500 to-emerald-600"
                                delay={0}
                                isDarkMode={isDarkMode}
                            />
                        </div>
                        <div className="animate-zoom-in" style={{ animationDelay: '150ms' }}>
                            <StatCard
                                title="AMC Value"
                                value={useCustomDateRange ? filteredTotalAMCValue : totalAMCValue}
                                icon={<CreditCard />}
                                trend={amcValueTrend.direction}
                                trendValue={amcValueTrend.value}
                                gradient="from-teal-500 to-cyan-600"
                                delay={100}
                                isDarkMode={isDarkMode}
                                onClick={() => onNavigate?.('amc')}
                            />
                        </div>
                        <div className="animate-zoom-in" style={{ animationDelay: '200ms' }}>
                            <StatCard
                                title="Amount Received"
                                value={useCustomDateRange ? filteredTotalAmountReceived : totalAmountReceived}
                                icon={<CreditCard />}
                                trend="up"
                                trendValue="+8%"
                                gradient="from-blue-500 to-cyan-600"
                                delay={150}
                                isDarkMode={isDarkMode}
                            />
                        </div>
                        <div className="animate-zoom-in" style={{ animationDelay: '250ms' }}>
                            <StatCard
                                title="Total Expenses"
                                value={useCustomDateRange ? (filteredTotalSalaryExpense + filteredTotalPettyCashExpense + filteredTotalLabourExpense + filteredTotalPurchaseExpense + filteredTotalSubcontractorPayments + (filteredCompanyExpenses || []).reduce((sum: number, e: CompanyExpense) => sum + e.amount, 0)) : totalExpenses}
                                icon={<FileText />}
                                trend="down"
                                trendValue="-5%"
                                gradient="from-red-500 to-pink-600"
                                delay={200}
                                isDarkMode={isDarkMode}
                            />
                        </div>
                        <div className="animate-zoom-in" style={{ animationDelay: '300ms' }}>
                            <StatCard
                                title="Company Expenses"
                                value={useCustomDateRange ? filteredAdjustedTotalCompanyExpenses : adjustedTotalCompanyExpenses}
                                icon={<FileText />}
                                trend="down"
                                trendValue="-3%"
                                gradient="from-purple-500 to-violet-600"
                                delay={250}
                                isDarkMode={isDarkMode}
                                onClick={handleCompanyExpensesClick}
                            />
                        </div>
                        <div className="animate-zoom-in" style={{ animationDelay: '350ms' }}>
                            <StatCard
                                title="Net Profit"
                                value={useCustomDateRange ? filteredProfitLoss : profitLoss}
                                icon={profitLoss > 0 ? <TrendingUp /> : <TrendingDown />}
                                trend={profitLoss > 0 ? "up" : "down"}
                                trendValue={profitLoss > 0 ? "+8%" : "-3%"}
                                gradient={profitLoss > 0 ? "from-emerald-500 to-green-600" : "from-rose-500 to-red-600"}
                                delay={300}
                                isDarkMode={isDarkMode}
                            />
                        </div>
                    </div>
                </div>

                {/* Secondary Stats Grid */}
                <div className="mb-10">
                    <h2 className={`text-xl font-bold mb-5 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>Detailed Metrics</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        <div className="animate-zoom-in" style={{ animationDelay: '400ms' }}>
                            <StatCard
                                title="Active Projects"
                                value={projects.length}
                                icon={<Briefcase />}
                                gradient="from-blue-500 to-indigo-600"
                                delay={450}
                                onClick={handleProjectsClick}
                                isDarkMode={isDarkMode}
                                showCurrency={false}
                            />
                        </div>
                        <div className="animate-zoom-in" style={{ animationDelay: '450ms' }}>
                            <StatCard
                                title="AMC Contracts"
                                value={activeAMCCount}
                                icon={<FileText />}
                                gradient="from-cyan-500 to-blue-600"
                                delay={500}
                                isDarkMode={isDarkMode}
                                showCurrency={false}
                                onClick={() => onNavigate?.('amc')}
                            />
                        </div>
                        <div className="animate-zoom-in" style={{ animationDelay: '500ms' }}>
                            <StatCard
                                title="Subcontractors"
                                value={subcontractors.length}
                                icon={<Users />}
                                gradient="from-orange-500 to-amber-600"
                                delay={550}
                                onClick={handleSubcontractorsClick}
                                isDarkMode={isDarkMode}
                                showCurrency={false}
                            />
                        </div>
                        <div className="animate-zoom-in" style={{ animationDelay: '550ms' }}>
                            <StatCard
                                title="Team Members"
                                value={staffList.length}
                                icon={<Users />}
                                gradient="from-indigo-500 to-blue-600"
                                delay={600}
                                onClick={handleStaffClick}
                                isDarkMode={isDarkMode}
                                showCurrency={false}
                            />
                        </div>
                    </div>
                </div>

                {/* Charts and Projects Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
                    {/* Financial Chart */}
                    <div className={`rounded-3xl shadow-xl border p-6 animate-zoom-in ${
                        isDarkMode 
                            ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                            : 'bg-white/80 backdrop-blur-sm border-white/20'
                    }`}>
                        <div 
                            className="flex justify-between items-center mb-6 cursor-pointer"
                            onClick={() => setIsChartFinancialExpanded(!isChartFinancialExpanded)}
                        >
                            <h3 className={`text-xl font-bold ${
                                isDarkMode ? 'text-gray-100' : 'text-gray-900'
                            }`}>Financial Trends</h3>
                            <div className="flex items-center space-x-2">
                                {isChartFinancialExpanded ? (
                                    <>
                                        <button 
                                            className={`text-sm px-3 py-1 rounded-lg ${
                                                isDarkMode 
                                                    ? 'text-gray-300 hover:text-gray-100 hover:bg-gray-600' 
                                                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                                            }`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setIsChartFinancialExpanded(false);
                                            }}
                                        >
                                            Minimize
                                        </button>
                                        <button className={`p-2 rounded-lg transition-colors ${
                                            isDarkMode ? 'hover:bg-blue-900/30' : 'hover:bg-blue-50'
                                        }`}>
                                            <ChevronUp size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button 
                                            className={`text-sm px-3 py-1 rounded-lg ${
                                                isDarkMode 
                                                    ? 'text-gray-300 hover:text-gray-100 hover:bg-gray-600' 
                                                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                                            }`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setIsChartFinancialExpanded(true);
                                            }}
                                        >
                                            Expand
                                        </button>
                                        <button className={`p-2 rounded-lg transition-colors ${
                                            isDarkMode ? 'hover:bg-blue-900/30' : 'hover:bg-blue-50'
                                        }`}>
                                            <ChevronDown size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                        {isChartFinancialExpanded && (
                            <>
                                {selectedMonth !== null ? (
                                    // Show detailed monthly view
                                    <MonthlyDetailView 
                                        year={selectedYear}
                                        month={selectedMonth}
                                        data={getMonthlyDetails(selectedYear, selectedMonth)}
                                        onBack={resetMonthSelection}
                                        isDarkMode={isDarkMode}
                                    />
                                ) : (
                                    // Show regular chart view
                                    <>
                                        <div className="flex items-center space-x-2 mb-6 animate-slide-in-up">
                                            <select
                                                value={selectedYear}
                                                onChange={(e) => setSelectedYear(Number(e.target.value))}
                                                className={`border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                                                    isDarkMode 
                                                        ? 'bg-gray-700 border-gray-600 text-gray-100' 
                                                        : 'bg-white/50 border-gray-300'
                                                }`}
                                            >
                                                {years.map(year => (
                                                    <option key={year} value={year}>{year}</option>
                                                ))}
                                            </select>
                                            <div className={`flex rounded-xl p-1 ${
                                                isDarkMode ? 'bg-gray-700' : 'bg-gray-100'
                                            }`}>
                                                {(['monthly', 'quarterly'] as TimePeriod[]).map(period => (
                                                    <button
                                                        key={period}
                                                        onClick={() => setTimePeriod(period)}
                                                        className={`px-3 py-1 rounded-lg text-sm font-medium transition-all duration-300 ${timePeriod === period
                                                            ? isDarkMode
                                                                ? 'bg-gray-600 text-blue-400 shadow-sm'
                                                                : 'bg-white text-blue-600 shadow-sm'
                                                            : isDarkMode
                                                                ? 'text-gray-300 hover:text-gray-100'
                                                                : 'text-gray-600 hover:text-gray-900'
                                                            }`}
                                                    >
                                                        {period.charAt(0).toUpperCase() + period.slice(1)}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div 
                                            className="animate-fade-in-up cursor-pointer"
                                            onClick={(e) => {
                                                // Only handle click on monthly view
                                                if (timePeriod === 'monthly') {
                                                    const target = e.target as HTMLElement;
                                                    // Check if we clicked on a bar
                                                    if (target.closest('.bg-gradient-to-r')) {
                                                        // Find the month index from the data
                                                        const chartBars = document.querySelectorAll('.bg-gradient-to-r');
                                                        chartBars.forEach((bar, index) => {
                                                            if (bar === target.closest('.bg-gradient-to-r')) {
                                                                setSelectedMonth(index);
                                                            }
                                                        });
                                                    }
                                                }
                                            }}
                                        >
                                            <SimpleBarChart 
                                                data={timeBasedData} 
                                                onMonthClick={timePeriod === 'monthly' ? setSelectedMonth : undefined}
                                            />
                                        </div>
                                        <div className={`flex justify-center space-x-6 mt-6 pt-6 border-t animate-slide-in-up ${
                                            timePeriod === 'monthly' ? 'border-gray-200' : 'border-transparent'
                                        }`}>

                                        </div>
                                        <div className={`flex justify-center space-x-6 mt-6 pt-6 border-t animate-slide-in-up ${
                                            isDarkMode ? 'border-gray-700/50' : 'border-gray-200/50'
                                        }`}>
                                            <div className="flex items-center">
                                                <div className="w-3 h-3 bg-gradient-to-r from-green-500 to-green-600 rounded-full mr-2"></div>
                                                <span className={`text-sm ${
                                                    isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                                }`}>Income</span>
                                            </div>
                                            <div className="flex items-center">
                                                <div className="w-3 h-3 bg-gradient-to-r from-red-500 to-red-600 rounded-full mr-2"></div>
                                                <span className={`text-sm ${
                                                    isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                                }`}>Expenses</span>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </>
                        )}
                    </div>

                    {/* Projects Progress */}
                    <div className={`rounded-3xl shadow-xl border p-6 animate-zoom-in ${
                        isDarkMode 
                            ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                            : 'bg-white/80 backdrop-blur-sm border-white/20'
                    }`}>
                        <div 
                            className={`flex justify-between items-center mb-6 cursor-pointer -m-2 p-2 rounded-xl transition-colors ${
                                isDarkMode ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'
                            }`}
                            onClick={() => setIsProjectsExpanded(!isProjectsExpanded)}
                        >
                            <h3 className={`text-xl font-bold flex items-center ${
                                isDarkMode ? 'text-gray-100' : 'text-gray-900'
                            }`}>
                                <Building size={20} className="mr-2 text-blue-600" />
                                Project Management
                            </h3>
                            <button className={`p-2 rounded-lg transition-colors ${
                                isDarkMode ? 'hover:bg-blue-900/30' : 'hover:bg-blue-50'
                            }`}>
                                {isProjectsExpanded ? (
                                    <ChevronUp size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                ) : (
                                    <ChevronDown size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                )}
                            </button>
                        </div>
                        
                        {isProjectsExpanded && (
                            <div className="space-y-4 animate-fade-in-up">
                                {projects.slice(0, 3).map((project, index) => (
                                    <div key={project.id} style={{ animationDelay: `${index * 50}ms` }}>
                                        <ProjectProgress
                                            project={project}
                                            onViewProject={onNavigate ? handleProjectsClick : undefined}
                                            isDarkMode={isDarkMode}
                                        />
                                    </div>
                                ))}
                                {projects.length > 3 && (
                                    <button
                                        className={`w-full mt-4 py-3 font-semibold rounded-xl border transition-colors duration-300 animate-slide-in-up ${
                                            isDarkMode 
                                                ? 'text-blue-400 border-gray-600 hover:bg-gray-700/50' 
                                                : 'text-blue-600 border-blue-200 hover:bg-blue-50'
                                        }`}
                                        onClick={handleProjectsClick}
                                    >
                                        View All Projects ({projects.length})
                                    </button>
                                )}
                                {projects.length === 0 && (
                                    <div className="text-center py-8 animate-fade-in-up">
                                        <Building size={48} className={`mx-auto mb-3 ${
                                            isDarkMode ? 'text-gray-600' : 'text-gray-300'
                                        }`} />
                                        <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No projects yet</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Year-wise Financial Overview and Project Management */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
                    {/* Financial Overview - Year-wise */}
                    <div className={`rounded-3xl shadow-xl border p-6 animate-zoom-in ${
                        isDarkMode 
                            ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                            : 'bg-white/80 backdrop-blur-sm border-white/20'
                    }`}>
                        <div 
                            className={`flex justify-between items-center mb-6 cursor-pointer -m-2 p-2 rounded-xl transition-colors ${
                                isDarkMode ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'
                            }`}
                            onClick={() => setIsYearWiseFinancialExpanded(!isYearWiseFinancialExpanded)}
                        >
                            <h3 className={`text-xl font-bold flex items-center ${
                                isDarkMode ? 'text-gray-100' : 'text-gray-900'
                            }`}>
                                <FileText className="text-green-600 mr-2" size={24} />
                                Financial Overview (Year-wise)
                            </h3>
                            <div className="flex items-center space-x-2">
                                {isYearWiseFinancialExpanded ? (
                                    <>
                                        <button 
                                            className={`text-sm px-3 py-1 rounded-lg ${
                                                isDarkMode 
                                                    ? 'text-gray-300 hover:text-gray-100 hover:bg-gray-600' 
                                                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                                            }`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setIsYearWiseFinancialExpanded(false);
                                            }}
                                        >
                                            Minimize
                                        </button>
                                        <button className={`p-2 rounded-lg transition-colors ${
                                            isDarkMode ? 'hover:bg-green-900/30' : 'hover:bg-green-50'
                                        }`}>
                                            <ChevronUp size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button 
                                            className={`text-sm px-3 py-1 rounded-lg ${
                                                isDarkMode 
                                                    ? 'text-gray-300 hover:text-gray-100 hover:bg-gray-600' 
                                                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                                            }`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setIsYearWiseFinancialExpanded(true);
                                            }}
                                        >
                                            Expand
                                        </button>
                                        <button className={`p-2 rounded-lg transition-colors ${
                                            isDarkMode ? 'hover:bg-green-900/30' : 'hover:bg-green-50'
                                        }`}>
                                            <ChevronDown size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                        
                        {isYearWiseFinancialExpanded && (
                            <div className="space-y-6 animate-fade-in-up">
                                {yearWiseFinancialData
                                    .filter(data => data.income > 0 || data.expenses > 0) // Only show years with actual data
                                    .map((data, index) => (
                                        <div
                                            key={data.year}
                                            className={`rounded-2xl p-6 border hover:shadow-lg transition-all duration-300 ${
                                                isDarkMode 
                                                    ? 'bg-gradient-to-br from-gray-700 to-gray-800 border-gray-600/50' 
                                                    : 'bg-gradient-to-br from-green-50 to-emerald-100 border-green-200/50'
                                            }`}
                                            style={{ animationDelay: `${index * 50}ms` }}
                                        >
                                            <div className="flex justify-between items-center mb-4">
                                                <h4 className={`text-lg font-bold ${
                                                    isDarkMode ? 'text-gray-100' : 'text-gray-900'
                                                }`}>Year {data.year}</h4>
                                                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                                                    data.netProfit > 0 ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'
                                                }`}>
                                                    {data.netProfit > 0 ? 'Profit' : 'Loss'}
                                                </span>
                                            </div>
                                            <div className="space-y-3">
                                                <div className="flex justify-between items-center">
                                                    <span className={`text-sm ${
                                                        isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                                    }`}>Total Income:</span>
                                                    <span className="text-sm font-bold text-green-700 flex items-center">
                                                        <FontCurrency amount={data.income} />
                                                    </span>
                                                </div>
                                                <div className="flex justify-between items-center">
                                                    <span className={`text-sm ${
                                                        isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                                    }`}>Total Expenses:</span>
                                                    <span className="text-sm font-bold text-red-700 flex items-center">
                                                        <FontCurrency amount={data.expenses} />
                                                    </span>
                                                </div>
                                                <div className={`border-t pt-3 mt-3 ${
                                                    isDarkMode ? 'border-gray-600/50' : 'border-green-300/50'
                                                }`}>
                                                    <div className="flex justify-between items-center">
                                                        <span className={`text-sm font-semibold ${
                                                            isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                                        }`}>Net Profit/Loss:</span>
                                                        <span className={`text-lg font-bold ${
                                                            data.netProfit > 0 ? 'text-green-800' : 'text-red-800'
                                                        }`}>
                                                            <FontCurrency amount={Math.abs(data.netProfit)} />
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                {(yearWiseFinancialData.every(d => d.income === 0 && d.expenses === 0) || 
                                  yearWiseFinancialData.filter(d => d.income > 0 || d.expenses > 0).length === 0) && (
                                    <div className="text-center py-8 text-gray-500 animate-fade-in-up">
                                        <FileText className={`text-4xl mx-auto mb-3 ${isDarkMode ? 'text-gray-600' : 'text-gray-300'}`} />
                                        <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No financial data yet</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Project Management - Year-wise */}
                    <div className={`rounded-3xl shadow-xl border p-6 animate-zoom-in ${
                        isDarkMode 
                            ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                            : 'bg-white/80 backdrop-blur-sm border-white/20'
                    }`}>
                        <div 
                            className={`flex justify-between items-center mb-6 cursor-pointer -m-2 p-2 rounded-xl transition-colors ${
                                isDarkMode ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'
                            }`}
                            onClick={() => setIsYearWiseProjectExpanded(!isYearWiseProjectExpanded)}
                        >
                            <h3 className={`text-xl font-bold flex items-center ${
                                isDarkMode ? 'text-gray-100' : 'text-gray-900'
                            }`}>
                                <Building size={20} className="mr-2 text-blue-600" />
                                Project Management (Year-wise)
                            </h3>
                            <button className={`p-2 rounded-lg transition-colors ${
                                isDarkMode ? 'hover:bg-blue-900/30' : 'hover:bg-blue-50'
                            }`}>
                                {isYearWiseProjectExpanded ? (
                                    <ChevronUp size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                ) : (
                                    <ChevronDown size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                )}
                            </button>
                        </div>
                        
                        {isYearWiseProjectExpanded && (
                            <div className="space-y-4 animate-fade-in-up">
                                {yearWiseProjectData
                                    .filter(data => data.totalProjects > 0) // Only show years with actual projects
                                    .map((data, index) => (
                                        <div
                                            key={data.year}
                                            className={`rounded-2xl p-5 border hover:shadow-lg transition-all duration-300 ${
                                                isDarkMode 
                                                    ? 'bg-gradient-to-br from-gray-700 to-gray-800 border-gray-600/50' 
                                                    : 'bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-200/50'
                                            }`}
                                            style={{ animationDelay: `${index * 50}ms` }}
                                        >
                                            <div className="flex justify-between items-center mb-3">
                                                <h4 className={`text-lg font-bold ${
                                                    isDarkMode ? 'text-gray-100' : 'text-gray-900'
                                                }`}>Year {data.year}</h4>
                                                <span className={`px-3 py-1 rounded-full text-sm font-semibold bg-blue-200 text-blue-800`}>
                                                    {data.totalProjects} Projects
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
                                                <div className={`p-3 rounded-lg ${isDarkMode ? 'bg-gray-600/50' : 'bg-blue-100'}`}>
                                                    <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-blue-700'}`}>Active</div>
                                                    <div className={'text-xl font-bold ' + (isDarkMode ? 'text-white' : 'text-blue-900')}>{data.activeProjects}</div>
                                                </div>
                                                <div className={`p-3 rounded-lg ${isDarkMode ? 'bg-gray-600/50' : 'bg-green-100'}`}>
                                                    <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-green-700'}`}>Completed</div>
                                                    <div className={'text-xl font-bold ' + (isDarkMode ? 'text-white' : 'text-green-900')}>{data.completedProjects}</div>
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <div className="flex justify-between items-center">
                                                    <span className={`text-sm ${
                                                        isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                                    }`}>Total Budget:</span>
                                                    <span className="text-sm font-bold text-blue-700 flex items-center">
                                                        <FontCurrency amount={data.totalBudget} />
                                                    </span>
                                                </div>
                                                <div className="flex justify-between items-center">
                                                    <span className={`text-sm ${
                                                        isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                                    }`}>Amount Received:</span>
                                                    <span className="text-sm font-bold text-green-700 flex items-center">
                                                        <FontCurrency amount={data.totalReceived} />
                                                    </span>
                                                </div>
                                                <div className={`border-t pt-2 mt-2 ${
                                                    isDarkMode ? 'border-gray-600/50' : 'border-blue-300/50'
                                                }`}>
                                                    <div className="flex justify-between items-center">
                                                        <span className={`text-sm font-semibold ${
                                                            isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                                        }`}>Progress:</span>
                                                        <span className={`text-lg font-bold ${
                                                            data.progress > 100 ? 'text-red-600' : data.progress > 75 ? 'text-green-600' : 'text-blue-600'
                                                        }`}>
                                                            {data.progress.toFixed(1)}%
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                {(yearWiseProjectData.every(d => d.totalProjects === 0) || 
                                  yearWiseProjectData.filter(d => d.totalProjects > 0).length === 0) && (
                                    <div className="text-center py-8 text-gray-500 animate-fade-in-up">
                                        <Building size={48} className={`mx-auto mb-3 ${
                                            isDarkMode ? 'text-gray-600' : 'text-gray-300'
                                        }`} />
                                        <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No project data yet</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Recent Activity / Expense Management */}
                <div className={`rounded-3xl shadow-xl border p-6 animate-zoom-in ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <div 
                        className={`flex justify-between items-center mb-6 cursor-pointer -m-2 p-2 rounded-xl transition-colors ${
                            isDarkMode ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'
                        }`}
                        onClick={() => setIsExpensesExpanded(!isExpensesExpanded)}
                    >
                        <h3 className={`text-xl font-bold flex items-center ${
                            isDarkMode ? 'text-gray-100' : 'text-gray-900'
                        }`}>
                            <span className="text-red-600 mr-2 text-xl">?</span>
                            Recent Transactions
                        </h3>
                        <button className={`p-2 rounded-lg transition-colors ${
                            isDarkMode ? 'hover:bg-red-900/30' : 'hover:bg-red-50'
                        }`}>
                            {isExpensesExpanded ? (
                                <ChevronUp size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                            ) : (
                                <ChevronDown size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                            )}
                        </button>
                    </div>
                    
                    {isExpensesExpanded && (
                        <div className="animate-fade-in-up">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {recentTransactions.slice(0, 6).map((transaction, index) => (
                                    <div
                                        key={`${transaction.id || 'no-id'}-${transaction.date || 'no-date'}-${index}`}
                                        className={`rounded-2xl p-5 border hover:shadow-lg transition-all duration-300 ${
                                            isDarkMode 
                                                ? 'bg-gradient-to-br from-gray-700 to-gray-800 border-gray-600/50' 
                                                : 'bg-gradient-to-br from-gray-50 to-white border-gray-200/50'
                                        }`}
                                        style={{ animationDelay: `${index * 50}ms` }}
                                    >
                                        <div className="flex items-center space-x-4">
                                            <div className={`p-3 rounded-xl ${'workerName' in transaction ? 'bg-purple-100 text-purple-600' :
                                                'category' in transaction ? 'bg-red-100 text-red-600' :
                                                    'company' in transaction ? 'bg-green-100 text-green-600' :
                                                        'itemName' in transaction ? 'bg-orange-100 text-orange-600' :
                                                            'role' in transaction ? 'bg-blue-100 text-blue-600' :
                                                                'bg-gray-100 text-gray-600'
                                                }`}>
                                                <span className="text-xl">?</span>
                                            </div>
                                            <div className="flex-1">
                                                <p className={`font-semibold ${
                                                    isDarkMode ? 'text-gray-100' : 'text-gray-900'
                                                }`}>
                                                    {('workerName' in transaction ? transaction.workerName as string :
                                                        'name' in transaction ? transaction.name as string :
                                                            'description' in transaction ? transaction.description.substring(0, 20) + '...' as string :
                                                                'itemName' in transaction ? transaction.itemName as string : 'Transaction') as string}
                                                </p>
                                                <p className={`text-sm ${
                                                    isDarkMode ? 'text-gray-500' : 'text-gray-500'
                                                }`}>
                                                    {formatDate(transaction.date)}
                                                </p>
                                            </div>
                                            <span className="text-red-600 font-bold">
                                                -<FontCurrency amount={'amount' in transaction ? transaction.amount : 'totalAmount' in transaction ? transaction.totalAmount : 0} />
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            {recentTransactions.length === 0 && (
                                <div className="text-center py-12 animate-fade-in-up">
                                    <span className={`text-4xl mx-auto mb-4 ${
                                        isDarkMode ? 'text-gray-600' : 'text-gray-300'
                                    }`}>?</span>
                                    <p className={`text-lg ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>No recent transactions</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// Component for detailed monthly view
const MonthlyDetailView: React.FC<{ 
    year: number; 
    month: number; 
    data: {
        monthProjects: Project[];
        monthAMCIncome: { contract: AMCContract; amount: number }[];
        monthSalaries: StaffSalary[];
        monthPettyCash: PettyCashEntry[];
        monthLabour: LabourPayment[];
        monthPurchases: PurchaseExpenseEntry[];
        monthSubcontractors: { subcontractor: Subcontractor; payment: SubcontractorPayment }[];
        monthCompanyExpenses: CompanyExpense[];
        totalIncome: number;
        totalExpenses: number;
        totalSalaries: number;
        totalPettyCash: number;
        totalLabour: number;
        totalPurchases: number;
        totalSubcontractors: number;
        totalCompanyExpenses: number;
        netProfit: number;
    };
    onBack: () => void;
    isDarkMode?: boolean;
}> = ({ year, month, data, onBack, isDarkMode = false }) => {
    const { vendors, staffList } = useAppContext();
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    // Get vendor name by ID
    const getVendorName = (vendorId: string) => {
        const vendor = vendors.find((v: Vendor) => v.id === vendorId);
        return vendor ? vendor.company : 'Unknown Vendor';
    };
    
    // Get staff name by ID
    const getStaffName = (staffId: string) => {
        const staff = staffList.find((s: Staff) => s.id === staffId);
        return staff ? staff.name : 'Unknown Staff';
    };
    
    return (
        <div className={`rounded-3xl shadow-xl border p-6 animate-zoom-in ${
            isDarkMode 
                ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                : 'bg-white/80 backdrop-blur-sm border-white/20'
        }`}>
            <div className="flex justify-between items-center mb-6">
                <h3 className={`text-xl font-bold ${
                    isDarkMode ? 'text-gray-100' : 'text-gray-900'
                }`}>
                    {monthNames[month]} {year} - Detailed Financial Report
                </h3>
                <button 
                    onClick={onBack}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        isDarkMode 
                            ? 'bg-gray-700 text-gray-100 hover:bg-gray-600' 
                            : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                    }`}
                >
                    Back to Trends
                </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className={`rounded-2xl p-5 border ${
                    isDarkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-blue-50 border-blue-200'
                }`}>
                    <h4 className={`font-bold mb-3 ${
                        isDarkMode ? 'text-blue-400' : 'text-blue-700'
                    }`}>Income Summary</h4>
                    <div className="space-y-3">
                        <div className="flex justify-between">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Project Income</span>
                            <span className={`font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                                <FontCurrency amount={data.monthProjects.reduce((sum: number, p: Project) => sum + p.totalReceived, 0)} />
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>AMC Income</span>
                            <span className={`font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                                <FontCurrency amount={data.monthAMCIncome.reduce((sum: number, item: { contract: AMCContract; amount: number }) => sum + item.amount, 0)} />
                            </span>
                        </div>
                        <div className="border-t pt-3 mt-3 border-gray-300/50">
                            <div className="flex justify-between font-bold">
                                <span className={isDarkMode ? 'text-gray-200' : 'text-gray-900'}>Total Income</span>
                                <span className={`font-bold ${isDarkMode ? 'text-green-400' : 'text-green-700'}`}>
                                    <FontCurrency amount={data.totalIncome} />
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className={`rounded-2xl p-5 border ${
                    isDarkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-red-50 border-red-200'
                }`}>
                    <h4 className={`font-bold mb-3 ${
                        isDarkMode ? 'text-red-400' : 'text-red-700'
                    }`}>Expense Summary</h4>
                    <div className="space-y-3">
                        <div className="flex justify-between">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Staff Salaries</span>
                            <span className={`font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                                <FontCurrency amount={data.totalSalaries} />
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Petty Cash</span>
                            <span className={`font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                                <FontCurrency amount={data.totalPettyCash} />
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Labour Payments</span>
                            <span className={`font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                                <FontCurrency amount={data.totalLabour} />
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Purchases</span>
                            <span className={`font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                                <FontCurrency amount={data.totalPurchases} />
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Subcontractor Payments</span>
                            <span className={`font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                                <FontCurrency amount={data.totalSubcontractors} />
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Company Expenses</span>
                            <span className={`font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                                <FontCurrency amount={data.totalCompanyExpenses} />
                            </span>
                        </div>
                        <div className="border-t pt-3 mt-3 border-gray-300/50">
                            <div className="flex justify-between font-bold">
                                <span className={isDarkMode ? 'text-gray-200' : 'text-gray-900'}>Total Expenses</span>
                                <span className={`font-bold ${isDarkMode ? 'text-red-400' : 'text-red-700'}`}>
                                    <FontCurrency amount={data.totalExpenses} />
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <div className={`rounded-2xl p-5 border mb-8 ${
                data.netProfit >= 0 
                    ? (isDarkMode ? 'bg-green-900/30 border-green-700/50' : 'bg-green-50 border-green-200')
                    : (isDarkMode ? 'bg-red-900/30 border-red-700/50' : 'bg-red-50 border-red-200')
            }`}>
                <div className="flex justify-between items-center">
                    <h4 className={`font-bold text-lg ${
                        data.netProfit >= 0 
                            ? (isDarkMode ? 'text-green-400' : 'text-green-700')
                            : (isDarkMode ? 'text-red-400' : 'text-red-700')
                    }`}>
                        Net {data.netProfit >= 0 ? 'Profit' : 'Loss'}
                    </h4>
                    <span className={`text-2xl font-bold ${
                        data.netProfit >= 0 
                            ? (isDarkMode ? 'text-green-400' : 'text-green-700')
                            : (isDarkMode ? 'text-red-400' : 'text-red-700')
                    }`}>
                        <FontCurrency amount={Math.abs(data.netProfit)} />
                    </span>
                </div>
            </div>
            
            <div className="grid grid-cols-1 gap-6">
                {data.monthProjects.length > 0 && (
                    <div className={`rounded-2xl p-5 border ${
                        isDarkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-white border-gray-200'
                    }`}>
                        <h4 className={`font-bold mb-3 ${
                            isDarkMode ? 'text-gray-200' : 'text-gray-900'
                        }`}>Projects Income</h4>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className={isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}>
                                        <th className={`text-left p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Project</th>
                                        <th className={`text-right p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount Received</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.monthProjects.map((project: Project, index: number) => (
                                        <tr key={project.id} className={index % 2 === 0 ? (isDarkMode ? 'bg-gray-800/30' : 'bg-gray-50') : ''}>
                                            <td className={`p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{project.name}</td>
                                            <td className={`p-2 text-right ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                <FontCurrency amount={project.totalReceived} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
                
                {data.monthAMCIncome.length > 0 && (
                    <div className={`rounded-2xl p-5 border ${
                        isDarkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-white border-gray-200'
                    }`}>
                        <h4 className={`font-bold mb-3 ${
                            isDarkMode ? 'text-gray-200' : 'text-gray-900'
                        }`}>AMC Income</h4>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className={isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}>
                                        <th className={`text-left p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Contract</th>
                                        <th className={`text-left p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Vendor</th>
                                        <th className={`text-right p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount Received</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.monthAMCIncome.map((item: { contract: AMCContract; amount: number }, index: number) => (
                                        <tr key={item.contract.id} className={index % 2 === 0 ? (isDarkMode ? 'bg-gray-800/30' : 'bg-gray-50') : ''}>
                                            <td className={`p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{item.contract.contractNumber}</td>
                                            <td className={`p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{item.contract.vendorId ? getVendorName(item.contract.vendorId) : 'N/A'}</td>
                                            <td className={`p-2 text-right ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                <FontCurrency amount={item.amount} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
                
                {data.monthSalaries.length > 0 && (
                    <div className={`rounded-2xl p-5 border ${
                        isDarkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-white border-gray-200'
                    }`}>
                        <h4 className={`font-bold mb-3 ${
                            isDarkMode ? 'text-gray-200' : 'text-gray-900'
                        }`}>Staff Salaries</h4>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className={isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}>
                                        <th className={`text-left p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff</th>
                                        <th className={`text-right p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.monthSalaries.map((salary: StaffSalary, index: number) => (
                                        <tr key={salary.id} className={index % 2 === 0 ? (isDarkMode ? 'bg-gray-800/30' : 'bg-gray-50') : ''}>
                                            <td className={`p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {getStaffName(salary.staffId)}
                                            </td>
                                            <td className={`p-2 text-right ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                <FontCurrency amount={salary.totalAmount} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
                
                {data.monthPettyCash.length > 0 && (
                    <div className={`rounded-2xl p-5 border ${
                        isDarkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-white border-gray-200'
                    }`}>
                        <h4 className={`font-bold mb-3 ${
                            isDarkMode ? 'text-gray-200' : 'text-gray-900'
                        }`}>Petty Cash</h4>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className={isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}>
                                        <th className={`text-left p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Description</th>
                                        <th className={`text-right p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.monthPettyCash.map((entry: PettyCashEntry, index: number) => (
                                        <tr key={entry.id} className={index % 2 === 0 ? (isDarkMode ? 'bg-gray-800/30' : 'bg-gray-50') : ''}>
                                            <td className={`p-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {entry.description}
                                            </td>
                                            <td className={`p-2 text-right ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                <FontCurrency amount={entry.amount} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;

