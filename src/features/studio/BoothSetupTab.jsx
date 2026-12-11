import React, { useEffect, useState } from 'react';
import { Check, ImagePlus, Plus, Trash2, Upload, Video } from 'lucide-react';
import { useApp } from '../../app/AppContext.jsx';
import { BOOTH_LAYOUTS, THEME_OPTIONS } from '../../config/themes.js';
import { dbService } from '../../services/db.js';

export function BoothSetupTab() {
  const {
    activeEvent,
    eventsList,
    switchEvent,
    createEvent,
    updateEvent,
    thankYouAsset,
    brandLogoAsset,
    brandLogoUrl,
    refreshAssets,
    showToast,
    showConfirm,
  } = useApp();

  const [groomName, setGroomName] = useState('');
  const [brideName, setBrideName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [venue, setVenue] = useState('');
  const [recordSeconds, setRecordSeconds] = useState(60);
  const [theme, setTheme] = useState('royal-ivory');
  const [boothLayout, setBoothLayout] = useState('landscape-split');

  const [isNewOpen, setIsNewOpen] = useState(false);
  const [newGroom, setNewGroom] = useState('');
  const [newBride, setNewBride] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newVenue, setNewVenue] = useState('');

  const [thankYouPreviewUrl, setThankYouPreviewUrl] = useState(null);

  useEffect(() => {
    if (!activeEvent) return;
    setGroomName(activeEvent.groomName || '');
    setBrideName(activeEvent.brideName || '');
    setSubtitle(activeEvent.subtitle || '');
    setVenue(activeEvent.venue || '');
    setRecordSeconds(activeEvent.recordSeconds || 60);
    setTheme(activeEvent.theme || 'royal-ivory');
    setBoothLayout(activeEvent.boothLayout || 'landscape-split');
  }, [activeEvent]);

  useEffect(() => {
    if (!thankYouAsset?.blob) {
      setThankYouPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(thankYouAsset.blob);
    setThankYouPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [thankYouAsset]);

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!activeEvent) return;
    await updateEvent(activeEvent.id, {
      groomName,
      brideName,
      subtitle,
      venue,
      recordSeconds,
      theme,
      boothLayout,
    });
    showToast('Pengaturan acara & booth disimpan.', 'success');
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    await createEvent({
      groomName: newGroom || 'Mempelai Pria',
      brideName: newBride || 'Mempelai Wanita',
      subtitle: newSubtitle || 'Hari Bahagia Kami',
      venue: newVenue || 'Lokasi Acara',
      theme,
      boothLayout,
      recordSeconds,
    });
    setIsNewOpen(false);
    setNewGroom('');
    setNewBride('');
    setNewSubtitle('');
    setNewVenue('');
    showToast('Sesi acara baru dibuat dan diaktifkan.', 'success');
  };

  const handleUploadThankYou = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeEvent) return;
    await dbService.saveAsset({
      key: `thankyou_video:${activeEvent.id}`,
      eventId: activeEvent.id,
      kind: 'thankyou_video',
      filename: file.name,
      mimeType: file.type || 'video/mp4',
      sizeBytes: file.size,
      blob: file,
      updatedAt: Date.now(),
    });
    await refreshAssets(activeEvent.id);
    showToast('Video terima kasih pengantin tersimpan offline.', 'success');
    e.target.value = '';
  };

  const handleRemoveThankYou = async () => {
    if (!activeEvent) return;
    const ok = await showConfirm(
      'Hapus Video Terima Kasih?',
      'Tombol putar pesan pengantin di booth akan disembunyikan sampai video baru diunggah.',
      'Hapus Video',
    );
    if (!ok) return;
    await dbService.deleteAsset(`thankyou_video:${activeEvent.id}`);
    await refreshAssets(activeEvent.id);
    showToast('Video terima kasih dihapus.', 'info');
  };

  const handleUploadLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeEvent) return;
    await dbService.saveAsset({
      key: 'brand_logo',
      eventId: activeEvent.id,
      kind: 'brand_logo',
      filename: file.name,
      mimeType: file.type || 'image/png',
      sizeBytes: file.size,
      blob: file,
      updatedAt: Date.now(),
    });
    await refreshAssets(activeEvent.id);
    showToast('Logo brand diperbarui di Landing, Booth, dan Studio.', 'success');
    e.target.value = '';
  };

  const handleResetLogo = async () => {
    await dbService.deleteAsset('brand_logo');
    await refreshAssets(activeEvent?.id);
    showToast('Logo dikembalikan ke bawaan Coloverate.', 'info');
  };

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <section className="clv-card clv-panel" aria-label="Pilih atau Buat Sesi Acara">
        <div className="clv-toolbar">
          <div>
            <h2 className="font-serif" style={{ margin: 0, fontSize: '1.4rem', color: 'var(--c-maroon)' }}>
              Sesi Acara Aktif
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--c-ink-muted)' }}>
              Rekaman tamu di Booth akan otomatis masuk ke sesi acara yang sedang aktif.
            </p>
          </div>

          <div className="clv-toolbar-group">
            <select
              className="clv-select"
              style={{ width: 'auto', minHeight: 44 }}
              value={activeEvent?.id || ''}
              onChange={(e) => switchEvent(e.target.value)}
              aria-label="Pilih acara aktif"
            >
              {eventsList.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.title} ({evt.subtitle || 'Tanpa tanggal'})
                </option>
              ))}
            </select>

            <button
              type="button"
              className="clv-btn clv-btn-outline clv-btn-sm"
              onClick={() => setIsNewOpen((v) => !v)}
            >
              <Plus size={15} />
              <span>Acara Baru</span>
            </button>
          </div>
        </div>

        {isNewOpen && (
          <form
            onSubmit={handleCreateEvent}
            style={{
              padding: 18,
              borderRadius: 16,
              background: 'var(--c-bg)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              gap: 12,
            }}
          >
            <strong style={{ fontSize: 14 }}>Buat Sesi Acara Baru</strong>
            <div className="clv-field-row">
              <input
                type="text"
                className="clv-input"
                placeholder="Nama Mempelai Pria"
                value={newGroom}
                onChange={(e) => setNewGroom(e.target.value)}
              />
              <input
                type="text"
                className="clv-input"
                placeholder="Nama Mempelai Wanita"
                value={newBride}
                onChange={(e) => setNewBride(e.target.value)}
              />
            </div>
            <div className="clv-field-row">
              <input
                type="text"
                className="clv-input"
                placeholder="Tanggal (misal: Minggu, 13 Desember 2026)"
                value={newSubtitle}
                onChange={(e) => setNewSubtitle(e.target.value)}
              />
              <input
                type="text"
                className="clv-input"
                placeholder="Venue (misal: Gedung Sribudaya)"
                value={newVenue}
                onChange={(e) => setNewVenue(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="clv-btn clv-btn-gold clv-btn-sm">
                Buat &amp; Aktifkan
              </button>
              <button type="button" className="clv-btn clv-btn-outline clv-btn-sm" onClick={() => setIsNewOpen(false)}>
                Batal
              </button>
            </div>
          </form>
        )}
      </section>

      <div className="clv-setup-grid">
        <form className="clv-card clv-panel" onSubmit={handleSaveEvent}>
          <h3 className="font-serif" style={{ margin: 0, fontSize: '1.35rem', color: 'var(--c-maroon)' }}>
            Detail Mempelai, Tema &amp; Mode Layar
          </h3>

          <div className="clv-field-row">
            <div className="clv-field">
              <label className="clv-label" htmlFor="setup-groom">Mempelai Pria</label>
              <input
                id="setup-groom"
                type="text"
                className="clv-input"
                value={groomName}
                onChange={(e) => setGroomName(e.target.value)}
              />
            </div>
            <div className="clv-field">
              <label className="clv-label" htmlFor="setup-bride">Mempelai Wanita</label>
              <input
                id="setup-bride"
                type="text"
                className="clv-input"
                value={brideName}
                onChange={(e) => setBrideName(e.target.value)}
              />
            </div>
          </div>

          <div className="clv-field-row">
            <div className="clv-field">
              <label className="clv-label" htmlFor="setup-subtitle">Tanggal / Subjudul</label>
              <input
                id="setup-subtitle"
                type="text"
                className="clv-input"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
            </div>
            <div className="clv-field">
              <label className="clv-label" htmlFor="setup-venue">Lokasi / Venue</label>
              <input
                id="setup-venue"
                type="text"
                className="clv-input"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
              />
            </div>
          </div>

          <div className="clv-field">
            <label className="clv-label" htmlFor="setup-duration">Durasi Maksimal Rekam</label>
            <select
              id="setup-duration"
              className="clv-select"
              value={recordSeconds}
              onChange={(e) => setRecordSeconds(Number(e.target.value))}
            >
              <option value={30}>30 Detik</option>
              <option value={45}>45 Detik</option>
              <option value={60}>60 Detik (Direkomendasikan)</option>
              <option value={90}>90 Detik</option>
              <option value={120}>120 Detik</option>
            </select>
          </div>

          <div className="clv-field">
            <span className="clv-label">Tema Warna</span>
            <div className="clv-theme-grid" role="radiogroup" aria-label="Pilih tema warna">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={theme === t.id}
                  className={`clv-theme-option ${theme === t.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setTheme(t.id);
                    document.documentElement.setAttribute('data-theme', t.id);
                  }}
                >
                  <div className="clv-swatches">
                    <span style={{ background: t.bg }} />
                    <span style={{ background: t.accent }} />
                    <span style={{ background: t.primary }} />
                    <span style={{ background: t.border }} />
                  </div>
                  <div>
                    <strong style={{ fontSize: 13 }}>{t.name}</strong>
                    <div style={{ fontSize: 11, color: 'var(--c-ink-muted)' }}>{t.badge}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="clv-field">
            <span className="clv-label">Mode Layar Booth</span>
            <div className="clv-theme-grid" role="radiogroup" aria-label="Pilih mode layar booth">
              {BOOTH_LAYOUTS.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  role="radio"
                  aria-checked={boothLayout === mode.id}
                  className={`clv-theme-option ${boothLayout === mode.id ? 'is-active' : ''}`}
                  onClick={() => setBoothLayout(mode.id)}
                >
                  <strong style={{ fontSize: 13 }}>{mode.name}</strong>
                  <span style={{ fontSize: 11, color: 'var(--c-gold)' }}>{mode.subtitle}</span>
                  <span style={{ fontSize: 11, color: 'var(--c-ink-muted)', lineHeight: 1.4 }}>
                    {mode.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="clv-btn clv-btn-gold">
            <Check size={18} />
            <span>Simpan Pengaturan Booth</span>
          </button>
        </form>

        <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
          <section className="clv-card clv-panel" aria-label="Video Terima Kasih Pengantin">
            <div>
              <h3 className="font-serif" style={{ margin: 0, fontSize: '1.35rem', color: 'var(--c-maroon)' }}>
                Video Terima Kasih Pengantin
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--c-ink-muted)', lineHeight: 1.5 }}>
                Video ini muncul sebagai tombol utama di layar Booth tepat setelah ucapan tamu selesai tersimpan.
              </p>
            </div>

            {thankYouPreviewUrl ? (
              <div style={{ display: 'grid', gap: 10 }}>
                <div className="clv-couple-player" style={{ margin: 0 }}>
                  <video src={thankYouPreviewUrl} controls playsInline />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <span>
                    <Video size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
                    {thankYouAsset.filename} ({(thankYouAsset.sizeBytes / (1024 * 1024)).toFixed(2)} MB)
                  </span>
                  <button type="button" className="clv-btn clv-btn-outline clv-btn-sm" onClick={handleRemoveThankYou}>
                    <Trash2 size={14} color="var(--c-danger)" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: '22px 16px',
                  borderRadius: 14,
                  border: '1.5px dashed var(--c-border)',
                  textAlign: 'center',
                  color: 'var(--c-ink-muted)',
                  fontSize: 13,
                }}
              >
                Belum ada video terima kasih pengantin untuk acara ini.
              </div>
            )}

            <label className="clv-btn clv-btn-maroon" style={{ cursor: 'pointer' }}>
              <Upload size={17} />
              <span>{thankYouAsset ? 'Ganti Video Terima Kasih' : 'Unggah Video Terima Kasih'}</span>
              <input
                type="file"
                accept="video/mp4,video/quicktime,video/webm"
                onChange={handleUploadThankYou}
                style={{ display: 'none' }}
              />
            </label>
          </section>

          <section className="clv-card clv-panel" aria-label="Slot Logo Brand Terpusat">
            <div>
              <h3 className="font-serif" style={{ margin: 0, fontSize: '1.35rem', color: 'var(--c-maroon)' }}>
                Slot Logo Brand
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--c-ink-muted)', lineHeight: 1.5 }}>
                Pasang logo resmi klien sekali di sini agar tampil konsisten di Landing, Booth, dan Studio.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <img
                src={brandLogoUrl || '/brand/logo.svg'}
                alt="Preview Logo Aktif"
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid var(--c-border)',
                }}
              />
              <div style={{ fontSize: 13, color: 'var(--c-ink-muted)' }}>
                <div><strong>Status:</strong> {brandLogoAsset ? brandLogoAsset.filename : 'Logo Coloverate Bawaan'}</div>
                <div>Format disarankan: SVG atau PNG transparan 1:1</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <label className="clv-btn clv-btn-outline clv-btn-sm" style={{ cursor: 'pointer' }}>
                <ImagePlus size={15} />
                <span>Unggah Logo Kustom</span>
                <input
                  type="file"
                  accept="image/svg+xml,image/png,image/webp"
                  onChange={handleUploadLogo}
                  style={{ display: 'none' }}
                />
              </label>

              {brandLogoAsset && (
                <button type="button" className="clv-btn clv-btn-ghost clv-btn-sm" onClick={handleResetLogo}>
                  Reset ke Coloverate
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
