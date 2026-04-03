import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { User } from '../types';
import { usersApi, authApi } from '../services/api';

interface AuthContextType {
  currentUser: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  register: (userData: Omit<User, 'id'>) => Promise<boolean>;
  getUsers: () => User[];
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const IDLE_TIMEOUT_MS = 20 * 60 * 1000; // 20 minutes

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const idleTimerRef = useRef<number | null>(null);

  // Restore authenticated session from server on app start.
  useEffect(() => {
    let cancelled = false;
    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled) setIsLoading(false);
    }, 8000);

    const restoreSession = async () => {
      try {
        const result = await authApi.me();
        if (!cancelled && result?.success && result?.user) {
          setCurrentUser(result.user as User);
        }
      } catch {
        // no-op
      } finally {
        window.clearTimeout(fallbackTimer);
        if (!cancelled) setIsLoading(false);
      }
    };
    restoreSession();
    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const result = await authApi.login({ username, password });
      if (result && result.success && result.user) {
        setCurrentUser(result.user as User);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const logout = () => {
    authApi.logout().catch(() => {
      // Session may already be cleared server-side.
    });
    setCurrentUser(null);
  };

  
  // Auto sign-out after 20 minutes of inactivity.
  useEffect(() => {
    if (!currentUser) return;

    const clearIdleTimer = () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };

    const forceLogoutByInactivity = () => {
      clearIdleTimer();
      authApi.logout().catch(() => {
        // Session may already be cleared server-side.
      });
      setCurrentUser(null);
      window.alert('Signed out automatically after 20 minutes of inactivity.');
    };

    const resetIdleTimer = () => {
      clearIdleTimer();
      idleTimerRef.current = window.setTimeout(forceLogoutByInactivity, IDLE_TIMEOUT_MS);
    };

    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((eventName) => window.addEventListener(eventName, resetIdleTimer, { passive: true }));
    resetIdleTimer();

    return () => {
      clearIdleTimer();
      events.forEach((eventName) => window.removeEventListener(eventName, resetIdleTimer));
    };
  }, [currentUser]);
  const register = async (userData: Omit<User, 'id'>): Promise<boolean> => {
    try {
      const res = await usersApi.create(userData);
      if (res && (res.success || res.id)) {
        return true;
      }
      return false;
    } catch (error) {
      console.error('Registration error:', error);
      return false;
    }
  };

  const getUsers = (): User[] => {
    return [];
  };

  const value: AuthContextType = {
    currentUser,
    login,
    logout,
    register,
    getUsers,
    isAuthenticated: !!currentUser,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

