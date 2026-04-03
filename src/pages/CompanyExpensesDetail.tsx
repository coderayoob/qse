import React, { useState, useMemo } from 'react';
import { StaffSalary, PettyCashEntry, CompanyExpense } from '../types';
import { FontCurrency } from '../components/Currency';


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

// Helper function to get unique years from data
const getUniqueYears = (data: Array<{date: string}>): string[] => {
    const years = new Set<string>();
    data.forEach(item => {
        if (item.date) {
            const year = new Date(item.date).getFullYear().toString();
            years.add(year);
        }
    });
    return Array.from(years).sort((a, b) => parseInt(b) - parseInt(a)); // Descending order
};

// Helper function to filter data by year and month
const filterDataByYearMonth = (data: Array<any>, year: string, month?: string): Array<any> => {
    return data.filter(item => {
        if (!item.date) return false;
        const itemDate = new Date(item.date);
        const itemYear = itemDate.getFullYear().toString();
        if (itemYear !== year) return false;
        if (month) {
            const itemMonth = (itemDate.getMonth() + 1).toString().padStart(2, '0');
            return itemMonth === month;
        }
        return true;
    });
};

interface CompanyExpensesDetailProps {
    title: string;
    data: StaffSalary[] | PettyCashEntry[] | CompanyExpense[];
    type: 'salaries' | 'petty-cash' | 'general' | 'company-expenses';
    isDarkMode?: boolean;
    onBack?: () => void;
}

const CompanyExpensesDetail: React.FC<CompanyExpensesDetailProps> = ({ 
    title, 
    data, 
    type,
    isDarkMode = false,
    onBack
}) => {
    const [selectedYear, setSelectedYear] = useState<string>('');
    const [selectedMonth, setSelectedMonth] = useState<string>('');
    
    // Initialize years
    const years = getUniqueYears(data);
    const currentYear = years.length > 0 ? years[0] : new Date().getFullYear().toString();
    
    // Set default year if not selected
    if (!selectedYear && years.length > 0) {
        setSelectedYear(currentYear);
    }
    
    // Filter data based on selections and type
    const baseFilteredData = filterDataByYearMonth(data, selectedYear || currentYear, selectedMonth || undefined);
    
    // For general expenses, only show items with no project association
    const filteredData = useMemo(() => {
        if (type === 'general') {
            return baseFilteredData.filter((item: CompanyExpense) => !item.projectId || item.projectId === '');
        }
        return baseFilteredData;
    }, [baseFilteredData, type]);
    
    // Calculate total for filtered data
    const totalAmount = filteredData.reduce((sum, item) => {
        if (type === 'salaries') {
            return sum + (item as StaffSalary).totalAmount;
        } else if (type === 'general') {
            // For general expenses, the amount already includes VAT if applicable
            return sum + (item as CompanyExpense).amount;
        } else {
            return sum + (item as PettyCashEntry).amount;
        }
    }, 0);
    
    // Group data by month for the selected year
    const monthlyData: Record<string, Array<any>> = {};
    filteredData.forEach(item => {
        if (item.date) {
            const monthKey = formatMonth(item.date);
            if (!monthlyData[monthKey]) {
                monthlyData[monthKey] = [];
            }
            monthlyData[monthKey].push(item);
        }
    });
    
    // Get month names for the selected year
    const months = [
        '01', '02', '03', '04', '05', '06',
        '07', '08', '09', '10', '11', '12'
    ];
    
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    return (
        <div className="p-6">
            <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 gap-4">
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                    {title} Details
                </h1>
                <button
                    onClick={onBack}
                    className={`px-4 py-2 rounded-lg transition-colors flex items-center ${
                        isDarkMode 
                            ? 'bg-gray-700 text-white hover:bg-gray-600' 
                            : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                    }`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    Back to Summary
                </button>
            </div>
            
            {/* Year and Month Filters */}
            <div className={`mb-6 p-4 rounded-xl shadow ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                            Select Year
                        </label>
                        <select
                            value={selectedYear}
                            onChange={(e) => {
                                setSelectedYear(e.target.value);
                                setSelectedMonth(''); // Reset month when year changes
                            }}
                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                            }`}
                        >
                            {years.map(year => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>
                    </div>
                    
                    <div>
                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                            Select Month (Optional)
                        </label>
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                            }`}
                        >
                            <option value="">All Months</option>
                            {months.map((month, index) => (
                                <option key={month} value={month}>
                                    {monthNames[index]}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
                
                {/* Total for selected period */}
                <div className={`mt-4 p-3 rounded-lg flex justify-between items-center ${
                    isDarkMode ? 'bg-gradient-to-r from-blue-900 to-indigo-900' : 'bg-gradient-to-r from-blue-500 to-indigo-600'
                }`}>
                    <span className={`font-medium ${isDarkMode ? 'text-blue-200' : 'text-blue-100'}`}>
                        Total for selected period:
                    </span>
                    <span className="text-xl font-bold text-white">
                        <FontCurrency amount={totalAmount} />
                    </span>
                </div>
            </div>
            
            {/* Data Table */}
            <div className={`rounded-xl shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                {filteredData.length > 0 ? (
                    <table className="w-full">
                        <thead className={isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}>
                            <tr>
                                {type === 'salaries' ? (
                                    <>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff Name</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Role</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</th>
                                    </>
                                ) : type === 'general' ? (
                                    <>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Category</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Description</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Vendor</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>VAT</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Total</th>
                                    </>
                                ) : (
                                    <>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Description</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Issued To</th>
                                        <th className={`px-4 py-3 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</th>
                                    </>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {filteredData.map((item, index) => (
                                <tr key={index} className={isDarkMode ? 'hover:bg-gray-750' : 'hover:bg-gray-50'}>
                                    {type === 'salaries' ? (
                                        <>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{formatDate(item.date)}</td>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{item.name}</td>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{item.role}</td>
                                            <td className={`px-4 py-3 font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                <FontCurrency amount={item.totalAmount} />
                                            </td>
                                        </>
                                    ) : type === 'general' ? (
                                        <>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{formatDate(item.date)}</td>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{item.category}</td>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{item.description}</td>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{item.vendor}</td>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                <FontCurrency amount={item.includeVAT && item.vatAmount ? (item.amount - item.vatAmount) : item.amount} />
                                            </td>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {item.includeVAT && item.vatAmount ? <FontCurrency amount={item.vatAmount} /> : 'N/A'}
                                            </td>
                                            <td className={`px-4 py-3 font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                <FontCurrency amount={item.amount} />
                                            </td>
                                        </>
                                    ) : (
                                        <>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{formatDate(item.date)}</td>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{item.description}</td>
                                            <td className={`px-4 py-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {item.issuedTo === 'staff' ? `Staff: ${item.staffName || 'N/A'}` : 'General'}
                                            </td>
                                            <td className={`px-4 py-3 font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                <FontCurrency amount={item.amount} />
                                            </td>
                                        </>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="text-center py-12">
                        <svg xmlns="http://www.w3.org/2000/svg" className={`h-16 w-16 mx-auto mb-4 ${isDarkMode ? 'text-gray-600' : 'text-gray-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <h3 className={`text-lg font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>No data found</h3>
                        <p className={isDarkMode ? 'text-gray-500' : 'text-gray-500'}>
                            No expense records available for the selected period
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CompanyExpensesDetail;