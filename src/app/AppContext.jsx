/**
 * Central Coloverate Application Context
 * Manages route, active event, config, offline binary assets (thank-you video & logo),
 * notifications, and confirmation dialogs.
 */
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { dbService } from '../services/db.js';
import { navigateTo, resolveRoute } from './router.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [route, setRoute] = useState(() => resolveRoute());
  const [config, setConfig] = useState(() => dbService.loadConfig());
  const [eventsList, setEventsList] = useState([]);
  const [activeEvent, setActiveEvent] = useState(null);
  const [thankYouAsset, setThankYouAsset] = useState(null);
  const [brandLogoAsset, setBrandLogoAsset] = useState(null);
  const [brandLogoUrl, setBrandLogoUrl] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const logoUrlRef = useRef(null);

  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: 'Konfirmasi',
    message: '',
    confirmText: 'Ya, Lanjutkan',
    cancelText: 'Batal',
    resolve: null,
  });

  // Listen to browser navigation
  useEffect(() => {
    const onPop = () => setRoute(resolveRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((path) => {
    navigateTo(path);
    setRoute(resolveRoute());
  }, []);

  const refreshAssets = useCallback(async (eventId) => {
    const [tyAsset, logoAsset] = await Promise.all([
      eventId ? dbService.getAsset(`thankyou_video:${eventId}`) : null,
      dbService.getAsset('brand_logo'),
    ]);

    setThankYouAsset(tyAsset || null);
    setBrandLogoAsset(logoAsset || null);

    if (logoUrlRef.current) {
      URL.revokeObjectURL(logoUrlRef.current);
      logoUrlRef.current = null;
    }

    if (logoAsset?.blob) {
      const nextUrl = URL.createObjectURL(logoAsset.blob);
      logoUrlRef.current = nextUrl;
      setBrandLogoUrl(nextUrl);
    } else {
      setBrandLogoUrl(null);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (logoUrlRef.current) {
        URL.revokeObjectURL(logoUrlRef.current);
      }
    };
  }, []);

  const refreshEvents = useCallback(async () => {
    const current = await dbService.ensureActiveEvent();
    const list = await dbService.getAllEvents();
    setEventsList(list);
    setActiveEvent(current);
    await refreshAssets(current?.id);
    return current;
  }, [refreshAssets]);

  useEffect(() => {
    refreshEvents();
  }, [refreshEvents]);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
      if (!res.ok) return null;
      const data = await res.json();
      const user = data?.authenticated ? data.user : null;
      setAuthUser(user);
      return user;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const logoutAuth = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      // ignore offline logout failure
    }
    setAuthUser(null);
  }, []);

  // Apply theme to document root
  useEffect(() => {
    const themeId = activeEvent?.theme || 'royal-ivory';
    document.documentElement.setAttribute('data-theme', themeId);
  }, [activeEvent?.theme]);

  const updateConfig = useCallback((partial) => {
    const next = dbService.saveConfig(partial);
    setConfig(next);
    return next;
  }, []);

  const switchEvent = useCallback(
    async (eventId) => {
      dbService.setActiveEventId(eventId);
      await refreshEvents();
    },
    [refreshEvents],
  );

  const createEvent = useCallback(
    async (payload) => {
      const created = await dbService.createEvent(payload);
      await refreshEvents();
      return created;
    },
    [refreshEvents],
  );

  const updateEvent = useCallback(
    async (eventId, fields) => {
      const updated = await dbService.updateEvent(eventId, fields);
      await refreshEvents();
      return updated;
    },
    [refreshEvents],
  );

  const showToast = useCallback((message, type = 'info', durationMs = 3200) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, durationMs);
  }, []);

  const showConfirm = useCallback((title, message, confirmText = 'Ya, Lanjutkan', cancelText = 'Batal') => {
    return new Promise((resolve) => {
      setConfirmState({
        isOpen: true,
        title,
        message,
        confirmText,
        cancelText,
        resolve,
      });
    });
  }, []);

  const resolveConfirm = useCallback(
    (accepted) => {
      if (confirmState.resolve) {
        confirmState.resolve(accepted);
      }
      setConfirmState((prev) => ({ ...prev, isOpen: false, resolve: null }));
    },
    [confirmState],
  );

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        config,
        updateConfig,
        eventsList,
        activeEvent,
        refreshEvents,
        refreshAssets,
        switchEvent,
        createEvent,
        updateEvent,
        thankYouAsset,
        brandLogoAsset,
        brandLogoUrl,
        authUser,
        setAuthUser,
        refreshAuth,
        logoutAuth,
        toasts,
        showToast,
        confirmState,
        showConfirm,
        resolveConfirm,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
