import React, { useState, useEffect, useMemo } from 'react';
import { CompanyExpense } from '../types';
import { calculateVAT } from '../utils/vat';
import { FontCurrency } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';
import { FileText, Wallet, TrendingUp } from 'lucide-react';
import { selectFile } from '../utils/fileUpload';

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
const groupExpensesByMonth = (expenses: CompanyExpense[]): Record<string, any[]> => {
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

interface GeneralExpensesProps {
    title: string;
    data: CompanyExpense[];
    setData: React.Dispatch<React.SetStateAction<CompanyExpense[]>>;
    isDarkMode?: boolean;
}

const GeneralExpenses: React.FC<GeneralExpensesProps> = ({ 
    title, 
    data, 
    setData, 
    isDarkMode = false
}) => {
    // General Expenses page shows only company-level expenses (without project).
    const generalExpensesData = useMemo(() => {
        return data.filter((item: CompanyExpense) => !item.projectId || item.projectId === '');
    }, [data]);
    
    // Debugging: Log props when component mounts
    React.useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('GeneralExpenses component mounted with data:', data?.length);
        }
    }, []);
    
    // Debugging: Log data changes
    React.useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('GeneralExpenses data updated:', data?.length);
        }
    }, [data]);
    
    const { amcContracts = [], projects = [], saveExpense, savePurchase, deleteExpense } = useAppContext();
    const [showForm, setShowForm] = useState(false);
    const [editingItem, setEditingItem] = useState<CompanyExpense | null>(null);
    const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({}); // For monthly expansion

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

    // Update categories to include petty cash categories
    const categories = [
        'Equipment',
        'Office Supplies',
        'Utilities',
        'Travel',
        'Marketing',
        'VAT Payment',
        'Software',
        'Maintenance',
        'Stationaries',
        'Tools & Machinery',
        'Petrol',
        'Govt Fees',
        'Other'
    ];

    // Initialize form data
    const getInitialFormData = () => {
        return {
            projectId: '', // Initialize as general expense (empty projectId)
            category: '',
            description: '',
            amount: 0,
            date: new Date().toISOString().split('T')[0],
            vendor: '',
            receiptNumber: '',
            invoiceNumber: '',
            status: 'pending' as 'pending' | 'approved' | 'rejected',
            includeVAT: false,
            vatAmount: 0
        };
    };

    const [formData, setFormData] = useState<any>(getInitialFormData());

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Allow projectId to be set for project-specific expenses
        // If no projectId is selected, it remains empty for general expenses
        const formDataWithProject = {
            ...formData
        };

        try {
            if (editingItem) {
                await saveExpense({ ...formDataWithProject, id: editingItem.id });
            } else {
                // If project is selected, create this as a Purchase entry instead of General Expense.
                if (formDataWithProject.projectId) {
                    const quantity = 1;
                    const unitPrice = Number(formDataWithProject.amount || 0);
                    await savePurchase({
                        id: Date.now().toString(),
                        projectId: String(formDataWithProject.projectId),
                        itemName: String(formDataWithProject.description || formDataWithProject.category || 'Expense Item'),
                        quantity,
                        unitPrice,
                        totalPrice: unitPrice * quantity,
                        supplier: String(formDataWithProject.vendor || ''),
                        orderDate: String(formDataWithProject.date || new Date().toISOString().split('T')[0]),
                        deliveryDate: String(formDataWithProject.date || new Date().toISOString().split('T')[0]),
                        status: 'ordered',
                        notes: String(formDataWithProject.description || ''),
                        date: String(formDataWithProject.date || new Date().toISOString().split('T')[0]),
                        includeVAT: Boolean(formDataWithProject.includeVAT),
                        vatAmount: Number(formDataWithProject.vatAmount || 0),
                        invoiceNumber: String(formDataWithProject.invoiceNumber || ''),
                        allocatedBy: 'project',
                        requiresInvoice: Boolean(formDataWithProject.requiresInvoice),
                        invoiceAttachment: String(formDataWithProject.invoiceAttachment || '')
                    });
                } else {
                    await saveExpense({
                        ...formDataWithProject,
                        id: Date.now().toString(),
                        tenantId: 'default',
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                        createdBy: 'user'
                    });
                }
            }
            resetForm();
        } catch (err: any) {
            alert(err?.message || 'Failed to save expense');
        }
    };

    const handleEdit = (item: CompanyExpense) => {
        if (process.env.NODE_ENV === 'development') {
            console.log('Editing item:', item);
        }
        setEditingItem(item);

        const editData = {
            ...getInitialFormData(),
            ...item,
        };

        setFormData(editData);
        setShowForm(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await deleteExpense(id);
        } catch (err: any) {
            alert(err?.message || 'Failed to delete expense');
        }
    };

    const resetForm = () => {
        setFormData(getInitialFormData());
        setEditingItem(null);
        setShowForm(false);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'approved': return 'bg-green-100 text-green-800';
            case 'rejected': return 'bg-red-100 text-red-800';
            default: return 'bg-yellow-100 text-yellow-800';
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'approved': return 'Approved';
            case 'rejected': return 'Rejected';
            default: return 'Pending';
        }
    };

    // Function to get project name by ID
    const getProjectName = (projectId: string): string => {
        if (!projectId) return 'General Expense';
        
        const project = projects.find(p => p.id === projectId);
        return project ? project.name : `Unknown Project (${projectId})`;
    };

    const renderForm = () => {
        return (
            <>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Project (Optional)</label>
                    <select
                        value={formData.projectId || ''}
                        onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                    >
                        <option value="">Company Expense (No Project)</option>
                        {projects.map(project => (
                            <option key={project.id} value={project.id}>{project.name}</option>
                        ))}
                    </select>
                    <p className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        Select a project to associate this expense with a specific project
                    </p>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Category</label>
                    <select
                        value={formData.category || ''}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                        required
                    >
                        <option value="">Select Category</option>
                        {categories.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Description</label>
                    <textarea
                        value={formData.description || ''}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                        rows={3}
                        required
                    />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</label>
                        <input
                            type="number"
                            value={formData.amount || 0}
                            onChange={(e) => {
                                const amount = Number(e.target.value);
                                setFormData({ 
                                    ...formData, 
                                    amount,
                                    vatAmount: formData.includeVAT ? calculateVAT(amount, true) : 0
                                });
                            }}
                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                            required
                        />
                    </div>
                    <div>
                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                        <input
                            type="date"
                            value={formData.date || ''}
                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                            required
                        />
                    </div>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>VAT</label>
                    <select
                        value={formData.includeVAT ? 'yes' : 'no'}
                        onChange={(e) => {
                            const includeVAT = e.target.value === 'yes';
                            setFormData({
                                ...formData,
                                includeVAT,
                                vatAmount: includeVAT ? calculateVAT(formData.amount || 0, true) : 0
                            });
                        }}
                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                    >
                        <option value="no">No</option>
                        <option value="yes">Yes</option>
                    </select>
                </div>
                {formData.includeVAT && (
                    <div className={`border rounded-lg p-4 ${isDarkMode ? 'border-blue-800 bg-blue-900/30' : 'border-blue-200 bg-blue-50'}`}>
                        <h3 className={`text-sm font-semibold mb-2 ${isDarkMode ? 'text-blue-200' : 'text-blue-900'}`}>Expense Breakdown (VAT Inclusive)</h3>
                        <div className="space-y-1">
                            <div className="flex justify-between text-sm">
                                <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Total Amount (Inc. VAT):</span>
                                <span className={`font-bold ${isDarkMode ? 'text-white' : ''}`}><FontCurrency amount={formData.amount || 0} /></span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Base Amount:</span>
                                <span className={isDarkMode ? 'text-gray-300' : ''}><FontCurrency amount={(formData.amount || 0) / 1.15} /></span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>VAT (15%):</span>
                                <span className={isDarkMode ? 'text-blue-300' : 'text-blue-700'}><FontCurrency amount={formData.vatAmount || 0} /></span>
                            </div>
                        </div>
                    </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Vendor</label>
                        <input
                            type="text"
                            value={formData.vendor || ''}
                            onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                            required
                        />
                    </div>
                    <div>
                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Receipt Number</label>
                        <input
                            type="text"
                            value={formData.receiptNumber || ''}
                            onChange={(e) => setFormData({ ...formData, receiptNumber: e.target.value })}
                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                            required
                        />
                    </div>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Number</label>
                    <input
                        type="text"
                        value={formData.invoiceNumber || ''}
                        onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                    />
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                    <select
                        value={formData.status || 'pending'}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as 'pending' | 'approved' | 'rejected' })}
                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                    >
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                    </select>
                </div>

                {/* AMC Linking */}
                {amcContracts && amcContracts.length > 0 && (
                    <div>
                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Link to AMC Contract</label>
                        <select
                            value={formData.amcContractId || ''}
                            onChange={(e) => setFormData({ ...formData, amcContractId: e.target.value })}
                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                        >
                            <option value="">Not linked to AMC</option>
                            {amcContracts
                                .filter(contract => contract.status === 'active')
                                .map(contract => (
                                    <option key={contract.id} value={contract.id}>
                                        {contract.contractNumber} - {contract.vendorId}
                                    </option>
                                ))}
                        </select>
                        <p className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Link this expense to an AMC contract for maintenance tracking</p>
                    </div>
                )}

                {/* Invoice Option */}
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Requires Invoice</label>
                    <div className="flex items-center">
                        <input
                            type="checkbox"
                            checked={formData.requiresInvoice || false}
                            onChange={(e) => setFormData({ ...formData, requiresInvoice: e.target.checked })}
                            className="mr-2"
                        />
                        <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Yes, this expense requires an invoice</span>
                    </div>
                </div>

                {/* Invoice Attachment */}
                {(formData.requiresInvoice || false) && (
                    <div>
                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Attachment</label>
                        <input
                            type="text"
                            value={formData.invoiceAttachment || ''}
                            onChange={(e) => setFormData({ ...formData, invoiceAttachment: e.target.value })}
                            placeholder="Enter file path or URL"
                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                        />
                        <div className="flex space-x-2">
                            <input
                                type="file"
                                onChange={async (e) => {
                                    if (e.target.files && e.target.files[0]) {
                                        // Use Electron dialog to select file
                                        if (window.electronAPI) {
                                            try {
                                                const filePath = await selectFile('Select Invoice File');
                                                if (filePath) {
                                                    setFormData({ 
                                                        ...formData, 
                                                        invoiceAttachment: filePath
                                                    });
                                                }
                                            } catch (error) {
                                                if (process.env.NODE_ENV === 'development') {
                                                    console.error('File selection failed:', error);
                                                }
                                            }
                                        } else {
                                            // Fallback to just storing the file name
                                            const file = e.target.files[0];
                                            setFormData({ 
                                                ...formData, 
                                                invoiceAttachment: file.name 
                                            });
                                        }
                                    }
                                }}
                                className={`flex-1 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-500'} file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold ${isDarkMode ? 'file:bg-gray-600 file:text-gray-200 hover:file:bg-gray-500' : 'file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100'}`}
                            />
                            {window.electronAPI && (
                                <button
                                    type="button"
                                    onClick={async () => {
                                        try {
                                            const filePath = await selectFile('Select Invoice File');
                                            if (filePath) {
                                                setFormData({ 
                                                    ...formData, 
                                                    invoiceAttachment: filePath
                                                });
                                            }
                                        } catch (error) {
                                            if (process.env.NODE_ENV === 'development') {
                                                console.error('File selection failed:', error);
                                            }
                                        }
                                    }}
                                    className={`px-3 py-2 rounded-lg transition-colors ${isDarkMode ? 'bg-gray-600 text-white hover:bg-gray-500' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                                >
                                    Browse
                                </button>
                            )}
                        </div>
                        <p className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Select a file or enter a URL to the invoice</p>
                    </div>
                )}
            </>
        );
    };

    const renderTableHeaders = () => {
        return (
            <>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Month</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monthly Expenses</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Project</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </>
        );
    };

    // Toggle month expansion
    const toggleMonth = (month: string) => {
        setExpandedMonths(prev => ({
            ...prev,
            [month]: !prev[month]
        }));
    };

    // Calculate monthly total
    const calculateMonthlyTotal = (items: CompanyExpense[]): number => {
        return items.reduce((sum, item) => sum + item.amount, 0);
    };
    
    // Calculate total general expenses
    const calculateTotalGeneralExpenses = (): number => {
        return generalExpensesData.reduce((sum, item) => sum + item.amount, 0);
    };
    
    // Calculate total VAT amount
    const calculateTotalVATAmount = (): number => {
        return generalExpensesData.reduce((sum, item) => sum + (item.vatAmount || 0), 0);
    };
    
    // Render monthly grouped rows
    const renderMonthlyRows = () => {
        const groupedItems = groupExpensesByMonth(generalExpensesData);
        
        return Object.entries(groupedItems).map(([month, monthItems]) => {
            const isExpanded = expandedMonths[month] || false;
            const monthlyTotal = calculateMonthlyTotal(monthItems as CompanyExpense[]);
            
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
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-600">
                            {monthItems.length > 0 && getProjectName((monthItems[0] as CompanyExpense).projectId || '')}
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
                            <td colSpan={4} className="px-6 py-4 bg-gray-50">
                                <div className="rounded-lg border border-gray-200 overflow-hidden">
                                    <table className="w-full">
                                        <thead className="bg-gray-100">
                                            <tr>
                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">S.No</th>
                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Date</th>
                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Category</th>
                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Description</th>
                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Vendor</th>
                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Invoice Number</th>
                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Project</th>
                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Status</th>
                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                            {(monthItems as CompanyExpense[]).map((item, index) => (
                                                <tr key={item.id} className="hover:bg-white">
                                                    <td className="px-4 py-2 whitespace-nowrap text-right">{index + 1}</td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-right">{formatDate(item.date) || '-'}</td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-right">{item.category || '-'}</td>
                                                    <td className="px-4 py-2 text-right">{item.description || '-'}</td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-right">{item.vendor || '-'}</td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-right">{item.invoiceNumber || '-'}</td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-right"><FontCurrency amount={item.amount || 0} /></td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-right">
                                                        <span className="text-sm text-gray-600">{getProjectName(item.projectId || '')}</span>
                                                    </td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-right">
                                                        <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(item.status || 'pending')}`}>
                                                            {getStatusText(item.status || 'pending')}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2 whitespace-nowrap space-x-2 text-right">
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
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{title} (General Expenses Only)</h1>
                <button
                    onClick={() => setShowForm(true)}
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                >
                    Add Expense
                </button>
            </div>
            
            {/* Total Expenses Summary Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className={`rounded-xl shadow-lg p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'} border border-gray-200`}>
                    <div className="flex items-center">
                        <div className="p-3 rounded-lg bg-blue-100 text-blue-600">
                            <Wallet size={24} />
                        </div>
                        <div className="ml-4">
                            <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Expenses</p>
                            <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                <FontCurrency amount={calculateTotalGeneralExpenses()} />
                            </p>
                        </div>
                    </div>
                </div>
                
                <div className={`rounded-xl shadow-lg p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'} border border-gray-200`}>
                    <div className="flex items-center">
                        <div className="p-3 rounded-lg bg-green-100 text-green-600">
                            <TrendingUp size={24} />
                        </div>
                        <div className="ml-4">
                            <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total VAT</p>
                            <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                <FontCurrency amount={calculateTotalVATAmount()} />
                            </p>
                        </div>
                    </div>
                </div>
                
                <div className={`rounded-xl shadow-lg p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'} border border-gray-200`}>
                    <div className="flex items-center">
                        <div className="p-3 rounded-lg bg-purple-100 text-purple-600">
                            <FileText size={24} />
                        </div>
                        <div className="ml-4">
                            <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Entries</p>
                            <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                {generalExpensesData.length}
                            </p>
                        </div>
                    </div>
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
                {generalExpensesData && generalExpensesData.length > 0 ? (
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
                        <p className={`text-gray-500 ${isDarkMode ? 'dark:text-gray-400' : ''}`}>
                            No general expenses available. General expenses are company expenses not associated with any project.
                        </p>
                        <button
                            onClick={() => setShowForm(true)}
                            className="mt-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                        >
                            Add your first expense
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default GeneralExpenses;
