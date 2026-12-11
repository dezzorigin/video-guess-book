import React, { useState } from 'react';
import { ArrowLeft, Briefcase, Check, Eye, EyeOff, Heart, Loader2 } from 'lucide-react';
import { useApp } from '../../app/AppContext.jsx';
import { BRAND } from '../../config/brand.js';

const COLLAGE_TILES = [
  { src: '/landing-assets/party-1.webp', alt: 'Tamu resepsi malam' },
  { src: '/landing-assets/friends.webp', alt: 'Bridesmaids tersenyum' },
  { src: '/landing-assets/snap-3.webp', alt: 'Tamu undangan di taman' },
  { src: '/landing-assets/party-2.webp', alt: 'Kebersamaan keluarga' },
  { src: '/landing-assets/snap-8.webp', alt: 'Momen bahagia sahabat' },
  { src: '/landing-assets/party-4.webp', alt: 'Doa hangat untuk mempelai' },
];

export function LoginPage() {
  const { navigate, setAuthUser, showToast, brandLogoUrl } = useApp();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [role, setRole] = useState('couple');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);

    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? { name: name.trim(), role, email: email.trim(), password }
          : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Email atau kata sandi belum sesuai. Silakan periksa kembali.');
        return;
      }

      setAuthUser(data.user);
      showToast(`Selamat datang, ${data.user.name}.`, 'success');
      navigate('/studio');
    } catch {
      setError('Server autentikasi sedang tidak terjangkau. Periksa koneksi Anda lalu coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="clv-auth-shell">
      {/* Desktop atmospheric dark backdrop */}
      <div className="clv-auth-backdrop" aria-hidden="true" />

      {/* Mobile-only 3-column wedding photo mosaic header (matches mobile reference) */}
      <div className="clv-auth-mobile-hero" aria-hidden="true">
        <div className="clv-mosaic-grid">
          <div className="clv-mosaic-col">
            <img src={COLLAGE_TILES[0].src} alt="" className="clv-tile clv-tile-sm" />
            <img src={COLLAGE_TILES[3].src} alt="" className="clv-tile clv-tile-lg" />
          </div>
          <div className="clv-mosaic-col clv-mosaic-col-mid">
            <img src={COLLAGE_TILES[1].src} alt="" className="clv-tile clv-tile-md" />
            <img src={COLLAGE_TILES[4].src} alt="" className="clv-tile clv-tile-lg" />
          </div>
          <div className="clv-mosaic-col">
            <img src={COLLAGE_TILES[2].src} alt="" className="clv-tile clv-tile-sm" />
            <img src={COLLAGE_TILES[5].src} alt="" className="clv-tile clv-tile-lg" />
          </div>
        </div>
        <div className="clv-mosaic-fade" />
        <button
          type="button"
          className="clv-mobile-back"
          onClick={() => navigate('/')}
          aria-label="Kembali ke Beranda"
        >
          <ArrowLeft size={16} />
          <span>Beranda</span>
        </button>
      </div>

      {/* Centered floating white card on desktop; seamless sheet on mobile */}
      <div className="clv-auth-card">
        {/* Desktop left editorial photo panel */}
        <aside className="clv-auth-visual" aria-hidden="true">
          <img src="/landing-assets/friends.webp" alt="" className="clv-auth-photo" />
          <div className="clv-auth-scrim" />
          <div className="clv-auth-visual-inner">
            <button
              type="button"
              className="clv-auth-brand-btn"
              onClick={() => navigate('/')}
              tabIndex={-1}
            >
              <img
                src={brandLogoUrl || BRAND.defaultWordmarkLightUrl}
                alt={BRAND.name}
                className="clv-auth-visual-logo"
              />
            </button>

            <div className="clv-auth-visual-copy">
              <h2>
                SETIAP UCAPAN
                <br />
                LAYAK DIKENANG.
              </h2>
              <p>
                Masuk untuk menyiapkan acara pernikahan, memilih nuansa layar tamu, dan membuka kembali
                seluruh doa hangat keluarga serta sahabat.
              </p>
              <span className="clv-auth-domain">
                co<em className="clv-auth-love">love</em>rate.my.id
              </span>
            </div>
          </div>
        </aside>

        {/* Right clean white form panel */}
        <main className="clv-auth-pane">
          <div className="clv-auth-form-wrap">
            <button
              type="button"
              className="clv-auth-back"
              onClick={() => navigate('/')}
            >
              <ArrowLeft size={15} />
              <span>Kembali ke Beranda</span>
            </button>

            {/* Mobile official dark wordmark above Welcome */}
            <img
              src={brandLogoUrl || BRAND.defaultWordmarkUrl}
              alt={BRAND.name}
              className="clv-auth-mobile-logo"
            />

            <header className="clv-auth-head">
              <h1>{mode === 'login' ? 'Selamat Datang!' : 'Buat Akun Baru'}</h1>
              <p>
                {mode === 'login'
                  ? 'Silakan masuk untuk mengelola ruang acara Anda.'
                  : 'Daftarkan akun mempelai atau tim acara untuk memulai.'}
              </p>
            </header>

            <form className="clv-auth-form" onSubmit={handleSubmit}>
              {mode === 'register' && (
                <>
                  <div className="clv-auth-field">
                    <label htmlFor="login-name">Nama Mempelai / Nama WO</label>
                    <input
                      id="login-name"
                      type="text"
                      placeholder="Contoh: Abdi & Wafa"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="clv-auth-field">
                    <span className="clv-auth-label" id="role-group-label">Peran Anda</span>
                    <div className="clv-role-grid" role="radiogroup" aria-labelledby="role-group-label">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={role === 'couple'}
                        className={`clv-role-card${role === 'couple' ? ' is-selected' : ''}`}
                        onClick={() => setRole('couple')}
                      >
                        <span className="clv-role-ico">
                          <Heart size={16} />
                        </span>
                        <span className="clv-role-copy">
                          <strong>Mempelai</strong>
                          <small>Tuan rumah acara</small>
                        </span>
                        {role === 'couple' && (
                          <span className="clv-role-check" aria-hidden="true">
                            <Check size={12} />
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={role === 'wo'}
                        className={`clv-role-card${role === 'wo' ? ' is-selected' : ''}`}
                        onClick={() => setRole('wo')}
                      >
                        <span className="clv-role-ico">
                          <Briefcase size={16} />
                        </span>
                        <span className="clv-role-copy">
                          <strong>Wedding Organizer</strong>
                          <small>Tim &amp; vendor acara</small>
                        </span>
                        {role === 'wo' && (
                          <span className="clv-role-check" aria-hidden="true">
                            <Check size={12} />
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}

              <div className="clv-auth-field">
                <label htmlFor="login-email">Email</label>
                <input
                  id="login-email"
                  type="email"
                  placeholder="Masukkan email Anda"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="clv-auth-field">
                <label htmlFor="login-password">Kata Sandi</label>
                <div className="clv-auth-pw-wrap">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={mode === 'register' ? 'Minimal 6 karakter' : 'Masukkan kata sandi'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    required
                  />
                  <button
                    type="button"
                    className="clv-auth-eye"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {mode === 'login' && (
                <div className="clv-auth-meta">
                  <label className="clv-auth-check">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    <span>Ingat saya</span>
                  </label>
                  <button
                    type="button"
                    className="clv-auth-link"
                    onClick={() =>
                      showToast('Hubungi admin Coloverate untuk pemulihan kata sandi.', 'info')
                    }
                  >
                    Lupa kata sandi?
                  </button>
                </div>
              )}

              {error && (
                <p role="alert" className="clv-auth-error">
                  {error}
                </p>
              )}

              <button type="submit" className="clv-auth-submit" disabled={submitting}>
                {submitting && <Loader2 size={18} className="clv-spin" />}
                <span>
                  {submitting
                    ? 'Memproses...'
                    : mode === 'login'
                      ? 'Masuk'
                      : 'Daftar & Masuk'}
                </span>
              </button>
            </form>

            <p className="clv-auth-switch-text">
              {mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
              <button
                type="button"
                className="clv-auth-link-strong"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
              >
                {mode === 'login' ? 'Daftar' : 'Masuk'}
              </button>
            </p>

            <p className="clv-auth-demo">
              Akun percobaan: <code>demo@coloverate.my.id</code> / <code>coloverate2026</code>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
