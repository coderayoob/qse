import React, { useState } from 'react';
import { CashClearanceEntry, Staff, StaffSalary, PettyCashEntry } from '../types';
import { FontCurrency, RiyalSymbol } from './Currency';
import { useAppContext } from '../contexts/AppContext';
import { selectFile } from '../utils/fileUpload';

interface CashClearanceProps {
  cashClearanceRecords: CashClearanceEntry[];
  setCashClearanceRecords: React.Dispatch<React.SetStateAction<CashClearanceEntry[]>>;
  staffList: Staff[];
  isDarkMode?: boolean;
}

const CashClearance: React.FC<CashClearanceProps> = ({ 
  cashClearanceRecords, 
  setCashClearanceRecords, 
  staffList,
  isDarkMode = false 
}) => {
  const { 
    projects = [], 
    amcContracts = [], 
    vendors = [], 
    saveCashClearance,
    deleteCashClearance,
    setSalaries, 
    pettyCashRecords, 
    setPettyCashRecords 
  } = useAppContext();
  
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<CashClearanceEntry | null>(null);
  const [formData, setFormData] = useState({
    description: '',
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    allocationType: undefined as 'company-expense' | 'project' | 'amc' | undefined,
    allocatedToId: '',
    expenseCategory: '',
    clearedStaffId: '',
    includeVAT: false,
    vatAmount: 0,
    requiresInvoice: false,
    invoiceAttachment: '',
    clearanceFormAttachment: ''
  });

  // Get project name by ID
  const getProjectName = (projectId: string | undefined) => {
    if (!projectId) return 'Not allocated';
    const project = projects.find(p => p.id === projectId);
    return project ? project.name : 'Unknown Project';
  };

  // Get vendor name by ID
  const getVendorName = (vendorId: string | undefined) => {
    if (!vendorId) return 'Not allocated';
    const vendor = vendors.find(v => v.id === vendorId);
    return vendor ? vendor.company : 'Unknown Vendor';
  };

  // Get staff name by ID
  const getStaffName = (staffId: string | undefined) => {
    if (!staffId) return 'Not specified';
    const staff = staffList.find(s => s.id === staffId);
    return staff ? staff.name : 'Unknown Staff';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newItem: CashClearanceEntry = {
      id: editingItem ? editingItem.id : Date.now().toString(),
      isCashClearance: true,
      description: formData.description,
      date: formData.date,
      amount: formData.amount,
      allocationType: formData.allocationType,
      allocatedToId: formData.allocatedToId,
      expenseCategory: formData.expenseCategory,
      clearedStaffId: formData.clearedStaffId,
      includeVAT: formData.includeVAT,
      vatAmount: formData.vatAmount,
      requiresInvoice: formData.requiresInvoice,
      invoiceAttachment: formData.invoiceAttachment,
      clearanceFormAttachment: formData.clearanceFormAttachment
    };

    try {
      await saveCashClearance(newItem);

      if (!editingItem) {
      // Reduce staff outstanding amount if a staff member is selected
      if (formData.clearedStaffId && formData.amount > 0 && setSalaries) {
        setSalaries(prevSalaries => 
          prevSalaries.map((salary: StaffSalary) => {
            if (salary.staffId === formData.clearedStaffId) {
              // Reduce outstanding deduction by the cleared amount
              const newOutstandingDeduction = Math.max(0, (salary.outstandingDeduction || 0) - formData.amount);
              return { ...salary, outstandingDeduction: newOutstandingDeduction };
            }
            return salary;
          })
        );
      }
      
      // Update petty cash records to mark them as cleared
      if (formData.clearedStaffId && formData.amount > 0 && setPettyCashRecords) {
        let remainingAmountToClear = formData.amount;
        
        // Filter outstanding petty cash records for the selected staff member
        const outstandingPettyCashRecords = pettyCashRecords.filter(
          (record: PettyCashEntry) => record.staffId === formData.clearedStaffId && record.isOutstanding && (record.outstandingAmount || 0) > 0
        );
        
        // Sort by date (oldest first) to clear in order
        outstandingPettyCashRecords.sort((a: PettyCashEntry, b: PettyCashEntry) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        // Update petty cash records
        const updatedPettyCashRecords = pettyCashRecords.map((record: PettyCashEntry) => {
          // Check if this record is in our outstanding records list
          const isOutstandingRecord = outstandingPettyCashRecords.some((outstandingRecord: PettyCashEntry) => outstandingRecord.id === record.id);
          
          if (isOutstandingRecord && remainingAmountToClear > 0) {
            // For partial clearance, reduce the outstanding amount
            const recordOutstanding = record.outstandingAmount || 0;
            const amountToDeduct = Math.min(recordOutstanding, remainingAmountToClear);
            
            remainingAmountToClear -= amountToDeduct;
            
            const newOutstandingAmount = recordOutstanding - amountToDeduct;
            
            // If fully cleared, mark as not outstanding
            return {
              ...record,
              isOutstanding: newOutstandingAmount > 0,
              outstandingAmount: newOutstandingAmount
            };
          }
          return record;
        });
        
        setPettyCashRecords(updatedPettyCashRecords);
      }
    }
    } catch (error) {
      console.error('Failed to save cash clearance:', error);
      alert('Failed to save cash clearance. Please check API/DB connection.');
      return;
    }

    resetForm();
  };

  const handleEdit = (item: CashClearanceEntry) => {
    setEditingItem(item);
    setFormData({
      description: item.description || '',
      date: item.date || new Date().toISOString().split('T')[0],
      amount: item.amount || 0,
      allocationType: item.allocationType,
      allocatedToId: item.allocatedToId || '',
      expenseCategory: item.expenseCategory || '',
      clearedStaffId: item.clearedStaffId || '',
      includeVAT: item.includeVAT || false,
      vatAmount: item.vatAmount || 0,
      requiresInvoice: item.requiresInvoice || false,
      invoiceAttachment: item.invoiceAttachment || '',
      clearanceFormAttachment: item.clearanceFormAttachment || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCashClearance(Number(id));
    } catch (error) {
      console.error('Failed to delete cash clearance:', error);
      alert('Failed to delete cash clearance. Please check API/DB connection.');
    }
  };

  const resetForm = () => {
    setFormData({
      description: '',
      date: new Date().toISOString().split('T')[0],
      amount: 0,
      allocationType: undefined,
      allocatedToId: '',
      expenseCategory: '',
      clearedStaffId: '',
      includeVAT: false,
      vatAmount: 0,
      requiresInvoice: false,
      invoiceAttachment: '',
      clearanceFormAttachment: ''
    });
    setEditingItem(null);
    setShowForm(false);
  };

  const handleFileUpload = async (type: 'invoice' | 'clearance') => {
    try {
      const title = type === 'invoice' ? 'Select Invoice File' : 'Select Clearance Form';
      const filePath = await selectFile(title);
      
      if (filePath) {
        if (type === 'invoice') {
          setFormData({ ...formData, invoiceAttachment: filePath });
        } else {
          setFormData({ ...formData, clearanceFormAttachment: filePath });
        }
      }
    } catch (error) {
      alert('Failed to select file. Please try again.');
      if (process.env.NODE_ENV === 'development') {
        console.error('File selection failed:', error);
      }
    }
  };

  return (
    <div className={`p-6 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-white'} shadow`}>
      <div className="flex justify-between items-center mb-6">
        <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
          Cash Clearance Entries
        </h2>
        <button
          onClick={() => setShowForm(true)}
          className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-colors"
        >
          Add Cash Clearance
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="p-6">
              <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                {editingItem ? 'Edit Cash Clearance' : 'Add Cash Clearance'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Description
                  </label>
                  <input
                    type="text"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Amount (<RiyalSymbol />)
                    </label>
                    <input
                      type="number"
                      value={formData.amount || 0}
                      onChange={(e) => {
                        const amount = Number(e.target.value);
                        setFormData({
                          ...formData,
                          amount,
                          vatAmount: formData.includeVAT ? amount * 0.15 : 0
                        });
                      }}
                      className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                      required
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Date
                    </label>
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Cleared Staff
                  </label>
                  <select
                    value={formData.clearedStaffId}
                    onChange={(e) => setFormData({ ...formData, clearedStaffId: e.target.value })}
                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                  >
                    <option value="">Select Staff</option>
                    {staffList.map(staff => (
                      <option key={staff.id} value={staff.id}>
                        {staff.name} ({staff.staffCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Allocation
                  </label>
                  <select
                    value={formData.allocationType || ''}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      allocationType: e.target.value as 'company-expense' | 'project' | 'amc' | undefined
                    })}
                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                  >
                    <option value="">Select Allocation</option>
                    <option value="company-expense">Company Expense</option>
                    <option value="project">Project</option>
                    <option value="amc">AMC</option>
                  </select>
                </div>

                {formData.allocationType === 'project' && (
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Allocate to Project
                    </label>
                    <select
                      value={formData.allocatedToId}
                      onChange={(e) => setFormData({ ...formData, allocatedToId: e.target.value })}
                      className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                    >
                      <option value="">Select Project</option>
                      {projects.map(project => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {formData.allocationType === 'amc' && (
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Allocate to AMC Contract
                    </label>
                    <select
                      value={formData.allocatedToId}
                      onChange={(e) => setFormData({ ...formData, allocatedToId: e.target.value })}
                      className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                    >
                      <option value="">Select AMC Contract</option>
                      {amcContracts && amcContracts
                        .filter(contract => contract.status === 'active')
                        .map(contract => (
                          <option key={contract.id} value={contract.id}>
                            {contract.contractNumber} - {getVendorName(contract.vendorId)}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                {formData.allocationType === 'company-expense' && (
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Expense Category
                    </label>
                    <select
                      value={formData.expenseCategory}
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

                {/* VAT Inclusion Option */}
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    VAT
                  </label>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.includeVAT}
                      onChange={(e) => {
                        const includeVAT = e.target.checked;
                        setFormData({ 
                          ...formData, 
                          includeVAT,
                          vatAmount: includeVAT ? (formData.amount || 0) * 0.15 : 0
                        });
                      }}
                      className="mr-2"
                    />
                    <span>Include VAT (15%)</span>
                  </div>
                </div>

                {formData.includeVAT && (
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      VAT Amount
                    </label>
                    <input
                      type="number"
                      value={formData.vatAmount || 0}
                      readOnly
                      className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-100 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                    />
                  </div>
                )}

                {/* Attachment Options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Invoice
                    </label>
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={() => handleFileUpload('invoice')}
                        className="px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                      >
                        Upload Invoice
                      </button>
                      {formData.invoiceAttachment && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, invoiceAttachment: '' })}
                          className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Clearance Form
                    </label>
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={() => handleFileUpload('clearance')}
                        className="px-3 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
                      >
                        Upload Form
                      </button>
                      {formData.clearanceFormAttachment && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, clearanceFormAttachment: '' })}
                          className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>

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
                    className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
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
        {cashClearanceRecords && cashClearanceRecords.length > 0 ? (
          <table className="w-full">
            <thead className={isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}>
              <tr>
                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</th>
                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Description</th>
                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff</th>
                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Allocation</th>
                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</th>
                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDarkMode ? 'divide-gray-700' : 'divide-gray-200'}`}>
              {cashClearanceRecords.map((record) => (
                <tr key={record.id} className={isDarkMode ? 'hover:bg-gray-750' : 'hover:bg-gray-50'}>
                  <td className={`px-4 py-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    {new Date(record.date).toLocaleDateString()}
                  </td>
                  <td className={`px-4 py-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    {record.description}
                    {record.isCashClearance && (
                      <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Clearance
                      </span>
                    )}
                  </td>
                  <td className={`px-4 py-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    {getStaffName(record.clearedStaffId)}
                  </td>
                  <td className={`px-4 py-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    {record.allocationType === 'project' && getProjectName(record.allocatedToId)}
                    {record.allocationType === 'amc' && `AMC: ${record.allocatedToId ? 'Contract ' + record.allocatedToId : 'Not allocated'}`}
                    {record.allocationType === 'company-expense' && `Company: ${record.expenseCategory || 'Not specified'}`}
                    {!record.allocationType && 'Not allocated'}
                  </td>
                  <td className={`px-4 py-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    <FontCurrency amount={record.amount} />
                    {record.includeVAT && record.vatAmount && (
                      <div className="text-xs text-gray-500">
                        (VAT: <FontCurrency amount={record.vatAmount} />)
                      </div>
                    )}
                  </td>
                  <td className={`px-4 py-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(record)}
                        className="text-blue-500 hover:text-blue-700"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(record.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-center py-8">
            <p className={`mb-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              No cash clearance entries available
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Add your first cash clearance
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CashClearance;
