import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowRight, Smartphone, Video, WifiOff } from 'lucide-react';
import { BRAND } from '../../config/brand.js';

export function WelcomeScreen({
  event,
  couplePhotoUrl,
  session,
  isOnline,
  onStartDirect,
}) {
  const [qrSvg, setQrSvg] = useState('');
  const callUrl = session?.id
    ? `${window.location.origin}/call/${session.id}`
    : '';

  useEffect(() => {
    let active = true;
    if (!callUrl) {
      setQrSvg('');
      return undefined;
    }
    QRCode.toString(callUrl, {
      type: 'svg',
      margin: 1,
      color: { dark: '#0E4749', light: '#FFFFFF' },
    })
      .then((svg) => {
        if (active) setQrSvg(svg);
      })
      .catch(() => {
        if (active) setQrSvg('');
      });
    return () => {
      active = false;
    };
  }, [callUrl]);

  const title = event?.title || 'Abdi & Wafa';
  const headline = event?.welcomeHeadline || 'Kirimkan Doa & Ucapan Terbaik';
  const subtext =
    event?.welcomeSubtext ||
    'Rekam pesan hangat Anda untuk kedua mempelai. Pindai QR lewat HP agar suara lebih jernih, atau rekam langsung di layar ini.';

  return (
    <div className="bv-card bv-welcome-card">
      {/* Left: Editorial Couple Photo Panel */}
      <div className="bv-welcome-visual">
        <img
          src={couplePhotoUrl || '/landing-assets/friends.webp'}
          alt={title}
          className="bv-welcome-photo"
        />
        <div className="bv-welcome-scrim" />
        <div className="bv-welcome-visual-inner">
          <img
            src={BRAND.defaultWordmarkLightUrl}
            alt={BRAND.name}
            className="bv-brand-light"
          />
          <div className="bv-welcome-caption">
            <span className="bv-event-pill">{event?.venue || 'Buku Tamu Video'}</span>
            <h1>{title}</h1>
            <p className="bv-welcome-headline">{headline}</p>
            <p className="bv-welcome-sub">{subtext}</p>
          </div>
        </div>
      </div>

      {/* Right: Clean Two-Path Guest Entry (Scan QR or Direct iPad) */}
      <div className="bv-welcome-actions">
        <div className="bv-welcome-actions-inner">
          {event?.allowQrPhoneMode !== false && (
            <div className="bv-qr-panel">
              <div className="bv-qr-head">
                <span className="bv-qr-ico">
                  <Smartphone size={18} />
                </span>
                <div>
                  <h2>Pindai QR lewat HP</h2>
                  <p>HP Anda menjadi mikrofon pribadi agar suara tetap jernih.</p>
                </div>
              </div>

              <div className="bv-qr-box">
                {isOnline && qrSvg ? (
                  <>
                    <div
                      className="bv-qr-svg"
                      aria-label={`Kode QR sesi ${session?.id}`}
                      dangerouslySetInnerHTML={{ __html: qrSvg }}
                    />
                    <span className="bv-qr-code-tag">Kode Sesi · {session?.id}</span>
                  </>
                ) : (
                  <div className="bv-qr-offline">
                    <WifiOff size={22} />
                    <strong>Mode Offline Aktif</strong>
                    <span>Gunakan tombol di bawah untuk merekam langsung di iPad.</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="bv-divider" aria-hidden="true">
            <span>atau</span>
          </div>

          <button
            type="button"
            className="bv-btn-primary bv-btn-xl"
            onClick={onStartDirect}
          >
            <Video size={20} />
            <span>Rekam Langsung di iPad</span>
            <ArrowRight size={18} />
          </button>

          <p className="bv-helper-note">
            Tanpa perlu pindai QR. Ucapan tersimpan otomatis begitu selesai.
          </p>
        </div>
      </div>
    </div>
  );
}
