const { ipcMain, BrowserWindow, app } = require('electron');
const path = require('path');
const { log } = require('../utils/logger');

// Add a handler to load app from file directly
ipcMain.handle('load-app-from-file', async (event) => {
    try {
        const win = BrowserWindow.fromWebContents(event.sender);
        if (win) {
            // In production, the frontend files are in the same directory as the backend
            // Fix the path for portable app structure
            const indexPath = path.join(__dirname, '..', '..', 'dist', 'index.html');
            log('Loading app from file via IPC:', indexPath);
            
            await win.webContents.loadFile(indexPath);
            log('Successfully loaded app from file via IPC');
            return { success: true };
        } else {
            return { success: false, error: 'No window available' };
        }
    } catch (error) {
        console.error('Failed to load app from file via IPC:', error.message);
        return { success: false, error: error.message };
    }
});

// Print Page Handler
ipcMain.handle('print-page', async (event) => {
    try {
        const win = BrowserWindow.fromWebContents(event.sender);
        if (!win) {
            throw new Error('No window found');
        }
        
        // Use the built-in print dialog
        const result = await win.webContents.print({ silent: false, printBackground: true });
        return { success: true };
    } catch (error) {
        console.error('Print failed:', error);
        return { success: false, error: error.message };
    }
});

// Minimize Window Handler
ipcMain.handle('minimize-window', async (event) => {
    try {
        const win = BrowserWindow.fromWebContents(event.sender);
        if (win) {
            win.minimize();
        }
        return { success: true };
    } catch (error) {
        console.error('Minimize window failed:', error);
        return { success: false, error: error.message };
    }
});

// Maximize Window Handler
ipcMain.handle('maximize-window', async (event) => {
    try {
        const win = BrowserWindow.fromWebContents(event.sender);
        if (win) {
            if (win.isMaximized()) {
                win.unmaximize();
            } else {
                win.maximize();
            }
        }
        return { success: true };
    } catch (error) {
        console.error('Maximize window failed:', error);
        return { success: false, error: error.message };
    }
});

// Close Window Handler
ipcMain.handle('close-window', async (event) => {
    try {
        const win = BrowserWindow.fromWebContents(event.sender);
        if (win) {
            win.close();
        }
        return { success: true };
    } catch (error) {
        console.error('Close window failed:', error);
        return { success: false, error: error.message };
    }
});

// Save Current Page Handler
ipcMain.handle('save-current-page', async (event, data) => {
    try {
        // This would save the current page data to a file
        // For now, we'll just return success
        // In a real implementation, you might want to save page-specific data
        console.log('Saving current page data');
        return { success: true };
    } catch (error) {
        console.error('Save current page failed:', error);
        return { success: false, error: error.message };
    }
});

module.exports = {};