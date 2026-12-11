import React, { useState } from 'react';
import { Camera, Cpu, Home, LayoutTemplate, Lock, LogOut, Table } from 'lucide-react';
import { useApp } from '../../app/AppContext.jsx';
import { BrandLogo } from '../../components/BrandLogo.jsx';
import { BoothSetupTab } from './BoothSetupTab.jsx';
import { DeviceTab } from './DeviceTab.jsx';
import { PinGate } from './PinGate.jsx';
import { RecapsTab } from './RecapsTab.jsx';

export function StudioShell() {
  const { navigate, authUser, logoutAuth } = useApp();
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState('recaps');

  const isUnlocked = Boolean(authUser) || pinUnlocked;

  if (!isUnlocked) {
    return <PinGate onUnlocked={() => setPinUnlocked(true)} />;
  }

  return (
    <div className="clv-studio">
      <header className="clv-studio-bar">
        <div className="clv-studio-bar-inner">
          <BrandLogo subtitle={authUser ? authUser.name : 'Studio'} />

          <nav className="clv-studio-tabs" role="tablist" aria-label="Menu Studio">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'recaps'}
              className={`clv-tab-btn ${activeTab === 'recaps' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('recaps')}
            >
              <Table size={16} />
              <span>Rekapan Tamu</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'setup'}
              className={`clv-tab-btn ${activeTab === 'setup' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('setup')}
            >
              <LayoutTemplate size={16} />
              <span>Booth &amp; Tema</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'devices'}
              className={`clv-tab-btn ${activeTab === 'devices' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('devices')}
            >
              <Cpu size={16} />
              <span>Perangkat &amp; Sistem</span>
            </button>
          </nav>

          <div className="clv-toolbar-group">
            <button
              type="button"
              className="clv-btn clv-btn-outline clv-btn-sm"
              onClick={() => navigate('/')}
            >
              <Home size={15} />
              <span>Beranda</span>
            </button>
            <button
              type="button"
              className="clv-btn clv-btn-gold clv-btn-sm"
              onClick={() => navigate('/booth')}
            >
              <Camera size={15} />
              <span>Buka Booth</span>
            </button>
            <button
              type="button"
              className="clv-btn clv-btn-ghost clv-btn-sm"
              onClick={async () => {
                setPinUnlocked(false);
                if (authUser) {
                  await logoutAuth();
                  navigate('/login');
                }
              }}
              title={authUser ? 'Keluar dari akun' : 'Kunci kembali Studio'}
              aria-label={authUser ? 'Keluar Akun' : 'Kunci Studio'}
            >
              {authUser ? <LogOut size={15} /> : <Lock size={15} />}
            </button>
          </div>
        </div>
      </header>

      <main className="clv-studio-main">
        {activeTab === 'recaps' && <RecapsTab />}
        {activeTab === 'setup' && <BoothSetupTab />}
        {activeTab === 'devices' && <DeviceTab />}
      </main>
    </div>
  );
}
