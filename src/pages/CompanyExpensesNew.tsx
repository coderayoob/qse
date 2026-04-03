import React, { useState, useEffect } from 'react';
import { StaffSalary, PettyCashEntry } from '../types';
import { FontCurrency, RiyalSymbol } from '../components/Currency';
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

// Helper function to group expenses by month
const groupExpensesByMonth = (expenses: StaffSalary[] | PettyCashEntry[]): Record<string, any[]> => {
    const grouped: Record<string, any[]> = {};
    
    expenses.forEach(expense => {
        const monthKey = formatMonth((expense as any).date);
        if (!grouped[monthKey]) {
            grouped[monthKey] = [];
        }
        grouped[monthKey].push(expense);
    });
    
    // Sort months chronologically
    const sortedGrouped: Record<string, any[]> = {};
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

interface CompanyExpensesProps {
    title: string;
    data: StaffSalary[] | PettyCashEntry[];
    setData: React.Dispatch<React.SetStateAction<any[]>>;
    type: 'salary' | 'pettycash';
    isDarkMode?: boolean;
}

const CompanyExpenses: React.FC<CompanyExpensesProps> = ({ 
    title, 
    data, 
    setData, 
    type, 
    isDarkMode = false
}) => {
    const { projects = [], staffList = [] } = useAppContext();
    const [showForm, setShowForm] = useState(false);
    const [editingItem, setEditingItem] = useState<any | null>(null);
    const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});

    // Add ESC key listener to close form
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowForm(false);
                setEditingItem(null);
            }
        };

        if (showForm) {
            window.addEventListener('keydown', handleEsc);
        }

        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [showForm]);

    // Get project name by ID
    const getProjectName = (projectId: string | undefined) => {
        if (!projectId || !projects) return 'General';
        const project = projects.find(p => p.id === projectId);
        return project ? project.name : 'General';
    };

    // Initialize form data based on type
    const getInitialFormData = () => {
        const baseData = {
            projectId: '',
        };

        switch (type) {
            case 'salary':
                return {
                    ...baseData,
                    name: '',
                    role: '',
                    amount: 0,
                    date: new Date().toISOString().split('T')[0],
                };
            case 'pettycash':
                return {
                    ...baseData,
                    description: '',
                    amount: 0,
                    date: new Date().toISOString().split('T')[0],
                    allocationType: '',
                    allocatedToId: '',
                    expenseCategory: '',
                    issuedTo: 'general',
                    staffId: '',
                    staffName: '',
                    isOutstanding: false,
                    outstandingAmount: 0
                };
        }
    };

    const [formData, setFormData] = useState<any>(getInitialFormData());

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingItem) {
            setData(data.map(item =>
                (item as any).id === editingItem.id
                    ? { ...formData, id: editingItem.id }
                    : item
            ));
        } else {
            const newItem = {
                ...formData,
                id: Date.now().toString()
            };
            
            setData([...data, newItem]);
        }

        resetForm();
    };

    const handleEdit = (item: any) => {
        console.log('Editing item:', item);
        setEditingItem(item);

        const editData = {
            ...getInitialFormData(),
            ...item,
        };

        setFormData(editData);
        setShowForm(true);
    };

    const handleDelete = (id: string) => {
        setData(data.filter(item => (item as any).id !== id));
    };

    const resetForm = () => {
        setFormData(getInitialFormData());
        setEditingItem(null);
        setShowForm(false);
    };

    const renderForm = () => {
        switch (type) {
            case 'salary':
                return (
                    <div className="text-center py-8">
                        <h3 className="text-lg font-medium text-gray-900 mb-2">Staff Management System</h3>
                        <p className="text-gray-600 mb-4">Please use the Staff Management section to add or edit staff salary records.</p>
                        <p className="text-gray-500 text-sm">Navigate to Finance {'>'} Staff Management to manage staff salaries with detailed calculations and EOS benefits.</p>
                    </div>
                );
            case 'pettycash':
                return (
                    <>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Description</label>
                            <input
                                type="text"
                                value={formData.description || ''}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                                required
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount (<RiyalSymbol />)</label>
                                <input
                                    type="number"
                                    value={formData.amount || 0}
                                    onChange={(e) => {
                                        const newAmount = Number(e.target.value);
                                        setFormData({ 
                                            ...formData, 
                                            amount: newAmount,
                                            // Automatically update outstanding amount if item is marked as outstanding
                                            outstandingAmount: formData.isOutstanding ? newAmount : (formData.outstandingAmount || 0)
                                        });
                                    }}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                                    required
                                />
                            </div>
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                                <input
                                    type="date"
                                    value={formData.date || ''}
                                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Issued To</label>
                            <select
                                value={formData.issuedTo || 'general'}
                                onChange={(e) => setFormData({ ...formData, issuedTo: e.target.value as 'staff' | 'general' })}
                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                            >
                                <option value="general">General</option>
                                <option value="staff">Staff</option>
                            </select>
                        </div>
                        {formData.issuedTo === 'staff' && (
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff Member</label>
                                <select
                                    value={formData.staffId || ''}
                                    onChange={(e) => {
                                        const selectedStaff = staffList.find(staff => staff.id === e.target.value);
                                        setFormData({ 
                                            ...formData, 
                                            staffId: e.target.value,
                                            staffName: selectedStaff ? selectedStaff.name : '',
                                            // If outstanding is already checked, keep it linked to this staff
                                            isOutstanding: formData.isOutstanding || false
                                        });
                                    }}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                                    required
                                >
                                    <option value="">Select Staff</option>
                                    {staffList.map(staff => (
                                        <option key={staff.id} value={staff.id}>{staff.name} ({staff.staffCode})</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {formData.issuedTo === 'staff' && (
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Outstanding for Salary</label>
                                <div className="flex items-center">
                                    <input
                                        type="checkbox"
                                        checked={formData.isOutstanding || false}
                                        onChange={(e) => {
                                            const isOutstanding = e.target.checked;
                                            setFormData({ 
                                                ...formData, 
                                                isOutstanding,
                                                // If checked, set outstanding amount to current amount
                                                outstandingAmount: isOutstanding ? (formData.amount || 0) : 0
                                            });
                                        }}
                                        className="mr-2"
                                    />
                                    <span>Mark as outstanding for staff salary</span>
                                </div>
                            </div>
                        )}

                        {formData.isOutstanding && (
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Outstanding Amount (<RiyalSymbol />)</label>
                                <input
                                    type="number"
                                    value={formData.outstandingAmount || 0}
                                    onChange={(e) => setFormData({ ...formData, outstandingAmount: Number(e.target.value) })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                                    required
                                />
                            </div>
                        )}

                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Allocation</label>
                            <select
                                value={formData.allocationType || ''}
                                onChange={(e) => setFormData({ 
                                    ...formData, 
                                    allocationType: e.target.value as 'company-expense' | 'project' | 'amc' | '' 
                                })}
                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                            >
                                <option value="">Select Allocation</option>
                                <option value="company-expense">Company Expense</option>
                                <option value="project">Project</option>
                            </select>
                        </div>

                        {formData.allocationType === 'project' && (
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Allocate to Project</label>
                                <select
                                    value={formData.allocatedToId || ''}
                                    onChange={(e) => setFormData({ ...formData, allocatedToId: e.target.value })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                                >
                                    <option value="">Select Project</option>
                                    {projects.map(project => (
                                        <option key={project.id} value={project.id}>{project.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {formData.allocationType === 'company-expense' && (
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Expense Category</label>
                                <select
                                    value={formData.expenseCategory || ''}
                                    onChange={(e) => setFormData({ ...formData, expenseCategory: e.target.value })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                                >
                                    <option value="">Select Category</option>
                                    <option value="tools-machinery">Tools & Machinery</option>
                                    <option value="stationary">Stationary</option>
                                    <option value="rent">Rent</option>
                                    <option value="utilities">Utilities</option>
                                    <option value="marketing">Marketing</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                        )}
                    </>
                );
        }
    };

    const renderTableHeaders = () => {
        if (type === 'salary') {
            return (
                <>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Role</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Actions</th>
                </>
            );
        } else {
            return (
                <>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Description</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Issued To</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Outstanding</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Actions</th>
                </>
            );
        }
    };


    // Toggle month expansion
    const toggleMonth = (month: string) => {
        setExpandedMonths(prev => ({
            ...prev,
            [month]: !prev[month]
        }));
    };

    // Calculate monthly total
    const calculateMonthlyTotal = (items: any[]): number => {
        return items.reduce((sum, item) => sum + (type === 'salary' ? (item.totalAmount || 0) : (item.amount || 0)), 0);
    };

    // Render monthly grouped rows
    const renderMonthlyRows = () => {
        const groupedItems = groupExpensesByMonth(data);

        return Object.entries(groupedItems).map(([month, monthItems]) => {
            const isExpanded = expandedMonths[month] || false;
            const monthlyTotal = calculateMonthlyTotal(monthItems);
            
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
                            <td colSpan={3} className="px-6 py-4 bg-gray-50">
                                <div className="rounded-lg border border-gray-200 overflow-hidden">
                                    <table className="w-full">
                                        <thead className="bg-gray-100">
                                            <tr>
                                                {type === 'salary' ? (
                                                    <>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">S.No</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Name</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Role</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Staff Code</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Date</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Project</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                                    </>
                                                ) : (
                                                    <>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">S.No</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Description</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Date</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Issued To</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Project</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Allocation</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Outstanding</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                                    </>
                                                )}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                            {monthItems.map((item: any, index: number) => (
                                                <tr key={item.id} className="hover:bg-white">
                                                    {type === 'salary' ? (
                                                        <>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{index + 1}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right font-medium">{item.name}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{item.role || '-'}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{item.staffCode || '-'}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right"><FontCurrency amount={type === 'salary' ? (item.totalAmount || 0) : item.amount} /></td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{formatDate(item.date)}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                <span className="text-sm text-gray-600">{getProjectName(item.projectId || '')}</span>
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap space-x-2 text-right">
                                                                <span className="text-gray-400 text-sm">Managed in Staff Management</span>
                                                            </td>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{index + 1}</td>
                                                            <td className="px-4 py-2 text-right">{item.description || '-'}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right"><FontCurrency amount={item.amount || 0} /></td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{formatDate(item.date) || '-'}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                {item.issuedTo === 'staff' ? (
                                                                    <span>
                                                                        Staff: {item.staffName || 'Unknown'} 
                                                                        {item.isOutstanding && <span className="ml-2 text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Outstanding</span>}
                                                                    </span>
                                                                ) : 'General'}
                                                                {item.isCashClearance && <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Clearance</span>}
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                <span className="text-sm text-gray-600">{getProjectName(item.projectId || '')}</span>
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                {item.allocationType ? (
                                                                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                                                        {item.allocationType === 'company-expense' ? 'Company Expense' : 'Project'}
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-xs text-gray-500">Not allocated</span>
                                                                )}
                                                                {item.includeVAT && <span className="ml-2 text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">VAT: <FontCurrency amount={item.vatAmount || 0} /></span>}
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                {item.isOutstanding ? (
                                                                    <FontCurrency amount={item.outstandingAmount || 0} />
                                                                ) : (
                                                                    '-'
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap space-x-2 text-right">
                                                                {item.isCashClearance && (
                                                                    <>
                                                                        <button
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                // Handle invoice generation
                                                                                console.log('Generate invoice for clearance:', item.id);
                                                                            }}
                                                                            className="text-green-600 hover:text-green-900"
                                                                        >
                                                                            Invoice
                                                                        </button>
                                                                        <button
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                // Handle form attachment
                                                                                console.log('Attach form for clearance:', item.id);
                                                                            }}
                                                                            className="text-indigo-600 hover:text-indigo-900 ml-2"
                                                                        >
                                                                            Attach
                                                                        </button>
                                                                    </>
                                                                )}
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleEdit(item);
                                                                    }}
                                                                    className="text-blue-600 hover:text-blue-900 ml-2"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDelete(item.id);
                                                                    }}
                                                                    className="text-red-600 hover:text-red-900"
                                                                >
                                                                    Delete
                                                                </button>
                                                            </td>
                                                        </>
                                                    )}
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
        });
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{title}</h1>
                <div className="flex space-x-2">
                    <button
                        onClick={() => setShowForm(true)}
                        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                    >
                        Add {type === 'salary' ? 'Salary' : 'Expense'}
                    </button>
                </div>
            </div>

            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingItem ? `Edit ${title}` : `Add ${title}`}
                            </h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                {renderForm()}
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingItem ? 'Update' : 'Create'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            <div className={`rounded-lg shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                {data && data.length > 0 ? (
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                {renderTableHeaders()}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {renderMonthlyRows()}
                        </tbody>
                    </table>
                ) : (
                    <div className="text-center py-8">
                        <p className={`text-gray-500 ${isDarkMode ? 'dark:text-gray-400' : ''}`}>No data available</p>
                        <button
                            onClick={() => setShowForm(true)}
                            className="mt-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                        >
                            Add your first {type === 'salary' ? 'salary' : 'expense'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CompanyExpenses;
