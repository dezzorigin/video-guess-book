import React from 'react';
import { useApp } from '../app/AppContext.jsx';

export function ConfirmDialog() {
  const { confirmState, resolveConfirm } = useApp();
  if (!confirmState.isOpen) return null;

  return (
    <div className="clv-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="clv-confirm-title">
      <div className="clv-modal">
        <h3 id="clv-confirm-title" className="font-serif" style={{ margin: '0 0 8px', fontSize: '1.4rem', color: 'var(--c-maroon)' }}>
          {confirmState.title}
        </h3>
        <p style={{ margin: '0 0 22px', color: 'var(--c-ink-muted)', lineHeight: 1.55 }}>
          {confirmState.message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="clv-btn clv-btn-outline" onClick={() => resolveConfirm(false)}>
            {confirmState.cancelText}
          </button>
          <button type="button" className="clv-btn clv-btn-maroon" onClick={() => resolveConfirm(true)}>
            {confirmState.confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
