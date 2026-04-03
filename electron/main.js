const { app, BrowserWindow, ipcMain, session } = require('electron');
const { createWindow } = require('./window');
const { createMenu } = require('./menu');
const fs = require('fs');
const { log } = require('./utils/logger');

// Global reference to the main window
let mainWindow;

// Setup all IPC handlers by requiring the modules
require('./ipc/data.ipc.js');
require('./ipc/export.ipc.js');
require('./ipc/window.ipc.js');
require('./ipc/system.ipc.js');

// Add an IPC handler for clearing session data
ipcMain.handle('clear-session', async () => {
    try {
        log('Clearing session data');
        await session.defaultSession.clearStorageData();
        log('Session data cleared');
        return { success: true };
    } catch (error) {
        console.error('Failed to clear session data:', error);
        return { success: false, error: error.message };
    }
});

// Add IPC handler for user authentication
ipcMain.handle('authenticate-user', async (event, username, password) => {
    try {
        const fs = require('fs');
        const path = require('path');
        const userDataPath = path.join(process.cwd(), 'data', 'app-data', 'users.json');
        
        log('Authenticating user:', username);
        log('Reading users from:', userDataPath);
        
        if (fs.existsSync(userDataPath)) {
            const fileContent = fs.readFileSync(userDataPath, 'utf8');
            const users = JSON.parse(fileContent);
            log('Found users:', users.map(u => u.username + ' (' + u.role + ')'));
            
            const user = users.find(u => u.username === username && u.password === password && u.isActive !== false);
            
            if (user) {
                log('Authentication successful for:', username);
                return { success: true, user };
            } else {
                log('Authentication failed for:', username);
                return { success: false, error: 'Invalid credentials' };
            }
        } else {
            log('Users file not found');
            return { success: false, error: 'Users file not found' };
        }
    } catch (error) {
        log('Authentication error:', error);
        return { success: false, error: error.message };
    }
});

// Add IPC handler for getting all users
ipcMain.handle('get-users', async () => {
    try {
        const fs = require('fs');
        const path = require('path');
        const userDataPath = path.join(process.cwd(), 'data', 'app-data', 'users.json');
        
        if (fs.existsSync(userDataPath)) {
            const fileContent = fs.readFileSync(userDataPath, 'utf8');
            const users = JSON.parse(fileContent);
            return { success: true, users };
        } else {
            return { success: true, users: [] };
        }
    } catch (error) {
        log('Error getting users:', error);
        return { success: false, error: error.message };
    }
});

// Add IPC handler for registering new user
ipcMain.handle('register-user', async (event, userData) => {
    try {
        const fs = require('fs');
        const path = require('path');
        const userDataPath = path.join(process.cwd(), 'data', 'app-data', 'users.json');
        
        // Ensure directory exists
        const dirPath = path.dirname(userDataPath);
        if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true });
        }
        
        // Read existing users
        let users = [];
        if (fs.existsSync(userDataPath)) {
            const fileContent = fs.readFileSync(userDataPath, 'utf8');
            users = JSON.parse(fileContent);
        }
        
        // Check if username already exists
        const existingUser = users.find(u => u.username === userData.username);
        if (existingUser) {
            return { success: false, error: 'Username already exists' };
        }
        
        // Add new user
        const newUser = {
            ...userData,
            id: 'user-' + Date.now(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        users.push(newUser);
        fs.writeFileSync(userDataPath, JSON.stringify(users, null, 2));
        
        log('User registered:', userData.username);
        return { success: true, user: newUser };
    } catch (error) {
        log('Error registering user:', error);
        return { success: false, error: error.message };
    }
});

// Create the main window
async function createMainWindow() {
    mainWindow = await createWindow();
    return mainWindow;
}

// App Event Listeners
// Note: On Windows, the menu bar might not be immediately visible.
// Press the Alt key to toggle menu bar visibility.
// Menu shortcuts (like Ctrl+S for Save) should still work even if the menu bar is hidden.
app.whenReady().then(async () => {
    log('App is ready');
    mainWindow = await createMainWindow();
    log('Window created');
    createMenu(mainWindow);
    log('Menu created');
    
    app.on('activate', async () => {
        log('App activated');
        if (BrowserWindow.getAllWindows().length === 0) {
            log('No windows open, creating new window');
            mainWindow = await createMainWindow();
            // Recreate menu when window is recreated
            createMenu(mainWindow);
        }
    });
});

app.on('window-all-closed', () => {
    log('All windows closed');
    if (process.platform !== 'darwin') {
        // Send logout message to renderer process before quitting
        if (mainWindow) {
            log('Sending app-will-close event to renderer');
            try {
                mainWindow.webContents.send('app-will-close');
                log('Successfully sent app-will-close event');
            } catch (error) {
                console.error('Failed to send app-will-close event:', error);
            }
        } else {
            log('No mainWindow available to send app-will-close event');
        }
        log('Quitting app');
        app.quit();
    }
});

// Also handle the app quit event
app.on('before-quit', (event) => {
    log('App before-quit event');
    // Send logout message to renderer process before quitting
    if (mainWindow) {
        log('Sending app-will-close event to renderer');
        try {
            mainWindow.webContents.send('app-will-close');
            log('Successfully sent app-will-close event');
        } catch (error) {
            console.error('Failed to send app-will-close event:', error);
        }
    } else {
        log('No mainWindow available to send app-will-close event');
    }
});

// Error handling
process.on('uncaughtException', (error) => {
    const { error: logError } = require('./utils/logger');
    logError('Uncaught Exception:', error);
    require('electron').dialog.showErrorBox('Application Error', error.message);
});

process.on('unhandledRejection', (reason, promise) => {
    const { error: logError } = require('./utils/logger');
    logError('Unhandled Rejection at:', promise, 'reason:', reason);
    require('electron').dialog.showErrorBox('Unhandled Rejection', reason instanceof Error ? reason.message : String(reason));
});