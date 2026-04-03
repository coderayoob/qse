import React from 'react';
import { Project, Vendor, Variation, LabourPayment, Purchase, Subcontractor, CompanyExpense, PettyCashEntry } from '../types';
import { FontCurrency } from './Currency';
import { Edit3, Download, Trash2, Plus, Building, Receipt, FileText, TrendingUp } from 'lucide-react';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend} from 'chart.js';
import { Pie } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend);

interface ProjectDetailProps {
    project: Project;
    vendors: Vendor[];
    labourPayments: LabourPayment[];
    purchases: Purchase[];
    subcontractors: Subcontractor[];
    companyExpenses: CompanyExpense[];
    pettyCashRecords: PettyCashEntry[]
    isDarkMode?: boolean;
    onClose: () => void;
    onEdit: (project: Project) => void;
    onExport: (project: Project) => void;
    onDelete: (projectId: string) => void;
    onAddPayment: () => void;
    onAddVariation: () => void;
    onDeletePayment: (projectId: string, receiptId: string) => void;
    onDeleteVariation: (projectId: string, variationId: string) => void;
    calculateTotalBudgetWithVariations: (project: Project) => number;
    calculateTotalApprovedVariations: (project: Project) => number;
    calculateTotalExpenses: (projectId: string) => { total: number; labour: number; purchases: number; subcontractors: number; companyExpenses: number; pettyCash: number; };
    calculateRemainingDays: (endDate: string) => number;
    calculateProjectDuration: (startDate: string, endDate: string) => number;
    getStatusBadgeClass: (status: Project['status']) => string;
    getStatusText: (status: Project['status']) => string;
    formatDate: (dateString: string) => string;
    isAuthorized: boolean;
    setShowAuthModal: (show: boolean) => void;
    // Add form state props
    showPaymentForm: boolean;
    setShowPaymentForm: (show: boolean) => void;
    showVariationForm: boolean;
    setShowVariationForm: (show: boolean) => void;
    // Add form data props
    paymentAmount: number;
    setPaymentAmount: (amount: number) => void;
    paymentDate: string;
    setPaymentDate: (date: string) => void;
    paymentDescription: string;
    setPaymentDescription: (description: string) => void;
    paymentIncludeVAT: boolean;
    setPaymentIncludeVAT: (include: boolean) => void;
    paymentVATAmount: number;
    setPaymentVATAmount: (amount: number) => void;
    paymentIsVariation: boolean;
    setPaymentIsVariation: (isVariation: boolean) => void;
    variationForm: Omit<Variation, 'id'>;
    setVariationForm: (form: Omit<Variation, 'id'>) => void;
    handlePaymentSubmit: (e: React.FormEvent) => void;
    handleVariationSubmit: (e: React.FormEvent) => void;
}

