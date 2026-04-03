const { ipcMain, app, dialog, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs').promises;

// Handle getting app version
ipcMain.handle('get-app-version', async () => {
  return app.getVersion();
});

// Handle getting platform
ipcMain.handle('get-platform', async () => {
  return process.platform;
});

// Handle showing open dialog
ipcMain.handle('show-open-dialog', async (event, options) => {
  const result = await dialog.showOpenDialog(options);
  return result;
});

// Handle showing save dialog
ipcMain.handle('show-save-dialog', async (event, options) => {
  const result = await dialog.showSaveDialog(options);
  return result;
});

// Handle showing message box
ipcMain.handle('show-message-box', async (event, options) => {
  const result = await dialog.showMessageBox(options);
  return result;
});

// Handle window operations
ipcMain.handle('minimize-window', async (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (window) {
    window.minimize();
  }
});

ipcMain.handle('maximize-window', async (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (window) {
    if (window.isMaximized()) {
      window.unmaximize();
    } else {
      window.maximize();
    }
  }
});

ipcMain.handle('close-window', async (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (window) {
    window.close();
  }
});

// Data management handlers
ipcMain.handle('save-data', async (_event, _key, _data) => {
  try {
    // In a real implementation, you would save data to a file
    // For now, we'll just return success
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('load-data', async (_event, _key) => {
  try {
    // In a real implementation, you would load data from a file
    // For now, we'll return an empty array
    return { success: true, data: [] };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('backup-data', async (event) => {
  try {
    // In a real implementation, you would backup all data
    // For now, we'll just return success
    return { success: true, path: 'backup/path', fileCount: 0, size: 0 };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('restore-data', async (_event, _filePath) => {
  try {
    // In a real implementation, you would restore data from a file
    // For now, we'll just return success
    return { success: true, restoredKeys: 0 };
  } catch (error) {
    return { success: false, error: error.message };
  }
});