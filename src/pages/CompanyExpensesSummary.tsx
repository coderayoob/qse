import React, { useMemo } from 'react';
import { FontCurrency } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';
import { calculateVAT } from '../utils/vat';

interface CompanyExpensesSummaryProps {
  isDarkMode?: boolean;
  onNavigateToDetail?: (view: string) => void;
  onNavigate?: (page: string) => void;
}

const CompanyExpensesSummary: React.FC<CompanyExpensesSummaryProps> = ({ 
  isDarkMode = false,
  onNavigateToDetail,
  onNavigate
}) => {
  const { salaries, pettyCashRecords, expenses: companyExpenses, projects, subcontractors, purchases, cashClearanceRecords, assets } = useAppContext();
  
  // Calculate totals
  const totalSalaries = salaries.reduce((sum, salary) => sum + (salary.totalAmount || 0), 0);
  const totalPettyCash = pettyCashRecords.reduce((sum, entry) => sum + (entry.amount || 0), 0);
  // Only count general expenses (no project association) in the total
  const totalGeneralExpenses = companyExpenses
    .filter(expense => !expense.projectId || expense.projectId === '')
    .reduce((sum, expense) => sum + (expense.amount || 0), 0);
  
  // Calculate total asset value
  const totalAssetValue = assets.reduce((sum, asset) => sum + (asset.currentValue || 0), 0);
  
  // Calculate VAT totals for general company expenses only
  const totalVAT = companyExpenses
    .filter(expense => (!expense.projectId || expense.projectId === '') && expense.includeVAT && expense.vatAmount)
    .reduce((sum, expense) => sum + (expense.vatAmount || 0), 0);

  const isVatPaymentCategory = (category: string | undefined) => {
    const normalized = String(category || '')
      .trim()
      .toLowerCase()
      .replace(/_/g, '-')
      .replace(/\s+/g, '-');
    return normalized === 'vat-payment' || normalized === 'vatpayment';
  };

  const vatPaymentsTotal = useMemo(() => {
    return companyExpenses
      .filter(expense => (!expense.projectId || expense.projectId === ''))
      .filter(expense => expense.status === 'approved' && isVatPaymentCategory(expense.category))
      .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  }, [companyExpenses]);
  
  // Calculate net VAT from all sources (similar to VATReports page)
  const netVAT = useMemo(() => {
    // Calculate total input VAT (VAT we paid that can be reclaimed)
    const subcontractorVAT = subcontractors
      .flatMap(s => s.payments)
      .filter(payment => payment.includeVAT && payment.status === 'paid')
      .reduce((sum, payment) => sum + calculateVAT(payment.amount, true), 0);

    const purchaseVAT = purchases
      .filter(purchase => purchase.includeVAT && purchase.status === 'delivered')
      .reduce((sum, purchase) => sum + calculateVAT(purchase.totalPrice, true), 0);

    const expenseVAT = companyExpenses
      .filter(expense => (!expense.projectId || expense.projectId === '') && expense.includeVAT && expense.status === 'approved')
      .reduce((sum, expense) => sum + calculateVAT(expense.amount, true), 0);

    const cashClearanceVAT = cashClearanceRecords
      .filter(record => record.includeVAT)
      .reduce((sum, record) => sum + (record.vatAmount || 0), 0);

    // Calculate total output VAT (VAT we collected from customers)
    const variationVAT = projects
      .flatMap(p => p.variations)
      .filter(v => v.includeVAT && v.status === 'approved')
      .reduce((sum, v) => sum + calculateVAT(v.amount, true), 0);

    const paymentReceiptVAT = projects
      .flatMap(p => p.paymentReceipts)
      .filter(pr => pr.includeVAT)
      .reduce((sum, pr) => sum + calculateVAT(pr.amount, true), 0);

    // Calculate net VAT (Output VAT - Input VAT), then reduce approved VAT payments.
    const outputVAT = variationVAT + paymentReceiptVAT;
    const inputVAT = subcontractorVAT + purchaseVAT + expenseVAT + cashClearanceVAT;
    return (outputVAT - inputVAT) - vatPaymentsTotal;
  }, [projects, subcontractors, purchases, companyExpenses, cashClearanceRecords, vatPaymentsTotal]);
  
  const totalCompanyExpenses = totalSalaries + totalPettyCash + totalGeneralExpenses;
  // Calculate adjusted total by adding net VAT to total company expenses
  const adjustedTotalCompanyExpenses = totalCompanyExpenses + netVAT;

  return (
    <div className="p-6">
      <h1 className={`text-3xl font-bold mb-8 text-center ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Company Expenses Overview</h1>
      
      {/* Total Company Expenses - Prominent Display */}
      <div 
        className={`rounded-2xl shadow-xl p-8 mb-8 cursor-pointer transition-all duration-300 hover:shadow-2xl transform hover:-translate-y-1 ${
          isDarkMode ? 'bg-gradient-to-r from-blue-900 to-indigo-900 hover:from-blue-800 hover:to-indigo-800' : 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500'
        }`}
        onClick={() => onNavigateToDetail && onNavigateToDetail('company-expenses')}
      >
        <div className="flex justify-between items-center">
          <div>
            <h2 className={`text-xl font-semibold mb-2 ${isDarkMode ? 'text-blue-200' : 'text-blue-100'}`}>Total Company Expenses</h2>
            <p className="text-4xl font-bold text-white">
              <FontCurrency amount={totalCompanyExpenses} />
            </p>
            {/* Display adjusted total with net VAT addition */}
            <p className={`text-lg mt-2 ${isDarkMode ? 'text-blue-200' : 'text-blue-100'}`}>
              Adjusted Total: <FontCurrency amount={adjustedTotalCompanyExpenses} />
            </p>
            {netVAT !== 0 && (
              <p className={`text-sm mt-1 ${isDarkMode ? 'text-blue-300' : 'text-blue-200'}`}>
                Net VAT ({netVAT < 0 ? 'Reclaimable' : 'Payable'}): <FontCurrency amount={netVAT} />
              </p>
            )}
          </div>
          <div className={`text-right ${isDarkMode ? 'text-blue-200' : 'text-blue-100'}`}>
            <p className="text-sm">Click to view details</p>
          </div>
        </div>
      </div>
      
      {/* Asset Value Display */}
      <div 
        className={`rounded-xl shadow-lg p-6 mb-8 cursor-pointer transition-all duration-300 hover:shadow-xl ${
          isDarkMode ? 'bg-gray-800 hover:bg-gray-750' : 'bg-white hover:bg-gray-50'
        }`}
        onClick={() => onNavigate ? onNavigate('assets') : onNavigateToDetail && onNavigateToDetail('assets')}
      >
        <div className="flex justify-between items-start">
          <div>
            <h3 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Asset Value</h3>
            <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              <FontCurrency amount={totalAssetValue} />
            </p>
          </div>
          <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-yellow-900' : 'bg-yellow-100'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
        </div>
        <p className={`text-sm mt-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          Total value of company assets
        </p>
      </div>
      
      {/* Individual Expense Categories */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Total Staff Salaries */}
        <div 
          className={`rounded-xl shadow-lg p-6 cursor-pointer transition-all duration-300 hover:shadow-xl ${
            isDarkMode ? 'bg-gray-800 hover:bg-gray-750' : 'bg-white hover:bg-gray-50'
          }`}
          onClick={() => onNavigateToDetail && onNavigateToDetail('salaries')}
        >
          <div className="flex justify-between items-start">
            <div>
              <h3 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff Salaries</h3>
              <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                <FontCurrency amount={totalSalaries} />
              </p>
            </div>
            <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-blue-900' : 'bg-blue-100'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
          </div>
          <p className={`text-sm mt-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            Annual staff compensation
          </p>
        </div>
        
        {/* Total Petty Cash */}
        <div 
          className={`rounded-xl shadow-lg p-6 cursor-pointer transition-all duration-300 hover:shadow-xl ${
            isDarkMode ? 'bg-gray-800 hover:bg-gray-750' : 'bg-white hover:bg-gray-50'
          }`}
          onClick={() => onNavigateToDetail && onNavigateToDetail('petty-cash')}
        >
          <div className="flex justify-between items-start">
            <div>
              <h3 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Petty Cash</h3>
              <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                <FontCurrency amount={totalPettyCash} />
              </p>
            </div>
            <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-green-900' : 'bg-green-100'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <p className={`text-sm mt-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              Small business transactions
            </p>
        </div>
        
        {/* Total General Expenses */}
        <div 
          className={`rounded-xl shadow-lg p-6 cursor-pointer transition-all duration-300 hover:shadow-xl ${
            isDarkMode ? 'bg-gray-800 hover:bg-gray-750' : 'bg-white hover:bg-gray-50'
          }`}
          onClick={() => onNavigateToDetail && onNavigateToDetail('general')}
        >
          <div className="flex justify-between items-start">
            <div>
              <h3 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>General Expenses</h3>
              <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                <FontCurrency amount={totalGeneralExpenses} />
              </p>
              {totalVAT > 0 && (
                <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  VAT: <FontCurrency amount={totalVAT} />
                </p>
              )}
            </div>
            <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-purple-900' : 'bg-purple-100'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
          <p className={`text-sm mt-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            Operational and administrative costs
          </p>
        </div>
      </div>
      
      {/* Net VAT Summary Card */}
      <div 
        className={`rounded-xl shadow-lg p-6 mb-8 cursor-pointer transition-all duration-300 hover:shadow-xl ${
          isDarkMode ? 'bg-gray-800 hover:bg-gray-750' : 'bg-white hover:bg-gray-50'
        }`}
        onClick={() => onNavigateToDetail && onNavigateToDetail('vat-reports')}
      >
        <div className="flex justify-between items-start">
          <div>
            <h3 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Net VAT Position</h3>
            <p className={`text-2xl font-bold ${
              netVAT < 0 
                ? isDarkMode ? 'text-blue-400' : 'text-blue-600' 
                : netVAT > 0
                  ? isDarkMode ? 'text-red-400' : 'text-red-600'
                  : isDarkMode ? 'text-gray-400' : 'text-gray-600'
            }`}>
              <FontCurrency amount={netVAT} />
            </p>
            <p className={`text-sm mt-1 ${
              netVAT < 0 
                ? isDarkMode ? 'text-blue-300' : 'text-blue-500' 
                : netVAT > 0
                  ? isDarkMode ? 'text-red-300' : 'text-red-500'
                  : isDarkMode ? 'text-gray-300' : 'text-gray-500'
            }`}>
              {netVAT < 0 ? 'VAT Reclaimable' : netVAT > 0 ? 'VAT Payable' : 'VAT Balanced'}
            </p>
          </div>
          <div className={`p-2 rounded-lg ${
            netVAT < 0 
              ? isDarkMode ? 'bg-blue-900' : 'bg-blue-100' 
              : netVAT > 0
                ? isDarkMode ? 'bg-red-900' : 'bg-red-100'
                : isDarkMode ? 'bg-gray-700' : 'bg-gray-100'
          }`}>
            <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 ${
              netVAT < 0 
                ? isDarkMode ? 'text-blue-400' : 'text-blue-600' 
                : netVAT > 0
                  ? isDarkMode ? 'text-red-400' : 'text-red-600'
                  : isDarkMode ? 'text-gray-400' : 'text-gray-600'
            }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
        </div>
        <p className={`text-sm mt-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          Net VAT position from all business transactions. Click to view detailed VAT reports.
        </p>
      </div>
      
      <div className={`rounded-lg shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="p-6">
          <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
            How to Use This Summary
          </h2>
          <ul className={`space-y-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            <li className="flex items-start">
              <span className={`mr-2 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>â€¢</span>
              <span>Click on the Total Company Expenses card to view detailed breakdown by category</span>
            </li>
            <li className="flex items-start">
              <span className={`mr-2 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>â€¢</span>
              <span>Click on any individual category card to view detailed monthly data</span>
            </li>
            <li className="flex items-start">
              <span className={`mr-2 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>â€¢</span>
              <span>Click on the Net VAT Position card to view detailed VAT reports and transactions</span>
            </li>
            <li className="flex items-start">
              <span className={`mr-2 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>â€¢</span>
              <span>In detailed views, use filters to select specific years and months</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default CompanyExpensesSummary;
