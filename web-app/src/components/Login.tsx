﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { Lock, User as UserIcon, Eye, EyeOff, Key } from 'lucide-react';

interface LoginCredentials {
    username: string;
    password: string;
}

interface LoginProps {
    onLogin: (user: User) => void;
}

// Mock users - in real app, this would come from a database
const mockUsers: User[] = [
    {
        id: '1',
        username: 'Ayoob',
        password: 'Wccksa2024',
        role: 'manager',
        name: 'Ayoob Nadukkanchira'
    },
    {
        id: '2',
        username: 'Admin',
        password: 'Admin123',
        role: 'admin',
        name: 'System Administrator'
    },
    {
        id: '3',
        username: 'user',
        password: 'user123',
        role: 'user',
        name: 'Standard User'
    }
];

// Logo Component for Login Page
const LoginLogo: React.FC<{ size?: number; className?: string }> = ({ size = 150, className = "" }) => {
    return (
        <div className={`relative ${className}`}>
            <img 
                src="/WCCapp.png" 
                alt="WCC Logo" 
                width={size} 
                height={size}
                className="object-contain"
                onError={(e) => {
                    // Fallback chain: WCCapp.png -> AppB.png -> wcc.ico
                    const target = e.target as HTMLImageElement;
                    if (target.src.includes('WCCapp.png')) {
                        target.src = '/AppB.png';
                    } else if (target.src.includes('AppB.png')) {
                        target.src = '/wcc.ico';
                    }
                }}
            />
        </div>
    );
};

