import React, { useState, useEffect } from 'react';
import { LabourPayment } from '../types';
import { FontCurrency, RiyalSymbol } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';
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

// Helper function to group payments by month
const groupPaymentsByMonth = (payments: LabourPayment[]): Record<string, LabourPayment[]> => {
    const grouped: Record<string, LabourPayment[]> = {};
    
    payments.forEach(payment => {
        const monthKey = formatMonth(payment.date);
        if (!grouped[monthKey]) {
            grouped[monthKey] = [];
        }
        grouped[monthKey].push(payment);
    });
    
    // Sort months chronologically
    const sortedGrouped: Record<string, LabourPayment[]> = {};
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

interface LabourPaymentsProps {
    isDarkMode?: boolean;
}

const LabourPayments: React.FC<LabourPaymentsProps> = ({ isDarkMode = false }) => {
    const { labourPayments, projects, saveLabourPayment, deleteLabourPayment } = useAppContext();
    const [showForm, setShowForm] = useState(false);
    const [editingPayment, setEditingPayment] = useState<LabourPayment | null>(null);
    const [formData, setFormData] = useState<Omit<LabourPayment, 'id' | 'totalAmount'>>({
        projectId: '',
        workerName: '',
        hoursWorked: 0,
        hourlyRate: 0,
        date: new Date().toISOString().split('T')[0],
        description: '',
        status: 'pending'
    });
    
    // State to track which months are expanded
    const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});

    // Add ESC key listener to close form
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowForm(false);
                setEditingPayment(null);
            }
        };

        if (showForm) {
            window.addEventListener('keydown', handleEsc);
        }

        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [showForm]);

    const calculateTotal = (hours: number, rate: number): number => {
        return hours * rate;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const totalAmount = calculateTotal(formData.hoursWorked, formData.hourlyRate);

        try {
            const payload: Partial<LabourPayment> = {
                ...formData,
                id: editingPayment?.id,
                totalAmount
            };
            await saveLabourPayment(payload);
            resetForm();
        } catch (err: any) {
            console.error('Failed to save labour payment', err);
            alert(err?.message || 'Failed to save labour payment');
        }
    };

    const handleEdit = (payment: LabourPayment) => {
        setEditingPayment(payment);
        setFormData({
            projectId: payment.projectId,
            workerName: payment.workerName,
            hoursWorked: payment.hoursWorked,
            hourlyRate: payment.hourlyRate,
            date: payment.date,
            description: payment.description,
            status: payment.status
        });
        setShowForm(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await deleteLabourPayment(id as any);
        } catch (err: any) {
            console.error('Failed to delete labour payment', err);
            alert(err?.message || 'Failed to delete labour payment');
        }
    };

    const resetForm = () => {
        setFormData({
            projectId: '',
            workerName: '',
            hoursWorked: 0,
            hourlyRate: 0,
            date: new Date().toISOString().split('T')[0],
            description: '',
            status: 'pending'
        });
        setEditingPayment(null);
        setShowForm(false);
    };

    // Toggle month expansion
    const toggleMonth = (month: string) => {
        setExpandedMonths(prev => ({
            ...prev,
            [month]: !prev[month]
        }));
    };

    // Calculate monthly total
    const calculateMonthlyTotal = (payments: LabourPayment[]): number => {
        return payments.reduce((sum, payment) => sum + payment.totalAmount, 0);
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Labour Payments</h1>
                <button
                    onClick={() => setShowForm(true)}
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                >
                    Add Payment
                </button>
            </div>

            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingPayment ? 'Edit Payment' : 'Add Payment'}
                            </h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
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
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Worker Name</label>
                                    <input
                                        type="text"
                                        value={formData.workerName}
                                        onChange={(e) => setFormData({ ...formData, workerName: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Hours Worked</label>
                                        <input
                                            type="number"
                                            value={formData.hoursWorked}
                                            onChange={(e) => setFormData({ ...formData, hoursWorked: Number(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Hourly Rate (<RiyalSymbol />)</label>
                                        <input
                                            type="number"
                                            value={formData.hourlyRate}
                                            onChange={(e) => setFormData({ ...formData, hourlyRate: Number(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                                    <input
                                        type="date"
                                        value={formData.date}
                                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Description</label>
                                    <textarea
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        rows={3}
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                    <select
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value as 'pending' | 'paid' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="paid">Paid</option>
                                    </select>
                                </div>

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
                                        <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>Yes, this payment requires an invoice</span>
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
                                                                console.error('File selection failed:', error);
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
                                                            console.error('File selection failed:', error);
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

                                <div className="flex justify-end space-x-2">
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
                                        {editingPayment ? 'Update' : 'Create'}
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
                            <th className={`px-6 py-3 text-center text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Monthly Expenses</th>
                            <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {(() => {
                            const groupedPayments = groupPaymentsByMonth(labourPayments);
                            
                            return Object.entries(groupedPayments).map(([month, monthPayments]) => {
                                const isExpanded = expandedMonths[month] || false;
                                const monthlyTotal = calculateMonthlyTotal(monthPayments);
                                
                                return (
                                    <React.Fragment key={month}>
                                        <tr 
                                            className={`hover:bg-gray-50 cursor-pointer ${isDarkMode ? 'hover:bg-gray-100' : ''}`}
                                            onClick={() => toggleMonth(month)}
                                        >
                                            <td className="px-6 py-4 whitespace-nowrap text-right font-medium">
                                                {month}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center font-semibold">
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
                                                                    <th className={`px-4 py-2 text-center text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>S.No</th>
                                                                    <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Date</th>
                                                                    <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Worker</th>
                                                                    <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Project</th>
                                                                    <th className={`px-4 py-2 text-center text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Hours</th>
                                                                    <th className={`px-4 py-2 text-center text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Rate</th>
                                                                    <th className={`px-4 py-2 text-center text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Total</th>
                                                                    <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Status</th>
                                                                    <th className={`px-4 py-2 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-gray-200">
                                                                {monthPayments.map((payment, index) => (
                                                                    <tr key={payment.id} className="hover:bg-white">
                                                                        <td className="px-4 py-2 whitespace-nowrap text-center">{index + 1}</td>
                                                                        <td className="px-4 py-2 whitespace-nowrap text-right">{formatDate(payment.date)}</td>
                                                                        <td className="px-4 py-2 whitespace-nowrap text-right">{payment.workerName}</td>
                                                                        <td className={`px-4 py-2 whitespace-nowrap text-right ${isDarkMode ? 'text-gray-300' : 'text-gray-900'}`}>
                                                                            {projects.find(p => p.id === payment.projectId)?.name || payment.projectId}
                                                                        </td>
                                                                        <td className="px-4 py-2 whitespace-nowrap text-center">{payment.hoursWorked}</td>
                                                                        <td className="px-4 py-2 whitespace-nowrap text-center"><FontCurrency amount={payment.hourlyRate} /></td>
                                                                        <td className="px-4 py-2 whitespace-nowrap text-center"><FontCurrency amount={payment.totalAmount} /></td>
                                                                        <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                            <span className={`px-2 py-1 rounded-full text-xs ${payment.status === 'paid'
                                                                                ? 'bg-green-100 text-green-800'
                                                                                : 'bg-yellow-100 text-yellow-800'
                                                                                }`}>
                                                                                {payment.status === 'paid' ? 'Paid' : 'Pending'}
                                                                            </span>
                                                                        </td>
                                                                        <td className="px-4 py-2 whitespace-nowrap space-x-2 text-right">
                                                                            <button
                                                                                onClick={() => handleEdit(payment)}
                                                                                className="text-blue-600 hover:text-blue-900 ml-2"
                                                                            >
                                                                                Edit
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleDelete(payment.id)}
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
                        })()}
                        
                        {labourPayments.length === 0 && (
                            <tr>
                                <td colSpan={3} className="px-6 py-4 text-center text-gray-500">
                                    No labour payments found
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default LabourPayments;
