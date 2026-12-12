import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearSession, getStoredUser, getToken, saveSession } from '../lib/api';

const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  const [token, setToken] = useState(getToken);
  const [booting, setBooting] = useState(Boolean(getToken()));

  // Validate a persisted session against the API on first load. A revoked or
  // expired token is cleared so the UI never shows a stale signed-in state.
  useEffect(() => {
    if (!token) {
      setBooting(false);
      return undefined;
    }
    let active = true;
    api
      .me()
      .then(({ data }) => {
        if (!active) return;
        setUser(data.user);
        saveSession({ token, user: data.user });
      })
      .catch(() => {
        if (!active) return;
        clearSession();
        setUser(null);
        setToken(null);
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const login = async (credentials) => {
    const { data } = await api.login(credentials);
    saveSession(data);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.register(payload);
    saveSession(data);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    clearSession();
    setToken(null);
    setUser(null);
  };

  const value = {
    user,
    token,
    booting,
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
