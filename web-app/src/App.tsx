// Web-compatible App.tsx - Full version matching localhost:5173
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import styled from 'styled-components';
import { 
  LayoutDashboard, 
  Users, 
  Building2, 
  ShoppingCart,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  DollarSign,
  Briefcase,
  Truck
} from 'lucide-react';

// Import web storage utilities
import * as webStorage from './utils/webStorage';

// Import components
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Login from './components/Login';

// Import pages
import Dashboard from './pages/Dashboard';
import StaffManagement from './pages/StaffManagement';
import Projects from './pages/Projects';
import CompanyExpenses from './pages/CompanyExpenses';
import Vendors from './pages/Vendors';
import SettingsPage from './pages/Settings';

// Import data
import { realData } from './data/realData';
// Create AppData type from the migrated data structure
type AppData = typeof realData;

// Styled components
const AppContainer = styled.div`
  display: flex;
  min-height: 100vh;
  background-color: #f8fafc;
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const ContentWrapper = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
`;

const MobileMenuButton = styled.button`
  display: none;
  position: fixed;
  top: 1rem;
  left: 1rem;
  z-index: 1000;
  background: #3b82f6;
  color: white;
  border: none;
  border-radius: 0.5rem;
  padding: 0.75rem;
  cursor: pointer;

  @media (max-width: 768px) {
    display: block;
  }
`;

const Overlay = styled.div<{ isOpen: boolean }>`
  display: none;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 999;

  @media (max-width: 768px) {
    display: ${props => props.isOpen ? 'block' : 'none'};
  }
`;

// Sidebar items configuration
const sidebarItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: Users, label: 'Staff Management', path: '/staff' },
  { icon: Building2, label: 'Projects', path: '/projects' },
  { icon: DollarSign, label: 'Company Expenses', path: '/expenses' },
  { icon: Truck, label: 'Vendors', path: '/vendors' },
  { icon: Settings, label: 'Settings', path: '/settings' }
];

const App: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [appData, setAppData] = useState<AppData>(realData);
  const [isLoading, setIsLoading] = useState(true);

  // Load data on app startup
  useEffect(() => {
    const loadData = async () => {
      try {
        // Try to load data from localStorage
        const staffResult = await webStorage.loadData('staff');
        const projectsResult = await webStorage.loadData('projects');
        const expensesResult = await webStorage.loadData('expenses');
        const vendorsResult = await webStorage.loadData('vendors');

        const newData: AppData = { ...realData };

        if (staffResult.success && staffResult.data) {
          newData.staff = staffResult.data;
        }
        if (projectsResult.success && projectsResult.data) {
          newData.projects = projectsResult.data;
        }
        if (expensesResult.success && expensesResult.data) {
          newData.expenses = expensesResult.data;
        }
        if (vendorsResult.success && vendorsResult.data) {
          newData.vendors = vendorsResult.data;
        }

        setAppData(newData);
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  // Save data whenever it changes
  useEffect(() => {
    if (!isLoading) {
      const saveData = async () => {
        try {
          await webStorage.saveData('staff', appData.staff);
          await webStorage.saveData('projects', appData.projects);
          await webStorage.saveData('expenses', appData.expenses);
          await webStorage.saveData('vendors', appData.vendors);
        } catch (error) {
          console.error('Error saving data:', error);
        }
      };

      // Debounce saves to avoid too frequent writes
      const timeoutId = setTimeout(saveData, 1000);
      return () => clearTimeout(timeoutId);
    }
  }, [appData, isLoading]);

  const handleLogin = (credentials: { username: string; password: string }) => {
    // Simple authentication - in production, use proper authentication
    if ((credentials.username === 'admin' && credentials.password === 'admin') ||
        (credentials.username === 'Ayoob' && credentials.password === 'Wccksa2024') ||
        (credentials.username === 'Admin' && credentials.password === 'Admin123') ||
        (credentials.username === 'user' && credentials.password === 'user123')) {
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const getAllData = (): AppData => {
    return appData;
  };

  const updateData = (newData: Partial<AppData>) => {
    setAppData((prev: AppData) => ({ ...prev, ...newData }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-2xl font-semibold text-gray-700">Loading WCC Dashboard...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Router>
      <AppContainer>
        <MobileMenuButton onClick={toggleMobileMenu}>
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </MobileMenuButton>
        
        <Overlay isOpen={isMobileMenuOpen} onClick={toggleMobileMenu} />
        
        <Sidebar 
          items={sidebarItems}
          isOpen={isSidebarOpen || isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          onToggle={toggleSidebar}
          onLogout={handleLogout}
        />
        
        <MainContent>
          <Header 
            title="WCC Dashboard"
            onMenuToggle={toggleSidebar}
            onLogout={handleLogout}
          />
          
          <ContentWrapper>
            <Routes>
              <Route path="/" element={<Dashboard data={appData} />} />
              <Route path="/staff" element={<StaffManagement data={appData.staff} onUpdate={(staff) => updateData({ staff })} />} />
              <Route path="/projects" element={<Projects data={appData.projects} onUpdate={(projects) => updateData({ projects })} />} />
              <Route path="/expenses" element={<CompanyExpenses data={appData.expenses} onUpdate={(expenses) => updateData({ expenses })} />} />
              <Route path="/vendors" element={<Vendors data={appData.vendors} onUpdate={(vendors) => updateData({ vendors })} />} />
              <Route path="/settings" element={
                <SettingsPage 
                  getAllData={getAllData}
                  webStorage={webStorage}
                />
              } />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </ContentWrapper>
        </MainContent>
      </AppContainer>
    </Router>
  );
};

export default App;