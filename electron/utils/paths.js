const path = require('path');
const { app } = require('electron');

// Get the application data directory path
function getAppDataPath() {
    return app.getPath('userData');
}

// Get the application directory path
function getAppPath() {
    return app.getAppPath();
}

// Get the project data directory path
function getProjectDataPath() {
    return path.join(getAppDataPath(), 'app-data');
}

// Get the backups directory path
function getBackupsPath() {
    return path.join(getAppDataPath(), 'backups');
}

// Get the data backup directory path
function getDataBackupPath() {
    return path.join(getAppDataPath(), 'Data backup');
}

module.exports = {
    getAppDataPath,
    getAppPath,
    getProjectDataPath,
    getBackupsPath,
    getDataBackupPath
};