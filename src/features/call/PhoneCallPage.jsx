import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mic, Phone, PhoneCall, PhoneOff, WifiOff } from 'lucide-react';
import { getCallSessionId } from '../../app/router.js';
import { BRAND } from '../../config/brand.js';
import {
  fetchBoothSession,
  patchBoothSession,
  startPhoneAudioOffer,
} from '../../services/boothSync.js';

function formatCallTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Subtle local Web Audio ring-back tone (zero external audio files).
 */
function createRingbackPlayer() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return { stop() {}, playConnected() {} };

  let ctx = null;
  let timer = null;

  const ensureCtx = () => {
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };

  const beep = () => {
    try {
      const c = ensureCtx();
      const now = c.currentTime;
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.04);
      gain.gain.setValueAtTime(0.045, now + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      gain.connect(c.destination);

      const osc1 = c.createOscillator();
      const osc2 = c.createOscillator();
      osc1.frequency.value = 440;
      osc2.frequency.value = 480;
      osc1.connect(gain);
      osc2.connect(gain);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.68);
      osc2.stop(now + 0.68);
    } catch {
      // Ignore Web Audio restriction
    }
  };

  beep();
  timer = window.setInterval(beep, 1800);

  return {
    stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
    playConnected() {
      this.stop();
      try {
        const c = ensureCtx();
        const now = c.currentTime;
        const gain = c.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        gain.connect(c.destination);

        const osc = c.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.09);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.26);
      } catch {
        // Ignore
      }
    },
    close() {
      this.stop();
      try {
        ctx?.close?.();
      } catch {}
    },
  };
}

