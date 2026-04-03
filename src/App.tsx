import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import { AppProvider, useAppContext } from './contexts/AppContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import StaffManagement from './pages/StaffManagement';
import StaffVacation from './pages/StaffVacation';

import CompanyExpensesDashboard from './pages/CompanyExpensesDashboard';
import GeneralExpenses from './pages/GeneralExpenses';
import Invoices from './pages/Invoices';
import PurchaseOrders from './pages/PurchaseOrders';
import CompanyExpensesReport from './pages/CompanyExpensesReport';
import CashManagement from './pages/CashManagement';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Projects from './pages/Projects';
import Subcontractors from './pages/Subcontractors';
import LabourPayments from './pages/LabourPayments';
import Purchases from './pages/Purchases';
import Vendors from './pages/Vendors';
import AMC from './pages/AMC';
import Shareholders from './pages/Shareholders';
import VATReports from './pages/VATReports';
import AssetList from './pages/AssetList';
import Timesheets from './pages/Timesheets';
import Login from './components/Login';
import PrintPreview from './components/PrintPreview';
import UserManagement from './pages/UserManagement';
import MasterFiles from './pages/MasterFiles';
import ActivityLog from './pages/ActivityLog';
import { canAccessPage, getDefaultPageForRole } from './utils/pageAccess';




