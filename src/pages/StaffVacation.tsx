import React, { useState } from 'react';
import { Leave, LeaveSalary } from '../types/models';
import { FontCurrency } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';
// No icons from lucide-react are currently used

interface StaffVacationProps {
    isDarkMode?: boolean;
}

const StaffVacation: React.FC<StaffVacationProps> = ({ isDarkMode = false }) => {
    const {
        staffList,
        leaveRecords,
        leaveSalaryRecords,
        saveLeave,
        deleteLeave,
        saveLeaveSalary,
        deleteLeaveSalary
    } = useAppContext();
    const [showLeaveForm, setShowLeaveForm] = useState(false);
    const [showLeaveSalaryForm, setShowLeaveSalaryForm] = useState(false);
    const [editingLeave, setEditingLeave] = useState<Leave | null>(null);
    const [editingLeaveSalary, setEditingLeaveSalary] = useState<LeaveSalary | null>(null);
    const [activeTab, setActiveTab] = useState<'leave' | 'leaveSalary'>('leave');

    // Leave form state
    const [leaveFormData, setLeaveFormData] = useState({
        staffId: '',
        startDate: '',
        endDate: '',
        leaveType: 'annual' as 'annual' | 'sick' | 'emergency' | 'unpaid',
        status: 'pending' as 'pending' | 'approved' | 'rejected',
        reason: '',
        approvedDays: 0,
        year: new Date().getFullYear()
    });

    // Leave Salary form state
    const [leaveSalaryFormData, setLeaveSalaryFormData] = useState({
        staffId: '',
        leaveId: '',
        days: 30,
        amount: 1500.00, // Fixed amount for air ticket
        date: new Date().toISOString().split('T')[0],
        status: 'pending' as 'pending' | 'claimed' | 'paid',
        year: new Date().getFullYear()
    });

    // Handle leave form submission
    const handleLeaveSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingLeave) {
                const daysCalculated = calculateLeaveDays(leaveFormData.startDate, leaveFormData.endDate);
                const updatedLeave = {
                    ...editingLeave,
                    ...leaveFormData,
                    id: editingLeave.id,
                    days: daysCalculated,
                    daysRequested: daysCalculated,
                    approvedDays: leaveFormData.status === 'approved' ? (leaveFormData.approvedDays || daysCalculated) : 0
                };
                await saveLeave(updatedLeave);
                try {
                    await generateLeaveBenefits(updatedLeave);
                } catch (benefitErr: any) {
                    console.error('Leave saved, but benefit generation failed', benefitErr);
                    alert(`Leave saved, but benefit generation failed: ${benefitErr?.message || 'Unknown error'}`);
                }
            } else {
                const daysCalculated = calculateLeaveDays(leaveFormData.startDate, leaveFormData.endDate);
                const newLeave = {
                    ...leaveFormData,
                    id: Date.now().toString(),
                    days: daysCalculated,
                    daysRequested: daysCalculated,
                    approvedDays: leaveFormData.status === 'approved' ? (leaveFormData.approvedDays || daysCalculated) : 0
                };
                await saveLeave(newLeave);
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
                    leaveRecords
                        .filter((l) => l.staffId === leaveSalaryFormData.staffId && l.status === 'approved' && l.leaveType === 'annual')
                        .sort((a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime())[0]?.id || ''
                );

            if (!resolvedLeaveId) {
                throw new Error('No approved annual leave found for selected staff');
            }

            if (editingLeaveSalary) {
                await saveLeaveSalary({
                    ...editingLeaveSalary,
                    ...leaveSalaryFormData,
                    leaveId: resolvedLeaveId,
                    id: editingLeaveSalary.id
                });
            } else {
                const newLeaveSalary = {
                    ...leaveSalaryFormData,
                    leaveId: resolvedLeaveId,
                    id: Date.now().toString()
                };
                await saveLeaveSalary(newLeaveSalary);
            }
            resetLeaveSalaryForm();
        } catch (err: any) {
            console.error('Failed to save leave benefit', err);
            alert(err?.message || 'Failed to save leave benefit');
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
    const requestedDaysPreview = calculateLeaveDays(leaveFormData.startDate, leaveFormData.endDate);

    // Generate leave benefits (leave salary and air ticket) when annual leave is approved
    const generateLeaveBenefits = async (leave: Leave) => {
        if (leave.leaveType !== 'annual' || leave.status !== 'approved') return;
        
        // Get staff member
        const staff = staffList.find(s => s.id === leave.staffId);
        if (!staff) return;

        const existingBenefits = leaveSalaryRecords.filter(ls => ls.leaveId === leave.id);
        const hasLeaveSalary = existingBenefits.some(ls => Number(ls.days || 0) === 30);
        const hasAirTicket = existingBenefits.some(ls => Number(ls.days || 0) === 0);

        // Calculate leave salary (one month salary)
        const monthlySalary = (staff.basicSalary ?? 0) + (staff.otherAllowance ?? 0);

        if (!hasLeaveSalary) {
            const leaveSalary: LeaveSalary = {
                id: Date.now().toString(),
                staffId: leave.staffId,
                leaveId: leave.id,
                days: 30,
                amount: monthlySalary,
                date: new Date().toISOString().split('T')[0],
                status: 'pending',
                year: leave.year
            };
            await saveLeaveSalary({ ...(leaveSalary as any), basicSalary: monthlySalary, totalAmount: monthlySalary });
        }

        if (!hasAirTicket) {
            const airTicket: LeaveSalary = {
                id: (Date.now() + 1).toString(),
                staffId: leave.staffId,
                leaveId: leave.id,
                days: 0,
                amount: 1500.00,
                date: new Date().toISOString().split('T')[0],
                status: 'pending',
                year: leave.year
            };
            await saveLeaveSalary({ ...(airTicket as any), basicSalary: 1500, totalAmount: 1500 });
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
            approvedDays: 0,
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
            year: new Date().getFullYear()
        });
        setEditingLeaveSalary(null);
        setShowLeaveSalaryForm(false);
    };

    // Edit leave
    const handleEditLeave = (leave: Leave) => {
        setLeaveFormData({
            staffId: leave.staffId,
            startDate: leave.startDate,
            endDate: leave.endDate,
            leaveType: leave.leaveType,
            status: leave.status,
            reason: leave.reason || '',
            approvedDays: Number((leave as any).approvedDays ?? (leave as any).approved_days ?? (leave as any).days ?? 0),
            year: leave.year
        });
        setEditingLeave(leave);
        setShowLeaveForm(true);
    };

    // Edit leave salary
    const handleEditLeaveSalary = (leaveSalary: LeaveSalary) => {
        setLeaveSalaryFormData({
            staffId: leaveSalary.staffId,
            leaveId: leaveSalary.leaveId,
            days: leaveSalary.days,
            amount: leaveSalary.amount,
            date: leaveSalary.date,
            status: leaveSalary.status,
            year: leaveSalary.year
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

    // Get staff name by ID
    const getStaffName = (staffId: string) => {
        const staff = staffList.find(s => s.id === staffId);
        return staff ? staff.name : 'Unknown';
    };

    // Format date
    const formatDate = (dateString: string): string => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString();
    };

    // Get status color
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'approved': return 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100';
            case 'rejected': return 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100';
            default: return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100';
        }
    };

    return (
        <div className={`p-6 ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
            <div className="flex justify-between items-center mb-6">
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Staff Vacation</h1>
                <div className="flex space-x-2">
                    <button
                        onClick={() => setActiveTab('leave')}
                        className={`px-4 py-2 rounded-lg transition-colors ${
                            activeTab === 'leave'
                                ? 'bg-blue-500 text-white'
                                : isDarkMode
                                ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                                : 'bg-white text-gray-700 hover:bg-gray-100'
                        }`}
                    >
                        Leave Records
                    </button>
                    <button
                        onClick={() => setActiveTab('leaveSalary')}
                        className={`px-4 py-2 rounded-lg transition-colors ${
                            activeTab === 'leaveSalary'
                                ? 'bg-blue-500 text-white'
                                : isDarkMode
                                ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                                : 'bg-white text-gray-700 hover:bg-gray-100'
                        }`}
                    >
                        Leave Benefits
                    </button>
                </div>
            </div>

            {activeTab === 'leave' ? (
                <div className={`rounded-lg shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                    <div className={`flex justify-between items-center p-4 ${isDarkMode ? 'border-gray-700' : 'border-b'}`}>
                        <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Leave Records</h2>
                        <button
                            onClick={() => setShowLeaveForm(true)}
                            className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                        >
                            Add Leave Record
                        </button>
                    </div>

                    {leaveRecords.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className={`${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                                    <tr>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Staff Name</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Leave Type</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Start Date</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>End Date</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Days Requested</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Approved Days</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Status</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Year</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {leaveRecords.map((leave) => (
                                        <tr key={leave.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-right font-medium">
                                                {getStaffName(leave.staffId)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {leave.leaveType}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {formatDate(leave.startDate)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {formatDate(leave.endDate)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {(leave as any).daysRequested ?? leave.days ?? 0}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {leave.status === 'approved'
                                                    ? ((leave as any).approvedDays ?? (leave as any).approved_days ?? (leave as any).daysRequested ?? leave.days ?? 0)
                                                    : '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(leave.status)}`}>
                                                    {leave.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {leave.year}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right space-x-2">
                                                <button
                                                    onClick={() => handleEditLeave(leave)}
                                                    className="text-blue-600 hover:text-blue-900"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteLeave(leave.id)}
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
                            <p className="text-gray-500">No leave records available</p>
                            <button
                                onClick={() => setShowLeaveForm(true)}
                                className="mt-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                            >
                                Add your first leave record
                            </button>
                        </div>
                    )}
                </div>
            ) : (
                <div className={`rounded-lg shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                    <div className={`flex justify-between items-center p-4 ${isDarkMode ? 'border-gray-700' : 'border-b'}`}>
                        <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Leave Benefits</h2>
                        <button
                            onClick={() => setShowLeaveSalaryForm(true)}
                            className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                        >
                            Add Leave Benefit
                        </button>
                    </div>

                    {leaveSalaryRecords.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className={`${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                                    <tr>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Staff Name</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Benefit Type</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Days</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Amount</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Date</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Status</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Year</th>
                                        <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {leaveSalaryRecords.map((leaveSalary) => (
                                        <tr key={leaveSalary.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-right font-medium">
                                                {getStaffName(leaveSalary.staffId)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {leaveSalary.amount === 1500.00 ? 'Air Ticket' : 'Leave Salary'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {leaveSalary.days}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <FontCurrency amount={leaveSalary.amount} />
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {formatDate(leaveSalary.date)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(leaveSalary.status)}`}>
                                                    {leaveSalary.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                {leaveSalary.year}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right space-x-2">
                                                <button
                                                    onClick={() => handleEditLeaveSalary(leaveSalary)}
                                                    className="text-blue-600 hover:text-blue-900"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteLeaveSalary(leaveSalary.id)}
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
                            <p className="text-gray-500">No leave benefits available</p>
                            <button
                                onClick={() => setShowLeaveSalaryForm(true)}
                                className="mt-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                            >
                                Add your first leave benefit
                            </button>
                        </div>
                    )}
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
                                        {staffList.map((staff) => (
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
                                        onChange={(e) => setLeaveFormData({ ...leaveFormData, leaveType: e.target.value as any })}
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
                                        onChange={(e) => {
                                            const nextStatus = e.target.value as 'pending' | 'approved' | 'rejected';
                                            setLeaveFormData({
                                                ...leaveFormData,
                                                status: nextStatus,
                                                approvedDays:
                                                    nextStatus === 'approved'
                                                        ? (leaveFormData.approvedDays || requestedDaysPreview)
                                                        : 0
                                            });
                                        }}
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
                                {leaveFormData.status === 'approved' && (
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            Approved Days (Requested: {requestedDaysPreview})
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={leaveFormData.approvedDays || requestedDaysPreview}
                                            onChange={(e) => setLeaveFormData({ ...leaveFormData, approvedDays: parseInt(e.target.value || '0', 10) })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        />
                                    </div>
                                )}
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
                                        {staffList.map((staff) => (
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
                                                const staff = staffList.find(s => s.id === leaveSalaryFormData.staffId);
                                                const monthlySalary = staff ? ((staff.basicSalary ?? 0) + (staff.otherAllowance ?? 0)) : 0;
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
                                            type="number"
                                            step="0.01"
                                            value={leaveSalaryFormData.amount}
                                            onChange={(e) => setLeaveSalaryFormData({ ...leaveSalaryFormData, amount: parseFloat(e.target.value) })}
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
                                        onChange={(e) => setLeaveSalaryFormData({ ...leaveSalaryFormData, status: e.target.value as any })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="claimed">Claimed</option>
                                        <option value="paid">Paid</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Year</label>
                                    <input
                                        type="number"
                                        value={leaveSalaryFormData.year}
                                        onChange={(e) => setLeaveSalaryFormData({ ...leaveSalaryFormData, year: parseInt(e.target.value) })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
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
        </div>
    );
};

export default StaffVacation;
