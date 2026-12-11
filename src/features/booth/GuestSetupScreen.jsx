import React from 'react';
import { ArrowLeft, ArrowRight, Check, LayoutGrid, Palette, Smartphone, User } from 'lucide-react';
import { BOOTH_THEMES, FRAME_STYLES } from '../../domain/boothMachine.js';

export function GuestSetupScreen({
  mode,
  phoneConnected,
  guestName,
  guestOrigin,
  frameStyle,
  theme,
  onChangeGuestName,
  onChangeGuestOrigin,
  onSelectFrame,
  onSelectTheme,
  onBack,
  onContinue,
}) {
  const canProceed = guestName.trim().length >= 2;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canProceed) return;
    onContinue();
  };

  return (
    <div className="bv-card bv-setup-card">
      <div className="bv-setup-top">
        <button type="button" className="bv-back-link" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Kembali</span>
        </button>

        {mode === 'qr-phone' && (
          <span className={`bv-sync-pill${phoneConnected ? ' is-live' : ''}`}>
            <Smartphone size={14} />
            <span>{phoneConnected ? 'HP Tamu Tersambung' : 'Menunggu HP Tamu'}</span>
          </span>
        )}
      </div>

      <form className="bv-setup-grid" onSubmit={handleSubmit}>
        {/* Left: Guest Identity (required for clean video export filename) */}
        <section className="bv-setup-col">
          <div className="bv-section-head">
            <span className="bv-section-ico">
              <User size={18} />
            </span>
            <div>
              <h2>Data Tamu</h2>
              <p>Isi nama Anda agar video ucapan tersusun rapi untuk mempelai.</p>
            </div>
          </div>

          <div className="bv-field">
            <label htmlFor="booth-guest-name">Nama Lengkap *</label>
            <input
              id="booth-guest-name"
              type="text"
              placeholder="Contoh: Nabil & Keluarga"
              value={guestName}
              onChange={(e) => onChangeGuestName(e.target.value)}
              autoComplete="off"
              required
            />
          </div>

          <div className="bv-field">
            <label htmlFor="booth-guest-origin">Asal / Hubungan (Opsional)</label>
            <input
              id="booth-guest-origin"
              type="text"
              placeholder="Contoh: Sahabat Kuliah / Banda Aceh"
              value={guestOrigin}
              onChange={(e) => onChangeGuestOrigin(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div className="bv-setup-foot">
            <button
              type="submit"
              className="bv-btn-primary bv-btn-lg"
              disabled={!canProceed}
            >
              <span>Mulai Rekam Ucapan</span>
              <ArrowRight size={18} />
            </button>
            {mode === 'qr-phone' && (
              <p className="bv-helper-note">
                Anda juga bisa menekan tombol Mulai langsung dari layar HP.
              </p>
            )}
          </div>
        </section>

        {/* Right: Frame Style & Visual Theme */}
        <section className="bv-setup-col bv-setup-col-right">
          <div className="bv-section-head">
            <span className="bv-section-ico">
              <LayoutGrid size={18} />
            </span>
            <div>
              <h2>Bentuk Layar</h2>
              <p>Pilih bingkai tampilan kamera sesuai selera Anda.</p>
            </div>
          </div>

          <div className="bv-frame-grid" role="radiogroup" aria-label="Pilih bentuk layar">
            {FRAME_STYLES.map((item) => {
              const active = frameStyle === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`bv-choice-card${active ? ' is-selected' : ''}`}
                  onClick={() => onSelectFrame(item.id)}
                >
                  <div className={`bv-frame-preview bv-fp-${item.id}`} aria-hidden="true" />
                  <div className="bv-choice-copy">
                    <strong>{item.label}</strong>
                    <small>{item.desc}</small>
                  </div>
                  {active && (
                    <span className="bv-choice-check" aria-hidden="true">
                      <Check size={12} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="bv-theme-block">
            <div className="bv-theme-label">
              <Palette size={15} />
              <span>Nuansa Warna</span>
            </div>
            <div className="bv-theme-row" role="radiogroup" aria-label="Pilih nuansa warna">
              {BOOTH_THEMES.map((t) => {
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`bv-theme-pill${active ? ' is-selected' : ''}`}
                    onClick={() => onSelectTheme(t.id)}
                  >
                    <span className="bv-swatches" aria-hidden="true">
                      {t.swatch.map((hex) => (
                        <i key={hex} style={{ background: hex }} />
                      ))}
                    </span>
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </form>
    </div>
  );
}
