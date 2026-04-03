// Window type declarations for web app
export interface Window {
  electronAPI?: any;
}

// Extend the global Window interface
declare global {
  interface Window {
    electronAPI?: any;
  }
}