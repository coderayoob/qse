// Firebase configuration flags
export const FIREBASE_CONFIG = {
  // Enable or disable Firebase integration
  ENABLED: false, // Set to false to disable Firebase
  
  // Enable or disable Firebase authentication
  ENABLE_AUTH: false,
  
  // Enable or disable Firestore integration
  ENABLE_FIRESTORE: false,
  
  // Enable or disable Storage integration
  ENABLE_STORAGE: false,
  
  // Show Firebase error notifications
  SHOW_ERROR_NOTIFICATIONS: false,
  
  // Fallback to local data when Firebase fails
  FALLBACK_TO_LOCAL_DATA: true,
  
  // Log Firebase debug information
  DEBUG: false
};

export default FIREBASE_CONFIG;