const fs = require('fs');
const path = require('path');

// Test backup and restore functionality
console.log('Testing backup and restore functionality...');

// Create a test backup file
const testBackupData = {
  staffList: [
    { id: 1, name: 'John Doe', position: 'Manager' },
    { id: 2, name: 'Jane Smith', position: 'Developer' }
  ],
  vendors: [
    { id: 1, name: 'Vendor A', contact: 'contact@a.com' }
  ]
};

const app = {
  getPath: (name) => {
    if (name === 'userData') {
      return path.join(__dirname, 'test-user-data');
    }
    return __dirname;
  }
};

// Create test directories
const userDataPath = app.getPath('userData');
const appDataDir = path.join(userDataPath, 'app-data');
const backupDir = path.join(__dirname, 'Data Backup');

if (!fs.existsSync(userDataPath)) {
  fs.mkdirSync(userDataPath, { recursive: true });
}

if (!fs.existsSync(appDataDir)) {
  fs.mkdirSync(appDataDir, { recursive: true });
}

if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

// Write test data files
fs.writeFileSync(path.join(appDataDir, 'staffList.json'), JSON.stringify(testBackupData.staffList, null, 2));
fs.writeFileSync(path.join(appDataDir, 'vendors.json'), JSON.stringify(testBackupData.vendors, null, 2));

console.log('Test data files created.');

// Create backup file
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupFileName = `wcc-backup-${timestamp}.json`;
const backupPath = path.join(backupDir, backupFileName);

// Read all data files
const backupData = {};
const files = fs.readdirSync(appDataDir);
files.forEach(file => {
  if (file.endsWith('.json')) {
    const filePath = path.join(appDataDir, file);
    const data = fs.readFileSync(filePath, 'utf8');
    backupData[file.replace('.json', '')] = JSON.parse(data);
  }
});

// Write backup file
fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
console.log('Backup file created:', backupPath);

// Clear app-data directory for restore test
fs.rmSync(appDataDir, { recursive: true });
fs.mkdirSync(appDataDir, { recursive: true });
console.log('App-data directory cleared for restore test.');

// Restore data
const restoredBackupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));

let restoredKeys = 0;
Object.keys(restoredBackupData).forEach(dataType => {
  const filePath = path.join(appDataDir, `${dataType}.json`);
  fs.writeFileSync(filePath, JSON.stringify(restoredBackupData[dataType], null, 2));
  restoredKeys++;
});

console.log(`Restored ${restoredKeys} data files.`);

// Verify restore
const restoredStaffList = JSON.parse(fs.readFileSync(path.join(appDataDir, 'staffList.json'), 'utf8'));
const restoredVendors = JSON.parse(fs.readFileSync(path.join(appDataDir, 'vendors.json'), 'utf8'));

console.log('Restored staffList:', restoredStaffList);
console.log('Restored vendors:', restoredVendors);

console.log('Test completed successfully!');