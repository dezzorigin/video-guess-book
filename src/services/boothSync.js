/**
 * Coloverate Realtime Sync (iPad <-> Guest Phone) & WebRTC Audio-Only Stream
 * - Signaling & state sync via Cloudflare Pages Functions + D1 (/api/booth/session)
 * - Gracefully degrades to offline iPad mode if network or WebRTC is unavailable
 */

const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

export async function createBoothSession({ eventId, eventTitle, eventVenue, frameStyle, theme }) {
  try {
    const res = await fetch('/api/booth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId, eventTitle, eventVenue, frameStyle, theme }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) return null;
    return data.session;
  } catch {
    return null;
  }
}

export async function fetchBoothSession(sessionId) {
  if (!sessionId) return null;
  try {
    const res = await fetch(`/api/booth/session/${encodeURIComponent(sessionId)}`, {
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) return null;
    return data.session;
  } catch {
    return null;
  }
}

export async function patchBoothSession(sessionId, payload) {
  if (!sessionId) return null;
  try {
    const res = await fetch(`/api/booth/session/${encodeURIComponent(sessionId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) return null;
    return data.session;
  } catch {
    return null;
  }
}

/**
 * Phone side: captures close-up microphone and sends WebRTC audio offer to iPad.
 * Returns { pc, stream, applyAnswer, addIpadCandidates, close }
 */
export async function startPhoneAudioOffer(sessionId) {
  if (typeof RTCPeerConnection === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return null;
  }

  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });
  } catch {
    return null;
  }

  const pc = new RTCPeerConnection(RTC_CONFIG);
  const appliedIce = new Set();

  stream.getAudioTracks().forEach((track) => pc.addTrack(track, stream));

  pc.onicecandidate = (evt) => {
    if (evt.candidate) {
      patchBoothSession(sessionId, { addPhoneIce: evt.candidate.toJSON() });
    }
  };

  const offer = await pc.createOffer({ offerToReceiveAudio: false, offerToReceiveVideo: false });
  await pc.setLocalDescription(offer);
  await patchBoothSession(sessionId, {
    phoneOffer: { type: offer.type, sdp: offer.sdp },
    audioMode: 'connecting',
  });

  return {
    pc,
    stream,
    async applyAnswer(answer) {
      if (!answer || pc.currentRemoteDescription) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      } catch {
        // Ignore duplicate/late answer
      }
    },
    async addIpadCandidates(candidates = []) {
      if (!pc.currentRemoteDescription) return;
      for (const cand of candidates) {
        const key = JSON.stringify(cand);
        if (appliedIce.has(key)) continue;
        appliedIce.add(key);
        try {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch {
          // Ignore stale ICE
        }
      }
    },
    close() {
      try {
        pc.close();
      } catch {}
      try {
        stream.getTracks().forEach((t) => t.stop());
      } catch {}
    },
  };
}

/**
 * iPad side: accepts phone WebRTC offer and yields remote MediaStream containing crisp phone audio.
 */
export async function acceptPhoneAudioOffer(sessionId, offer, onRemoteAudioStream) {
  if (typeof RTCPeerConnection === 'undefined' || !offer) return null;

  const pc = new RTCPeerConnection(RTC_CONFIG);
  const appliedIce = new Set();

  pc.ontrack = (evt) => {
    const remoteStream = evt.streams?.[0] || new MediaStream([evt.track]);
    onRemoteAudioStream(remoteStream);
    patchBoothSession(sessionId, { audioMode: 'phone-webrtc' });
  };

  pc.onicecandidate = (evt) => {
    if (evt.candidate) {
      patchBoothSession(sessionId, { addIpadIce: evt.candidate.toJSON() });
    }
  };

  try {
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await patchBoothSession(sessionId, {
      ipadAnswer: { type: answer.type, sdp: answer.sdp },
    });
  } catch {
    pc.close();
    return null;
  }

  return {
    pc,
    async addPhoneCandidates(candidates = []) {
      for (const cand of candidates) {
        const key = JSON.stringify(cand);
        if (appliedIce.has(key)) continue;
        appliedIce.add(key);
        try {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch {
          // Ignore stale ICE
        }
      }
    },
    close() {
      try {
        pc.close();
      } catch {}
    },
  };
}
