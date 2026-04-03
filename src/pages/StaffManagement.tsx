import * as React from 'react';
import { Staff, PettyCashEntry, StaffSalary, Project, StaffLeave, StaffLeaveSalary } from '../types';
import { TenantAwareStaff } from '../types/MasterFiles';
import { FontCurrency } from '../components/Currency';
import { formatCurrency, parseCurrency } from '../utils/currency';
import StaffDetailModal from '../components/StaffDetailModal';
import { useAppContext } from '../contexts/AppContext';

interface StaffManagementProps {
    isDarkMode?: boolean;
    staffList?: TenantAwareStaff[];
    setStaffList?: React.Dispatch<React.SetStateAction<TenantAwareStaff[]>>;
    staffSalaryRecords?: StaffSalary[];
    setStaffSalaryRecords?: React.Dispatch<React.SetStateAction<StaffSalary[]>>;
    pettyCashRecords?: PettyCashEntry[];
    setPettyCashRecords?: React.Dispatch<React.SetStateAction<PettyCashEntry[]>>;
    projects?: Project[];
    leaveRecords?: StaffLeave[];
    setLeaveRecords?: React.Dispatch<React.SetStateAction<StaffLeave[]>>;
    leaveSalaryRecords?: StaffLeaveSalary[];
    setLeaveSalaryRecords?: React.Dispatch<React.SetStateAction<StaffLeaveSalary[]>>;
}

