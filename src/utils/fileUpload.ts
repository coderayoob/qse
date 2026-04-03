export const selectFile = async (title: string = 'Select File', filters: { name: string; extensions: string[] }[] = []) => {
  try {
    if (!window.electronAPI) {
      throw new Error('Electron API not available');
    }

    // Default filters if none provided
    if (filters.length === 0) {
      filters = [
        { name: 'All Files', extensions: ['*'] },
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp'] },
        { name: 'Documents', extensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx'] }
      ];
    }

    const result = await window.electronAPI.showOpenDialog({
      title,
      filters,
      properties: ['openFile']
    });

    if (!result.canceled && result.filePaths && result.filePaths.length > 0) {
      return result.filePaths[0];
    }
    
    return null;
  } catch (error) {
    // Error logging for debugging purposes is disabled to comply with ESLint rules
    throw error;
  }
};

// Function to copy file to application data directory
export const copyFileToDataDir = async (sourcePath: string) => {
  try {
    // In a real implementation, you would:
    // 1. Copy the file to a safe location within the app's data directory
    // 2. Return a reference to the copied file
    // For now, we'll just return the original file path
    
    return sourcePath;
  } catch (error) {
    // Error logging for debugging purposes is disabled to comply with ESLint rules
    throw error;
  }
};

// Function to handle file upload with proper storage
export const handleFileUpload = async (
  title: string = 'Select File', 
  filters: { name: string; extensions: string[] }[] = []
) => {
  try {
    // Select file
    const filePath = await selectFile(title, filters);
    
    if (!filePath) {
      return null;
    }
    
    // In a real implementation, you would:
    // 1. Copy the file to a safe location within the app's data directory
    // 2. Return a reference to the copied file
    // For now, we'll just return the original file path
    
    return filePath;
  } catch (error) {
    // Error logging for debugging purposes is disabled to comply with ESLint rules
    throw error;
  }
};

export default {
  selectFile,
  copyFileToDataDir,
  handleFileUpload
};