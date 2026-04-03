const { ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// Mock the app object
const app = {
    getPath: (name) => {
        if (name === 'userData') {
            return path.join(__dirname, 'data');
        }
        return '';
    }
};

// Copy the backup function from main.js
async function backupData() {
    try {
        const userDataPath = app.getPath('userData');
        const backupDir = path.join(userDataPath, 'backups');
        
        if (!fs.existsSync(backupDir)) {
            fs.mkdirSync(backupDir, { recursive: true });
        }
        
        // Get current timestamp for backup filename
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupFileName = `wcc-backup-manual-${timestamp}.json`;
        const backupPath = path.join(backupDir, backupFileName);
        
        // Read all data files
        const appDataDir = path.join(userDataPath, 'app-data');
        const backupData = {};
        
        if (fs.existsSync(appDataDir)) {
            const files = fs.readdirSync(appDataDir);
            files.forEach(file => {
                if (file.endsWith('.json')) {
                    const filePath = path.join(appDataDir, file);
                    const data = fs.readFileSync(filePath, 'utf8');
                    backupData[file.replace('.json', '')] = JSON.parse(data);
                }
            });
        }
        
        // Write backup file
        fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
        
        console.log('Manual backup created successfully at:', backupPath);
        return { success: true, path: backupPath };
    } catch (error) {
        console.error('Manual backup failed:', error);
        return { success: false, error: error.message };
    }
}

// Run the backup
backupData().then(result => {
    console.log('Manual backup result:', result);
});