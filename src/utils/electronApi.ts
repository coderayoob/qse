// src/utils/electronApi.ts
// Utility functions for Electron IPC communication

import { 
  Project, 
  Vendor, 
  Staff, 
  CompanyExpense, 
  StaffSalary, 
  PettyCashEntry, 
  CashClearanceEntry, 
  LabourPayment, 
  AMCContract, 
  User
} from '../types';
import { 
  StaffLeave,
  StaffLeaveSalary,
  Shareholder,
  Subcontractor,
  Purchase
} from '../types';

// Import logger
const logError = (message: string, ...args: unknown[]) => {
  if (process.env.NODE_ENV === 'development') {
    console.debug(message, ...args);
  }
};

// Interfaces that are still used by API functions
interface ShowSaveDialogOptions {
  title?: string;
  defaultPath?: string;
  buttonLabel?: string;
  filters?: { name: string; extensions: string[] }[];
  properties?: string[];
  message?: string;
  nameFieldLabel?: string;
  showsTagField?: boolean;
}

interface ShowOpenDialogOptions {
  title?: string;
  defaultPath?: string;
  buttonLabel?: string;
  filters?: { name: string; extensions: string[] }[];
  properties?: ('openFile' | 'openDirectory' | 'multiSelections' | 'showHiddenFiles' | 'createDirectory' | 'promptToCreate' | 'noResolveAliases' | 'treatPackageAsDirectory' | 'dontAddToRecent')[];
  message?: string;
}

interface ShowMessageBoxOptions {
  type?: 'none' | 'info' | 'error' | 'question' | 'warning';
  buttons?: string[];
  defaultId?: number;
  title?: string;
  message: string;
  detail?: string;
  checkboxLabel?: string;
  checkboxChecked?: boolean;
  icon?: string;
  cancelId?: number;
  noLink?: boolean;
  normalizeAccessKeys?: boolean;
}

// Define the data structure for all application data
interface AppData {
  staffList: Staff[];
  expenses: CompanyExpense[];
  salaries: StaffSalary[];
  pettyCashRecords: PettyCashEntry[];
  cashClearanceRecords: CashClearanceEntry[];
  projects: Project[];
  subcontractors: Subcontractor[];
  labourPayments: LabourPayment[];
  purchases: Purchase[];
  vendors: Vendor[];
  amcContracts: AMCContract[];
  shareholders: Shareholder[];
  leaveRecords: StaffLeave[];
  leaveSalaryRecords: StaffLeaveSalary[];
  companyExpenses: CompanyExpense[];
  users: User[];
}

// Define the simplified ElectronAPI interface to match the window.d.ts definition
interface ElectronAPI {
  // Basic Electron IPC methods
  on: (channel: string, callback: (...args: unknown[]) => void) => () => void;
  removeAllListeners: (channel: string) => void;

  // Dashboard operations
  printDashboard: () => Promise<{ success: boolean; path?: string; type?: string; error?: string }>;
  printPage: () => Promise<{ success: boolean; error?: string; pageType?: string; title?: string; note?: string }>;
  generatePrintPreview: (pageType: string) => Promise<{ success: boolean; content?: string; title?: string; error?: string }>;
  saveCurrentPage: (data: unknown) => Promise<{ success: boolean; path?: string; error?: string }>;

  // File operations with picker
  saveWithPicker: (data: AppData, defaultFilename?: string) => Promise<{ success: boolean; path?: string; error?: string }>;
  openWithPicker: () => Promise<{ success: boolean; data?: AppData; path?: string; error?: string }>;

  // Data management
  saveData: (key: string, data: unknown) => Promise<{ success: boolean; error?: string }>;
  loadData: (key: string) => Promise<{ success: boolean; data?: unknown; error?: string }>;
  backupData: () => Promise<{ success: boolean; path?: string; fileCount?: number; size?: number; error?: string }>;
  restoreData: (filePath: string) => Promise<{ success: boolean; restoredKeys?: number; error?: string }>;
  restoreDataDirect: (filePath: string) => Promise<{ success: boolean; restoredKeys?: number; error?: string }>;
  listDataFiles: () => Promise<{ success: boolean; files?: string[]; path?: string; error?: string }>;
  getDataPath: () => Promise<string>;

  // Export functionality
  exportToCSV: (data: unknown[], filename?: string) => Promise<{ success: boolean; path?: string; error?: string }>;
  exportToPDF: (data: unknown, filename?: string) => Promise<{ success: boolean; path?: string; error?: string }>;

  // App controls
  getAppVersion: () => Promise<string>;
  getPlatform: () => Promise<string>;
  minimizeWindow: () => Promise<void>;
  maximizeWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
  openDataDirectory: () => Promise<{ success: boolean; error?: string }>;
  clearSession: () => Promise<{ success: boolean; error?: string }>;

