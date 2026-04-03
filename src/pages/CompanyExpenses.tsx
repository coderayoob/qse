import React, { useState, useEffect, useMemo } from 'react';
import { StaffSalary, PettyCashEntry, CompanyExpense } from '../types';
import { FontCurrency, RiyalSymbol } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';
import { calculateVAT } from '../utils/vat';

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
const groupExpensesByMonth = (expenses: any[]): Record<string, any[]> => {
    const grouped: Record<string, any[]> = {};
    
    expenses.forEach(expense => {
        const monthKey = formatMonth(expense.date);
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
    data: StaffSalary[] | PettyCashEntry[] | CompanyExpense[];
    setData: React.Dispatch<React.SetStateAction<any>>;
    type: 'salary' | 'pettycash' | 'general';
    isDarkMode?: boolean;
}

const CompanyExpenses: React.FC<CompanyExpensesProps> = ({ 
    title, 
    data, 
    setData, 
    type, 
    isDarkMode = false
}) => {
    const {
        projects = [],
        staffList = [],
        amcContracts = [],
        vendors = [],
        subcontractors = [],
        purchases = [],
        cashClearanceRecords = [],
        saveSalary,
        deleteSalary,
        savePettyCash,
        deletePettyCash
    } = useAppContext();
    const [showForm, setShowForm] = useState(false);
    const [editingItem, setEditingItem] = useState<any | null>(null);
    const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});

    const isVatPaymentCategory = (category: string | undefined) => {
        const normalized = String(category || '')
            .trim()
            .toLowerCase()
            .replace(/_/g, '-')
            .replace(/\s+/g, '-');
        return normalized === 'vat-payment' || normalized === 'vatpayment';
    };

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

    // Get vendor name by ID
    const getVendorName = (vendorId: string | undefined) => {
        if (!vendorId || !vendors) return 'Unknown Vendor';
        const vendor = vendors.find(v => v.id === vendorId);
        return vendor ? vendor.company : 'Unknown Vendor';
    };

    // Get staff name by ID
    const getStaffName = (staffId: string | undefined) => {
        if (!staffId) return 'Unknown Staff';
        const staff = staffList.find(s => s.id === staffId);
        return staff ? staff.name : 'Unknown Staff';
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
                    staffId: '',
                    name: '',
                    role: '',
                    amount: 0,
                    date: new Date().toISOString().split('T')[0],
                    basicSalary: 0,
                    otherAllowance: 0,
                    absentDays: 0,
                    overtimeHours: 0,
                    totalAmount: 0,
                    advanceDeduction: 0,
                    advanceDeductionReason: ''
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
            case 'general':
                return {
                    ...baseData,
                    category: '',
                    description: '',
                    amount: 0,
                    date: new Date().toISOString().split('T')[0],
                    vendor: '',
                    receiptNumber: '',
                    status: 'pending' as 'pending' | 'approved' | 'rejected',
                    includeVAT: false,
                    vatAmount: 0,
                    paymentMethod: 'bank_transfer' as 'cash' | 'bank_transfer' | 'credit_card' | 'cheque' // Add payment method field
                };
        }
    };

    const [formData, setFormData] = useState<any>(getInitialFormData());

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (type === 'salary') {
            // For salary records, calculate the total amount
            const basicSalary = formData.basicSalary || 0;
            const otherAllowance = formData.otherAllowance || 0;
            const absentDays = formData.absentDays || 0;
            const overtimeHours = formData.overtimeHours || 0;
            const advanceDeduction = formData.advanceDeduction || 0;
            
            // Calculate hourly rate: (basicSalary / 30) / 8
            const hourlyRate = (basicSalary / 30) / 8;
            
            // Calculate overtime rate: hourlyRate * 1.5
            const overtimeRate = hourlyRate * 1.5;
            
            // Calculate overtime pay: overtimeRate * overtimeHours
            const overtimePay = overtimeRate * overtimeHours;
            
            // Calculate absent day deduction: (basicSalary / 30) * absentDays
            const absentDeduction = (basicSalary / 30) * absentDays;
            
            // Calculate total: basicSalary + otherAllowance + overtimePay - absentDeduction - advanceDeduction
            const totalAmount = basicSalary + otherAllowance + overtimePay - absentDeduction - advanceDeduction;
            
            const salaryData = {
                ...formData,
                totalAmount,
                overtimeRate
            };

            const salaryPayload = editingItem
                ? { ...salaryData, id: editingItem.id }
                : { ...salaryData };
            try {
                await saveSalary(salaryPayload);
                resetForm();
            } catch (error) {
                console.error('Failed to save salary:', error);
                alert('Failed to save salary to database. Please check API/DB connection.');
            }
            return;
        } else {
            if (type === 'pettycash') {
                const pettyCashPayload = editingItem
                    ? { ...formData, id: editingItem.id }
                    : { ...formData };
                await savePettyCash(pettyCashPayload);
                resetForm();
                return;
            }

            if (editingItem) {
                setData(data.map(item =>
                    item.id === editingItem.id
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

    const handleDelete = async (id: string) => {
        if (type === 'salary') {
            try {
                await deleteSalary(id);
            } catch (error) {
                console.error('Failed to delete salary:', error);
                alert('Failed to delete salary from database. Please check API/DB connection.');
            }
            return;
        }
        if (type === 'pettycash') {
            await deletePettyCash(Number(id));
            return;
        }
        setData((data as any).filter((item: any) => item.id !== id));
    };

    const resetForm = () => {
        setFormData(getInitialFormData());
        setEditingItem(null);
        setShowForm(false);
    };

    // Safe project options renderer
    const renderProjectOptions = () => {
        if (!projects || !Array.isArray(projects)) {
            return <option value="">No projects available</option>;
        }

        return (
            <>
                <option value="">General (Not allocated to project)</option>
                {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                ))}
            </>
        );
    };

    const renderForm = () => {
        switch (type) {
            case 'salary':
                return (
                    <>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff Member</label>
                            <select
                                value={formData.staffId || ''}
                                onChange={(e) => {
                                    const selectedStaff = staffList.find(staff => staff.id === e.target.value);
                                    setFormData({ 
                                        ...formData, 
                                        staffId: e.target.value,
                                        name: selectedStaff ? selectedStaff.name : '',
                                        role: selectedStaff ? selectedStaff.role : '',
                                        basicSalary: selectedStaff ? selectedStaff.basicSalary : 0,
                                        otherAllowance: selectedStaff ? (selectedStaff.otherAllowance || 0) : 0
                                    });
                                }}
                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                required
                            >
                                <option value="">Select Staff</option>
                                {staffList.map(staff => (
                                    <option key={staff.id} value={staff.id}>{staff.name} ({staff.staffCode})</option>
                                ))}
                            </select>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Project</label>
                                <select
                                    value={formData.projectId || ''}
                                    onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                >
                                    {renderProjectOptions()}
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Basic Salary</label>
                                <input
                                    type="number"
                                    value={formData.basicSalary || 0}
                                    onChange={(e) => setFormData({ ...formData, basicSalary: Number(e.target.value) })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    required
                                />
                            </div>
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Other Allowance</label>
                                <input
                                    type="number"
                                    value={formData.otherAllowance || 0}
                                    onChange={(e) => setFormData({ ...formData, otherAllowance: Number(e.target.value) })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Absent Days</label>
                                <input
                                    type="number"
                                    value={formData.absentDays || 0}
                                    onChange={(e) => setFormData({ ...formData, absentDays: Number(e.target.value) })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                />
                            </div>
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Overtime Hours</label>
                                <input
                                    type="number"
                                    value={formData.overtimeHours || 0}
                                    onChange={(e) => setFormData({ ...formData, overtimeHours: Number(e.target.value) })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Advance Deduction</label>
                                <input
                                    type="number"
                                    value={formData.advanceDeduction || 0}
                                    onChange={(e) => setFormData({ ...formData, advanceDeduction: Number(e.target.value) })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                />
                            </div>
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Deduction Reason</label>
                                <input
                                    type="text"
                                    value={formData.advanceDeductionReason || ''}
                                    onChange={(e) => setFormData({ ...formData, advanceDeductionReason: e.target.value })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                />
                            </div>
                        </div>
                    </>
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
                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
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
                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Issued To</label>
                            <select
                                value={formData.issuedTo || 'general'}
                                onChange={(e) => setFormData({ ...formData, issuedTo: e.target.value as 'staff' | 'general' })}
                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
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
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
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
                                    <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Mark as outstanding for staff salary</span>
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
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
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
                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                            >
                                <option value="">Select Allocation</option>
                                <option value="company-expense">Company Expense</option>
                                <option value="project">Project</option>
                                <option value="amc">AMC</option>
                            </select>
                        </div>

                        {formData.allocationType === 'project' && (
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Allocate to Project</label>
                                <select
                                    value={formData.allocatedToId || ''}
                                    onChange={(e) => setFormData({ ...formData, allocatedToId: e.target.value })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                >
                                    <option value="">Select Project</option>
                                    {projects.map(project => (
                                        <option key={project.id} value={project.id}>{project.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {formData.allocationType === 'amc' && (
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Allocate to AMC Contract</label>
                                <select
                                    value={formData.allocatedToId || ''}
                                    onChange={(e) => setFormData({ ...formData, allocatedToId: e.target.value })}
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                >
                                    <option value="">Select AMC Contract</option>
                                    {amcContracts && amcContracts
                                        .filter(contract => contract.status === 'active')
                                        .map(contract => (
                                            <option key={contract.id} value={contract.id}>
                                                {getVendorName(contract.vendorId)}
                                            </option>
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
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                >
                                    <option value="">Select Category</option>
                                    <option value="tools-machinery">Tools & Machinery</option>
                                    <option value="stationary">Stationary</option>
                                    <option value="rent">Rent</option>
                                    <option value="utilities">Utilities</option>
                                    <option value="marketing">Marketing</option>
                                    <option value="vat-payment">VAT Payment</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                        )}
                    </>
                );
            case 'general':
                return (
                    <>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Category</label>
                            <select
                                value={formData.category || ''}
                                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                required
                            >
                                <option value="">Select Category</option>
                                <option value="tools-machinery">Tools & Machinery</option>
                                <option value="stationary">Stationary</option>
                                <option value="rent">Rent</option>
                                <option value="utilities">Utilities</option>
                                <option value="marketing">Marketing</option>
                                <option value="vat-payment">VAT Payment</option>
                                <option value="other">Other</option>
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
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount (<RiyalSymbol />)</label>
                                <input
                                    type="number"
                                    value={formData.amount || 0}
                                    onChange={(e) => {
                                        const value = Number(e.target.value);
                                        setFormData({ 
                                            ...formData, 
                                            amount: value,
                                            // Update VAT amount if VAT is included
                                            vatAmount: formData.includeVAT ? value * 0.15 : 0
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
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Payment Method</label>
                            <select
                                value={formData.paymentMethod || 'bank_transfer'}
                                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value as 'cash' | 'bank_transfer' | 'credit_card' | 'cheque' })}
                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                            >
                                <option value="cash">Cash</option>
                                <option value="bank_transfer">Bank Transfer</option>
                                <option value="credit_card">Credit Card</option>
                                <option value="cheque">Cheque</option>
                            </select>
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

                        {/* VAT Inclusion Option */}
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>VAT</label>
                            <div className="flex items-center">
                                <input
                                    type="checkbox"
                                    checked={formData.includeVAT || false}
                                    onChange={(e) => {
                                        const includeVAT = e.target.checked;
                                        setFormData({ 
                                            ...formData, 
                                            includeVAT,
                                            // Calculate VAT amount when checkbox is toggled
                                            vatAmount: includeVAT ? (formData.amount || 0) * 0.15 : 0
                                        });
                                    }}
                                    className="mr-2"
                                />
                                <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Include VAT (15%)</span>
                            </div>
                        </div>

                        {formData.includeVAT && (
                            <div>
                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>VAT Amount</label>
                                <input
                                    type="number"
                                    value={formData.vatAmount || 0}
                                    readOnly
                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-100'}`}
                                />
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
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Date</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Staff</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Role</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Amount</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Actions</th>
                </>
            );
        } else if (type === 'general') {
            return (
                <>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Date</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Category</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Description</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Vendor</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Payment Method</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Amount</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>VAT</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Total</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Date</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Project</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Status</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Actions</th>
                </>
            );
        } else {
            return (
                <>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Date</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Description</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Issued To</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Amount</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Outstanding</th>
                    <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300 bg-gray-700' : 'text-gray-700 bg-gray-50'}`}>Actions</th>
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
        if (type === 'salary') {
            return items.reduce((sum, item) => sum + (item.totalAmount || 0), 0);
        } else if (type === 'general') {
            // For general expenses, calculate total and add net VAT
            const total = items.reduce((sum, item) => sum + (item.amount || 0), 0);
            // Only add net VAT for general expenses type
            return total + netVAT;
        } else {
            return items.reduce((sum, item) => sum + (item.amount || 0), 0);
        }
    };

    // Filter data to only show general expenses (no project) when type is 'general'
    const filteredData = useMemo(() => {
        if (type === 'general') {
            // Only show expenses where projectId is empty/null (general expenses)
            return (data as any[]).filter((item) => !item.projectId || item.projectId === '');
        }
        return data as any[];
    }, [data, type]);

    // Render monthly grouped rows
    const renderMonthlyRows = () => {
        const groupedItems = groupExpensesByMonth(filteredData);

        return Object.entries(groupedItems).map(([month, monthItems]) => {
            const isExpanded = expandedMonths[month] || false;
            const monthlyTotal = calculateMonthlyTotal(monthItems);
            // Calculate original total without VAT adjustment for display purposes
            const originalMonthlyTotal = monthItems.reduce((sum, item) => 
                sum + (type === 'salary' ? (item.totalAmount || 0) : (item.amount || 0)), 0
            );
            
            return (
                <React.Fragment key={month}>
                    <tr 
                        className={`hover:bg-gray-50 cursor-pointer ${isDarkMode ? 'hover:bg-gray-100' : ''}`}
                        onClick={() => toggleMonth(month)}
                    >
                        <td className="px-6 py-4 whitespace-nowrap text-right font-medium">
                            {month}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                            {type === 'general' ? (
                                <div className="flex flex-col items-end">
                                    <span className="font-semibold"><FontCurrency amount={originalMonthlyTotal} /></span>
                                    {netVAT !== 0 && (
                                        <span className="text-sm text-gray-500">
                                            Adjusted: <FontCurrency amount={monthlyTotal} />
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <span className="font-semibold"><FontCurrency amount={monthlyTotal} /></span>
                            )}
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
                                                ) : type === 'general' ? (
                                                    <>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">S.No</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Category</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Description</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Vendor</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Payment Method</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">VAT</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Date</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Project</th>
                                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Status</th>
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
                                            {monthItems.map((item, index: number) => (
                                                <tr key={item.id} className="hover:bg-white">
                                                    {type === 'salary' ? (
                                                        <>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{index + 1}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right font-medium">{getStaffName(item.staffId)}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{item.role || '-'}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{item.staffCode || '-'}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right"><FontCurrency amount={type === 'salary' ? (item.totalAmount || 0) : item.amount} /></td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{formatDate(item.date)}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                <span className="text-sm text-gray-600">{getProjectName(item.projectId || '')}</span>
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap space-x-2 text-right">
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleEdit(item);
                                                                    }}
                                                                    className="text-blue-600 hover:text-blue-900"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDelete(item.id);
                                                                    }}
                                                                    className="text-red-600 hover:text-red-900 ml-2"
                                                                >
                                                                    Delete
                                                                </button>
                                                            </td>
                                                        </>
                                                    ) : type === 'general' ? (
                                                        <>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{index + 1}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{item.category || '-'}</td>
                                                            <td className="px-4 py-2 text-right">{item.description || '-'}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{item.vendor || '-'}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                {item.paymentMethod === 'cash' ? 'Cash' : 
                                                                 item.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 
                                                                 item.paymentMethod === 'credit_card' ? 'Credit Card' : 
                                                                 item.paymentMethod === 'cheque' ? 'Cheque' : 'N/A'}
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                <FontCurrency amount={item.includeVAT && item.vatAmount ? (item.amount - item.vatAmount) : item.amount} />
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                {item.includeVAT && item.vatAmount ? <FontCurrency amount={item.vatAmount} /> : 'N/A'}
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                <FontCurrency amount={item.amount} />
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">{formatDate(item.date) || '-'}</td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                <span className="text-sm text-gray-600">{getProjectName(item.projectId || '')}</span>
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                <span className={`px-2 py-1 rounded-full text-xs ${
                                                                    item.status === 'approved' ? 'bg-green-100 text-green-800' :
                                                                    item.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                                                    'bg-yellow-100 text-yellow-800'
                                                                }`}>
                                                                    {item.status || 'pending'}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-2 whitespace-nowrap space-x-2 text-right">
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleEdit(item);
                                                                    }}
                                                                    className="text-blue-600 hover:text-blue-900"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDelete(item.id);
                                                                    }}
                                                                    className="text-red-600 hover:text-red-900 ml-2"
                                                                >
                                                                    Delete
                                                                </button>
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

    const vatPaymentsTotal = useMemo(() => {
        if (type !== 'general') return 0;
        const generalExpenses = (data as CompanyExpense[])
            .filter(expense => expense && !expense.projectId);
        return generalExpenses
            .filter(expense => expense.status === 'approved' && isVatPaymentCategory(expense.category))
            .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
    }, [type, data]);

    // Calculate net VAT for display in the general expenses section
    const netVAT = useMemo(() => {
        if (type !== 'general') return 0;
        
        // Filter data to only include general expenses for VAT calculation
        const generalExpenses = (data as CompanyExpense[])
          .filter(expense => expense && !expense.projectId);
        
        // Calculate total input VAT (VAT we paid that can be reclaimed)
        const subcontractorVAT = subcontractors
          .flatMap(s => s.payments || [])
          .filter(payment => payment && payment.includeVAT && payment.status === 'paid')
          .reduce((sum, payment) => sum + calculateVAT(payment.amount, true), 0);

        const purchaseVAT = purchases
          .filter(purchase => purchase && purchase.includeVAT && purchase.status === 'delivered')
          .reduce((sum, purchase) => sum + calculateVAT(purchase.totalPrice || 0, true), 0);

        const expenseVAT = generalExpenses
          .filter(expense => expense && expense.includeVAT && expense.status === 'approved')
          .reduce((sum, expense) => sum + calculateVAT(expense.amount, true), 0);

        const cashClearanceVAT = cashClearanceRecords
          .filter(record => record && record.includeVAT)
          .reduce((sum, record) => sum + (record.vatAmount || 0), 0);

        // Calculate total output VAT (VAT we collected from customers)
        const variationVAT = projects
          .flatMap(p => p.variations || [])
          .filter(v => v && v.includeVAT && v.status === 'approved')
          .reduce((sum, v) => sum + calculateVAT(v.amount, true), 0);

        const paymentReceiptVAT = projects
          .flatMap(p => p.paymentReceipts || [])
          .filter(pr => pr && pr.includeVAT)
          .reduce((sum, pr) => sum + calculateVAT(pr.amount, true), 0);

        // Calculate net VAT (Output VAT - Input VAT)
        const outputVAT = variationVAT + paymentReceiptVAT;
        const inputVAT = subcontractorVAT + purchaseVAT + expenseVAT + cashClearanceVAT;
        const netVATBeforePayments = outputVAT - inputVAT;
        return netVATBeforePayments - vatPaymentsTotal;
    }, [type, data, projects, subcontractors, purchases, cashClearanceRecords, vatPaymentsTotal]);

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{title}</h1>
                <div className="flex space-x-2">
                    <button
                        onClick={() => setShowForm(true)}
                        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                    >
                        Add {type === 'salary' ? 'Salary' : type === 'general' ? 'General Expense' : 'Expense'}
                    </button>
                </div>
            </div>

            {/* Net VAT Summary for General Expenses */}
            {type === 'general' && (
                <div className={`rounded-xl shadow-lg p-4 mb-6 ${
                    isDarkMode ? 'bg-gray-800' : 'bg-white'
                }`}>
                    <div className="flex justify-between items-center">
                        <h3 className={`font-semibold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Net VAT Position</h3>
                        <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                            netVAT < 0 
                                ? isDarkMode ? 'bg-blue-900 text-blue-200' : 'bg-blue-100 text-blue-800' 
                                : netVAT > 0
                                    ? isDarkMode ? 'bg-red-900 text-red-200' : 'bg-red-100 text-red-800'
                                    : isDarkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-800'
                        }`}>
                            <FontCurrency amount={netVAT} />
                        </div>
                    </div>
                    <p className={`text-sm mt-1 ${
                        netVAT < 0 
                            ? isDarkMode ? 'text-blue-300' : 'text-blue-600' 
                            : netVAT > 0
                                ? isDarkMode ? 'text-red-300' : 'text-red-600'
                                : isDarkMode ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                        {netVAT < 0 ? 'VAT Reclaimable' : netVAT > 0 ? 'VAT Payable' : 'VAT Balanced'}
                    </p>
                    {vatPaymentsTotal > 0 && (
                        <p className={`text-xs mt-1 ${isDarkMode ? 'text-green-300' : 'text-green-700'}`}>
                            Less VAT Payments: <FontCurrency amount={vatPaymentsTotal} />
                        </p>
                    )}
                    <p className={`text-xs mt-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        This Net VAT amount has been added to the Total Company Expenses.
                    </p>
                </div>
            )}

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
                            {filteredData && filteredData.length > 0 ? (
                                renderMonthlyRows()
                            ) : (
                                <tr>
                                    <td colSpan={3} className="px-6 py-4 text-center">
                                        <p className={`text-gray-500 ${isDarkMode ? 'dark:text-gray-400' : ''}`}>
                                            {type === 'general' 
                                                ? 'No general expenses available. General expenses are company expenses not associated with any project.' 
                                                : 'No data available'}
                                        </p>
                                        <button
                                            onClick={() => setShowForm(true)}
                                            className="mt-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                                        >
                                            Add your first {type === 'salary' ? 'salary' : type === 'general' ? 'general expense' : 'expense'}
                                        </button>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                ) : (
                    <div className="text-center py-8">
                        <p className={`text-gray-500 ${isDarkMode ? 'dark:text-gray-400' : ''}`}>No data available</p>
                        <button
                            onClick={() => setShowForm(true)}
                            className="mt-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                        >
                            Add your first {type === 'salary' ? 'salary' : type === 'general' ? 'general expense' : 'expense'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CompanyExpenses;
