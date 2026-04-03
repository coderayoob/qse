const fs = require('fs').promises;
const path = require('path');
const { log } = require('./logger');

// Ensure directory exists, create if it doesn't
async function ensureDirectoryExists(dirPath) {
    try {
        await fs.access(dirPath);
    } catch (error) {
        // Directory doesn't exist, create it
        await fs.mkdir(dirPath, { recursive: true });
        log('Created directory:', dirPath);
    }
}

// Read JSON file safely
async function readJsonFile(filePath) {
    try {
        const data = await fs.readFile(filePath, 'utf8');
        return { success: true, data: JSON.parse(data) };
    } catch (error) {
        if (error.code === 'ENOENT') {
            // File doesn't exist
            return { success: true, data: null };
        }
        console.error(`Failed to read JSON file ${filePath}:`, error);
        return { success: false, error: error.message };
    }
}

// Write JSON file safely
async function writeJsonFile(filePath, data) {
    try {
        const dirPath = path.dirname(filePath);
        await ensureDirectoryExists(dirPath);
        
        await fs.writeFile(filePath, JSON.stringify(data, null, 2));
        return { success: true };
    } catch (error) {
        console.error(`Failed to write JSON file ${filePath}:`, error);
        return { success: false, error: error.message };
    }
}

// Get file statistics
async function getFileStats(filePath) {
    try {
        const stats = await fs.stat(filePath);
        return { success: true, stats };
    } catch (error) {
        if (error.code === 'ENOENT') {
            return { success: false, error: 'File not found' };
        }
        console.error(`Failed to get file stats for ${filePath}:`, error);
        return { success: false, error: error.message };
    }
}

// Check if file exists
async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch (error) {
        return false;
    }
}

// Convert data to CSV format
function convertToCSV(data) {
    let csvContent = '';
    
    if (Array.isArray(data)) {
        // Handle array of objects
        if (data.length > 0) {
            // Add headers
            const headers = Object.keys(data[0]);
            csvContent += headers.join(',') + '\n';
            
            // Add rows
            data.forEach(row => {
                const values = headers.map(header => {
                    const value = row[header];
                    // Escape commas and quotes in values
                    if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
                        return `"${value.replace(/"/g, '""')}"`;
                    }
                    return value;
                });
                csvContent += values.join(',') + '\n';
            });
        }
    } else if (typeof data === 'object') {
        // Handle object with sections
        Object.keys(data).forEach(section => {
            csvContent += `${section}\n`;
            const sectionData = data[section];
            if (Array.isArray(sectionData) && sectionData.length > 0) {
                // Add headers
                const headers = Object.keys(sectionData[0]);
                csvContent += headers.join(',') + '\n';
                
                // Add rows
                sectionData.forEach(row => {
                    const values = headers.map(header => {
                        const value = row[header];
                        // Escape commas and quotes in values
                        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
                            return `"${value.replace(/"/g, '""')}"`;
                        }
                        return value;
                    });
                    csvContent += values.join(',') + '\n';
                });
            }
            csvContent += '\n';
        });
    }
    
    return csvContent;
}

module.exports = {
    ensureDirectoryExists,
    readJsonFile,
    writeJsonFile,
    getFileStats,
    fileExists,
    convertToCSV
};