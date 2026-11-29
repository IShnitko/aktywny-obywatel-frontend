// ToastProvider.jsx — globalne powiadomienia toast (zamiast window.alert()).
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Alert, AlertTitle, Snackbar, Stack } from '@mui/material';

const ToastContext = createContext(() => {});

export const useToast = () => useContext(ToastContext);

let toastId = 0;

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const showToast = useCallback(({ message, severity = 'success', title, duration = 4200 }) => {
        toastId += 1;
        const id = toastId;
        setToasts((current) => [...current, { id, message, severity, title }]);
        setTimeout(() => {
            setToasts((current) => current.filter((t) => t.id !== id));
        }, duration);
    }, []);

    const handleClose = (id) => {
        setToasts((current) => current.filter((t) => t.id !== id));
    };

    const value = useMemo(() => showToast, [showToast]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            {toasts.map((toast, index) => (
                <Snackbar
                    key={toast.id}
                    open
                    autoHideDuration={toast.duration ?? 4200}
                    onClose={() => handleClose(toast.id)}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                    sx={{ bottom: { xs: 84, md: `${24 + index * 62}px` } }}
                >
                    <Alert
                        onClose={() => handleClose(toast.id)}
                        severity={toast.severity}
                        variant="filled"
                        sx={{ borderRadius: '12px', boxShadow: 'var(--shadow-card-hover)', minWidth: 280 }}
                    >
                        {toast.title && <AlertTitle sx={{ mb: 0.25, fontWeight: 800 }}>{toast.title}</AlertTitle>}
                        {toast.message}
                    </Alert>
                </Snackbar>
            ))}
        </ToastContext.Provider>
    );
};

export default ToastProvider;
