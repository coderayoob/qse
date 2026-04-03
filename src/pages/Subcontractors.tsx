import React, { useState, useEffect } from 'react';

import { Subcontractor, SubcontractorPayment, Project } from '../types';
import { calculateVAT } from '../utils/vat';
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
const groupPaymentsByMonth = (payments: SubcontractorPayment[]): Record<string, SubcontractorPayment[]> => {
    const grouped: Record<string, SubcontractorPayment[]> = {};
    
    payments.forEach(payment => {
        const monthKey = formatMonth(payment.date);
        if (!grouped[monthKey]) {
            grouped[monthKey] = [];
        }
        grouped[monthKey].push(payment);
    });
    
    // Sort months chronologically
    const sortedGrouped: Record<string, SubcontractorPayment[]> = {};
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

// Calculate monthly total
const calculateMonthlyTotal = (payments: SubcontractorPayment[]): number => {
    return payments.reduce((sum, payment) => sum + payment.amount, 0);
};

interface SubcontractorsProps {
    isDarkMode?: boolean;
}

const Subcontractors: React.FC<SubcontractorsProps> = ({ isDarkMode = false }) => {
    const {
        subcontractors,
        projects,
        vendors,
        saveSubcontractor,
        deleteSubcontractor,
        saveSubcontractorPayment,
        deleteSubcontractorPayment
    } = useAppContext();
    const [viewMode, setViewMode] = useState<'list' | 'detail' | 'project'>('list');
    const [selectedSubcontractor, setSelectedSubcontractor] = useState<Subcontractor | null>(null);
    const [selectedProject, setSelectedProject] = useState<Project | null>(null);
    const [showSubcontractorForm, setShowSubcontractorForm] = useState(false);
    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [subcontractorToDelete, setSubcontractorToDelete] = useState<Subcontractor | null>(null);
    const [editingSubcontractor, setEditingSubcontractor] = useState<Subcontractor | null>(null);
    const [editingPayment, setEditingPayment] = useState<SubcontractorPayment | null>(null);
    
    // State to track which months are expanded in the monthly view
    const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});

    const [subcontractorForm, setSubcontractorForm] = useState<Omit<Subcontractor, 'id' | 'payments'>>({
        company: '',
        email: '',
        phone: '',
        specialty: '',
        rate: 0,
        status: 'active',
        vendorId: '' // Add vendorId field
    });

    const [paymentForm, setPaymentForm] = useState<Omit<SubcontractorPayment, 'id'>>({
        subcontractorId: '',
        projectId: '',
        amount: 0,
        date: new Date().toISOString().split('T')[0],
        description: '',
        status: 'pending',
        invoiceNumber: '',
        includeVAT: false,
        vatAmount: 0,
        requiresInvoice: false,
        invoiceAttachment: ''
    });

    // Add ESC key listener to close forms
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowSubcontractorForm(false);
                setShowPaymentForm(false);
                setEditingSubcontractor(null);
                setEditingPayment(null);
            }
        };

        if (showSubcontractorForm || showPaymentForm) {
            window.addEventListener('keydown', handleEsc);
        }

        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [showSubcontractorForm, showPaymentForm]);

    useEffect(() => {
        if (!selectedSubcontractor) return;
        const currentId = String(selectedSubcontractor.id || '').trim();
        const latest = subcontractors.find(s => String(s.id || '').trim() === currentId);
        if (latest) setSelectedSubcontractor(latest);
    }, [subcontractors, selectedSubcontractor]);

    // Toggle month expansion
    const toggleMonth = (month: string) => {
        setExpandedMonths(prev => ({
            ...prev,
            [month]: !prev[month]
        }));
    };

    const handleSubcontractorSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingSubcontractor) {
                const payload: Subcontractor = {
                    ...editingSubcontractor,
                    ...subcontractorForm,
                    vendorId: subcontractorForm.vendorId || undefined,
                    payments: editingSubcontractor.payments || []
                };
                await saveSubcontractor(payload);
                if (selectedSubcontractor?.id === editingSubcontractor.id) {
                    setSelectedSubcontractor(payload);
                }
            } else {
                await saveSubcontractor({
                    ...subcontractorForm,
                    vendorId: subcontractorForm.vendorId || undefined,
                    payments: []
                });
            }
            resetSubcontractorForm();
        } catch (err) {
            console.error('Failed to save subcontractor', err);
        }
    };

    const handlePaymentSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSubcontractor) return;

        try {
            if (editingPayment) {
                await saveSubcontractorPayment({
                    ...paymentForm,
                    id: editingPayment.id,
                    subcontractorId: selectedSubcontractor.id
                });
            } else {
                await saveSubcontractorPayment({
                    ...paymentForm,
                    subcontractorId: selectedSubcontractor.id
                });
            }

            resetPaymentForm();
        } catch (err) {
            console.error('Failed to save subcontractor payment', err);
        }
    };

    const resetSubcontractorForm = () => {
        setSubcontractorForm({
            company: '',
            email: '',
            phone: '',
            specialty: '',
            rate: 0,
            status: 'active',
            vendorId: '' // Reset vendorId field
        });
        setEditingSubcontractor(null);
        setShowSubcontractorForm(false);
    };

    const resetPaymentForm = () => {
        setPaymentForm({
            subcontractorId: '',
            projectId: '',
            amount: 0,
            date: new Date().toISOString().split('T')[0],
            description: '',
            status: 'pending',
            invoiceNumber: '',
            includeVAT: false,
            vatAmount: 0,
            requiresInvoice: false,
            invoiceAttachment: ''
        });
        setEditingPayment(null);
        setShowPaymentForm(false);
    };

    const getTotalPaid = (payments: SubcontractorPayment[]) => {
        return payments.filter(p => p.status === 'paid').reduce((sum, payment) => sum + payment.amount, 0);
    };

    const getPendingAmount = (payments: SubcontractorPayment[]) => {
        return payments.filter(p => p.status === 'pending').reduce((sum, payment) => sum + payment.amount, 0);
    };

    const getProjectsBySubcontractor = (subcontractor: Subcontractor) => {
        const projectMap = new Map<string, { project: Project; payments: SubcontractorPayment[] }>();
        
        subcontractor.payments.forEach(payment => {
            const project = projects.find(p => p.id === payment.projectId);
            if (project) {
                if (!projectMap.has(project.id)) {
                    projectMap.set(project.id, { project, payments: [] });
                }
                projectMap.get(project.id)!.payments.push(payment);
            }
        });
        
        return Array.from(projectMap.values());
    };

    const getProjectTotal = (payments: SubcontractorPayment[]) => {
        return payments.reduce((sum, payment) => sum + payment.amount, 0);
    };

    const getProjectPaid = (payments: SubcontractorPayment[]) => {
        return payments.filter(p => p.status === 'paid').reduce((sum, payment) => sum + payment.amount, 0);
    };

    const getProjectPending = (payments: SubcontractorPayment[]) => {
        return payments.filter(p => p.status === 'pending').reduce((sum, payment) => sum + payment.amount, 0);
    };

    const handleDeleteSubcontractor = (subcontractor: Subcontractor) => {
        setSubcontractorToDelete(subcontractor);
        setShowDeleteConfirm(true);
    };

    const handleDeletePayment = async (paymentId: string) => {
        if (!selectedSubcontractor) return;
        try {
            await deleteSubcontractorPayment(paymentId);
        } catch (err) {
            console.error('Failed to delete subcontractor payment', err);
        }
    };

    const confirmDeleteSubcontractor = async () => {
        if (subcontractorToDelete) {
            try {
                await deleteSubcontractor(subcontractorToDelete.id);
                if (selectedSubcontractor?.id === subcontractorToDelete.id) {
                    setSelectedSubcontractor(null);
                    setViewMode('list');
                }
            } catch (err) {
                console.error('Failed to delete subcontractor', err);
            }
        }
        cancelDeleteSubcontractor();
    };

    const cancelDeleteSubcontractor = () => {
        setShowDeleteConfirm(false);
        setSubcontractorToDelete(null);
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Subcontractors</h1>
                <button
                    onClick={() => setShowSubcontractorForm(true)}
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                >
                    Add Subcontractor
                </button>
            </div>

            {/* Delete Confirmation Modal */}
            {showDeleteConfirm && subcontractorToDelete && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg p-6 w-full max-w-md ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Confirm Deletion</h2>
                        <p className={`mb-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                            Are you sure you want to delete subcontractor <strong>{subcontractorToDelete.company}</strong>? 
                            This action cannot be undone and will remove all associated payment records.
                        </p>
                        <div className="flex justify-end space-x-2">
                            <button
                                onClick={cancelDeleteSubcontractor}
                                className={`px-4 py-2 rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDeleteSubcontractor}
                                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Subcontractor Form Modal */}
            {showSubcontractorForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingSubcontractor ? 'Edit Subcontractor' : 'Add Subcontractor'}
                            </h2>
                            <form onSubmit={handleSubcontractorSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Select from Vendors/Clients</label>
                                    <select
                                        value={subcontractorForm.vendorId}
                                        onChange={(e) => {
                                            const vendorId = e.target.value;
                                            
                                            // If a vendor is selected, populate the form with vendor data
                                            if (vendorId) {
                                                const vendor = vendors.find(v => v.id === vendorId);
                                                if (vendor) {
                                                    setSubcontractorForm({
                                                        company: vendor.company,
                                                        email: vendor.email,
                                                        phone: vendor.phone,
                                                        specialty: vendor.specialty || '',
                                                        rate: vendor.rate || 0,
                                                        status: vendor.status,
                                                        vendorId: vendorId // Set the vendorId
                                                    });
                                                }
                                            } else {
                                                // If no vendor is selected, clear the form fields
                                                setSubcontractorForm({
                                                    company: '',
                                                    email: '',
                                                    phone: '',
                                                    specialty: '',
                                                    rate: 0,
                                                    status: 'active',
                                                    vendorId: '' // Clear the vendorId
                                                });
                                            }
                                        }}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                    >
                                        <option value="">Add New Subcontractor</option>
                                        {vendors
                                            .filter(vendor => vendor.type === 'subcontractor' || vendor.type === 'client')
                                            .map(vendor => (
                                                <option key={vendor.id} value={vendor.id}>
                                                    {vendor.company} ({vendor.type === 'subcontractor' ? 'Subcontractor' : 'Client'})
                                                </option>
                                            ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Company Name</label>
                                        <input
                                            type="text"
                                            value={subcontractorForm.company}
                                            onChange={(e) => setSubcontractorForm({ ...subcontractorForm, company: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                            required
                                            readOnly={!!subcontractorForm.vendorId} // Make readonly if vendor is selected
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Email</label>
                                        <input
                                            type="email"
                                            value={subcontractorForm.email}
                                            onChange={(e) => setSubcontractorForm({ ...subcontractorForm, email: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                            required
                                            readOnly={!!subcontractorForm.vendorId} // Make readonly if vendor is selected
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Phone</label>
                                        <input
                                            type="tel"
                                            value={subcontractorForm.phone}
                                            onChange={(e) => setSubcontractorForm({ ...subcontractorForm, phone: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Specialty</label>
                                        <input
                                            type="text"
                                            value={subcontractorForm.specialty}
                                            onChange={(e) => setSubcontractorForm({ ...subcontractorForm, specialty: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Hourly Rate (<RiyalSymbol />)</label>
                                        <input
                                            type="number"
                                            value={subcontractorForm.rate}
                                            onChange={(e) => setSubcontractorForm({ ...subcontractorForm, rate: Number(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                        <select
                                            value={subcontractorForm.status}
                                            onChange={(e) => setSubcontractorForm({ ...subcontractorForm, status: e.target.value as any })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                        >
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetSubcontractorForm}
                                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingSubcontractor ? 'Update' : 'Create'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Payment Form Modal */}
            {showPaymentForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className="text-xl font-bold mb-4 text-gray-800">
                                {editingPayment ? 'Edit Payment' : 'Add Payment'} - {selectedSubcontractor?.company || 'Subcontractor'}
                            </h2>
                            <form onSubmit={handlePaymentSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Project</label>
                                    <select
                                        value={paymentForm.projectId}
                                        onChange={(e) => setPaymentForm({ ...paymentForm, projectId: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                        required
                                    >
                                        <option value="">Select Project</option>
                                        {projects.map(project => (
                                            <option key={project.id} value={project.id}>{project.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Description</label>
                                    <input
                                        type="text"
                                        value={paymentForm.description}
                                        onChange={(e) => setPaymentForm({ ...paymentForm, description: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount (<RiyalSymbol />)</label>
                                        <input
                                            type="number"
                                            value={paymentForm.amount}
                                            onChange={(e) => {
                                                const amount = Number(e.target.value);
                                                setPaymentForm({ 
                                                    ...paymentForm, 
                                                    amount,
                                                    vatAmount: paymentForm.includeVAT ? calculateVAT(amount, true) : 0
                                                });
                                            }}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                                        <input
                                            type="date"
                                            value={paymentForm.date}
                                            onChange={(e) => setPaymentForm({ ...paymentForm, date: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>VAT</label>
                                    <select
                                        value={paymentForm.includeVAT ? 'yes' : 'no'}
                                        onChange={(e) => {
                                            const includeVAT = e.target.value === 'yes';
                                            setPaymentForm({
                                                ...paymentForm,
                                                includeVAT,
                                                vatAmount: includeVAT ? calculateVAT(paymentForm.amount, true) : 0
                                            });
                                        }}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                    >
                                        <option value="no">No</option>
                                        <option value="yes">Yes</option>
                                    </select>
                                </div>
                                {paymentForm.includeVAT && (
                                    <div className="border border-blue-200 bg-blue-50 rounded-lg p-4">
                                        <h3 className="text-sm font-semibold text-blue-900 mb-2">Payment Breakdown (VAT Inclusive)</h3>
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-700">Total Payment (Inc. VAT):</span>
                                                <span className="font-bold"><FontCurrency amount={paymentForm.amount} /></span>
                                            </div>
                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-600">Base Amount:</span>
                                                <span><FontCurrency amount={paymentForm.amount / 1.15} /></span>
                                            </div>
                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-600">VAT (15%):</span>
                                                <span className="text-blue-700"><FontCurrency amount={paymentForm.vatAmount || 0} /></span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Number</label>
                                        <input
                                            type="text"
                                            value={paymentForm.invoiceNumber}
                                            onChange={(e) => setPaymentForm({ ...paymentForm, invoiceNumber: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                        <select
                                            value={paymentForm.status}
                                            onChange={(e) => setPaymentForm({ ...paymentForm, status: e.target.value as any })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                                        >
                                            <option value="pending">Pending</option>
                                            <option value="paid">Paid</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Invoice Option */}
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Requires Invoice</label>
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={paymentForm.requiresInvoice || false}
                                            onChange={(e) => setPaymentForm({ ...paymentForm, requiresInvoice: e.target.checked })}
                                            className="mr-2"
                                        />
                                        <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Yes, this payment requires an invoice</span>
                                    </div>
                                </div>

                                {/* Invoice Attachment */}
                                {(paymentForm.requiresInvoice || false) && (
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Attachment</label>
                                        <input
                                            type="text"
                                            value={paymentForm.invoiceAttachment || ''}
                                            onChange={(e) => setPaymentForm({ ...paymentForm, invoiceAttachment: e.target.value })}
                                            placeholder="Enter file path or URL"
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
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
                                                                    setPaymentForm({ 
                                                                        ...paymentForm, 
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
                                                            setPaymentForm({ 
                                                                ...paymentForm, 
                                                                invoiceAttachment: file.name 
                                                            });
                                                        }
                                                    }
                                                }}
                                                className={`flex-1 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold hover:file:bg-blue-100 ${isDarkMode ? 'text-gray-400 file:bg-blue-900 file:text-blue-200' : 'text-gray-500 file:bg-blue-50 file:text-blue-700'}`}
                                            />
                                            {window.electronAPI && (
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        try {
                                                            const filePath = await selectFile('Select Invoice File');
                                                            if (filePath) {
                                                                setPaymentForm({ 
                                                                    ...paymentForm, 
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

                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetPaymentForm}
                                        className={`px-4 py-2 rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                                    >
                                        {editingPayment ? 'Update Payment' : 'Add Payment'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* List View - All Subcontractors */}
            {viewMode === 'list' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {subcontractors.map((subcontractor) => (
                        <div 
                            key={subcontractor.id} 
                            className={`rounded-lg shadow border hover:shadow-lg transition-shadow ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                        >
                            <div 
                                className="p-6 cursor-pointer"
                                onClick={() => {
                                    setSelectedSubcontractor(subcontractor);
                                    setViewMode('detail');
                                }}
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h3 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{subcontractor.company}</h3>
                                        <p className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{subcontractor.specialty}</p>
                                    </div>
                                    <span className={`px-2 py-1 rounded-full text-xs ${
                                        subcontractor.status === 'active' 
                                            ? (isDarkMode ? 'bg-green-900 text-green-200' : 'bg-green-100 text-green-800') 
                                            : (isDarkMode ? 'bg-red-900 text-red-200' : 'bg-red-100 text-red-800')
                                    }`}>
                                        {subcontractor.status === 'active' ? 'Active' : 'Inactive'}
                                    </span>
                                </div>
                                
                                <div className="space-y-2 mb-4">
                                    <div className="flex justify-between text-sm">
                                        <span className={`${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Projects:</span>
                                        <span className={`font-semibold ${isDarkMode ? 'text-white' : ''}`}>{new Set(subcontractor.payments.map(p => p.projectId)).size}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className={`${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Paid:</span>
                                        <span className={`font-semibold ${isDarkMode ? 'text-green-400' : 'text-green-600'}`}><FontCurrency amount={getTotalPaid(subcontractor.payments)} /></span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-600">Pending:</span>
                                        <span className="font-semibold text-yellow-600"><FontCurrency amount={getPendingAmount(subcontractor.payments)} /></span>
                                    </div>
                                </div>

                                <div className="pt-4 border-t">
                                    <p className="text-xs text-gray-500">{subcontractor.email}</p>
                                    <p className="text-xs text-gray-500">{subcontractor.phone}</p>
                                </div>
                            </div>
                            <div className="px-6 py-3 bg-gray-50 border-t flex justify-end">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteSubcontractor(subcontractor);
                                    }}
                                    className="text-red-500 hover:text-red-700 text-sm font-medium"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Detail View - Project-wise breakdown for selected subcontractor */}
            {viewMode === 'detail' && selectedSubcontractor && (
                <div>
                    <button
                        onClick={() => {
                            setViewMode('list');
                            setSelectedSubcontractor(null);
                        }}
                        className="mb-4 text-blue-600 hover:text-blue-800 flex items-center"
                    >
                        {'<- Back to Subcontractors'}
                    </button>

                    <div className={`rounded-lg shadow border p-6 mb-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{selectedSubcontractor.company}</h2>
                                <p className="text-gray-600">{selectedSubcontractor.company}</p>
                                <p className="text-sm text-gray-500">{selectedSubcontractor.specialty} - <FontCurrency amount={selectedSubcontractor.rate} />/hour</p>
                            </div>
                            <div className="text-right">
                                <span className={`px-3 py-1 rounded-full text-sm ${
                                    selectedSubcontractor.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                }`}>
                                    {selectedSubcontractor.status === 'active' ? 'Active' : 'Inactive'}
                                </span>
                                <div className="mt-2 space-y-1">
                                    <p className="text-sm">Total: <span className="font-semibold"><FontCurrency amount={getProjectTotal(selectedSubcontractor.payments)} /></span></p>
                                    <p className="text-sm">Paid: <span className="font-semibold text-green-600"><FontCurrency amount={getTotalPaid(selectedSubcontractor.payments)} /></span></p>
                                    <p className="text-sm">Pending: <span className="font-semibold text-yellow-600"><FontCurrency amount={getPendingAmount(selectedSubcontractor.payments)} /></span></p>
                                </div>
                            </div>
                        </div>

                        <div className="flex space-x-2">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingSubcontractor(selectedSubcontractor);
                                    setSubcontractorForm({
                                        company: selectedSubcontractor.company,
                                        email: selectedSubcontractor.email,
                                        phone: selectedSubcontractor.phone,
                                        specialty: selectedSubcontractor.specialty,
                                        rate: selectedSubcontractor.rate,
                                        status: selectedSubcontractor.status,
                                        vendorId: selectedSubcontractor.vendorId || '' // Set vendorId if exists
                                    });
                                    setShowSubcontractorForm(true);
                                }}
                                className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                            >
                                Edit Subcontractor
                            </button>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setPaymentForm({ ...paymentForm, subcontractorId: selectedSubcontractor.id });
                                    setShowPaymentForm(true);
                                }}
                                className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                            >
                                Add Payment
                            </button>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteSubcontractor(selectedSubcontractor);
                                }}
                                className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors"
                            >
                                Delete Subcontractor
                            </button>
                        </div>
                    </div>

                    <h3 className="text-xl font-bold text-gray-800 mb-4">Projects</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {getProjectsBySubcontractor(selectedSubcontractor).map(({ project, payments }) => (
                            <div
                                key={project.id}
                                className={`rounded-lg shadow border hover:shadow-lg transition-shadow cursor-pointer ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                                onClick={() => {
                                    setSelectedProject(project);
                                    setViewMode('project');
                                }}
                            >
                                <div className="p-6">
                                    <h4 className={`text-lg font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{project.name}</h4>
                                    <p className={`text-sm mb-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{project.clientId}</p>
                                    
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-600">Expenses:</span>
                                            <span className="font-semibold">{payments.length}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-600">Total:</span>
                                            <span className="font-semibold"><FontCurrency amount={getProjectTotal(payments)} /></span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-600">Paid:</span>
                                            <span className="font-semibold text-green-600"><FontCurrency amount={getProjectPaid(payments)} /></span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-600">Pending:</span>
                                            <span className="font-semibold text-yellow-600"><FontCurrency amount={getProjectPending(payments)} /></span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {getProjectsBySubcontractor(selectedSubcontractor).length === 0 && (
                        <div className={`rounded-lg shadow border p-12 text-center ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                            <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>No projects found for this subcontractor</p>
                        </div>
                    )}
                </div>
            )}

            {/* Project View - All expenses for selected project and subcontractor with monthly segregation */}
            {viewMode === 'project' && selectedSubcontractor && selectedProject && (
                <div>
                    <button
                        onClick={() => {
                            setViewMode('detail');
                            setSelectedProject(null);
                        }}
                        className="mb-4 text-blue-600 hover:text-blue-800 flex items-center"
                    >
                        {'<- Back to Projects'}
                    </button>

                    <div className={`rounded-lg shadow border p-6 mb-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className="mb-4">
                            <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{selectedProject.name}</h2>
                            <p className="text-gray-600">Subcontractor: {selectedSubcontractor.company}</p>
                            <p className="text-sm text-gray-500">{selectedSubcontractor.company}</p>
                        </div>

                        <div className="grid grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                            <div>
                                <p className="text-sm text-gray-600">Total Expenses</p>
                                <p className="text-xl font-bold">
                                    {selectedSubcontractor.payments.filter(p => p.projectId === selectedProject.id).length}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Total Amount</p>
                                <p className="text-xl font-bold">
                                    <FontCurrency amount={getProjectTotal(selectedSubcontractor.payments.filter(p => p.projectId === selectedProject.id))} />
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Paid</p>
                                <p className="text-xl font-bold text-green-600">
                                    <FontCurrency amount={getProjectPaid(selectedSubcontractor.payments.filter(p => p.projectId === selectedProject.id))} />
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Pending</p>
                                <p className="text-xl font-bold text-yellow-600">
                                    <FontCurrency amount={getProjectPending(selectedSubcontractor.payments.filter(p => p.projectId === selectedProject.id))} />
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className={`rounded-lg shadow border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className={`p-6 flex justify-between items-center ${isDarkMode ? 'border-gray-700' : 'border-b'}`}>
                            <h3 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Monthly Expenses</h3>
                            <button
                                onClick={() => {
                                    setPaymentForm({ ...paymentForm, subcontractorId: selectedSubcontractor.id, projectId: selectedProject.id });
                                    setShowPaymentForm(true);
                                }}
                                className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                            >
                                Add Expense
                            </button>
                        </div>
                        
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Month</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monthly Expenses</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {(() => {
                                        const projectPayments = selectedSubcontractor.payments.filter(p => p.projectId === selectedProject.id);
                                        const groupedPayments = groupPaymentsByMonth(projectPayments);
                                        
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
                                                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">S.No</th>
                                                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Date</th>
                                                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Description</th>
                                                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Invoice Number</th>
                                                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                                                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Status</th>
                                                                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                                                            </tr>
                                                                        </thead>
                                                                        <tbody className="divide-y divide-gray-200">
                                                                            {monthPayments.map((payment, index) => (
                                                                                <tr key={payment.id} className="hover:bg-white">
                                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                                                                                        {index + 1}
                                                                                    </td>
                                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                                                                                        {formatDate(payment.date)}
                                                                                    </td>
                                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                                                                                        {payment.description}
                                                                                    </td>
                                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm">
                                                                                        {payment.invoiceNumber}
                                                                                    </td>
                                                                                    <td className="px-4 py-2 whitespace-nowrap text-right text-sm font-medium">
                                                                                        <FontCurrency amount={payment.amount} />
                                                                                    </td>
                                                                                    <td className="px-4 py-2 whitespace-nowrap text-right">
                                                                                        <span className={`px-3 py-1 rounded-full text-xs ${
                                                                                            payment.status === 'paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                                                                        }`}>
                                                                                            {payment.status === 'paid' ? 'Paid' : 'Pending'}
                                                                                        </span>
                                                                                    </td>
                                                                                    <td className="px-4 py-2 whitespace-nowrap space-x-2 text-right">
                                                                                        <button
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                setEditingPayment(payment);
                                                                                                setPaymentForm({
                                                                                                    subcontractorId: payment.subcontractorId,
                                                                                                    projectId: payment.projectId,
                                                                                                    amount: payment.amount,
                                                                                                    date: payment.date,
                                                                                                    description: payment.description,
                                                                                                    status: payment.status,
                                                                                                    invoiceNumber: payment.invoiceNumber,
                                                                                                    includeVAT: payment.includeVAT,
                                                                                                    vatAmount: payment.vatAmount
                                                                                                });
                                                                                                setShowPaymentForm(true);
                                                                                            }}
                                                                                            className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 transition-colors text-sm"
                                                                                        >
                                                                                            Edit
                                                                                        </button>
                                                                                        <button
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                handleDeletePayment(payment.id);
                                                                                            }}
                                                                                            className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition-colors text-sm"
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
                                    
                                    {selectedSubcontractor.payments.filter(p => p.projectId === selectedProject.id).length === 0 && (
                                        <tr>
                                            <td colSpan={3} className="px-6 py-4 text-center text-gray-500">
                                                No expenses recorded for this project
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Subcontractors;