const Login: React.FC<LoginProps> = ({ onLogin }) => {
    const [credentials, setCredentials] = useState<LoginCredentials>({
        username: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showForgotPassword, setShowForgotPassword] = useState(false);
    const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
    const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
    const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);
    const [bgImageError, setBgImageError] = useState(false);

    // Load remembered credentials on component mount
    useEffect(() => {
        const rememberedUsername = localStorage.getItem('rememberedUsername');
        if (rememberedUsername) {
            setCredentials((prev: LoginCredentials) => ({ ...prev, username: rememberedUsername }));
            setRememberMe(true);
        }
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        // Simulate API call delay
        setTimeout(() => {
            const user = mockUsers.find(
                u => u.username === credentials.username && u.password === credentials.password
            );

            if (user) {
                // Save username if remember me is checked
                if (rememberMe) {
                    localStorage.setItem('rememberedUsername', credentials.username);
                } else {
                    localStorage.removeItem('rememberedUsername');
                }

                // Update last login
                const updatedUser = {
                    ...user,
                    lastLogin: new Date().toISOString()
                };
                onLogin(updatedUser);
            } else {
                setError('Invalid username or password');
            }
            setIsLoading(false);
        }, 1000);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        setCredentials((prev: LoginCredentials) => ({
            ...prev,
            [e.target.name]: value
        }));
    };

    const handleForgotPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setForgotPasswordLoading(true);
        setError('');

        // Simulate password reset API call
        setTimeout(() => {
            const user = mockUsers.find(u => u.username === forgotPasswordEmail);
            if (user) {
                setForgotPasswordSuccess(true);
                setTimeout(() => {
                    setShowForgotPassword(false);
                    setForgotPasswordSuccess(false);
                    setForgotPasswordEmail('');
                }, 3000);
            } else {
                setError('No account found with this username');
            }
            setForgotPasswordLoading(false);
        }, 1500);
    };

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    // Background style with AppB.png
    const backgroundStyle = {
        backgroundImage: bgImageError
            ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
            : `url('/AppB.png')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed'
    };

    // Forgot Password Modal with background
    if (showForgotPassword) {
        return (
            <div
                className="min-h-screen flex items-center justify-center p-4 relative"
                style={backgroundStyle}
            >
                {/* Overlay */}
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm"></div>

                <div className="max-w-md w-full space-y-8 relative z-10">
                    {/* Header with Logo */}
                    <div className="text-center">
                        <div className="flex justify-center mb-6">
                            <LoginLogo size={150} />
                        </div>

                        <div className="space-y-2">
                            <h2 className="text-3xl font-bold text-white">
                                Reset Password
                            </h2>
                            <p className="text-lg text-white/90 font-medium">
                                Enter your username to reset password
                            </p>
                        </div>
                    </div>

                    {/* Forgot Password Form */}
                    <form className="mt-8 space-y-6 bg-white/90 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/20" onSubmit={handleForgotPassword}>
                        {error && (
                            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                                <p className="text-red-800 text-sm font-medium">{error}</p>
                            </div>
                        )}

                        {forgotPasswordSuccess && (
                            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                                <p className="text-green-800 text-sm font-medium">
                                    Password reset instructions have been sent to your email.
                                </p>
                            </div>
                        )}

                        <div>
                            <label htmlFor="forgotPasswordEmail" className="block text-sm font-semibold text-gray-700 mb-3">
                                Username
                            </label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <UserIcon size={20} color="#6b7280" />
                                </div>
                                <input
                                    id="forgotPasswordEmail"
                                    name="forgotPasswordEmail"
                                    type="text"
                                    required
                                    value={forgotPasswordEmail}
                                    onChange={(e) => setForgotPasswordEmail(e.target.value)}
                                    className="block w-full pl-10 pr-4 py-4 border-2 border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white/80 backdrop-blur-sm text-gray-900 placeholder-gray-400 text-base"
                                    placeholder="Enter your username"
                                    disabled={forgotPasswordLoading}
                                />
                            </div>
                        </div>

                        <div className="flex space-x-4">
                            <button
                                type="button"
                                onClick={() => setShowForgotPassword(false)}
                                className="flex-1 py-3 px-4 border-2 border-gray-300 rounded-2xl text-base font-semibold text-gray-700 hover:bg-gray-50 transition-all duration-300 disabled:opacity-50"
                                disabled={forgotPasswordLoading}
                            >
                                Back to Login
                            </button>
                            <button
                                type="submit"
                                disabled={forgotPasswordLoading}
                                className="flex-1 flex justify-center items-center py-3 px-4 border border-transparent rounded-2xl shadow-lg text-base font-semibold text-white bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 focus:outline-none focus:ring-4 focus:ring-orange-500/30 disabled:opacity-50 transition-all duration-300"
                            >
                                {forgotPasswordLoading ? (
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                ) : (
                                    <div className="flex items-center">
                                        <Key size={18} className="mr-2" />
                                        Reset Password
                                    </div>
                                )}
                            </button>
                        </div>

                        <div className="text-center pt-4 border-t border-gray-200/50">
                            <p className="text-xs text-gray-500">
                                You will receive password reset instructions via email.
                            </p>
                        </div>
                    </form>
                </div>

                {/* Fallback if image fails to load */}
                <img
                    src="./AppB.png"
                    alt=""
                    className="hidden"
                    onError={() => {
                        setBgImageError(true);
                    }}
                />
            </div>
        );
    }

    return (
        <div
            className="min-h-screen flex items-center justify-center p-4 relative"
            style={backgroundStyle}
        >
            {/* Overlay for better text readability */}
            <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px]"></div>

            <div className="max-w-md w-full space-y-8 relative z-10">
                {/* Header with Logo - REMOVED GREEN BOX */}
                <div className="text-center">
                    <div className="flex justify-center mb-6">
                        <LoginLogo size={150} />
                    </div>

                </div>

                {/* Login Form */}
                <form className="mt-8 space-y-6 bg-white/90 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/20" onSubmit={handleSubmit}>
                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-4 animate-pulse">
                            <div className="flex items-center">
                                <div className="flex-shrink-0">
                                    <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                                        <span className="text-white text-xs font-bold">!</span>
                                    </div>
                                </div>
                                <div className="ml-3">
                                    <p className="text-red-700 text-sm font-medium">{error}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="space-y-5">
                        {/* Username Field */}
                        <div>
                            <label htmlFor="username" className="block text-sm font-semibold text-gray-700 mb-3">
                                Username
                            </label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors duration-200 group-focus-within:text-blue-600">
                                    <UserIcon size={20} color="#6b7280" className="group-focus-within:text-blue-600" />
                                </div>
                                <input
                                    id="username"
                                    name="username"
                                    type="text"
                                    required
                                    value={credentials.username}
                                    onChange={handleInputChange}
                                    className="block w-full pl-10 pr-4 py-4 border-2 border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white/80 backdrop-blur-sm text-gray-900 placeholder-gray-400 text-base"
                                    placeholder="Enter your username"
                                    disabled={isLoading}
                                />
                            </div>
                        </div>

                        {/* Password Field */}
                        <div>
                            <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-3">
                                Password
                            </label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors duration-200 group-focus-within:text-blue-600">
                                    <Lock size={20} color="#6b7280" className="group-focus-within:text-blue-600" />
                                </div>
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    value={credentials.password}
                                    onChange={handleInputChange}
                                    className="block w-full pl-10 pr-12 py-4 border-2 border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white/80 backdrop-blur-sm text-gray-900 placeholder-gray-400 text-base"
                                    placeholder="Enter your password"
                                    disabled={isLoading}
                                />
                                <button
                                    type="button"
                                    onClick={togglePasswordVisibility}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors duration-200"
                                >
                                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Remember Me and Forgot Password */}
                    <div className="flex items-center justify-between">
                        <label className="flex items-center space-x-3 cursor-pointer">
                            <div className="relative">
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="sr-only"
                                />
                                <div className={`w-5 h-5 border-2 rounded transition-all duration-200 ${rememberMe
                                        ? 'bg-blue-500 border-blue-500'
                                        : 'bg-white border-gray-300'
                                    }`}>
                                    {rememberMe && (
                                        <div className="absolute inset-0 flex items-center justify-center text-white">
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                            </svg>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <span className="text-sm text-gray-700 font-medium">Remember me</span>
                        </label>

                        <button
                            type="button"
                            onClick={() => setShowForgotPassword(true)}
                            className="text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors duration-200"
                        >
                            Forgot password?
                        </button>
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex justify-center py-4 px-4 border border-transparent rounded-2xl shadow-lg text-base font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98]"
                    >
                        {isLoading ? (
                            <div className="flex items-center">
                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                                Signing in...
                            </div>
                        ) : (
                            <div className="flex items-center">
                                <Lock size={18} className="mr-2" />
                                Enter to WCC Accounting
                            </div>
                        )}
                    </button>

                    
                    {/* Footer Note */}
                    <div className="text-center pt-4 border-t border-gray-200/50">
                        <p className="text-xs text-gray-500">
                            WCC Application v1.0.0; 2024 WCC Co. All rights reserved.
                        </p>
                    </div>
                </form>
            </div>

            {/* Fallback if image fails to load */}
            <img
                src="./AppB.png"
                alt=""
                className="hidden"
                onError={() => setBgImageError(true)}
            />
        </div>
    );
};

export default Login;