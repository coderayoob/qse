import React from 'react';
import { User } from '../types';

interface HeaderProps {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  currentUser?: User | null;
  onLogout?: () => void;
  onMenuToggle?: () => void;
}

const Header: React.FC<HeaderProps> = ({ isDarkMode, toggleDarkMode, currentUser, onLogout, onMenuToggle }) => {
  const logoPath = '/images/BA.png';

  return (
    <header className={`py-3 px-3 sm:px-6 border-b fixed top-0 left-0 right-0 z-50 backdrop-blur-md ${
      isDarkMode
        ? 'border-cyan-700/60 bg-gradient-to-r from-slate-900 via-blue-900 to-cyan-900'
        : 'border-cyan-200/80 bg-gradient-to-r from-cyan-50 via-blue-50 to-indigo-100'
    }`}>
      <div className="flex justify-between items-center gap-2">
        <div className="lg:hidden">
          <button
            onClick={onMenuToggle}
            className={`px-3 py-2 rounded-lg text-sm font-medium border ${
              isDarkMode
                ? 'bg-slate-800/70 border-cyan-700/60 text-cyan-100'
                : 'bg-white/70 border-cyan-200 text-blue-900'
            }`}
            aria-label="Toggle menu"
          >
            Menu
          </button>
        </div>

        <div className="flex-shrink-0">
          <img
            src={logoPath}
            alt="Quick Safety Logo"
            className="w-10 h-10 sm:w-12 sm:h-12 object-contain"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (target.src.includes('BA.png')) {
                target.src = '/images/BA%20Logo%20bg.png';
              } else if (target.src.includes('BA%20Logo%20bg.png')) {
                target.src = '/images/blue_arrow_icon_square.png';
              }
            }}
          />
        </div>

        <div className="text-center absolute left-1/2 transform -translate-x-1/2 hidden md:block">
          <h1 className={`text-lg lg:text-2xl font-extrabold tracking-wide px-4 lg:px-5 py-1.5 rounded-xl whitespace-nowrap border ${
            isDarkMode
              ? 'text-cyan-100 border-cyan-500/40 bg-slate-900/40'
              : 'text-blue-900 border-cyan-300/60 bg-white/70'
          }`}>
            Quick Safety Est.
          </h1>
          <div className={`h-0.5 w-full mt-1 ${isDarkMode ? 'bg-cyan-400/80' : 'bg-blue-400/80'}`}></div>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-3">
          {currentUser && (
            <div className="hidden sm:flex items-center space-x-2">
              <span className={`text-sm font-medium truncate max-w-40 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {currentUser.name}
              </span>
              <button
                onClick={onLogout}
                className={`px-3 py-1 text-sm rounded-lg ${
                  isDarkMode
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-red-500 hover:bg-red-600 text-white'
                }`}
              >
                Logout
              </button>
            </div>
          )}
          <button
            onClick={toggleDarkMode}
            className={`px-3 py-2 rounded-lg text-sm border ${
              isDarkMode
                ? 'bg-slate-800/70 border-cyan-700/60 text-cyan-200'
                : 'bg-white/70 border-cyan-200 text-blue-900'
            }`}
          >
            {isDarkMode ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;

