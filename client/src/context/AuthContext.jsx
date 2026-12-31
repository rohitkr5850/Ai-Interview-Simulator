import { useState, useEffect, useCallback, useMemo } from 'react';
import { authService } from '../services/authService.js';
import { AuthContext } from './authContext.js';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authService.clearLegacyCredentials();
    const handleExpired = () => setUser(null);
    window.addEventListener('interview-studio:session-expired', handleExpired);
    authService.getMe()
      .then((response) => { if (active) setUser(response.user); })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => {
      active = false;
      window.removeEventListener('interview-studio:session-expired', handleExpired);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const response = await authService.login(email, password);
    setUser(response.user);
    return response;
  }, []);

  const register = useCallback(async (userData) => {
    const response = await authService.register(userData);
    setUser(response.user);
    return response;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    void authService.logout();
  }, []);

  const updateUser = useCallback((userData) => {
    setUser(userData);
  }, []);

  const value = useMemo(() => ({
    user,
    login,
    register,
    logout,
    updateUser,
    loading,
    isAuthenticated: !!user,
  }), [user, login, register, logout, updateUser, loading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

