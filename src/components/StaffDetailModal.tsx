import * as React from 'react';
import { Staff, StaffSalary, PettyCashEntry } from '../types';
import { Leave, LeaveSalary } from '../types/models';
import { FontCurrency } from './Currency';

interface StaffDetailModalProps {
    staff: Staff;
    salaries: StaffSalary[];
    pettyCashRecords?: PettyCashEntry[];
    leaveRecords: Leave[];
    leaveSalaryRecords: LeaveSalary[];
    isOpen: boolean;
    onClose: () => void;
    isDarkMode?: boolean;
}

const StaffDetailModal: React.FC<StaffDetailModalProps> = ({ 
    staff, 
    salaries, 
    pettyCashRecords = [],
    leaveRecords, 
    leaveSalaryRecords, 
    isOpen, 
    onClose,
    isDarkMode = false 
}) => {
    if (!isOpen) return null;

    // Calculate total EOS benefit
    const calculateEOS = (staff: Staff): number => {
        if (!staff.joiningDate) return 0;

        const joiningDate = new Date(staff.joiningDate);
        let endDate: Date;
        
        if (staff.status === 'active') {
            endDate = new Date();
        } else {
            endDate = staff.lastWorkingDate ? new Date(staff.lastWorkingDate) : new Date();
        }

        if (isNaN(joiningDate.getTime()) || isNaN(endDate.getTime())) {
            return 0;
        }

        const totalServiceMs = endDate.getTime() - joiningDate.getTime();
        const totalServiceYears = totalServiceMs / (1000 * 60 * 60 * 24 * 365.25);

        const monthlySalary = staff.basicSalary + (staff.otherAllowance || 0);
        
        if (totalServiceYears <= 5) {
            return (monthlySalary / 30) * 15 * totalServiceYears;
        } else {
            const firstFiveYearsEOS = (monthlySalary / 30) * 15 * 5;
            const remainingYearsEOS = (monthlySalary / 30) * 30 * (totalServiceYears - 5);
            return firstFiveYearsEOS + remainingYearsEOS;
        }
    };

    // Get staff's leave records
    const staffLeaveRecords = leaveRecords.filter(leave => leave.staffId === staff.id);
    
    // Get staff's salary records
    const staffSalaries = salaries.filter(salary => salary.staffId === staff.id);
    
    // Get staff's leave salary records
    const staffLeaveSalaries = leaveSalaryRecords.filter(leaveSalary => leaveSalary.staffId === staff.id);

    // Calculate current petty cash outstanding directly from petty cash records
    const staffPettyCashOutstanding = pettyCashRecords
        .filter((record) =>
            String(record.staffId || '') === String(staff.id) &&
            Boolean(record.isOutstanding) &&
            Number(record.outstandingAmount || 0) > 0
        )
        .reduce((total, record) => total + Number(record.outstandingAmount || 0), 0);
    
    // Calculate total leave days taken
    const totalLeaveDays = staffLeaveRecords.reduce((total, leave) => total + (leave.days || 0), 0);
    
    // Get last month's salary
    const getLastMonthSalary = (): StaffSalary | null => {
        if (staffSalaries.length === 0) return null;
        
        // Sort salaries by date descending
        const sortedSalaries = [...staffSalaries].sort((a, b) => 
            new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        
        return sortedSalaries[0] || null;
    };
    
    const lastMonthSalary = getLastMonthSalary();
    
    // Format date
    const formatDate = (dateString: string) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString();
    };

    // Print staff details
    const printStaffDetails = () => {
        window.print();
    };

    // Calculate annual leave entitlement (30 days per year)
    const calculateAnnualLeaveEntitlement = (): number => {
        if (!staff.joiningDate) return 0;
        
        const joiningDate = new Date(staff.joiningDate);
        const currentDate = new Date();
        
        // Calculate years of service
        const yearsOfService = (currentDate.getTime() - joiningDate.getTime()) / 
                              (1000 * 60 * 60 * 24 * 365.25);
        
        // 30 days per year, max 30 days per year
        return Math.min(Math.floor(yearsOfService * 30), 30);
    };
    
    const annualLeaveEntitlement = calculateAnnualLeaveEntitlement();
    
    // Calculate used annual leave
    const usedAnnualLeave = staffLeaveRecords
        .filter(leave => leave.leaveType === 'annual')
        .reduce((total, leave) => total + (leave.days || 0), 0);
    
    // Calculate remaining annual leave
    const remainingAnnualLeave = Math.max(0, annualLeaveEntitlement - usedAnnualLeave);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className={`rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <div className="p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            Staff Details
                        </h2>
                        <button
                            onClick={onClose}
                            className={`p-2 rounded-full ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    
                    {/* Staff Basic Information */}
                    <div className={`rounded-lg p-4 mb-6 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                        <h3 className={`text-lg font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            Basic Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Staff Code</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{staff.staffCode}</p>
                            </div>
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Name</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{staff.name}</p>
                            </div>
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Role</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{staff.role}</p>
                            </div>
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Status</p>
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                    staff.status === 'active' 
                                        ? 'bg-green-100 text-green-800' 
                                        : staff.status === 'resigned' 
                                            ? 'bg-yellow-100 text-yellow-800' 
                                            : 'bg-red-100 text-red-800'
                                }`}>
                                    {staff.status}
                                </span>
                            </div>
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Joining Date</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{formatDate(staff.joiningDate)}</p>
                            </div>
                            {staff.lastWorkingDate && (
                                <div>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Last Working Date</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{formatDate(staff.lastWorkingDate)}</p>
                                </div>
                            )}
                            {staff.iqamaNumber && (
                                <div>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>IQAMA Number</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{staff.iqamaNumber}</p>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    {/* Salary Information */}
                    <div className={`rounded-lg p-4 mb-6 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                        <h3 className={`text-lg font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            Salary Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Basic Salary</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                    <FontCurrency amount={staff.basicSalary} />
                                </p>
                            </div>
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Other Allowance</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                    <FontCurrency amount={staff.otherAllowance || 0} />
                                </p>
                            </div>
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Monthly Salary</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                    <FontCurrency amount={staff.basicSalary + (staff.otherAllowance || 0)} />
                                </p>
                            </div>
                        </div>
                        
                        {/* Outstanding Amounts */}
                        <div className={`p-3 rounded mb-4 ${isDarkMode ? 'bg-red-900' : 'bg-red-100'}`}>
                            <h4 className={`font-medium mb-2 ${isDarkMode ? 'text-red-200' : 'text-red-800'}`}>Outstanding Amounts</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <p className={`text-sm ${isDarkMode ? 'text-red-200' : 'text-red-800'}`}>Petty Cash Outstanding</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        <FontCurrency amount={staffPettyCashOutstanding} />
                                    </p>
                                </div>
                                <div>
                                    <p className={`text-sm ${isDarkMode ? 'text-red-200' : 'text-red-800'}`}>Advance Deductions</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        <FontCurrency amount={staffSalaries.reduce((total, salary) => total + (salary.advanceDeduction || 0), 0)} />
                                    </p>
                                </div>
                            </div>
                            <p className={`text-xs mt-2 ${isDarkMode ? 'text-red-300' : 'text-red-700'}`}>
                                These amounts will be deducted from future salary payments
                            </p>
                        </div>
                        
                        {lastMonthSalary ? (
                            <div className="mt-4">
                                <h4 className={`font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Last Salary Record ({formatDate(lastMonthSalary.date)})</h4>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                    <div>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Basic</p>
                                        <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                            <FontCurrency amount={lastMonthSalary.basicSalary} />
                                        </p>
                                    </div>
                                    <div>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Allowance</p>
                                        <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                            <FontCurrency amount={lastMonthSalary.otherAllowance || 0} />
                                        </p>
                                    </div>
                                    <div>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Absent Days</p>
                                        <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{lastMonthSalary.absentDays || 0}</p>
                                    </div>
                                    <div>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Amount</p>
                                        <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                            <FontCurrency amount={lastMonthSalary.totalAmount} />
                                        </p>
                                    </div>
                                    {lastMonthSalary.outstandingDeduction && lastMonthSalary.outstandingDeduction > 0 && (
                                        <div>
                                            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Outstanding Deduction</p>
                                            <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                <FontCurrency amount={lastMonthSalary.outstandingDeduction} />
                                            </p>
                                        </div>
                                    )}
                                    {lastMonthSalary.advanceDeduction && lastMonthSalary.advanceDeduction > 0 && (
                                        <div>
                                            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Advance Deduction</p>
                                            <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                <FontCurrency amount={lastMonthSalary.advanceDeduction} />
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>No salary records found</p>
                        )}
                    </div>
                    
                    {/* Leave Information */}
                    <div className={`rounded-lg p-4 mb-6 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                        <h3 className={`text-lg font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            Leave Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Annual Leave Entitlement</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{annualLeaveEntitlement} days</p>
                            </div>
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Used Annual Leave</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{usedAnnualLeave} days</p>
                            </div>
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Remaining Annual Leave</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{remainingAnnualLeave} days</p>
                            </div>
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Leave Days Taken</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{totalLeaveDays} days</p>
                            </div>
                        </div>
                        
                        {/* Leave Summary by Type */}
                        <div className="mt-4">
                            <h4 className={`font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Leave Summary by Type</h4>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
                                <div className={`p-3 rounded ${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Annual Leave</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {staffLeaveRecords.filter(l => l.leaveType === 'annual').reduce((sum, l) => sum + (l.days || 0), 0)} days
                                    </p>
                                </div>
                                <div className={`p-3 rounded ${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Sick Leave</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {staffLeaveRecords.filter(l => l.leaveType === 'sick').reduce((sum, l) => sum + (l.days || 0), 0)} days
                                    </p>
                                </div>
                                <div className={`p-3 rounded ${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Emergency Leave</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {staffLeaveRecords.filter(l => l.leaveType === 'emergency').reduce((sum, l) => sum + (l.days || 0), 0)} days
                                    </p>
                                </div>
                                <div className={`p-3 rounded ${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Unpaid Leave</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {staffLeaveRecords.filter(l => l.leaveType === 'unpaid').reduce((sum, l) => sum + (l.days || 0), 0)} days
                                    </p>
                                </div>
                            </div>
                        </div>
                        
                        {/* Leave Status Summary */}
                        <div className="mt-4">
                            <h4 className={`font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Leave Status Summary</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                                <div className={`p-3 rounded ${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Approved</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {staffLeaveRecords.filter(l => l.status === 'approved').length} requests
                                    </p>
                                </div>
                                <div className={`p-3 rounded ${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Pending</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {staffLeaveRecords.filter(l => l.status === 'pending').length} requests
                                    </p>
                                </div>
                                <div className={`p-3 rounded ${isDarkMode ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Rejected</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {staffLeaveRecords.filter(l => l.status === 'rejected').length} requests
                                    </p>
                                </div>
                            </div>
                        </div>
                        
                        <div className="mt-4">
                            <h4 className={`font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Leave History</h4>
                            {staffLeaveRecords.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className={isDarkMode ? 'bg-gray-600' : 'bg-gray-200'}>
                                                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Type</th>
                                                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Start Date</th>
                                                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>End Date</th>
                                                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Days</th>
                                                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</th>
                                                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Reason</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {staffLeaveRecords.map((leave) => (
                                                <tr key={leave.id} className={isDarkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-100'}>
                                                    <td className={`px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                        {leave.leaveType}
                                                    </td>
                                                    <td className={`px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                        {formatDate(leave.startDate)}
                                                    </td>
                                                    <td className={`px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                        {formatDate(leave.endDate)}
                                                    </td>
                                                    <td className={`px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                        {leave.days}
                                                    </td>
                                                    <td className={`px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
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
                                                    <td className={`px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                        {leave.reason || 'N/A'}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>No leave records found</p>
                            )}
                        </div>
                    </div>
                    
                    {/* Benefits Information */}
                    <div className={`rounded-lg p-4 mb-6 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                        <h3 className={`text-lg font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            Benefits Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>End of Service (EOS) Benefit</p>
                                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                    <FontCurrency amount={calculateEOS(staff)} />
                                </p>
                            </div>
                            {staff.hasCompanyInsurance && (
                                <div>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Company Insurance</p>
                                    <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{staff.insuranceCompany || 'Yes'}</p>
                                    {staff.insuranceStartDate && (
                                        <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            {formatDate(staff.insuranceStartDate)} to {staff.insuranceEndDate ? formatDate(staff.insuranceEndDate) : 'Ongoing'}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                        
                        <div className="mt-4">
                            <h4 className={`font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Leave Benefits</h4>
                            {staffLeaveSalaries.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className={isDarkMode ? 'bg-gray-600' : 'bg-gray-200'}>
                                                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Type</th>
                                                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</th>
                                                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Days</th>
                                                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount</th>
                                                <th className={`px-4 py-2 text-left text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {staffLeaveSalaries.map((leaveSalary) => (
                                                <tr key={leaveSalary.id} className={isDarkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-100'}>
                                                    <td className={`px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                        {leaveSalary.amount === 1500.00 ? 'Air Ticket' : 'Leave Salary'}
                                                    </td>
                                                    <td className={`px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                        {formatDate(leaveSalary.date)}
                                                    </td>
                                                    <td className={`px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                        {leaveSalary.days}
                                                    </td>
                                                    <td className={`px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                        <FontCurrency amount={leaveSalary.amount} />
                                                    </td>
                                                    <td className={`px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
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
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>No leave benefits found</p>
                            )}
                        </div>
                    </div>
                    
                    <div className="flex justify-end space-x-2">
                        <button
                            onClick={printStaffDetails}
                            className={`px-4 py-2 rounded-lg flex items-center ${isDarkMode ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-blue-500 text-white hover:bg-blue-600'}`}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                            Print
                        </button>
                        <button
                            onClick={onClose}
                            className={`px-4 py-2 rounded-lg ${isDarkMode ? 'bg-gray-600 text-white hover:bg-gray-500' : 'bg-gray-300 text-gray-700 hover:bg-gray-400'}`}
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StaffDetailModal;