export const ProjectDetail: React.FC<ProjectDetailProps> = ({
    project,
    vendors,
    labourPayments = [],
    purchases = [],
    subcontractors = [],
    companyExpenses = [],
    pettyCashRecords = [],
    isDarkMode = false,
    onClose,
    onEdit,
    onExport,
    onDelete,
    onAddPayment,
    onAddVariation,
    onDeletePayment,
    onDeleteVariation,
    calculateTotalBudgetWithVariations,
    calculateTotalApprovedVariations,
    calculateTotalExpenses,
    calculateRemainingDays,
    calculateProjectDuration,
    getStatusBadgeClass,
    getStatusText,
    formatDate,
    isAuthorized,
    setShowAuthModal,
    showPaymentForm,
    setShowPaymentForm,
    showVariationForm,
    setShowVariationForm,
    paymentAmount,
    setPaymentAmount,
    paymentDate,
    setPaymentDate,
    paymentDescription,
    setPaymentDescription,
    paymentIncludeVAT,
    setPaymentIncludeVAT,
    paymentVATAmount,
    setPaymentVATAmount,
    paymentIsVariation,
    setPaymentIsVariation,
    variationForm,
    setVariationForm,
    handlePaymentSubmit,
    handleVariationSubmit
}) => {
    // Debugging: Log when project prop changes (commented out for production)
    // useEffect(() => {
    //     console.log('Project prop changed:', project);
    // }, [project]);
    
    const totalBudgetWithVariations = calculateTotalBudgetWithVariations(project);
    const totalApprovedVariations = calculateTotalApprovedVariations(project);
    const expenses = calculateTotalExpenses(project.id);
    const remainingDays = calculateRemainingDays(project.endDate);
    const projectDuration = calculateProjectDuration(project.startDate, project.endDate);
    const estimatedProfit = totalBudgetWithVariations - expenses.total;
    const profitMargin = totalBudgetWithVariations > 0 ? (estimatedProfit / totalBudgetWithVariations) * 100 : 0;

    // State for expand all functionality
    const [expandedSections, setExpandedSections] = React.useState<Record<string, boolean>>({
        labour: false,
        purchases: false,
        subcontractors: false,
        companyExpenses: false,
        pettyCash: false
    });

    const toggleSection = (section: string) => {
        setExpandedSections(prev => ({
            ...prev,
            [section]: !prev[section]
        }));
    };

    const toggleAllSections = (expand: boolean) => {
        setExpandedSections({
            labour: expand,
            purchases: expand,
            subcontractors: expand,
            companyExpenses: expand,
            pettyCash: expand
        });
    };


    // Separate payments by source
    const projectPayments = project.paymentReceipts.filter((receipt: any) => !receipt.description.includes('[VARIATION]'));
    const variationPayments = project.paymentReceipts.filter((receipt: any) => receipt.description.includes('[VARIATION]'));    return (
        <div className={`p-6 ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
            {/* Back Button */}
            <button
                onClick={onClose}
                className="mb-6 flex items-center text-blue-600 hover:text-blue-800 transition-colors"
            >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back to Projects
            </button>

            {/* Payment Form Modal */}
            {showPaymentForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-xl shadow-xl w-full max-w-2xl ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                    Add Payment Receipt
                                </h2>
                                <button
                                    onClick={() => {
                                        setShowPaymentForm(false);
                                        setPaymentAmount(0);
                                        setPaymentDate(new Date().toISOString().split('T')[0]);
                                        setPaymentDescription('');
                                        setPaymentIncludeVAT(false);
                                        setPaymentVATAmount(0);
                                        setPaymentIsVariation(false);
                                    }}
                                    className={`hover:text-gray-700 ${isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500'}`}
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            
                            <form onSubmit={handlePaymentSubmit}>
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label htmlFor="paymentAmount" className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Amount (﷼)
                                            </label>
                                            <input
                                                type="number"
                                                id="paymentAmount"
                                                value={paymentAmount || ''}
                                                onChange={(e) => setPaymentAmount(Number(e.target.value))}
                                                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                                                    isDarkMode 
                                                        ? 'bg-gray-700 border-gray-600 text-white' 
                                                        : 'bg-white border-gray-300 text-gray-900'
                                                }`}
                                                min="0"
                                                step="0.01"
                                                required
                                            />
                                        </div>
                                        
                                        <div>
                                            <label htmlFor="paymentDate" className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Date
                                            </label>
                                            <input
                                                type="date"
                                                id="paymentDate"
                                                value={paymentDate}
                                                onChange={(e) => setPaymentDate(e.target.value)}
                                                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                                                    isDarkMode 
                                                        ? 'bg-gray-700 border-gray-600 text-white' 
                                                        : 'bg-white border-gray-300 text-gray-900'
                                                }`}
                                                required
                                            />
                                        </div>
                                    </div>
                                    
                                    <div>
                                        <label htmlFor="paymentDescription" className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            Description
                                        </label>
                                        <input
                                            type="text"
                                            id="paymentDescription"
                                            value={paymentDescription}
                                            onChange={(e) => setPaymentDescription(e.target.value)}
                                            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                                                isDarkMode 
                                                    ? 'bg-gray-700 border-gray-600 text-white' 
                                                    : 'bg-white border-gray-300 text-gray-900'
                                            }`}
                                            required
                                        />
                                    </div>
                                    
                                    <div>
                                        <label className={`flex items-center text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            <input
                                                type="checkbox"
                                                checked={paymentIncludeVAT}
                                                onChange={(e) => setPaymentIncludeVAT(e.target.checked)}
                                                className="mr-2 rounded text-blue-600 focus:ring-blue-500"
                                            />
                                            Include VAT (15%)
                                        </label>
                                        {paymentIncludeVAT && (
                                            <div className={`mt-2 p-3 rounded-md ${isDarkMode ? 'bg-blue-900/30' : 'bg-blue-50'}`}>
                                                <p className={`text-sm ${isDarkMode ? 'text-blue-200' : 'text-blue-800'}`}>
                                                    VAT Amount: <FontCurrency amount={paymentVATAmount} />
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div>
                                        <label className={`flex items-center text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            <input
                                                type="checkbox"
                                                checked={paymentIsVariation}
                                                onChange={(e) => setPaymentIsVariation(e.target.checked)}
                                                className="mr-2 rounded text-blue-600 focus:ring-blue-500"
                                            />
                                            This payment is for a Variation
                                        </label>
                                        {paymentIsVariation && (
                                            <div className={`mt-2 p-3 rounded-md ${isDarkMode ? 'bg-purple-900/30' : 'bg-purple-50'}`}>
                                                <p className={`text-sm ${isDarkMode ? 'text-purple-200' : 'text-purple-800'}`}>
                                                    This will be added as an approved Variation to the project budget.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="mt-8 flex justify-end space-x-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowPaymentForm(false);
                                            setPaymentAmount(0);
                                            setPaymentDate(new Date().toISOString().split('T')[0]);
                                            setPaymentDescription('');
                                            setPaymentIncludeVAT(false);
                                            setPaymentVATAmount(0);
                                            setPaymentIsVariation(false);
                                        }}
                                        className={`px-4 py-2 border rounded-md shadow-sm text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                                            isDarkMode 
                                                ? 'border-gray-600 text-gray-300 bg-gray-700 hover:bg-gray-600' 
                                                : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
                                        }`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                    >
                                        {paymentIsVariation ? 'Add as Variation' : 'Add Payment'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Variation Form Modal */}
            {showVariationForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-xl shadow-xl w-full max-w-2xl ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                    Add Variation
                                </h2>
                                <button
                                    onClick={() => {
                                        setShowVariationForm(false);
                                        setVariationForm({
                                            projectId: project.id,
                                            description: '',
                                            amount: 0,
                                            date: new Date().toISOString().split('T')[0],
                                            status: 'pending',
                                            type: 'additional',
                                            includeVAT: false,
                                            vatAmount: 0
                                        });
                                    }}
                                    className={`hover:text-gray-700 ${isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500'}`}
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            
                            <form onSubmit={handleVariationSubmit}>
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label htmlFor="variationType" className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Type
                                            </label>
                                            <select
                                                id="variationType"
                                                value={variationForm.type}
                                                onChange={(e) => setVariationForm({...variationForm, type: e.target.value as 'additional' | 'reduction'})}
                                                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                                                    isDarkMode 
                                                        ? 'bg-gray-700 border-gray-600 text-white' 
                                                        : 'bg-white border-gray-300 text-gray-900'
                                                }`}
                                            >
                                                <option value="additional">Additional Work</option>
                                                <option value="reduction">Reduction</option>
                                            </select>
                                        </div>
                                        
                                        <div>
                                            <label htmlFor="variationAmount" className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Amount (﷼)
                                            </label>
                                            <input
                                                type="number"
                                                id="variationAmount"
                                                value={variationForm.amount || ''}
                                                onChange={(e) => setVariationForm({...variationForm, amount: Number(e.target.value)})}
                                                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                                                    isDarkMode 
                                                        ? 'bg-gray-700 border-gray-600 text-white' 
                                                        : 'bg-white border-gray-300 text-gray-900'
                                                }`}
                                                min="0"
                                                step="0.01"
                                                required
                                            />
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label htmlFor="variationDate" className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Date
                                            </label>
                                            <input
                                                type="date"
                                                id="variationDate"
                                                value={variationForm.date}
                                                onChange={(e) => setVariationForm({...variationForm, date: e.target.value})}
                                                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                                                    isDarkMode 
                                                        ? 'bg-gray-700 border-gray-600 text-white' 
                                                        : 'bg-white border-gray-300 text-gray-900'
                                                }`}
                                                required
                                            />
                                        </div>
                                        
                                        <div>
                                            <label htmlFor="variationStatus" className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Status
                                            </label>
                                            <select
                                                id="variationStatus"
                                                value={variationForm.status}
                                                onChange={(e) => setVariationForm({...variationForm, status: e.target.value as Variation['status']})}
                                                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                                                    isDarkMode 
                                                        ? 'bg-gray-700 border-gray-600 text-white' 
                                                        : 'bg-white border-gray-300 text-gray-900'
                                                }`}
                                            >
                                                <option value="pending">Pending</option>
                                                <option value="approved">Approved</option>
                                                <option value="rejected">Rejected</option>
                                            </select>
                                        </div>
                                    </div>
                                    
                                    <div>
                                        <label htmlFor="variationDescription" className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            Description
                                        </label>
                                        <textarea
                                            id="variationDescription"
                                            value={variationForm.description}
                                            onChange={(e) => setVariationForm({...variationForm, description: e.target.value})}
                                            rows={3}
                                            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                                                isDarkMode 
                                                    ? 'bg-gray-700 border-gray-600 text-white' 
                                                    : 'bg-white border-gray-300 text-gray-900'
                                            }`}
                                            required
                                        />
                                    </div>
                                    
                                    <div>
                                        <label className={`flex items-center text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            <input
                                                type="checkbox"
                                                checked={variationForm.includeVAT}
                                                onChange={(e) => setVariationForm({...variationForm, includeVAT: e.target.checked})}
                                                className="mr-2 rounded text-blue-600 focus:ring-blue-500"
                                            />
                                            Include VAT (15%)
                                        </label>
                                        {variationForm.includeVAT && (
                                            <div className={`mt-2 p-3 rounded-md ${isDarkMode ? 'bg-blue-900/30' : 'bg-blue-50'}`}>
                                                <p className={`text-sm ${isDarkMode ? 'text-blue-200' : 'text-blue-800'}`}>
                                                    VAT Amount: <FontCurrency amount={variationForm.vatAmount || 0} />
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="mt-8 flex justify-end space-x-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowVariationForm(false);
                                            setVariationForm({
                                                projectId: project.id,
                                                description: '',
                                                amount: 0,
                                                date: new Date().toISOString().split('T')[0],
                                                status: 'pending',
                                                type: 'additional',
                                                includeVAT: false,
                                                vatAmount: 0
                                            });
                                        }}
                                        className={`px-4 py-2 border rounded-md shadow-sm text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                                            isDarkMode 
                                                ? 'border-gray-600 text-gray-300 bg-gray-700 hover:bg-gray-600' 
                                                : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
                                        }`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                    >
                                        Add Variation
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Project Header */}
            <div className="mb-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                    <div>
                        <h1 className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                            {project.name}
                        </h1>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadgeClass(project.status)}`}>
                                {getStatusText(project.status)}
                            </span>
                            <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>
                                {formatDate(project.startDate)} - {formatDate(project.endDate)}
                            </span>
                            {remainingDays > 0 && (
                                <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>
                                    ({remainingDays} days remaining)
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => onEdit(project)}
                            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            <Edit3 size={16} className="mr-2" />
                            Edit
                        </button>
                        <button
                            onClick={() => onExport(project)}
                            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                        >
                            <Download size={16} className="mr-2" />
                            Export
                        </button>
                        <button
                            onClick={() => {
                                if (!isAuthorized) {
                                    setShowAuthModal(true);
                                } else {
                                    onDelete(project.id);
                                }
                            }}
                            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                        >
                            <Trash2 size={16} className="mr-2" />
                            Delete
                        </button>
                    </div>
                </div>

                {/* Client Info */}
                <div className={`mb-6 p-4 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
                    <h3 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Client Information</h3>
                    <p className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>
                        {vendors.find(v => v.id === project.clientId)?.company || 'Unknown Client'}
                    </p>
                </div>

                {/* Financial Overview */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <div className={`rounded-xl shadow-md p-6 border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className="flex items-center justify-between">
                            <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Total Budget</h3>
                            <Building className="h-6 w-6 text-blue-500" />
                        </div>
                        <p className={`mt-2 text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            <FontCurrency amount={totalBudgetWithVariations} />
                        </p>
                        <p className={`mt-1 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            Base: <FontCurrency amount={project.budget} />
                            {totalApprovedVariations > 0 && (
                                <span className="ml-2">
                                    Variations: <FontCurrency amount={totalApprovedVariations} />
                                </span>
                            )}
                        </p>
                    </div>

                    <div className={`rounded-xl shadow-md p-6 border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className="flex items-center justify-between">
                            <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Amount Received</h3>
                            <Receipt className="h-6 w-6 text-green-500" />
                        </div>
                        <p className={`mt-2 text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            <FontCurrency amount={project.totalReceived} />
                        </p>
                        <p className={`mt-1 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            Balance: <FontCurrency amount={totalBudgetWithVariations - project.totalReceived} />
                        </p>
                    </div>

                    <div className={`rounded-xl shadow-md p-6 border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className="flex items-center justify-between">
                            <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Total Expenses</h3>
                            <FileText className="h-6 w-6 text-red-500" />
                        </div>
                        <p className={`mt-2 text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            <FontCurrency amount={expenses.total} />
                        </p>
                        <p className={`mt-1 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            Profit: <FontCurrency amount={estimatedProfit} />
                        </p>
                    </div>

                    <div className={`rounded-xl shadow-md p-6 border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className="flex items-center justify-between">
                            <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Profit Margin</h3>
                            <TrendingUp className="h-6 w-6 text-purple-500" />
                        </div>
                        <p className={`mt-2 text-2xl font-bold ${profitMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {profitMargin.toFixed(1)}%
                        </p>
                        <p className={`mt-1 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            Duration: {projectDuration} days
                        </p>
                    </div>
                </div>



                {/* Action Buttons */}
                <div className="flex flex-wrap gap-4 mb-8">
                    <button
                        onClick={() => {

                            // Always allow adding payments
                            if (!project) {
                                return;
                            }
                            onAddPayment();
                        }}
                        className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        <Plus size={16} className="mr-2" />
                        Add Payment
                    </button>
                    <button
                        onClick={() => {

                            // Always allow adding variations
                            if (!project) {
                                return;
                            }
                            onAddVariation();
                        }}
                        className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                    >
                        <Plus size={16} className="mr-2" />
                        Add Variation
                    </button>
                </div>

                {/* Project Details */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                    {/* Description */}
                    <div className={`rounded-xl shadow-md p-6 border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <h3 className={`text-xl font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Description</h3>
                        <p className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>
                            {project.description || 'No description provided.'}
                        </p>
                    </div>

                    {/* Variations Summary */}
                    <div className={`rounded-xl shadow-md p-6 border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <h3 className={`text-xl font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Variations</h3>
                        <div className="space-y-4">
                            {project.variations.filter(variation => !project.paymentReceipts.some(receipt => 
                                receipt.description === `${variation.description} [VARIATION]`)).length > 0 ? (
                                <>
                                    <div className="flex justify-between text-sm font-medium text-gray-900 dark:text-white">
                                        <span>Status</span>
                                        <span>Amount</span>
                                    </div>
                                    {project.variations.filter(variation => !project.paymentReceipts.some(receipt => 
                                        receipt.description === `${variation.description} [VARIATION]`)).map((variation) => (
                                        <div key={variation.id} className={`flex justify-between items-center py-2 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                                            <div>
                                                <div className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                    {variation.description}
                                                </div>
                                                <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                    {formatDate(variation.date)} • {variation.status}
                                                </div>
                                            </div>
                                            <div className="flex items-center">
                                                <span className={`font-medium ${variation.type === 'additional' ? 'text-green-600' : 'text-red-600'}`}>
                                                    {variation.type === 'additional' ? '+' : '-'}<FontCurrency amount={variation.amount} />
                                                </span>
                                                <button
                                                    onClick={() => onDeleteVariation(project.id, variation.id)}
                                                    className={`ml-4 ${isDarkMode ? 'text-red-400 hover:text-red-300' : 'text-red-500 hover:text-red-700'}`}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </>
                            ) : (
                                <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No variations added yet.</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Payment History */}
                <div className={`rounded-xl shadow-md p-6 border mb-8 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <div className="flex justify-between items-center mb-6">
                        <h3 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Payment History</h3>
                        <span className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            Total: <FontCurrency amount={project.totalReceived} />
                        </span>
                    </div>
                    
                    {/* Payment Source Breakdown */}
                    <div className={`rounded-lg p-4 mb-6 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                        <h4 className={`text-lg font-medium mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Payment Sources</h4>
                        <div className="grid grid-cols-1 gap-4">
                            <div className="flex flex-col space-y-4">
                                <div className="flex items-center">
                                    <div className="w-4 h-4 bg-blue-500 rounded mr-2"></div>
                                    <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                        Project Payments: <FontCurrency amount={projectPayments.reduce((sum, receipt) => sum + receipt.amount, 0)} /> 
                                        ({projectPayments.length} payments)
                                    </span>
                                </div>
                                <div className="flex items-center">
                                    <div className="w-4 h-4 bg-purple-500 rounded mr-2"></div>
                                    <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                        Variation Payments: <FontCurrency amount={variationPayments.reduce((sum, receipt) => sum + receipt.amount, 0)} /> 
                                        ({variationPayments.length} payments)
                                    </span>
                                </div>
                                <div className="flex items-center pt-2">
                                    <div className="w-4 h-4 bg-green-500 rounded mr-2"></div>
                                    <span className={`text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                        Total Received: <FontCurrency amount={project.totalReceived} />
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    {/* Project Payments */}
                    <div className="mb-8">
                        <h4 className={`text-lg font-medium mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Project Payments</h4>
                        {projectPayments.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                    <thead className={isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}>
                                        <tr>
                                            <th scope="col" className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                                Date
                                            </th>
                                            <th scope="col" className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                                Description
                                            </th>
                                            <th scope="col" className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                                Amount
                                            </th>
                                            <th scope="col" className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className={`divide-y ${isDarkMode ? 'bg-gray-800 divide-gray-700' : 'bg-white divide-gray-200'}`}>
                                        {projectPayments.map((receipt) => (
                                            <tr key={receipt.id} className={isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                                                <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                    {formatDate(receipt.date)}
                                                </td>
                                                <td className={`px-6 py-4 text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                    {receipt.description}
                                                </td>
                                                <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                    <FontCurrency amount={receipt.amount} />
                                                </td>
                                                <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                    <button
                                                        onClick={() => onDeletePayment(project.id, receipt.id)}
                                                        className={isDarkMode ? 'text-red-400 hover:text-red-300' : 'text-red-600 hover:text-red-900'}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No project payments added yet.</p>
                        )}
                    </div>
                    
                    {/* Variation Payments */}
                    <div>
                        <h4 className={`text-lg font-medium mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Variation Payments</h4>
                        {variationPayments.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                    <thead className={isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}>
                                        <tr>
                                            <th scope="col" className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                                Date
                                            </th>
                                            <th scope="col" className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                                Description
                                            </th>
                                            <th scope="col" className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                                Amount
                                            </th>
                                            <th scope="col" className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className={`divide-y ${isDarkMode ? 'bg-gray-800 divide-gray-700' : 'bg-white divide-gray-200'}`}>
                                        {variationPayments.map((receipt) => (
                                            <tr key={receipt.id} className={isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                                                <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                    {formatDate(receipt.date)}
                                                </td>
                                                <td className={`px-6 py-4 text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                    {receipt.description.replace(' [VARIATION]', '')}
                                                </td>
                                                <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                    <FontCurrency amount={receipt.amount} />
                                                </td>
                                                <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                    <button
                                                        onClick={() => onDeletePayment(project.id, receipt.id)}
                                                        className={isDarkMode ? 'text-red-400 hover:text-red-300' : 'text-red-600 hover:text-red-900'}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No variation payments added yet.</p>
                        )}
                    </div>
                </div>

                {/* Expense Breakdown */}
                <div className={`rounded-xl shadow-md p-6 border mb-8 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <div className="flex justify-between items-center mb-6">
                        <h3 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Expense Breakdown</h3>
                        <div className="flex space-x-2">
                            <button 
                                onClick={() => toggleAllSections(true)}
                                className="text-sm px-3 py-1 bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors"
                            >
                                Expand All
                            </button>
                            <button 
                                onClick={() => toggleAllSections(false)}
                                className="text-sm px-3 py-1 bg-gray-100 text-gray-800 rounded hover:bg-gray-200 transition-colors"
                            >
                                Collapse All
                            </button>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                            <div className={`p-4 rounded-lg ${isDarkMode ? 'bg-blue-900/30' : 'bg-blue-50'} cursor-pointer`} onClick={() => toggleSection('labour')}>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className={`text-sm font-medium ${isDarkMode ? 'text-blue-200' : 'text-blue-800'}`}>Labour</div>
                                        <div className={`mt-1 text-lg font-bold ${isDarkMode ? 'text-blue-100' : 'text-blue-900'}`}>
                                            <FontCurrency amount={expenses.labour} />
                                        </div>
                                    </div>
                                    <svg 
                                        className={`w-5 h-5 ${isDarkMode ? 'text-blue-200' : 'text-blue-800'} transform transition-transform ${expandedSections.labour ? 'rotate-180' : ''}`}
                                        fill="none" 
                                        stroke="currentColor" 
                                        viewBox="0 0 24 24"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </div>
                            </div>
                            <div className={`p-4 rounded-lg ${isDarkMode ? 'bg-green-900/30' : 'bg-green-50'} cursor-pointer`} onClick={() => toggleSection('purchases')}>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className={`text-sm font-medium ${isDarkMode ? 'text-green-200' : 'text-green-800'}`}>Purchases</div>
                                        <div className={`mt-1 text-lg font-bold ${isDarkMode ? 'text-green-100' : 'text-green-900'}`}>
                                            <FontCurrency amount={expenses.purchases} />
                                        </div>
                                    </div>
                                    <svg 
                                        className={`w-5 h-5 ${isDarkMode ? 'text-green-200' : 'text-green-800'} transform transition-transform ${expandedSections.purchases ? 'rotate-180' : ''}`}
                                        fill="none" 
                                        stroke="currentColor" 
                                        viewBox="0 0 24 24"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </div>
                            </div>
                            <div className={`p-4 rounded-lg ${isDarkMode ? 'bg-purple-900/30' : 'bg-purple-50'} cursor-pointer`} onClick={() => toggleSection('subcontractors')}>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className={`text-sm font-medium ${isDarkMode ? 'text-purple-200' : 'text-purple-800'}`}>Subcontractors</div>
                                        <div className={`mt-1 text-lg font-bold ${isDarkMode ? 'text-purple-100' : 'text-purple-900'}`}>
                                            <FontCurrency amount={expenses.subcontractors} />
                                        </div>
                                    </div>
                                    <svg 
                                        className={`w-5 h-5 ${isDarkMode ? 'text-purple-200' : 'text-purple-800'} transform transition-transform ${expandedSections.subcontractors ? 'rotate-180' : ''}`}
                                        fill="none" 
                                        stroke="currentColor" 
                                        viewBox="0 0 24 24"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </div>
                            </div>
                            <div className={`p-4 rounded-lg ${isDarkMode ? 'bg-yellow-900/30' : 'bg-yellow-50'} cursor-pointer`} onClick={() => toggleSection('companyExpenses')}>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className={`text-sm font-medium ${isDarkMode ? 'text-yellow-200' : 'text-yellow-800'}`}>Company Expenses</div>
                                        <div className={`mt-1 text-lg font-bold ${isDarkMode ? 'text-yellow-100' : 'text-yellow-900'}`}>
                                            <FontCurrency amount={expenses.companyExpenses} />
                                        </div>
                                    </div>
                                    <svg 
                                        className={`w-5 h-5 ${isDarkMode ? 'text-yellow-200' : 'text-yellow-800'} transform transition-transform ${expandedSections.companyExpenses ? 'rotate-180' : ''}`}
                                        fill="none" 
                                        stroke="currentColor" 
                                        viewBox="0 0 24 24"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </div>
                            </div>
                            <div className={`p-4 rounded-lg ${isDarkMode ? 'bg-red-900/30' : 'bg-red-50'} cursor-pointer`} onClick={() => toggleSection('pettyCash')}>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className={`text-sm font-medium ${isDarkMode ? 'text-red-200' : 'text-red-800'}`}>Petty Cash</div>
                                        <div className={`mt-1 text-lg font-bold ${isDarkMode ? 'text-red-100' : 'text-red-900'}`}>
                                            <FontCurrency amount={expenses.pettyCash} />
                                        </div>
                                    </div>
                                    <svg 
                                        className={`w-5 h-5 ${isDarkMode ? 'text-red-200' : 'text-red-800'} transform transition-transform ${expandedSections.pettyCash ? 'rotate-180' : ''}`}
                                        fill="none" 
                                        stroke="currentColor" 
                                        viewBox="0 0 24 24"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                        
                        {/* Detailed Lists */}
                        {expandedSections.labour && (
                            <div className="mt-4 p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                                <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2">Labour Payments</h4>
                                {labourPayments.filter(payment => payment.projectId === project.id).length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                            <thead>
                                                <tr>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-blue-700 dark:text-blue-300 uppercase tracking-wider">Date</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-blue-700 dark:text-blue-300 uppercase tracking-wider">Worker</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-blue-700 dark:text-blue-300 uppercase tracking-wider">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                                {labourPayments
                                                    .filter((payment: any) => payment.projectId === project.id)
                                                    .map((payment: any) => (                                                        <tr key={payment.id}>
                                                            <td className="px-4 py-2 text-sm text-blue-900 dark:text-blue-100">{formatDate(payment.date)}</td>
                                                            <td className="px-4 py-2 text-sm text-blue-900 dark:text-blue-100">{payment.workerName}</td>
                                                            <td className="px-4 py-2 text-sm font-medium text-blue-900 dark:text-blue-100">
                                                                <FontCurrency amount={payment.totalAmount} />
                                                            </td>
                                                        </tr>
                                                    ))
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="text-blue-700 dark:text-blue-300 text-sm">No labour payments recorded.</p>
                                )}
                            </div>
                        )}
                        
                        {expandedSections.purchases && (
                            <div className="mt-4 p-4 rounded-lg bg-green-50 dark:bg-green-900/20">
                                <h4 className="font-medium text-green-800 dark:text-green-200 mb-2">Purchases</h4>
                                {purchases.filter(purchase => purchase.projectId === project.id).length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                            <thead>
                                                <tr>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-green-700 dark:text-green-300 uppercase tracking-wider">Date</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-green-700 dark:text-green-300 uppercase tracking-wider">Item</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-green-700 dark:text-green-300 uppercase tracking-wider">Vendor</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-green-700 dark:text-green-300 uppercase tracking-wider">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                                {purchases
                                                    .filter((purchase: any) => purchase.projectId === project.id)
                                                    .map((purchase: any) => (                                                        <tr key={purchase.id}>
                                                            <td className="px-4 py-2 text-sm text-green-900 dark:text-green-100">{formatDate(purchase.date)}</td>
                                                            <td className="px-4 py-2 text-sm text-green-900 dark:text-green-100">{purchase.itemName}</td>
                                                            <td className="px-4 py-2 text-sm text-green-900 dark:text-green-100">{vendors.find(v => v.id === purchase.vendorId)?.company || 'Unknown'}</td>
                                                            <td className="px-4 py-2 text-sm font-medium text-green-900 dark:text-green-100">
                                                                <FontCurrency amount={purchase.totalPrice} />
                                                            </td>
                                                        </tr>
                                                    ))
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="text-green-700 dark:text-green-300 text-sm">No purchases recorded.</p>
                                )}
                            </div>
                        )}
                        
                        {expandedSections.subcontractors && (
                            <div className="mt-4 p-4 rounded-lg bg-purple-50 dark:bg-purple-900/20">
                                <h4 className="font-medium text-purple-800 dark:text-purple-200 mb-2">Subcontractor Payments</h4>
                                {subcontractors.filter((sub: any) => sub.payments.some((p: any) => p.projectId === project.id)).length > 0 ? (                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                            <thead>
                                                <tr>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-purple-700 dark:text-purple-300 uppercase tracking-wider">Subcontractor</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-purple-700 dark:text-purple-300 uppercase tracking-wider">Date</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-purple-700 dark:text-purple-300 uppercase tracking-wider">Description</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-purple-700 dark:text-purple-300 uppercase tracking-wider">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                                {subcontractors
                                                    .filter(sub => sub.payments.some((p: any) => p.projectId === project.id))
                                                    .flatMap(sub => 
                                                        sub.payments
                                                            .filter((p: any) => p.projectId === project.id)
                                                            .map((p: any) => ({ ...p, subcontractorName: sub.company }))
                                                    )                                                    .map(payment => (
                                                        <tr key={`${payment.subcontractorName}-${payment.id}`}>
                                                            <td className="px-4 py-2 text-sm text-purple-900 dark:text-purple-100">{payment.subcontractorName}</td>
                                                            <td className="px-4 py-2 text-sm text-purple-900 dark:text-purple-100">{formatDate(payment.date)}</td>
                                                            <td className="px-4 py-2 text-sm text-purple-900 dark:text-purple-100">{payment.description}</td>
                                                            <td className="px-4 py-2 text-sm font-medium text-purple-900 dark:text-purple-100">
                                                                <FontCurrency amount={payment.amount} />
                                                            </td>
                                                        </tr>
                                                    ))
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="text-purple-700 dark:text-purple-300 text-sm">No subcontractor payments recorded.</p>
                                )}
                            </div>
                        )}
                        
                        {expandedSections.companyExpenses && (
                            <div className="mt-4 p-4 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                                <h4 className="font-medium text-yellow-800 dark:text-yellow-200 mb-2">Company Expenses</h4>
                                {companyExpenses.filter(expense => expense.projectId === project.id).length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                            <thead>
                                                <tr>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-yellow-700 dark:text-yellow-300 uppercase tracking-wider">Date</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-yellow-700 dark:text-yellow-300 uppercase tracking-wider">Category</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-yellow-700 dark:text-yellow-300 uppercase tracking-wider">Description</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-yellow-700 dark:text-yellow-300 uppercase tracking-wider">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                                {companyExpenses
                                                    .filter(expense => expense.projectId === project.id)
                                                    .map(expense => (
                                                        <tr key={expense.id}>
                                                            <td className="px-4 py-2 text-sm text-yellow-900 dark:text-yellow-100">{formatDate(expense.date)}</td>
                                                            <td className="px-4 py-2 text-sm text-yellow-900 dark:text-yellow-100">{expense.category}</td>
                                                            <td className="px-4 py-2 text-sm text-yellow-900 dark:text-yellow-100">{expense.description}</td>
                                                            <td className="px-4 py-2 text-sm font-medium text-yellow-900 dark:text-yellow-100">
                                                                <FontCurrency amount={expense.amount} />
                                                            </td>
                                                        </tr>
                                                    ))
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="text-yellow-700 dark:text-yellow-300 text-sm">No company expenses recorded.</p>
                                )}
                            </div>
                        )}
                        
                        {expandedSections.pettyCash && (
                            <div className="mt-4 p-4 rounded-lg bg-red-50 dark:bg-red-900/20">
                                <h4 className="font-medium text-red-800 dark:text-red-200 mb-2">Petty Cash Records</h4>
                                {pettyCashRecords.filter(record => record.projectId === project.id).length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                            <thead>
                                                <tr>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-red-700 dark:text-red-300 uppercase tracking-wider">Date</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-red-700 dark:text-red-300 uppercase tracking-wider">Category</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-red-700 dark:text-red-300 uppercase tracking-wider">Description</th>
                                                    <th className="px-4 py-2 text-left text-xs font-medium text-red-700 dark:text-red-300 uppercase tracking-wider">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                                {pettyCashRecords
                                                    .filter(record => record.projectId === project.id)
                                                    .map(record => (
                                                        <tr key={record.id}>
                                                            <td className="px-4 py-2 text-sm text-red-900 dark:text-red-100">{formatDate(record.date)}</td>
                                                            <td className="px-4 py-2 text-sm text-red-900 dark:text-red-100">{record.expenseCategory}</td>
                                                            <td className="px-4 py-2 text-sm text-red-900 dark:text-red-100">{record.description}</td>
                                                            <td className="px-4 py-2 text-sm font-medium text-red-900 dark:text-red-100">
                                                                <FontCurrency amount={record.amount} />
                                                            </td>
                                                        </tr>
                                                    ))
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="text-red-700 dark:text-red-300 text-sm">No petty cash records.</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Project Financial Review - Pie Chart */}
                <div className={`rounded-xl shadow-md p-6 border mb-8 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <h3 className={`text-xl font-semibold mb-6 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Project Financial Review</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div>
                            <Pie 
                                data={{
                                    labels: ['Total Budget', 'Approved Variations', 'Amount Received', 'Total Expenses', 'Profit'],
                                    datasets: [
                                        {
                                            data: [
                                                project.budget,
                                                totalApprovedVariations,
                                                project.totalReceived,
                                                expenses.total,
                                                Math.max(0, estimatedProfit)
                                            ],
                                            backgroundColor: [
                                                'rgba(54, 162, 235, 0.8)',
                                                'rgba(153, 102, 255, 0.8)',
                                                'rgba(75, 192, 192, 0.8)',
                                                'rgba(255, 99, 132, 0.8)',
                                                'rgba(255, 206, 86, 0.8)'
                                            ],
                                            borderColor: [
                                                'rgba(54, 162, 235, 1)',
                                                'rgba(153, 102, 255, 1)',
                                                'rgba(75, 192, 192, 1)',
                                                'rgba(255, 99, 132, 1)',
                                                'rgba(255, 206, 86, 1)'
                                            ],
                                            borderWidth: 1,
                                        },
                                    ],
                                }}
                                options={{
                                    responsive: true,
                                    plugins: {
                                        legend: {
                                            position: 'top',
                                            labels: {
                                                color: isDarkMode ? '#ffffff' : '#000000',
                                                font: {
                                                    size: 12
                                                }
                                            }
                                        },
                                        tooltip: {
                                            callbacks: {
                                                label: function(context) {
                                                    let label = context.label || '';
                                                    if (label) {
                                                        label += ': ';
                                                    }
                                                    if (context.parsed !== null) {
                                                        label += new Intl.NumberFormat('en-US', {
                                                            style: 'currency',
                                                            currency: 'SAR'
                                                        }).format(context.parsed);
                                                    }
                                                    return label;
                                                }
                                            }
                                        }
                                    }
                                }}
                            />
                        </div>
                        <div className="flex flex-col justify-center">
                            <div className="space-y-4">
                                <div className="flex items-center">
                                    <div className="w-4 h-4 bg-blue-500 rounded mr-2"></div>
                                    <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Total Budget: <FontCurrency amount={totalBudgetWithVariations} /></span>
                                </div>
                                <div className="flex items-center">
                                    <div className="w-4 h-4 bg-purple-500 rounded mr-2"></div>
                                    <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Approved Variations: <FontCurrency amount={totalApprovedVariations} /></span>
                                </div>
                                <div className="flex items-center">
                                    <div className="w-4 h-4 bg-teal-500 rounded mr-2"></div>
                                    <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount Received: <FontCurrency amount={project.totalReceived} /></span>
                                </div>
                                <div className="flex items-center">
                                    <div className="w-4 h-4 bg-red-500 rounded mr-2"></div>
                                    <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Total Expenses: <FontCurrency amount={expenses.total} /></span>
                                </div>
                                <div className="flex items-center pt-4">
                                    <div className={`w-4 h-4 rounded mr-2 ${estimatedProfit >= 0 ? 'bg-yellow-500' : 'bg-gray-500'}`}></div>
                                    <span className={`text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                        {estimatedProfit >= 0 ? 'Profit' : 'Loss'}: <FontCurrency amount={Math.abs(estimatedProfit)} />
                                    </span>
                                </div>
                                <div className="pt-4">
                                    <div className={`text-sm font-medium ${profitMargin >= 0 ? (isDarkMode ? 'text-green-400' : 'text-green-600') : (isDarkMode ? 'text-red-400' : 'text-red-600')}`}>
                                        Profit Margin: {profitMargin.toFixed(1)}%
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};