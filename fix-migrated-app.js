// Fix migrated application syntax errors
const fs = require('fs');

console.log('=== Fixing Migrated Application ===\n');

const appPath = 'd:/Ayoob/WCC-25/web-app/src/App.tsx';

try {
    let content = fs.readFileSync(appPath, 'utf8');
    
    // Fix the specific syntax error
    content = content.replace(
        'const result = await // Electron API removed for web version\n\n      if (result?.success) {',
        '// Electron API call removed for web version\n      // if (result?.success) {'
    );
    
    // Fix other similar patterns
    content = content.replace(
        /const result = await.*?ipcRenderer.*?;/gs,
        '// Electron IPC call removed for web version'
    );
    
    // Remove incomplete conditional blocks
    content = content.replace(
        /\n\s*if \(result\?\.success\) \{\n\s*[^}]*\n\s*\}/gs,
        '\n      // Conditional block removed for web version'
    );
    
    // Fix any remaining syntax issues
    content = content.replace(/
\s*
\s*
/g, '

'); // Remove extra blank lines
    
    fs.writeFileSync(appPath, content);
    console.log('✅ Fixed App.tsx syntax errors');
    
    // Test build
    console.log('\nTesting build...');
    const { execSync } = require('child_process');
    try {
        process.chdir('web-app');
        execSync('npm run build', { stdio: 'pipe' });
        console.log('✅ Build successful!');
    } catch (buildError) {
        console.log('❌ Build still has issues:');
        console.log(buildError.message);
    }
    
} catch (error) {
    console.log(`❌ Error fixing application: ${error.message}`);
}