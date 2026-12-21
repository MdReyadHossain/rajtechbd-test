import React from 'react';
import { ToastItem } from '../types/coldchain.types';

interface ToastContainerProps {
    toasts: ToastItem[];
    onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
    toasts,
    onDismiss,
}) => {
    if (toasts.length === 0) return null;

    return (
        <div className="toast-stack" aria-live="polite">
            {toasts.map((toast) => (
                <div key={toast.id} className={`toast-item toast-${toast.variant}`}>
                    <div className="toast-body">
                        <div className="toast-title-row">
                            <strong>{toast.title}</strong>
                            {toast.badge && <span className="toast-badge">{toast.badge}</span>}
                        </div>
                        <p>{toast.message}</p>
                    </div>
                    <button
                        type="button"
                        className="toast-close"
                        onClick={() => onDismiss(toast.id)}
                        aria-label="Dismiss notification"
                    >
                        ✕
                    </button>
                </div>
            ))}
        </div>
    );
};