export function PhoneCallPage() {
  const sessionId = getCallSessionId();
  const [phase, setPhase] = useState('loading'); // loading | ready | ringing | calling | done | missing
  const [session, setSession] = useState(null);
  const [guestName, setGuestName] = useState('');
  const [guestOrigin, setGuestOrigin] = useState('');
  const [audioStatus, setAudioStatus] = useState('connecting'); // connecting | phone-webrtc | ipad-fallback
  const [callSeconds, setCallSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const rtcRef = useRef(null);
  const ringRef = useRef(null);

  // Connect to D1 session on mount & wake up iPad immediately
  useEffect(() => {
    let active = true;
    if (!sessionId) {
      setPhase('missing');
      return undefined;
    }

    (async () => {
      const existing = await fetchBoothSession(sessionId);
      if (!active) return;
      if (!existing) {
        setPhase('missing');
        return;
      }
      setSession(existing);
      if (existing.guestName) setGuestName(existing.guestName);
      if (existing.guestOrigin) setGuestOrigin(existing.guestOrigin);

      await patchBoothSession(sessionId, { phoneConnected: true });
      if (active) setPhase('ready');
    })();

    return () => {
      active = false;
      rtcRef.current?.close?.();
      ringRef.current?.close?.();
    };
  }, [sessionId]);

  // Poll session during BOTH 'ringing' (masks iPad 3-2-1 + WebRTC handshake) and 'calling'
  useEffect(() => {
    if ((phase !== 'ringing' && phase !== 'calling') || !sessionId) return undefined;
    let cancelled = false;
    const startedAt = Date.now();

    const poll = async () => {
      const latest = await fetchBoothSession(sessionId);
      if (cancelled || !latest) return;

      if (rtcRef.current) {
        if (latest.ipadAnswer) {
          await rtcRef.current.applyAnswer(latest.ipadAnswer);
        }
        if (latest.ipadIce?.length) {
          await rtcRef.current.addIpadCandidates(latest.ipadIce);
        }
      }

      if (latest.audioMode === 'phone-webrtc') {
        setAudioStatus('phone-webrtc');
      } else if (Date.now() - startedAt > 4500 && audioStatus === 'connecting') {
        setAudioStatus('ipad-fallback');
      }

      // Transition from Ringing -> Active Call the exact moment iPad starts recording ('live')
      if (phase === 'ringing' && (latest.state === 'live' || Date.now() - startedAt > 6500)) {
        ringRef.current?.playConnected?.();
        setCallSeconds(0);
        setPhase('calling');
      }

      if (latest.state === 'done') {
        ringRef.current?.close?.();
        rtcRef.current?.close?.();
        rtcRef.current = null;
        setPhase('done');
      }
    };

    const id = window.setInterval(poll, 350);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [phase, sessionId, audioStatus]);

  // Call duration timer (runs ONLY once iPad is live!)
  useEffect(() => {
    if (phase !== 'calling') return undefined;
    const id = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  const handleStartCall = async (e) => {
    e.preventDefault();
    if (submitting || guestName.trim().length < 2) return;
    setSubmitting(true);

    // Start soft ringing tone immediately on tap to mask WebRTC connect + iPad 3-2-1 countdown
    ringRef.current?.close?.();
    ringRef.current = createRingbackPlayer();
    setPhase('ringing');

    const peer = await startPhoneAudioOffer(sessionId);
    if (peer) {
      rtcRef.current = peer;
      setAudioStatus('connecting');
    } else {
      setAudioStatus('ipad-fallback');
    }

    await patchBoothSession(sessionId, {
      guestName: guestName.trim(),
      guestOrigin: guestOrigin.trim(),
      phoneConnected: true,
      state: 'ringing',
    });

    setSubmitting(false);
  };

  const handleHangupAndSend = async () => {
    if (submitting) return;
    setSubmitting(true);
    ringRef.current?.close?.();
    await patchBoothSession(sessionId, { state: 'stopping' });
    const peerToClose = rtcRef.current;
    rtcRef.current = null;
    window.setTimeout(() => peerToClose?.close?.(), 900);
    setSubmitting(false);
    setPhase('done');
  };

  if (phase === 'loading') {
    return (
      <div className="bv-call-shell">
        <div className="bv-call-sheet">
          <img src={BRAND.defaultWordmarkUrl} alt={BRAND.name} className="bv-call-logo" />
          <p className="bv-call-muted">Menghubungkan ke layar iPad...</p>
        </div>
      </div>
    );
  }

  if (phase === 'missing') {
    return (
      <div className="bv-call-shell">
        <div className="bv-call-sheet">
          <img src={BRAND.defaultWordmarkUrl} alt={BRAND.name} className="bv-call-logo" />
          <div className="bv-call-err-ico">
            <WifiOff size={28} />
          </div>
          <h1>Sesi Tidak Ditemukan</h1>
          <p className="bv-call-muted">
            Pindai ulang kode QR terbaru di layar iPad, atau rekam langsung melalui layar iPad.
          </p>
        </div>
      </div>
    );
  }

  if (phase === 'ringing') {
    return (
      <div className="bv-phone-active bv-phone-ringing">
        <div className="bv-phone-top">
          <img src={BRAND.defaultWordmarkLightUrl} alt={BRAND.name} className="bv-brand-light" />
          <span className="bv-phone-ring-pill">
            <PhoneCall size={13} />
            <span>MENGHUBUNGKAN</span>
          </span>
        </div>

        <div className="bv-phone-center">
          <div className="bv-phone-avatar-ring is-ringing">
            <img
              src="/landing-assets/friends.webp"
              alt={session?.eventTitle || 'Mempelai'}
              className="bv-phone-avatar"
            />
          </div>
          <h1>{session?.eventTitle || 'Hari Bahagia'}</h1>
          <p className="bv-phone-guest">{guestName}</p>
          <p className="bv-phone-ring-status">Memanggil layar iPad...</p>
          <div className="bv-phone-audio-status">
            <Mic size={16} />
            <span>
              {audioStatus === 'phone-webrtc'
                ? 'Suara HP siap · Bersiap menghadap kamera'
                : 'Menyiapkan koneksi suara & hitung mundur...'}
            </span>
          </div>
        </div>

        <div className="bv-phone-bottom">
          <button
            type="button"
            className="bv-phone-cancel"
            onClick={() => {
              ringRef.current?.close?.();
              rtcRef.current?.close?.();
              setPhase('ready');
            }}
          >
            Batalkan
          </button>
          <p>Lihat ke arah kamera iPad, rekaman segera dimulai.</p>
        </div>
      </div>
    );
  }

  if (phase === 'calling') {
    return (
      <div className="bv-phone-active">
        <div className="bv-phone-top">
          <img src={BRAND.defaultWordmarkLightUrl} alt={BRAND.name} className="bv-brand-light" />
          <span className="bv-phone-live-pill">
            <i />
            <span>SEDANG MEREKAM</span>
          </span>
        </div>

        <div className="bv-phone-center">
          <div className="bv-phone-avatar-ring">
            <img
              src="/landing-assets/friends.webp"
              alt={session?.eventTitle || 'Mempelai'}
              className="bv-phone-avatar"
            />
          </div>
          <h1>{session?.eventTitle || 'Hari Bahagia'}</h1>
          <p className="bv-phone-guest">{guestName}</p>
          <div className="bv-phone-timer">{formatCallTime(callSeconds)}</div>

          <div className="bv-phone-audio-status">
            <Mic size={16} />
            <span>
              {audioStatus === 'phone-webrtc'
                ? 'Mikrofon HP Terhubung · Bicara dekat HP Anda'
                : audioStatus === 'connecting'
                  ? 'Menghubungkan mikrofon HP...'
                  : 'Kontrol aktif · Suara direkam lewat iPad'}
            </span>
          </div>
        </div>

        <div className="bv-phone-bottom">
          <button
            type="button"
            className="bv-phone-hangup"
            onClick={handleHangupAndSend}
            disabled={submitting}
          >
            <PhoneOff size={22} />
            <span>Kirim &amp; Tutup Telepon</span>
          </button>
          <p>Klik saat Anda selesai menyampaikan doa dan ucapan.</p>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="bv-call-shell">
        <div className="bv-call-sheet bv-call-done">
          <img src={BRAND.defaultWordmarkUrl} alt={BRAND.name} className="bv-call-logo" />
          <div className="bv-outro-check-ring">
            <CheckCircle2 size={38} />
          </div>
          <h1>Ucapan Terkirim!</h1>
          <p className="bv-call-muted">
            Terima kasih, <strong>{guestName || 'Tamu Spesial'}</strong>. Doa dan pesan Anda telah
            tersimpan rapi untuk <strong>{session?.eventTitle || 'kedua mempelai'}</strong>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bv-call-shell">
      <div className="bv-call-hero-strip" aria-hidden="true">
        <img src="/landing-assets/friends.webp" alt="" />
        <div className="bv-call-hero-fade" />
      </div>

      <form className="bv-call-sheet" onSubmit={handleStartCall}>
        <img src={BRAND.defaultWordmarkUrl} alt={BRAND.name} className="bv-call-logo" />
        <h1>{session?.eventTitle || 'Buku Tamu Video'}</h1>
        <p className="bv-call-muted">
          Tulis nama Anda lalu tekan Mulai. HP Anda akan terhubung dengan iPad untuk merekam suara
          ucapan secara jernih.
        </p>

        <div className="bv-field">
          <label htmlFor="call-guest-name">Nama Lengkap *</label>
          <input
            id="call-guest-name"
            type="text"
            placeholder="Contoh: Nabil & Keluarga"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            onBlur={() => {
              if (guestName.trim()) patchBoothSession(sessionId, { guestName: guestName.trim() });
            }}
            autoComplete="off"
            required
          />
        </div>

        <div className="bv-field">
          <label htmlFor="call-guest-origin">Asal / Hubungan (Opsional)</label>
          <input
            id="call-guest-origin"
            type="text"
            placeholder="Contoh: Sahabat / Banda Aceh"
            value={guestOrigin}
            onChange={(e) => setGuestOrigin(e.target.value)}
            onBlur={() => {
              if (guestOrigin.trim()) patchBoothSession(sessionId, { guestOrigin: guestOrigin.trim() });
            }}
            autoComplete="off"
          />
        </div>

        <button
          type="submit"
          className="bv-btn-primary bv-btn-xl"
          disabled={submitting || guestName.trim().length < 2}
        >
          <Phone size={19} />
          <span>{submitting ? 'Menghubungkan...' : 'Mulai'}</span>
        </button>
      </form>
    </div>
  );
}
