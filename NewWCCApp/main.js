const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');

let mainWindowRef = null;

// Helper function to determine data directory
async function getDataDirectory() {
  const fs = require('fs').promises;
  
  // Portable data directory (in the same folder as the executable)
  const portableDataPath = path.join(path.dirname(app.getPath('exe')), 'data');
  
  // Standard user data directory
  const userDataPath = app.getPath('userData');
  
  // Check if portable data directory exists
  try {
    await fs.access(portableDataPath);
    return portableDataPath;
  } catch {
    // If portable directory doesn't exist, use standard user data directory
    await fs.mkdir(userDataPath, { recursive: true });
    return userDataPath;
  }
}

// Helper function to check portable data directory
async function checkPortableDataDir(portableDataPath, userDataPath) {
  const fs = require('fs').promises;
  
  // Check if portable data directory exists
  try {
    await fs.access(portableDataPath);
    return portableDataPath;
  } catch {
    // If portable directory doesn't exist, use standard user data directory
    await fs.mkdir(userDataPath, { recursive: true });
    return userDataPath;
  }
}

// IPC Handlers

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

// Additional file operations
ipcMain.handle('saveWithPicker', async (event, data, defaultFilename) => {
  try {
    const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), {
      defaultPath: defaultFilename,
      filters: [
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });
    
    if (!result.canceled && result.filePath) {
      const fs = require('fs').promises;
      await fs.writeFile(result.filePath, JSON.stringify(data, null, 2));
      return { success: true, path: result.filePath };
    } else {
      return { success: false, error: 'Operation cancelled' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('openWithPicker', async (event) => {
  try {
    const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
      filters: [
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });
    
    if (!result.canceled && result.filePaths.length > 0) {
      return { success: true, path: result.filePaths[0] };
    } else {
      return { success: false, error: 'Operation cancelled' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Update the createWindow function to store the reference
const createWindow = () => {
  // Create the browser window
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: path.join(__dirname, 'build', 'wcc.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: false,
      allowRunningInsecureContent: true,
      sandbox: false
    }
  });
  
  // Intercept requests to serve images from the build directory
  mainWindow.webContents.session.webRequest.onBeforeRequest(
    {
      urls: ['file:///*', 'https://*/*'],
      types: ['image', 'font', 'stylesheet']
    },
    (details, callback) => {
      // Check if the request is for one of our images
      const decodedUrl = decodeURIComponent(details.url);
      const imagePath = decodedUrl.replace(/^file:\/\/\//, '');
      
      // If the path looks like it's trying to access an image from root drive
      if (imagePath.match(/^[A-Z]:\\[^\\]*$/i) && path.extname(imagePath)) {
        // Extract just the filename
        const filename = path.basename(imagePath);
        // Serve from the build directory instead
        const buildImagePath = path.join(__dirname, 'build', filename);
        if (require('fs').existsSync(buildImagePath)) {
          callback({ redirectURL: `file://${buildImagePath}` });
          return;
        }
      }
      
      callback({});
    }
  );
    
  // Store reference to the main window
  mainWindowRef = mainWindow;
    
  // Load the application using file URL to ensure proper path resolution
  const indexPath = path.join(__dirname, 'build', 'index.html');
  mainWindow.loadFile(indexPath);
  
  // Open the DevTools for development
  // mainWindow.webContents.openDevTools();
};

ipcMain.handle('restoreDataDirect', async (event, filePath) => {
  try {
    const fs = require('fs').promises;
    
    const data = await fs.readFile(filePath, 'utf-8');
    const parsedData = JSON.parse(data);
    
    // Determine data directory - use portable directory if it exists
    const dataPath = await getDataDirectory();
    
    // Create the directory if it doesn't exist
    await fs.mkdir(dataPath, { recursive: true });
    
    // Write each data type to its respective file in the data directory
    for (const [dataType, data] of Object.entries(parsedData)) {
      const dataFilePath = path.join(dataPath, `${dataType}.json`);
      await fs.writeFile(dataFilePath, JSON.stringify(data, null, 2));
    }
    
    // Send event to notify renderer that data has been restored
    // Use the stored reference to the main window
    if (mainWindowRef) {
      mainWindowRef.webContents.send('data-restored');
    } else {
      // Fallback to event.sender if mainWindowRef is not available
      event.sender.send('data-restored');
    }
    
    return { success: true, restoredKeys: Object.keys(parsedData).length };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('openDataDirectory', async (event) => {
  try {
    const dataPath = await getDataDirectory();
    const { shell } = require('electron');
    
    // Open the Data Backup directory if it exists, otherwise the data directory
    const backupDir = path.join(dataPath, 'Data Backup');
    const fs = require('fs').promises;
    
    try {
      await fs.access(backupDir);
      await shell.openPath(backupDir);
    } catch {
      // If backup directory doesn't exist, open data directory
      await shell.openPath(dataPath);
    }
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('exportToCSV', async (event, data, filename) => {
  try {
    const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), {
      defaultPath: filename,
      filters: [
        { name: 'CSV Files', extensions: ['csv'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });
    
    if (!result.canceled && result.filePath) {
      // In a real implementation, convert data to CSV format and save
      const fs = require('fs').promises;
      await fs.writeFile(result.filePath, JSON.stringify(data)); // Simplified
      return { success: true, path: result.filePath };
    } else {
      return { success: false, error: 'Operation cancelled' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('exportToPDF', async (event, data, filename) => {
  try {
    const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), {
      defaultPath: filename,
      filters: [
        { name: 'PDF Files', extensions: ['pdf'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });
    
    if (!result.canceled && result.filePath) {
      // In a real implementation, generate PDF from data
      const fs = require('fs').promises;
      await fs.writeFile(result.filePath, 'PDF content would go here'); // Simplified
      return { success: true, path: result.filePath };
    } else {
      return { success: false, error: 'Operation cancelled' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('printDashboard', async (event) => {
  try {
    const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), {
      defaultPath: 'dashboard-export.pdf',
      filters: [
        { name: 'PDF Files', extensions: ['pdf'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });
    
    if (!result.canceled && result.filePath) {
      const fs = require('fs').promises;
      await fs.writeFile(result.filePath, 'Dashboard export content'); // Simplified
      return { success: true, path: result.filePath };
    } else {
      return { success: false, error: 'Operation cancelled' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('generatePrintPreview', async (event, pageType) => {
  try {
    // Return HTML content for print preview
    return { success: true, content: '<div>Print preview content for ' + pageType + '</div>', title: 'Print Preview - ' + pageType };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('printPage', async (event) => {
  try {
    // In a real implementation, this would send to printer
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('clearSession', async (event) => {
  try {
    // Clear any stored session data
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Data management handlers
ipcMain.handle('save-data', async (_event, _key, _data) => {
  try {
    const fs = require('fs').promises;
    const path = require('path');
    
    // Get data directory
    const dataPath = await getDataDirectory();
    
    // Create the data directory if it doesn't exist
    await fs.mkdir(dataPath, { recursive: true });
    
    // Save data to a file
    const filePath = path.join(dataPath, `${_key}.json`);
    await fs.writeFile(filePath, JSON.stringify(_data, null, 2));
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('load-data', async (_event, _key) => {
  try {
    const fs = require('fs').promises;
    const path = require('path');
    
    // Get data directory
    const dataPath = await getDataDirectory();
    
    // Load data from a file
    const filePath = path.join(dataPath, `${_key}.json`);
    
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const data = JSON.parse(content);
      return { success: true, data: data };
    } catch (error) {
      // If file doesn't exist, return empty array
      if (error.code === 'ENOENT') {
        return { success: true, data: [] };
      }
      throw error;
    }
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
    // Read the backup file and restore data
    const fs = require('fs').promises;
    const path = require('path');
    
    // Read the backup file
    const fileContent = await fs.readFile(_filePath, 'utf-8');
    const backupData = JSON.parse(fileContent);
    
    // Determine the data directory to restore to
    const userDataPath = app.getPath('userData');
    const restorePath = path.join(userDataPath, 'restored_data.json');
    
    // Write the restored data to the appropriate location
    await fs.writeFile(restorePath, JSON.stringify(backupData, null, 2));
    
    // In a real implementation, you would restore to the appropriate data locations
    // For now, we'll return success with the count of keys restored
    const restoredKeys = Object.keys(backupData).length;
    return { success: true, restoredKeys: restoredKeys };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Handle creating/removing shortcuts on Windows when installing/uninstalling
try {
  if (require('electron-squirrel-startup')) {
    app.quit();
  }
} catch (_e) {
  // electron-squirrel-startup is not available, which is fine
}


// This method will be called when Electron has finished
// initialization and is ready to create browser windows
app.whenReady().then(() => {
  createWindow();

  // Create a complete menu for the WCC Accounting System
  const template = [
    {
      label: 'File',
      submenu: [
        { 
          label: 'Save', 
          accelerator: 'Ctrl+S', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // Ask the renderer for current data to save
              focusedWindow.webContents.send('request-current-data');
              
              // Set up a temporary listener for the response
              const handleDataResponse = (event, data) => {
                // Try to save to a default location or use last saved path
                // For now, we'll send the data to renderer to handle saving
                focusedWindow.webContents.send('menu-save', data);
              };
              
              // Listen for the data response once
              focusedWindow.webContents.once('provide-current-data', handleDataResponse);
            }
          }
        },
        { 
          label: 'Save As...', 
          accelerator: 'Ctrl+Shift+S', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // First, ask the renderer for data to save
              // We'll send a request to the renderer to get current data
              focusedWindow.webContents.send('request-current-data');
              
              // Set up a temporary listener for the response
              const handleDataResponse = (event, data) => {
                // Now trigger save as dialog
                dialog.showSaveDialog(focusedWindow, {
                  filters: [
                    { name: 'Data Files', extensions: ['json'] },
                    { name: 'All Files', extensions: ['*'] }
                  ]
                }).then(result => {
                  if (!result.canceled && result.filePath) {
                    // Write the data to the selected file
                    const fs = require('fs').promises;
                    fs.writeFile(result.filePath, JSON.stringify(data, null, 2))
                      .then(() => {
                        // Notify renderer of successful save
                        focusedWindow.webContents.send('menu-save-as', {
                          path: result.filePath,
                          success: true
                        });
                      })
                      .catch(error => {
                        // Notify renderer of save error
                        focusedWindow.webContents.send('menu-save-as', {
                          path: result.filePath,
                          error: error.message,
                          success: false
                        });
                      });
                  }
                });
              };
              
              // Listen for the data response once
              focusedWindow.webContents.once('provide-current-data', handleDataResponse);
            }
          }
        },
        { 
          label: 'Open', 
          accelerator: 'Ctrl+O', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // Trigger open file dialog directly from main process
              const result = await dialog.showOpenDialog(focusedWindow, {
                filters: [
                  { name: 'Data Files', extensions: ['json', 'dat'] },
                  { name: 'All Files', extensions: ['*'] }
                ]
              });
              
              if (!result.canceled && result.filePaths.length > 0) {
                // Read the file content and send it to the renderer
                try {
                  const fs = require('fs').promises;
                  const fileContent = await fs.readFile(result.filePaths[0], 'utf-8');
                  const parsedData = JSON.parse(fileContent);
                  
                  // Send the parsed data to the renderer
                  focusedWindow.webContents.send('menu-open', {
                    path: result.filePaths[0],
                    data: parsedData,
                    success: true
                  });
                } catch (error) {
                  // Send error to renderer if file reading fails
                  focusedWindow.webContents.send('menu-open', {
                    path: result.filePaths[0],
                    error: error.message,
                    success: false
                  });
                }
              }
            }
          }
        },
        { 
          label: 'Open Data Directory', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // Open data directory in file explorer
              focusedWindow.webContents.send('menu-open-data-directory');
            }
          }
        },
        { type: 'separator' },
        { 
          label: 'Backup Data', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // Create a backup of all data files
              try {
                const fs = require('fs').promises;
                
                // Get data directory
                const dataPath = await getDataDirectory();
                
                // Create backup directory in data path
                const backupDir = path.join(dataPath, 'Data Backup');
                
                // Create the backup directory if it doesn't exist
                try {
                  await fs.mkdir(backupDir, { recursive: true });
                } catch (err) {
                  console.error('Could not create backup directory:', err);
                }
                
                // Read all data files from data directory
                const files = await fs.readdir(dataPath);
                const dataFiles = files.filter(file => file.endsWith('.json'));
                
                // Combine all data into a single backup object
                const backupData = {};
                for (const file of dataFiles) {
                  const filePath = path.join(dataPath, file);
                  const content = await fs.readFile(filePath, 'utf-8');
                  const dataType = path.basename(file, '.json');
                  backupData[dataType] = JSON.parse(content);
                }
                
                // Create backup file with timestamp
                const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
                const backupFileName = `backup-${timestamp}.json`;
                const backupFilePath = path.join(backupDir, backupFileName);
                
                await fs.writeFile(backupFilePath, JSON.stringify(backupData, null, 2));
                
                // Notify renderer
                focusedWindow.webContents.send('menu-backup', {
                  path: backupFilePath,
                  success: true
                });
                
                // Show success message
                dialog.showMessageBox(focusedWindow, {
                  type: 'info',
                  title: 'Backup Successful',
                  message: 'Data Backup Completed',
                  detail: `Backup saved to: ${backupFilePath}`
                });
              } catch (error) {
                // Notify renderer of error
                focusedWindow.webContents.send('menu-backup', {
                  error: error.message,
                  success: false
                });
                
                // Show error message
                dialog.showMessageBox(focusedWindow, {
                  type: 'error',
                  title: 'Backup Failed',
                  message: 'Failed to backup data',
                  detail: error.message
                });
              }
            }
          }
        },
        { 
          label: 'Restore Data', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // Get the user data directory
              const userDataPath = app.getPath('userData');
              
              // Create backup directory in user data path
              const backupDir = path.join(userDataPath, 'Data Backup');
              
              // Create the backup directory if it doesn't exist
              try {
                await fs.mkdir(backupDir, { recursive: true });
              } catch (err) {
                console.error('Could not create backup directory:', err);
              }
              
              // Trigger open file dialog for restoring data
              const result = await dialog.showOpenDialog(focusedWindow, {
                defaultPath: backupDir, // Start in the backup directory
                filters: [
                  { name: 'Backup Files', extensions: ['json'] },
                  { name: 'All Files', extensions: ['*'] }
                ]
              });
              
              if (!result.canceled && result.filePaths.length > 0) {
                try {
                  const fs = require('fs').promises;
                  const path = require('path');
                  
                  // Read the backup file content
                  const fileContent = await fs.readFile(result.filePaths[0], 'utf-8');
                  const backupData = JSON.parse(fileContent);
                  
                  // Determine data directory - use portable directory if it exists
                  const portableDataPath = path.join(path.dirname(app.getPath('exe')), 'data');
                  const userDataPath = app.getPath('userData');
                    
                  // Check if portable data directory exists, otherwise use userData
                  const dataPath = await checkPortableDataDir(portableDataPath, userDataPath);
                    
                  // Create the directory if it doesn't exist
                  await fs.mkdir(dataPath, { recursive: true });
                    
                  // Write each data type to its respective file in the data directory
                  for (const [dataType, data] of Object.entries(backupData)) {
                    const dataFilePath = path.join(dataPath, `${dataType}.json`);
                    await fs.writeFile(dataFilePath, JSON.stringify(data, null, 2));
                  }
                  
                  // Calculate number of data types restored
                  const restoredKeys = Object.keys(backupData).length;
                  
                  // Send success message to renderer
                  focusedWindow.webContents.send('menu-restore', {
                    path: result.filePaths[0],
                    success: true,
                    restoreResult: { success: true, restoredKeys: restoredKeys }
                  });
                  
                  // Notify renderer that data has been restored and needs refresh
                  focusedWindow.webContents.send('data-restored');
                  
                  // Show success message
                  dialog.showMessageBox(focusedWindow, {
                    type: 'info',
                    title: 'Restore Successful',
                    message: 'Data Restore Completed',
                    detail: `Successfully restored ${restoredKeys} data types from backup.`
                  });
                } catch (error) {
                  // Send error to renderer if restoration fails
                  focusedWindow.webContents.send('menu-restore', {
                    path: result.filePaths[0],
                    error: error.message,
                    success: false
                  });
                  
                  // Show error message
                  dialog.showMessageBox(focusedWindow, {
                    type: 'error',
                    title: 'Restore Failed',
                    message: 'Failed to restore data',
                    detail: error.message
                  });
                }
              }
            }
          }
        },
        { type: 'separator' },
        { label: 'Exit', click: () => app.quit() }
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
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' }
      ]
    },
    {
      label: 'Export',
      submenu: [
        { 
          label: 'Export Excel', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // Trigger export to Excel operation
              focusedWindow.webContents.send('menu-export-excel');
            }
          }
        },
        { 
          label: 'Export PDF', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // Trigger export to PDF operation
              focusedWindow.webContents.send('menu-export-pdf');
            }
          }
        },
        { 
          label: 'Export Dashboard', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // Trigger export dashboard operation
              focusedWindow.webContents.send('menu-export');
            }
          }
        }
      ]
    },
    {
      label: 'Print',
      submenu: [
        { 
          label: 'Print', 
          accelerator: 'Ctrl+P', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // Trigger print operation
              focusedWindow.webContents.send('menu-print');
            }
          }
        },
        { 
          label: 'Print Preview', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // Trigger print preview operation
              focusedWindow.webContents.send('menu-print-preview');
            }
          }
        }
      ]
    },
    {
      label: 'Account',
      submenu: [
        { 
          label: 'Logout', 
          click: async (item, focusedWindow) => {
            if (focusedWindow) {
              // Trigger logout operation
              focusedWindow.webContents.send('menu-logout');
            }
          }
        }
      ]
    }
  ];
  
  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);

  app.on('activate', () => {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});