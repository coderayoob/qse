const { Menu, app, dialog, shell } = require('electron');
const path = require('path');
const { log } = require('./utils/logger');
const CommandHandler = require('./utils/commandHandler');

function createMenu(mainWindow) {
    log('Creating menu');
    const isMac = process.platform === 'darwin';
    
    // Create command handler instance
    const commandHandler = new CommandHandler(mainWindow);
    
    const template = [
        {
            label: 'File',
            submenu: [
                {
                    label: 'Save',
                    accelerator: 'CmdOrCtrl+S',
                    click: () => {
                        log('Save menu item clicked');
                        commandHandler.save();
                    }
                },
                {
                    label: 'Save As...',
                    accelerator: 'CmdOrCtrl+Shift+S',
                    click: () => {
                        commandHandler.saveAs();
                    }
                },
                {
                    label: 'Open...',
                    accelerator: 'CmdOrCtrl+O',
                    click: () => {
                        commandHandler.open();
                    }
                },
                {
                    label: 'Open Data Directory',
                    click: () => {
                        commandHandler.openDataDirectory();
                    }
                },
                { type: 'separator' },
                {
                    label: 'Print',
                    accelerator: 'CmdOrCtrl+P',
                    click: () => {
                        commandHandler.print();
                    }
                },
                {
                    label: 'Print Preview',
                    click: () => {
                        commandHandler.printPreview();
                    }
                },
                { type: 'separator' },
                {
                    label: 'Export to Excel (CSV)',
                    accelerator: 'CmdOrCtrl+E',
                    click: () => {
                        commandHandler.exportExcel();
                    }
                },
                {
                    label: 'Export to PDF',
                    click: () => {
                        commandHandler.exportPdf();
                    }
                },
                {
                    label: 'Export Dashboard (Image/PDF)',
                    click: () => {
                        commandHandler.exportDashboard();
                    }
                },
                { type: 'separator' },
                { type: 'separator' },
                {
                    label: 'Logout',
                    accelerator: 'CmdOrCtrl+L',
                    click: () => {
                        commandHandler.logout();
                    }
                },
                isMac ? { role: 'close' } : { role: 'quit' }
            ]
        },
        {
            label: 'Edit',
            submenu: [
                { role: 'undo' },
                { role: 'redo' },
                { type: 'separator' },
                { role: 'cut' },
                { role: 'copy' },
                { role: 'paste' },
                ...(isMac ? [
                    { role: 'pasteAndMatchStyle' },
                    { role: 'delete' },
                    { role: 'selectAll' },
                    { type: 'separator' },
                    {
                        label: 'Speech',
                        submenu: [
                            { role: 'startSpeaking' },
                            { role: 'stopSpeaking' }
                        ]
                    }
                ] : [
                    { role: 'delete' },
                    { type: 'separator' },
                    { role: 'selectAll' }
                ])
            ]
        },
        {
            label: 'View',
            submenu: [
                { role: 'reload' },
                { role: 'forceReload' },
                { role: 'toggleDevTools' },
                { type: 'separator' },
                { role: 'resetZoom' },
                { role: 'zoomIn' },
                { role: 'zoomOut' },
                { type: 'separator' },
                { role: 'togglefullscreen' }
            ]
        },
        {
            label: 'Data',
            submenu: [
                {
                    label: 'Backup Data',
                    click: () => {
                        commandHandler.backupData();
                    }
                },
                {
                    label: 'Restore Data',
                    click: () => {
                        commandHandler.restoreData();
                    }
                },
                {
                    label: 'Show Data Path',
                    click: () => {
                        commandHandler.showDataPath();
                    }
                }
            ]
        },
        // Window menu (macOS only)
        ...(isMac ? [{
            label: 'Window',
            submenu: [
                { role: 'minimize' },
                { role: 'zoom' },
                { type: 'separator' },
                { role: 'front' },
                { type: 'separator' },
                { role: 'window' }
            ]
        }] : []),
        {
            label: 'Help',
            submenu: [
                {
                    label: 'About',
                    click: () => {
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: 'About WCC Accounting',
                            message: 'WCC Accounting System',
                            detail: `Version ${app.getVersion()}

Construction Management Application

Developed by: A90

© ${new Date().getFullYear()} WCC. All rights reserved.`
                        });
                    }
                },
                {
                    label: 'Documentation',
                    click: async () => {
                        await shell.openExternal('https://github.com');
                    }
                }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
    log('Menu built and set');
    // On Windows, ensure the menu bar is visible
    if (mainWindow && process.platform === 'win32') {
        log('Setting menu bar visibility for Windows');
        mainWindow.setMenuBarVisibility(true);
        log('Menu bar visibility set to true');
    }
    log('Menu created and set');
}

module.exports = { createMenu };