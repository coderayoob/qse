import React, { useState } from 'react';
import { useAppContext } from '../contexts/AppContext';
import CompanyExpenses from './CompanyExpenses';
import CompanyExpensesSummary from './CompanyExpensesSummary';
import CompanyExpensesDetail from './CompanyExpensesDetail';

interface CompanyExpensesDashboardProps {
  title: string;
  isDarkMode?: boolean;
  onNavigate?: (page: string) => void;
}

const CompanyExpensesDashboard: React.FC<CompanyExpensesDashboardProps> = ({ 
  isDarkMode = false,
  onNavigate
}) => {
  const { 
    expenses: companyExpenses, 
    setExpenses: setCompanyExpenses, 
    pettyCashRecords, 
    setPettyCashRecords,
    salaries,
    setSalaries
  } = useAppContext();
  
  const [activeTab, setActiveTab] = useState<'salaries' | 'petty-cash' | 'general'>('salaries');
  const [viewMode, setViewMode] = useState<'summary' | 'detail'>('summary');
  const [detailView, setDetailView] = useState<'salaries' | 'petty-cash' | 'general' | 'company-expenses'>('company-expenses');

  const handleNavigateToDetail = (view: string) => {
    setDetailView(view as 'salaries' | 'petty-cash' | 'general' | 'company-expenses');
    setViewMode('detail');
  };

  const handleBackToSummary = () => {
    setViewMode('summary');
  };

  // Render summary view
  if (viewMode === 'summary') {
    return (
      <CompanyExpensesSummary 
        isDarkMode={isDarkMode} 
        onNavigateToDetail={handleNavigateToDetail} 
        onNavigate={onNavigate}
      />
    );
  }

  // Render detail view
  return (
    <div>
      {detailView === 'company-expenses' && (
        <div className="p-6">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 gap-4">
            <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Company Expenses Details</h1>
            <button
              onClick={handleBackToSummary}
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
          
          {/* Tab Navigation */}
          <div className={`mb-6 rounded-lg p-1 ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
            <nav className="flex flex-wrap">
              <button
                onClick={() => setActiveTab('salaries')}
                className={`whitespace-nowrap px-4 py-2 rounded-md text-sm font-medium transition-colors m-1 ${
                  activeTab === 'salaries'
                    ? isDarkMode
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-500 text-white'
                    : isDarkMode
                      ? 'text-gray-300 hover:text-white hover:bg-gray-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                }`}
              >
                Staff Salaries
              </button>
              <button
                onClick={() => setActiveTab('petty-cash')}
                className={`whitespace-nowrap px-4 py-2 rounded-md text-sm font-medium transition-colors m-1 ${
                  activeTab === 'petty-cash'
                    ? isDarkMode
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-500 text-white'
                    : isDarkMode
                      ? 'text-gray-300 hover:text-white hover:bg-gray-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                }`}
              >
                Petty Cash
              </button>
              <button
                onClick={() => setActiveTab('general')}
                className={`whitespace-nowrap px-4 py-2 rounded-md text-sm font-medium transition-colors m-1 ${
                  activeTab === 'general'
                    ? isDarkMode
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-500 text-white'
                    : isDarkMode
                      ? 'text-gray-300 hover:text-white hover:bg-gray-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                }`}
              >
                General Expenses (No Project)
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div>
            {activeTab === 'salaries' && (
              <CompanyExpenses
                title="Staff Salaries"
                data={salaries}
                setData={setSalaries}
                type="salary"
                isDarkMode={isDarkMode}
              />
            )}
            
            {activeTab === 'petty-cash' && (
              <CompanyExpenses
                title="Petty Cash"
                data={pettyCashRecords}
                setData={setPettyCashRecords}
                type="pettycash"
                isDarkMode={isDarkMode}
              />
            )}
            
            {activeTab === 'general' && (
              <CompanyExpenses
                title="General Expenses (Company Expenses with No Project Association)"
                data={companyExpenses}
                setData={setCompanyExpenses}
                type="general"
                isDarkMode={isDarkMode}
              />
            )}
          </div>
        </div>
      )}
      
      {detailView !== 'company-expenses' && (
        <CompanyExpensesDetail
          title={
            detailView === 'salaries' ? 'Staff Salaries' :
            detailView === 'petty-cash' ? 'Petty Cash' :
            'General Expenses (No Project)'
          }
          data={
            detailView === 'salaries' ? salaries :
            detailView === 'petty-cash' ? pettyCashRecords :
            companyExpenses
          }
          type={detailView}
          isDarkMode={isDarkMode}
          onBack={handleBackToSummary}
        />
      )}
    </div>
  );
};

export default CompanyExpensesDashboard;