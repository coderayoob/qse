import React, { useState, useEffect } from 'react';
import { Building, User, Truck, Plus, Edit3, Trash2 } from 'lucide-react';
import { Vendor } from '../types';
import { useAppContext } from '../contexts/AppContext';

interface VendorsProps {
    isDarkMode?: boolean;
}

const Vendors: React.FC<VendorsProps> = ({ isDarkMode = false }) => {
    const { vendors, setVendors } = useAppContext();
    const [viewMode, setViewMode] = useState<'client' | 'subcontractor' | 'supplier'>('client');
    const [showVendorForm, setShowVendorForm] = useState(false);
    const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
    const [vendorForm, setVendorForm] = useState<Omit<Vendor, 'id' | 'payments' | 'projects'>>({
        company: '',
        email: '',
        phone: '',
        type: 'client',
        specialty: '',
        rate: 0,
        status: 'active',
        vatNumber: '',
        address: '',
        requiresInvoice: false,
        invoiceAttachment: '',
        contactPerson: '',
        commercialRegistration: '',
        name: ''
    });

    // Add ESC key listener to close form
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowVendorForm(false);
                setEditingVendor(null);
            }
        };

        if (showVendorForm) {
            window.addEventListener('keydown', handleEsc);
        }

        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [showVendorForm]);

    const handleVendorSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const vendorId = editingVendor ? editingVendor.id : `vendor-${Date.now()}`;
        
        const newVendor: Vendor = {
            ...vendorForm,
            id: vendorId,
            payments: editingVendor ? editingVendor.payments : [],
            projects: editingVendor ? editingVendor.projects : []
        };

        if (editingVendor) {
            setVendors(vendors.map(v => v.id === editingVendor.id ? newVendor : v));
        } else {
            setVendors([...vendors, newVendor]);
        }
        
        resetVendorForm();
    };

    const resetVendorForm = () => {
        setVendorForm({
            company: '',
            email: '',
            phone: '',
            type: 'client',
            specialty: '',
            rate: 0,
            status: 'active',
            vatNumber: '',
            address: '',
            requiresInvoice: false,
            invoiceAttachment: '',
            contactPerson: '',
            commercialRegistration: '',
            name: ''
        });
        setEditingVendor(null);
        setShowVendorForm(false);
    };

    const handleEditVendor = (vendor: Vendor) => {
        setEditingVendor(vendor);
        setVendorForm({
            name: vendor.name,
            company: vendor.company,
            email: vendor.email,
            phone: vendor.phone,
            type: vendor.type,
            specialty: vendor.specialty || '',
            rate: vendor.rate || 0,
            status: vendor.status,
            vatNumber: vendor.vatNumber || '',
            address: vendor.address || '',
            requiresInvoice: vendor.requiresInvoice || false,
            invoiceAttachment: vendor.invoiceAttachment || '',
            contactPerson: vendor.contactPerson || '',
            commercialRegistration: vendor.commercialRegistration || ''
        });
        setShowVendorForm(true);
    };

    const handleDeleteVendor = (vendorId: string) => {
        if (window.confirm('Are you sure you want to delete this vendor? This action cannot be undone.')) {
            setVendors(vendors.filter(v => v.id !== vendorId));
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return 'bg-green-100 text-green-800';
            case 'inactive': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getTypeIcon = (type: 'client' | 'subcontractor' | 'supplier') => {
        return type === 'client' ? <Building size={20} /> : type === 'subcontractor' ? <User size={20} /> : <Truck size={20} />;
    };

    const getTypeColor = (type: 'client' | 'subcontractor' | 'supplier') => {
        return type === 'client' ? 'bg-blue-100 text-blue-800' : type === 'subcontractor' ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800';
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Vendors & Clients</h1>
                <button
                    onClick={() => setShowVendorForm(true)}
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors flex items-center"
                >
                    <Plus size={18} className="mr-2" />
                    Add Vendor
                </button>
            </div>

            {/* View Toggle */}
            <div className="flex mb-6">
                <button
                    onClick={() => setViewMode('client')}
                    className={`px-4 py-2 rounded-l-lg transition-colors ${
                        viewMode === 'client'
                            ? 'bg-blue-500 text-white'
                            : isDarkMode
                                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                >
                    Clients
                </button>
                <button
                    onClick={() => setViewMode('subcontractor')}
                    className={`px-4 py-2 transition-colors ${
                        viewMode === 'subcontractor'
                            ? 'bg-blue-500 text-white'
                            : isDarkMode
                                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                >
                    Subcontractors
                </button>
                <button
                    onClick={() => setViewMode('supplier')}
                    className={`px-4 py-2 rounded-r-lg transition-colors ${
                        viewMode === 'supplier'
                            ? 'bg-blue-500 text-white'
                            : isDarkMode
                                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                >
                    Suppliers
                </button>
            </div>

            {/* Vendor Form Modal */}
            {showVendorForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingVendor ? 'Edit Vendor' : 'Add Vendor'}
                            </h2>
                            <form onSubmit={handleVendorSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Type</label>
                                    <div className="flex space-x-4">
                                        <label className={`flex items-center ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            <input
                                                type="radio"
                                                name="type"
                                                value="client"
                                                checked={vendorForm.type === 'client'}
                                                onChange={() => setVendorForm({ ...vendorForm, type: 'client' })}
                                                className="mr-2"
                                            />
                                            <span>Client</span>
                                        </label>
                                        <label className={`flex items-center ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            <input
                                                type="radio"
                                                name="type"
                                                value="subcontractor"
                                                checked={vendorForm.type === 'subcontractor'}
                                                onChange={() => setVendorForm({ ...vendorForm, type: 'subcontractor' })}
                                                className="mr-2"
                                            />
                                            <span>Subcontractor</span>
                                        </label>
                                        <label className={`flex items-center ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            <input
                                                type="radio"
                                                name="type"
                                                value="supplier"
                                                checked={vendorForm.type === 'supplier'}
                                                onChange={() => setVendorForm({ ...vendorForm, type: 'supplier' })}
                                                className="mr-2"
                                            />
                                            <span>Supplier</span>
                                        </label>
                                    </div>
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Company Name</label>
                                    <input
                                        type="text"
                                        value={vendorForm.company}
                                        onChange={(e) => setVendorForm({ ...vendorForm, company: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Contact Person</label>
                                    <input
                                        type="text"
                                        value={vendorForm.contactPerson || ''}
                                        onChange={(e) => setVendorForm({ ...vendorForm, contactPerson: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Email</label>
                                        <input
                                            type="email"
                                            value={vendorForm.email}
                                            onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Phone</label>
                                        <input
                                            type="tel"
                                            value={vendorForm.phone}
                                            onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>VAT Number</label>
                                    <input
                                        type="text"
                                        value={vendorForm.vatNumber}
                                        onChange={(e) => setVendorForm({ ...vendorForm, vatNumber: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Commercial Registration (CR)</label>
                                    <input
                                        type="text"
                                        value={vendorForm.commercialRegistration || ''}
                                        onChange={(e) => setVendorForm({ ...vendorForm, commercialRegistration: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Address</label>
                                    <textarea
                                        value={vendorForm.address}
                                        onChange={(e) => setVendorForm({ ...vendorForm, address: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        rows={3}
                                    />
                                </div>

                                {vendorForm.type === 'subcontractor' && (
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Specialty</label>
                                            <input
                                                type="text"
                                                value={vendorForm.specialty}
                                                onChange={(e) => setVendorForm({ ...vendorForm, specialty: e.target.value })}
                                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Hourly Rate (ر.س)</label>
                                            <input
                                                type="number"
                                                value={vendorForm.rate}
                                                onChange={(e) => setVendorForm({ ...vendorForm, rate: Number(e.target.value) })}
                                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                                required
                                            />
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                    <select
                                        value={vendorForm.status}
                                        onChange={(e) => setVendorForm({ ...vendorForm, status: e.target.value as 'active' | 'inactive' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </div>

                                {/* Documents Option */}
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Documents</label>
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={vendorForm.requiresInvoice}
                                            onChange={(e) => setVendorForm({ ...vendorForm, requiresInvoice: e.target.checked })}
                                            className="mr-2"
                                        />
                                        <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>This vendor requires documents</span>
                                    </div>
                                </div>

                                {/* Document Attachment */}
                                {vendorForm.requiresInvoice && (
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Document Attachment</label>
                                        <div className="flex space-x-2">
                                            <input
                                                type="text"
                                                value={vendorForm.invoiceAttachment}
                                                onChange={(e) => setVendorForm(prev => ({ ...prev, invoiceAttachment: e.target.value }))}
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
                                                                    title: 'Select Document File',
                                                                    filters: [
                                                                        { name: 'All Files', extensions: ['*'] },
                                                                        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp'] },
                                                                        { name: 'Documents', extensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx'] }
                                                                    ],
                                                                    properties: ['openFile']
                                                                });
                                                                
                                                                if (!result.canceled && result.filePaths?.length && result.filePaths![0]) {
                                                                    setVendorForm(prev => ({ ...prev, invoiceAttachment: result.filePaths![0] }));
                                                                }
                                                            } catch (error) {
                                                                if (process.env.NODE_ENV === 'development') {
                                                                    console.error('File selection failed:', error);
                                                                }
                                                            }
                                                        }
                                                    }}
                                                    className={`px-3 py-2 rounded-lg transition-colors ${isDarkMode ? 'bg-gray-600 text-white hover:bg-gray-500' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                                                >
                                                    Browse
                                                </button>
                                            )}
                                        </div>
                                        <p className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Enter the file path or URL to the document attachment</p>
                                    </div>
                                )}

                                <div className="flex justify-end space-x-3">
                                    <button
                                        type="button"
                                        onClick={resetVendorForm}
                                        className={`px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingVendor ? 'Update Vendor' : 'Add Vendor'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Vendors Grid View */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {vendors
                    .filter(vendor => vendor.type === viewMode)
                    .map((vendor) => (
                        <div
                            key={vendor.id}
                            className={`rounded-lg shadow-lg p-6 hover:shadow-xl transition-all duration-300 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border border-gray-200'}`}
                        >
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center">
                                    <div className={`p-2 rounded-full mr-3 ${getTypeColor(vendor.type)}`}>
                                        {getTypeIcon(vendor.type)}
                                    </div>
                                    <div>
                                        <h3 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{vendor.company}</h3>
                                        {vendor.name && vendor.name !== vendor.company && (
                                            <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{vendor.name}</p>
                                        )}
                                    </div>
                                </div>
                                <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(vendor.status)}`}>
                                    {vendor.status}
                                </span>
                            </div>

                            <div className="space-y-2 mb-4">
                                {vendor.contactPerson && (
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Contact: {vendor.contactPerson}</p>
                                )}
                                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{vendor.email}</p>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{vendor.phone}</p>
                                {vendor.vatNumber && (
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>VAT: {vendor.vatNumber}</p>
                                )}
                                {vendor.commercialRegistration && (
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>CR: {vendor.commercialRegistration}</p>
                                )}
                                {vendor.address && (
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Address: {vendor.address}</p>
                                )}
                                {vendor.requiresInvoice && (
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                        Documents Required: Yes
                                        {vendor.invoiceAttachment && (
                                            <span> - <a href={vendor.invoiceAttachment} target="_blank" rel="noopener noreferrer" className={`hover:underline ${isDarkMode ? 'text-blue-400' : 'text-blue-500'}`}>View Document</a></span>
                                        )}
                                    </p>
                                )}
                                {vendor.type === 'subcontractor' && (
                                    <>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{vendor.specialty}</p>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Rate: {vendor.rate} ر.س/hour</p>
                                    </>
                                )}
                            </div>

                            <div className={`flex justify-between text-sm mb-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                <span>Projects: {vendor.projects.length}</span>
                                <span>Payments: {vendor.payments.length}</span>
                            </div>

                            <div className="flex space-x-2">
                                <button
                                    onClick={() => handleEditVendor(vendor)}
                                    className="flex-1 bg-gray-500 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors text-sm flex items-center justify-center"
                                >
                                    <Edit3 size={14} className="mr-1" />
                                    Edit
                                </button>
                                <button
                                    onClick={() => handleDeleteVendor(vendor.id)}
                                    className="flex-1 bg-red-500 text-white py-2 rounded-lg hover:bg-red-600 transition-colors text-sm flex items-center justify-center"
                                >
                                    <Trash2 size={14} className="mr-1" />
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
            </div>

            {vendors.filter(vendor => vendor.type === viewMode).length === 0 && (
                <div className="text-center py-12">
                    <div className="mb-4">
                        {viewMode === 'client' ? (
                            <Building size={48} className="mx-auto text-gray-400" />
                        ) : viewMode === 'subcontractor' ? (
                            <User size={48} className="mx-auto text-gray-400" />
                        ) : (
                            <Truck size={48} className="mx-auto text-gray-400" />
                        )}
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No {viewMode === 'client' ? 'clients' : viewMode === 'subcontractor' ? 'subcontractors' : 'suppliers'} found</h3>
                    <p className="text-gray-500">Get started by adding a new {viewMode === 'client' ? 'client' : viewMode === 'subcontractor' ? 'subcontractor' : 'supplier'}.</p>
                    <button
                        onClick={() => setShowVendorForm(true)}
                        className="mt-4 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                    >
                        <Plus size={16} className="inline mr-1" />
                        Add {viewMode === 'client' ? 'Client' : viewMode === 'subcontractor' ? 'Subcontractor' : 'Supplier'}
                    </button>
                </div>
            )}
        </div>
    );
};

export default Vendors;