/**
 * Coloverate Guest Booth v2 State Machine & Frame/Theme Presets
 * States: WELCOME -> SETUP -> (INTRO?) -> RECORDING -> SAVING -> (OUTRO?) -> DONE -> WELCOME
 */

export const BOOTH_STEPS = {
  WELCOME: 'welcome',
  SETUP: 'setup',
  INTRO: 'intro',
  RECORDING: 'recording',
  SAVING: 'saving',
  OUTRO: 'outro',
  DONE: 'done',
};

export const FRAME_STYLES = [
  {
    id: 'classic-wide',
    label: 'Layar Penuh',
    desc: 'Lebar & lapang untuk beramai-ramai',
  },
  {
    id: 'polaroid',
    label: 'Bingkai Polaroid',
    desc: 'Klasik bergaya cetak foto acara',
  },
  {
    id: 'cinema',
    label: 'Sinema',
    desc: 'Tampilan layar lebar sinematik',
  },
  {
    id: 'minimal',
    label: 'Editorial',
    desc: 'Bersih dengan bingkai halus',
  },
];

export const BOOTH_THEMES = [
  {
    id: 'emerald-ivory',
    label: 'Emerald Ivory',
    swatch: ['#0E4749', '#FAF7F0', '#E49AB0'],
  },
  {
    id: 'blush-garden',
    label: 'Blush Garden',
    swatch: ['#6B3E4E', '#FDF8F9', '#E49AB0'],
  },
  {
    id: 'midnight-gold',
    label: 'Midnight Gold',
    swatch: ['#151922', '#F7F3EA', '#D8B26E'],
  },
];

export const INITIAL_BOOTH_STATE = {
  step: BOOTH_STEPS.WELCOME,
  mode: 'ipad', // 'ipad' | 'qr-phone'
  guestName: '',
  guestOrigin: '',
  frameStyle: 'classic-wide',
  theme: 'emerald-ivory',
  audioSource: 'ipad-mic', // 'ipad-mic' | 'phone-webrtc'
  lastRecording: null,
};

export function normalizeTheme(theme) {
  const valid = BOOTH_THEMES.find((t) => t.id === theme);
  return valid ? valid.id : 'emerald-ivory';
}

export function normalizeFrame(frame) {
  const valid = FRAME_STYLES.find((f) => f.id === frame);
  return valid ? valid.id : 'classic-wide';
}
