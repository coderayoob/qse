import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Building } from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import { Project, Variation, PaymentReceipt } from '../types';
import { formatCurrency } from '../utils/currency';
import { ProjectDetail } from '../components/ProjectDetail';

// Add this interface for the project form
interface ProjectFormData {
  id?: string;
  name: string;
  clientId: string;
  startDate: string;
  endDate: string;
  budget: number;
  status: Project['status'];
  description: string;
  includeVAT: boolean;
}

// Status badge utility functions
const getStatusBadgeClass = (status: Project['status']) => {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800';
    case 'completed':
      return 'bg-blue-100 text-blue-800';
    case 'on-hold':
      return 'bg-yellow-100 text-yellow-800';
    case 'planning':
      return 'bg-purple-100 text-purple-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getStatusText = (status: Project['status']) => {
  switch (status) {
    case 'active':
      return 'Active';
    case 'completed':
      return 'Completed';
    case 'on-hold':
      return 'On Hold';
    case 'planning':
      return 'Planning';
    default:
      return status;
  }
};

// Calculate project totals utility function
const calculateProjectTotals = (
  project: Project
) => {
  // Calculate approved variations (both positive and negative)
  const approvedVariations = project.variations
    .filter(v => v.status === 'approved')
    .reduce((sum, variation) => {
      if (variation.type === 'additional') {
        return sum + variation.amount;
      } else if (variation.type === 'reduction') {
        return sum - variation.amount;
      }
      return sum;
    }, 0);

  // Calculate total budget including all approved variations (positive and negative)
  // This ensures negative variations are subtracted from the project value
  const totalBudget = project.budget + approvedVariations;

  // Calculate total received payments (excluding variation payments)
  const projectPayments = project.paymentReceipts.filter(receipt => !receipt.description.includes('[VARIATION]'));
  const totalReceived = projectPayments.reduce((sum, payment) => sum + payment.amount, 0);

  return {
    totalBudget,
    totalReceived,
    approvedVariations
  };
};

// Utility functions for ProjectDetail component
const calculateTotalBudgetWithVariations = (project: Project): number => {
  const approvedVariations = project.variations
    .filter(v => v.status === 'approved')
    .reduce((sum, variation) => {
      if (variation.type === 'additional') {
        return sum + variation.amount;
      } else if (variation.type === 'reduction') {
        return sum - variation.amount;
      }
      return sum;
    }, 0);
  // Include both positive and negative variations in the total project value
  return project.budget + approvedVariations;
};

// Generate next project ID in format PROJ-WCC-XXX/YYYY
const generateNextProjectId = (projects: Project[], startDate: string): string => {
  // Use the year from the project start date instead of current year
  const projectYear = new Date(startDate).getFullYear();
  
  if (projects.length === 0) {
    return `PROJ-WCC-001/${projectYear}`;
  }
  
  // Extract the highest number from existing project IDs for the project year
  const projectNumbers = projects
    .filter(project => project.id.startsWith(`PROJ-WCC-`) && project.id.includes(`/${projectYear}`))
    .map(project => {
      const numberPart = project.id.replace(`PROJ-WCC-`, '').split('/')[0];
      return parseInt(numberPart, 10);
    })
    .filter(num => !isNaN(num));
  
  const maxNumber = projectNumbers.length > 0 ? Math.max(...projectNumbers) : 0;
  const nextNumber = maxNumber + 1;
  
  // Format with leading zeros (e.g., 001, 002, etc.)
  const formattedNumber = nextNumber.toString().padStart(3, '0');
  
  return `PROJ-WCC-${formattedNumber}/${projectYear}`;
};

const calculateTotalApprovedVariations = (project: Project): number => {
  // Return the sum of all approved variations (positive and negative)
  return project.variations
    .filter(v => v.status === 'approved')
    .reduce((sum, variation) => {
      if (variation.type === 'additional') {
        return sum + variation.amount;
      } else if (variation.type === 'reduction') {
        return sum - variation.amount;
      }
      return sum;
    }, 0);
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB');
};

const calculateRemainingDays = (endDate: string): number => {
  const today = new Date();
  const end = new Date(endDate);
  const diffTime = end.getTime() - today.getTime();
  return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
};

