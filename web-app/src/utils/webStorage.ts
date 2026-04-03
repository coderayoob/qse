// Web Storage API for browser-based data persistence
// This replaces the Electron-based storage system

export interface StorageResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

// Web Storage API Implementation
export const saveData = async (key: string, data: any): Promise<StorageResult> => {
  try {
    const serializedData = JSON.stringify(data);
    localStorage.setItem(key, serializedData);
    return { success: true };
  } catch (error) {
    console.error(`Error saving data for key ${key}:`, error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to save data' };
  }
};

export const loadData = async (key: string): Promise<StorageResult> => {
  try {
    const serializedData = localStorage.getItem(key);
    if (serializedData === null) {
      return { success: true, data: null };
    }
    const data = JSON.parse(serializedData);
    return { success: true, data };
  } catch (error) {
    console.error(`Error loading data for key ${key}:`, error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to load data' };
  }
};

export const deleteData = async (key: string): Promise<StorageResult> => {
  try {
    localStorage.removeItem(key);
    return { success: true };
  } catch (error) {
    console.error(`Error deleting data for key ${key}:`, error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to delete data' };
  }
};

export const clearAllData = async (): Promise<StorageResult> => {
  try {
    localStorage.clear();
    return { success: true };
  } catch (error) {
    console.error('Error clearing all data:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to clear data' };
  }
};

export const getAllKeys = async (): Promise<StorageResult<string[]>> => {
  try {
    const keys = Object.keys(localStorage);
    return { success: true, data: keys };
  } catch (error) {
    console.error('Error getting all keys:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to get keys' };
  }
};

export const backupData = async (): Promise<StorageResult<{ path: string; fileCount: number; size: number }>> => {
  try {
    const allData: Record<string, any> = {};
    const keys = Object.keys(localStorage);
    
    for (const key of keys) {
      const result = await loadData(key);
      if (result.success && result.data !== null) {
        allData[key] = result.data;
      }
    }
    
    const backupData = {
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      data: allData
    };
    
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const filename = `wcc-backup-${new Date().toISOString().split('T')[0]}.json`;
    
    // Trigger download
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    return {
      success: true,
      data: {
        path: filename,
        fileCount: keys.length,
        size: JSON.stringify(backupData).length
      }
    };
  } catch (error) {
    console.error('Error creating backup:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to create backup' };
  }
};

export const restoreData = async (file: File): Promise<StorageResult<{ restoredKeys: number }>> => {
  try {
    const text = await file.text();
    const backupData = JSON.parse(text);
    
    if (!backupData.data || typeof backupData.data !== 'object') {
      throw new Error('Invalid backup file format');
    }
    
    let restoredKeys = 0;
    for (const [key, value] of Object.entries(backupData.data)) {
      const result = await saveData(key, value);
      if (result.success) {
        restoredKeys++;
      }
    }
    
    return { success: true, data: { restoredKeys } };
  } catch (error) {
    console.error('Error restoring data:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to restore data' };
  }
};

export const exportToCSV = async (data: any[], filename: string): Promise<StorageResult<{ path: string }>> => {
  try {
    if (data.length === 0) {
      throw new Error('No data to export');
    }
    
    // Create CSV header from first object keys
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          // Handle values that might contain commas or quotes
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',')
      )
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    // Trigger download
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    return { success: true, data: { path: filename } };
  } catch (error) {
    console.error('Error exporting to CSV:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to export data' };
  }
};

export const printPage = async (): Promise<StorageResult> => {
  try {
    window.print();
    return { success: true };
  } catch (error) {
    console.error('Error printing page:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to print page' };
  }
};

export const showMessageBox = async (options: {
  type: 'info' | 'error' | 'warning' | 'question';
  title: string;
  message: string;
  detail?: string;
  buttons?: string[];
}): Promise<StorageResult<{ response: number }>> => {
  try {
    // For web, we'll use browser dialogs
    let result: boolean;
    if (options.type === 'error' || options.type === 'warning') {
      result = confirm(`${options.title}\n\n${options.message}${options.detail ? `\n\n${options.detail}` : ''}`);
    } else {
      result = confirm(`${options.title}\n\n${options.message}${options.detail ? `\n\n${options.detail}` : ''}`);
    }
    
    return { success: true, data: { response: result ? 0 : 1 } };
  } catch (error) {
    console.error('Error showing message box:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to show message' };
  }
};

export const getFileFromUser = async (accept = '.json'): Promise<StorageResult<File>> => {
  try {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept;
      input.onchange = (event) => {
        const file = (event.target as HTMLInputElement).files?.[0];
        if (file) {
          resolve({ success: true, data: file });
        } else {
          resolve({ success: false, error: 'No file selected' });
        }
      };
      input.click();
    });
  } catch (error) {
    console.error('Error getting file from user:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to select file' };
  }
};