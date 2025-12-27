import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User } from '../types';
import { authApi } from '../api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  authenticated: boolean;
  connectToJira: () => void;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  const checkAuth = useCallback(async () => {
    try {
      setLoading(true);
      const status = await authApi.getStatus();
      setUser(status.user);
      setAuthenticated(status.authenticated);
    } catch (error) {
      console.error('Auth check failed:', error);
      setUser(null);
      setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();

    // Check for auth callback params
    const params = new URLSearchParams(window.location.search);
    const authStatus = params.get('auth');
    const error = params.get('error');

    if (authStatus === 'success') {
      // Clear URL params and refresh auth
      window.history.replaceState({}, '', window.location.pathname);
      checkAuth();
    } else if (error) {
      const message = params.get('message');
      console.error('Auth error:', error, 'Message:', message);
      alert(`Authentication failed: ${error}${message ? ` - ${message}` : ''}`);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [checkAuth]);

  const connectToJira = () => {
    window.location.href = authApi.getConnectUrl();
  };

  const logout = async () => {
    try {
      await authApi.logout();
      setUser(null);
      setAuthenticated(false);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authenticated,
        connectToJira,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
