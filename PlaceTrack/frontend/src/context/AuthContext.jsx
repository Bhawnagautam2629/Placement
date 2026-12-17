import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { setCsrfToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [student, setStudent] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  const applyTheme = useCallback((theme) => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      const data = res.data?.data;
      setUser(data?.user || null);
      setStudent(data?.student || null);
      setCompanies(data?.companies || []);
      if (data?.csrfToken) setCsrfToken(data.csrfToken);
      applyTheme(data?.user?.theme || 'light');
    } catch (err) {
      setUser(null);
      setStudent(null);
      setCompanies([]);
      applyTheme('light');
    } finally {
      setLoading(false);
    }
  }, [applyTheme]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    const data = res.data?.data;
    setUser(data.user);
    setStudent(data.student || null);
    setCompanies(data.companies || []);
    if (data.csrfToken) setCsrfToken(data.csrfToken);
    applyTheme(data.user?.theme || 'light');
    return data.user;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const data = res.data?.data;
    setUser(data.user);
    setStudent(data.student || null);
    setCompanies([]);
    if (data.csrfToken) setCsrfToken(data.csrfToken);
    applyTheme(data.user?.theme || 'light');
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
      setStudent(null);
      setCompanies([]);
      applyTheme('light');
    }
  };

  const toggleTheme = async () => {
    const nextTheme = user?.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    if (user) {
      setUser((prev) => (prev ? { ...prev, theme: nextTheme } : prev));
      try {
        await api.put('/auth/preferences', { theme: nextTheme });
      } catch (err) {
        // Revert only if server rejects
        applyTheme(user.theme || 'light');
        setUser((prev) => (prev ? { ...prev, theme: user.theme } : prev));
        throw err;
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        student,
        companies,
        loading,
        setUser,
        setStudent,
        login,
        register,
        logout,
        refreshSession,
        toggleTheme,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
