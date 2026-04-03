import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { FontCurrency } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';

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

// Helper function to group all company expenses by month (excluding general expenses)
const groupAllCompanyExpensesByMonth = (
    staffSalaries: any[],
    pettyCash: any[],
    purchases: any[]
): Record<string, { type: string; item: any }[]> => {
    const grouped: Record<string, { type: string; item: any }[]> = {};

    // Add staff salaries
    staffSalaries.forEach(salary => {
        const monthKey = formatMonth(salary.date);
        if (!grouped[monthKey]) {
            grouped[monthKey] = [];
        }
        grouped[monthKey].push({ type: 'salary', item: salary });
    });

    // Add petty cash
    pettyCash.forEach(cash => {
        const monthKey = formatMonth(cash.date);
        if (!grouped[monthKey]) {
            grouped[monthKey] = [];
        }
        grouped[monthKey].push({ type: 'pettycash', item: cash });
    });

    // Add general purchases (not allocated to projects)
    purchases
        .filter(purchase => !purchase.projectId || purchase.projectId === '')
        .forEach(purchase => {
            const monthKey = formatMonth(purchase.date);
            if (!grouped[monthKey]) {
                grouped[monthKey] = [];
            }
            grouped[monthKey].push({ type: 'purchase', item: purchase });
        });

    // Sort months chronologically
    const sortedGrouped: Record<string, { type: string; item: any }[]> = {};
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
};

// Calculate monthly total for all company expenses
const calculateMonthlyTotal = (items: { type: string; item: any }[]): number => {
    return items.reduce((sum, expense) => {
        switch (expense.type) {
            case 'salary':
                return sum + (expense.item.totalAmount || 0);
            case 'pettycash':
                return sum + expense.item.amount;
            case 'purchase':
                return sum + expense.item.totalPrice;
            default:
                return sum;
        }
    }, 0);
};

// Get project name by ID
const getProjectName = (projectId: string | undefined, projects: any[]): string => {
    if (!projectId) return 'General';
    const project = projects.find(p => p.id === projectId);
    return project ? project.name : 'General';
};

interface CompanyExpensesReportProps {
    isDarkMode?: boolean;
    onBackToDashboard?: () => void;
}

