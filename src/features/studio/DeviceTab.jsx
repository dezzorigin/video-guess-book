import React, { useEffect, useRef, useState } from 'react';
import { Camera, KeyRound, Mic, RefreshCw, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { useApp } from '../../app/AppContext.jsx';
import { dbService } from '../../services/db.js';
import { mediaService } from '../../services/media.js';

export function DeviceTab() {
  const { config, updateConfig, showToast } = useApp();

  const [cameras, setCameras] = useState([]);
  const [mics, setMics] = useState([]);
  const [micLevel, setMicLevel] = useState(0);
  const [nativeMime, setNativeMime] = useState('');
  const [swReady, setSwReady] = useState(false);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [storage, setStorage] = useState({ usedMB: 0, availableMB: 0, quotaMB: 0, isPersisted: false });

  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinFeedback, setPinFeedback] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const loadDiagnostics = async () => {
    setNativeMime(mediaService.detectBestMimeType() || 'Default Browser');
    const [devices, quota] = await Promise.all([
      mediaService.getDevices(),
      dbService.getStorageStatus(),
    ]);
    setCameras(devices.cameras);
    setMics(devices.mics);
    setStorage(quota);

    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      setSwReady(Boolean(reg));
    }
  };

  useEffect(() => {
    loadDiagnostics();
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const startTestPreview = async (cameraId = config.preferredCameraId, micId = config.preferredMicId) => {
    mediaService.stopAudioVisualizer();
    mediaService.stopStream(streamRef.current);
    streamRef.current = null;

    try {
      const stream = await mediaService.requestMediaStream({ cameraId, micId });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.muted = true;
        videoRef.current.defaultMuted = true;
        videoRef.current.playsInline = true;
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      mediaService.startAudioVisualizer(stream, (pct) => setMicLevel(pct));
      const refreshed = await mediaService.getDevices();
      setCameras(refreshed.cameras);
      setMics(refreshed.mics);
    } catch {
      showToast('Izin kamera/mikrofon ditolak atau perangkat sedang sibuk.', 'error');
    }
  };

  useEffect(() => {
    return () => {
      mediaService.stopAudioVisualizer();
      mediaService.stopStream(streamRef.current);
      streamRef.current = null;
    };
  }, []);

  const handleSavePin = (e) => {
    e.preventDefault();
    const clean = newPin.trim();
    if (!/^[0-9]{4,8}$/.test(clean)) {
      setPinFeedback('PIN harus 4 sampai 8 digit angka.');
      return;
    }
    if (clean !== confirmPin.trim()) {
      setPinFeedback('Konfirmasi PIN tidak cocok.');
      return;
    }
    updateConfig({ operatorPin: clean });
    setNewPin('');
    setConfirmPin('');
    setPinFeedback('PIN Studio berhasil diganti.');
    showToast('PIN Studio berhasil diperbarui.', 'success');
  };

  return (
    <div className="clv-setup-grid">
      <section className="clv-card clv-panel" aria-label="Kamera dan Mikrofon">
        <div className="clv-toolbar">
          <h3 className="font-serif" style={{ margin: 0, fontSize: '1.35rem', color: 'var(--c-maroon)' }}>
            Kamera &amp; Mikrofon Booth
          </h3>
          <button type="button" className="clv-btn clv-btn-outline clv-btn-sm" onClick={() => startTestPreview()}>
            <RefreshCw size={15} />
            <span>Uji Kamera &amp; Mic</span>
          </button>
        </div>

        <div className="clv-camera-frame">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={config.mirrorCamera !== false ? 'clv-video-mirrored' : ''}
          />
        </div>

        <div className="clv-field">
          <label className="clv-label" htmlFor="device-camera">
            <Camera size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
            Pilih Kamera
          </label>
          <select
            id="device-camera"
            className="clv-select"
            value={config.preferredCameraId || ''}
            onChange={(e) => {
              const id = e.target.value || null;
              updateConfig({ preferredCameraId: id });
              startTestPreview(id, config.preferredMicId);
            }}
          >
            <option value="">Kamera Depan Default (Wide Ideal 1080p)</option>
            {cameras.map((cam, idx) => (
              <option key={cam.deviceId || idx} value={cam.deviceId}>
                {cam.label || `Kamera ${idx + 1}`}
              </option>
            ))}
          </select>
        </div>

        <div className="clv-field">
          <label className="clv-label" htmlFor="device-mic">
            <Mic size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
            Pilih Mikrofon
          </label>
          <select
            id="device-mic"
            className="clv-select"
            value={config.preferredMicId || ''}
            onChange={(e) => {
              const id = e.target.value || null;
              updateConfig({ preferredMicId: id });
              startTestPreview(config.preferredCameraId, id);
            }}
          >
            <option value="">Mikrofon Default Perangkat</option>
            {mics.map((m, idx) => (
              <option key={m.deviceId || idx} value={m.deviceId}>
                {m.label || `Mikrofon ${idx + 1}`}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'grid', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span>Level Input Mikrofon</span>
            <span>{micLevel}%</span>
          </div>
          <div className="clv-progress-bar">
            <div className="clv-progress-fill" style={{ width: `${micLevel}%` }} />
          </div>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={config.mirrorCamera !== false}
            onChange={(e) => updateConfig({ mirrorCamera: e.target.checked })}
          />
          <span>Cerminkan pratinjau kamera (nyaman untuk kamera depan iPad)</span>
        </label>
      </section>

      <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
        <section className="clv-card clv-panel" aria-label="Diagnostik Offline">
          <h3 className="font-serif" style={{ margin: 0, fontSize: '1.35rem', color: 'var(--c-maroon)' }}>
            Kesiapan Offline &amp; Format Video
          </h3>

          <div style={{ display: 'grid', gap: 10, fontSize: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Koneksi Saat Ini</span>
              <span className="clv-badge">
                {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
                <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Service Worker Cache</span>
              <span className={`clv-badge ${swReady ? 'clv-badge-ok' : ''}`}>
                {swReady ? 'Aktif & Siap Offline' : 'Mode Dev / Belum Terdaftar'}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Container Rekam Asli</span>
              <span className="clv-badge font-mono" style={{ fontSize: 11 }}>{nativeMime}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Penyimpanan Persisten</span>
              <span className={`clv-badge ${storage.isPersisted ? 'clv-badge-ok' : ''}`}>
                <ShieldCheck size={14} />
                <span>{storage.isPersisted ? 'Persisted' : 'Standard Browser'}</span>
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Sisa Kuota iPad / Browser</span>
              <strong>{storage.availableMB.toFixed(0)} MB tersedia</strong>
            </div>
          </div>
        </section>

        <section className="clv-card clv-panel" aria-label="Keamanan PIN Studio">
          <h3 className="font-serif" style={{ margin: 0, fontSize: '1.35rem', color: 'var(--c-maroon)' }}>
            Ganti PIN Studio
          </h3>

          <form onSubmit={handleSavePin} style={{ display: 'grid', gap: 12 }}>
            <div className="clv-field">
              <label className="clv-label" htmlFor="studio-new-pin">PIN baru</label>
              <input
                id="studio-new-pin"
                type="password"
                inputMode="numeric"
                className="clv-input"
                placeholder="4–8 digit angka"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
              />
            </div>

            <div className="clv-field">
              <label className="clv-label" htmlFor="studio-confirm-pin">Konfirmasi PIN baru</label>
              <input
                id="studio-confirm-pin"
                type="password"
                inputMode="numeric"
                className="clv-input"
                placeholder="Ulangi PIN baru"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
              />
            </div>

            {pinFeedback && (
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--c-maroon)' }}>
                {pinFeedback}
              </p>
            )}

            <button type="submit" className="clv-btn clv-btn-maroon">
              <KeyRound size={17} />
              <span>Simpan PIN Baru</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
