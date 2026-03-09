import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import * as apiModule from './api';

interface AuthContextType {
  isLoggedIn: boolean;
  username: string;
  doLogin: (username: string, password: string) => Promise<void>;
  doLogout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(() => !!sessionStorage.getItem('session'));
  const [username, setUsername] = useState(() => sessionStorage.getItem('username') || '');
  const checkInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const doLogout = useCallback(() => {
    const wasLoggedIn = !!sessionStorage.getItem('session');
    if (wasLoggedIn) {
      apiModule.logout().catch(() => {});
    }
    sessionStorage.clear();
    setIsLoggedIn(false);
    setUsername('');
    if (checkInterval.current) {
      clearInterval(checkInterval.current);
      checkInterval.current = null;
    }
    navigate('/login');
  }, [navigate]);

  useEffect(() => {
    apiModule.setLogoutCallback(doLogout);
  }, [doLogout]);

  const startSessionCheck = useCallback(() => {
    if (checkInterval.current) {
      clearInterval(checkInterval.current);
    }
    checkInterval.current = setInterval(() => {
      if (sessionStorage.getItem('session')) {
        apiModule.checkSession().catch((e) => {
          if (e?.response?.status === 403) {
            doLogout();
          }
        });
      }
    }, 30000);
  }, [doLogout]);

  useEffect(() => {
    if (isLoggedIn) {
      startSessionCheck();
    }
    return () => {
      if (checkInterval.current) {
        clearInterval(checkInterval.current);
      }
    };
  }, [isLoggedIn, startSessionCheck]);

  const doLogin = useCallback(async (user: string, pass: string) => {
    const resp = await apiModule.login(user, pass);
    sessionStorage.setItem('session', resp.data.session);
    sessionStorage.setItem('username', user);
    setIsLoggedIn(true);
    setUsername(user);
    navigate('/users');
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ isLoggedIn, username, doLogin, doLogout }}>
      {children}
    </AuthContext.Provider>
  );
}
