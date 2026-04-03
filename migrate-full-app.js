// Full Application Migration Script
const fs = require('fs');
const path = require('path');

console.log('=== Full WCC Application Migration ===\n');

// Source and target directories
const srcDir = 'd:/Ayoob/WCC-25/src';
const webAppDir = 'd:/Ayoob/WCC-25/web-app/src';

// Files to copy and adapt
const filesToMigrate = [
    // Core files
    'App.tsx',
    'types.ts',
    'main.tsx',
    'index.css',
    'RiyalSymbol.css',
    
    // Contexts
    'contexts/AppContext.tsx',
    
    // Components
    'components/Sidebar.tsx',
    'components/Header.tsx',
    'components/Login.tsx',
    
    // Pages (essential ones)
    'pages/Dashboard.tsx',
    'pages/StaffManagement.tsx',
    'pages/Projects.tsx',
    'pages/CompanyExpenses.tsx',
    'pages/Vendors.tsx',
    'pages/Settings.tsx'
];

// Function to copy and adapt files
function migrateFile(srcPath, destPath) {
    try {
        // Read the source file
        let content = fs.readFileSync(srcPath, 'utf8');
        
        // Remove Electron-specific imports and code
        content = content.replace(/import.*['"]electron['"].*\n?/g, '');
        content = content.replace(/window\.electronAPI.*?;/g, '// Electron API removed for web version');
        content = content.replace(/ipcRenderer\..*?;/g, '// IPC removed for web version');
        
        // Replace Electron storage with web storage
        content = content.replace(/saveData\(/g, 'webStorage.saveData(');
        content = content.replace(/loadData\(/g, 'webStorage.loadData(');
        
        // Remove Firebase references
        content = content.replace(/import.*firebase.*\n?/g, '// Firebase imports removed for web version\n');
        content = content.replace(/firebase.*?;/g, '// Firebase code removed for web version');
        
        // Update imports for web version
        if (content.includes('./utils/dataStorage')) {
            content = content.replace('./utils/dataStorage', '../utils/webStorage');
        }
        
        // Write the adapted file
        fs.writeFileSync(destPath, content);
        console.log(`✅ Migrated: ${path.basename(srcPath)}`);
        return true;
    } catch (error) {
        console.log(`❌ Failed to migrate ${path.basename(srcPath)}: ${error.message}`);
        return false;
    }
}

// Create necessary directories
const dirsToCreate = ['contexts', 'components', 'pages', 'hooks'];
dirsToCreate.forEach(dir => {
    const dirPath = path.join(webAppDir, dir);
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        console.log(`📁 Created directory: ${dir}`);
    }
});

// Migrate files
console.log('\nMigrating files...\n');
let successCount = 0;

filesToMigrate.forEach(file => {
    const srcPath = path.join(srcDir, file);
    const destPath = path.join(webAppDir, file);
    
    if (fs.existsSync(srcPath)) {
        if (migrateFile(srcPath, destPath)) {
            successCount++;
        }
    } else {
        console.log(`⚠️  File not found: ${file}`);
    }
});

console.log(`\n=== Migration Summary ===`);
console.log(`Successfully migrated ${successCount}/${filesToMigrate.length} files`);

// Update package.json dependencies if needed
console.log('\nUpdating dependencies...');
const packagePath = 'd:/Ayoob/WCC-25/web-app/package.json';
const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));

// Add any missing dependencies
const requiredDeps = ['react', 'react-dom', 'react-router-dom', 'styled-components'];
const missingDeps = requiredDeps.filter(dep => !packageJson.dependencies[dep]);

if (missingDeps.length > 0) {
    console.log(`Missing dependencies: ${missingDeps.join(', ')}`);
    console.log('Please run: npm install ' + missingDeps.join(' '));
}

console.log('\n=== Next Steps ===');
console.log('1. Run "npm install" in web-app directory if dependencies are missing');
console.log('2. Run "npm run dev" to test the migrated application');
console.log('3. The application should now match your localhost:5173 version');