// Window type declarations for Electron API
export interface ElectronAPI {
    // Basic Electron IPC methods
    on: (channel: string, callback: (...args: any[]) => void) => () => void;
    removeAllListeners: (channel: string) => void;

    // Dashboard operations
    printDashboard: () => Promise<{ success: boolean; path?: string; type?: string; error?: string }>;
    printPage: () => Promise<{ success: boolean; error?: string; pageType?: string; title?: string; note?: string }>;
    generatePrintPreview: (pageType: string) => Promise<{ success: boolean; content?: string; title?: string; error?: string }>;
    saveCurrentPage: (data: any) => Promise<{ success: boolean; path?: string; error?: string }>;

    // File operations with picker
    saveWithPicker: (data: any, defaultFilename?: string) => Promise<{ success: boolean; path?: string; error?: string }>;
    openWithPicker: () => Promise<{ success: boolean; data?: any; path?: string; error?: string }>;

    // Data management
    saveData: (key: string, data: any) => Promise<{ success: boolean; error?: string }>;
    loadData: (key: string) => Promise<{ success: boolean; data?: any; error?: string }>;
    backupData: () => Promise<{ success: boolean; path?: string; fileCount?: number; size?: number; error?: string }>;
    restoreData: (filePath: string) => Promise<{ success: boolean; restoredKeys?: number; error?: string }>;
    restoreDataDirect: (filePath: string) => Promise<{ success: boolean; restoredKeys?: number; error?: string }>;
    listDataFiles: () => Promise<{ success: boolean; files?: any[]; path?: string; error?: string }>;
    getDataPath: () => Promise<string>;
    


    // Export functionality
    exportToCSV: (data: any[], filename?: string) => Promise<{ success: boolean; path?: string; error?: string }>;
    exportToPDF: (data: any, filename?: string) => Promise<{ success: boolean; path?: string; error?: string }>;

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

    // Generic event listener method
    on: (channel: string, callback: (...args: any[]) => void) => () => void;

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
    onDailyBackupCompleted: (callback: (event: any, data: any) => void) => () => void;
    onMenuOpenDataDirectory: (callback: () => void) => () => void;
    onDataRestored: (callback: () => void) => () => void;

    // Cleanup
    removeAllListeners: (channel: string) => void;
}

interface ImportMetaEnv {
    readonly VITE_API_URL: string;
    // Add other VITE_ environment variables here as needed
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}

declare global {
    interface Window {
        electronAPI: ElectronAPI;
        printPreviewCallback?: (content: string, title: string) => void;
    }
}