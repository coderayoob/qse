const { app } = require('electron');

// Check if we're in development mode
const isDev = !app.isPackaged;

// Create a conditional logger that only logs in development
const log = (...args) => {
    if (isDev) {
        console.log(...args);
    }
};

// Create a conditional warning logger
const warn = (...args) => {
    if (isDev) {
        console.warn(...args);
    }
};

// Create a conditional error logger (always log errors)
const error = (...args) => {
    console.error(...args);
};

module.exports = {
    log,
    warn,
    error,
    isDev
};