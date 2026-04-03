const { ipcMain, dialog, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const { convertToCSV } = require('../utils/fileUtils');
const { log } = require('../utils/logger');
const { PAGE_TYPES, EXPORT_FILE_TYPES } = require('../utils/constants');

// Dashboard Export Handler - Enhanced for multi-page export
ipcMain.handle('print-dashboard', async (event) => {
    const mainWindow = BrowserWindow.fromWebContents(event.sender);
    
    try {
        const { filePath } = await dialog.showSaveDialog(mainWindow, {
            defaultPath: path.join(require('electron').app.getPath('userData'), `${pageType}-export-${new Date().toISOString().split('T')[0]}.pdf`),
            filters: [
                { name: 'PDF Files', extensions: ['pdf'] },
                { name: 'PNG Images', extensions: ['png'] },
                { name: 'JPEG Images', extensions: ['jpg', 'jpeg'] },
                { name: 'All Files', extensions: ['*'] }
            ]
        });

        if (!filePath) {
            return { success: false, error: 'Save dialog cancelled' };
        }

        // Get file extension to determine export type
        const ext = path.extname(filePath).toLowerCase();
        
        // Get the current window
        const win = BrowserWindow.getFocusedWindow() || mainWindow;
        if (!win) {
            throw new Error('No window found');
        }
        
        // Get the current title to determine page type
        const currentTitle = win.getTitle();
        
        // Extract page information from title
        let pageTitle = 'WCC Accounting Report';
        let pageType = 'general';
        
        if (currentTitle.includes(PAGE_TYPES.DASHBOARD)) {
            pageTitle = 'WCC Accounting - Dashboard Report';
            pageType = 'dashboard';
        } else if (currentTitle.includes(PAGE_TYPES.PROJECTS)) {
            pageTitle = 'WCC Accounting - Projects Report';
            pageType = 'projects';
        } else if (currentTitle.includes(PAGE_TYPES.SUBCONTRACTORS)) {
            pageTitle = 'WCC Accounting - Subcontractors Report';
            pageType = 'subcontractors';
        } else if (currentTitle.includes(PAGE_TYPES.PURCHASES)) {
            pageTitle = 'WCC Accounting - Material Purchases Report';
            pageType = 'purchases';
        } else if (currentTitle.includes(PAGE_TYPES.LABOUR)) {
            pageTitle = 'WCC Accounting - Labour Payments Report';
            pageType = 'labour';
        } else if (currentTitle.includes(PAGE_TYPES.GENERAL_EXPENSES)) {
            pageTitle = 'WCC Accounting - General Expenses Report';
            pageType = 'expenses';
        } else if (currentTitle.includes(PAGE_TYPES.PETTY_CASH)) {
            pageTitle = 'WCC Accounting - Petty Cash Report';
            pageType = 'pettycash';
        } else if (currentTitle.includes(PAGE_TYPES.STAFF_SALARIES)) {
            pageTitle = 'WCC Accounting - Staff Salaries Report';
            pageType = 'salaries';
        } else if (currentTitle.includes(PAGE_TYPES.VAT)) {
            pageTitle = 'WCC Accounting - VAT Quarterly Report';
            pageType = 'vat';
        } else if (currentTitle.includes(PAGE_TYPES.VENDORS)) {
            pageTitle = 'WCC Accounting - Vendors & Clients Report';
            pageType = 'vendors';
        }
        
        // Log the page type for debugging purposes
        log('Exporting page type:', pageType);
        
        if (ext === EXPORT_FILE_TYPES.PDF) {
            // For PDF export, use printToPDF
            const data = await win.webContents.printToPDF({
                landscape: false,
                displayHeaderFooter: true,
                headerTemplate: `
                    <div style="font-size:10px;width:100%;text-align:center;margin-top:10px;">
                        <b>${pageTitle}</b>
                    </div>`,
                footerTemplate: `
                    <div style="font-size:8px;width:100%;text-align:center;margin-top:10px;">
                        Page <span class="pageNumber"></span> of <span class="totalPages"></span>
                    </div>`,
                printBackground: true,
                pageSize: 'A4',
                margins: {
                    top: 50,
                    bottom: 50,
                    left: 30,
                    right: 30
                }
            });
            
            await fs.promises.writeFile(filePath, data);
            return { success: true, path: filePath };
        } else if (ext === EXPORT_FILE_TYPES.PNG || ext === EXPORT_FILE_TYPES.JPG || ext === EXPORT_FILE_TYPES.JPEG) {
            // For image export, capture page
            const dataUrl = await win.webContents.capturePage();
            const data = ext === EXPORT_FILE_TYPES.PNG ? dataUrl.toPNG() : dataUrl.toJPEG(80);
            await fs.promises.writeFile(filePath, data);
            return { success: true, path: filePath };
        } else {
            return { success: false, error: 'Unsupported file format' };
        }
    } catch (error) {
        console.error('Export failed:', error);
        return { success: false, error: error.message };
    }
});

// Export to Excel Handler
ipcMain.handle('export-to-excel', async (event, data, filename) => {
    const mainWindow = BrowserWindow.fromWebContents(event.sender);
    
    try {
        const { filePath } = await dialog.showSaveDialog(mainWindow, {
            defaultPath: path.join(require('electron').app.getPath('userData'), filename),
            filters: [{ name: 'Excel Files', extensions: ['xlsx'] }]
        });

        if (!filePath) {
            return { success: false, error: 'Save dialog cancelled' };
        }

        // For now, we'll convert to CSV since we don't have xlsx library
        // In a real implementation, you would use a library like xlsx
        const csvContent = convertToCSV(data);
        await fs.promises.writeFile(filePath.replace('.xlsx', '.csv'), csvContent);
        return { success: true, path: filePath.replace('.xlsx', '.csv'), message: 'Exported as CSV instead of Excel (missing xlsx library)' };
    } catch (error) {
        console.error('Excel export failed:', error);
        return { success: false, error: error.message };
    }
});

// Export to CSV Handler
ipcMain.handle('export-to-csv', async (event, data, filename) => {
    const mainWindow = BrowserWindow.fromWebContents(event.sender);
    
    try {
        const { filePath } = await dialog.showSaveDialog(mainWindow, {
            defaultPath: path.join(require('electron').app.getPath('userData'), filename || 'export.csv'),
            filters: [{ name: 'CSV Files', extensions: ['csv'] }]
        });

        if (!filePath) {
            return { success: false, error: 'Save dialog cancelled' };
        }

        // Convert data to CSV format using utility function
        const csvContent = convertToCSV(data);
        await fs.promises.writeFile(filePath, csvContent);
        return { success: true, path: filePath };
    } catch (error) {
        console.error('CSV export failed:', error);
        return { success: false, error: error.message };
    }
});

// Export to PDF Handler
ipcMain.handle('export-pdf', async (event, htmlContent, filename) => {
    const mainWindow = BrowserWindow.fromWebContents(event.sender);
    
    try {
        const { filePath } = await dialog.showSaveDialog(mainWindow, {
            defaultPath: path.join(require('electron').app.getPath('userData'), filename || 'export.pdf'),
            filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
        });

        if (!filePath) {
            return { success: false, error: 'Save dialog cancelled' };
        }

        // For now, we'll save HTML content to a file since we don't have pdf library
        // In a real implementation, you would use a library like puppeteer or pdfmake
        await fs.promises.writeFile(filePath.replace('.pdf', '.html'), htmlContent);
        return { success: true, path: filePath.replace('.pdf', '.html'), message: 'Exported as HTML instead of PDF (missing pdf library)' };
    } catch (error) {
        console.error('PDF export failed:', error);
        return { success: false, error: error.message };
    }
});

// Generate Print Preview Handler
ipcMain.handle('generate-print-preview', async (_, pageType) => {
    try {
        log('Generating print preview for page type:', pageType);
        
        // This would generate HTML content for the specific page type
        // For now, return a basic HTML template
        const previewContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Print Preview - ${pageType}</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                .header { text-align: center; margin-bottom: 20px; }
                .content { border: 1px solid #ccc; padding: 20px; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>Print Preview - ${pageType}</h1>
                <p>This is a preview of the ${pageType} page for printing.</p>
            </div>
            <div class="content">
                <p>Print preview content would be generated here based on the page type.</p>
                <p>Actual content would be dynamically generated from the app data.</p>
            </div>
        </body>
        </html>`;
        
        return { 
            success: true, 
            content: previewContent,
            title: `Print Preview - ${pageType}`
        };
    } catch (error) {
        console.error('Generate print preview failed:', error);
        return { success: false, error: error.message };
    }
});

module.exports = {};