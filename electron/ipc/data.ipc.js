const { ipcMain, dialog, app } = require('electron');
const path = require('path');
const { getProjectDataPath, getDataBackupPath } = require('../utils/paths');
const { readJsonFile, writeJsonFile, ensureDirectoryExists, getFileStats, fileExists } = require('../utils/fileUtils');
const fs = require('fs');
const { log } = require('../utils/logger');

// Load Data Handler
ipcMain.handle('load-data', async (event, dataType) => {
    try {
        const dataPath = path.join(getProjectDataPath(), `${dataType}.json`);
        log(`Loading data for ${dataType} from ${dataPath}`);
        
        const result = await readJsonFile(dataPath);
        if (result.success) {
            log(`Successfully loaded data for ${dataType}`);
            return { success: true, data: result.data || [] };
        } else {
            return { success: false, error: result.error };
        }
    } catch (error) {
        console.error(`Failed to load data for ${dataType}:`, error);
        return { success: false, error: error.message };
    }
});

// Save Data Handler
ipcMain.handle('save-data', async (event, dataType, data) => {
    try {
        const dataPath = path.join(getProjectDataPath(), `${dataType}.json`);
        log(`Saving data for ${dataType} to ${dataPath}`);
        
        const result = await writeJsonFile(dataPath, data);
        if (result.success) {
            log(`Successfully saved data for ${dataType}`);
            return { success: true };
        } else {
            return { success: false, error: result.error };
        }
    } catch (error) {
        console.error(`Failed to save data for ${dataType}:`, error);
        return { success: false, error: error.message };
    }
});

// Get Data Path Handler
ipcMain.handle('get-data-path', async (event) => {
    try {
        const dataPath = getProjectDataPath();
        return { success: true, path: dataPath };
    } catch (error) {
        console.error('Get data path failed:', error);
        return { success: false, error: error.message };
    }
});

// List Data Files Handler
ipcMain.handle('list-data-files', async (event) => {
    try {
        const dataDir = getProjectDataPath();
        if (!(await fileExists(dataDir))) {
            return { success: true, files: [] };
        }
        
        const files = await fs.promises.readdir(dataDir);
        return { success: true, files };
    } catch (error) {
        console.error('List data files failed:', error);
        return { success: false, error: error.message };
    }
});

// Backup Data Handler
ipcMain.handle('backup-data', async (event) => {
    try {
        // Use 'Data backup' folder inside the application folder
        const backupDir = getDataBackupPath();
        await ensureDirectoryExists(backupDir);
        
        // Get current timestamp for backup filename
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupFileName = `wcc-backup-${timestamp}.json`;
        const backupPath = path.join(backupDir, backupFileName);
        
        // Read all data files
        const appDataDir = getProjectDataPath();
        const backupData = {};
        
        if (await fileExists(appDataDir)) {
            const files = await fs.promises.readdir(appDataDir);
            for (const file of files) {
                if (file.endsWith('.json')) {
                    const filePath = path.join(appDataDir, file);
                    const result = await readJsonFile(filePath);
                    if (result.success && result.data) {
                        backupData[file.replace('.json', '')] = result.data;
                    }
                }
            }
        }
        
        // Write backup file
        const writeResult = await writeJsonFile(backupPath, backupData);
        if (!writeResult.success) {
            return { success: false, error: writeResult.error };
        }
        
        // Get file information
        const statsResult = await getFileStats(backupPath);
        if (!statsResult.success) {
            return { success: false, error: statsResult.error };
        }
        
        const fileCount = Object.keys(backupData).length;
        
        return { success: true, path: backupPath, fileCount, size: statsResult.stats.size };
    } catch (error) {
        console.error('Backup failed:', error);
        return { success: false, error: error.message };
    }
});

