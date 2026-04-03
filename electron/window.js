const { BrowserWindow, session, app, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { ensureDirectoryExists } = require('./utils/fileUtils');
const { log } = require('./utils/logger');

// Check if we should force loading from file
const forceLoadFromFile = process.argv.includes('--load-from-file');

// ====== CRITICAL: SET CUSTOM USER DATA PATH BEFORE APP IS READY ======
// For development, we'll use a subdirectory of the project
// For production, we'll use the default Electron userData directory
const isDev = !app.isPackaged && !forceLoadFromFile;
let CUSTOM_DATA_PATH;

if (isDev) {
    // In development, use a subdirectory of the project for easier access to data
    CUSTOM_DATA_PATH = path.join(__dirname, '..', 'data');
} else {
    // In production, use a subdirectory of the app for portable apps
    CUSTOM_DATA_PATH = path.join(__dirname, '..', 'datas');
}

const PROJECT_DATA_PATH = CUSTOM_DATA_PATH;

// Set the path before the app is ready
app.setPath('userData', CUSTOM_DATA_PATH);
log('App data will be stored at:', app.getPath('userData'));

// ====== ENSURE DIRECTORY EXISTS ======
async function ensureDataDirectory() {
    const dataPath = app.getPath('userData');
    await ensureDirectoryExists(dataPath);
    
    // Also ensure project data directory exists
    const projectDataPath = path.join(dataPath, 'app-data');
    await ensureDirectoryExists(projectDataPath);
    
    // Ensure backups directory exists
    const backupDir = path.join(dataPath, 'backups');
    await ensureDirectoryExists(backupDir);
}

async function createWindow() {
    log('Creating new window');
    const isDev = !app.isPackaged && !forceLoadFromFile;

    // Ensure directory exists before creating window
    await ensureDataDirectory();
    log('Data directory ensured');

    // Icon path - works in both dev and production
    const iconPath = isDev 
        ? path.join(__dirname, '..', '..', 'frontend', 'public', 'wcc.ico')
        : path.join(__dirname, '..', 'dist', 'wcc.ico');

    const mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        icon: iconPath,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js'),
            webSecurity: true,
            enableRemoteModule: false,
            sandbox: true,
            devTools: true,
            // Enable proper printing support
            printBackground: true,
            zoomFactor: 1.0
        },
        titleBarStyle: 'default',
        show: false
    });

    // Enable proper printing options
    mainWindow.webContents.on('before-input-event', (event, input) => {
        // Handle Ctrl+P for printing
        if (input.control && input.key.toLowerCase() === 'p') {
            event.preventDefault();
            if (!mainWindow.isDestroyed()) {
                mainWindow.webContents.send('menu-print');
            }
        }
    });

    mainWindow.once('ready-to-show', () => {
        log('Window ready to show');
        if (!mainWindow.isDestroyed()) {
            mainWindow.show();
            mainWindow.focus();
            if (isDev) {
                mainWindow.webContents.openDevTools();
                log('DevTools opened');
            }
            log('Window shown successfully');
            
            // Test if IPC handlers are working
            log('Testing IPC handlers registration');
            try {
                // Test if we can send a test message
                if (!mainWindow.isDestroyed()) {
                    mainWindow.webContents.send('test-message', 'Hello from main process');
                }
                log('Test message sent successfully');
            } catch (error) {
                console.error('Failed to send test message:', error);
            }
        }
    });
    
    // Also show the window after a delay to ensure it appears
    setTimeout(() => {
        if (!mainWindow.isDestroyed() && !mainWindow.isVisible()) {
            log('Showing window after delay');
            mainWindow.show();
            mainWindow.focus();
        }
    }, 1000);
    
    // Log page title changes
    mainWindow.webContents.on('page-title-updated', (event, title) => {
        log('Page title updated:', title);
    });
    
    // Log when the page finishes loading
    mainWindow.webContents.on('did-finish-load', () => {
        log('Page finished loading');
        if (!mainWindow.isDestroyed()) {
            const title = mainWindow.getTitle();
            log('Current page title:', title);
            
            // Log additional information about the loaded page
            mainWindow.webContents.executeJavaScript(`
                log('Page URL:', window.location.href);
                log('Document ready state:', document.readyState);
                log('Body children count:', document.body ? document.body.children.length : 'No body');
            `).catch(err => {
                console.error('Failed to execute JavaScript in renderer:', err);
            });
        }
    });

    // Handle navigation errors in production
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
        console.error('Failed to load URL:', validatedURL, 'Error:', errorDescription, 'Code:', errorCode);
    });
    
    // Add asset loading error handling
    mainWindow.webContents.on('did-fail-provisional-load', (event, errorCode, errorDescription, validatedURL) => {
        console.error('Failed to load asset:', validatedURL, 'Error:', errorDescription, 'Code:', errorCode);
    });
    
    // Log all console messages from the renderer process
    mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
        const levelNames = ['info', 'warning', 'error', 'debug'];
        log(`[Renderer ${levelNames[level]}] ${message} (${sourceId}:${line})`);
    });

    // Set Content Security Policy only in production mode
    if (!isDev) {
        session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
            callback({
                responseHeaders: {
                    ...details.responseHeaders,
                    'Content-Security-Policy': [
                        "default-src 'self'; " +
                        "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
                        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
                        "img-src 'self' data: https:; " +
                        "font-src 'self' https://fonts.gstatic.com data:; " +
                        "connect-src 'self' ws: wss:;"
                    ]
                }
            });
        });
    }

    // Function to load app from file (can be called from IPC)
    function loadAppFromFile() {
        // In production, the frontend files are in the same directory as the backend
        // Fix the path for portable app structure
        const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
        log('Loading app from file:', indexPath);
        
        // Set up static file serving for assets
        const assetPath = path.join(__dirname, '..', 'dist');
        log('Asset path:', assetPath);
        
        mainWindow.webContents.loadFile(indexPath).then(() => {
            log('Successfully loaded app from file');
        }).catch((error) => {
            console.error('Failed to load app from file:', error.message);
            console.error('Error stack:', error.stack);
        });
    }
    if (isDev) {
        // Try multiple ports for the development server
        const portsToTry = [5205, 5206, 5207, 5208, 5209, 5210, 5211, 5212, 5213, 5214, 5215];
        let currentPortIndex = 0;
        
        const tryNextPort = () => {
            if (currentPortIndex >= portsToTry.length) {
                console.error('Failed to load app from any development server port');
                // Fallback to loading from file if dev server is not available
                log('Falling back to loading from file');
                loadAppFromFile();
                return;
            }
            
            const port = portsToTry[currentPortIndex];
            const url = `http://localhost:${port}`;
            log(`Trying to load app from development server port ${port}`);
            
            mainWindow.webContents.loadURL(url).then(() => {
                log(`Successfully loaded app from ${url}`);
            }).catch((error) => {
                console.error(`Failed to load app from ${url}. Error:`, error.message);
                currentPortIndex++;
                tryNextPort(); // Try the next port
            });
        };
        
        // Add more detailed event logging
        mainWindow.webContents.on('did-start-loading', () => {
            log('Page started loading');
        });
        
        mainWindow.webContents.on('did-finish-load', () => {
            log('Page finished loading successfully');
            if (!mainWindow.isDestroyed()) {
                const title = mainWindow.getTitle();
                log('Page title:', title);
            }
        });
        
        // Start trying ports
        tryNextPort();
        
        if (!mainWindow.isDestroyed()) {
            mainWindow.webContents.openDevTools();
        }
    } else {
        // For production, directly load the index.html file
        loadAppFromFile();
    }

    // The mainWindow variable is function-scoped, so we don't reassign it here
    // The original code tried to set mainWindow = null which caused the error
    // We keep it as is since the parent scope handles the reference
    
    // Handle unresponsive events
    mainWindow.on('unresponsive', () => {
        console.warn('Window became unresponsive');
    });
    
    // Handle responsive events after being unresponsive
    mainWindow.on('responsive', () => {
        log('Window became responsive again');
    });

    return mainWindow;
}

module.exports = { createWindow, PROJECT_DATA_PATH };