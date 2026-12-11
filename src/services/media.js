/**
 * Coloverate Media Service
 * Native container selection (iPad Safari MP4 priority), wide-angle camera
 * request with safe constraint fallbacks, and live mic level metering.
 */

let audioCtx = null;
let analyser = null;
let rafId = null;

export const mediaService = {
  detectBestMimeType() {
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
      return '';
    }
    const candidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=h264,aac',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=h264,opus',
      'video/webm',
    ];
    for (const mime of candidates) {
      try {
        if (MediaRecorder.isTypeSupported(mime)) return mime;
      } catch {
        // continue checking fallbacks
      }
    }
    return '';
  },

  getExtensionForMime(mimeType = '') {
    return mimeType.toLowerCase().includes('mp4') ? 'mp4' : 'webm';
  },

  async getDevices() {
    if (!navigator.mediaDevices?.enumerateDevices) {
      return { cameras: [], mics: [] };
    }
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      return {
        cameras: list.filter((d) => d.kind === 'videoinput'),
        mics: list.filter((d) => d.kind === 'audioinput'),
      };
    } catch {
      return { cameras: [], mics: [] };
    }
  },

  async requestMediaStream({ cameraId = null, micId = null } = {}) {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Browser ini tidak mendukung akses kamera dan mikrofon.');
    }

    const attempts = [
      {
        video: {
          ...(cameraId ? { deviceId: { exact: cameraId } } : { facingMode: 'user' }),
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: micId ? { deviceId: { exact: micId } } : true,
      },
      {
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: true,
      },
      {
        video: { facingMode: 'user' },
        audio: true,
      },
    ];

    let lastErr = null;
    for (const constraints of attempts) {
      try {
        return await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('Gagal membuka kamera.');
  },

  createMediaRecorder(stream, preferredMimeType = '') {
    const mimeType = preferredMimeType || this.detectBestMimeType();
    const optionsList = [];
    if (mimeType) {
      optionsList.push({
        mimeType,
        videoBitsPerSecond: 2_500_000,
        audioBitsPerSecond: 128_000,
      });
      optionsList.push({ mimeType });
    }
    optionsList.push(undefined);

    let lastErr = null;
    for (const opts of optionsList) {
      try {
        return opts ? new MediaRecorder(stream, opts) : new MediaRecorder(stream);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('MediaRecorder tidak tersedia pada perangkat ini.');
  },

  stopStream(stream) {
    if (!stream) return;
    for (const track of stream.getTracks()) {
      try {
        track.stop();
      } catch {
        // ignore track stop failure
      }
    }
  },

  startAudioVisualizer(stream, onLevelUpdate) {
    this.stopAudioVisualizer();
    if (!stream || stream.getAudioTracks().length === 0) return;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      const source = audioCtx.createMediaStreamSource(stream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const bins = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!analyser) return;
        analyser.getByteFrequencyData(bins);
        let sum = 0;
        for (let i = 0; i < bins.length; i += 1) {
          sum += bins[i];
        }
        const pct = Math.min(100, Math.round((sum / bins.length / 128) * 100));
        onLevelUpdate(pct, bins);
        rafId = requestAnimationFrame(tick);
      };
      tick();
    } catch (e) {
      console.warn('[MediaService] Audio visualizer skipped:', e);
    }
  },

  stopAudioVisualizer() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      analyser = null;
    }
  },
};
