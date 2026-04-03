// Data Migration Script - Convert Backup to Web App Format
const fs = require('fs');

// Read the backup file
const backupData = JSON.parse(fs.readFileSync('d:/Ayoob/WCC-25/wcc-backup-2025-12-16.json', 'utf8'));

console.log('=== Data Migration: Backup to Web App Format ===\n');

// Migration functions
const migrateStaff = (staffList) => {
    return staffList.map(staff => ({
        id: staff.id,
        name: staff.name,
        position: staff.role,
        salary: staff.basicSalary + (staff.otherAllowance || 0),
        joinDate: staff.joiningDate,
        status: staff.status === 'active' ? 'active' : 'inactive'
    }));
};

const migrateProjects = (projects) => {
    return projects.map(project => ({
        id: project.id,
        name: project.name,
        client: project.clientId || 'Unknown Client',
        startDate: project.startDate,
        endDate: project.endDate,
        status: project.status,
        budget: project.budget
    }));
};

const migratePurchases = (expenses) => {
    return expenses.map(expense => ({
        id: expense.id,
        item: expense.description,
        quantity: 1, // Default since backup doesn't have quantity
        unitPrice: expense.amount,
        totalPrice: expense.amount,
        date: expense.date,
        vendor: expense.vendor
    }));
};

const migratePettyCash = (pettyCashRecords) => {
    // Backup shows 0 records, but let's handle the structure if data exists
    if (pettyCashRecords.length === 0) {
        return [];
    }
    
    let balance = 0;
    return pettyCashRecords.map(record => {
        const amount = record.amount || 0;
        const type = record.type || 'debit';
        balance = type === 'credit' ? balance + amount : balance - amount;
        
        return {
            id: record.id,
            date: record.date,
            description: record.description || record.particulars || 'Petty Cash Entry',
            amount: amount,
            type: type,
            balance: balance
        };
    });
};

const migrateVendors = (vendors) => {
    return vendors.map(vendor => ({
        id: vendor.id,
        name: vendor.company || vendor.name,
        contact: vendor.contactPerson || '',
        email: vendor.email,
        phone: vendor.phone,
        address: vendor.address || ''
    }));
};

// Perform migration
console.log('Migrating data...\n');

const migratedData = {
    staff: migrateStaff(backupData.staffList || []),
    projects: migrateProjects(backupData.projects || []),
    purchases: migratePurchases(backupData.expenses || []),
    pettyCash: migratePettyCash(backupData.pettyCashRecords || []),
    vendors: migrateVendors(backupData.vendors || [])
};

// Display migration results
console.log('Migration Results:');
console.log('==================');
Object.entries(migratedData).forEach(([key, data]) => {
    console.log(`${key}: ${data.length} items`);
});

console.log('\nSample migrated data:');
console.log('====================');

console.log('\nStaff sample:');
console.log(JSON.stringify(migratedData.staff.slice(0, 2), null, 2));

console.log('\nProjects sample:');
console.log(JSON.stringify(migratedData.projects.slice(0, 2), null, 2));

console.log('\nPurchases sample:');
console.log(JSON.stringify(migratedData.purchases.slice(0, 2), null, 2));

console.log('\nVendors sample:');
console.log(JSON.stringify(migratedData.vendors.slice(0, 2), null, 2));

// Save migrated data to web app
const webAppDataPath = 'd:/Ayoob/WCC-25/web-app/src/data/realData.ts';
const dataContent = `// Real data migrated from backup
import { AppData } from '../types';

export const realData: AppData = ${JSON.stringify(migratedData, null, 2)};

export default realData;
`;

fs.writeFileSync(webAppDataPath, dataContent);
console.log(`\n✅ Migrated data saved to: ${webAppDataPath}`);

// Update mockData to use real data
const mockDataPath = 'd:/Ayoob/WCC-25/web-app/src/data/mockData.ts';
const mockDataContent = `// Real data from backup
import { realData } from './realData';

export const mockData = realData;

export default mockData;
`;

fs.writeFileSync(mockDataPath, mockDataContent);
console.log(`✅ Updated mockData to use real data`);

console.log('\n=== Migration Complete ===');
console.log('The web app now uses real data from your backup!');
console.log('Run "npm run dev" in the web-app directory to see the populated application.');