const CompanyExpensesReport: React.FC<CompanyExpensesReportProps> = ({ isDarkMode = false }) => {
    const { salaries: staffSalaries, pettyCashRecords: pettyCash, purchases, projects, expenses } = useAppContext();
    const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
    const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

    // Group all company expenses by month
    const groupedExpenses = groupAllCompanyExpensesByMonth(staffSalaries, pettyCash, purchases);

    // Calculate totals
    const totalStaffSalaries = staffSalaries.reduce((sum, salary) => sum + (salary.totalAmount || 0), 0);
    const totalPettyCash = pettyCash.reduce((sum, cash) => sum + cash.amount, 0);
    const totalGeneralExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);

    const totalAllExpenses = totalGeneralExpenses + totalStaffSalaries + totalPettyCash;

    // Toggle month expansion
    const toggleMonth = (month: string) => {
        setExpandedMonths(prev => ({
            ...prev,
            [month]: !prev[month]
        }));
    };

    // Toggle category expansion
    const toggleCategory = (category: string) => {
        setExpandedCategories(prev => ({
            ...prev,
            [category]: !prev[category]
        }));
    };

    // Group expenses by category for a specific month
    const groupExpensesByCategory = (monthItems: { type: string; item: any }[]) => {
        // Categorize expenses
        const categories: Record<string, any[]> = {
            'General Expenses': [], // Changed from "General Purchases"
            'Petty Cash': [],
            'Staff Salaries': [],
            'Subcontractors': []
        };

        monthItems.forEach(expense => {
            switch (expense.type) {
                case 'purchase':
                    categories['General Expenses'].push(expense); // Changed from "General Purchases"
                    break;
                case 'pettycash':
                    categories['Petty Cash'].push(expense);
                    break;
                case 'salary':
                    categories['Staff Salaries'].push(expense);
                    break;
            }
        });

        return categories;
    };

    // Calculate category total
    const calculateCategoryTotal = (items: { type: string; item: any }[]): number => {
        return items.reduce((sum, expense) => {
            switch (expense.type) {
                case 'purchase':
                    return sum + expense.item.totalPrice;
                case 'pettycash':
                    return sum + expense.item.amount;
                case 'salary':
                    return sum + (expense.item.totalAmount || 0);
                default:
                    return sum;
            }
        }, 0);
    };

    return (
        <div className={`min-h-screen p-6 transition-colors duration-300 ${
            isDarkMode 
                ? 'bg-gradient-to-br from-gray-900 via-slate-900 to-gray-800' 
                : 'bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50'
        }`}>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className={`text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 bg-clip-text text-transparent`}>
                        Company Expenses
                    </h1>
                    <p className={`mt-1 text-lg ${
                        isDarkMode ? 'text-gray-300' : 'text-gray-600'
                    }`}>Detailed monthly breakdown of all company expenses</p>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Staff Salaries</p>
                            <p className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}><FontCurrency amount={totalStaffSalaries} /></p>
                        </div>
                        <div className="p-3 rounded-xl bg-blue-500 shadow-lg">
                            <FileText className="text-white" size={24} />
                        </div>
                    </div>
                </div>

                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Petty Cash</p>
                            <p className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}><FontCurrency amount={totalPettyCash} /></p>
                        </div>
                        <div className="p-3 rounded-xl bg-green-500 shadow-lg">
                            <FileText className="text-white" size={24} />
                        </div>
                    </div>
                </div>

                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>General Expenses</p>
                            <p className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}><FontCurrency amount={totalGeneralExpenses} /></p>
                        </div>
                        <div className="p-3 rounded-xl bg-orange-500 shadow-lg">
                            <FileText className="text-white" size={24} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Total Summary */}
            <div className={`rounded-3xl shadow-xl border p-6 mb-8 ${
                isDarkMode 
                    ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                    : 'bg-white/80 backdrop-blur-sm border-white/20'
            }`}>
                <div className="flex justify-between items-center">
                    <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>Total Company Expenses</h2>
                    <p className={`text-3xl font-bold text-purple-600`}><FontCurrency amount={totalAllExpenses} /></p>
                </div>
            </div>

            {/* Monthly Breakdown */}
            <div className={`rounded-3xl shadow-xl border p-6 ${
                isDarkMode 
                    ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                    : 'bg-white/80 backdrop-blur-sm border-white/20'
            }`}>
                <h2 className={`text-2xl font-bold mb-6 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                    Monthly Expenses Breakdown
                </h2>

                <div className="space-y-4">
                    {Object.entries(groupedExpenses).map(([month, monthItems]) => {
                        const isMonthExpanded = expandedMonths[month] || false;
                        const monthlyTotal = calculateMonthlyTotal(monthItems);
                        const categoryGroups = groupExpensesByCategory(monthItems);

                        return (
                            <div 
                                key={month}
                                className={`rounded-2xl border transition-all duration-300 ${
                                    isDarkMode 
                                        ? 'bg-gray-700/50 border-gray-600/50' 
                                        : 'bg-white border-gray-200'
                                }`}
                            >
                                {/* Month Header */}
                                <div 
                                    className={`flex justify-between items-center p-4 cursor-pointer transition-colors ${
                                        isDarkMode ? 'hover:bg-gray-600/50' : 'hover:bg-gray-50'
                                    }`}
                                    onClick={() => toggleMonth(month)}
                                >
                                    <div>
                                        <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                                            {month}
                                        </h3>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            <FontCurrency amount={monthlyTotal} /> total
                                        </p>
                                    </div>
                                    <button className={`p-2 rounded-lg transition-colors ${
                                        isDarkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-100'
                                    }`}>
                                        {isMonthExpanded ? (
                                            <ChevronUp size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                        ) : (
                                            <ChevronDown size={20} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                        )}
                                    </button>
                                </div>

                                {/* Month Details */}
                                {isMonthExpanded && (
                                    <div className="p-4 border-t border-gray-200 dark:border-gray-600/50">
                                        <div className="space-y-4">
                                            {Object.entries(categoryGroups).map(([category, categoryItems]) => {
                                                if (categoryItems.length === 0) return null;

                                                const isCategoryExpanded = expandedCategories[`${month}-${category}`] || false;
                                                const categoryTotal = calculateCategoryTotal(categoryItems);

                                                return (
                                                    <div 
                                                        key={category}
                                                        className={`rounded-xl border transition-all duration-300 ${
                                                            isDarkMode 
                                                                ? 'bg-gray-600/50 border-gray-500/50' 
                                                                : 'bg-gray-50 border-gray-200'
                                                        }`}
                                                    >
                                                        {/* Category Header */}
                                                        <div 
                                                            className={`flex justify-between items-center p-3 cursor-pointer transition-colors ${
                                                                isDarkMode ? 'hover:bg-gray-500/50' : 'hover:bg-gray-100'
                                                            }`}
                                                            onClick={() => toggleCategory(`${month}-${category}`)}
                                                        >
                                                            <div className="flex items-center">
                                                                <h4 className={`font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                                                    {category}
                                                                </h4>
                                                                <span className={`ml-2 text-xs px-2 py-1 rounded-full ${
                                                                    isDarkMode ? 'bg-gray-500 text-gray-300' : 'bg-gray-200 text-gray-700'
                                                                }`}>
                                                                    {categoryItems.length} items
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center space-x-3">
                                                                <p className={`font-semibold ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                                                    <FontCurrency amount={categoryTotal} />
                                                                </p>
                                                                <button className={`p-1 rounded transition-colors ${
                                                                    isDarkMode ? 'hover:bg-gray-500' : 'hover:bg-gray-200'
                                                                }`}>
                                                                    {isCategoryExpanded ? (
                                                                        <ChevronUp size={16} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                                                    ) : (
                                                                        <ChevronDown size={16} className={isDarkMode ? 'text-gray-400' : 'text-gray-600'} />
                                                                    )}
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {/* Category Details */}
                                                        {isCategoryExpanded && (
                                                            <div className="p-3 border-t border-gray-200 dark:border-gray-500/50">
                                                                <div className="space-y-2 max-h-96 overflow-y-auto">
                                                                    {categoryItems.map((expense, index) => (
                                                                        <div 
                                                                            key={`${category}-${index}`}
                                                                            className={`flex justify-between items-center p-3 rounded-lg ${
                                                                                isDarkMode ? 'bg-gray-700/50' : 'bg-white'
                                                                            }`}
                                                                        >
                                                                            <div className="flex-1 min-w-0">
                                                                                {expense.type === 'salary' && (
                                                                                    <>
                                                                                        <p className={`text-sm font-medium truncate ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                                                                            {expense.item.name} - {expense.item.role}
                                                                                        </p>
                                                                                        <div className="flex items-center text-xs mt-1">
                                                                                            <span className={`mr-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                                                                                {expense.item.staffCode}
                                                                                            </span>
                                                                                            <span className={`mr-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                                                                                {getProjectName(expense.item.projectId, projects)}
                                                                                            </span>
                                                                                        </div>
                                                                                    </>
                                                                                )}
                                                                                {expense.type === 'pettycash' && (
                                                                                    <>
                                                                                        <p className={`text-sm font-medium truncate ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                                                                            {expense.item.description}
                                                                                        </p>
                                                                                        <div className="flex items-center text-xs mt-1">
                                                                                            <span className={`mr-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                                                                                {expense.item.issuedTo === 'staff' ? `Staff: ${expense.item.staffName || 'Unknown'}` : 'General'}
                                                                                            </span>
                                                                                            <span className={`mr-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                                                                                {getProjectName(expense.item.projectId, projects)}
                                                                                            </span>
                                                                                        </div>
                                                                                    </>
                                                                                )}
                                                                                {expense.type === 'purchase' && (
                                                                                    <>
                                                                                        <p className={`text-sm font-medium truncate ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                                                                            {expense.item.itemName} - {expense.item.supplier}
                                                                                        </p>
                                                                                        <div className="flex items-center text-xs mt-1">
                                                                                            <span className={`mr-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                                                                                General Expense {/* Changed from "General Purchase" */}
                                                                                            </span>
                                                                                        </div>
                                                                                    </>
                                                                                )}
                                                                            </div>
                                                                            <div className="text-right ml-2">
                                                                                <p className={`font-semibold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                                                                                    {expense.type === 'purchase' 
                                                                                        ? <FontCurrency amount={expense.item.totalPrice} /> 
                                                                                        : expense.type === 'salary'
                                                                                            ? <FontCurrency amount={expense.item.totalAmount || 0} />
                                                                                            : <FontCurrency amount={expense.item.amount} />}
                                                                                </p>
                                                                                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                                                    {formatDate(expense.item.date)}
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {Object.keys(groupedExpenses).length === 0 && (
                        <div className="text-center py-12">
                            <FileText size={48} className={`mx-auto mb-4 ${isDarkMode ? 'text-gray-600' : 'text-gray-300'}`} />
                            <p className={`text-lg ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                No general purchases recorded yet {/* Changed back to "general purchases" */}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CompanyExpensesReport;