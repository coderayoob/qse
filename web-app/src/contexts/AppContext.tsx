import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { 
  Staff, 
  CompanyExpense, 
  StaffSalary, 
  PettyCashEntry, 
  Project, 
  Subcontractor, 
  LabourPayment, 
  Purchase, 
  AMCContract, 
  Vendor,
  CashClearanceEntry, // Add CashClearanceEntry import
  Asset // Add Asset import
} from '../types';
import { Leave, LeaveSalary, Shareholder } from '../types/models'; // Import missing types
import { 
  mockStaff, 
  mockCompanyExpenses as mockExpenses, 
  mockSalaries, 
  mockPettyCash, 
  mockProjects, 
  mockVendors
} from '../data/mockData';
// Remove Firebase imports
// // Firebase imports removed for web version

// // Firebase imports removed for web version

// // Firebase imports removed for web version

// // Firebase imports removed for web version


// Add this import for Electron API
import { loadData } from '../utils/electronApi';

// Mock data for other props (can be moved to a central mock data file later)
const mockSubcontractors: Subcontractor[] = [];
const mockLabourPayments: LabourPayment[] = [];
const mockPurchases: Purchase[] = [];
const mockAMCContracts: AMCContract[] = [];
const mockShareholders: Shareholder[] = [];
const mockAssets: Asset[] = [
  {
    id: 'asset-1',
    name: 'Construction Equipment',
    category: 'equipment',
    purchaseDate: '2023-01-15',
    purchaseValue: 50000,
    currentValue: 45000,
    depreciationMethod: 'straight-line',
    depreciationRate: 10,
    usefulLife: 5,
    status: 'active',
    serialNumber: 'EQ-2023-001',
    location: 'Main Warehouse',
    notes: 'Regular maintenance required'
  },
  {
    id: 'asset-2',
    name: 'Company Vehicle',
    category: 'vehicle',
    purchaseDate: '2022-05-20',
    purchaseValue: 35000,
    currentValue: 28000,
    depreciationMethod: 'declining-balance',
    depreciationRate: 20,
    usefulLife: 5,
    status: 'active',
    serialNumber: 'VH-2022-001',
    location: 'Site Office',
    assignedTo: 'John Smith',
    warrantyExpiry: '2025-05-20',
    notes: 'Used for site visits'
  }
];

// Define the shape of the context data
interface AppContextType {
  staffList: Staff[];
  setStaffList: React.Dispatch<React.SetStateAction<Staff[]>>;
  expenses: CompanyExpense[]; // This should be for general company expenses
  setExpenses: React.Dispatch<React.SetStateAction<CompanyExpense[]>>;
  salaries: StaffSalary[];
  setSalaries: React.Dispatch<React.SetStateAction<StaffSalary[]>>;
  pettyCashRecords: PettyCashEntry[];
  setPettyCashRecords: React.Dispatch<React.SetStateAction<PettyCashEntry[]>>;
  cashClearanceRecords: CashClearanceEntry[]; // Add cash clearance records
  setCashClearanceRecords: React.Dispatch<React.SetStateAction<CashClearanceEntry[]>>; // Add setter for cash clearance records
  projects: Project[];
  setProjects: React.Dispatch<React.SetStateAction<Project[]>>;
  subcontractors: Subcontractor[];
  setSubcontractors: React.Dispatch<React.SetStateAction<Subcontractor[]>>;
  labourPayments: LabourPayment[];
  setLabourPayments: React.Dispatch<React.SetStateAction<LabourPayment[]>>;
  purchases: Purchase[];
  setPurchases: React.Dispatch<React.SetStateAction<Purchase[]>>;
  vendors: Vendor[];
  setVendors: React.Dispatch<React.SetStateAction<Vendor[]>>;
  amcContracts: AMCContract[];
  setAmcContracts: React.Dispatch<React.SetStateAction<AMCContract[]>>;
  shareholders: Shareholder[];
  setShareholders: React.Dispatch<React.SetStateAction<Shareholder[]>>;
  leaveRecords: Leave[];
  setLeaveRecords: React.Dispatch<React.SetStateAction<Leave[]>>;
  leaveSalaryRecords: LeaveSalary[];
  setLeaveSalaryRecords: React.Dispatch<React.SetStateAction<LeaveSalary[]>>;
  companyExpenses: CompanyExpense[]; // Keep for backward compatibility but point to the same data
  setCompanyExpenses: React.Dispatch<React.SetStateAction<CompanyExpense[]>>; // Keep for backward compatibility
  assets: Asset[]; // Add assets
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>; // Add setter for assets
  getAllData: () => {
    staffList: Staff[];
    expenses: CompanyExpense[];
    salaries: StaffSalary[];
    pettyCashRecords: PettyCashEntry[];
    cashClearanceRecords: CashClearanceEntry[];
    projects: Project[];
    subcontractors: Subcontractor[];
    labourPayments: LabourPayment[];
    purchases: Purchase[];
    vendors: Vendor[];
    amcContracts: AMCContract[];
    shareholders: Shareholder[];
    leaveRecords: Leave[];
    leaveSalaryRecords: LeaveSalary[];
    companyExpenses: CompanyExpense[];
    assets: Asset[];
    [key: string]: any; // Index signature to allow string indexing
  };
  setAllData: (data: {
    staffList?: Staff[];
    expenses?: CompanyExpense[];
    salaries?: StaffSalary[];
    pettyCashRecords?: PettyCashEntry[];
    cashClearanceRecords?: CashClearanceEntry[];
    projects?: Project[];
    subcontractors?: Subcontractor[];
    labourPayments?: LabourPayment[];
    purchases?: Purchase[];
    vendors?: Vendor[];
    amcContracts?: AMCContract[];
    shareholders?: Shareholder[];
    leaveRecords?: Leave[];
    leaveSalaryRecords?: LeaveSalary[];
    companyExpenses?: CompanyExpense[];
    assets?: Asset[];
  }) => void; // Add setAllData method
  // Remove Firebase related properties
  // isFirebaseLoaded: boolean; // Remove Firebase loading state
  // syncDataToFirebase: () => Promise<void>; // Remove sync function
  reloadDataFromFiles: () => Promise<void>; // Keep reload function
}

