import React, { useEffect, useRef, useState } from 'react';
import { Mic, Smartphone, Square, VideoOff } from 'lucide-react';
import { mediaService } from '../../services/media.js';
import { dbService } from '../../services/db.js';
import { BRAND } from '../../config/brand.js';

function formatClock(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RecordStageScreen({
  event,
  config,
  guestName,
  guestOrigin,
  frameStyle,
  remoteAudioStream,
  remoteStopToken,
  onRecordingStarted,
  onSaved,
  onCancel,
}) {
  const maxSeconds = Number(event?.recordSeconds) || 60;
  const videoRef = useRef(null);
  const localStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const startedAtRef = useRef(0);
  const savedOnceRef = useRef(false);

  const [phase, setPhase] = useState('preparing'); // preparing | countdown | recording | saving | error
  const [countdown, setCountdown] = useState(3);
  const [elapsed, setElapsed] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [usingPhoneAudio, setUsingPhoneAudio] = useState(false);

  // Acquire local iPad camera stream
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stream = await mediaService.requestMediaStream({
          cameraId: config?.preferredCameraId || null,
          micId: config?.preferredMicId || null,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setPhase('countdown');
      } catch (err) {
        if (active) {
          setErrorMsg(
            err?.message ||
              'Kamera tidak dapat diakses. Pastikan izin kamera & mikrofon diizinkan pada browser.',
          );
          setPhase('error');
        }
      }
    })();

    return () => {
      active = false;
      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.stop();
        }
      } catch {}
      try {
        localStreamRef.current?.getTracks().forEach((t) => t.stop());
      } catch {}
      try {
        audioCtxRef.current?.close?.();
      } catch {}
    };
  }, [config?.preferredCameraId, config?.preferredMicId]);

  // 3-2-1 Countdown
  useEffect(() => {
    if (phase !== 'countdown') return undefined;
    if (countdown <= 0) {
      startRecording();
      return undefined;
    }
    const t = window.setTimeout(() => setCountdown((c) => c - 1), 850);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, countdown]);

  // Recording elapsed timer + auto-stop at maxSeconds
  useEffect(() => {
    if (phase !== 'recording') return undefined;
    const id = window.setInterval(() => {
      const sec = Math.floor((Date.now() - startedAtRef.current) / 1000);
      setElapsed(sec);
      if (sec >= maxSeconds) {
        stopRecording();
      }
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, maxSeconds]);

  // Respond to remote "Kirim & Tutup Telepon" from guest phone
  useEffect(() => {
    if (remoteStopToken > 0 && phase === 'recording') {
      stopRecording();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteStopToken, phase]);

  const finalizeAndSave = async (actualMime, isPhoneAudio) => {
    if (savedOnceRef.current) return;
    savedOnceRef.current = true;
    setPhase('saving');

    const recordedAt = Date.now();
    const durationSec = Math.max(1, Math.round((recordedAt - startedAtRef.current) / 1000));
    const blob = new Blob(chunksRef.current, { type: actualMime });

    const record = {
      id: `rec_${recordedAt}_${Math.random().toString(36).slice(2, 6)}`,
      eventId: event?.id || 'evt_default',
      guestName: guestName.trim() || 'Tamu Spesial',
      guestOrigin: guestOrigin.trim(),
      frameStyle,
      audioSource: isPhoneAudio ? 'phone-webrtc' : 'ipad-mic',
      recordedAt,
      durationSec,
      mimeType: actualMime,
      sizeBytes: blob.size,
      blob,
    };

    try {
      await dbService.saveRecording(record);
    } catch (err) {
      console.error('[Coloverate] saveRecording error:', err);
    }

    try {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {}
    try {
      audioCtxRef.current?.close?.();
    } catch {}

    onSaved(record);
  };

  const startRecording = () => {
    const localStream = localStreamRef.current;
    if (!localStream) return;

    const videoTracks = localStream.getVideoTracks();
    const remoteAudioTracks = remoteAudioStream?.getAudioTracks?.() || [];
    const liveRemoteAudio = remoteAudioTracks.filter((t) => t.readyState === 'live');

    let finalAudioTracks = localStream.getAudioTracks();
    let isPhoneAudio = false;

    // Route remote WebRTC audio through AudioContext -> MediaStreamDestination so Chrome/Safari
    // continuously pumps audio frames and never stalls MediaRecorder if the phone disconnects
    if (liveRemoteAudio.length > 0) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(new MediaStream(liveRemoteAudio));
          const dest = ctx.createMediaStreamDestination();
          src.connect(dest);
          finalAudioTracks = dest.stream.getAudioTracks();
          isPhoneAudio = true;
        }
      } catch {
        finalAudioTracks = localStream.getAudioTracks();
        isPhoneAudio = false;
      }
    }

    setUsingPhoneAudio(isPhoneAudio);

    const combinedStream = new MediaStream([...videoTracks, ...finalAudioTracks]);
    const preferredMime = mediaService.detectBestMimeType();

    chunksRef.current = [];
    savedOnceRef.current = false;

    const recorder = mediaService.createMediaRecorder(combinedStream, preferredMime);
    recorderRef.current = recorder;

    recorder.ondataavailable = (evt) => {
      if (evt.data && evt.data.size > 0) {
        chunksRef.current.push(evt.data);
      }
    };

    recorder.onstop = () => {
      const actualMime = recorder.mimeType || preferredMime || 'video/webm';
      finalizeAndSave(actualMime, isPhoneAudio);
    };

    startedAtRef.current = Date.now();
    recorder.start(500);
    setPhase('recording');
    onRecordingStarted?.();
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {}
      // Safety net: guarantee save even if a browser MediaRecorder delays onstop
      window.setTimeout(() => {
        if (!savedOnceRef.current) {
          finalizeAndSave(rec.mimeType || 'video/webm', usingPhoneAudio);
        }
      }, 2200);
    }
  };

  if (phase === 'error') {
    return (
      <div className="bv-card bv-error-card">
        <div className="bv-error-ico">
          <VideoOff size={32} />
        </div>
        <h2>Kamera Belum Siap</h2>
        <p>{errorMsg}</p>
        <div className="bv-error-actions">
          <button type="button" className="bv-btn-primary" onClick={onCancel}>
            Kembali ke Pengaturan
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`bv-record-shell bv-frame-${frameStyle}`}>
      {/* Top Status Bar */}
      <header className="bv-record-bar">
        <div className="bv-record-guest">
          <strong>{guestName || 'Tamu Spesial'}</strong>
          {guestOrigin && <span>{guestOrigin}</span>}
        </div>

        <div className="bv-record-status-group">
          <span className={`bv-audio-pill${usingPhoneAudio ? ' is-phone' : ''}`}>
            {usingPhoneAudio ? <Smartphone size={14} /> : <Mic size={14} />}
            <span>{usingPhoneAudio ? 'Suara HP Aktif' : 'Mikrofon iPad'}</span>
          </span>

          {phase === 'recording' && (
            <span className="bv-rec-pill" aria-live="polite">
              <i />
              <span>REC · {formatClock(elapsed)} / {formatClock(maxSeconds)}</span>
            </span>
          )}
        </div>
      </header>

      {/* Camera Viewport styled in chosen frame */}
      <div className="bv-viewfinder-wrap">
        <div className="bv-viewfinder">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`bv-camera-video${config?.mirrorCamera !== false ? ' is-mirrored' : ''}`}
          />

          {frameStyle === 'cinema' && (
            <>
              <div className="bv-cinema-bar bv-cinema-top" aria-hidden="true" />
              <div className="bv-cinema-bar bv-cinema-bot" aria-hidden="true" />
            </>
          )}

          {phase === 'countdown' && countdown > 0 && (
            <div className="bv-countdown-overlay" aria-live="assertive">
              <span className="bv-countdown-num">{countdown}</span>
              <p>Tersenyum ke kamera...</p>
            </div>
          )}

          {phase === 'saving' && (
            <div className="bv-countdown-overlay">
              <p className="bv-saving-text">Menyimpan ucapan Anda...</p>
            </div>
          )}
        </div>

        {frameStyle === 'polaroid' && (
          <div className="bv-polaroid-foot">
            <span>{event?.title || BRAND.name}</span>
            <small>{guestName || 'Ucapan Tamu'}</small>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <footer className="bv-record-foot">
        {phase === 'recording' ? (
          <button
            type="button"
            className="bv-btn-stop"
            onClick={stopRecording}
          >
            <Square size={18} fill="currentColor" />
            <span>Selesai &amp; Simpan</span>
          </button>
        ) : (
          <button type="button" className="bv-btn-ghost-dark" onClick={onCancel}>
            Batalkan
          </button>
        )}
      </footer>
    </div>
  );
}
