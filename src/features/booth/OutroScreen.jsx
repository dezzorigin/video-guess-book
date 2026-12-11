import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Volume2 } from 'lucide-react';

export function OutroScreen({
  event,
  guestName,
  couplePhotoUrl,
  outroMedia,
  onFinish,
}) {
  const hasOutro = Boolean(event?.enableOutroMedia && outroMedia?.url);
  const isAudio = hasOutro && outroMedia.kind === 'audio';
  const isVideo = hasOutro && outroMedia.kind === 'video';
  const [countdown, setCountdown] = useState(hasOutro ? null : 7);

  useEffect(() => {
    if (countdown === null) return undefined;
    if (countdown <= 0) {
      onFinish();
      return undefined;
    }
    const t = window.setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [countdown, onFinish]);

  return (
    <div className="bv-card bv-outro-card">
      <div className="bv-outro-head">
        <span className="bv-saved-pill">
          <CheckCircle2 size={16} />
          <span>Ucapan Tersimpan</span>
        </span>
        <button type="button" className="bv-btn-ghost" onClick={onFinish}>
          <RotateCcw size={15} />
          <span>Tamu Berikutnya</span>
        </button>
      </div>

      {isVideo ? (
        <div className="bv-outro-video-wrap">
          <div className="bv-outro-copy-inline">
            <h2>Terima Kasih, {guestName || 'Tamu Spesial'}!</h2>
            <p>Ada pesan terima kasih singkat dari {event?.title || 'kedua mempelai'} untuk Anda.</p>
          </div>
          <div className="bv-media-stage">
            <video
              src={outroMedia.url}
              autoPlay
              playsInline
              controls
              onEnded={() => setCountdown(4)}
              className="bv-media-video"
            />
          </div>
        </div>
      ) : isAudio ? (
        <div className="bv-outro-audio-wrap">
          <img
            src={couplePhotoUrl || '/landing-assets/friends.webp'}
            alt={event?.title || 'Mempelai'}
            className="bv-outro-avatar"
          />
          <h2>Terima Kasih, {guestName || 'Tamu Spesial'}!</h2>
          <p>Dengarkan ucapan terima kasih hangat dari {event?.title || 'kedua mempelai'}.</p>
          <div className="bv-audio-box">
            <Volume2 size={20} />
            <audio
              src={outroMedia.url}
              autoPlay
              controls
              onEnded={() => setCountdown(4)}
            />
          </div>
        </div>
      ) : (
        <div className="bv-outro-simple">
          <div className="bv-outro-check-ring">
            <CheckCircle2 size={42} />
          </div>
          <h2>Terima Kasih, {guestName || 'Tamu Spesial'}!</h2>
          <p>
            Doa dan ucapan Anda telah tersimpan rapi untuk{' '}
            <strong>{event?.title || 'kedua mempelai'}</strong>.
          </p>
        </div>
      )}

      <div className="bv-outro-foot">
        <button type="button" className="bv-btn-primary bv-btn-lg" onClick={onFinish}>
          <span>Selesai · Kembali ke Layar Utama</span>
          {countdown !== null && <span className="bv-count-badge">{countdown}s</span>}
        </button>
      </div>
    </div>
  );
}
