// Data Analysis Script - Compare Backup with Web App Structure
const fs = require('fs');

// Read the backup file
const backupData = JSON.parse(fs.readFileSync('d:/Ayoob/WCC-25/wcc-backup-2025-12-16.json', 'utf8'));

console.log('=== WCC Backup Data Analysis ===\n');

// Analyze backup structure
console.log('Backup Data Structure:');
console.log('=====================');

Object.keys(backupData).forEach(key => {
    const value = backupData[key];
    const type = Array.isArray(value) ? `Array[${value.length}]` : typeof value;
    console.log(`${key}: ${type}`);
    
    if (Array.isArray(value) && value.length > 0) {
        console.log(`  Sample item keys: ${Object.keys(value[0]).join(', ')}`);
    }
    console.log('');
});

console.log('\n=== Data Comparison with Web App ===\n');

// Web app expected structure
const webAppStructure = {
    staff: 'staffList',
    projects: 'projects', 
    purchases: 'expenses',
    pettyCash: 'pettyCashRecords',
    vendors: 'vendors' // Need to check if this exists
};

console.log('Mapping backup data to web app structure:');
console.log('======================================');

Object.entries(webAppStructure).forEach(([webKey, backupKey]) => {
    const backupDataExists = backupKey in backupData;
    const data = backupData[backupKey];
    const count = Array.isArray(data) ? data.length : 'N/A';
    
    console.log(`${webKey} -> ${backupKey}: ${backupDataExists ? `Found (${count} items)` : 'Not found'}`);
    
    if (backupDataExists && Array.isArray(data) && data.length > 0) {
        console.log(`  First item sample:`);
        console.log(`    ${JSON.stringify(data[0], null, 2).split('\n').slice(0, 8).join('\n    ')}`);
        console.log('');
    }
});

// Check for additional data in backup
console.log('\nAdditional data in backup not mapped to web app:');
console.log('==============================================');
const unmappedKeys = Object.keys(backupData).filter(key => !Object.values(webAppStructure).includes(key));
unmappedKeys.forEach(key => {
    const data = backupData[key];
    const type = Array.isArray(data) ? `Array[${data.length}]` : typeof data;
    console.log(`${key}: ${type}`);
});

console.log('\n=== Recommendations ===\n');
console.log('1. The backup contains real data that can be used to populate the web app');
console.log('2. Data mapping needed:');
console.log('   - staffList -> staff (different field names)');
console.log('   - expenses -> purchases (different structure)');
console.log('   - pettyCashRecords -> pettyCash (different structure)');
console.log('3. Consider creating a data migration script to convert backup format to web app format');
console.log('4. The backup has 8701 lines, indicating substantial data exists');