import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock } from 'lucide-react';
import { useApp } from '../../app/AppContext.jsx';
import { BrandLogo } from '../../components/BrandLogo.jsx';

export function PinGate({ onUnlocked }) {
  const { config, navigate } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const expected = config.operatorPin || '1234';
    if (pin.trim() === expected) {
      setError('');
      onUnlocked();
    } else {
      setError('PIN salah. Silakan coba lagi.');
    }
  };

  return (
    <div className="clv-pin-gate">
      <div className="clv-card clv-pin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <BrandLogo subtitle="Studio" />
          <span className="clv-badge">
            <Lock size={13} />
            <span>PIN</span>
          </span>
        </div>

        <div>
          <h1 className="font-serif" style={{ margin: '6px 0 6px', fontSize: '1.7rem', color: 'var(--c-maroon)' }}>
            Masuk Studio Pengantin
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--c-ink-muted)', lineHeight: 1.55 }}>
            Masukkan PIN operator untuk melihat rekapan video tamu, mengatur tema booth, atau export arsip.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          <div className="clv-field">
            <label className="clv-label" htmlFor="studio-pin-input">
              PIN Studio
            </label>
            <input
              id="studio-pin-input"
              type="password"
              inputMode="numeric"
              className="clv-input"
              placeholder="Masukkan PIN (default: 1234)"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError('');
              }}
              autoFocus
            />
          </div>

          {error && (
            <p role="alert" style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--c-danger)' }}>
              {error}
            </p>
          )}

          <button type="submit" className="clv-btn clv-btn-gold clv-btn-lg">
            <KeyRound size={18} />
            <span>Masuk Studio</span>
          </button>
        </form>

        <button type="button" className="clv-btn clv-btn-ghost" onClick={() => navigate('/')}>
          <ArrowLeft size={16} />
          <span>Kembali ke Beranda</span>
        </button>
      </div>
    </div>
  );
}