  // Dialogs
  showSaveDialog: (options: { 
    title?: string;
    defaultPath?: string;
    buttonLabel?: string;
    filters?: { name: string; extensions: string[] }[];
    properties?: string[];
    message?: string;
    nameFieldLabel?: string;
    showsTagField?: boolean;
  }) => Promise<{
    canceled: boolean;
    filePath?: string;
    filePaths?: string[];
  }>;
  
  showOpenDialog: (options: { 
    title?: string;
    defaultPath?: string;
    buttonLabel?: string;
    filters?: { name: string; extensions: string[] }[];
    properties?: ('openFile' | 'openDirectory' | 'multiSelections' | 'showHiddenFiles' | 'createDirectory' | 'promptToCreate' | 'noResolveAliases' | 'treatPackageAsDirectory' | 'dontAddToRecent')[];
    message?: string;
  }) => Promise<{
    canceled: boolean;
    filePaths?: string[];
    bookmarks?: string[];
  }>;
  
  showMessageBox: (options: {
    type?: 'none' | 'info' | 'error' | 'question' | 'warning';
    buttons?: string[];
    defaultId?: number;
    title?: string;
    message: string;
    detail?: string;
    checkboxLabel?: string;
    checkboxChecked?: boolean;
    icon?: string;
    cancelId?: number;
    noLink?: boolean;
    normalizeAccessKeys?: boolean;
  }) => Promise<{
    response: number;
    checkboxChecked: boolean;
  }>;

  // Validation
  validateBackup: (filePath: string) => Promise<{ valid: boolean; error?: string; keyCount?: number }>;

  // Auto-save
  startAutoSave: (intervalMs: number) => Promise<{ success: boolean }>;
  stopAutoSave: () => Promise<{ success: boolean }>;
  triggerDailyBackup: () => Promise<{ success: boolean; message?: string; error?: string }>;
  
  // Check unsaved changes
  checkUnsavedChanges: (hasUnsavedChanges: boolean) => Promise<{ shouldClose: boolean; action?: string; error?: string }>;

  // Specific event listeners
  onMenuExport: (callback: () => void) => () => void;
  onMenuSave: (callback: () => void) => () => void;
  onMenuSaveAs: (callback: () => void) => () => void;
  onMenuOpen: (callback: () => void) => () => void;
  onMenuPrint: (callback: () => void) => () => void;
  onMenuPrintPreview: (callback: () => void) => () => void;
  onMenuExportExcel: (callback: () => void) => () => void;
  onMenuExportPDF: (callback: () => void) => () => void;
  onMenuBackup: (callback: () => void) => () => void;
  onMenuRestore: (callback: () => void) => () => void;
  onMenuLogout: (callback: () => void) => () => void;
  onAutoSaveTrigger: (callback: () => void) => () => void;
  onAppWillClose: (callback: () => void) => () => void;
  onDailyBackupCompleted: (callback: (event: unknown, data: unknown) => void) => () => void;
  onMenuOpenDataDirectory: (callback: () => void) => () => void;
  onDataRestored: (callback: () => void) => () => void;
}

// Check if we're in Electron environment
const isElectron = () => {
    const result = typeof window !== 'undefined' && (window as Window & { electronAPI?: ElectronAPI }).electronAPI;
    
    // Log only in development mode
    if (process.env.NODE_ENV === 'development') {
      console.debug('isElectron check:', {
          typeofWindow: typeof window,
          electronAPIExists: !!(window as Window & { electronAPI?: ElectronAPI }).electronAPI,
          electronAPI: (window as Window & { electronAPI?: ElectronAPI }).electronAPI,
          result
      });
    }
    
    return result;
};

// Get Electron API or return null if not in Electron environment
const getElectronAPI = (): ElectronAPI | null => {
    const api = isElectron() ? (window as Window & { electronAPI?: ElectronAPI }).electronAPI : null;
    
    // Log only in development mode
    if (process.env.NODE_ENV === 'development') {
      console.debug('getElectronAPI result:', api ? 'API available' : 'API not available');
    }
    
    return api;
};

