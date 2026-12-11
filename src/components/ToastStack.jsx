import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useApp } from '../app/AppContext.jsx';

export function ToastStack() {
  const { toasts } = useApp();
  if (!toasts.length) return null;

  return (
    <div className="clv-toast-stack" aria-live="polite" role="status">
      {toasts.map((toast) => (
        <div key={toast.id} className="clv-toast" data-type={toast.type}>
          {toast.type === 'success' && <CheckCircle2 size={18} color="var(--c-success)" />}
          {toast.type === 'error' && <AlertCircle size={18} color="var(--c-danger)" />}
          {toast.type === 'info' && <Info size={18} color="var(--c-gold)" />}
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