// Create the context with a default undefined value
const AppContext = createContext<AppContextType | undefined>(undefined);

// Create a provider component
export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Use the same initial data for both expenses and companyExpenses
  const [expenses, setExpenses] = useState<CompanyExpense[]>(mockExpenses);
  const [companyExpenses, setCompanyExpenses] = useState<CompanyExpense[]>(mockExpenses); // Point to the same data
  
  // Keep them in sync - this is a more robust approach
  useEffect(() => {
    // Only update companyExpenses if it doesn't match expenses
    if (JSON.stringify(companyExpenses) !== JSON.stringify(expenses)) {
      setCompanyExpenses([...expenses]);
    }
  }, [expenses]);

  useEffect(() => {
    // Only update expenses if it doesn't match companyExpenses
    if (JSON.stringify(expenses) !== JSON.stringify(companyExpenses)) {
      setExpenses([...companyExpenses]);
    }
  }, [companyExpenses]);

  const [staffList, setStaffList] = useState<Staff[]>(mockStaff);
  const [salaries, setSalaries] = useState<StaffSalary[]>(mockSalaries);
  const [pettyCashRecords, setPettyCashRecords] = useState<PettyCashEntry[]>(mockPettyCash);
  const [cashClearanceRecords, setCashClearanceRecords] = useState<CashClearanceEntry[]>([]); // Initialize cash clearance records
  const [projects, setProjects] = useState<Project[]>(mockProjects);
  const [subcontractors, setSubcontractors] = useState<Subcontractor[]>(mockSubcontractors);
  const [labourPayments, setLabourPayments] = useState<LabourPayment[]>(mockLabourPayments);
  const [purchases, setPurchases] = useState<Purchase[]>(mockPurchases);
  const [vendors, setVendors] = useState<Vendor[]>(mockVendors);
  const [amcContracts, setAmcContracts] = useState<AMCContract[]>(mockAMCContracts);
  const [shareholders, setShareholders] = useState<Shareholder[]>(mockShareholders);
  const [leaveRecords, setLeaveRecords] = useState<Leave[]>([]);
  const [leaveSalaryRecords, setLeaveSalaryRecords] = useState<LeaveSalary[]>([]);
  const [assets, setAssets] = useState<Asset[]>(mockAssets); // Add assets
  // Remove Firebase state
  // const [isFirebaseLoaded, setIsFirebaseLoaded] = useState(false); // Remove Firebase loading state

  // Load data from files when the app starts
  useEffect(() => {
    const loadDataOnStartup = async () => {
      try {
        if (process.env.NODE_ENV === 'development') {
          console.debug('Loading data from files on startup...');
          console.debug('Checking if running in Electron:', typeof window !== 'undefined' && (window as any).electronAPI);
          if (typeof window !== 'undefined' && (window as any).electronAPI) {
            console.debug('Running in Electron environment');
          } else {
            console.debug('Running in browser environment - Electron API not available');
          }
        }
        await reloadDataFromFiles();
        if (process.env.NODE_ENV === 'development') {
          console.debug('Data loaded successfully on startup');
          console.debug('Staff list after loading:', staffList);
          console.debug('Expenses after loading:', expenses);
        }
      } catch (error) {
        if (process.env.NODE_ENV === 'development') {
          console.debug('Error loading data on startup:', error);
        }
      }
    };

    loadDataOnStartup();
  }, []);

  const getAllData = () => ({
    staffList,
    expenses,
    salaries,
    pettyCashRecords,
    cashClearanceRecords, // Add cash clearance records to getAllData
    projects,
    subcontractors,
    labourPayments,
    purchases,
    vendors,
    amcContracts,
    shareholders,
    leaveRecords,
    leaveSalaryRecords,
    companyExpenses,
    assets, // Add assets to getAllData
  });

  // Add setAllData method to update all context data at once
  const setAllData = (data: Record<string, any>) => {
    if (data.staffList) setStaffList(data.staffList);
    if (data.expenses) setExpenses(data.expenses);
    if (data.salaries) setSalaries(data.salaries);
    if (data.pettyCashRecords) setPettyCashRecords(data.pettyCashRecords);
    if (data.cashClearanceRecords) setCashClearanceRecords(data.cashClearanceRecords); // Add cash clearance records to setAllData
    if (data.projects) setProjects(data.projects);
    if (data.subcontractors) setSubcontractors(data.subcontractors);
    if (data.labourPayments) setLabourPayments(data.labourPayments);
    if (data.purchases) setPurchases(data.purchases);
    if (data.vendors) setVendors(data.vendors);
    if (data.amcContracts) setAmcContracts(data.amcContracts);
    if (data.shareholders) setShareholders(data.shareholders);
    if (data.leaveRecords) setLeaveRecords(data.leaveRecords);
    if (data.leaveSalaryRecords) setLeaveSalaryRecords(data.leaveSalaryRecords);
    if (data.companyExpenses) setCompanyExpenses(data.companyExpenses);
    if (data.assets) setAssets(data.assets); // Add assets to setAllData
  };

  // Function to reload all data from files
  const reloadDataFromFiles = async () => {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.debug('Reloading data from files...');
      }
      
      // First, load projects to get the ID mapping
      let projectIdMapping: Record<string, string> = {};
      
      try {
        if (process.env.NODE_ENV === 'development') {
          console.debug('Attempting to load projects data');
        }
        const projectResult = await webStorage.loadData('projects');
        if (process.env.NODE_ENV === 'development') {
          console.debug('Projects result:', projectResult);
        }
        if (projectResult.success && projectResult.data) {
          if (process.env.NODE_ENV === 'development') {
            console.debug('Loading projects data:', Array.isArray(projectResult.data) ? projectResult.data as Project[] : []);
          }
          const migratedProjects = migrateProjectIds(Array.isArray(projectResult.data) ? projectResult.data as Project[] : []);
          
          // Create mapping from old IDs to new IDs
          projectIdMapping = {};
          const projectsData = Array.isArray(projectResult.data) ? projectResult.data as Project[] : [];
          for (let i = 0; i < projectsData.length && i < migratedProjects.length; i++) {
            if (projectsData[i]?.id !== migratedProjects[i]?.id) {
              projectIdMapping[projectsData[i].id] = migratedProjects[i].id;
            }
          }
          
          if (process.env.NODE_ENV === 'development') {
            console.debug('Project ID mapping:', projectIdMapping);
          }
          setProjects(migratedProjects);
          if (process.env.NODE_ENV === 'development') {
            console.debug(`Loaded ${migratedProjects.length} projects`);
          }
        } else {
          if (process.env.NODE_ENV === 'development') {
            console.debug('No projects data found, using default. Error:', projectResult.error);
          }
          setProjects(mockProjects);
        }
      } catch (error) {
        if (process.env.NODE_ENV === 'development') {
          console.debug('Error loading projects:', error);
        }
        setProjects(mockProjects);
      }
      
      // Load each data type from files and update project ID references
      const loadAndSetData = async (key: string, setter: Function) => {
        try {
          if (process.env.NODE_ENV === 'development') {
            console.debug(`Attempting to load data for ${key}`);
          }
          const result = await webStorage.loadData(key);
          if (process.env.NODE_ENV === 'development') {
            console.debug(`Result for ${key}:`, result);
          }
          if (result.success && result.data) {
            if (process.env.NODE_ENV === 'development') {
              console.debug(`Loading data for ${key}:`, result.data);
            }
            
            // Update project ID references in the data
            const updatedData = updateProjectIdReferences(result.data, projectIdMapping);
            setter(updatedData);
            
            if (process.env.NODE_ENV === 'development') {
              console.debug(`Loaded ${(result.data as any[]).length || Object.keys(result.data || {}).length} items for ${key}`);
            }
          } else {
            if (process.env.NODE_ENV === 'development') {
              console.debug(`No data found for ${key}, using default. Error:`, result.error);
            }
            // Use appropriate default data based on key instead of undefined result.data
            switch (key) {
              case 'staffList':
                setter(mockStaff);
                break;
              case 'vendors':
                setter(mockVendors);
                break;
              case 'projects':
                setter(mockProjects);
                break;
              case 'expenses':
              case 'companyExpenses':
                setter(mockExpenses);
                break;
              case 'salaries':
                setter(mockSalaries);
                break;
              case 'pettyCashRecords':
                setter(mockPettyCash);
                break;
              case 'subcontractors':
                setter(mockSubcontractors);
                break;
              case 'labourPayments':
                setter(mockLabourPayments);
                break;
              case 'purchases':
                setter(mockPurchases);
                break;
              case 'amcContracts':
                setter(mockAMCContracts);
                break;
              case 'shareholders':
                setter(mockShareholders);
                break;
              default:
                setter([]);
                break;
            }
          }
        } catch (error) {
          if (process.env.NODE_ENV === 'development') {
            console.debug(`Error loading ${key}:`, error);
          }
          // Use default data if loading fails
          switch (key) {
            case 'staffList':
              setter(mockStaff);
              break;
            case 'vendors':
              setter(mockVendors);
              break;
            case 'projects':
              setter(mockProjects);
              break;
            case 'expenses':
            case 'companyExpenses':
              setter(mockExpenses);
              break;
            case 'salaries':
              setter(mockSalaries);
              break;
            case 'pettyCashRecords':
              setter(mockPettyCash);
              break;
            case 'subcontractors':
              setter(mockSubcontractors);
              break;
            case 'labourPayments':
              setter(mockLabourPayments);
              break;
            case 'purchases':
              setter(mockPurchases);
              break;
            case 'amcContracts':
              setter(mockAMCContracts);
              break;
            case 'shareholders':
              setter(mockShareholders);
              break;
            case 'assets':
              setter(mockAssets);
              break;
            default:
              setter([]);
              break;
          }
        }
      };
      
      // Reload all data types in the correct order
      // Projects are already loaded above
      await loadAndSetData('staffList', (data: any) => {
        if (process.env.NODE_ENV === 'development') {
          console.debug('Setting staffList data:', data);
        }
        setStaffList(data);
      });
      await loadAndSetData('vendors', setVendors);
      await loadAndSetData('purchases', setPurchases);
      await loadAndSetData('subcontractors', setSubcontractors);
      await loadAndSetData('expenses', (data: any) => {
        if (process.env.NODE_ENV === 'development') {
          console.debug('Setting expenses data:', data);
        }
        setExpenses(data);
      });
      await loadAndSetData('salaries', setSalaries);
      await loadAndSetData('pettyCashRecords', setPettyCashRecords);
      await loadAndSetData('companyExpenses', setCompanyExpenses);
      await loadAndSetData('leaveRecords', setLeaveRecords);
      await loadAndSetData('leaveSalaryRecords', setLeaveSalaryRecords);
      await loadAndSetData('cashClearanceRecords', setCashClearanceRecords);
      await loadAndSetData('amcContracts', setAmcContracts);
      await loadAndSetData('shareholders', setShareholders);
      await loadAndSetData('labourPayments', setLabourPayments); // Add missing labourPayments
      await loadAndSetData('assets', setAssets); // Add assets
      
      if (process.env.NODE_ENV === 'development') {
        console.debug('All data reloaded successfully');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.debug('Error reloading data from files:', error);
      }
      throw error;
    }
  };

  // Function to migrate project IDs from old format to new format
  const migrateProjectIds = (projects: Project[]): Project[] => {
    // Check if any projects use the old ID format
    const hasOldFormat = projects.some(project => 
      project.id.startsWith('PROJ-WCC-') && 
      !project.id.includes('/')
    );
    
    // If no projects use the old format, return as is
    if (!hasOldFormat) {
      return projects;
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.debug('Migrating project IDs from old format to new format');
    }
    
    // For projects with old format, convert them to new format
    // We'll assign sequential numbers starting from the next available number
    let nextNumber = 1;
    
    return projects.map(project => {
      // If project already uses new format, keep it as is
      if (project.id.includes('/')) {
        return project;
      }
      
      // If project uses old format, convert it
      if (project.id.startsWith('PROJ-WCC-')) {
        // Use the project start year instead of current year
        const projectYear = project.startDate ? new Date(project.startDate).getFullYear() : new Date().getFullYear();
        const newId = `PROJ-WCC-${nextNumber.toString().padStart(3, '0')}/${projectYear}`;
        nextNumber++;
        
        // Also update any references to this project ID in related data
        return {
          ...project,
          id: newId
        };
      }
      
      // If project ID doesn't match expected format, keep as is
      return project;
    });
  };
  
  // Function to update project ID references in related data
  const updateProjectIdReferences = (data: any, idMapping: Record<string, string>): any => {
    if (!data) return data;
    
    // If data is an array, process each item
    if (Array.isArray(data)) {
      return data.map(item => updateProjectIdReferences(item, idMapping));
    }
    
    // If data is an object, process its properties
    if (typeof data === 'object') {
      const updatedData = { ...data };
      
      // Update projectId fields
      if (updatedData.projectId && typeof updatedData.projectId === 'string') {
        if (idMapping[updatedData.projectId]) {
          updatedData.projectId = idMapping[updatedData.projectId];
        }
      }
      
      // Update projects array in vendors
      if (updatedData.projects && Array.isArray(updatedData.projects)) {
        updatedData.projects = updatedData.projects.map((projectId: string) => 
          idMapping[projectId] || projectId
        );
      }
      
      // Recursively process nested objects
      Object.keys(updatedData).forEach(key => {
        if (typeof updatedData[key] === 'object' && updatedData[key] !== null) {
          updatedData[key] = updateProjectIdReferences(updatedData[key], idMapping);
        }
      });
      
      return updatedData;
    }
    
    return data;
  };

  // Debugging: Log context values (commented out for production)
  // React.useEffect(() => {
  //   console.log('AppContext values updated:', {
  //     staffList: staffList.length,
  //     salaries: salaries.length,
  //     expenses: expenses.length,
  //     pettyCashRecords: pettyCashRecords.length,
  //     projects: projects.length
  //   });
  // }, [staffList, salaries, expenses, pettyCashRecords, projects]);

  const value = {
    staffList, setStaffList,
    expenses, setExpenses,
    salaries, setSalaries,
    pettyCashRecords, setPettyCashRecords,
    cashClearanceRecords, setCashClearanceRecords, // Add cash clearance records to context value
    projects, setProjects,
    subcontractors, setSubcontractors,
    labourPayments, setLabourPayments,
    purchases, setPurchases,
    vendors, setVendors,
    amcContracts, setAmcContracts,
    shareholders, setShareholders,
    leaveRecords, setLeaveRecords,
    leaveSalaryRecords, setLeaveSalaryRecords,
    companyExpenses, setCompanyExpenses, // Keep for backward compatibility
    assets, setAssets, // Add assets to context value
    getAllData,
    setAllData, // Add setAllData method
    // Remove Firebase properties from context value
    // isFirebaseLoaded, // Remove Firebase loading state from context value
    // syncDataToFirebase, // Remove sync function from context value
    reloadDataFromFiles, // Keep reload function in context value
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

// Create a custom hook to use the context
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};