// Data management functions
export const saveData = async (key: string, data: unknown) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.saveData(key, data);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError(`Error saving data for key ${key}:`, error);
            }
            return { success: false, error: 'Failed to save data' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

export const loadData = async (key: string) => {
    const api = getElectronAPI();
    
    // Log only in development mode
    if (process.env.NODE_ENV === 'development') {
      console.debug(`loadData called for key: ${key}`, { 
          apiAvailable: !!api,
          isElectronResult: isElectron(),
          windowElectronAPI: typeof window !== 'undefined' ? (window as Window & { electronAPI?: ElectronAPI }).electronAPI : 'window not defined'
      });
    }
    
    if (api) {
        try {
            return await api.loadData(key);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError(`Error loading data for key ${key}:`, error);
            }
            return { success: false, error: 'Failed to load data' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

// File operations with picker
export const saveWithPicker = async (data: AppData, defaultFilename?: string) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.saveWithPicker(data, defaultFilename);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error saving with picker:', error);
            }
            return { success: false, error: 'Failed to save with picker' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

export const openWithPicker = async () => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.openWithPicker();
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error opening with picker:', error);
            }
            return { success: false, error: 'Failed to open with picker' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

// Export functions
export const exportToCSV = async (data: unknown[], filename: string) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.exportToCSV(data, filename);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error exporting to CSV:', error);
            }
            return { success: false, error: 'Failed to export CSV' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

export const exportToPDF = async (data: unknown, filename: string) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.exportToPDF(data, filename);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error exporting to PDF:', error);
            }
            return { success: false, error: 'Failed to export PDF' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

// App information functions
export const getAppVersion = async () => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.getAppVersion();
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error getting app version:', error);
            }
            return null;
        }
    }
    return null;
};

export const getPlatform = async () => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.getPlatform();
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error getting platform:', error);
            }
            return null;
        }
    }
    return null;
};

// Window control functions
export const minimizeWindow = async () => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.minimizeWindow();
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error minimizing window:', error);
            }
            return false;
        }
    }
    return false;
};

export const maximizeWindow = async () => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.maximizeWindow();
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error maximizing window:', error);
            }
            return false;
        }
    }
    return false;
};

export const closeWindow = async () => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.closeWindow();
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error closing window:', error);
            }
            return false;
        }
    }
    return false;
};

// Dialog functions
export const showSaveDialog = async (options: ShowSaveDialogOptions) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.showSaveDialog(options);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error showing save dialog:', error);
            }
            return null;
        }
    }
    return null;
};

export const showOpenDialog = async (options: ShowOpenDialogOptions) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.showOpenDialog(options);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error showing open dialog:', error);
            }
            return null;
        }
    }
    return null;
};

export const showMessageBox = async (options: ShowMessageBoxOptions) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.showMessageBox(options);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error showing message box:', error);
            }
            return null;
        }
    }
    return null;
};

// Backup and restore functions
export const backupData = async () => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.backupData();
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error backing up data:', error);
            }
            return { success: false, error: 'Failed to backup data' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

export const restoreData = async (filePath: string) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.restoreData(filePath);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error restoring data:', error);
            }
            return { success: false, error: 'Failed to restore data' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

// Direct restore function (bypasses some validation)
export const restoreDataDirect = async (filePath: string) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.restoreDataDirect(filePath);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error restoring data directly:', error);
            }
            return { success: false, error: 'Failed to restore data directly' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

export const validateBackup = async (filePath: string) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.validateBackup(filePath);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error validating backup:', error);
            }
            return { valid: false, error: 'Failed to validate backup' };
        }
    }
    return { valid: false, error: 'Electron API not available' };
};

// Auto-save functions
export const startAutoSave = async (intervalMs: number = 30000) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.startAutoSave(intervalMs);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error starting auto-save:', error);
            }
            return { success: false, error: 'Failed to start auto-save' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

export const stopAutoSave = async () => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.stopAutoSave();
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error stopping auto-save:', error);
            }
            return { success: false, error: 'Failed to stop auto-save' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

// List data files
export const listDataFiles = async () => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.listDataFiles();
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error listing data files:', error);
            }
            return { success: false, error: 'Failed to list data files' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

// Open data directory
export const openDataDirectory = async () => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.openDataDirectory();
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error opening data directory:', error);
            }
            return { success: false, error: 'Failed to open data directory' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

// Clear session data
export const clearSession = async () => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.clearSession();
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error clearing session:', error);
            }
            return { success: false, error: 'Failed to clear session' };
        }
    }
    return { success: false, error: 'Electron API not available' };
};

// Check unsaved changes
export const checkUnsavedChanges = async (hasUnsavedChanges: boolean) => {
    const api = getElectronAPI();
    if (api) {
        try {
            return await api.checkUnsavedChanges(hasUnsavedChanges);
        } catch (error) {
            // Log error for debugging purposes
            if (process.env.NODE_ENV === 'development') {
              logError('Error checking unsaved changes:', error);
            }
            return { shouldClose: false, error: 'Failed to check unsaved changes' };
        }
    }
    return { shouldClose: false, error: 'Electron API not available' };
};

export default {
    saveData,
    loadData,
    saveWithPicker,
    openWithPicker,
    exportToCSV,
    exportToPDF,
    getAppVersion,
    getPlatform,
    minimizeWindow,
    maximizeWindow,
    closeWindow,
    showSaveDialog,
    showOpenDialog,
    showMessageBox,
    backupData,
    restoreData,
    restoreDataDirect,
    validateBackup,
    startAutoSave,
    stopAutoSave,
    listDataFiles,
    openDataDirectory,
    clearSession,
    checkUnsavedChanges,
    isElectron
};