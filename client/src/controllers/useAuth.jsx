import { useState, useEffect, createContext, useContext } from 'react';
import {
  login as loginService,
  logout as logoutService,
  getCurrentUser,
  register as registerService,
  verifyOtp as verifyOtpService,
  resendOtp as resendOtpService,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pendingRegistration, setPendingRegistration] = useState(() => {
    try {
      const stored = localStorage.getItem('uniride_pending_registration');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const storedUser = getCurrentUser();
    setUser(storedUser);
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const { user: loggedInUser } = await loginService(email, password);
      setUser(loggedInUser);
      return loggedInUser;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (data) => {
    setLoading(true);
    setError(null);
    try {
      const result = await registerService(data);
      const pending = { email: data.email, password: data.password };
      setPendingRegistration(pending);
      localStorage.setItem('uniride_pending_registration', JSON.stringify(pending));
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (email, otp) => {
    setLoading(true);
    setError(null);
    try {
      await verifyOtpService(email, otp);
      if (pendingRegistration?.email === email && pendingRegistration?.password) {
        const { user: loggedInUser } = await loginService(email, pendingRegistration.password);
        setUser(loggedInUser);
        setPendingRegistration(null);
        localStorage.removeItem('uniride_pending_registration');
        return loggedInUser;
      }
      return null;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async (email) => {
    try {
      return await resendOtpService(email);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const logout = async () => {
    try {
      await logoutService();
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        login,
        register,
        verifyOtp,
        resendOtp,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