const calculateProjectDuration = (startDate: string, endDate: string): number => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const Projects: React.FC = () => {
  const { projects, setProjects, subcontractors, vendors, labourPayments, purchases, companyExpenses, pettyCashRecords } = useAppContext();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Add form state
  const [formData, setFormData] = useState<ProjectFormData>({
    name: '',
    clientId: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    budget: 0,
    status: 'planning',
    description: '',
    includeVAT: false
  });
  
  // State for ProjectDetail component
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showVariationForm, setShowVariationForm] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentDescription, setPaymentDescription] = useState('');
  const [paymentIncludeVAT, setPaymentIncludeVAT] = useState(false);
  const [paymentVATAmount, setPaymentVATAmount] = useState(0);
  const [paymentIsVariation, setPaymentIsVariation] = useState(false);

  const [isAuthorized] = useState(false);
  const [, setShowAuthModal] = useState(false);
  
  // Dummy usage to prevent TypeScript unused variable warnings
  // These would be used in a full implementation of the authorization system
  useEffect(() => {
    // This is a placeholder for actual authorization logic
    // In a real implementation, this would check user permissions
    if (isAuthorized) {
      // Authorized user logic would go here
    }
  }, [isAuthorized]);

  const [variationForm, setVariationForm] = useState<Omit<Variation, 'id'>>({
    projectId: '',
    description: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    status: 'pending',
    type: 'additional',
    includeVAT: false,
    vatAmount: 0
  });

  // Filter projects based on search term
  const filteredProjects = projects.filter(project =>
    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.clientId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Update selectedProject when projects change
  useEffect(() => {
    if (selectedProject) {
      const updatedProject = projects.find(p => p.id === selectedProject.id);
      if (updatedProject && JSON.stringify(updatedProject) !== JSON.stringify(selectedProject)) {
        setSelectedProject(updatedProject);
      }
    }
  }, [projects, selectedProject]);

  // Calculate total expenses for a project
  const calculateTotalExpenses = (projectId: string) => {
    // Calculate labour expenses
    const labour = labourPayments
      .filter((payment: any) => payment.projectId === projectId)
      .reduce((sum: number, payment: any) => sum + payment.totalAmount, 0);

    // Calculate purchase expenses
    const purchasesTotal = purchases
      .filter((purchase: any) => purchase.projectId === projectId)
      .reduce((sum: number, purchase: any) => sum + purchase.totalPrice, 0);

    // Calculate subcontractor payments
    const subcontractorsTotal = subcontractors
      .filter((sub: any) => sub.payments.some((payment: any) => payment.projectId === projectId))
      .flatMap((sub: any) => sub.payments)
      .filter((payment: any) => payment.projectId === projectId)
      .reduce((sum: number, payment: any) => sum + payment.amount, 0);

    // Calculate company expenses
    const companyExpensesTotal = companyExpenses
      .filter((expense: any) => expense.projectId === projectId)
      .reduce((sum: number, expense: any) => sum + expense.amount, 0);

    // Calculate petty cash expenses
    const pettyCashTotal = pettyCashRecords
      .filter((record: any) => record.projectId === projectId)
      .reduce((sum: number, record: any) => sum + record.amount, 0);

    const total = labour + purchasesTotal + subcontractorsTotal + companyExpensesTotal + pettyCashTotal;

    return {
      total,
      labour,
      purchases: purchasesTotal,
      subcontractors: subcontractorsTotal,
      companyExpenses: companyExpensesTotal,
      pettyCash: pettyCashTotal
    };
  };

  const handleAddProject = (newProject: Project) => {
    setProjects([...projects, newProject]);
    setIsFormOpen(false);
    // Reset form data
    setFormData({
      name: '',
      clientId: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      budget: 0,
      status: 'planning',
      description: '',
      includeVAT: false
    });
  };

  const handleEditProject = (updatedProject: Project) => {
    setProjects(projects.map(project => (project.id === updatedProject.id ? updatedProject : project)));
    setIsFormOpen(false);
    setEditingProject(null);
    // Reset form data
    setFormData({
      name: '',
      clientId: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      budget: 0,
      status: 'planning',
      description: '',
      includeVAT: false
    });
  };

  const handleDeleteProject = (projectId: string) => {
    const confirmDelete = window.confirm('Are you sure you want to delete this project? This action cannot be undone.');
    if (confirmDelete) {
      setProjects(projects.filter(project => project.id !== projectId));
    }
  };

  const handleAddPayment = () => {
    if (selectedProject) {
      setShowPaymentForm(true);
      setPaymentDate(new Date().toISOString().split('T')[0]);
      setPaymentAmount(0);
      setPaymentDescription('');
      setPaymentIncludeVAT(selectedProject.includeVAT);
      setPaymentVATAmount(0);
      setPaymentIsVariation(false);
    }
  };

  const handleAddVariation = () => {
    if (selectedProject) {
      setShowVariationForm(true);
      setVariationForm({
        projectId: selectedProject.id,
        description: '',
        amount: 0,
        date: new Date().toISOString().split('T')[0],
        status: 'pending',
        type: 'additional',
        includeVAT: selectedProject.includeVAT,
        vatAmount: 0
      });
    }
  };

  const handleDeletePayment = (projectId: string, receiptId: string) => {
    setProjects(projects.map(project => {
      if (project.id === projectId) {
        const updatedReceipts = project.paymentReceipts.filter(receipt => receipt.id !== receiptId);
        const projectPayments = updatedReceipts.filter(receipt => !receipt.description.includes('[VARIATION]'));
        const totalReceived = projectPayments.reduce((sum, payment) => sum + payment.amount, 0);
        return {
          ...project,
          paymentReceipts: updatedReceipts,
          totalReceived
        };
      }
      return project;
    }));
  };

  const handleDeleteVariation = (projectId: string, variationId: string) => {
    setProjects(projects.map(project => {
      if (project.id === projectId) {
        return {
          ...project,
          variations: project.variations.filter(variation => variation.id !== variationId)
        };
      }
      return project;
    }));
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedProject) return;
    
    const newPayment: PaymentReceipt = {
      id: `PAY-${Date.now()}`,
      amount: paymentAmount,
      date: paymentDate,
      description: paymentDescription,
      projectId: selectedProject.id,
      includeVAT: paymentIncludeVAT,
      vatAmount: paymentVATAmount
    };
    
    // If this is a variation payment, add the variation marker
    if (paymentIsVariation) {
      newPayment.description += ' [VARIATION]';
      
      // Add as a new approved variation
      const newVariation: Variation = {
        id: `VAR-${Date.now()}`,
        projectId: selectedProject.id,
        description: paymentDescription,
        amount: paymentAmount,
        date: paymentDate,
        status: 'approved',
        type: 'additional',
        includeVAT: paymentIncludeVAT,
        vatAmount: paymentVATAmount
      };
      
      setProjects(projects.map(project => {
        if (project.id === selectedProject.id) {
          const updatedVariations = [...project.variations, newVariation];
          const updatedReceipts = [...project.paymentReceipts, newPayment];
          const projectPayments = updatedReceipts.filter(receipt => !receipt.description.includes('[VARIATION]'));
          const totalReceived = projectPayments.reduce((sum, payment) => sum + payment.amount, 0);
          return {
            ...project,
            variations: updatedVariations,
            paymentReceipts: updatedReceipts,
            totalReceived
          };
        }
        return project;
      }));
    } else {
      setProjects(projects.map(project => {
        if (project.id === selectedProject.id) {
          const updatedReceipts = [...project.paymentReceipts, newPayment];
          const projectPayments = updatedReceipts.filter(receipt => !receipt.description.includes('[VARIATION]'));
          const totalReceived = projectPayments.reduce((sum, payment) => sum + payment.amount, 0);
          return {
            ...project,
            paymentReceipts: updatedReceipts,
            totalReceived
          };
        }
        return project;
      }));
    }
    
    // Reset form
    setShowPaymentForm(false);
    setPaymentAmount(0);
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setPaymentDescription('');
    setPaymentIncludeVAT(false);
    setPaymentVATAmount(0);
    setPaymentIsVariation(false);
  };

  const handleVariationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedProject) return;
    
    const newVariation: Variation = {
      id: `VAR-${Date.now()}`,
      ...variationForm
    };
    
    setProjects(projects.map(project => {
      if (project.id === selectedProject.id) {
        return {
          ...project,
          variations: [...project.variations, newVariation]
        };
      }
      return project;
    }));
    
    // Reset form
    setShowVariationForm(false);
    setVariationForm({
      projectId: selectedProject.id,
      description: '',
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      status: 'pending',
      type: 'additional',
      includeVAT: selectedProject.includeVAT,
      vatAmount: 0
    });
  };

  const handleExport = (project: Project) => {
    // Export functionality would go here
    alert(`Export functionality for ${project.name} would be implemented here`);
  };

  // Update VAT amount when payment amount or VAT inclusion changes
  useEffect(() => {
    if (paymentIncludeVAT) {
      setPaymentVATAmount(paymentAmount * 0.15);
    } else {
      setPaymentVATAmount(0);
    }
  }, [paymentAmount, paymentIncludeVAT]);

  // Update VAT amount when variation amount or VAT inclusion changes
  useEffect(() => {
    if (variationForm.includeVAT) {
      setVariationForm(prev => ({
        ...prev,
        vatAmount: prev.amount * 0.15
      }));
    } else {
      setVariationForm(prev => ({
        ...prev,
        vatAmount: 0
      }));
    }
  }, [variationForm.amount, variationForm.includeVAT]);

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = type === 'checkbox' ? (e.target as HTMLInputElement).checked : undefined;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value
    }));
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    if (!formData.name || !formData.clientId || !formData.startDate || !formData.endDate) {
      alert('Please fill in all required fields');
      return;
    }
    
    if (formData.startDate > formData.endDate) {
      alert('End date must be after start date');
      return;
    }
    
    // Create or update project
    if (editingProject) {
      // Update existing project
      const updatedProject: Project = {
        ...editingProject,
        name: formData.name,
        clientId: formData.clientId,
        startDate: formData.startDate,
        endDate: formData.endDate,
        budget: formData.budget,
        status: formData.status,
        description: formData.description,
        includeVAT: formData.includeVAT
      };
      handleEditProject(updatedProject);
    } else {
      // Create new project with sequential ID
      const nextId = generateNextProjectId(projects, formData.startDate);
      const newProject: Project = {
        id: nextId,
        name: formData.name,
        clientId: formData.clientId,
        startDate: formData.startDate,
        endDate: formData.endDate,
        budget: formData.budget,
        totalReceived: 0,
        status: formData.status,
        description: formData.description,
        variations: [],
        paymentReceipts: [],
        includeVAT: formData.includeVAT
      };
      handleAddProject(newProject);
    }
  };

  // Populate form when editing
  useEffect(() => {
    if (editingProject) {
      setFormData({
        name: editingProject.name,
        clientId: editingProject.clientId,
        startDate: editingProject.startDate,
        endDate: editingProject.endDate,
        budget: editingProject.budget,
        status: editingProject.status,
        description: editingProject.description,
        includeVAT: editingProject.includeVAT
      });
    } else if (!isFormOpen) {
      // Reset form when closing
      setFormData({
        name: '',
        clientId: '',
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        budget: 0,
        status: 'planning',
        description: '',
        includeVAT: false
      });
    }
  }, [editingProject, isFormOpen]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Projects</h1>
        <button
          onClick={() => setIsFormOpen(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={16} className="mr-2" />
          Add Project
        </button>
      </div>

      <div className="flex items-center space-x-4">
        <input
          type="text"
          placeholder="Search projects..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {selectedProject ? (
        <ProjectDetail
          key={selectedProject.id}
          project={selectedProject}
          vendors={vendors}
          labourPayments={labourPayments}
          purchases={purchases}
          subcontractors={subcontractors}
          companyExpenses={companyExpenses}
          pettyCashRecords={pettyCashRecords}
          isDarkMode={false}
          onClose={() => setSelectedProject(null)}
          onEdit={(project) => {
            setEditingProject(project);
            setIsFormOpen(true);
          }}
          onExport={handleExport}
          onDelete={handleDeleteProject}
          onAddPayment={handleAddPayment}
          onAddVariation={handleAddVariation}
          onDeletePayment={handleDeletePayment}
          onDeleteVariation={handleDeleteVariation}
          calculateTotalBudgetWithVariations={calculateTotalBudgetWithVariations}
          calculateTotalApprovedVariations={calculateTotalApprovedVariations}
          calculateTotalExpenses={calculateTotalExpenses}
          calculateRemainingDays={calculateRemainingDays}
          calculateProjectDuration={calculateProjectDuration}
          getStatusBadgeClass={getStatusBadgeClass}
          getStatusText={getStatusText}
          formatDate={formatDate}
          isAuthorized={isAuthorized}
          setShowAuthModal={setShowAuthModal}
          showPaymentForm={showPaymentForm}
          setShowPaymentForm={setShowPaymentForm}
          showVariationForm={showVariationForm}
          setShowVariationForm={setShowVariationForm}
          paymentAmount={paymentAmount}
          setPaymentAmount={setPaymentAmount}
          paymentDate={paymentDate}
          setPaymentDate={setPaymentDate}
          paymentDescription={paymentDescription}
          setPaymentDescription={setPaymentDescription}
          paymentIncludeVAT={paymentIncludeVAT}
          setPaymentIncludeVAT={setPaymentIncludeVAT}
          paymentVATAmount={paymentVATAmount}
          setPaymentVATAmount={setPaymentVATAmount}
          paymentIsVariation={paymentIsVariation}
          setPaymentIsVariation={setPaymentIsVariation}
          variationForm={variationForm}
          setVariationForm={setVariationForm}
          handlePaymentSubmit={handlePaymentSubmit}
          handleVariationSubmit={handleVariationSubmit}
        />
      ) : (
        <div className="rounded-xl shadow-md border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Project ID
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Project
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Client
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Budget
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Variations
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Total Budget
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Received
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Progress
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredProjects.map((project) => {
                  const client = vendors.find(v => v.id === project.clientId);
                  const { totalBudget, totalReceived, approvedVariations } = calculateProjectTotals(project);
                  const progress = totalBudget > 0 ? (totalReceived / totalBudget) * 100 : 0;
                  return (
                    <tr 
                      key={project.id} 
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => setSelectedProject(project)}
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {project.id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="text-sm font-medium">{project.name}</div>
                        <div className="text-sm text-gray-500">
                          {project.startDate} - {project.endDate}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {client ? client.company : 'Unknown Client'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(project.budget)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(approvedVariations)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(totalBudget)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(totalReceived)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(project.status)}`}>
                          {getStatusText(project.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-full rounded-full h-2 bg-gray-200">
                            <div 
                              className="bg-blue-600 h-2 rounded-full" 
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            ></div>
                          </div>
                          <div className="ml-2 text-sm text-gray-500">
                            {progress.toFixed(0)}%
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingProject(project);
                            setIsFormOpen(true);
                          }}
                          className="text-indigo-600 hover:text-indigo-900 mr-3"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteProject(project.id);
                          }}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}

              </tbody>
            </table>
          </div>
          {filteredProjects.length === 0 && (
            <div className="text-center py-12">
              <Building className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No projects</h3>
              <p className="mt-1 text-sm text-gray-500">
                Get started by creating a new project.
              </p>
              <div className="mt-6">
                <button
                  onClick={() => setIsFormOpen(true)}
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Plus className="-ml-1 mr-2 h-5 w-5" />
                  New Project
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Project form */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingProject ? 'Edit Project' : 'Add Project'}
                </h2>
                <button
                  onClick={() => {
                    setIsFormOpen(false);
                    setEditingProject(null);
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                      Project Name *
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="clientId" className="block text-sm font-medium text-gray-700 mb-1">
                      Client *
                    </label>
                    <select
                      id="clientId"
                      name="clientId"
                      value={formData.clientId}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="">Select a client</option>
                      {vendors
                        .filter(vendor => vendor.type === 'client')
                        .map(client => (
                          <option key={client.id} value={client.id}>
                            {client.company}
                          </option>
                        ))}
                    </select>
                  </div>
                  
                  <div>
                    <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-1">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      id="startDate"
                      name="startDate"
                      value={formData.startDate}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-1">
                      End Date *
                    </label>
                    <input
                      type="date"
                      id="endDate"
                      name="endDate"
                      value={formData.endDate}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="budget" className="block text-sm font-medium text-gray-700 mb-1">
                      Budget (﷼)
                    </label>
                    <input
                      type="number"
                      id="budget"
                      name="budget"
                      value={formData.budget || ''}
                      onChange={handleInputChange}
                      min="0"
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <select
                      id="status"
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="planning">Planning</option>
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="on-hold">On Hold</option>
                    </select>
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="flex items-center text-sm font-medium text-gray-700">
                      <input
                        type="checkbox"
                        name="includeVAT"
                        checked={formData.includeVAT}
                        onChange={handleInputChange}
                        className="mr-2 rounded text-blue-600 focus:ring-blue-500"
                      />
                      Include VAT (15%)
                    </label>
                  </div>
                </div>
                
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFormOpen(false);
                      setEditingProject(null);
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    {editingProject ? 'Update Project' : 'Create Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;