// Restore Data Handler
ipcMain.handle('restore-data', async (event, backupPath) => {
    try {
        // First, validate the backup file
        const validationResult = await validateBackupFile(backupPath);
        if (!validationResult.success) {
            return { success: false, error: `Invalid backup file: ${validationResult.error}` };
        }
        
        const backupData = validationResult.data;
        
        // Write each data type to its respective file
        const appDataDir = getProjectDataPath();
        await ensureDirectoryExists(appDataDir);
        
        let restoredKeys = 0;
        for (const dataType of Object.keys(backupData)) {
            const filePath = path.join(appDataDir, `${dataType}.json`);
            const writeResult = await writeJsonFile(filePath, backupData[dataType]);
            if (writeResult.success) {
                restoredKeys++;
            }
        }
        
        return { success: true, restoredKeys };
    } catch (error) {
        console.error('Restore failed:', error);
        return { success: false, error: error.message };
    }
});

// Direct Restore Data Handler
ipcMain.handle('restore-data-direct', async (event, backupPath) => {
    try {
        // Read backup file
        const readResult = await readJsonFile(backupPath);
        if (!readResult.success) {
            return { success: false, error: readResult.error };
        }
        
        const backupData = readResult.data;
        
        // Write each data type to its respective file
        const appDataDir = getProjectDataPath();
        await ensureDirectoryExists(appDataDir);
        
        let restoredKeys = 0;
        for (const dataType of Object.keys(backupData)) {
            const filePath = path.join(appDataDir, `${dataType}.json`);
            const writeResult = await writeJsonFile(filePath, backupData[dataType]);
            if (writeResult.success) {
                restoredKeys++;
            }
        }
        
        // Send a notification that restore is complete
        if (event.sender) {
            event.sender.send('data-restored');
        }
        
        return { success: true, restoredKeys };
    } catch (error) {
        console.error('Direct restore failed:', error);
        return { success: false, error: error.message };
    }
});

// List Backups Handler
ipcMain.handle('list-backups', async (event) => {
    try {
        // Use 'Data backup' folder inside the application folder
        const backupDir = getDataBackupPath();
        
        if (!(await fileExists(backupDir))) {
            return { success: true, backups: [] };
        }
        
        const files = await fs.promises.readdir(backupDir);
        const backups = [];
        
        // Process files sequentially to avoid overwhelming the event loop
        for (const file of files.filter(f => f.startsWith('wcc-backup-') && f.endsWith('.json'))) {
            try {
                const stats = await fs.promises.stat(path.join(backupDir, file));
                backups.push({
                    name: file,
                    path: path.join(backupDir, file),
                    size: stats.size,
                    modified: stats.mtime
                });
            } catch (error) {
                console.error(`Failed to get stats for backup file ${file}:`, error);
            }
        }
        
        // Sort backups by modification time (newest first)
        backups.sort((a, b) => new Date(b.modified) - new Date(a.modified));
        
        return { success: true, backups };
    } catch (error) {
        console.error('List backups failed:', error);
        return { success: false, error: error.message };
    }
});

// Open Data Directory Handler
ipcMain.handle('open-data-directory', async (event) => {
    try {
        const dataPath = getDataBackupPath();
        await require('electron').shell.openPath(dataPath);
        return { success: true };
    } catch (error) {
        console.error('Open data directory failed:', error);
        return { success: false, error: error.message };
    }
});

// Delete Backup Handler
ipcMain.handle('delete-backup', async (event, backupPath) => {
    try {
        await fs.promises.unlink(backupPath);
        return { success: true };
    } catch (error) {
        console.error('Delete backup failed:', error);
        return { success: false, error: error.message };
    }
});

async function validateBackupFile(backupPath) {
    // Check if backup file exists
    if (!(await fileExists(backupPath))) {
        return { success: false, error: 'Backup file not found' };
    }
    
    // Try to parse the backup file
    const result = await readJsonFile(backupPath);
    if (!result.success) {
        return { success: false, error: result.error };
    }
    
    const backupData = result.data;
    
    // Check if it has the expected structure
    if (typeof backupData !== 'object' || backupData === null) {
        return { success: false, error: 'Invalid backup file format' };
    }
    
    return { success: true, data: backupData };
}

// Validate Backup Handler
ipcMain.handle('validate-backup', async (event, backupPath) => {
    try {
        return await validateBackupFile(backupPath);
    } catch (error) {
        console.error('Validate backup failed:', error);
        return { success: false, error: error.message };
    }
});

module.exports = {};