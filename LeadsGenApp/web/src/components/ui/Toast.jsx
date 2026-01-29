import React, { createContext, useContext, useState } from 'react';
import { X, CheckCircle, AlertTriangle, AlertCircle, Info } from 'lucide-react';

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const addToast = (toast) => {
        const id = Math.random().toString(36).substr(2, 9);
        setToasts((prev) => [...prev, { id, ...toast }]);

        if (toast.duration !== 0) {
            setTimeout(() => {
                removeToast(id);
            }, toast.duration || 5000);
        }
    };

    const removeToast = (id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    return (
        <ToastContext.Provider value={{ addToast, removeToast }}>
            {children}
            <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
                {toasts.map((toast) => (
                    <Toast key={toast.id} {...toast} onClose={() => removeToast(toast.id)} />
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};

const Toast = ({ type = 'info', title, message, onClose }) => {
    const types = {
        success: { icon: CheckCircle, bg: 'bg-white', border: 'border-green-200', text: 'text-green-800', iconColor: 'text-green-500' },
        error: { icon: AlertCircle, bg: 'bg-white', border: 'border-red-200', text: 'text-red-800', iconColor: 'text-red-500' },
        warning: { icon: AlertTriangle, bg: 'bg-white', border: 'border-yellow-200', text: 'text-yellow-800', iconColor: 'text-yellow-500' },
        info: { icon: Info, bg: 'bg-white', border: 'border-blue-200', text: 'text-blue-800', iconColor: 'text-blue-500' },
    };

    const style = types[type] || types.info;
    const Icon = style.icon;

    return (
        <div className={`flex items-start gap-3 w-80 p-4 rounded-lg border shadow-lg transition-all animate-in slide-in-from-right-full ${style.bg} ${style.border}`}>
            <Icon className={`h-5 w-5 mt-0.5 ${style.iconColor}`} />
            <div className="flex-1">
                {title && <h4 className={`text-sm font-semibold mb-1 ${style.text}`}>{title}</h4>}
                <p className="text-sm text-slate-600">{message}</p>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X size={16} />
            </button>
        </div>
    );
};