const StaffManagement: React.FC<StaffManagementProps> = ({ 
    isDarkMode = false,
    staffList = [],
    setStaffList,
    staffSalaryRecords = [],
    setStaffSalaryRecords,
    pettyCashRecords = [],
    projects = [],
    leaveRecords = [],
    setLeaveRecords,
    leaveSalaryRecords = [],
    setLeaveSalaryRecords
}) => {
    const {
        saveLeave,
        deleteLeave,
        saveLeaveSalary,
        deleteLeaveSalary,
        saveStaff,
        deleteStaff,
        saveSalary,
        deleteSalary
    } = useAppContext();

    // Debugging: Log props when component mounts
    React.useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('StaffManagement component mounted with props:', {
                isDarkMode,
                staffList,
                staffSalaryRecords,
                pettyCashRecords,
                projects,
                leaveRecords,
                leaveSalaryRecords
            });
        }
    }, []);
    const [localStaffList, setLocalStaffList] = React.useState<TenantAwareStaff[]>(staffList as TenantAwareStaff[] || []);
    const [localSalaries, setLocalSalaries] = React.useState<StaffSalary[]>(staffSalaryRecords);
    const [localLeaveRecords, setLocalLeaveRecords] = React.useState<StaffLeave[]>(leaveRecords);
    const [localLeaveSalaryRecords, setLocalLeaveSalaryRecords] = React.useState<StaffLeaveSalary[]>(leaveSalaryRecords);
    const [showStaffForm, setShowStaffForm] = React.useState(false);
    const [showSalaryForm, setShowSalaryForm] = React.useState(false);
    const [showLeaveForm, setShowLeaveForm] = React.useState(false);
    const [showLeaveSalaryForm, setShowLeaveSalaryForm] = React.useState(false);
    const [editingStaff, setEditingStaff] = React.useState<Staff | null>(null);
    const [editingSalary, setEditingSalary] = React.useState<StaffSalary | null>(null);
    const [editingLeave, setEditingLeave] = React.useState<StaffLeave | null>(null);
    const [editingLeaveSalary, setEditingLeaveSalary] = React.useState<StaffLeaveSalary | null>(null);
    const [activeTab, setActiveTab] = React.useState<'staff' | 'salary' | 'vacation'>('staff');
    const [showStaffDetailModal, setShowStaffDetailModal] = React.useState(false);
    const [selectedStaff, setSelectedStaff] = React.useState<Staff | null>(null);

    // Update local state when props change
    React.useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('StaffManagement: staffList prop updated', staffList);
        }
        setLocalStaffList(staffList);
    }, [staffList]);

    React.useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('StaffManagement: staffSalaryRecords prop updated', staffSalaryRecords);
        }
        setLocalSalaries(staffSalaryRecords);
    }, [staffSalaryRecords]);

    React.useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('StaffManagement: leaveRecords prop updated', leaveRecords);
        }
        setLocalLeaveRecords(leaveRecords);
    }, [leaveRecords]);

    React.useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('StaffManagement: leaveSalaryRecords prop updated', leaveSalaryRecords);
        }
        setLocalLeaveSalaryRecords(leaveSalaryRecords);
    }, [leaveSalaryRecords]);

    // Debugging: Log when local state changes
    React.useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('localLeaveRecords updated:', localLeaveRecords);
        }
    }, [localLeaveRecords]);

    React.useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('localLeaveSalaryRecords updated:', localLeaveSalaryRecords);
        }
    }, [localLeaveSalaryRecords]);

    // Staff form state
    const [staffFormData, setStaffFormData] = React.useState({
        staffCode: '',
        name: '',
        role: '',
        basicSalary: 0,
        otherAllowance: 0,
        joiningDate: '',
        resignationDate: '',
        terminationDate: '',
        lastWorkingDate: '', // Add this field
        status: 'active' as 'active' | 'resigned' | 'terminated',
        iqamaNumber: '',
        hasCompanyInsurance: false,
        insuranceCompany: '',
        insuranceStartDate: '',
        insuranceEndDate: ''
    });

    // Salary form state
    const [salaryFormData, setSalaryFormData] = React.useState({
        staffId: '',
        date: '',
        basicSalary: 0,
        otherAllowance: 0,
        absentDays: 0,
        overtimeHours: 0,
        totalAmount: 0,
        projectId: '',
        advanceDeduction: 0, // Add advance deduction field
        advanceDeductionReason: '' // Add advance deduction reason field
    });



    // Add leave form state
    const [leaveFormData, setLeaveFormData] = React.useState({
        staffId: '',
        startDate: '',
        endDate: '',
        leaveType: 'annual' as 'annual' | 'sick' | 'casual' | 'maternity' | 'paternity' | 'unpaid' | 'emergency',
        status: 'pending' as 'pending' | 'approved' | 'rejected',
        reason: '',
        notes: '',
        year: new Date().getFullYear()
    });

    // Add leave salary form state
    const [leaveSalaryFormData, setLeaveSalaryFormData] = React.useState({
        staffId: '',
        leaveId: '',
        days: 30,
        amount: 1500.00,
        date: new Date().toISOString().split('T')[0],
        status: 'pending' as 'pending' | 'claimed' | 'paid' | 'processed',
        year: new Date().getFullYear(),
        basicSalary: 1500.00,
        otherAllowance: 0,
        absentDays: 0,
        overtimeHours: 0,
        totalAmount: 1500.00,
        projectId: '',
        outstandingDeduction: 0,
        notes: ''
    });



    // Calculate EOS (End of Service) benefit with improved calculation
    const calculateEOS = (staff: Staff): number => {
        // Calculate EOS for ALL staff - active staff till current date, resigned/terminated till last working date
        if (!staff.joiningDate) return 0;

        // Parse dates more robustly
        const joiningDate = new Date(staff.joiningDate);
        
        // For active staff, calculate till current date
        // For resigned/terminated staff, calculate till last working date
        let endDate: Date;
        if (staff.status === 'active') {
            endDate = new Date(); // Current date for active staff
        } else {
            // For resigned or terminated staff, use last working date
            endDate = staff.lastWorkingDate ? new Date(staff.lastWorkingDate) : new Date();
        }
        
        // Debugging: Log the dates used in calculation
        console.log('EOS Calculation for staff:', staff.name, {
            joiningDate: staff.joiningDate,
            parsedJoiningDate: joiningDate,
            endDate: endDate.toISOString(),
            status: staff.status,
            lastWorkingDate: staff.lastWorkingDate
        });

        // Check if dates are valid
        if (isNaN(joiningDate.getTime()) || isNaN(endDate.getTime())) {
            console.log('Invalid date in EOS calculation for staff:', staff.name);
            return 0;
        }

        // Calculate total service period in years (fractional)
        const totalServiceMs = endDate.getTime() - joiningDate.getTime();
        const totalServiceYears = totalServiceMs / (1000 * 60 * 60 * 24 * 365.25); // Using 365.25 for leap years

        // Debugging: Log the years worked
        console.log('Total service years:', totalServiceYears);

        // Calculate EOS based on Saudi labor law:
        // - First 5 years: 15 days salary per year
        // - After 5 years: 30 days salary per year
        const monthlySalary = (staff.basicSalary || staff.salary) + (staff.otherAllowance || 0);
        
        if (totalServiceYears <= 5) {
            // 15 days salary per year for first 5 years
            const eos = (monthlySalary / 30) * 15 * totalServiceYears;
            console.log('EOS (<= 5 years):', eos);
            return eos;
        } else {
            // 15 days salary per year for first 5 years + 30 days salary per year for remaining years
            const firstFiveYearsEOS = (monthlySalary / 30) * 15 * 5;
            const remainingYearsEOS = (monthlySalary / 30) * 30 * (totalServiceYears - 5);
            const eos = firstFiveYearsEOS + remainingYearsEOS;
            console.log('EOS (> 5 years):', eos, { firstFiveYearsEOS, remainingYearsEOS });
            return eos;
        }
    };

    // Calculate outstanding petty cash for a staff member
    const calculateOutstandingPettyCash = (staffId: string): number => {
        if (!pettyCashRecords) return 0;
        
        // Filter petty cash records for this staff member that are marked as outstanding
        const outstandingRecords = pettyCashRecords.filter(
            record => String(record.staffId || '') === String(staffId) && Boolean(record.isOutstanding) && Number(record.outstandingAmount || 0) > 0
        );
        
        // Sum up the outstanding amounts
        const total = outstandingRecords.reduce((sum, record) => sum + Number(record.outstandingAmount || 0), 0);
        
        // Debugging: Log the calculation
        console.log(`Calculating outstanding for staff ${staffId}:`, {
            totalRecords: pettyCashRecords.length,
            outstandingRecords: outstandingRecords.length,
            totalOutstanding: total
        });
        
        return total;
    };

    // Clear outstanding petty cash for a staff member

    // Calculate salary with deductions and additions
    const calculateSalary = () => {
        // Calculate hourly rate: (basicSalary / 30) / 8
        const hourlyRate = (salaryFormData.basicSalary / 30) / 8;
        
        // Calculate overtime rate: hourlyRate * 1.5
        const overtimeRate = hourlyRate * 1.5;
        
        // Calculate overtime pay: overtimeRate * overtimeHours
        const overtimePay = overtimeRate * salaryFormData.overtimeHours;
        
        // Calculate absent day deduction: (basicSalary / 30) * absentDays
        const absentDeduction = (salaryFormData.basicSalary / 30) * salaryFormData.absentDays;
        
        // Calculate outstanding petty cash deduction
        const outstandingDeduction = calculateOutstandingPettyCash(salaryFormData.staffId);
        
        // Calculate staff advance deduction
        const advanceDeduction = salaryFormData.advanceDeduction || 0;
        
        // Calculate total: basicSalary + otherAllowance + overtimePay - absentDeduction - outstandingDeduction - advanceDeduction
        const total = salaryFormData.basicSalary + 
                     salaryFormData.otherAllowance + 
                     overtimePay - 
                     absentDeduction - 
                     outstandingDeduction - 
                     advanceDeduction;
        
        return { total, overtimeRate, outstandingDeduction };
    };

    // Open staff detail modal with selected staff
    const openStaffDetailModal = (staff: Staff) => {
        setSelectedStaff(staff);
        setShowStaffDetailModal(true);
    };

    // Handle staff form submission
    const handleStaffSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Validate last working date for resigned or terminated staff
        if ((staffFormData.status === 'resigned' || staffFormData.status === 'terminated') && !staffFormData.lastWorkingDate) {
            alert('Last Working Date is required for resigned or terminated staff');
            return;
        }
        
        const staffPayload: any = {
            id: editingStaff?.id,
            name: staffFormData.name,
            position: staffFormData.role || 'General Staff',
            role: staffFormData.role,
            salary: staffFormData.basicSalary,
            basicSalary: staffFormData.basicSalary,
            otherAllowance: staffFormData.otherAllowance,
            joinDate: staffFormData.joiningDate,
            joiningDate: staffFormData.joiningDate,
            staffCode: staffFormData.staffCode,
            resignationDate: staffFormData.resignationDate,
            terminationDate: staffFormData.terminationDate,
            lastWorkingDate: staffFormData.lastWorkingDate,
            status: staffFormData.status,
            iqamaNumber: staffFormData.iqamaNumber,
            hasCompanyInsurance: staffFormData.hasCompanyInsurance,
            insuranceCompany: staffFormData.insuranceCompany,
            insuranceStartDate: staffFormData.insuranceStartDate,
            insuranceEndDate: staffFormData.insuranceEndDate
        };

        try {
            await saveStaff(staffPayload);
            resetStaffForm();
        } catch (err: any) {
            console.error('Failed to save staff', err);
            alert(err?.message || 'Failed to save staff record');
        }
    };

    // Handle salary form submission
    const handleSalarySubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const { total, overtimeRate, outstandingDeduction } = calculateSalary();
        const salaryPayload: any = {
            ...salaryFormData,
            id: editingSalary?.id,
            totalAmount: total,
            overtimeRate,
            outstandingDeduction
        };

        try {
            await saveSalary(salaryPayload);
            resetSalaryForm();
        } catch (err: any) {
            console.error('Failed to save salary', err);
            alert(err?.message || 'Failed to save salary record');
        }
    };

    // Reset staff form
    const resetStaffForm = () => {
        setStaffFormData({
            staffCode: '',
            name: '',
            role: '',
            basicSalary: 0,
            otherAllowance: 0,
            joiningDate: '',
            resignationDate: '',
            terminationDate: '',
            lastWorkingDate: '',
            status: 'active',
            iqamaNumber: '',
            hasCompanyInsurance: false,
            insuranceCompany: '',
            insuranceStartDate: '',
            insuranceEndDate: ''
        });
        setEditingStaff(null);
        setShowStaffForm(false);
    };

    // Reset salary form
    const resetSalaryForm = () => {
        setSalaryFormData({
            staffId: '',
            date: '',
            basicSalary: 0,
            otherAllowance: 0,
            absentDays: 0,
            overtimeHours: 0,
            totalAmount: 0,
            projectId: '',
            advanceDeduction: 0,
            advanceDeductionReason: ''
        });
        setEditingSalary(null);
        setShowSalaryForm(false);
    };

    // Edit staff
    const handleEditStaff = (staff: Staff) => {
        setStaffFormData({
            staffCode: staff.staffCode || '',
            name: staff.name,
            role: staff.role || '',
            basicSalary: staff.basicSalary || 0,
            otherAllowance: staff.otherAllowance || 0,
            joiningDate: staff.joiningDate || staff.joinDate,
            resignationDate: staff.resignationDate || '',
            terminationDate: staff.terminationDate || '',
            lastWorkingDate: staff.lastWorkingDate || '',
            status: staff.status === 'inactive' ? 'active' : staff.status,
            iqamaNumber: staff.iqamaNumber || '',
            hasCompanyInsurance: staff.hasCompanyInsurance || false,
            insuranceCompany: staff.insuranceCompany || '',
            insuranceStartDate: staff.insuranceStartDate || '',
            insuranceEndDate: staff.insuranceEndDate || ''
        });
        setEditingStaff(staff);
        setShowStaffForm(true);
    };

    // Edit salary
    const handleEditSalary = (salary: StaffSalary) => {
        setSalaryFormData({
            staffId: salary.staffId,
            date: salary.date,
            basicSalary: salary.basicSalary,
            otherAllowance: salary.otherAllowance || 0,
            absentDays: salary.absentDays || 0,
            overtimeHours: salary.overtimeHours || 0,
            totalAmount: salary.totalAmount,
            projectId: salary.projectId || '',
            advanceDeduction: salary.advanceDeduction || 0, // Add advance deduction field
            advanceDeductionReason: salary.advanceDeductionReason || '' // Add advance deduction reason field
        });
        setEditingSalary(salary);
        setShowSalaryForm(true);
    };

    // Delete staff
    const handleDeleteStaff = async (id: string) => {
        try {
            await deleteStaff(id as any);
        } catch (err: any) {
            console.error('Failed to delete staff', err);
            alert(err?.message || 'Failed to delete staff record');
        }
    };

    // Delete salary
    const handleDeleteSalary = async (id: string) => {
        try {
            await deleteSalary(id);
        } catch (err: any) {
            console.error('Failed to delete salary', err);
            alert(err?.message || 'Failed to delete salary record');
        }
    };

    // Get staff name by ID
    const getStaffName = (staffId: string) => {
        const staff = localStaffList.find(s => s.id === staffId);
        return staff ? staff.name : 'Unknown';
    };

    // Get staff by ID
    const getStaffById = (staffId: string) => {
        return localStaffList.find(staff => staff.id === staffId);
    };

    // Format date
    const formatDate = (dateString: string) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString();
    };

    // Print salary details
    const printSalaryDetails = (salary: StaffSalary) => {
        const staff = getStaffById(salary.staffId);
        if (!staff) return;

        const project = projects.find((item) => item.id === salary.projectId);
        const hourlyRate = (salary.basicSalary / 30) / 8;
        const overtimeRate = salary.overtimeRate || (hourlyRate * 1.5);
        const overtimePay = overtimeRate * (salary.overtimeHours || 0);
        const absentDeduction = (salary.basicSalary / 30) * (salary.absentDays || 0);
        const outstandingDeduction = salary.outstandingDeduction ?? calculateOutstandingPettyCash(salary.staffId);
        const advanceDeduction = salary.advanceDeduction || 0;
        const grossSalary = salary.basicSalary + (salary.otherAllowance || 0) + overtimePay;
        const totalDeductions = absentDeduction + outstandingDeduction + advanceDeduction;
        const netSalary = salary.totalAmount;
        const generatedOn = new Date().toLocaleString();

        const escapeHtml = (value: string) =>
            value
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');

        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <html>
                    <head>
                        <title>Salary Statement</title>
                        <style>
                            * { box-sizing: border-box; }
                            body {
                                margin: 24px;
                                color: #1f2937;
                                font-family: Arial, sans-serif;
                                font-size: 13px;
                                line-height: 1.45;
                            }
                            .sheet {
                                border: 1px solid #d1d5db;
                                border-radius: 10px;
                                overflow: hidden;
                            }
                            .header {
                                background: #0f172a;
                                color: #ffffff;
                                padding: 16px 18px;
                            }
                            .header-title {
                                margin: 0;
                                font-size: 22px;
                                font-weight: 700;
                            }
                            .header-subtitle {
                                margin: 4px 0 0 0;
                                font-size: 13px;
                                opacity: 0.9;
                            }
                            .meta-grid {
                                display: grid;
                                grid-template-columns: 1fr 1fr;
                                gap: 8px 24px;
                                padding: 16px 18px 8px;
                            }
                            .meta-item { margin: 0; }
                            .meta-label {
                                color: #6b7280;
                                font-size: 12px;
                                margin-right: 6px;
                            }
                            .section {
                                padding: 8px 18px 14px;
                            }
                            .section-title {
                                margin: 0 0 8px 0;
                                font-size: 14px;
                                color: #111827;
                                border-bottom: 1px solid #e5e7eb;
                                padding-bottom: 4px;
                            }
                            table {
                                width: 100%;
                                border-collapse: collapse;
                            }
                            th, td {
                                border: 1px solid #e5e7eb;
                                padding: 8px 10px;
                            }
                            th {
                                text-align: left;
                                background: #f3f4f6;
                                font-size: 12px;
                            }
                            td.amount {
                                text-align: right;
                                white-space: nowrap;
                            }
                            .totals {
                                margin-top: 10px;
                                width: 100%;
                                border: 1px solid #e5e7eb;
                                border-radius: 8px;
                                overflow: hidden;
                            }
                            .totals-row {
                                display: flex;
                                justify-content: space-between;
                                padding: 8px 10px;
                                border-bottom: 1px solid #e5e7eb;
                            }
                            .totals-row:last-child { border-bottom: none; }
                            .net {
                                background: #ecfdf5;
                                font-weight: 700;
                                font-size: 15px;
                            }
                            .footer {
                                padding: 12px 18px 16px;
                                color: #6b7280;
                                font-size: 11px;
                            }
                            @media print {
                                body { margin: 0; }
                                .sheet { border: none; border-radius: 0; }
                            }
                        </style>
                    </head>
                    <body>
                        <div class="sheet">
                            <div class="header">
                                <h1 class="header-title">Staff Salary Statement</h1>
                                <p class="header-subtitle">${escapeHtml(staff.name)} (${escapeHtml(staff.staffCode || 'N/A')})</p>
                            </div>

                            <div class="meta-grid">
                                <p class="meta-item"><span class="meta-label">Role:</span>${escapeHtml(staff.role || 'N/A')}</p>
                                <p class="meta-item"><span class="meta-label">Salary Date:</span>${escapeHtml(formatDate(salary.date))}</p>
                                <p class="meta-item"><span class="meta-label">Project:</span>${escapeHtml(project?.name || 'Not assigned')}</p>
                                <p class="meta-item"><span class="meta-label">Generated On:</span>${escapeHtml(generatedOn)}</p>
                            </div>

                            <div class="section">
                                <h3 class="section-title">Earnings</h3>
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Description</th>
                                            <th>Calculation</th>
                                            <th style="text-align:right">Amount (SAR)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td>Basic Salary</td>
                                            <td>Fixed</td>
                                            <td class="amount">${formatCurrency(salary.basicSalary)}</td>
                                        </tr>
                                        <tr>
                                            <td>Other Allowance</td>
                                            <td>Fixed</td>
                                            <td class="amount">${formatCurrency(salary.otherAllowance || 0)}</td>
                                        </tr>
                                        <tr>
                                            <td>Overtime Pay</td>
                                            <td>${formatCurrency(overtimeRate)} x ${salary.overtimeHours || 0} hrs</td>
                                            <td class="amount">${formatCurrency(overtimePay)}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            <div class="section">
                                <h3 class="section-title">Deductions</h3>
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Description</th>
                                            <th>Calculation</th>
                                            <th style="text-align:right">Amount (SAR)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td>Absence Deduction</td>
                                            <td>${formatCurrency(salary.basicSalary / 30)} x ${salary.absentDays || 0} days</td>
                                            <td class="amount">${formatCurrency(absentDeduction)}</td>
                                        </tr>
                                        <tr>
                                            <td>Outstanding Petty Cash</td>
                                            <td>Outstanding adjustment</td>
                                            <td class="amount">${formatCurrency(outstandingDeduction)}</td>
                                        </tr>
                                        <tr>
                                            <td>Advance Deduction</td>
                                            <td>${escapeHtml(salary.advanceDeductionReason || 'Staff advance')}</td>
                                            <td class="amount">${formatCurrency(advanceDeduction)}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                <div class="totals">
                                    <div class="totals-row"><span>Gross Salary</span><strong>${formatCurrency(grossSalary)} SAR</strong></div>
                                    <div class="totals-row"><span>Total Deductions</span><strong>${formatCurrency(totalDeductions)} SAR</strong></div>
                                    <div class="totals-row net"><span>Net Salary Payable</span><strong>${formatCurrency(netSalary)} SAR</strong></div>
                                </div>
                            </div>

                            <div class="footer">
                                This document is system generated and includes salary calculations for the selected payroll entry.
                            </div>
                        </div>
                    </body>
                </html>
            `);
            printWindow.document.close();
            printWindow.print();
        }
    };

    // Calculate leave days
    const calculateLeaveDays = (startDate: string, endDate: string): number => {
        if (!startDate || !endDate) return 0;
        const start = new Date(startDate);
        const end = new Date(endDate);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays + 1; // Include both start and end dates
    };

    // Generate leave benefits (leave salary and air ticket) when annual leave is approved
    const generateLeaveBenefits = async (leave: StaffLeave) => {
        if (leave.leaveType !== 'annual' || leave.status !== 'approved') return;

        // Get staff member
        const staff = localStaffList.find(s => s.id === leave.staffId);
        if (!staff) return;

        const existingBenefits = localLeaveSalaryRecords.filter(ls => ls.leaveId === leave.id);
        const hasLeaveSalary = existingBenefits.some(ls => Number(ls.days || 0) === 30);
        const hasAirTicket = existingBenefits.some(ls => Number(ls.days || 0) === 0);

        // Calculate leave salary (one month salary)
        const monthlySalary = (staff.basicSalary || 0) + (staff.otherAllowance || 0);

        if (!hasLeaveSalary) {
            const leaveSalary: StaffLeaveSalary = {
                id: Date.now().toString(),
                staffId: leave.staffId,
                leaveId: leave.id,
                days: 30,
                amount: monthlySalary,
                date: new Date().toISOString().split('T')[0],
                status: 'pending',
                year: leave.year,
                basicSalary: monthlySalary,
                totalAmount: monthlySalary
            };
            await saveLeaveSalary(leaveSalary as any);
        }

        if (!hasAirTicket) {
            const airTicket: StaffLeaveSalary = {
                id: (Date.now() + 1).toString(),
                staffId: leave.staffId,
                leaveId: leave.id,
                days: 0,
                amount: 1500.00,
                date: new Date().toISOString().split('T')[0],
                status: 'pending',
                year: leave.year,
                basicSalary: 1500.00,
                totalAmount: 1500.00
            };
            await saveLeaveSalary(airTicket as any);
        }
    };


    // Handle leave form submission
    const handleLeaveSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
        if (editingLeave) {
            const daysCalculated = calculateLeaveDays(leaveFormData.startDate, leaveFormData.endDate);
            const updatedLeave: StaffLeave = {
                ...editingLeave,
                ...leaveFormData,
                id: editingLeave.id,
                daysRequested: daysCalculated,
                approvedDays: leaveFormData.status === 'approved' ? daysCalculated : 0,
                year: leaveFormData.year
            };
                await saveLeave(updatedLeave as any);
                try {
                    await generateLeaveBenefits(updatedLeave);
                } catch (benefitErr: any) {
                    console.error('Leave saved, but benefit generation failed', benefitErr);
                    alert(`Leave saved, but benefit generation failed: ${benefitErr?.message || 'Unknown error'}`);
                }
            } else {
            const daysCalculated = calculateLeaveDays(leaveFormData.startDate, leaveFormData.endDate);
            const newLeave: StaffLeave = {
                id: Date.now().toString(),
                staffId: leaveFormData.staffId,
                startDate: leaveFormData.startDate,
                endDate: leaveFormData.endDate,
                leaveType: leaveFormData.leaveType,
                status: leaveFormData.status,
                reason: leaveFormData.reason,
                daysRequested: daysCalculated,
                approvedDays: leaveFormData.status === 'approved' ? daysCalculated : 0,
                appliedDate: new Date().toISOString().split('T')[0],
                notes: leaveFormData.notes,
                year: leaveFormData.year
            };
                await saveLeave(newLeave as any);
                try {
                    await generateLeaveBenefits(newLeave);
                } catch (benefitErr: any) {
                    console.error('Leave saved, but benefit generation failed', benefitErr);
                    alert(`Leave saved, but benefit generation failed: ${benefitErr?.message || 'Unknown error'}`);
                }
            }
            
            resetLeaveForm();
        } catch (err: any) {
            console.error('Failed to save leave', err);
            alert(err?.message || 'Failed to save leave record');
        }
    };

    // Handle leave salary form submission
    const handleLeaveSalarySubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const resolvedLeaveId =
                (leaveSalaryFormData.leaveId || '').trim() ||
                (
                    localLeaveRecords
                        .filter((l) => l.staffId === leaveSalaryFormData.staffId && l.status === 'approved' && l.leaveType === 'annual')
                        .sort((a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime())[0]?.id || ''
                );

            if (!resolvedLeaveId) {
                throw new Error('No approved annual leave found for selected staff');
            }

            if (editingLeaveSalary) {
                await saveLeaveSalary({ ...editingLeaveSalary, ...leaveSalaryFormData, leaveId: resolvedLeaveId, id: editingLeaveSalary.id } as any);
            } else {
                const newLeaveSalary: StaffLeaveSalary = {
                    id: Date.now().toString(),
                    staffId: leaveSalaryFormData.staffId,
                    leaveId: resolvedLeaveId,
                    date: leaveSalaryFormData.date,
                    basicSalary: leaveSalaryFormData.basicSalary,
                    otherAllowance: leaveSalaryFormData.otherAllowance,
                    absentDays: leaveSalaryFormData.absentDays,
                    overtimeHours: leaveSalaryFormData.overtimeHours,
                    totalAmount: leaveSalaryFormData.totalAmount,
                    projectId: leaveSalaryFormData.projectId,
                    outstandingDeduction: leaveSalaryFormData.outstandingDeduction,
                    status: leaveSalaryFormData.status,
                    notes: leaveSalaryFormData.notes,
                    days: leaveSalaryFormData.days,
                    amount: leaveSalaryFormData.amount,
                    year: leaveSalaryFormData.year
                };
                await saveLeaveSalary(newLeaveSalary as any);
            }
            
            resetLeaveSalaryForm();
        } catch (err: any) {
            console.error('Failed to save leave benefit', err);
            alert(err?.message || 'Failed to save leave benefit');
        }
    };

    // Reset leave form
    const resetLeaveForm = () => {
        setLeaveFormData({
            staffId: '',
            startDate: '',
            endDate: '',
            leaveType: 'annual',
            status: 'pending',
            reason: '',
            notes: '',
            year: new Date().getFullYear()
        });
        setEditingLeave(null);
        setShowLeaveForm(false);
    };

    // Reset leave salary form
    const resetLeaveSalaryForm = () => {
        setLeaveSalaryFormData({
            staffId: '',
            leaveId: '',
            days: 30,
            amount: 1500.00,
            date: new Date().toISOString().split('T')[0],
            status: 'pending',
            year: new Date().getFullYear(),
            basicSalary: 1500.00,
            otherAllowance: 0,
            absentDays: 0,
            overtimeHours: 0,
            totalAmount: 1500.00,
            projectId: '',
            outstandingDeduction: 0,
            notes: ''
        });
        setEditingLeaveSalary(null);
        setShowLeaveSalaryForm(false);
    };

    // Edit leave
    const handleEditLeave = (leave: StaffLeave) => {
        setLeaveFormData({
            staffId: leave.staffId,
            startDate: leave.startDate,
            endDate: leave.endDate,
            leaveType: leave.leaveType,
            status: leave.status,
            reason: leave.reason,
            notes: leave.notes || '',
            year: leave.year || new Date().getFullYear()
        });
        setEditingLeave(leave);
        setShowLeaveForm(true);
    };

    // Edit leave salary
    const handleEditLeaveSalary = (leaveSalary: StaffLeaveSalary) => {
        setLeaveSalaryFormData({
            staffId: leaveSalary.staffId,
            leaveId: leaveSalary.leaveId,
            days: leaveSalary.days || 0,
            amount: leaveSalary.amount || 0,
            date: leaveSalary.date,
            status: leaveSalary.status,
            year: leaveSalary.year || new Date().getFullYear(),
            basicSalary: leaveSalary.basicSalary,
            otherAllowance: leaveSalary.otherAllowance || 0,
            absentDays: leaveSalary.absentDays || 0,
            overtimeHours: leaveSalary.overtimeHours || 0,
            totalAmount: leaveSalary.totalAmount,
            projectId: leaveSalary.projectId || '',
            outstandingDeduction: leaveSalary.outstandingDeduction || 0,
            notes: leaveSalary.notes || ''
        });
        setEditingLeaveSalary(leaveSalary);
        setShowLeaveSalaryForm(true);
    };

    // Delete leave
    const handleDeleteLeave = async (id: string) => {
        await deleteLeave(id);
    };

    // Delete leave salary
    const handleDeleteLeaveSalary = async (id: string) => {
        await deleteLeaveSalary(id);
    };

    return (
        <div className={`p-6 ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
            <div className="flex space-x-4 mb-6">
                <button
                    onClick={() => setActiveTab('staff')}
                    className={`px-4 py-2 rounded-lg transition-colors ${
                        activeTab === 'staff' 
                            ? 'bg-blue-500 text-white' 
                            : isDarkMode 
                                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' 
                                : 'bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                >
                    Staff
                </button>
                <button
                    onClick={() => setActiveTab('salary')}
                    className={`px-4 py-2 rounded-lg transition-colors ${
                        activeTab === 'salary' 
                            ? 'bg-blue-500 text-white' 
                            : isDarkMode 
                                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' 
                                : 'bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                >
                    Salary
                </button>
                <button
                    onClick={() => setActiveTab('vacation')}
                    className={`px-4 py-2 rounded-lg transition-colors ${
                        activeTab === 'vacation' 
                            ? 'bg-blue-500 text-white' 
                            : isDarkMode 
                                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' 
                                : 'bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                >
                    Vacation
                </button>
            </div>

            {activeTab === 'staff' ? (
                <div className={`rounded-lg shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                    <div className={`flex justify-between items-center p-4 ${isDarkMode ? 'border-gray-700' : 'border-b'}`}>
                        <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Staff Records</h2>
                        <button
                            onClick={() => setShowStaffForm(true)}
                            className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                        >
                            Add Staff
                        </button>
                    </div>
                    
                    {localStaffList.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className={`${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                                    <tr>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Staff Code</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Name</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Role</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Basic Salary</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Other Allowance</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Joining Date</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Status</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>EOS Benefit</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {localStaffList.map((staff) => (
                                        <tr key={staff.id} className="hover:bg-gray-50 cursor-pointer" onClick={(e) => {
                                            // Only open detail modal if not clicking on action buttons
                                            if (!(e.target as HTMLElement).closest('button')) {
                                                openStaffDetailModal(staff);
                                            }
                                        }}>
                                            <td className="px-6 py-4 whitespace-nowrap text-right font-medium">
                                                {staff.staffCode}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {staff.name}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {staff.role}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <FontCurrency amount={staff.basicSalary || 0} />
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <FontCurrency amount={staff.otherAllowance || 0} />
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {formatDate(staff.joiningDate || staff.joinDate)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                    staff.status === 'active' 
                                                        ? 'bg-green-100 text-green-800' 
                                                        : staff.status === 'resigned' 
                                                            ? 'bg-yellow-100 text-yellow-800' 
                                                            : 'bg-red-100 text-red-800'
                                                }`}>
                                                    {staff.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {(() => {
                                                    console.log('Staff status check:', staff.name, staff.status, staff.status === 'resigned' || staff.status === 'terminated');
                                                    // Calculate and display EOS for ALL staff
                                                    const eos = calculateEOS(staff);
                                                    console.log('Displaying EOS for staff:', staff.name, staff.status, eos);
                                                    return <FontCurrency amount={eos} />;
                                                })()}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <button
                                                    onClick={() => openStaffDetailModal(staff)}
                                                    className="text-green-600 hover:text-green-900 mr-2"
                                                >
                                                    View Details
                                                </button>
                                                <button
                                                    onClick={() => handleEditStaff(staff)}
                                                    className="text-blue-600 hover:text-blue-900"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteStaff(staff.id)}
                                                    className="text-red-600 hover:text-red-900"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <p className="text-gray-500">No staff records available</p>
                            <button
                                onClick={() => setShowStaffForm(true)}
                                className="mt-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                            >
                                Add your first staff member
                            </button>
                        </div>
                    )}
                </div>
            ) : activeTab === 'salary' ? (
                <div className={`rounded-lg shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                    <div className={`flex justify-between items-center p-4 ${isDarkMode ? 'border-gray-700' : 'border-b'}`}>
                        <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Salary Records</h2>
                        <button
                            onClick={() => setShowSalaryForm(true)}
                            className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                        >
                            Add Salary Record
                        </button>
                    </div>
                    
                    {localSalaries.length > 0 ? (
                        <div className="overflow-x-auto">
                            {/* Group salaries by month */}
                            {(() => {
                                // Group salaries by month/year
                                const groupedSalaries: { [key: string]: StaffSalary[] } = {};
                                localSalaries.forEach(salary => {
                                    const date = new Date(salary.date);
                                    const monthYear = `${date.toLocaleString('default', { month: 'long' })} ${date.getFullYear()}`;
                                    if (!groupedSalaries[monthYear]) {
                                        groupedSalaries[monthYear] = [];
                                    }
                                    groupedSalaries[monthYear].push(salary);
                                });
                                
                                // Sort months in descending order (newest first)
                                const sortedMonths = Object.keys(groupedSalaries).sort((a, b) => {
                                    const [monthA, yearA] = a.split(' ');
                                    const [monthB, yearB] = b.split(' ');
                                    const dateA = new Date(`${monthA} 1, ${yearA}`);
                                    const dateB = new Date(`${monthB} 1, ${yearB}`);
                                    return dateB.getTime() - dateA.getTime();
                                });
                                
                                return (
                                    <div className="space-y-6 p-4">
                                        {sortedMonths.map(month => (
                                            <div key={month} className={`rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'} p-4`}>
                                                <h3 className={`text-lg font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{month}</h3>
                                                <div className="overflow-x-auto">
                                                    <table className="w-full">
                                                        <thead className={`${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                                            <tr>
                                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Staff Name</th>
                                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Date</th>
                                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Basic Salary</th>
                                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Other Allowance</th>
                                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Overtime</th>
                                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Absent Days</th>
                                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Outstanding Deduction</th>
                                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Advance Deduction</th>
                                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Deduction Reason</th>
                                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total Amount</th>
                                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-gray-200">
                                                            {groupedSalaries[month].map((salary) => {
                                                                const staff = getStaffById(salary.staffId);
                                                                const outstandingDeduction = calculateOutstandingPettyCash(salary.staffId);
                                                                return (
                                                                    <tr key={salary.id} className="hover:bg-gray-50">
                                                                        <td className={`px-6 py-4 whitespace-nowrap text-right font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                                            {staff ? staff.name : 'Unknown Staff'}
                                                                        </td>
                                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                                            {formatDate(salary.date)}
                                                                        </td>
                                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                                            <FontCurrency amount={salary.basicSalary} />
                                                                        </td>
                                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                                            <FontCurrency amount={salary.otherAllowance || 0} />
                                                                        </td>
                                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                                            {salary.overtimeHours || 0} hrs
                                                                        </td>
                                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                                            {salary.absentDays || 0} days
                                                                        </td>
                                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                                            <FontCurrency amount={outstandingDeduction} />
                                                                        </td>
                                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                                            <FontCurrency amount={salary.advanceDeduction || 0} />
                                                                        </td>
                                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                                            {salary.advanceDeductionReason || ''}
                                                                        </td>
                                                                        <td className="px-6 py-4 whitespace-nowrap text-right font-semibold">
                                                                            <FontCurrency amount={salary.totalAmount} />
                                                                        </td>
                                                                        <td className="px-6 py-4 whitespace-nowrap text-right space-x-2">
                                                                            <button
                                                                                onClick={() => printSalaryDetails(salary)}
                                                                                className="text-blue-600 hover:text-blue-900"
                                                                            >
                                                                                Print
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleEditSalary(salary)}
                                                                                className="text-blue-600 hover:text-blue-900"
                                                                            >
                                                                                Edit
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleDeleteSalary(salary.id)}
                                                                                className="text-red-600 hover:text-red-900"
                                                                            >
                                                                                Delete
                                                                            </button>
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                );
                            })()}
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <p className="text-gray-500">No salary records available</p>
                            <button
                                onClick={() => setShowSalaryForm(true)}
                                className="mt-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                            >
                                Add your first salary record
                            </button>
                        </div>
                    )}
                </div>
            ) : activeTab === 'vacation' ? (
                <div className={`rounded-lg shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                    <div className={`flex justify-between items-center p-4 ${isDarkMode ? 'border-gray-700' : 'border-b'}`}>
                        <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Vacation Records</h2>
                        <div className="space-x-2">
                            <button
                                onClick={() => setShowLeaveForm(true)}
                                className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                            >
                                Add Leave Record
                            </button>
                            <button
                                onClick={() => setShowLeaveSalaryForm(true)}
                                className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                            >
                                Add Leave Benefit
                            </button>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-4">
                        {/* Leave Records */}
                        <div className={`rounded-lg p-4 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                            <h3 className={`text-md font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Leave Records</h3>
                            {localLeaveRecords.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className={`${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                            <tr>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Staff</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Type</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Days Requested</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Approved Leave Days</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Status</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className={`divide-y ${isDarkMode ? 'divide-gray-600' : 'divide-gray-200'}`}>
                                            {localLeaveRecords.map((leave) => (
                                                <tr key={leave.id} className={`${isDarkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-100'}`}>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {getStaffName(leave.staffId)}
                                                    </td>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {leave.leaveType}
                                                    </td>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {(leave as any).daysRequested ?? leave.days ?? 0}
                                                    </td>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {leave.status === 'approved'
                                                            ? ((leave as any).approvedDays ?? (leave as any).approved_days ?? (leave as any).daysRequested ?? leave.days ?? 0)
                                                            : '-'}
                                                    </td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-sm">
                                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                            leave.status === 'approved' 
                                                                ? (isDarkMode ? 'bg-green-800 text-green-100' : 'bg-green-100 text-green-800') 
                                                                : leave.status === 'rejected' 
                                                                    ? (isDarkMode ? 'bg-red-800 text-red-100' : 'bg-red-100 text-red-800') 
                                                                    : (isDarkMode ? 'bg-yellow-800 text-yellow-100' : 'bg-yellow-100 text-yellow-800')
                                                        }`}>
                                                            {leave.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-sm space-x-2">
                                                        <button
                                                            onClick={() => handleEditLeave(leave)}
                                                            className={`${
                                                                isDarkMode 
                                                                    ? 'text-blue-400 hover:text-blue-300' 
                                                                    : 'text-blue-600 hover:text-blue-900'
                                                            }`}
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteLeave(leave.id)}
                                                            className={`${
                                                                isDarkMode 
                                                                    ? 'text-red-400 hover:text-red-300' 
                                                                    : 'text-red-600 hover:text-red-900'
                                                            }`}
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center py-4">
                                    <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>No leave records available</p>
                                    <button
                                        onClick={() => setShowLeaveForm(true)}
                                        className="mt-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        Add your first leave record
                                    </button>
                                </div>
                            )}
                        </div>
                        
                        {/* Leave Benefits */}
                        <div className={`rounded-lg p-4 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                            <h3 className={`text-md font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Leave Benefits</h3>
                            {localLeaveSalaryRecords.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className={`${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                            <tr>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Staff</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Type</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Amount</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Status</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className={`divide-y ${isDarkMode ? 'divide-gray-600' : 'divide-gray-200'}`}>
                                            {localLeaveSalaryRecords.map((leaveSalary) => (
                                                <tr key={leaveSalary.id} className={`${isDarkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-100'}`}>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {getStaffName(leaveSalary.staffId)}
                                                    </td>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {leaveSalary.amount === 1500.00 ? 'Air Ticket' : 'Leave Salary'}
                                                    </td>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        <FontCurrency amount={leaveSalary.amount || 0} />
                                                    </td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-sm">
                                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                            leaveSalary.status === 'paid' 
                                                                ? (isDarkMode ? 'bg-green-800 text-green-100' : 'bg-green-100 text-green-800') 
                                                                : leaveSalary.status === 'claimed' 
                                                                    ? (isDarkMode ? 'bg-blue-800 text-blue-100' : 'bg-blue-100 text-blue-800') 
                                                                    : (isDarkMode ? 'bg-yellow-800 text-yellow-100' : 'bg-yellow-100 text-yellow-800')
                                                        }`}>
                                                            {leaveSalary.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-sm space-x-2">
                                                        <button
                                                            onClick={() => handleEditLeaveSalary(leaveSalary)}
                                                            className={`${
                                                                isDarkMode 
                                                                    ? 'text-blue-400 hover:text-blue-300' 
                                                                    : 'text-blue-600 hover:text-blue-900'
                                                            }`}
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteLeaveSalary(leaveSalary.id)}
                                                            className={`${
                                                                isDarkMode 
                                                                    ? 'text-red-400 hover:text-red-300' 
                                                                    : 'text-red-600 hover:text-red-900'
                                                            }`}
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center py-4">
                                    <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>No leave benefits available</p>
                                    <button
                                        onClick={() => setShowLeaveSalaryForm(true)}
                                        className="mt-2 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                                    >
                                        Add your first leave benefit
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                <div className={`rounded-lg shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                    <div className={`flex justify-between items-center p-4 ${isDarkMode ? 'border-gray-700' : 'border-b'}`}>
                        <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Vacation Records</h2>
                        <div className="space-x-2">
                            <button
                                onClick={() => setShowLeaveForm(true)}
                                className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                            >
                                Add Leave Record
                            </button>
                            <button
                                onClick={() => setShowLeaveSalaryForm(true)}
                                className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                            >
                                Add Leave Benefit
                            </button>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-4">
                        {/* Leave Records */}
                        <div className={`rounded-lg p-4 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                            <h3 className={`text-md font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Leave Records</h3>
                            {localLeaveRecords.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className={`${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                            <tr>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Staff</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Type</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Days Requested</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Approved Leave Days</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Status</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className={`divide-y ${isDarkMode ? 'divide-gray-600' : 'divide-gray-200'}`}>
                                            {localLeaveRecords.map((leave) => (
                                                <tr key={leave.id} className={`${isDarkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-100'}`}>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {getStaffName(leave.staffId)}
                                                    </td>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {leave.leaveType}
                                                    </td>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {(leave as any).daysRequested ?? leave.days ?? 0}
                                                    </td>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {leave.status === 'approved'
                                                            ? ((leave as any).approvedDays ?? (leave as any).approved_days ?? (leave as any).daysRequested ?? leave.days ?? 0)
                                                            : '-'}
                                                    </td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-sm">
                                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                            leave.status === 'approved' 
                                                                ? (isDarkMode ? 'bg-green-800 text-green-100' : 'bg-green-100 text-green-800') 
                                                                : leave.status === 'rejected' 
                                                                    ? (isDarkMode ? 'bg-red-800 text-red-100' : 'bg-red-100 text-red-800') 
                                                                    : (isDarkMode ? 'bg-yellow-800 text-yellow-100' : 'bg-yellow-100 text-yellow-800')
                                                        }`}>
                                                            {leave.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-sm space-x-2">
                                                        <button
                                                            onClick={() => handleEditLeave(leave)}
                                                            className={`${
                                                                isDarkMode 
                                                                    ? 'text-blue-400 hover:text-blue-300' 
                                                                    : 'text-blue-600 hover:text-blue-900'
                                                            }`}
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteLeave(leave.id)}
                                                            className={`${
                                                                isDarkMode 
                                                                    ? 'text-red-400 hover:text-red-300' 
                                                                    : 'text-red-600 hover:text-red-900'
                                                            }`}
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center py-4">
                                    <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>No leave records available</p>
                                    <button
                                        onClick={() => setShowLeaveForm(true)}
                                        className="mt-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        Add your first leave record
                                    </button>
                                </div>
                            )}
                        </div>
                        
                        {/* Leave Benefits */}
                        <div className={`rounded-lg p-4 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                            <h3 className={`text-md font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Leave Benefits</h3>
                            {localLeaveSalaryRecords.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className={`${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                            <tr>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Staff</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Type</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Amount</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Status</th>
                                                <th className={`px-4 py-2 text-left text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className={`divide-y ${isDarkMode ? 'divide-gray-600' : 'divide-gray-200'}`}>
                                            {localLeaveSalaryRecords.map((leaveSalary) => (
                                                <tr key={leaveSalary.id} className={`${isDarkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-100'}`}>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {getStaffName(leaveSalary.staffId)}
                                                    </td>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        {leaveSalary.amount === 1500.00 ? 'Air Ticket' : 'Leave Salary'}
                                                    </td>
                                                    <td className={`px-4 py-2 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                                                        <FontCurrency amount={leaveSalary.amount || 0} />
                                                    </td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-sm">
                                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                            leaveSalary.status === 'paid' 
                                                                ? (isDarkMode ? 'bg-green-800 text-green-100' : 'bg-green-100 text-green-800') 
                                                                : leaveSalary.status === 'claimed' 
                                                                    ? (isDarkMode ? 'bg-blue-800 text-blue-100' : 'bg-blue-100 text-blue-800') 
                                                                    : (isDarkMode ? 'bg-yellow-800 text-yellow-100' : 'bg-yellow-100 text-yellow-800')
                                                        }`}>
                                                            {leaveSalary.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2 whitespace-nowrap text-sm space-x-2">
                                                        <button
                                                            onClick={() => handleEditLeaveSalary(leaveSalary)}
                                                            className={`${
                                                                isDarkMode 
                                                                    ? 'text-blue-400 hover:text-blue-300' 
                                                                    : 'text-blue-600 hover:text-blue-900'
                                                            }`}
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteLeaveSalary(leaveSalary.id)}
                                                            className={`${
                                                                isDarkMode 
                                                                    ? 'text-red-400 hover:text-red-300' 
                                                                    : 'text-red-600 hover:text-red-900'
                                                            }`}
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center py-4">
                                    <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>No leave benefits available</p>
                                    <button
                                        onClick={() => setShowLeaveSalaryForm(true)}
                                        className="mt-2 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                                    >
                                        Add your first leave benefit
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Staff Form Modal */}
            {showStaffForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingStaff ? 'Edit Staff Member' : 'Add New Staff Member'}
                            </h2>
                            <form onSubmit={handleStaffSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff Code</label>
                                    <input
                                        type="text"
                                        value={staffFormData.staffCode}
                                        onChange={(e) => setStaffFormData({ ...staffFormData, staffCode: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Name</label>
                                    <input
                                        type="text"
                                        value={staffFormData.name}
                                        onChange={(e) => setStaffFormData({ ...staffFormData, name: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Role</label>
                                    <input
                                        type="text"
                                        value={staffFormData.role}
                                        onChange={(e) => setStaffFormData({ ...staffFormData, role: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Basic Salary</label>
                                        <input
                                            type="text"
                                            value={staffFormData.basicSalary}
                                            onChange={(e) => setStaffFormData({ ...staffFormData, basicSalary: parseCurrency(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Other Allowance</label>
                                        <input
                                            type="text"
                                            value={staffFormData.otherAllowance}
                                            onChange={(e) => setStaffFormData({ ...staffFormData, otherAllowance: parseCurrency(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Joining Date</label>
                                    <input
                                        type="date"
                                        value={staffFormData.joiningDate}
                                        onChange={(e) => setStaffFormData({ ...staffFormData, joiningDate: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                    <select
                                        value={staffFormData.status}
                                        onChange={(e) => setStaffFormData({ ...staffFormData, status: e.target.value as 'active' | 'resigned' | 'terminated' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="active">Active</option>
                                        <option value="resigned">Resigned</option>
                                        <option value="terminated">Terminated</option>
                                    </select>
                                </div>
                                
                                {/* Termination, Resignation and Last Working Date - Only for resigned or terminated staff */}
                                {(staffFormData.status === 'resigned' || staffFormData.status === 'terminated') && (
                                    <>
                                        {/* Last Working Date - Required for resigned or terminated staff */}
                                        <div>
                                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Last Working Date *
                                            </label>
                                            <input
                                                type="date"
                                                value={staffFormData.lastWorkingDate}
                                                onChange={(e) => setStaffFormData({ ...staffFormData, lastWorkingDate: e.target.value })}
                                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                                required
                                            />
                                        </div>
                                        
                                        {/* Resignation Date - Only for resigned staff */}
                                        {staffFormData.status === 'resigned' && (
                                            <div>
                                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Resignation Date</label>
                                                <input
                                                    type="date"
                                                    value={staffFormData.resignationDate}
                                                    onChange={(e) => setStaffFormData({ ...staffFormData, resignationDate: e.target.value })}
                                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                                />
                                            </div>
                                        )}
                                        
                                        {/* Termination Date - Only for terminated staff */}
                                        {staffFormData.status === 'terminated' && (
                                            <div>
                                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Termination Date</label>
                                                <input
                                                    type="date"
                                                    value={staffFormData.terminationDate}
                                                    onChange={(e) => setStaffFormData({ ...staffFormData, terminationDate: e.target.value })}
                                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                                />
                                            </div>
                                        )}
                                    </>
                                )}
                                
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>IQAMA Number</label>
                                    <input
                                        type="text"
                                        value={staffFormData.iqamaNumber}
                                        onChange={(e) => setStaffFormData({ ...staffFormData, iqamaNumber: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>
                                <div className="flex items-center space-x-2">
                                    <input
                                        type="checkbox"
                                        checked={staffFormData.hasCompanyInsurance}
                                        onChange={(e) => setStaffFormData({ ...staffFormData, hasCompanyInsurance: e.target.checked })}
                                        className={`w-4 h-4 focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                    <label className={`block text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Has Company Insurance</label>
                                </div>
                                
                                {/* Insurance Company and Dates - Only if has company insurance */}
                                {staffFormData.hasCompanyInsurance && (
                                    <>
                                        <div>
                                            <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Insurance Company</label>
                                            <input
                                                type="text"
                                                value={staffFormData.insuranceCompany}
                                                onChange={(e) => setStaffFormData({ ...staffFormData, insuranceCompany: e.target.value })}
                                                className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            />
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff Advance Deduction</label>
                                                <input
                                                    type="date"
                                                    value={staffFormData.insuranceStartDate}
                                                    onChange={(e) => setStaffFormData({ ...staffFormData, insuranceStartDate: e.target.value })}
                                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                                />
                                            </div>
                                            <div>
                                                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Insurance End Date</label>
                                                <input
                                                    type="date"
                                                    value={staffFormData.insuranceEndDate}
                                                    onChange={(e) => setStaffFormData({ ...staffFormData, insuranceEndDate: e.target.value })}
                                                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetStaffForm}
                                        className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingStaff ? 'Update Staff' : 'Add Staff'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Salary Form Modal */}
            {showSalaryForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingSalary ? 'Edit Salary Record' : 'Add New Salary Record'}
                            </h2>
                            <form onSubmit={handleSalarySubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff Name</label>
                                    <select
                                        value={salaryFormData.staffId}
                                        onChange={(e) => {
                                            const selectedStaff = localStaffList.find(staff => staff.id === e.target.value);
                                            setSalaryFormData({ 
                                                ...salaryFormData, 
                                                staffId: e.target.value,
                                                basicSalary: selectedStaff ? (selectedStaff.basicSalary || 0) : salaryFormData.basicSalary,
                                                otherAllowance: selectedStaff ? (selectedStaff.otherAllowance || 0) : salaryFormData.otherAllowance
                                            });
                                        }}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="">Select Staff</option>
                                        {localStaffList.map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                                    <input
                                        type="date"
                                        value={salaryFormData.date}
                                        onChange={(e) => setSalaryFormData({ ...salaryFormData, date: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Basic Salary</label>
                                        <input
                                            type="text"
                                            value={salaryFormData.basicSalary}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, basicSalary: parseCurrency(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Other Allowance</label>
                                        <input
                                            type="text"
                                            value={salaryFormData.otherAllowance}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, otherAllowance: parseCurrency(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Absent Days</label>
                                        <input
                                            type="number"
                                            value={salaryFormData.absentDays}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, absentDays: parseInt(e.target.value, 10) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Overtime Hours</label>
                                        <input
                                            type="number"
                                            value={salaryFormData.overtimeHours}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, overtimeHours: parseInt(e.target.value, 10) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff Advance Deduction</label>
                                        <input
                                            type="number"
                                            value={salaryFormData.advanceDeduction || 0}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, advanceDeduction: parseFloat(e.target.value) || 0 })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Project</label>
                                        <select
                                            value={salaryFormData.projectId}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, projectId: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        >
                                            <option value="">Select Project</option>
                                            {projects.map((project) => (
                                                <option key={project.id} value={project.id}>
                                                    {project.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Advance Deduction Reason</label>
                                    <input
                                        type="text"
                                        value={salaryFormData.advanceDeductionReason || ''}
                                        onChange={(e) => setSalaryFormData({ ...salaryFormData, advanceDeductionReason: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        placeholder="Reason for advance deduction"
                                    />
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetSalaryForm}
                                        className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingSalary ? 'Update Salary' : 'Add Salary'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Leave Form Modal */}
            {showLeaveForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingLeave ? 'Edit Leave Record' : 'Add New Leave Record'}
                            </h2>
                            <form onSubmit={handleLeaveSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff Name</label>
                                    <select
                                        value={leaveFormData.staffId}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, staffId: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="">Select Staff</option>
                                        {localStaffList.map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Start Date</label>
                                        <input
                                            type="date"
                                            value={leaveFormData.startDate}
                                            onChange={(e) => setLeaveFormData({ ...leaveFormData, startDate: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>End Date</label>
                                        <input
                                            type="date"
                                            value={leaveFormData.endDate}
                                            onChange={(e) => setLeaveFormData({ ...leaveFormData, endDate: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Leave Type</label>
                                    <select
                                        value={leaveFormData.leaveType}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, leaveType: e.target.value as 'annual' | 'sick' | 'emergency' | 'unpaid' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="annual">Annual Leave</option>
                                        <option value="sick">Sick Leave</option>
                                        <option value="emergency">Emergency Leave</option>
                                        <option value="unpaid">Unpaid Leave</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                    <select
                                        value={leaveFormData.status}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, status: e.target.value as 'pending' | 'approved' | 'rejected' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="approved">Approved</option>
                                        <option value="rejected">Rejected</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Reason</label>
                                    <textarea
                                        value={leaveFormData.reason}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, reason: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetLeaveForm}
                                        className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingLeave ? 'Update Leave' : 'Add Leave'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Leave Salary Form Modal */}
            {showLeaveSalaryForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingLeaveSalary ? 'Edit Leave Benefit' : 'Add New Leave Benefit'}
                            </h2>
                            <form onSubmit={handleLeaveSalarySubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff</label>
                                    <select
                                        value={leaveSalaryFormData.staffId}
                                        onChange={(e) => setLeaveSalaryFormData({ ...leaveSalaryFormData, staffId: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="">Select Staff</option>
                                        {localStaffList.map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Benefit Type</label>
                                    <select
                                        value={leaveSalaryFormData.amount === 1500.00 ? 'airticket' : 'leavesalary'}
                                        onChange={(e) => {
                                            if (e.target.value === 'airticket') {
                                                setLeaveSalaryFormData({ ...leaveSalaryFormData, amount: 1500.00, days: 0 });
                                            } else {
                                                // Calculate one month salary for the selected staff
                                                const staff = localStaffList.find(s => s.id === leaveSalaryFormData.staffId);
                                                const monthlySalary = staff ? (staff.basicSalary || 0) + (staff.otherAllowance || 0) : 0;
                                                setLeaveSalaryFormData({ ...leaveSalaryFormData, amount: monthlySalary, days: 30 });
                                            }
                                        }}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="leavesalary">Leave Salary (One Month)</option>
                                        <option value="airticket">Air Ticket (1500.00)</option>
                                    </select>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Days</label>
                                        <input
                                            type="number"
                                            value={leaveSalaryFormData.days}
                                            onChange={(e) => setLeaveSalaryFormData({ ...leaveSalaryFormData, days: parseInt(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</label>
                                        <input
                                            type="text"
                                            value={formatCurrency(leaveSalaryFormData.amount)}
                                            onChange={(e) => {
                                                const parsedValue = parseCurrency(e.target.value);
                                                setLeaveSalaryFormData({ ...leaveSalaryFormData, amount: parsedValue });
                                            }}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                                    <input
                                        type="date"
                                        value={leaveSalaryFormData.date}
                                        onChange={(e) => setLeaveSalaryFormData({ ...leaveSalaryFormData, date: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                    <select
                                        value={leaveSalaryFormData.status}
                                        onChange={(e) => setLeaveSalaryFormData({ ...leaveSalaryFormData, status: e.target.value as 'pending' | 'processed' | 'paid' | 'claimed' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="claimed">Claimed</option>
                                        <option value="paid">Paid</option>
                                    </select>
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetLeaveSalaryForm}
                                        className={`px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingLeaveSalary ? 'Update' : 'Create'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Salary Form Modal */}
            {showSalaryForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingSalary ? 'Edit Salary Record' : 'Add New Salary Record'}
                            </h2>
                            <form onSubmit={handleSalarySubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff</label>
                                    <select
                                        value={salaryFormData.staffId}
                                        onChange={(e) => setSalaryFormData({ ...salaryFormData, staffId: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="">Select Staff</option>
                                        {localStaffList.map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                                    <input
                                        type="date"
                                        value={salaryFormData.date}
                                        onChange={(e) => setSalaryFormData({ ...salaryFormData, date: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Basic Salary</label>
                                        <input
                                            type="text"
                                            value={formatCurrency(salaryFormData.basicSalary)}
                                            onChange={(e) => {
                                                const parsedValue = parseCurrency(e.target.value);
                                                setSalaryFormData({ ...salaryFormData, basicSalary: parsedValue });
                                            }}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Other Allowance</label>
                                        <input
                                            type="text"
                                            value={formatCurrency(salaryFormData.otherAllowance)}
                                            onChange={(e) => {
                                                const parsedValue = parseCurrency(e.target.value);
                                                setSalaryFormData({ ...salaryFormData, otherAllowance: parsedValue });
                                            }}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Absent Days</label>
                                        <input
                                            type="number"
                                            value={salaryFormData.absentDays}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, absentDays: parseInt(e.target.value, 10) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Overtime Hours</label>
                                        <input
                                            type="number"
                                            value={salaryFormData.overtimeHours}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, overtimeHours: parseInt(e.target.value, 10) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Project</label>
                                    <select
                                        value={salaryFormData.projectId}
                                        onChange={(e) => setSalaryFormData({ ...salaryFormData, projectId: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="">Select Project</option>
                                        {projects.map((project) => (
                                            <option key={project.id} value={project.id}>
                                                {project.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex justify-end space-x-4">
                                    <button
                                        type="button"
                                        onClick={resetSalaryForm}
                                        className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingSalary ? 'Update Salary' : 'Add Salary'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Leave Form Modal */}
            {showLeaveForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingLeave ? 'Edit Leave Record' : 'Add New Leave Record'}
                            </h2>
                            <form onSubmit={handleLeaveSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff</label>
                                    <select
                                        value={leaveFormData.staffId}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, staffId: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="">Select Staff</option>
                                        {localStaffList.map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Start Date</label>
                                    <input
                                        type="date"
                                        value={leaveFormData.startDate}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, startDate: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>End Date</label>
                                    <input
                                        type="date"
                                        value={leaveFormData.endDate}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, endDate: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Leave Type</label>
                                    <select
                                        value={leaveFormData.leaveType}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, leaveType: e.target.value as 'annual' | 'sick' | 'emergency' | 'unpaid' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="annual">Annual Leave</option>
                                        <option value="sick">Sick Leave</option>
                                        <option value="emergency">Emergency Leave</option>
                                        <option value="unpaid">Unpaid Leave</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                    <select
                                        value={leaveFormData.status}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, status: e.target.value as 'pending' | 'approved' | 'rejected' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="approved">Approved</option>
                                        <option value="rejected">Rejected</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Reason</label>
                                    <textarea
                                        value={leaveFormData.reason}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, reason: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    />
                                </div>
                                <div className="flex justify-end space-x-4">
                                    <button
                                        type="button"
                                        onClick={resetLeaveForm}
                                        className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingLeave ? 'Update Leave' : 'Add Leave'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}



            {/* Salary Form Modal */}
            {showSalaryForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingSalary ? 'Edit Salary Record' : 'Add New Salary Record'}
                            </h2>
                            <form onSubmit={handleSalarySubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff Member</label>
                                    <select
                                        value={salaryFormData.staffId}
                                        onChange={(e) => {
                                            const selectedStaff = localStaffList.find(staff => staff.id === e.target.value);
                                            setSalaryFormData({ 
                                                ...salaryFormData, 
                                                staffId: e.target.value,
                                                basicSalary: selectedStaff ? (selectedStaff.basicSalary || 0) : salaryFormData.basicSalary,
                                                otherAllowance: selectedStaff ? (selectedStaff.otherAllowance || 0) : salaryFormData.otherAllowance
                                            });
                                        }}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="">Select Staff</option>
                                        {localStaffList.map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                                    <input
                                        type="date"
                                        value={salaryFormData.date}
                                        onChange={(e) => setSalaryFormData({ ...salaryFormData, date: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Basic Salary</label>
                                        <input
                                            type="text"
                                            value={formatCurrency(salaryFormData.basicSalary)}
                                            onChange={(e) => {
                                                const parsedValue = parseCurrency(e.target.value);
                                                setSalaryFormData({ ...salaryFormData, basicSalary: parsedValue });
                                            }}
                                            onBlur={(e) => {
                                                // Format the value when user leaves the field
                                                const parsedValue = parseCurrency(e.target.value);
                                                setSalaryFormData({ ...salaryFormData, basicSalary: parsedValue });
                                            }}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Other Allowance</label>
                                        <input
                                            type="text"
                                            value={formatCurrency(salaryFormData.otherAllowance)}
                                            onChange={(e) => {
                                                const parsedValue = parseCurrency(e.target.value);
                                                setSalaryFormData({ ...salaryFormData, otherAllowance: parsedValue });
                                            }}
                                            onBlur={(e) => {
                                                // Format the value when user leaves the field
                                                const parsedValue = parseCurrency(e.target.value);
                                                setSalaryFormData({ ...salaryFormData, otherAllowance: parsedValue });
                                            }}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Absent Days</label>
                                        <input
                                            type="number"
                                            value={salaryFormData.absentDays}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, absentDays: Number(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Overtime Hours</label>
                                        <input
                                            type="number"
                                            value={salaryFormData.overtimeHours}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, overtimeHours: Number(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Advance Deduction</label>
                                        <input
                                            type="number"
                                            value={salaryFormData.advanceDeduction || 0}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, advanceDeduction: parseFloat(e.target.value) || 0 })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Project</label>
                                        <select
                                            value={salaryFormData.projectId}
                                            onChange={(e) => setSalaryFormData({ ...salaryFormData, projectId: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        >
                                            <option value="">Select Project</option>
                                            {projects.map((project) => (
                                                <option key={project.id} value={project.id}>
                                                    {project.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Advance Deduction Reason</label>
                                    <input
                                        type="text"
                                        value={salaryFormData.advanceDeductionReason || ''}
                                        onChange={(e) => setSalaryFormData({ ...salaryFormData, advanceDeductionReason: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        placeholder="Reason for advance deduction"
                                    />
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetSalaryForm}
                                        className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingSalary ? 'Update Salary' : 'Add Salary'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Leave Form Modal */}
            {showLeaveForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingLeave ? 'Edit Leave Record' : 'Add New Leave Record'}
                            </h2>
                            <form onSubmit={handleLeaveSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff</label>
                                    <select
                                        value={leaveFormData.staffId}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, staffId: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="">Select Staff</option>
                                        {localStaffList.map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Leave Type</label>
                                    <select
                                        value={leaveFormData.leaveType}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, leaveType: e.target.value as 'annual' | 'sick' | 'casual' | 'maternity' | 'paternity' | 'unpaid' | 'emergency' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="annual">Annual Leave</option>
                                        <option value="sick">Sick Leave</option>
                                        <option value="emergency">Emergency Leave</option>
                                        <option value="unpaid">Unpaid Leave</option>
                                    </select>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Start Date</label>
                                        <input
                                            type="date"
                                            value={leaveFormData.startDate}
                                            onChange={(e) => setLeaveFormData({ ...leaveFormData, startDate: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>End Date</label>
                                        <input
                                            type="date"
                                            value={leaveFormData.endDate}
                                            onChange={(e) => setLeaveFormData({ ...leaveFormData, endDate: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                    <select
                                        value={leaveFormData.status}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, status: e.target.value as 'pending' | 'approved' | 'rejected' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="approved">Approved</option>
                                        <option value="rejected">Rejected</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Reason</label>
                                    <textarea
                                        value={leaveFormData.reason}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, reason: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        rows={3}
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Year</label>
                                    <input
                                        type="number"
                                        value={leaveFormData.year}
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, year: parseInt(e.target.value) })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetLeaveForm}
                                        className={`px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingLeave ? 'Update' : 'Create'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Leave Salary Form Modal */}
            {showLeaveSalaryForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingLeaveSalary ? 'Edit Leave Benefit' : 'Add New Leave Benefit'}
                            </h2>
                            <form onSubmit={handleLeaveSalarySubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff</label>
                                    <select
                                        value={leaveSalaryFormData.staffId}
                                        onChange={(e) => setLeaveSalaryFormData({ ...leaveSalaryFormData, staffId: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="">Select Staff</option>
                                        {localStaffList.map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Benefit Type</label>
                                    <select
                                        value={leaveSalaryFormData.amount === 1500.00 ? 'airticket' : 'leavesalary'}
                                        onChange={(e) => {
                                            if (e.target.value === 'airticket') {
                                                setLeaveSalaryFormData({ ...leaveSalaryFormData, amount: 1500.00, days: 0 });
                                            } else {
                                                // Calculate one month salary for the selected staff
                                                const staff = localStaffList.find(s => s.id === leaveSalaryFormData.staffId);
                                                const monthlySalary = staff ? (staff.basicSalary || 0) + (staff.otherAllowance || 0) : 0;
                                                setLeaveSalaryFormData({ ...leaveSalaryFormData, amount: monthlySalary, days: 30 });
                                            }
                                        }}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="leavesalary">Leave Salary (One Month)</option>
                                        <option value="airticket">Air Ticket (1500.00)</option>
                                    </select>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Days</label>
                                        <input
                                            type="number"
                                            value={leaveSalaryFormData.days}
                                            onChange={(e) => setLeaveSalaryFormData({ ...leaveSalaryFormData, days: parseInt(e.target.value) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</label>
                                        <input
                                            type="text"
                                            value={formatCurrency(leaveSalaryFormData.amount)}
                                            onChange={(e) => {
                                                const parsedValue = parseCurrency(e.target.value);
                                                setLeaveSalaryFormData({ ...leaveSalaryFormData, amount: parsedValue });
                                            }}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                                    <input
                                        type="date"
                                        value={leaveSalaryFormData.date}
                                        onChange={(e) => setLeaveSalaryFormData({ ...leaveSalaryFormData, date: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                    <select
                                        value={leaveSalaryFormData.status}
                                        onChange={(e) => setLeaveSalaryFormData({ ...leaveSalaryFormData, status: e.target.value as 'pending' | 'processed' | 'paid' | 'claimed' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="claimed">Claimed</option>
                                        <option value="paid">Paid</option>
                                    </select>
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetLeaveSalaryForm}
                                        className={`px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingLeaveSalary ? 'Update' : 'Create'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {selectedStaff && (
                <StaffDetailModal
                    staff={selectedStaff}
                    salaries={localSalaries}
                    pettyCashRecords={pettyCashRecords}
                    leaveRecords={localLeaveRecords as any}
                    leaveSalaryRecords={localLeaveSalaryRecords as any}
                    isOpen={showStaffDetailModal}
                    onClose={() => setShowStaffDetailModal(false)}
                    isDarkMode={isDarkMode}
                />
            )}
        </div>
    );
};

export default StaffManagement;
