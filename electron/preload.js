const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    // Dashboard operations
    printDashboard: () => ipcRenderer.invoke('print-dashboard'),
    printPage: () => ipcRenderer.invoke('print-page'),
    generatePrintPreview: (pageType) => ipcRenderer.invoke('generate-print-preview', pageType),
    saveCurrentPage: (data) => ipcRenderer.invoke('save-current-page', data),

    // File operations with picker
    saveWithPicker: (data, defaultFilename) => ipcRenderer.invoke('save-with-picker', data, defaultFilename),
    openWithPicker: () => ipcRenderer.invoke('open-with-picker'),
    loadAppFromFile: () => ipcRenderer.invoke('load-app-from-file'),

    // Data management
    saveData: (key, data) => ipcRenderer.invoke('save-data', key, data),
    loadData: (key) => ipcRenderer.invoke('load-data', key),
    backupData: () => ipcRenderer.invoke('backup-data'),
    restoreData: (filePath) => ipcRenderer.invoke('restore-data', filePath),
    restoreDataDirect: (filePath) => ipcRenderer.invoke('restore-data-direct', filePath), // Add direct restore
    listDataFiles: () => ipcRenderer.invoke('list-data-files'),
    getDataPath: () => ipcRenderer.invoke('get-data-path'),
    
    // User authentication
    authenticateUser: (username, password) => ipcRenderer.invoke('authenticate-user', username, password),
    getUsers: () => ipcRenderer.invoke('get-users'),
    registerUser: (userData) => ipcRenderer.invoke('register-user', userData),

    // Export functionality
    exportToCSV: (data, filename) => ipcRenderer.invoke('export-to-csv', data, filename),
    exportToPDF: (data, filename) => ipcRenderer.invoke('export-pdf', data, filename),

    // App controls
    getAppVersion: () => ipcRenderer.invoke('get-app-version'),
    getPlatform: () => ipcRenderer.invoke('get-platform'),
    minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
    maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
    closeWindow: () => ipcRenderer.invoke('close-window'),
    openDataDirectory: () => ipcRenderer.invoke('open-data-directory'),
    clearSession: () => ipcRenderer.invoke('clear-session'),

    // Dialogs
    showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),
    showOpenDialog: (options) => ipcRenderer.invoke('show-open-dialog', options),
    showMessageBox: (options) => ipcRenderer.invoke('show-message-box', options),

    // Validation
    validateBackup: (filePath) => ipcRenderer.invoke('validate-backup', filePath),

    // Auto-save
    startAutoSave: (intervalMs) => ipcRenderer.invoke('start-auto-save', intervalMs),
    stopAutoSave: () => ipcRenderer.invoke('stop-auto-save'),
    triggerDailyBackup: () => ipcRenderer.invoke('trigger-daily-backup'),
    
    // Check unsaved changes
    checkUnsavedChanges: (hasUnsavedChanges) => ipcRenderer.invoke('check-unsaved-changes', hasUnsavedChanges),

    // Generic event listener method
    on: (channel, callback) => ipcRenderer.on(channel, callback),

    // Events
    onMenuExport: (callback) => ipcRenderer.on('menu-export', callback),
    onMenuSave: (callback) => ipcRenderer.on('menu-save', callback),
    onMenuSaveAs: (callback) => ipcRenderer.on('menu-save-as', callback),
    onMenuOpen: (callback) => ipcRenderer.on('menu-open', callback),
    onMenuPrint: (callback) => ipcRenderer.on('menu-print', callback),
    onMenuPrintPreview: (callback) => ipcRenderer.on('menu-print-preview', callback),
    onMenuExportExcel: (callback) => ipcRenderer.on('menu-export-excel', callback),
    onMenuExportPDF: (callback) => ipcRenderer.on('menu-export-pdf', callback),
    onMenuBackup: (callback) => ipcRenderer.on('menu-backup', callback),
    onMenuRestore: (callback) => ipcRenderer.on('menu-restore', callback),
    onMenuLogout: (callback) => ipcRenderer.on('menu-logout', callback),
    onAutoSaveTrigger: (callback) => ipcRenderer.on('auto-save-trigger', callback),
    onAppWillClose: (callback) => ipcRenderer.on('app-will-close', callback),
    onDailyBackupCompleted: (callback) => ipcRenderer.on('daily-backup-completed', callback),
    onMenuOpenDataDirectory: (callback) => ipcRenderer.on('menu-open-data-directory', callback),
    onDataRestored: (callback) => ipcRenderer.on('data-restored', callback),

    // Cleanup
    removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel)
});