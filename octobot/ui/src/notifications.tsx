import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

interface NotificationContextType {
  errorMessage: string | null;
  successMessage: string | null;
  showError: (msg: string) => void;
  showSuccess: (msg: string) => void;
  clearError: () => void;
  clearSuccess: () => void;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

export function useNotifications(): NotificationContextType {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearError = useCallback(() => setErrorMessage(null), []);
  const clearSuccess = useCallback(() => setSuccessMessage(null), []);

  const showError = useCallback((msg: string) => {
    setErrorMessage(msg);
    if (errorTimer.current) clearTimeout(errorTimer.current);
    errorTimer.current = setTimeout(() => setErrorMessage(null), 5000);
  }, []);

  const showSuccess = useCallback((msg: string) => {
    setSuccessMessage(msg);
    if (successTimer.current) clearTimeout(successTimer.current);
    successTimer.current = setTimeout(() => setSuccessMessage(null), 3000);
  }, []);

  return (
    <NotificationContext.Provider value={{ errorMessage, successMessage, showError, showSuccess, clearError, clearSuccess }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function NotificationAlerts() {
  const { errorMessage, successMessage, clearError, clearSuccess } = useNotifications();

  return (
    <>
      {errorMessage && (
        <div className="alert alert-danger" role="alert" style={{ marginTop: 20 }}>
          <button type="button" className="close" aria-label="Close" onClick={clearError}>
            <span aria-hidden="true">&times;</span>
          </button>
          {errorMessage}
        </div>
      )}
      {successMessage && (
        <div className="alert alert-success" role="alert" style={{ marginTop: 20 }}>
          <button type="button" className="close" aria-label="Close" onClick={clearSuccess}>
            <span aria-hidden="true">&times;</span>
          </button>
          {successMessage}
        </div>
      )}
    </>
  );
}
