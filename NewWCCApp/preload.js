const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Basic operations
  minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
  maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),
  
  // File operations
  showOpenDialog: (_options) => ipcRenderer.invoke('show-open-dialog', _options),
  showSaveDialog: (_options) => ipcRenderer.invoke('show-save-dialog', _options),
  showMessageBox: (_options) => ipcRenderer.invoke('show-message-box', _options),
  
  // Data operations
  saveData: (_key, _data) => ipcRenderer.invoke('save-data', _key, _data),
  loadData: (_key) => ipcRenderer.invoke('load-data', _key),
  backupData: () => ipcRenderer.invoke('backup-data'),
  restoreData: (_filePath) => ipcRenderer.invoke('restore-data', _filePath),
  
  // Other operations
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getPlatform: () => ipcRenderer.invoke('get-platform'),
  
  // Event listeners
  on: (_channel, _callback) => ipcRenderer.on(_channel, _callback),
  removeAllListeners: (_channel) => ipcRenderer.removeAllListeners(_channel),
  
  // Additional event listeners for file operations
  onRequestCurrentData: (_callback) => ipcRenderer.on('request-current-data', _callback),
  sendProvideCurrentData: (data) => ipcRenderer.send('provide-current-data', data),
  
  // Menu events
  onMenuSave: (_callback) => ipcRenderer.on('menu-save', _callback),
  onMenuSaveAs: (_callback) => ipcRenderer.on('menu-save-as', _callback),
  onMenuOpen: (_callback) => ipcRenderer.on('menu-open', _callback),
  onMenuOpenDataDirectory: (_callback) => ipcRenderer.on('menu-open-data-directory', _callback),
  onMenuRestore: (_callback) => ipcRenderer.on('menu-restore', _callback),
  onMenuBackup: (_callback) => ipcRenderer.on('menu-backup', _callback),
  onMenuExport: (_callback) => ipcRenderer.on('menu-export', _callback),
  onMenuExportExcel: (_callback) => ipcRenderer.on('menu-export-excel', _callback),
  onMenuExportPDF: (_callback) => ipcRenderer.on('menu-export-pdf', _callback),
  onMenuPrint: (_callback) => ipcRenderer.on('menu-print', _callback),
  onMenuPrintPreview: (_callback) => ipcRenderer.on('menu-print-preview', _callback),
  onMenuLogout: (_callback) => ipcRenderer.on('menu-logout', _callback),
  
  // Refresh event
  onRefreshAfterRestore: (_callback) => ipcRenderer.on('refresh-after-restore', _callback),
  onDataRestored: (_callback) => ipcRenderer.on('data-restored', _callback),
});