// Error Boundary Component
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error using a custom logger function
    if (process.env.NODE_ENV === 'development') {
      console.error('Error caught by boundary:', error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900">
          <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg max-w-md">
            <h2 className="text-2xl font-bold text-red-600 mb-4">Something went wrong</h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              An unexpected error occurred in the application. Please refresh the page to continue.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const AppContent: React.FC = () => {
  const [activePage, setActivePage] = useState('dashboard');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [printPreview, setPrintPreview] = useState<{ content: string; title: string } | null>(null);

  const appContext = useAppContext();
  const { currentUser, logout, isLoading } = useAuth();

  // Add event listener for navigation
  useEffect(() => {
    const handleNavigation = (event: CustomEvent) => {
      const target = String(event.detail || '');
      if (canAccessPage(currentUser?.role, target)) {
        setActivePage(target);
      } else {
        setActivePage(getDefaultPageForRole(currentUser?.role));
      }
    };

    window.addEventListener('navigate', handleNavigation as EventListener);
    
    return () => {
      window.removeEventListener('navigate', handleNavigation as EventListener);
    };
  }, [currentUser?.role]);

  const handlePrintPreview = React.useCallback(async () => {

    
    if (!window.electronAPI?.generatePrintPreview) {

      window.electronAPI?.showMessageBox?.({
        type: 'error',
        title: 'Print Preview Error',
        message: 'Print preview functionality not available',
        detail: 'The print preview method is not available in this context'
      });
      return;
    }
    
    try {
      // Determine current page type based on activePage state
      let pageType = 'general';
      switch (activePage) {
        case 'dashboard':
          pageType = 'dashboard';
          break;
        case 'projects':
          pageType = 'projects';
          break;
        case 'subcontractors':
          pageType = 'subcontractors';
          break;
        case 'purchases':
          pageType = 'purchases';
          break;
        case 'invoices':
          pageType = 'invoices';
          break;
        case 'purchase-orders':
          pageType = 'general';
          break;
        case 'labour-payments':
          pageType = 'labour';
          break;
        case 'expenses':
        case 'general-expenses':
          pageType = 'expenses';
          break;
        case 'petty-cash':
          pageType = 'pettycash';
          break;
        case 'staff':
        case 'staff-management':
          pageType = 'salaries';
          break;
        case 'vat-reports':
          pageType = 'vat';
          break;
        case 'vendors':
          pageType = 'vendors';
          break;
        case 'assets':
          pageType = 'assets';
          break;
        case 'timesheets':
          pageType = 'timesheets';
          break;
        default:
          pageType = 'general';
      }


      const result = await window.electronAPI?.generatePrintPreview?.(pageType);

      
      if (result?.success) {
        // Set the preview content to display
        setPrintPreview({
          content: result.content || '',
          title: result.title || 'Print Preview'
        });
      } else {
        
        window.electronAPI?.showMessageBox?.({
          type: 'error',
          title: 'Print Preview Failed',
          message: 'Failed to generate print preview',
          detail: result?.error || 'Unknown error'
        });
      }
    } catch (error: unknown) {

      // Add more detailed error information
      const errorDetail = error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : 'No stack trace available';
      
      window.electronAPI?.showMessageBox?.({
        type: 'error',
        title: 'Print Preview Error',
        message: 'An error occurred during print preview generation',
        detail: `Error: ${errorDetail}\n\nStack trace: ${errorStack}`
      });
    }
  }, [activePage, setPrintPreview]);

  const handlePrint = React.useCallback(async () => {
    
    if (!window.electronAPI?.printPage) {

      window.electronAPI?.showMessageBox?.({
        type: 'error',
        title: 'Print Error',
        message: 'Print functionality not available',
        detail: 'The print method is not available in this context'
      });
      return;
    }
    
    try {

      const result = await window.electronAPI?.printPage?.();
      
      if (result?.success) {
        // Check if there's a note in the result
        console.log('Print operation successful');
      } else {
        window.electronAPI?.showMessageBox?.({
          type: 'error',
          title: 'Print Failed',
          message: 'Failed to print the document',
          detail: result?.error || 'Unknown error'
        });
      }
    } catch (error: unknown) {
      // Log error for debugging in development
      if (process.env.NODE_ENV === 'development') {
        console.error('Error during operation:', error);
      }
      window.electronAPI?.showMessageBox?.({
        type: 'error',
        title: 'Print Error',
        message: 'An error occurred during printing',
        detail: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }, []);

  // Listen for data restore events
  useEffect(() => {
    const handleDataRestored = () => {

      // Force a reload of all data
      // Note: reloadDataFromFiles is not available in current AppContext
      Promise.resolve().then(() => {
        // Trigger a re-render of the entire app
        // Using forceUpdate pattern instead of refreshTrigger
        window.location.reload();

      }).catch((error: unknown) => {
        console.error('Error reloading data:', error);
      });
    };

    // Add the listener through Electron API
    window.electronAPI?.onDataRestored?.(handleDataRestored);
    
    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('data-restored');
    };
  }, [appContext]);

  // User state is now managed by AuthContext, so we don't need to manage it here anymore
  // The currentUser is accessed directly from the useAuth hook

  // Handle menu save event
  useEffect(() => {
    const handleMenuSave = () => {
      // Implement save functionality
      console.log('Menu save triggered');

      // This would save all current data
      // Note: getAllData is not available in current AppContext
      const allData = {
        staffList: appContext.staffList,
        expenses: appContext.expenses,
        salaries: appContext.salaries,
        pettyCashRecords: appContext.pettyCashRecords,
        cashClearanceRecords: appContext.cashClearanceRecords,
        projects: appContext.projects,
        subcontractors: appContext.subcontractors,
        labourPayments: appContext.labourPayments,
        purchases: appContext.purchases,
        vendors: appContext.vendors,
        amcContracts: appContext.amcContracts,
        shareholders: appContext.shareholders,
        leaveRecords: appContext.leaveRecords,
        leaveSalaryRecords: appContext.leaveSalaryRecords,
        assets: appContext.assets
      };
      
      // Save each data type
      const savePromises = Object.keys(allData).map((key) => {
        return window.electronAPI?.saveData?.(key, allData[key as keyof typeof allData]);
      });
      
      Promise.all(savePromises).then(() => {
        window.electronAPI?.showMessageBox?.({
          type: 'info',
          title: 'Save Successful',
          message: 'Data Saved Successfully',
          detail: 'All data has been saved to the local storage.',
          buttons: ['OK']
        });
      }).catch((error: unknown) => {
        if (process.env.NODE_ENV === 'development') {
          console.error('Error during export operation:', error);
        }
        window.electronAPI?.showMessageBox?.({
          type: 'error',
          title: 'Save Failed',
          message: 'Failed to Save Data',
          detail: error instanceof Error ? error.message : 'An error occurred while saving data.',
          buttons: ['OK']
        });
      });
    };

    // Add the listener
    window.electronAPI?.onMenuSave?.(handleMenuSave);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-save');
    };
  }, [appContext]);

  // Handle menu save as event
  useEffect(() => {
    const handleMenuSaveAs = async () => {
      // Implement save as functionality
      console.log('Menu save as triggered');
      try {
        // Get all data
        // Note: getAllData is not available in current AppContext
        const allData = {
          staffList: appContext.staffList,
          expenses: appContext.expenses,
          salaries: appContext.salaries,
          pettyCashRecords: appContext.pettyCashRecords,
          cashClearanceRecords: appContext.cashClearanceRecords,
          projects: appContext.projects,
          subcontractors: appContext.subcontractors,
          labourPayments: appContext.labourPayments,
          purchases: appContext.purchases,
          vendors: appContext.vendors,
          amcContracts: appContext.amcContracts,
          shareholders: appContext.shareholders,
          leaveRecords: appContext.leaveRecords,
          leaveSalaryRecords: appContext.leaveSalaryRecords,
          assets: appContext.assets
        };

        // Use the saveWithPicker function to save to a selected location
        const result = await window.electronAPI?.saveWithPicker?.(allData, `blue-arrow-backup-${new Date().toISOString().split('T')[0]}.json`);
        
        if (result?.success) {
          window.electronAPI?.showMessageBox?.({
            type: 'info',
            title: 'Save As Successful',
            message: 'Data Saved Successfully',
            detail: `Data has been saved to: ${result.path}`,
            buttons: ['OK']
          });
        } else if (result && !result.success && result.error) {
          window.electronAPI?.showMessageBox?.({
            type: 'error',
            title: 'Save As Failed',
            message: 'Failed to Save Data',
            detail: result.error || 'An error occurred while saving data.',
            buttons: ['OK']
          });
        }
      } catch (error: unknown) {
        console.error('Error during operation:', error);
        window.electronAPI?.showMessageBox?.({
          type: 'error',
          title: 'Save As Failed',
          message: 'Failed to Save Data',
          detail: error instanceof Error ? error.message : 'An error occurred while saving data.',
          buttons: ['OK']
        });
      }
    };

    // Add the listener
    window.electronAPI?.onMenuSaveAs?.(handleMenuSaveAs);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-save-as');
    };
  }, [appContext]);

  // Handle menu open event
  useEffect(() => {
    const handleMenuOpen = async () => {
      // Implement open functionality
      console.log('Menu open triggered');

      // Show a dialog to select a file to open
      try {
        const result = await window.electronAPI?.openWithPicker?.();
        
        if (result?.success && result.path) {
          // If user selected a file, restore the data from that file
          console.log('File selected, restoring data from:', result.path);
          
          const restoreResult = await window.electronAPI?.restoreDataDirect?.(result.path);
          
          if (restoreResult?.success) {
            // After successful restore, reload data and refresh UI
            // Note: reloadDataFromFiles is not available in current AppContext
            // Data should be reloaded by the data-restored event listener
            // Using forceUpdate pattern instead of refreshTrigger
            window.location.reload();
            
            window.electronAPI?.showMessageBox?.({
              type: 'info',
              title: 'File Opened Successfully',
              message: 'File opened successfully',
              detail: `File loaded from: ${result.path}`,
              buttons: ['OK']
            });
          } else {
            window.electronAPI?.showMessageBox?.({
              type: 'error',
              title: 'Open File Failed',
              message: 'Failed to open file',
              detail: restoreResult?.error || 'Unknown error occurred while restoring data.',
              buttons: ['OK']
            });
          }
        }
        // If result is null or undefined, it means the dialog was cancelled or API unavailable
      } catch (error: unknown) {
        // Log error for debugging in development
        if (process.env.NODE_ENV === 'development') {
          console.error('Error opening file:', error);
        }
        window.electronAPI?.showMessageBox?.({
          type: 'error',
          title: 'Open File Error',
          message: 'An error occurred while opening the file',
          detail: error instanceof Error ? error.message : 'Unknown error occurred.',
          buttons: ['OK']
        });
      }
    };

    // Add the listener
    window.electronAPI?.onMenuOpen?.(handleMenuOpen);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-open');
    };
  }, [appContext]);

  // Handle menu open data directory event
  useEffect(() => {
    const handleMenuOpenDataDirectory = () => {
      // Implement open data directory functionality
      console.log('Menu open data directory triggered');

      // Open the application's data directory in the file explorer
      if (window.electronAPI?.openDataDirectory) {
        window.electronAPI.openDataDirectory().then((result: { success: boolean; error?: string }) => {
          if (result?.success) {
          } else {
            window.electronAPI?.showMessageBox?.({
              type: 'error',
              title: 'Open Directory Failed',
              message: 'Failed to open data directory',
              detail: result?.error || 'Unknown error occurred while opening the data directory.',
              buttons: ['OK']
            });
          }
        }).catch((error: unknown) => {
          // Log error for debugging in development
          if (process.env.NODE_ENV === 'development') {
            console.error('Error opening data directory:', error);
          }
          window.electronAPI?.showMessageBox?.({
            type: 'error',
            title: 'Open Directory Error',
            message: 'An error occurred while opening the data directory',
            detail: error instanceof Error ? error.message : 'Unknown error occurred.',
            buttons: ['OK']
          });
        });
      } else {
        // Fallback: Show a message if the API is not available
        window.electronAPI?.showMessageBox?.({
          type: 'info',
          title: 'Functionality Not Available',
          message: 'Open data directory functionality is not available in this context.'
        });
      }
    };

    // Add the listener
    window.electronAPI?.onMenuOpenDataDirectory?.(handleMenuOpenDataDirectory);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-open-data-directory');
    };
  }, []);

  // Handle menu print event
  useEffect(() => {
    const handleMenuPrint = () => {
      // Implement print functionality
      console.log('Menu print triggered');

      handlePrint();
    };

    // Add the listener
    window.electronAPI?.onMenuPrint?.(handleMenuPrint);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-print');
    };
  }, [handlePrint]);

  // Handle menu print preview event
  useEffect(() => {
    const handleMenuPrintPreview = () => {
      // Implement print preview functionality
      console.log('Menu print preview triggered');

      handlePrintPreview();
    };

    // Add the listener
    window.electronAPI?.onMenuPrintPreview?.(handleMenuPrintPreview);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-print-preview');
    };
  }, [handlePrintPreview]);

  // Handle menu export excel event
  useEffect(() => {
    const handleMenuExportExcel = async () => {
      // Implement export to excel functionality
      console.log('Menu export excel triggered');

      try {
        // Determine current page type based on activePage state
        let pageData: unknown[] = [];
        let fileName = 'export';
        
        switch (activePage) {
          case 'projects':
            pageData = appContext.projects;
            fileName = 'projects-export';
            break;
          case 'staff':
          case 'staff-management':
            pageData = appContext.staffList;
            fileName = 'staff-export';
            break;
          case 'vendors':
            pageData = appContext.vendors;
            fileName = 'vendors-export';
            break;
          case 'purchases':
            pageData = appContext.purchases;
            fileName = 'purchases-export';
            break;
          case 'invoices':
            pageData = [];
            fileName = 'invoices-export';
            break;
          case 'purchase-orders':
            pageData = [];
            fileName = 'purchase-orders-export';
            break;
          case 'company-expenses':
            pageData = appContext.expenses;
            fileName = 'company-expenses-export';
            break;
          case 'general-expenses':
            pageData = appContext.expenses;
            fileName = 'general-expenses-export';
            break;
          case 'petty-cash':
            pageData = appContext.pettyCashRecords;
            fileName = 'petty-cash-export';
            break;
          case 'labour-payments':
            pageData = appContext.labourPayments;
            fileName = 'labour-payments-export';
            break;
          case 'subcontractors':
            pageData = appContext.subcontractors;
            fileName = 'subcontractors-export';
            break;
          case 'assets':
            pageData = appContext.assets;
            fileName = 'assets-export';
            break;
          case 'timesheets':
            pageData = [];
            fileName = 'timesheets-export';
            break;
          default:
            // Export all data
            pageData = [
              { section: 'Projects', data: appContext.projects },
              { section: 'Staff', data: appContext.staffList },
              { section: 'Vendors', data: appContext.vendors },
              { section: 'Purchases', data: appContext.purchases },
              { section: 'Company Expenses', data: appContext.expenses },
              { section: 'General Expenses', data: appContext.expenses },
              { section: 'Petty Cash', data: appContext.pettyCashRecords },
              { section: 'Labour Payments', data: appContext.labourPayments },
              { section: 'Subcontractors', data: appContext.subcontractors },
              { section: 'Assets', data: appContext.assets }
            ];
            fileName = 'full-export';
        }

        // Use the exportToCSV function
        const result = await window.electronAPI?.exportToCSV?.(pageData, `${fileName}-${new Date().toISOString().split('T')[0]}.csv`);
        
        if (result?.success) {
          window.electronAPI?.showMessageBox?.({
            type: 'info',
            title: 'Export Successful',
            message: 'Data Exported Successfully',
            detail: `Data has been exported to: ${result.path}`,
            buttons: ['OK']
          });
        } else if (result && !result.success && result.error) {
          window.electronAPI?.showMessageBox?.({
            type: 'error',
            title: 'Export Failed',
            message: 'Failed to Export Data',
            detail: result.error || 'An error occurred while exporting data.',
            buttons: ['OK']
          });
        }
      } catch (error: unknown) {
        // Log error for debugging in development
        if (process.env.NODE_ENV === 'development') {
          console.error('Error during operation:', error);
        }
        window.electronAPI?.showMessageBox?.({
          type: 'error',
          title: 'Export Failed',
          message: 'Failed to Export Data',
          detail: error instanceof Error ? error.message : 'An error occurred while exporting data.',
          buttons: ['OK']
        });
      }
    };

    // Add the listener
    window.electronAPI?.onMenuExportExcel?.(handleMenuExportExcel);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-export-excel');
    };
  }, [activePage, appContext]);

  // Handle menu export pdf event
  useEffect(() => {
    const handleMenuExportPDF = async () => {
      // Implement export to pdf functionality
      // Log export PDF trigger for debugging in development
      if (process.env.NODE_ENV === 'development') {
        console.log('Menu export PDF triggered');
      }

      try {
        // Determine current page type based on activePage state
        let fileName = 'export';
        
        switch (activePage) {
          case 'projects':
            fileName = 'projects-export';
            break;
          case 'staff':
          case 'staff-management':
            fileName = 'staff-export';
            break;
          case 'vendors':
            fileName = 'vendors-export';
            break;
          case 'purchases':
            fileName = 'purchases-export';
            break;
          case 'invoices':
            fileName = 'invoices-export';
            break;
          case 'purchase-orders':
            fileName = 'purchase-orders-export';
            break;
          case 'company-expenses':
            fileName = 'company-expenses-export';
            break;
          case 'general-expenses':
            fileName = 'general-expenses-export';
            break;
          case 'petty-cash':
            fileName = 'petty-cash-export';
            break;
          case 'labour-payments':
            fileName = 'labour-payments-export';
            break;
          case 'subcontractors':
            fileName = 'subcontractors-export';
            break;
          case 'assets':
            fileName = 'assets-export';
            break;
          case 'timesheets':
            fileName = 'timesheets-export';
            break;
          default:
            fileName = 'full-export';
        }

        // Use the exportToPDF function
        const result = await window.electronAPI?.exportToPDF?.({}, `${fileName}-${new Date().toISOString().split('T')[0]}.pdf`);
        
        if (result?.success) {
          window.electronAPI?.showMessageBox?.({
            type: 'info',
            title: 'Export Successful',
            message: 'Data Exported Successfully',
            detail: `Data has been exported to: ${result.path}`,
            buttons: ['OK']
          });
        } else if (result && !result.success && result.error) {
          window.electronAPI?.showMessageBox?.({
            type: 'error',
            title: 'Export Failed',
            message: 'Failed to Export Data',
            detail: result.error || 'An error occurred while exporting data.',
            buttons: ['OK']
          });
        }
      } catch (error: unknown) {
        // Log error for debugging in development
        if (process.env.NODE_ENV === 'development') {
          console.error('Error during operation:', error);
        }
        window.electronAPI?.showMessageBox?.({
          type: 'error',
          title: 'Export Failed',
          message: 'Failed to Export Data',
          detail: error instanceof Error ? error.message : 'An error occurred while exporting data.',
          buttons: ['OK']
        });
      }
    };

    // Add the listener
    window.electronAPI?.onMenuExportPDF?.(handleMenuExportPDF);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-export-pdf');
    };
  }, [activePage]);

  // Handle menu export event
  useEffect(() => {
    const handleMenuExport = async () => {
      // Implement export functionality
      // Log export trigger for debugging in development
      if (process.env.NODE_ENV === 'development') {
        console.log('Menu export triggered');
      }

      try {
        // Use the printDashboard function which handles exporting dashboard data
        const result = await window.electronAPI?.printDashboard?.();
        
        if (result?.success) {
          window.electronAPI?.showMessageBox?.({
            type: 'info',
            title: 'Export Successful',
            message: 'Dashboard Exported Successfully',
            detail: `Dashboard has been exported to: ${result.path}`,
            buttons: ['OK']
          });
        } else if (result && !result.success && result.error) {
          window.electronAPI?.showMessageBox?.({
            type: 'error',
            title: 'Export Failed',
            message: 'Failed to Export Dashboard',
            detail: result.error || 'An error occurred while exporting the dashboard.',
            buttons: ['OK']
          });
        }
      } catch (error: unknown) {
        // Log error for debugging in development
        if (process.env.NODE_ENV === 'development') {
          console.error('Error during operation:', error);
        }
        window.electronAPI?.showMessageBox?.({
          type: 'error',
          title: 'Export Failed',
          message: 'Failed to Export Dashboard',
          detail: error instanceof Error ? error.message : 'An error occurred while exporting the dashboard.',
          buttons: ['OK']
        });
      }
    };

    // Add the listener
    window.electronAPI?.onMenuExport?.(handleMenuExport);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-export');
    };
  }, []);

  // Handle menu backup event
  useEffect(() => {
    const handleMenuBackup = () => {
      // Implement backup functionality
      // Log backup trigger for debugging in development
      if (process.env.NODE_ENV === 'development') {
        console.log('Menu backup triggered');
      }

      window.electronAPI?.backupData?.().then((result: { success: boolean; path?: string; fileCount?: number; size?: number; error?: string }) => {
        if (result?.success) {
          window.electronAPI?.showMessageBox?.({
            type: 'info',
            title: 'Backup Successful',
            message: 'Data Backup Completed',
            detail: `Backup created successfully at: ${result.path}\n${result.fileCount} files backed up (${result.size} bytes)`,
            buttons: ['OK']
          });
        } else {
          window.electronAPI?.showMessageBox?.({
            type: 'error',
            title: 'Backup Failed',
            message: 'Data Backup Failed',
            detail: result?.error || 'Unknown error occurred during backup.',
            buttons: ['OK']
          });
        }
      });
    };

    // Add the listener
    window.electronAPI?.onMenuBackup?.(handleMenuBackup);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-backup');
    };
  }, []);

  // Handle menu restore event
  useEffect(() => {
    // Set up menu restore listener
    const handleMenuRestore = () => {
      // Show a dialog to select a backup file
      if (process.env.NODE_ENV === 'development') {
        console.log('Menu restore triggered');
      }
      window.electronAPI?.showOpenDialog?.({
        title: 'Select Backup File',
        filters: [
          { name: 'JSON Files', extensions: ['json'] },
          { name: 'All Files', extensions: ['*'] }
        ],
        properties: ['openFile']
      }).then((result: { canceled: boolean; filePaths?: string[] }) => {
        if (!result?.canceled && result?.filePaths && result?.filePaths.length > 0) {
          const filePath = result.filePaths[0];
          
          // Confirm restore operation
          window.electronAPI?.showMessageBox?.({
            type: 'question',
            title: 'Confirm Restore',
            message: 'Restore Data',
            detail: `Are you sure you want to restore data from ${filePath}? This will replace all current data.`,
            buttons: ['Cancel', 'Restore'],
            defaultId: 0,
            cancelId: 0
          }).then((confirmResult: { response: number }) => {
            if (confirmResult?.response === 1) {
              // Perform restore
              window.electronAPI?.restoreDataDirect?.(filePath).then((restoreResult: { success: boolean; restoredKeys?: number; error?: string }) => {
                if (restoreResult?.success) {
                  // The data will be reloaded by the data-restored event listener
                  if (process.env.NODE_ENV === 'development') {
                    console.log(`Restored ${restoreResult.restoredKeys} data files. The application will be updated with the restored data.`);
                  }
                  window.electronAPI?.showMessageBox?.({
                    type: 'info',
                    title: 'Restore Successful',
                    message: 'Data Restored Successfully',
                    detail: `Restored ${restoreResult.restoredKeys} data files. The application will be updated with the restored data.`,
                    buttons: ['OK']
                  });
                } else {
                  window.electronAPI?.showMessageBox?.({
                    type: 'error',
                    title: 'Restore Failed',
                    message: 'Data Restore Failed',
                    detail: restoreResult?.error || 'Unknown error occurred during restore.',
                    buttons: ['OK']
                  });
                }
              });
            }
          });
        }
      });
    };

    // Add the listener
    window.electronAPI?.onMenuRestore?.(handleMenuRestore);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-restore');
    };
  }, [appContext]);  // Keep appContext as dependency since reloadDataFromFiles is used inside the callback

  // Handle menu logout event
  useEffect(() => {
    const handleMenuLogout = () => {
      // Implement logout functionality
      // Log logout trigger for debugging in development
      if (process.env.NODE_ENV === 'development') {
        console.log('Menu logout triggered');
      }

      handleLogout();
    };

    // Add the listener
    window.electronAPI?.onMenuLogout?.(handleMenuLogout);

    // Clean up listener on unmount
    return () => {
      window.electronAPI?.removeAllListeners?.('menu-logout');
    };
  }, []);

  // Login is now handled by the AuthContext, no need for this function

  const handleLogout = () => {
    // Implement logout functionality
    // Log logout handling for debugging in development
    if (process.env.NODE_ENV === 'development') {
      console.log('Handling logout');
    }

    // Show confirmation dialog
    if (window.electronAPI?.showMessageBox) {
      window.electronAPI.showMessageBox({
        type: 'question',
        title: 'Confirm Logout',
        message: 'Are you sure you want to logout?',
        detail: 'Any unsaved changes will be lost.',
        buttons: ['Cancel', 'Logout'],
        defaultId: 0,
        cancelId: 0
      }).then(async (result: { response: number }) => {
        if (result?.response === 1) {
          // User confirmed logout
          try {
            if (process.env.NODE_ENV === 'development') {
              console.log('Clearing Electron session...');
            }
            const sessionResult = await window.electronAPI.clearSession();
            if (sessionResult.success) {
              if (process.env.NODE_ENV === 'development') {
                console.log('Electron session cleared successfully.');
              }
            } else {
              if (process.env.NODE_ENV === 'development') {
                console.error('Failed to clear Electron session:', sessionResult.error);
              }
              // Even if it fails, proceed with frontend logout
            }
          } catch (error) {
            if (process.env.NODE_ENV === 'development') {
              console.error('Error calling clearSession:', error);
            }
          }
          
          // Use the auth context logout function
          logout();
          if (process.env.NODE_ENV === 'development') {
            console.log('Frontend logout complete.');
          }
        }
      });
    } else {
      // Fallback if electron API is not available
      const confirmed = window.confirm('Are you sure you want to logout? Any unsaved changes will be lost.');
      if (confirmed) {
        logout();
      }
    }
  };

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  const handleSetActivePage = (page: string) => {
    if (!canAccessPage(currentUser?.role, page)) {
      setActivePage(getDefaultPageForRole(currentUser?.role));
      setIsMobileSidebarOpen(false);
      return;
    }
    setActivePage(page);
    setIsMobileSidebarOpen(false);
  };

  useEffect(() => {
    if (!canAccessPage(currentUser?.role, activePage)) {
      setActivePage(getDefaultPageForRole(currentUser?.role));
    }
  }, [activePage, currentUser?.role]);

  const renderPage = () => {
    if (!canAccessPage(currentUser?.role, activePage)) {
      return <Dashboard isDarkMode={isDarkMode} onNavigate={setActivePage} />;
    }
    switch (activePage) {
      case 'dashboard':
        return <Dashboard isDarkMode={isDarkMode} onNavigate={setActivePage} onPrintPreview={handlePrintPreview} />;
      case 'staff':
      case 'staff-management':
        return (
          <StaffManagement 
            isDarkMode={isDarkMode}
            staffList={appContext.staffList}
            setStaffList={appContext.setStaffList}
            staffSalaryRecords={appContext.salaries}
            setStaffSalaryRecords={appContext.setSalaries}
            pettyCashRecords={appContext.pettyCashRecords}
            setPettyCashRecords={appContext.setPettyCashRecords}
            projects={appContext.projects}
            leaveRecords={appContext.leaveRecords as unknown as import('./types').StaffLeave[]}
            setLeaveRecords={appContext.setLeaveRecords as unknown as React.Dispatch<React.SetStateAction<import('./types').StaffLeave[]>>}
            leaveSalaryRecords={appContext.leaveSalaryRecords as unknown as import('./types').StaffLeaveSalary[]}
            setLeaveSalaryRecords={appContext.setLeaveSalaryRecords as unknown as React.Dispatch<React.SetStateAction<import('./types').StaffLeaveSalary[]>>}
          />
        );
      case 'staff-vacation':
        return <StaffVacation isDarkMode={isDarkMode} />;
      case 'user-management':
        return <UserManagement />;
      case 'master-files':
        return <MasterFiles />;
      case 'activity-log':
        return <ActivityLog isDarkMode={isDarkMode} />;
      case 'company-expenses':
        return <CompanyExpensesDashboard title="Company Expenses" isDarkMode={isDarkMode} onNavigate={setActivePage} />;
      case 'general-expenses':
        return (
          <GeneralExpenses
            title="General Expenses"
            data={appContext.expenses as unknown as import('./types').CompanyExpense[]}
            setData={appContext.setExpenses as unknown as React.Dispatch<React.SetStateAction<import('./types').CompanyExpense[]>>}
            isDarkMode={isDarkMode}
          />
        );
      case 'expenses-report':
        return <CompanyExpensesReport isDarkMode={isDarkMode} />;
      case 'cash-management':
        return <CashManagement isDarkMode={isDarkMode} />;
      case 'reports':
        return <Reports isDarkMode={isDarkMode} />;
      case 'settings':
        return <Settings isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />;
      case 'projects':
        return <Projects />;
      case 'subcontractors':
        return <Subcontractors isDarkMode={isDarkMode} />;
      case 'labour-payments':
        return <LabourPayments isDarkMode={isDarkMode} />;
      case 'purchases':
        return <Purchases isDarkMode={isDarkMode} />;
      case 'invoices':
        return <Invoices isDarkMode={isDarkMode} />;
      case 'purchase-orders':
        return <PurchaseOrders isDarkMode={isDarkMode} />;
      case 'vendors':
        return <Vendors isDarkMode={isDarkMode} />;
      case 'amc':
        return <AMC isDarkMode={isDarkMode} />;
      case 'shareholders':
        // Calculate net profit for shareholders
        const totalReceived = appContext.projects.reduce((sum, project) => sum + project.totalReceived, 0);
        const totalSalaryExpense = appContext.salaries.reduce((sum, salary) => sum + salary.totalAmount, 0);
        const totalPettyCashExpense = appContext.pettyCashRecords.reduce((sum, record) => sum + record.amount, 0);
        const totalLabourExpense = appContext.labourPayments.reduce((sum, payment) => sum + payment.totalAmount, 0);
        const totalPurchaseExpense = appContext.purchases.reduce((sum, purchase) => sum + purchase.totalPrice, 0);
        const totalSubcontractorPayments = appContext.subcontractors.reduce((sum, sub) =>
            sum + sub.payments.reduce((paySum: number, payment: { amount: number }) => paySum + payment.amount, 0), 0
        );
        const totalAMCValue = appContext.amcContracts.reduce((sum, contract: { contractValue: number; paymentReceived?: number }) => {
            const paymentReceived = contract.paymentReceived || 0;
            return sum + (contract.contractValue - paymentReceived);
        }, 0);
        
        const totalExpenses = totalSalaryExpense + totalPettyCashExpense + totalLabourExpense +
            totalPurchaseExpense + totalSubcontractorPayments + totalAMCValue;
            
        const netProfit = totalReceived - totalExpenses;
        
        // Calculate total paid dividends to adjust net profit
        const totalPaidDividends = appContext.shareholders.reduce((sum, shareholder) => {
            return sum + shareholder.dividends
                .filter(dividend => dividend.status === 'paid')
                .reduce((divSum, dividend) => divSum + dividend.amount, 0);
        }, 0);
        
        const adjustedNetProfit = netProfit - totalPaidDividends;
        
        return <Shareholders isDarkMode={isDarkMode} netProfit={adjustedNetProfit} />;
      case 'vat-reports':
        return <VATReports isDarkMode={isDarkMode} />;
      case 'assets':
        return <AssetList />;
      case 'timesheets':
        return <Timesheets isDarkMode={isDarkMode} />;

      default:
        return <Dashboard isDarkMode={isDarkMode} onNavigate={setActivePage} />;
    }
  };

  // Keep current session while auth restore is in progress (prevents logout-on-refresh flicker)
  if (isLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-900'}`}>
        <div className="text-sm font-medium">Loading session...</div>
      </div>
    );
  }

  // If user is not logged in, show login screen
  if (!currentUser) {
    return <Login />;
  }

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark bg-gray-900 text-white' : 'bg-gray-100 text-gray-900'}`}>
      <div
        className={`fixed inset-0 z-40 bg-black/40 lg:hidden ${isMobileSidebarOpen ? 'block' : 'hidden'}`}
        onClick={() => setIsMobileSidebarOpen(false)}
      />
      <div className="fixed top-20 bottom-0 left-0 z-50 lg:z-30">
        <div
          className={`h-full w-72 transform transition-transform duration-300 lg:translate-x-0 ${
            isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <Sidebar
            activePage={activePage}
            setActivePage={handleSetActivePage}
            isDarkMode={isDarkMode}
            currentUser={currentUser}
            onLogout={handleLogout}
          />
        </div>
      </div>
      <div className="flex h-screen min-h-0 flex-col overflow-hidden pt-20 lg:pl-72">
        <Header 
          isDarkMode={isDarkMode} 
          toggleDarkMode={toggleDarkMode} 
          currentUser={currentUser}
          onLogout={handleLogout}
          onMenuToggle={() => setIsMobileSidebarOpen((prev) => !prev)}
        />
        <main className="flex-1 min-h-0 min-w-0 overflow-auto p-3 sm:p-4">
          {renderPage()}
        </main>
        
        {/* Print Preview Modal */}
        {printPreview && (
          <PrintPreview
            content={printPreview.content}
            title={printPreview.title}
            onClose={() => setPrintPreview(null)}
            onPrint={async () => {
              setPrintPreview(null);
              // Call the print function directly
              try {
                
                const result = await window.electronAPI?.printPage?.();

                
                if (result?.success) {
                } else {
                  window.electronAPI?.showMessageBox?.({
                    type: 'error',
                    title: 'Print Failed',
                    message: 'Failed to print the document',
                    detail: result?.error || 'Unknown error'
                  });
                }
              } catch (error: unknown) {
                // Log error for debugging in development
                if (process.env.NODE_ENV === 'development') {
                  console.error('Error during print operation:', error);
                }
                window.electronAPI?.showMessageBox?.({
                  type: 'error',
                  title: 'Print Error',
                  message: 'An error occurred during printing',
                  detail: error instanceof Error ? error.message : 'Unknown error'
                });
              }
            }}
            isDarkMode={isDarkMode}
          />
        )}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppProvider>
          <AppContent />
        </AppProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
