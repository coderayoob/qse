import React, { useState, useEffect } from 'react';
import { useAppContext } from '../contexts/AppContext';

interface SettingsProps {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

const Settings: React.FC<SettingsProps> = ({ isDarkMode, toggleDarkMode }) => {
  const [backupFiles, setBackupFiles] = useState<string[]>([]);
  const [selectedBackup, setSelectedBackup] = useState<string>('');
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const { reloadDataFromFiles, getAllData } = useAppContext();
  const [dataPath, setDataPath] = useState<string>('');

  // Load backup files and data path on component mount
  useEffect(() => {
    const loadBackupFiles = async () => {
      try {
        // Check if Electron API is available
        if (!window.electronAPI) {
          // Log using a development-only logger
          if (process.env.NODE_ENV === 'development') {
            
          }
          setRestoreMessage({ type: 'error', text: 'Electron API not available. Some features may not work.' });
          return;
        }

        // Get the data path from Electron
        // const path = await // Electron API removed for web version
        setDataPath('./data');
        
        // const result = await // Electron API removed for web version
        const files: string[] = []; // No backup files available in web version
        setBackupFiles(files);
        
        // Set the most recent backup as default selection
        if (files.length > 0) {
          setSelectedBackup(files[0]);
        }
      } catch (error) {
        // Log using a development-only logger
        if (process.env.NODE_ENV === 'development') {
          console.error('Error loading backup files:', error);
        }
        setRestoreMessage({ type: 'error', text: `Error loading backup files: ${error instanceof Error ? error.message : 'Unknown error'}` });
      }
    };

    loadBackupFiles();
  }, []);

  const handleRestore = async () => {
    if (!selectedBackup) {
      setRestoreMessage({ type: 'error', text: 'Please select a backup file to restore.' });
      return;
    }

    setIsRestoring(true);
    setRestoreMessage(null);

    try {
      // Log using a development-only logger
      if (process.env.NODE_ENV === 'development') {
        console.log('Starting restore process for:', selectedBackup);
      }
      
      // Check if Electron API is available
      if (!window.electronAPI) {
        throw new Error('Electron API not available');
      }
      
      // await // Electron API removed for web version
      // Log using a development-only logger
      if (process.env.NODE_ENV === 'development') {
        console.log('Restore completed, reloading data...');
      }
      
      // Reload data in the app context
      await reloadDataFromFiles();
      // Log using a development-only logger
      if (process.env.NODE_ENV === 'development') {
        console.log('Data reload completed');
      }
      
      // Force a refresh of the entire application by triggering a custom event
      window.dispatchEvent(new CustomEvent('data-restored'));
      
      // Show success message
      setRestoreMessage({ type: 'success', text: 'Data restored successfully! The application has been updated with the restored data.' });
    } catch (error) {
      // Log using a development-only logger
      if (process.env.NODE_ENV === 'development') {
        console.error('Restore error:', error);
      }
      setRestoreMessage({ type: 'error', text: `Failed to restore data: ${error instanceof Error ? error.message : 'Unknown error'}` });
    } finally {
      setIsRestoring(false);
    }
  };

  const handleOpenDataDirectory = async () => {
    try {
      // Check if Electron API is available
      if (!window.electronAPI) {
        setRestoreMessage({ type: 'error', text: 'Electron API not available. Cannot open data directory.' });
        return;
      }

      setRestoreMessage({ type: 'success', text: 'Opening data directory...' });
      // const result = await // Electron API removed for web version
      const result = { success: false, error: 'Electron API not available in web version', path: '' };
      if (result?.success) {
        setRestoreMessage({ type: 'success', text: 'Data directory opened successfully.' });
      } else {
        setRestoreMessage({ type: 'error', text: `Failed to open data directory: ${result?.error || 'Unknown error'}` });
      }
    } catch (error) {
      // Log using a development-only logger
      if (process.env.NODE_ENV === 'development') {
        console.error('Error opening data directory:', error);
      }
      setRestoreMessage({ type: 'error', text: `Failed to open data directory: ${error instanceof Error ? error.message : 'Unknown error'}` });
    }
  };

  const handleSaveCurrentData = async () => {
    try {
      // Check if Electron API is available
      if (!window.electronAPI) {
        setRestoreMessage({ type: 'error', text: 'Electron API not available. Cannot save data.' });
        return;
      }

      const allData = getAllData();
      const defaultFilename = `wcc-data-${new Date().toISOString().split('T')[0]}.json`;
      
      setRestoreMessage({ type: 'success', text: 'Opening save dialog...' });
      // const result = await // Electron API removed for web version
      const result = { success: false, error: 'Electron API not available in web version', path: '' };
      
      if (result?.success) {
        setRestoreMessage({ type: 'success', text: `Data saved successfully to: ${result.path}` });
      } else {
        setRestoreMessage({ type: 'error', text: `Failed to save data: ${result?.error || 'Unknown error'}` });
      }
    } catch (error) {
      // Log using a development-only logger
      if (process.env.NODE_ENV === 'development') {
        console.error('Error saving data:', error);
      }
      setRestoreMessage({ type: 'error', text: `Failed to save data: ${error instanceof Error ? error.message : 'Unknown error'}` });
    }
  };

  const handleOpenDataFile = async () => {
    try {
      // Check if Electron API is available
      if (!window.electronAPI) {
        setRestoreMessage({ type: 'error', text: 'Electron API not available. Cannot open data file.' });
        return;
      }

      setRestoreMessage({ type: 'success', text: 'Opening file dialog...' });
      // const result = await // Electron API removed for web version
      const result = { success: false, error: 'Electron API not available in web version', path: '' };
      
      if (result?.success) {
        setRestoreMessage({ type: 'success', text: `Data file opened successfully: ${result.path}` });
      } else {
        setRestoreMessage({ type: 'error', text: `Failed to open data file: ${result?.error || 'Save dialog cancelled'}` });
      }
    } catch (error) {
      // Log using a development-only logger
      if (process.env.NODE_ENV === 'development') {
        console.error('Error opening data file:', error);
      }
      setRestoreMessage({ type: 'error', text: `Failed to open data file: ${error instanceof Error ? error.message : 'Unknown error'}` });
    }
  };

  const formatDate = (filePath: string): string => {
    // Extract date from filename like "wcc-data-2025-10-30.json"
    const match = filePath.match(/wcc-data-(\d{4}-\d{2}-\d{2})/);
    if (match) {
      const dateStr = match[1];
      const [year, month, day] = dateStr.split('-');
      return `${day}/${month}/${year}`;
    }
    return filePath;
  };

  return (
    <div className={`p-6 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
      <h1 className="text-2xl font-bold mb-4">Settings</h1>
      
      <div className="mb-6">
        <label className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={isDarkMode}
            onChange={toggleDarkMode}
            className="mr-2"
          />
          <span>Dark Mode</span>
        </label>
      </div>
      
      <div className={`p-4 rounded-lg mb-6 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
        <h2 className="text-xl font-semibold mb-4">Data Management</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <button
            onClick={handleOpenDataDirectory}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded"
          >
            Open Data Directory
          </button>
          
          <button
            onClick={handleSaveCurrentData}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded"
          >
            Save Current Data
          </button>
          
          <button
            onClick={handleOpenDataFile}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded"
          >
            Open Data File
          </button>
        </div>
        
        {dataPath && (
          <div className={`mt-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            <p><strong>Data Path:</strong> {dataPath}</p>
          </div>
        )}
      </div>
      
      <div className={`p-4 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
        <h2 className="text-xl font-semibold mb-4">Data Restoration</h2>
        
        <div className="mb-4">
          <label className={`block mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
            Select Backup File:
          </label>
          <select
            value={selectedBackup}
            onChange={(e) => setSelectedBackup(e.target.value)}
            disabled={isRestoring}
            className={`w-full p-2 rounded border ${
              isDarkMode 
                ? 'bg-gray-600 border-gray-500 text-white' 
                : 'bg-white border-gray-300 text-gray-900'
            }`}
          >
            <option value="">Select a backup file...</option>
            {backupFiles.map((file) => (
              <option key={file} value={file}>
                {formatDate(file)}
              </option>
            ))}
          </select>
        </div>
        
        <button
          onClick={handleRestore}
          disabled={isRestoring || !selectedBackup}
          className={`px-4 py-2 rounded ${
            isRestoring || !selectedBackup
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          {isRestoring ? 'Restoring...' : 'Restore Data'}
        </button>
        
        {restoreMessage && (
          <div
            className={`mt-4 p-3 rounded ${
              restoreMessage.type === 'success'
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {restoreMessage.text}
          </div>
        )}
        
        <div className={`mt-4 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
          <p>
            <strong>Note:</strong> Restoring data will replace all current data with the data from the selected backup file.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Settings;