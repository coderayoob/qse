const fs = require('fs');
const path = require('path');

// Mock the Electron app object
const app = {
  getPath: (name) => {
    if (name === 'userData') {
      return 'D:\\Ayoob\\frontend\\data';
    }
    return __dirname;
  }
};

// Mock the main window object
const mainWindow = {
  webContents: {
    send: (channel, data) => {
      console.log(`Sending message to renderer: ${channel}`, data);
    }
  }
};

// Test the restore-data-direct handler logic
async function testRestoreDataDirect(backupPath) {
  try {
    console.log(`Attempting to restore from: ${backupPath}`);
    
    // Check if backup file exists
    if (!fs.existsSync(backupPath)) {
      console.error('Backup file not found');
      return { success: false, error: 'Backup file not found' };
    }
    
    // Read backup file
    const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    console.log('Backup data loaded successfully');
    
    // Write each data type to its respective file
    const userDataPath = app.getPath('userData');
    const appDataDir = path.join(userDataPath, 'app-data');
    console.log(`User data path: ${userDataPath}`);
    console.log(`App data directory: ${appDataDir}`);
    
    if (!fs.existsSync(appDataDir)) {
      fs.mkdirSync(appDataDir, { recursive: true });
      console.log('Created app-data directory');
    }
    
    let restoredKeys = 0;
    Object.keys(backupData).forEach(dataType => {
      const filePath = path.join(appDataDir, `${dataType}.json`);
      fs.writeFileSync(filePath, JSON.stringify(backupData[dataType], null, 2));
      console.log(`Restored ${dataType} to ${filePath}`);
      restoredKeys++;
    });
    
    // Send a notification that restore is complete
    if (mainWindow) {
      mainWindow.webContents.send('data-restored');
    }
    
    console.log(`Restore completed successfully. Restored ${restoredKeys} files.`);
    return { success: true, restoredKeys };
  } catch (error) {
    console.error('Direct restore failed:', error);
    return { success: false, error: error.message };
  }
}

// Run the test
const backupFilePath = path.join(__dirname, 'Data Backup', 'wcc-backup-2025-12-16.json');
testRestoreDataDirect(backupFilePath).then(result => {
  console.log('Test result:', result);
});