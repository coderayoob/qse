const { ipcMain, dialog, app } = require('electron');
const path = require('path');
const fs = require('fs');
const { log } = require('../utils/logger');

// Show Message Box Handler
ipcMain.handle('show-message-box', async (event, options) => {
    try {
        const win = require('electron').BrowserWindow.fromWebContents(event.sender);
        const result = await dialog.showMessageBox(win, options);
        return { success: true, response: result };
    } catch (error) {
        console.error('Show message box failed:', error);
        return { success: false, error: error.message };
    }
});

// Show Open Dialog Handler
ipcMain.handle('show-open-dialog', async (event, options) => {
    try {
        const win = require('electron').BrowserWindow.fromWebContents(event.sender);
        const result = await dialog.showOpenDialog(win, options);
        return { success: true, response: result };
    } catch (error) {
        console.error('Show open dialog failed:', error);
        return { success: false, error: error.message };
    }
});

// Show Save Dialog Handler
ipcMain.handle('show-save-dialog', async (event, options) => {
    try {
        const win = require('electron').BrowserWindow.fromWebContents(event.sender);
        const result = await dialog.showSaveDialog(win, options);
        return { success: true, response: result };
    } catch (error) {
        console.error('Show save dialog failed:', error);
        return { success: false, error: error.message };
    }
});

// Save with Picker Handler
ipcMain.handle('save-with-picker', async (event, data) => {
    try {
        const win = require('electron').BrowserWindow.fromWebContents(event.sender);
        const { filePath } = await dialog.showSaveDialog(win, {
            defaultPath: path.join(app.getPath('userData'), 'app-data', 'export.json'),
            filters: [
                { name: 'JSON Files', extensions: ['json'] },
                { name: 'All Files', extensions: ['*'] }
            ]
        });

        if (!filePath) {
            return { success: false, error: 'Save dialog cancelled' };
        }

        await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2));
        return { success: true, path: filePath };
    } catch (error) {
        console.error('Save with picker failed:', error);
        return { success: false, error: error.message };
    }
});

// Open with Picker Handler
ipcMain.handle('open-with-picker', async (event) => {
    try {
        const win = require('electron').BrowserWindow.fromWebContents(event.sender);
        const { filePaths } = await dialog.showOpenDialog(win, {
            defaultPath: path.join(app.getPath('userData'), 'app-data'),
            filters: [
                { name: 'JSON Files', extensions: ['json'] },
                { name: 'All Files', extensions: ['*'] }
            ],
            properties: ['openFile']
        });

        if (!filePaths || filePaths.length === 0) {
            return { success: false, error: 'Open dialog cancelled' };
        }

        const data = await fs.promises.readFile(filePaths[0], 'utf8');
        return { success: true, data: JSON.parse(data), path: filePaths[0] };
    } catch (error) {
        console.error('Open with picker failed:', error);
        return { success: false, error: error.message };
    }
});

// Check Unsaved Changes Handler
ipcMain.handle('check-unsaved-changes', async (event, hasUnsavedChanges) => {
    try {
        log('Checking unsaved changes:', hasUnsavedChanges);
        // Simply acknowledge the call - frontend should handle the state
        return { success: true };
    } catch (error) {
        console.error('Check unsaved changes failed:', error);
        return { success: false, error: error.message };
    }
});

// Get App Version Handler
ipcMain.handle('get-app-version', async (event) => {
    try {
        return { success: true, version: app.getVersion() };
    } catch (error) {
        console.error('Get app version failed:', error);
        return { success: false, error: error.message };
    }
});

// Get Platform Handler
ipcMain.handle('get-platform', async (event) => {
    try {
        return { success: true, platform: process.platform };
    } catch (error) {
        console.error('Get platform failed:', error);
        return { success: false, error: error.message };
    }
});

// Auto-save Handlers
// Map to store auto-save intervals per window to handle multiple windows
const autoSaveIntervals = new Map();

ipcMain.handle('start-auto-save', async (event, intervalMs) => {
    try {
        const win = require('electron').BrowserWindow.fromWebContents(event.sender);
        if (!win) {
            return { success: false, error: 'No window found' };
        }
        
        const windowId = win.id;
        
        // Clear existing interval for this window if any
        if (autoSaveIntervals.has(windowId)) {
            clearInterval(autoSaveIntervals.get(windowId));
            autoSaveIntervals.delete(windowId);
        }
        
        // Set new interval for this window
        const interval = setInterval(() => {
            // Check if window still exists
            const existingWin = require('electron').BrowserWindow.fromId(windowId);
            if (existingWin && !existingWin.isDestroyed()) {
                existingWin.webContents.send('auto-save-trigger');
            } else {
                // Clean up if window is destroyed
                clearInterval(interval);
                autoSaveIntervals.delete(windowId);
            }
        }, intervalMs || 30000); // Default to 30 seconds
        
        // Store interval reference
        autoSaveIntervals.set(windowId, interval);
        
        log(`Auto-save started for window ${windowId} with interval: ${intervalMs || 30000}ms`);
        return { success: true };
    } catch (error) {
        console.error('Start auto-save failed:', error);
        return { success: false, error: error.message };
    }
});

ipcMain.handle('stop-auto-save', async (event) => {
    try {
        const win = require('electron').BrowserWindow.fromWebContents(event.sender);
        if (!win) {
            return { success: false, error: 'No window found' };
        }
        
        const windowId = win.id;
        
        if (autoSaveIntervals.has(windowId)) {
            clearInterval(autoSaveIntervals.get(windowId));
            autoSaveIntervals.delete(windowId);
            log(`Auto-save stopped for window ${windowId}`);
        }
        return { success: true };
    } catch (error) {
        console.error('Stop auto-save failed:', error);
        return { success: false, error: error.message };
    }
});

// Clean up all auto-save intervals when app is closing
require('electron').app.on('before-quit', () => {
    log('Cleaning up auto-save intervals on app close');
    for (const [windowId, interval] of autoSaveIntervals.entries()) {
        clearInterval(interval);
        log(`Cleaned up auto-save interval for window ${windowId}`);
    }
    autoSaveIntervals.clear();
});

// Trigger Daily Backup Handler
ipcMain.handle('trigger-daily-backup', async (event) => {
    try {
        // Send event to renderer to trigger backup
        const win = require('electron').BrowserWindow.fromWebContents(event.sender);
        if (win) {
            win.webContents.send('daily-backup-trigger');
        }
        return { success: true };
    } catch (error) {
        console.error('Trigger daily backup failed:', error);
        return { success: false, error: error.message };
    }
});

module.exports = {};