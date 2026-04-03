import React from 'react';
import { User } from '../types';

interface HeaderProps {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  currentUser?: User | null;
  onLogout?: () => void;
}

const Header: React.FC<HeaderProps> = ({ isDarkMode, toggleDarkMode, currentUser, onLogout }) => {
  // Use a relative path that works in both dev and production
  const logoPath = './WCCapp.png';

  return (
    <header className={`py-4 px-8 border-b ${isDarkMode ? 'bg-gray-800 border-yellow-700' : 'bg-white border-yellow-200'} fixed top-0 left-0 right-0 z-50`}>
      <div className="flex justify-between items-center">
        {/* Logo on the left */}
        <div className="flex-shrink-0">
          <img 
            src={logoPath}
            alt="WCC Logo" 
            className="w-12 h-12 object-contain"
          />
        </div>
        
        {/* Company name in the center */}
        <div className="text-center absolute left-1/2 transform -translate-x-1/2">
          <h1 className="text-2xl font-bold italic text-yellow-500 bg-gradient-to-r from-blue-900 to-blue-700 px-4 py-1 rounded-lg">
            WHITECAP CONTRACTING COMPANY
          </h1>
          <div className={`h-0.5 w-full mt-1 ${isDarkMode ? 'bg-yellow-600' : 'bg-yellow-400'}`}></div>
        </div>
        
        {/* User controls on the right */}
        <div className="flex items-center space-x-3">
          {currentUser && (
            <div className="flex items-center space-x-2">
              <span className={`text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {currentUser.name}
              </span>
              <button
                onClick={onLogout}
                className={`px-3 py-1 text-sm rounded-lg ${isDarkMode ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-red-500 hover:bg-red-600 text-white'}`}
              >
                Logout
              </button>
            </div>
          )}
          <button
            onClick={toggleDarkMode}
            className={`p-2 rounded-lg ${isDarkMode ? 'bg-gray-700 text-yellow-400' : 'bg-gray-200 text-gray-700'}`}
          >
            {isDarkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;