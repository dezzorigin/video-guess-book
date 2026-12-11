import React from 'react';
import { useApp } from './app/AppContext.jsx';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';
import { ToastStack } from './components/ToastStack.jsx';
import { LoginPage } from './features/auth/LoginPage.jsx';
import { BoothApp } from './features/booth/BoothApp.jsx';
import { PhoneCallPage } from './features/call/PhoneCallPage.jsx';
import { LandingPage } from './features/landing/LandingPage.jsx';
import { StudioShell } from './features/studio/StudioShell.jsx';

export default function App() {
  const { route } = useApp();

  return (
    <div id="app-root">
      {route === 'login' && <LoginPage />}
      {route === 'booth' && <BoothApp />}
      {route === 'call' && <PhoneCallPage />}
      {route === 'studio' && <StudioShell />}
      {route === 'landing' && <LandingPage />}

      <ConfirmDialog />
      <ToastStack />
    </div>
  );
}
