import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { dbService } from '../../services/db.js';
import {
  BOOTH_STEPS,
  INITIAL_BOOTH_STATE,
  normalizeFrame,
  normalizeTheme,
} from '../../domain/boothMachine.js';
import {
  acceptPhoneAudioOffer,
  createBoothSession,
  fetchBoothSession,
  patchBoothSession,
} from '../../services/boothSync.js';
import { WelcomeScreen } from './WelcomeScreen.jsx';
import { GuestSetupScreen } from './GuestSetupScreen.jsx';
import { IntroMediaScreen } from './IntroMediaScreen.jsx';
import { RecordStageScreen } from './RecordStageScreen.jsx';
import { OutroScreen } from './OutroScreen.jsx';

export function BoothApp() {
  const { activeEvent, config, showToast } = useApp();

  const [state, setState] = useState(() => ({
    ...INITIAL_BOOTH_STATE,
    frameStyle: normalizeFrame(activeEvent?.frameStyle),
    theme: normalizeTheme(activeEvent?.theme),
  }));

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [session, setSession] = useState(null);
  const [phoneConnected, setPhoneConnected] = useState(false);
  const [remoteAudioStream, setRemoteAudioStream] = useState(null);
  const [remoteStopToken, setRemoteStopToken] = useState(0);

  // Event media assets (couple photo, optional intro video, optional outro video/audio)
  const [couplePhotoUrl, setCouplePhotoUrl] = useState(null);
  const [introVideoUrl, setIntroVideoUrl] = useState(null);
  const [outroMedia, setOutroMedia] = useState(null);

  const rtcRef = useRef(null);
  const offerAppliedRef = useRef(null);
  const stepRef = useRef(state.step);
  stepRef.current = state.step;

  // Track online/offline state cleanly
  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  // Load per-event media assets from ColoverateDB
  useEffect(() => {
    let urls = [];
    let active = true;
    const eventId = activeEvent?.id;
    if (!eventId) return undefined;

    (async () => {
      const [photoAsset, introAsset, outroAsset, legacyThankYou] = await Promise.all([
        dbService.getAsset(`couple_photo:${eventId}`),
        dbService.getAsset(`intro_video:${eventId}`),
        dbService.getAsset(`outro_media:${eventId}`),
        dbService.getAsset(`thankyou_video:${eventId}`),
      ]);
      if (!active) return;

      if (photoAsset?.blob) {
        const u = URL.createObjectURL(photoAsset.blob);
        urls.push(u);
        setCouplePhotoUrl(u);
      } else {
        setCouplePhotoUrl(null);
      }

      if (introAsset?.blob) {
        const u = URL.createObjectURL(introAsset.blob);
        urls.push(u);
        setIntroVideoUrl(u);
      } else {
        setIntroVideoUrl(null);
      }

      const resolvedOutro = outroAsset?.blob ? outroAsset : legacyThankYou?.blob ? legacyThankYou : null;
      if (resolvedOutro) {
        const u = URL.createObjectURL(resolvedOutro.blob);
        urls.push(u);
        const isAudio =
          resolvedOutro.mimeType?.startsWith('audio/') || activeEvent?.outroMediaType === 'audio';
        setOutroMedia({ url: u, kind: isAudio ? 'audio' : 'video' });
      } else {
        setOutroMedia(null);
      }
    })();

    return () => {
      active = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [activeEvent?.id, activeEvent?.outroMediaType]);

  // Create a fresh D1 QR session whenever booth returns to WELCOME and activeEvent is ready
  const initQrSession = useCallback(async () => {
    if (!isOnline || !activeEvent?.id || activeEvent?.allowQrPhoneMode === false) {
      if (!isOnline) setSession(null);
      return;
    }
    const created = await createBoothSession({
      eventId: activeEvent.id,
      eventTitle: activeEvent.title || 'Abdi & Wafa',
      eventVenue: activeEvent.venue || '',
      frameStyle: normalizeFrame(activeEvent.frameStyle),
      theme: normalizeTheme(activeEvent.theme),
    });
    if (created) {
      setSession(created);
      setPhoneConnected(false);
    }
  }, [activeEvent?.id, activeEvent?.allowQrPhoneMode, isOnline]);

  useEffect(() => {
    if (state.step === BOOTH_STEPS.WELCOME) {
      initQrSession();
    }
  }, [state.step, initQrSession]);

  // Cleanup WebRTC peer on unmount
  const closePeer = useCallback(() => {
    if (rtcRef.current) {
      rtcRef.current.close();
      rtcRef.current = null;
    }
    offerAppliedRef.current = null;
    setRemoteAudioStream(null);
  }, []);

  useEffect(() => () => closePeer(), [closePeer]);

  // Realtime polling of D1 session while online & session active
  useEffect(() => {
    if (!isOnline || !session?.id) return undefined;
    if (state.step === BOOTH_STEPS.OUTRO || state.step === BOOTH_STEPS.DONE) return undefined;

    let cancelled = false;
    const poll = async () => {
      const latest = await fetchBoothSession(session.id);
      if (cancelled || !latest) return;

      setPhoneConnected(latest.phoneConnected);

      // 1. Phone scanned QR -> auto-move iPad from WELCOME to SETUP
      if (latest.phoneConnected && stepRef.current === BOOTH_STEPS.WELCOME) {
        setState((prev) => ({
          ...prev,
          step: BOOTH_STEPS.SETUP,
          mode: 'qr-phone',
          guestName: latest.guestName || prev.guestName,
          guestOrigin: latest.guestOrigin || prev.guestOrigin,
        }));
      }

      // 2. Sync guest identity typed on phone
      if (latest.guestName || latest.guestOrigin) {
        setState((prev) => ({
          ...prev,
          guestName: latest.guestName || prev.guestName,
          guestOrigin: latest.guestOrigin || prev.guestOrigin,
        }));
      }

      // 3. Phone tapped "Mulai" (state: 'ringing' or 'recording') -> immediately move iPad into INTRO or RECORDING
      if (
        (latest.state === 'ringing' || latest.state === 'recording') &&
        (stepRef.current === BOOTH_STEPS.WELCOME || stepRef.current === BOOTH_STEPS.SETUP)
      ) {
        const shouldPlayIntro = Boolean(activeEvent?.enableIntroMedia && introVideoUrl);
        setState((prev) => ({
          ...prev,
          mode: 'qr-phone',
          guestName: latest.guestName || prev.guestName,
          guestOrigin: latest.guestOrigin || prev.guestOrigin,
          step: shouldPlayIntro ? BOOTH_STEPS.INTRO : BOOTH_STEPS.RECORDING,
        }));
      }

      // 4. Phone tapped "Kirim & Tutup Telepon" -> stop recording & auto-save on iPad
      if (latest.state === 'stopping' && stepRef.current === BOOTH_STEPS.RECORDING) {
        setRemoteStopToken((t) => t + 1);
      }

      // 5. Accept WebRTC audio offer from guest phone once (closePeer BEFORE setting ref!)
      if (latest.phoneOffer && offerAppliedRef.current !== latest.phoneOffer.sdp) {
        closePeer();
        offerAppliedRef.current = latest.phoneOffer.sdp;
        const peer = await acceptPhoneAudioOffer(session.id, latest.phoneOffer, (stream) => {
          setRemoteAudioStream(stream);
        });
        if (peer) {
          rtcRef.current = peer;
        }
      }

      if (rtcRef.current && latest.phoneIce?.length) {
        await rtcRef.current.addPhoneCandidates(latest.phoneIce);
      }
    };

    const id = window.setInterval(poll, 450);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [isOnline, session?.id, state.step, activeEvent?.enableIntroMedia, introVideoUrl, closePeer]);

  const handleStartDirect = () => {
    setState((prev) => ({
      ...prev,
      step: BOOTH_STEPS.SETUP,
      mode: 'ipad',
      guestName: '',
      guestOrigin: '',
    }));
  };

  const handleSelectFrame = (frameStyle) => {
    setState((prev) => ({ ...prev, frameStyle }));
    if (session?.id && state.mode === 'qr-phone') {
      patchBoothSession(session.id, { frameStyle });
    }
  };

  const handleSelectTheme = (theme) => {
    setState((prev) => ({ ...prev, theme }));
    if (session?.id && state.mode === 'qr-phone') {
      patchBoothSession(session.id, { theme });
    }
  };

  const handleContinueFromSetup = () => {
    const shouldPlayIntro = Boolean(activeEvent?.enableIntroMedia && introVideoUrl);
    if (session?.id && state.mode === 'qr-phone') {
      patchBoothSession(session.id, {
        guestName: state.guestName,
        guestOrigin: state.guestOrigin,
        state: 'recording',
      });
    }
    setState((prev) => ({
      ...prev,
      step: shouldPlayIntro ? BOOTH_STEPS.INTRO : BOOTH_STEPS.RECORDING,
    }));
  };

  const handleRecordingSaved = async (record) => {
    closePeer();
    if (session?.id && state.mode === 'qr-phone') {
      await patchBoothSession(session.id, { state: 'done' });
    }
    showToast(`Ucapan ${record.guestName} tersimpan otomatis.`, 'success');
    setState((prev) => ({
      ...prev,
      lastRecording: record,
      step: BOOTH_STEPS.OUTRO,
    }));
  };

  const handleResetToWelcome = () => {
    closePeer();
    setPhoneConnected(false);
    setRemoteStopToken(0);
    setState({
      ...INITIAL_BOOTH_STATE,
      frameStyle: normalizeFrame(activeEvent?.frameStyle),
      theme: normalizeTheme(activeEvent?.theme),
    });
  };

  return (
    <div className="bv-shell" data-booth-theme={state.theme}>
      <div className="bv-backdrop" aria-hidden="true" />

      <main className="bv-stage">
        {state.step === BOOTH_STEPS.WELCOME && (
          <WelcomeScreen
            event={activeEvent}
            couplePhotoUrl={couplePhotoUrl}
            session={session}
            isOnline={isOnline}
            onStartDirect={handleStartDirect}
          />
        )}

        {state.step === BOOTH_STEPS.SETUP && (
          <GuestSetupScreen
            mode={state.mode}
            phoneConnected={phoneConnected}
            guestName={state.guestName}
            guestOrigin={state.guestOrigin}
            frameStyle={state.frameStyle}
            theme={state.theme}
            onChangeGuestName={(guestName) => setState((prev) => ({ ...prev, guestName }))}
            onChangeGuestOrigin={(guestOrigin) => setState((prev) => ({ ...prev, guestOrigin }))}
            onSelectFrame={handleSelectFrame}
            onSelectTheme={handleSelectTheme}
            onBack={handleResetToWelcome}
            onContinue={handleContinueFromSetup}
          />
        )}

        {state.step === BOOTH_STEPS.INTRO && (
          <IntroMediaScreen
            event={activeEvent}
            introVideoUrl={introVideoUrl}
            onDone={() => setState((prev) => ({ ...prev, step: BOOTH_STEPS.RECORDING }))}
          />
        )}

        {state.step === BOOTH_STEPS.RECORDING && (
          <RecordStageScreen
            event={activeEvent}
            config={config}
            guestName={state.guestName}
            guestOrigin={state.guestOrigin}
            frameStyle={state.frameStyle}
            remoteAudioStream={remoteAudioStream}
            remoteStopToken={remoteStopToken}
            onRecordingStarted={() => {
              if (session?.id && state.mode === 'qr-phone') {
                patchBoothSession(session.id, { state: 'live' });
              }
            }}
            onSaved={handleRecordingSaved}
            onCancel={() => setState((prev) => ({ ...prev, step: BOOTH_STEPS.SETUP }))}
          />
        )}

        {state.step === BOOTH_STEPS.OUTRO && (
          <OutroScreen
            event={activeEvent}
            guestName={state.guestName}
            couplePhotoUrl={couplePhotoUrl}
            outroMedia={outroMedia}
            onFinish={handleResetToWelcome}
          />
        )}
      </main>
    </div>
  );
}
