import React, { useState, useMemo } from 'react';
import { Shareholder, ShareholderDividend, ShareholderInvestment } from '../types/models';
import { FontCurrency, RiyalSymbol } from '../components/Currency';
import { useAppContext } from '../contexts/AppContext';

interface ShareholdersProps {
    isDarkMode?: boolean;
    netProfit: number; // Pass the company's net profit for dividend calculations
}

const Shareholders: React.FC<ShareholdersProps> = ({ isDarkMode = false, netProfit }) => {
    const { shareholders, saveShareholder, deleteShareholder } = useAppContext();
    const [showShareholderForm, setShowShareholderForm] = useState(false);
    const [editingShareholder, setEditingShareholder] = useState<Shareholder | null>(null);
    const [dividendForm, setDividendForm] = useState<{ shareholderId: string; amount: number; period: string } | null>(null);
    const [investmentForm, setInvestmentForm] = useState<{ shareholderId: string; amount: number; date: string; notes: string } | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    
    // Form state for shareholder
    const [shareholderForm, setShareholderForm] = useState({
        name: '',
        email: '',
        phone: '',
        sharePercentage: 0,
        totalShares: 0,
        status: 'active' as 'active' | 'inactive'
    });

    // Calculate total shares
    const totalShares = useMemo(() => {
        return shareholders.reduce((sum, shareholder) => sum + shareholder.totalShares, 0);
    }, [shareholders]);

    // Calculate total share percentage (should be 100%)
    const totalSharePercentage = useMemo(() => {
        return shareholders.reduce((sum, shareholder) => sum + shareholder.sharePercentage, 0);
    }, [shareholders]);

    // Calculate total investments
    const totalInvestments = useMemo(() => {
        return shareholders.reduce((sum, shareholder) => 
            sum + shareholder.investments.reduce((invSum, investment) => invSum + investment.amount, 0), 0);
    }, [shareholders]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (editingShareholder) {
            await saveShareholder({
                id: editingShareholder.id,
                ...shareholderForm,
                dividends: editingShareholder.dividends,
                investments: editingShareholder.investments
            } as any);
        } else {
            const newShareholder: Shareholder = {
                ...shareholderForm,
                id: Date.now().toString(),
                dividends: [],
                investments: []
            };
            await saveShareholder(newShareholder as any);
        }
        
        resetForm();
    };

    const handleDividendSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!dividendForm) return;
        
        const shareholder = shareholders.find(s => s.id === dividendForm.shareholderId);
        if (!shareholder) return;
        
        const newDividend: ShareholderDividend = {
            id: Date.now().toString(),
            shareholderId: dividendForm.shareholderId,
            amount: dividendForm.amount,
            date: new Date().toISOString().split('T')[0],
            period: dividendForm.period,
            status: 'declared'
        };
        
        const target = shareholders.find(s => s.id === dividendForm.shareholderId);
        if (target) {
            await saveShareholder({
                ...target,
                dividends: [...target.dividends, newDividend]
            } as any);
        }
        
        setDividendForm(null);
    };

    const handleClaimDividend = async (dividendId: string) => {
        const owner = shareholders.find(s => s.dividends.some(d => d.id === dividendId));
        if (!owner) return;
        const updatedDividends = owner.dividends.map(dividend => {
            if (dividend.id === dividendId && dividend.status === 'declared') {
                return { ...dividend, status: 'paid' as 'paid' | 'declared' | 'pending' };
            }
            return dividend;
        });
        await saveShareholder({ ...owner, dividends: updatedDividends } as any);
    };

    const handleInvestmentSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!investmentForm) return;
        
        const shareholder = shareholders.find(s => s.id === investmentForm.shareholderId);
        if (!shareholder) return;
        
        const newInvestment: ShareholderInvestment = {
            id: Date.now().toString(),
            shareholderId: investmentForm.shareholderId,
            amount: investmentForm.amount,
            date: investmentForm.date,
            notes: investmentForm.notes
        };
        
        const target = shareholders.find(s => s.id === investmentForm.shareholderId);
        if (target) {
            await saveShareholder({
                ...target,
                investments: [...target.investments, newInvestment]
            } as any);
        }
        
        setInvestmentForm(null);
    };

    const handleEdit = (shareholder: Shareholder) => {
        setEditingShareholder(shareholder);
        setShareholderForm({
            name: shareholder.name,
            email: shareholder.email,
            phone: shareholder.phone,
            sharePercentage: shareholder.sharePercentage,
            totalShares: shareholder.totalShares,
            status: shareholder.status
        });
        setShowShareholderForm(true);
    };

    const handleDelete = async (id: string) => {
        await deleteShareholder(id);
    };

    const resetForm = () => {
        setShareholderForm({
            name: '',
            email: '',
            phone: '',
            sharePercentage: 0,
            totalShares: 0,
            status: 'active'
        });
        setEditingShareholder(null);
        setShowShareholderForm(false);
    };

    const handleDeclareDividends = async () => {
        // Calculate dividends based on share percentage and net profit
        const totalDividendAmount = netProfit * 0.3; // 30% of net profit for dividends
        
        for (const shareholder of shareholders) {
            const dividendAmount = totalDividendAmount * (shareholder.sharePercentage / 100);
            
            const newDividend: ShareholderDividend = {
                id: Date.now().toString() + shareholder.id,
                shareholderId: shareholder.id,
                amount: dividendAmount,
                date: new Date().toISOString().split('T')[0],
                period: `Q${Math.floor(new Date().getMonth() / 3) + 1} ${new Date().getFullYear()}`,
                status: 'declared'
            };
            
            await saveShareholder({
                ...shareholder,
                dividends: [...shareholder.dividends, newDividend]
            } as any);
        }
    };

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        // Check if password is correct (Wccksa24)
        if (password === 'Wccksa24') {
            setIsAuthenticated(true);
            setLoginError('');
        } else {
            setLoginError('Incorrect password. Please try again.');
        }
    };

    const handleLogout = () => {
        setIsAuthenticated(false);
        setPassword('');
    };

    return (
        <div className={`p-6 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
            {!isAuthenticated ? (
                // Login Form
                <div className={`max-w-md mx-auto mt-10 p-6 rounded-lg shadow-lg border ${
                    isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}>
                    <h2 className={`text-2xl font-bold text-center mb-6 ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>Shareholders Access</h2>
                    <p className={`text-center mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Please enter the password to access shareholder information</p>
                    <form onSubmit={handleLogin}>
                        <div className="mb-4">
                            <label htmlFor="password" className={`block text-sm font-bold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                                Password
                            </label>
                            <input
                                type="password"
                                id="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className={`shadow appearance-none border rounded w-full py-2 px-3 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                    isDarkMode ? 'bg-gray-700 border-gray-600 text-white placeholder:text-gray-400' : 'bg-white border-gray-300 text-gray-700'
                                }`}
                                placeholder="Enter password"
                                required
                            />
                        </div>
                        {loginError && (
                            <div className="text-red-500 text-sm mb-4 text-center">
                                {loginError}
                            </div>
                        )}
                        <div className="flex items-center justify-between">
                            <button
                                type="submit"
                                className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline w-full"
                            >
                                Access Shareholders
                            </button>
                        </div>
                    </form>
                </div>
            ) : (
                // Shareholders Content
                <>
                    <div className="flex justify-between items-center mb-6">
                        <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Shareholders & Dividends</h1>
                        <div className="flex space-x-2">
                            <button
                                onClick={handleLogout}
                                className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors"
                            >
                                Logout
                            </button>
                            <button
                                onClick={handleDeclareDividends}
                                className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                                disabled={shareholders.length === 0 || netProfit <= 0}
                            >
                                Declare Dividends
                            </button>
                            <button
                                onClick={() => setShowShareholderForm(true)}
                                className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                            >
                                Add Shareholder
                            </button>
                        </div>
                    </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Shareholders</p>
                    <p className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{shareholders.length}</p>
                </div>
                
                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Shares</p>
                    <p className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{totalShares.toLocaleString()}</p>
                </div>
                
                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Share Percentage</p>
                    <p className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{totalSharePercentage.toFixed(2)}%</p>
                </div>
                
                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Net Profit</p>
                    <p className={`text-2xl font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        <FontCurrency amount={netProfit} />
                    </p>
                </div>
                
                <div className={`rounded-2xl shadow-lg border p-6 ${
                    isDarkMode 
                        ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                        : 'bg-white/80 backdrop-blur-sm border-white/20'
                }`}>
                    <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Investments</p>
                    <p className={`text-2xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                        <FontCurrency amount={totalInvestments} />
                    </p>
                </div>
            </div>

            {showShareholderForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                {editingShareholder ? 'Edit Shareholder' : 'Add Shareholder'}
                            </h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Name</label>
                                    <input
                                        type="text"
                                        value={shareholderForm.name}
                                        onChange={(e) => setShareholderForm({ ...shareholderForm, name: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Email</label>
                                        <input
                                            type="email"
                                            value={shareholderForm.email}
                                            onChange={(e) => setShareholderForm({ ...shareholderForm, email: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Phone</label>
                                        <input
                                            type="text"
                                            value={shareholderForm.phone}
                                            onChange={(e) => setShareholderForm({ ...shareholderForm, phone: e.target.value })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Share Percentage</label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="0.01"
                                            value={shareholderForm.sharePercentage}
                                            onChange={(e) => setShareholderForm({ ...shareholderForm, sharePercentage: parseFloat(e.target.value) || 0 })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                    
                                    <div>
                                        <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Total Shares</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={shareholderForm.totalShares}
                                            onChange={(e) => setShareholderForm({ ...shareholderForm, totalShares: parseInt(e.target.value) || 0 })}
                                            className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                            required
                                        />
                                    </div>
                                </div>
                                
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                                    <select
                                        value={shareholderForm.status}
                                        onChange={(e) => setShareholderForm({ ...shareholderForm, status: e.target.value as 'active' | 'inactive' })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </div>
                                
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        className={`px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        {editingShareholder ? 'Update' : 'Create'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {dividendForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                Declare Dividend
                            </h2>
                            <form onSubmit={handleDividendSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Shareholder</label>
                                    <select
                                        value={dividendForm.shareholderId}
                                        onChange={(e) => setDividendForm({ ...dividendForm, shareholderId: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        {shareholders.map(shareholder => (
                                            <option key={shareholder.id} value={shareholder.id}>
                                                {shareholder.name} ({shareholder.sharePercentage}%)
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount (<RiyalSymbol />)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={dividendForm.amount}
                                        onChange={(e) => setDividendForm({ ...dividendForm, amount: parseFloat(e.target.value) || 0 })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Period</label>
                                    <input
                                        type="text"
                                        value={dividendForm.period}
                                        onChange={(e) => setDividendForm({ ...dividendForm, period: e.target.value })}
                                        placeholder="e.g., Q1 2024, Annual 2024"
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={() => setDividendForm(null)}
                                        className={`px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                                    >
                                        Declare Dividend
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {investmentForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className={`rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                        <div className="p-6">
                            <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                Add Investment
                            </h2>
                            <form onSubmit={handleInvestmentSubmit} className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Shareholder</label>
                                    <select
                                        value={investmentForm.shareholderId}
                                        onChange={(e) => setInvestmentForm({ ...investmentForm, shareholderId: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    >
                                        {shareholders.map(shareholder => (
                                            <option key={shareholder.id} value={shareholder.id}>
                                                {shareholder.name} ({shareholder.sharePercentage}%)
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Amount (<RiyalSymbol />)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={investmentForm.amount}
                                        onChange={(e) => setInvestmentForm({ ...investmentForm, amount: parseFloat(e.target.value) || 0 })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                                    <input
                                        type="date"
                                        value={investmentForm.date}
                                        onChange={(e) => setInvestmentForm({ ...investmentForm, date: e.target.value })}
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        required
                                    />
                                </div>
                                
                                <div>
                                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Notes</label>
                                    <textarea
                                        value={investmentForm.notes}
                                        onChange={(e) => setInvestmentForm({ ...investmentForm, notes: e.target.value })}
                                        placeholder="Investment details"
                                        className={`w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                        rows={3}
                                    />
                                </div>
                                
                                <div className="flex justify-end space-x-2">
                                    <button
                                        type="button"
                                        onClick={() => setInvestmentForm(null)}
                                        className={`px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        Add Investment
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            <div className={`rounded-lg shadow overflow-hidden ${
                isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'
            }`}>
                {shareholders.length > 0 ? (
                    <table className="w-full">
                        <thead className={`bg-gray-50 ${isDarkMode ? 'bg-gray-700' : ''}`}>
                            <tr>
                                <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Name</th>
                                <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Contact</th>
                                <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Shares</th>
                                <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Percentage</th>
                                <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Investments</th>
                                <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Dividends</th>
                                <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Status</th>
                                <th className={`px-6 py-3 text-right text-xs font-medium uppercase ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Actions</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y divide-gray-200 ${isDarkMode ? 'divide-gray-700' : ''}`}>
                            {shareholders.map((shareholder) => {
                                const totalInvested = shareholder.investments.reduce((sum: number, investment: ShareholderInvestment) => sum + investment.amount, 0);
                                const totalDividends = shareholder.dividends.reduce((sum: number, div: ShareholderDividend) => sum + div.amount, 0);
                                
                                return (
                                    <tr key={shareholder.id} className={`hover:bg-gray-50 ${isDarkMode ? 'hover:bg-gray-700' : ''}`}>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                {shareholder.name}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                                {shareholder.email}
                                            </div>
                                            <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                                {shareholder.phone}
                                            </div>
                                        </td>
                                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                            {shareholder.totalShares.toLocaleString()}
                                        </td>
                                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                                            {shareholder.sharePercentage.toFixed(2)}%
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <FontCurrency amount={totalInvested} />
                                            <div className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                {shareholder.investments.length} investments
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <FontCurrency amount={totalDividends} />
                                            <div className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                {shareholder.dividends.length} dividends
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 rounded-full text-xs ${
                                                shareholder.status === 'active' 
                                                    ? (isDarkMode ? 'bg-green-900 text-green-100' : 'bg-green-100 text-green-800')
                                                    : (isDarkMode ? 'bg-red-900 text-red-100' : 'bg-red-100 text-red-800')
                                            }`}>
                                                {shareholder.status === 'active' ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                            <button
                                                onClick={() => setInvestmentForm({ 
                                                    shareholderId: shareholder.id, 
                                                    amount: 0, 
                                                    date: new Date().toISOString().split('T')[0],
                                                    notes: ''
                                                })}
                                                className={isDarkMode ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-900'}
                                            >
                                                Investment
                                            </button>
                                            <button
                                                onClick={() => setDividendForm({ 
                                                    shareholderId: shareholder.id, 
                                                    amount: 0, 
                                                    period: `Q${Math.floor(new Date().getMonth() / 3) + 1} ${new Date().getFullYear()}` 
                                                })}
                                                className={isDarkMode ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-900'}
                                            >
                                                Dividend
                                            </button>
                                            <button
                                                onClick={() => handleEdit(shareholder)}
                                                className={isDarkMode ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-900'}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => handleDelete(shareholder.id)}
                                                className={isDarkMode ? 'text-red-400 hover:text-red-300' : 'text-red-600 hover:text-red-900'}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                ) : (
                    <div className="text-center py-8">
                        <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No shareholders found</p>
                        <button
                            onClick={() => setShowShareholderForm(true)}
                            className="mt-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                        >
                            Add your first shareholder
                        </button>
                    </div>
                )}
            </div>

            {/* Dividend History Section */}
            <div className={`rounded-3xl shadow-xl border p-6 mt-8 ${
                isDarkMode 
                    ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                    : 'bg-white/80 backdrop-blur-sm border-white/20'
            }`}>
                <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                    Dividend History
                </h2>
                
                {shareholders.some(s => s.dividends.length > 0) ? (
                    <div className="space-y-4">
                        {shareholders.map(shareholder => (
                            shareholder.dividends.length > 0 && (
                                <div key={shareholder.id} className={`border-b pb-4 last:border-0 last:pb-0 ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                                    <h3 className={`font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                        {shareholder.name}
                                    </h3>
                                    <div className="mt-2 space-y-2">
                                        {shareholder.dividends.map((dividend: ShareholderDividend) => (
                                            <div key={dividend.id} className={`flex justify-between items-center p-2 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                                                <div>
                                                    <div className="font-medium">
                                                        <FontCurrency amount={dividend.amount} />
                                                    </div>
                                                    <div className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                        {dividend.period} - {dividend.date}
                                                    </div>
                                                </div>
                                                <div className="flex items-center space-x-2">
                                                    <span className={`px-2 py-1 rounded-full text-xs ${
                                                        dividend.status === 'paid' 
                                                            ? (isDarkMode ? 'bg-green-900 text-green-100' : 'bg-green-100 text-green-800') 
                                                            : dividend.status === 'declared' 
                                                                ? (isDarkMode ? 'bg-yellow-900 text-yellow-100' : 'bg-yellow-100 text-yellow-800') 
                                                                : (isDarkMode ? 'bg-blue-900 text-blue-100' : 'bg-blue-100 text-blue-800')
                                                    }`}>
                                                        {dividend.status}
                                                    </span>
                                                    {dividend.status === 'declared' && (
                                                        <button
                                                            onClick={() => handleClaimDividend(dividend.id)}
                                                            className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600 transition-colors"
                                                        >
                                                            Claim
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )
                        ))}
                    </div>
                ) : (
                <div className="text-center py-4">
                    <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No dividend history available</p>
                </div>
                )}
            </div>

            {/* Investment History Section */}
            <div className={`rounded-3xl shadow-xl border p-6 mt-8 ${
                isDarkMode 
                    ? 'bg-gray-800/80 backdrop-blur-sm border-gray-700/50' 
                    : 'bg-white/80 backdrop-blur-sm border-white/20'
            }`}>
                <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                    Investment History
                </h2>
                
                {shareholders.some(s => s.investments.length > 0) ? (
                    <div className="space-y-4">
                        {shareholders.map(shareholder => (
                            shareholder.investments.length > 0 && (
                                <div key={shareholder.id} className={`border-b pb-4 last:border-0 last:pb-0 ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                                    <h3 className={`font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                        {shareholder.name}
                                    </h3>
                                    <div className="mt-2 space-y-2">
                                        {shareholder.investments.map((investment: ShareholderInvestment) => (
                                            <div key={investment.id} className={`flex justify-between items-center p-2 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                                                <div>
                                                    <div className="font-medium">
                                                        <FontCurrency amount={investment.amount} />
                                                    </div>
                                                    <div className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                        {investment.date}
                                                    </div>
                                                    {investment.notes && (
                                                        <div className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                            {investment.notes}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-4">
                        <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No investment history available</p>
                    </div>
                )}
            </div>
            </>
            )}
        </div>
    );
};

export default Shareholders;
