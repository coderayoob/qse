// components/Sidebar.tsx
import React, { useState } from 'react';
import { 
    BarChart3, 
    Building, 
    Users, 
    FileText, 
    Calculator,
    Clock3,
    ChevronDown,
    ChevronRight,
    User,
    LogOut,
    Wallet,
    Box
} from 'lucide-react';
import { canAccessPage } from '../utils/pageAccess';

interface SidebarProps {
    activePage: string;
    setActivePage: (page: string) => void;
    isDarkMode?: boolean;
    isSidebarOpen?: boolean;
    currentUser?: {
        name: string;
        username: string;
        role: string;
    } | null;
    onLogout?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
    activePage, 
    setActivePage, 
    isDarkMode = false, 
    isSidebarOpen = true,
    currentUser = null,
    onLogout 
}) => {
    const [isProjectsExpanded, setIsProjectsExpanded] = useState(true);
    const [isFinanceExpanded, setIsFinanceExpanded] = useState(true);
    const role = currentUser?.role || 'user';

    // Project sub-items
    const projectItems = [
        { name: 'Projects', page: 'projects', icon: Building },
        { name: 'AMC', page: 'amc', icon: FileText },
        { name: 'Subcontractors', page: 'subcontractors', icon: Users },
        { name: 'Labour Payments', page: 'labour-payments', icon: Users },
        { name: 'Purchase', page: 'purchases', icon: FileText },
        { name: 'Vendors', page: 'vendors', icon: Users }
    ];
    const visibleProjectItems = projectItems.filter((item) => canAccessPage(role, item.page));

    // Finance sub-items
    const financeItems = [
        { name: 'Company Expenses', page: 'company-expenses', icon: FileText },
        { name: 'General Expenses', page: 'general-expenses', icon: FileText },
        { name: 'Invoices', page: 'invoices', icon: FileText },
        { name: 'Purchase Orders', page: 'purchase-orders', icon: FileText },
        { name: 'Assets', page: 'assets', icon: Box },
        { name: 'Cash Management', page: 'cash-management', icon: Wallet },
        { name: 'Timesheets', page: 'timesheets', icon: Clock3 },
        { name: 'Staff Management', page: 'staff-management', icon: Users },
        { name: 'Shareholders', page: 'shareholders', icon: Users },
        { name: 'VAT Reports', page: 'vat-reports', icon: Calculator }
    ];
    const visibleFinanceItems = financeItems.filter((item) => canAccessPage(role, item.page));

    return (
        <div className={`h-full overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'} border-r transition-all duration-300 ${
            isDarkMode ? 'border-gray-700/50' : 'border-gray-200/50'
        } flex flex-col`}>
            {/* Logo and App Name */}
            <div className={`p-4 border-b ${
                isDarkMode ? 'border-gray-700/50' : 'border-gray-200/50'
            }`}>
                <div className="flex items-center space-x-3">
                    <img 
                        src="/images/BA.png" 
                        alt="Quick Safety Logo" 
                        className="w-8 h-8 object-contain"
                        onError={(e) => {
                            if (process.env.NODE_ENV === 'development') {
                                console.error('Failed to load sidebar logo image:', (e.target as HTMLImageElement).src);
                            }
                            // Fallback chain: BA.png -> BA Logo bg.png -> blue_arrow_icon_square.png
                            const target = e.target as HTMLImageElement;
                            if (target.src.includes('BA.png')) {
                                if (process.env.NODE_ENV === 'development') {
                                    console.log('Trying fallback to BA Logo bg.png');
                                }
                                target.src = '/images/BA%20Logo%20bg.png';
                            } else if (target.src.includes('BA%20Logo%20bg.png')) {
                                if (process.env.NODE_ENV === 'development') {
                                    console.log('Trying fallback to blue_arrow_icon_square.png');
                                }
                                target.src = '/images/blue_arrow_icon_square.png';
                            } else {
                                if (process.env.NODE_ENV === 'development') {
                                    console.log('All fallbacks failed');
                                }
                            }
                        }}
                    />
                    {isSidebarOpen && (
                        <h1 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                            Quick Safety Est.
                        </h1>
                    )}
                </div>
                {isSidebarOpen && (
                    <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        Construction Management
                    </p>
                )}
            </div>
            
            {/* User Profile Section */}
            {currentUser && isSidebarOpen && (
                <div className={`p-4 border-b ${
                    isDarkMode ? 'border-gray-700/50' : 'border-gray-200/50'
                }`}>
                    <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center">
                                <User size={20} className="text-white" />
                            </div>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium truncate ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                {currentUser.name}
                            </p>
                            <p className={`text-xs truncate ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                {currentUser.username} | {currentUser.role}
                            </p>
                        </div>
                        <button
                            onClick={onLogout}
                            className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors ${
                                isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'
                            }`}
                            title="Logout"
                        >
                            <LogOut size={16} />
                        </button>
                    </div>
                </div>
            )}
            
            <nav className="p-4 flex-1">
                <ul className="space-y-1">
                    {/* Dashboard */}
                    {canAccessPage(role, 'dashboard') && (
                    <li>
                        <button
                            onClick={() => setActivePage('dashboard')}
                            className={`w-full flex items-center px-4 py-3 rounded-lg transition-all duration-200 ${
                                activePage === 'dashboard'
                                    ? isDarkMode
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-blue-500 text-white'
                                    : isDarkMode
                                        ? 'text-gray-300 hover:bg-gray-700'
                                        : 'text-gray-700 hover:bg-gray-100'
                            }`}
                        >
                            <BarChart3 size={20} className="mr-3" />
                            {isSidebarOpen && <span>Dashboard</span>}
                        </button>
                    </li>
                    )}

                    {/* Projects Category */}
                    {visibleProjectItems.length > 0 && (
                    <li className="mt-4">
                        <button
                            onClick={() => setIsProjectsExpanded(!isProjectsExpanded)}
                            className={`w-full flex items-center justify-between px-4 py-2 rounded-lg transition-all duration-200 ${
                                isDarkMode
                                    ? 'text-gray-300 hover:bg-gray-700'
                                    : 'text-gray-700 hover:bg-gray-100'
                            }`}
                        >
                            <div className="flex items-center">
                                <Building size={20} className="mr-3" />
                                {isSidebarOpen && <span className="font-medium">Projects</span>}
                            </div>
                            {isSidebarOpen && (
                                isProjectsExpanded ? 
                                    <ChevronDown size={16} /> : 
                                    <ChevronRight size={16} />
                            )}
                        </button>
                        
                        {isProjectsExpanded && isSidebarOpen && (
                            <ul className="mt-1 space-y-1 ml-4">
                                {visibleProjectItems.map((item) => (
                                    <li key={item.name}>
                                        <button
                                            onClick={() => setActivePage(item.page)}
                                            className={`w-full flex items-center px-4 py-2 rounded-lg transition-all duration-200 text-sm ${
                                                activePage === item.page
                                                    ? isDarkMode
                                                        ? 'bg-blue-600 text-white'
                                                        : 'bg-blue-500 text-white'
                                                    : isDarkMode
                                                        ? 'text-gray-300 hover:bg-gray-700'
                                                        : 'text-gray-700 hover:bg-gray-100'
                                            }`}
                                        >
                                            <item.icon size={16} className="mr-3" />
                                            <span>{item.name}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </li>
                    )}

                    {/* Finance Category */}
                    {visibleFinanceItems.length > 0 && (
                    <li className="mt-4">
                        <button
                            onClick={() => setIsFinanceExpanded(!isFinanceExpanded)}
                            className={`w-full flex items-center justify-between px-4 py-2 rounded-lg transition-all duration-200 ${
                                isDarkMode
                                    ? 'text-gray-300 hover:bg-gray-700'
                                    : 'text-gray-700 hover:bg-gray-100'
                            }`}
                        >
                            <div className="flex items-center">
                                <Calculator size={20} className="mr-3" />
                                {isSidebarOpen && <span className="font-medium">Finance</span>}
                            </div>
                            {isSidebarOpen && (
                                isFinanceExpanded ? 
                                    <ChevronDown size={16} /> : 
                                    <ChevronRight size={16} />
                            )}
                        </button>
                        
                        {isFinanceExpanded && isSidebarOpen && (
                            <ul className="mt-1 space-y-1 ml-4">
                                {visibleFinanceItems.map((item) => (
                                    <li key={item.name}>
                                        <button
                                            onClick={() => setActivePage(item.page)}
                                            className={`w-full flex items-center px-4 py-2 rounded-lg transition-all duration-200 text-sm ${
                                                activePage === item.page
                                                    ? isDarkMode
                                                        ? 'bg-blue-600 text-white'
                                                        : 'bg-blue-500 text-white'
                                                    : isDarkMode
                                                        ? 'text-gray-300 hover:bg-gray-700'
                                                        : 'text-gray-700 hover:bg-gray-100'
                                            }`}
                                        >
                                            <item.icon size={16} className="mr-3" />
                                            <span>{item.name}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </li>
                    )}

                    {/* Admin Section */}
                    {canAccessPage(role, 'user-management') ? (
                        <>
                            <li className="mt-4">
                                <button
                                    onClick={() => setActivePage('user-management')}
                                    className={`w-full flex items-center px-4 py-3 rounded-lg transition-all duration-200 ${
                                        activePage === 'user-management'
                                            ? isDarkMode
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-blue-500 text-white'
                                            : isDarkMode
                                                ? 'text-gray-300 hover:bg-gray-700'
                                                : 'text-gray-700 hover:bg-gray-100'
                                    }`}
                                >
                                    <Users size={20} className="mr-3" />
                                    {isSidebarOpen && <span className="font-medium">User Management</span>}
                                </button>
                            </li>
                            {canAccessPage(role, 'activity-log') && (
                                <li>
                                    <button
                                        onClick={() => setActivePage('activity-log')}
                                        className={`w-full flex items-center px-4 py-3 rounded-lg transition-all duration-200 ${
                                            activePage === 'activity-log'
                                                ? isDarkMode
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-blue-500 text-white'
                                                : isDarkMode
                                                    ? 'text-gray-300 hover:bg-gray-700'
                                                    : 'text-gray-700 hover:bg-gray-100'
                                        }`}
                                    >
                                        <FileText size={20} className="mr-3" />
                                        {isSidebarOpen && <span className="font-medium">Activity Log</span>}
                                    </button>
                                </li>
                            )}
                        </>
                    ) : null}

                </ul>
            </nav>
        </div>
    );
};

export default Sidebar;

