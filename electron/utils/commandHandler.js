const { app, dialog, shell } = require('electron');
const path = require('path');
const { log } = require('./logger');

// Command handler to decouple menu from direct IPC calls
class CommandHandler {
    constructor(mainWindow) {
        this.mainWindow = mainWindow;
    }

    // Send command to renderer process
    sendCommand(command, data = null) {
        if (this.mainWindow && this.mainWindow.webContents) {
            log(`Sending command: ${command}`);
            this.mainWindow.webContents.send(command, data);
        } else {
            console.error(`No mainWindow available to send command: ${command}`);
        }
    }

    // File operations
    save() {
        this.sendCommand('menu-save');
    }

    saveAs() {
        this.sendCommand('menu-save-as');
    }

    open() {
        this.sendCommand('menu-open');
    }

    openDataDirectory() {
        try {
            const dataPath = app.getPath('userData');
            shell.openPath(dataPath).then(() => {
                log('Opened data directory:', dataPath);
            }).catch(err => {
                console.error('Failed to open data directory:', err);
                dialog.showErrorBox('Error', `Failed to open data directory: ${err.message}`);
            });
        } catch (error) {
            console.error('Error opening data directory:', error);
            dialog.showErrorBox('Error', `Failed to open data directory: ${error.message}`);
        }
    }

    print() {
        log('=== PRINT COMMAND EXECUTED ===');
        log('MainWindow status:', this.mainWindow ? 'Exists' : 'Null');
        if (this.mainWindow) {
            log('MainWindow webContents status:', this.mainWindow.webContents ? 'Exists' : 'Null');
            log('Sending menu-print event to renderer');
            this.sendCommand('menu-print');
            log('menu-print event sent');
        } else {
            console.error('No mainWindow available to send menu-print event');
        }
        log('=== PRINT COMMAND COMPLETED ===');
    }

    printPreview() {
        this.sendCommand('menu-print-preview');
    }

    // Export operations
    exportExcel() {
        this.sendCommand('menu-export-excel');
    }

    exportPdf() {
        this.sendCommand('menu-export-pdf');
    }

    exportDashboard() {
        this.sendCommand('menu-export');
    }

    // Authentication
    logout() {
        this.sendCommand('menu-logout');
    }

    // Data operations
    backupData() {
        this.sendCommand('menu-backup');
    }

    restoreData() {
        this.sendCommand('menu-restore');
    }

    showDataPath() {
        try {
            const appPath = app.getAppPath();
            const dataPath = path.join(appPath, 'Data backup');
            dialog.showMessageBox(this.mainWindow, {
                type: 'info',
                title: 'Data Location',
                message: 'Application Data is stored at:',
                detail: dataPath
            });
        } catch (error) {
            console.error('Error showing data path:', error);
            dialog.showErrorBox('Error', `Failed to show data path: ${error.message}`);
        }
    }
}

module.exports = CommandHandler;