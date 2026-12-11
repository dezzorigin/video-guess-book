import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { BRAND } from '../../config/brand.js';
import { FONTS } from './landingFonts.js';

const BASE = '/landing-assets/';
const img = (k) => `${BASE}${k}.webp`;

const PRINTS = [
  { k: 'snap-1', x: 12.5, y: 22, w: 9.7, r: 16, d: 0.6 },
  { k: 'snap-2', x: 25.8, y: 9.2, w: 6.2, r: -3, d: 0.3 },
  { k: 'snap-3', x: 37.9, y: 17, w: 7.6, r: 16, d: 0.5 },
  { k: 'snap-4', x: 52.6, y: 12.2, w: 6.9, r: -9, d: 0.4 },
  { k: 'snap-5', x: 30.1, y: 35.3, w: 7.6, r: -12, d: 0.7 },
  { k: 'snap-6', x: 11.6, y: 45.2, w: 9.7, r: 7, d: 0.8 },
  { k: 'snap-7', x: 62, y: 42.8, w: 8.1, r: -12, d: 0.7 },
  { k: 'snap-8', x: 81.4, y: 20.4, w: 8.1, r: 11, d: 0.5 },
  { k: 'snap-9', x: 92.4, y: 39.4, w: 7.1, r: 6, d: 0.6 },
  { k: 'snap-2', x: 81.1, y: 51.6, w: 9.7, r: -15, d: 0.9 },
  { k: 'party-5', x: 45, y: 51, w: 6.6, r: 9, d: 0.45 },
];

const TARGET = { x: 46.6, y: 36, w: 6.9, r: -2 };

const PROPS = [
  { k: 'camera', x: 66.5, y: 17.6, w: 15.5, r: 0, d: 0.5 },
  { k: 'can-1', x: 23.4, y: 22, w: 5.6, r: -14, d: 0.6 },
  { k: 'can-2', x: 75.6, y: 36.6, w: 4.8, r: 18, d: 0.7 },
];

const STOCKS = [
  {
    a: 'ROYAL',
    b: 'IVORY',
    device: 'ipad-landscape',
    deviceLabel: 'iPad Meja Tamu',
    pic: 'friends',
    alt: 'Bridesmaids Indonesia tersenyum dan melambaikan tangan ke kamera',
    note: 'Hangat dan elegan, menyatu dengan setiap dekorasi resepsi.',
    bg: 'radial-gradient(120% 90% at 18% 30%,#5b5c3c 0%,#45462d 45%,#2c2d1e 100%)',
    ink: '#ece8dc',
    nav: 'dark',
    look: 'sepia(.08) saturate(1.12) contrast(1.03) brightness(1.02)',
  },
  {
    a: 'INTIMATE',
    b: 'NIGHT',
    device: 'phone',
    deviceLabel: 'Ponsel Genggam',
    pic: 'party-1',
    alt: 'Sahabat merayakan malam resepsi di bawah lampu gantung hangat',
    note: 'Suasana malam yang syahdu, penuh tawa dan doa tulus.',
    bg: 'radial-gradient(120% 90% at 30% 35%,#5a4a42 0%,#3c302b 50%,#211a17 100%)',
    ink: '#f3f1ec',
    nav: 'dark',
    look: 'saturate(1.16) contrast(1.1) brightness(1.02)',
  },
  {
    a: 'GARDEN',
    b: 'DAY',
    device: 'ipad-portrait',
    deviceLabel: 'iPad Berdiri',
    pic: 'snap-8',
    alt: 'Bridesmaids tersenyum melambaikan tangan di pesta kebun',
    note: 'Ceria dan alami untuk perayaan terbuka bersama sahabat.',
    bg: 'radial-gradient(120% 90% at 40% 30%,#f4f3f0 0%,#e6e5e1 55%,#d3d2cd 100%)',
    ink: '#33342a',
    nav: 'light',
    look: 'saturate(.95) contrast(.98) brightness(1.04) sepia(.05)',
  },
  {
    a: 'GRAND',
    b: 'MOMENT',
    device: 'stand',
    deviceLabel: 'Layar Resepsi',
    pic: 'snap-3',
    alt: 'Tamu undangan Indonesia tertawa hangat bersama di resepsi taman',
    note: 'Spontan, menyentuh, menjadi kenangan seumur hidup.',
    bg: 'radial-gradient(120% 90% at 22% 30%,#707057 0%,#5f5e46 50%,#47463a 100%)',
    ink: '#ece8dc',
    nav: 'dark',
    look: 'saturate(1.16) contrast(1.06) brightness(1.02)',
  },
];

const JOURNEY_STEPS = [
  {
    num: '01',
    title: 'Atur Acara dalam Menit',
    desc: 'Masukkan nama mempelai, tanggal, nuansa warna, serta unggah video terima kasih pengantin sesuai tema resepsi Anda.',
  },
  {
    num: '02',
    title: 'Tamu Merekam Doa & Ucapan',
    desc: 'Letakkan layar di meja tamu. Tamu cukup menuliskan nama, tersenyum ke kamera, lalu merekam pesan terbaik mereka.',
  },
  {
    num: '03',
    title: 'Sapaan Balasan & Kenangan Abadi',
    desc: 'Seusai merekam, tamu langsung disapa video terima kasih pengantin. Semua ucapan tersusun rapi untuk dikenang selamanya.',
  },
];

const REEL = {
  screens: 10.4,
  diveFrom: 0.15,
  diveTo: 2.2,
  photoTo: 2.6,
  foldTo: 3.6,
  stockLen: 1,
  stocks: 4,
  ejectFrom: 8.4,
  ejectTo: 9.4,
};

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};

function reelState(s) {
  const dt = clamp01((s - REEL.diveFrom) / (REEL.diveTo - REEL.diveFrom));
  const dive = smooth(dt);
  const fold = smooth((s - REEL.photoTo) / (REEL.foldTo - REEL.photoTo));
  const raw = Math.floor((s - REEL.foldTo) / REEL.stockLen);
  const stock = raw < 0 ? -1 : Math.min(REEL.stocks - 1, raw);
  const eject = clamp01((s - REEL.ejectFrom) / (REEL.ejectTo - REEL.ejectFrom));
  return { dive, fold, stock, eject };
}

function diveScale(e, full) {
  const g = 1 - Math.pow(1 - e, 1.6);
  return Math.exp(Math.log(full) * g);
}

function tornPolygon(seed) {
  let a = seed;
  const rnd = () => {
    a = (a * 9301 + 49297) % 233280;
    return a / 233280;
  };
  const pts = [];
  let y = 50;
  for (let x = 0; x <= 100; x += 0.5) {
    y += (rnd() - 0.5) * 16 + (50 - y) * 0.12;
    pts.push(
      `${x.toFixed(2)}% ${Math.max(8, Math.min(92, y + (rnd() > 0.93 ? rnd() * 18 : 0))).toFixed(1)}%`,
    );
  }
  return `polygon(0% 100%,${pts.join(',')},100% 100%)`;
}

const TORN = tornPolygon(7);
const RIM = tornPolygon(7).replace(/ (\d+(\.\d+)?)%/g, (_m, n) => ` ${Math.max(0, Number(n) - 9).toFixed(1)}%`);
const WORDMARK_LETTERS = 'COLOVERATE'.split('');

function Print({ k, cls, style, frame, eager, look }) {
  return (
    <div className={`sr-print ${cls || ''}`} style={style}>
      <div className={`sr-print-in ${frame || ''}`}>
        <img
          src={img(k)}
          alt=""
          draggable={false}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          style={look ? { filter: look } : undefined}
        />
      </div>
    </div>
  );
}

function DeviceScreen({ stock, photoRef }) {
  const idx = Math.max(0, stock);
  const s = STOCKS[idx];
  return (
    <div className="sr-screen">
      <div className="sr-bar">
        <span className="sr-chip">&#9679; {s.deviceLabel}</span>
        <span className="sr-rec-badge" aria-label="Rekaman video aktif">
          <i />
          REC
        </span>
      </div>
      <div className="sr-shot" ref={photoRef}>
        <div className="sr-frames">
          {STOCKS.map((f, i) =>
            f.video ? (
              <video
                key={f.pic}
                src={f.video}
                poster={img(f.pic)}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                className={i === idx ? 'sr-is' : ''}
                style={{ filter: f.look }}
              />
            ) : (
              <img
                key={f.pic}
                src={img(f.pic)}
                alt={i === idx ? f.alt : ''}
                draggable={false}
                className={i === idx ? 'sr-is' : ''}
                style={{ filter: f.look }}
              />
            ),
          )}
        </div>
        <span key={`blink${stock}`} className={stock > 0 ? 'sr-blink sr-go' : 'sr-blink'} />
        <span className="sr-shot-btn" />
        <div className="sr-shot-chips">
          <span>{s.deviceLabel}</span>
          <span>Ucapan Video</span>
        </div>
      </div>
      <div className="sr-meta">
        <span>{`${s.a} ${s.b}`}</span>
        <span>CO<em className="sr-love-inline">LOVE</em>RATE</span>
      </div>
      <div className="sr-controls">
        <span className="sr-thumb">
          <img
            key={stock}
            src={img(stock > 0 ? STOCKS[stock - 1].pic : 'snap-5')}
            alt=""
            draggable={false}
            style={{ filter: stock > 0 ? STOCKS[stock - 1].look : undefined }}
          />
        </span>
        <span className="sr-shutter" />
        <span className="sr-flip" />
      </div>
    </div>
  );
}

function WeddingBloomLayer() {
  return (
    <div className="sr-bloom-layer" aria-hidden="true">
      <div className="sr-bloom-orb sr-bloom-1" />
      <div className="sr-bloom-orb sr-bloom-2" />
      <div className="sr-bloom-orb sr-bloom-3" />

      {/* Top-right ivory rose & eucalyptus wedding bouquet */}
      <svg className="sr-floral sr-floral-tr" viewBox="0 0 360 320" fill="none">
        <defs>
          <radialGradient id="roseOuterA" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#FFFDF8" />
            <stop offset="68%" stopColor="#F7ECD8" />
            <stop offset="100%" stopColor="#DFC7A0" />
          </radialGradient>
          <radialGradient id="roseCoreA" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F5C065" />
            <stop offset="55%" stopColor="#F8E2B8" />
            <stop offset="100%" stopColor="#FFFDF8" />
          </radialGradient>
          <linearGradient id="leafSageA" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9AB596" />
            <stop offset="100%" stopColor="#587051" />
          </linearGradient>
        </defs>
        <g opacity="0.96">
          {/* Eucalyptus stems & leaves */}
          <path d="M350 18C290 54 236 104 162 178" stroke="#6E8565" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M342 74C294 114 252 162 214 236" stroke="#637A5B" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="222" cy="96" rx="34" ry="15" transform="rotate(-24 222 96)" fill="url(#leafSageA)" />
          <ellipse cx="182" cy="144" rx="28" ry="13" transform="rotate(-48 182 144)" fill="url(#leafSageA)" />
          <ellipse cx="268" cy="156" rx="32" ry="14" transform="rotate(28 268 156)" fill="url(#leafSageA)" />
          <ellipse cx="232" cy="204" rx="25" ry="11" transform="rotate(-26 232 204)" fill="#89A484" />
          <ellipse cx="314" cy="126" rx="30" ry="14" transform="rotate(-12 314 126)" fill="#7A9475" />

          {/* Main ivory wedding rose */}
          <g transform="translate(278 72)">
            <circle cx="-22" cy="-14" r="26" fill="url(#roseOuterA)" />
            <circle cx="20" cy="-16" r="25" fill="url(#roseOuterA)" />
            <circle cx="-24" cy="18" r="24" fill="url(#roseOuterA)" />
            <circle cx="22" cy="18" r="25" fill="url(#roseOuterA)" />
            <circle cx="0" cy="-24" r="24" fill="#FFFDF9" />
            <circle cx="0" cy="24" r="23" fill="#F6E8CE" />
            <circle cx="0" cy="0" r="26" fill="#FFFBF2" />
            <circle cx="0" cy="0" r="15" fill="url(#roseCoreA)" />
            <path d="M-8 -4C-4 -10 6 -10 9 -2C11 4 4 10 -3 8C-8 6 -9 0 -4 -3" stroke="#D9A85B" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          </g>

          {/* Secondary cream blossom */}
          <g transform="translate(206 54) scale(0.72)">
            <circle cx="-18" cy="-10" r="22" fill="url(#roseOuterA)" />
            <circle cx="18" cy="-12" r="22" fill="url(#roseOuterA)" />
            <circle cx="-16" cy="16" r="21" fill="url(#roseOuterA)" />
            <circle cx="16" cy="16" r="21" fill="url(#roseOuterA)" />
            <circle cx="0" cy="0" r="19" fill="#FFFDF8" />
            <circle cx="0" cy="0" r="10" fill="url(#roseCoreA)" />
          </g>

          {/* Lower bud blossom */}
          <g transform="translate(310 170) scale(0.68)">
            <circle cx="-16" cy="-10" r="20" fill="url(#roseOuterA)" />
            <circle cx="16" cy="-10" r="20" fill="url(#roseOuterA)" />
            <circle cx="0" cy="14" r="20" fill="url(#roseOuterA)" />
            <circle cx="0" cy="0" r="16" fill="#FFFDF8" />
            <circle cx="0" cy="0" r="8" fill="url(#roseCoreA)" />
          </g>

          {/* Baby's breath pearl buds */}
          <circle cx="150" cy="184" r="5" fill="#FFFDF7" />
          <circle cx="164" cy="198" r="4" fill="#FCECC8" />
          <circle cx="198" cy="238" r="5.5" fill="#FFFDF7" />
          <circle cx="218" cy="252" r="4" fill="#FCECC8" />
          <circle cx="154" cy="78" r="4.5" fill="#FFFDF7" />
        </g>
      </svg>

      {/* Bottom-left floral corner accent behind hero typography */}
      <svg className="sr-floral sr-floral-bl" viewBox="0 0 340 300" fill="none">
        <g opacity="0.94">
          <path d="M-8 292C58 242 114 196 184 128" stroke="#6E8565" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M16 206C76 226 144 252 216 276" stroke="#637A5B" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="94" cy="202" rx="32" ry="14" transform="rotate(-38 94 202)" fill="#8EA989" />
          <ellipse cx="144" cy="164" rx="28" ry="12" transform="rotate(-24 144 164)" fill="#789373" />
          <ellipse cx="138" cy="250" rx="30" ry="13" transform="rotate(16 138 250)" fill="#8EA989" />
          <ellipse cx="52" cy="188" rx="26" ry="12" transform="rotate(32 52 188)" fill="#789373" />

          <g transform="translate(56 244) scale(0.95)">
            <circle cx="-22" cy="-14" r="24" fill="#F8EEDB" />
            <circle cx="20" cy="-14" r="24" fill="#F8EEDB" />
            <circle cx="-20" cy="18" r="23" fill="#EFE0C2" />
            <circle cx="20" cy="16" r="23" fill="#EFE0C2" />
            <circle cx="0" cy="-22" r="22" fill="#FFFDF8" />
            <circle cx="0" cy="0" r="22" fill="#FFFBF2" />
            <circle cx="0" cy="0" r="12" fill="#F3C471" />
          </g>

          <g transform="translate(152 224) scale(0.64)">
            <circle cx="-16" cy="-10" r="20" fill="#F8EEDB" />
            <circle cx="16" cy="-10" r="20" fill="#F8EEDB" />
            <circle cx="0" cy="14" r="20" fill="#EFE0C2" />
            <circle cx="0" cy="0" r="15" fill="#FFFDF8" />
            <circle cx="0" cy="0" r="7" fill="#F3C471" />
          </g>

          <circle cx="192" cy="122" r="5" fill="#FFFDF7" />
          <circle cx="176" cy="108" r="3.8" fill="#FCECC8" />
          <circle cx="222" cy="276" r="5" fill="#FFFDF7" />
          <circle cx="238" cy="264" r="3.8" fill="#FCECC8" />
        </g>
      </svg>

      {/* Delicate floating wedding petals */}
      <span className="sr-petal sr-p1" />
      <span className="sr-petal sr-p2" />
      <span className="sr-petal sr-p3" />
      <span className="sr-petal sr-p4" />
      <span className="sr-bokeh sr-b1" />
      <span className="sr-bokeh sr-b2" />
      <span className="sr-bokeh sr-b3" />
      <span className="sr-bokeh sr-b4" />
      <span className="sr-bokeh sr-b5" />
    </div>
  );
}

export function LandingPage({ height = '100svh', preloader = true, className = '' }) {
  const { navigate, brandLogoUrl } = useApp();

  const root = useRef(null);
  const reel = useRef(null);
  const stage = useRef(null);
  const tableRef = useRef(null);
  const far = useRef(null);
  const near = useRef(null);
  const target = useRef(null);
  const words = useRef(null);
  const bleed = useRef(null);
  const flash = useRef(null);
  const card = useRef(null);
  const phone = useRef(null);
  const shot = useRef(null);
  const eject = useRef(null);
  const party = useRef(null);

  const [phase, setPhase] = useState(preloader ? 'mograph' : 'open');
  const [stock, setStock] = useState(-1);

  // Smooth 3.5s preloader: animated loading bar finishes, then white curtains exit cleanly
  useEffect(() => {
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!preloader || reduce) {
      setPhase('open');
      return;
    }
    const timers = [
      window.setTimeout(() => setPhase('fade'), 2650),
      window.setTimeout(() => setPhase('slit'), 2900),
      window.setTimeout(() => setPhase('open'), 3500),
    ];
    return () => {
      timers.forEach((x) => clearTimeout(x));
    };
  }, [preloader]);

  useEffect(() => {
    const el = root.current;
    const rl = reel.current;
    const st = stage.current;
    if (!el || !rl || !st) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let mx = 0;
    let my = 0;
    let cmx = 0;
    let cmy = 0;
    let lastStock = -2;
    let cs = Number.NaN;

    const reveals = Array.from(el.querySelectorAll('[data-reveal]'));
    const depthEls = Array.from(el.querySelectorAll('[data-depth]'));
    const party3d = Array.from(el.querySelectorAll('[data-float]'));
    const scrubs = Array.from(el.querySelectorAll('[data-scrub]'));

    // Cached geometry — updated ONLY on resize/mount, NEVER mutated per scroll frame
    const geom = { W: 1280, H: 800, u: 15, reelTop: 0, shX: 640, shY: 400, shW: 480, shH: 300 };

    const measure = () => {
      const W = st.clientWidth || window.innerWidth;
      const H = st.clientHeight || window.innerHeight;
      const u = Math.max(W, H * 1.2) / 100;
      geom.W = W;
      geom.H = H;
      geom.u = u;
      el.style.setProperty('--u', `${u.toFixed(3)}px`);
      const rr = rl.getBoundingClientRect();
      geom.reelTop = rr.top + window.scrollY;
      if (shot.current) {
        const sr = shot.current.getBoundingClientRect();
        const gr = st.getBoundingClientRect();
        geom.shX = sr.left - gr.left + sr.width / 2;
        geom.shY = sr.top - gr.top + sr.height / 2;
        geom.shW = sr.width || W * 0.4;
        geom.shH = sr.height || H * 0.4;
      }
    };

    const frame = () => {
      raf = 0;
      const { W, H, u, reelTop, shX, shY, shW, shH } = geom;
      const want = (window.scrollY - reelTop) / H;
      cs = !Number.isFinite(cs) || reduce || Math.abs(want - cs) > 6 ? want : cs + (want - cs) * 0.28;
      if (Math.abs(want - cs) < 0.0005) cs = want;
      const s = cs;
      const { dive, fold, stock: sk, eject: ej } = reelState(s);

      cmx += (mx - cmx) * 0.08;
      cmy += (my - cmy) * 0.08;
      if (!reduce && dive < 0.96) {
        for (const d of depthEls) {
          const k = Number(d.dataset.depth) * (1 - dive);
          d.style.translate = `${(cmx * k * 18).toFixed(2)}px ${(cmy * k * 12).toFixed(2)}px`;
        }
      }

      const cx = (TARGET.x / 100) * W;
      const cy = (TARGET.y / 100) * H;
      const photoH = TARGET.w * u * 0.88;
      const S = diveScale(dive, Math.max(1.2, (H * 1.25) / photoH));
      const px = cx + (W / 2 - cx) * dive;
      const py = cy + (H / 2 - cy) * dive;
      const roll = 13 * Math.sin(Math.PI * Math.min(1, dive * 1.15));

      if (tableRef.current) {
        const tableOp = clamp01(1 - fold * 4);
        tableRef.current.style.opacity = String(tableOp);
        tableRef.current.style.visibility = tableOp > 0.005 ? 'visible' : 'hidden';
      }

      if (far.current) {
        far.current.style.transform =
          dive < 0.0005
            ? 'none'
            : `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) rotate(${roll.toFixed(2)}deg) scale(${S.toFixed(4)}) translate3d(${(-cx).toFixed(1)}px,${(-cy).toFixed(1)}px,0)`;
      }

      // GPU-only transform on .sr-target-slot (zero left/top/width layout thrashing)
      const slotEl = near.current && near.current.firstChild;
      if (slotEl) {
        slotEl.style.transform =
          dive < 0.0005
            ? 'translate(-50%,-50%)'
            : `translate3d(${(px - cx).toFixed(1)}px,${(py - cy).toFixed(1)}px,0) translate(-50%,-50%) scale(${S.toFixed(4)})`;
      }

      if (target.current) {
        target.current.style.transform = `rotate(${roll.toFixed(2)}deg) rotateX(${(24 * Math.pow(1 - dive, 0.6)).toFixed(2)}deg) rotate(${(TARGET.r * (1 - dive)).toFixed(2)}deg)`;
      }

      if (words.current) {
        const w = clamp01(dive * 2.4);
        const wOp = 1 - clamp01(dive * 2.8);
        words.current.style.opacity = String(wOp);
        words.current.style.visibility = wOp > 0.005 ? 'visible' : 'hidden';
        if (wOp > 0.005) {
          words.current.style.transform = `translate3d(${(-w * 20).toFixed(2)}vw,${(w * 24).toFixed(2)}vh,0) scale(${(1 + w * 0.5).toFixed(3)})`;
        }
      }

      if (card.current) {
        const cOp = 1 - clamp01(dive * 3);
        card.current.style.opacity = String(cOp);
        card.current.style.visibility = cOp > 0.005 ? 'visible' : 'hidden';
        if (cOp > 0.005) {
          card.current.style.transform = `translate3d(0,${(clamp01(dive * 3) * 40).toFixed(1)}px,0)`;
        }
      }

      if (flash.current) {
        flash.current.style.opacity = String(Math.max(0, 1 - Math.abs(s - REEL.diveTo) / 0.25) * 0.16);
      }

      // GPU-only transform on .sr-bleed (zero left/top/width/height layout thrashing)
      const b = bleed.current;
      const ph = phone.current;
      if (b && ph) {
        const hand = clamp01((fold - 0.9) / 0.1);
        const show = dive > 0.82 && hand < 1;
        b.style.visibility = show ? 'visible' : 'hidden';
        if (show) {
          b.style.opacity = String(clamp01((dive - 0.82) / 0.1) * (1 - hand));
          const slotW = TARGET.w * u * S;
          const ang = roll + TARGET.r * (1 - dive);
          const off = slotW * 0.065;
          const rad = (ang * Math.PI) / 180;
          const ax = px + Math.sin(rad) * off;
          const ay = py - Math.cos(rad) * off;
          const aw = slotW * 0.88;
          const g = smooth((s - REEL.diveTo) / (REEL.photoTo - REEL.diveTo));
          let cx2 = ax + (W / 2 - ax) * g;
          let cy2 = ay + (H / 2 - ay) * g;
          let w2 = aw + (W - aw) * g;
          let h2 = aw + (H - aw) * g;
          cx2 += (shX - cx2) * fold;
          cy2 += (shY - cy2) * fold;
          w2 += (shW - w2) * smooth(fold * 1.3);
          h2 += (shH - h2) * fold;
          const rot = ang * (1 - g) * (1 - fold);
          b.style.transform = `translate3d(${(cx2 - W / 2).toFixed(1)}px,${(cy2 - H / 2).toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${(w2 / W).toFixed(4)},${(h2 / H).toFixed(4)})`;
        }
        ph.style.opacity = String(smooth((fold - 0.45) / 0.55));
        ph.style.setProperty('--shot', hand.toFixed(3));
      }

      if (sk !== lastStock) {
        lastStock = sk;
        setStock(sk);
      }

      // Skip lower-page DOM reads while user is still in hero/device showcase
      if (s > REEL.ejectFrom - 1.2) {
        const ny = party.current;
        const slot = ny && ny.querySelector('.sr-pc1-slot');
        const sh = shot.current;
        if (eject.current && ny && slot && sh && ej > 0) {
          const e = smooth(ej);
          const nr = ny.getBoundingClientRect();
          const lr = slot.getBoundingClientRect();
          const pr = sh.getBoundingClientRect();
          const x0 = pr.left + pr.width / 2 - nr.left;
          const y0 = pr.top + pr.height * 0.55 - nr.top;
          const x1 = lr.left + lr.width / 2 - nr.left;
          const y1 = lr.top + lr.height / 2 - nr.top;
          const w0 = pr.width * 0.92;
          const w1 = lr.width;
          const ww = w0 + (w1 - w0) * e;
          eject.current.style.width = `${ww.toFixed(1)}px`;
          eject.current.style.opacity = String(clamp01(ej * 6));
          eject.current.style.transform = `translate3d(${(x0 + (x1 - x0) * e - ww / 2).toFixed(1)}px,${(y0 + (y1 - y0) * e - ww * 0.62).toFixed(1)}px,0) rotate(${(-5 * e + 4 * Math.sin(Math.PI * e)).toFixed(2)}deg)`;
        } else if (eject.current) {
          eject.current.style.opacity = '0';
        }

        // Batch reads first, then writes (zero read-write interleaving)
        const vh = window.innerHeight;
        const scrubTops = scrubs.map((n) => n.getBoundingClientRect().top);
        const revealTops = reveals.map((n) => (n.classList.contains('sr-in') ? 99999 : n.getBoundingClientRect().top));
        const floatRects = reduce ? [] : party3d.map((n) => n.getBoundingClientRect());

        for (let i = 0; i < scrubs.length; i += 1) {
          const k = reduce ? 0 : clamp01((scrubTops[i] - vh * 0.5) / (vh * 0.4));
          scrubs[i].style.opacity = String(1 - k * 0.55);
          scrubs[i].style.transform = `translate3d(${(-k * 5).toFixed(2)}vw,0,0) scale(${(1 + k * 0.06).toFixed(3)})`;
        }

        for (let i = 0; i < reveals.length; i += 1) {
          if (revealTops[i] < vh * 0.82) {
            reveals[i].classList.add('sr-in');
          }
        }

        if (!reduce) {
          for (let i = 0; i < party3d.length; i += 1) {
            const rr = floatRects[i];
            const k = Number(party3d[i].dataset.float);
            party3d[i].style.translate = `0 ${((rr.top + rr.height / 2 - vh / 2) * -k * 0.25).toFixed(1)}px`;
          }
        }
      }

      if (Math.abs(mx - cmx) > 0.002 || Math.abs(my - cmy) > 0.002 || cs !== want) {
        raf = requestAnimationFrame(frame);
      }
    };

    const ask = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onResize = () => {
      measure();
      ask();
    };
    const move = (e) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
      ask();
    };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', move, { passive: true });
    const ro = new ResizeObserver(onResize);
    ro.observe(st);
    measure();
    ask();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', move);
      ro.disconnect();
    };
  }, []);

  const scrollToStock = (index) => {
    const rl = reel.current;
    const st = stage.current;
    if (!rl || !st) return;
    const clamped = Math.max(0, Math.min(STOCKS.length - 1, index));
    const H = st.clientHeight;
    const top =
      window.scrollY + rl.getBoundingClientRect().top + (REEL.foldTo + clamped * REEL.stockLen + 0.48) * H;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  const jump = (dir) => {
    scrollToStock(Math.max(0, stock) + dir);
  };

  const scrollToSection = (e, id) => {
    e.preventDefault();
    if (id === 'sr-films') {
      scrollToStock(0);
      return;
    }
    const targetEl = document.getElementById(id);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const cur = STOCKS[Math.max(0, stock)];
  const activeDevice = stock >= 0 ? cur.device : 'ipad-landscape';

  return (
    <div
      ref={root}
      className={`sr-root ${className}`}
      data-phase={phase}
      data-nav={stock >= 0 ? cur.nav : 'dark'}
      data-device={activeDevice}
      style={{ '--h': height }}
    >
      <style>{CSS}</style>

      {phase !== 'open' && (
        <div className="sr-loader" role="status" aria-label="Memuat Coloverate">
          <div className="sr-loader-in">
            <div className="sr-mograph" aria-hidden="true">
              <img
                src={brandLogoUrl || BRAND.defaultWordmarkUrl}
                alt={BRAND.name}
                className="sr-mg-logo"
              />
              <span className="sr-mg-track">
                <i className="sr-mg-fill" />
              </span>
              <p className="sr-mg-sub">Buku Tamu Video Pernikahan &amp; Acara</p>
            </div>
          </div>
        </div>
      )}

      <header className="sr-nav">
        <a
          className="sr-logo-link"
          href="#sr-top"
          aria-label="Coloverate, kembali ke atas"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <img
            src={brandLogoUrl || BRAND.defaultWordmarkLightUrl}
            alt={BRAND.name}
            className="sr-logo-light"
          />
          <img
            src={brandLogoUrl || BRAND.defaultWordmarkUrl}
            alt={BRAND.name}
            className="sr-logo-dark"
          />
        </a>
        <nav className="sr-links" aria-label="Navigasi halaman">
          <a href="#sr-films" onClick={(e) => scrollToSection(e, 'sr-films')}>Momen</a>
          <a href="#sr-albums" onClick={(e) => scrollToSection(e, 'sr-albums')}>Pengalaman</a>
          <a href="#sr-roll" onClick={(e) => scrollToSection(e, 'sr-roll')}>Cara Kerja</a>
        </nav>
        <button type="button" className="sr-say" onClick={() => navigate('/login')}>
          Masuk
        </button>
      </header>

      <section ref={reel} className="sr-reel" id="sr-top" style={{ height: `calc(var(--h) * ${REEL.screens})` }}>
        <div ref={stage} className="sr-stage" style={{ height }}>
          <div className="sr-films-bg">
            {STOCKS.map((s, i) => (
              <div
                key={i}
                className={`sr-film-bg${i === Math.max(0, stock) ? ' sr-is' : ''}`}
                style={{ background: s.bg }}
              />
            ))}
          </div>

          <div ref={tableRef} className="sr-table">
            <div ref={far} className="sr-layer">
              <img className="sr-felt" src={img('table')} alt="" draggable={false} />
              <WeddingBloomLayer />
              {PROPS.map((p, i) => (
                <div
                  key={`p${i}`}
                  className="sr-prop"
                  data-depth={p.d}
                  style={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    width: `calc(var(--u) * ${p.w})`,
                    '--r': `${p.r}deg`,
                    '--i': String(i + 3),
                  }}
                >
                  <img src={img(p.k)} alt="" draggable={false} />
                </div>
              ))}
              {PRINTS.map((p, i) => (
                <div
                  key={i}
                  className={p.y > 44 ? 'sr-drop sr-low' : 'sr-drop'}
                  data-depth={p.d}
                  style={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    width: `calc(var(--u) * ${p.w})`,
                    '--r': `${p.r}deg`,
                    '--i': String(i),
                  }}
                >
                  <Print k={p.k} />
                </div>
              ))}
            </div>
            <div ref={near} className="sr-layer sr-near">
              <div
                className="sr-drop sr-target-slot"
                style={{
                  left: `${TARGET.x}%`,
                  top: `${TARGET.y}%`,
                  width: `calc(var(--u) * ${TARGET.w})`,
                  '--i': '5',
                }}
              >
                <div ref={target} className="sr-target">
                  <Print k="friends" eager />
                </div>
              </div>
            </div>
          </div>

          <div ref={words} className="sr-hero-copy">
            <h1 className="sr-headline" aria-label="Coloverate. Rayakan Cinta.">
              <span>CO<em className="sr-love-hero">LOVE</em>RATE.</span>
              <span>RAYAKAN CINTA.</span>
            </h1>
          </div>

          <div ref={card} className="sr-card-wrap">
            <div className="sr-card">
              <p>
                Hadirkan buku tamu video di hari bahagia Anda bersama Co<em className="sr-love-inline">love</em>rate. Setiap doa, tawa,
                dan pesan hangat dari keluarga serta sahabat tersimpan rapi dalam satu ruang kenangan,
                lengkap dengan sapaan terima kasih dari kedua mempelai.
              </p>
              <div className="sr-card-actions">
                <button type="button" className="sr-btn" onClick={() => navigate('/login')}>
                  Masuk
                </button>
              </div>
            </div>
          </div>

          <div ref={flash} className="sr-flash" />
          <div ref={bleed} className="sr-bleed">
            <img src={img('friends')} alt="" draggable={false} />
          </div>

          <div className="sr-films" id="sr-films" data-on={stock >= 0 ? '1' : '0'}>
            {STOCKS.map((s, i) => (
              <div
                key={i}
                className={`sr-words${i === stock ? ' sr-is' : i < stock ? ' sr-gone' : ''}`}
                style={{ color: s.ink }}
                aria-hidden={i !== stock}
              >
                <span className="sr-w sr-wl">
                  <span>{s.a}</span>
                </span>
                <span className="sr-w sr-wr">
                  <span>{s.b}</span>
                </span>
              </div>
            ))}
            {STOCKS.map((s, i) => (
              <p key={`n${i}`} className={`sr-note${i === stock ? ' sr-is' : ''}`} style={{ color: s.ink }}>
                {s.note}
              </p>
            ))}
            <p className="sr-rule" style={{ color: cur.ink }}>
              Tamu cukup tersenyum dan berbicara dari hati. Setiap momen terekam indah di berbagai layar acara Anda.
            </p>
            <div ref={phone} className="sr-phone" data-device={activeDevice}>
              <div className="sr-notch" />
              <DeviceScreen stock={stock} photoRef={shot} />
              <div className="sr-stand-neck" aria-hidden="true" />
              <div className="sr-stand-foot" aria-hidden="true" />
            </div>
            <div className="sr-picker">
              <button type="button" aria-label="Momen sebelumnya" onClick={() => jump(-1)}>
                &#8249;
              </button>
              <span>
                <b>{cur.deviceLabel}</b>{' '}
                {`${cur.a.charAt(0)}${cur.a.slice(1).toLowerCase()} ${cur.b.charAt(0)}${cur.b.slice(1).toLowerCase()}`}
              </span>
              <button type="button" aria-label="Momen berikutnya" onClick={() => jump(1)}>
                &#8250;
              </button>
            </div>
          </div>
        </div>
      </section>

      <section ref={party} className="sr-night" id="sr-albums" style={{ marginTop: 'calc(var(--h) * -1)' }}>
        <div className="sr-rim" style={{ clipPath: RIM }} />
        <div className="sr-torn" style={{ clipPath: TORN }} />
        <img className="sr-lights" src={img('lights')} alt="" draggable={false} loading="lazy" />
        <div ref={eject} className="sr-eject">
          <Print
            k={STOCKS[STOCKS.length - 1].pic}
            look={STOCKS[STOCKS.length - 1].look}
            frame="sr-cream"
            eager
          />
        </div>

        <div className="sr-block sr-one" style={{ minHeight: height }}>
          <div className="sr-copy">
            <h2 className="sr-big" data-scrub="" aria-label="Satu Ruang. Seribu Doa.">
              <span>SATU RUANG.</span>
              <span>SERIBU DOA.</span>
            </h2>
            <p className="sr-para" data-reveal="">
              Biarkan setiap tamu menyapa kedua mempelai dengan hangat tanpa antre panjang.
              Begitu ucapan selesai direkam, tamu dapat langsung menikmati video terima kasih
              spesial dari pengantin.
            </p>
            <div className="sr-cta" data-reveal="">
              <span>Untuk pernikahan, lamaran, dan perayaan spesial</span>
              <button type="button" className="sr-btn sr-btn-sm" onClick={() => navigate('/login')}>
                Masuk
              </button>
            </div>
          </div>
          <div className="sr-cluster">
            <div className="sr-pc1-slot">
              <div className="sr-pc1-static">
                <Print
                  k={STOCKS[STOCKS.length - 1].pic}
                  look={STOCKS[STOCKS.length - 1].look}
                  frame="sr-cream"
                />
              </div>
            </div>

            <div data-float="0.18" className="sr-greeting-card" data-reveal="">
              <div className="sr-gc-top">
                <img src={brandLogoUrl || BRAND.defaultWordmarkUrl} alt={BRAND.name} className="sr-gc-logo" />
                <span className="sr-gc-tag">Ucapan Tamu</span>
              </div>
              <p className="sr-gc-quote">
                &ldquo;Selamat menempuh hidup baru! Semoga rumah tangga kalian selalu penuh tawa, berkah, dan cinta.&rdquo;
              </p>
              <div className="sr-gc-author">
                <strong>Nabil &amp; Keluarga</strong>
                <span>Tamu Resepsi</span>
              </div>
            </div>

            <div data-float="0.4" className="sr-pc sr-pc2" data-reveal="">
              <Print k="party-4" frame="sr-cream" />
            </div>

            <div data-float="0.28" className="sr-mini" data-reveal="">
              <div className="sr-album">
                <img src={img('party-6')} alt="Suasana resepsi pernikahan penuh tawa di malam hari" draggable={false} loading="lazy" />
                <div className="sr-album-body">
                  <b>Kenangan Hari Ini</b>
                  <small>Ucapan keluarga &amp; sahabat</small>
                  <div className="sr-album-row">
                    <img src={img('party-2')} alt="" loading="lazy" />
                    <img src={img('party-5')} alt="" loading="lazy" />
                    <img src={img('party-3')} alt="" loading="lazy" />
                  </div>
                  <button type="button" className="sr-album-btn" onClick={() => navigate('/login')}>
                    Masuk
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="sr-block sr-two" id="sr-roll" style={{ minHeight: height }}>
          <div className="sr-two-copy">
            <h2 className="sr-big sr-extrude" data-scrub="" aria-label="Cara Kerja Coloverate">
              <span>CARA KERJA</span>
              <span>CO<em className="sr-love-extrude">LOVE</em>RATE</span>
            </h2>
            <p className="sr-para" data-reveal="">
              Tiga langkah sederhana agar setiap ucapan tamu di acara Anda tertangkap utuh tanpa merepotkan keluarga maupun panitia.
            </p>
            <div className="sr-two-cta" data-reveal="">
              <button type="button" className="sr-btn" onClick={() => navigate('/login')}>
                Masuk
              </button>
            </div>
          </div>

          <div className="sr-journey-list" data-reveal="">
            {JOURNEY_STEPS.map((step) => (
              <article key={step.num} className="sr-journey-card">
                <span className="sr-journey-num">{step.num}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="sr-stack" aria-hidden="true">
            <div data-float="0.35" className="sr-ghost sr-lit" style={{ left: '6%', top: '4%', width: '44%', '--r': '-5deg' }}>
              <Print k="friends" frame="sr-cream" />
            </div>
            <div data-float="0.6" className="sr-ghost sr-lit" style={{ left: '52%', top: '16%', width: '40%', '--r': '6deg' }}>
              <Print k="party-1" frame="sr-cream" />
            </div>
            <div data-float="0.5" className="sr-ghost sr-lit" style={{ left: '12%', top: '52%', width: '46%', '--r': '4deg' }}>
              <Print k="snap-8" frame="sr-cream" />
            </div>
          </div>
        </div>

        <footer className="sr-foot">
          <p className="sr-foot-big">Abadikan setiap doa di hari bahagia Anda.</p>
          <div className="sr-foot-actions">
            <button type="button" className="sr-btn" onClick={() => navigate('/login')}>
              Masuk
            </button>
          </div>
          <div className="sr-foot-row">
            <span>Co<em className="sr-love-inline">love</em>rate &#183; coloverate.my.id</span>
            <span>Buku Tamu Video Pernikahan &amp; Acara</span>
            <span>&#169; 2026</span>
          </div>
        </footer>
      </section>
    </div>
  );
}

const DISPLAY = "SrDisplay,Impact,'Arial Narrow',sans-serif";
const SANS = 'SrSans,ui-sans-serif,system-ui,sans-serif';
const EASE = 'cubic-bezier(.2,.7,.2,1)';

const CSS =
  FONTS +
  `.sr-root{--u:15px;--fold:0;--g:4.4%;--row:calc(var(--h) * .06);--dev-w:calc(var(--h) * .56);--dev-h:calc(var(--h) * .42);--dev-r:calc(var(--h) * .034);position:relative;width:100%;background:#2c2d1e;color:#f4f1e8;font-family:${SANS};overflow-x:clip;-webkit-font-smoothing:antialiased}` +
  '.sr-root[data-device=phone]{--dev-w:calc(var(--h) * .33);--dev-h:calc(var(--h) * .615);--dev-r:calc(var(--h) * .052)}' +
  '.sr-root[data-device=ipad-portrait]{--dev-w:calc(var(--h) * .45);--dev-h:calc(var(--h) * .60);--dev-r:calc(var(--h) * .036)}' +
  '.sr-root[data-device=stand]{--dev-w:calc(var(--h) * .62);--dev-h:calc(var(--h) * .41);--dev-r:calc(var(--h) * .022)}' +
  '.sr-root :where(a,button){color:inherit;text-decoration:none;font:inherit;background:none;border:0;padding:0;cursor:pointer}' +
  '.sr-root :where(h1,h2,h3,p){margin:0;font-weight:inherit}' +
  '.sr-root img{max-width:none;display:block;user-select:none}' +
  // ---- Pure White Coloverate Brand Intro (no jolt on open)
  '.sr-loader{position:fixed;inset:0;z-index:60;pointer-events:none}' +
  '.sr-loader::before,.sr-loader::after{content:\'\';position:absolute;left:0;right:0;height:50.5%;background:#ffffff;transition:transform .58s cubic-bezier(.22,1,.36,1)}' +
  '.sr-loader::before{top:0}.sr-loader::after{bottom:0}' +
  '.sr-root[data-phase=slit] .sr-loader::before{transform:translateY(-102%)}' +
  '.sr-root[data-phase=slit] .sr-loader::after{transform:translateY(102%)}' +
  '.sr-loader-in{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;padding:24px;transition:opacity .26s ease,filter .26s ease}' +
  '.sr-root[data-phase=fade] .sr-loader-in,.sr-root[data-phase=slit] .sr-loader-in{opacity:0;filter:blur(4px)}' +
  '.sr-mograph{display:flex;flex-direction:column;align-items:center;gap:18px}' +
  '.sr-mg-logo{width:clamp(220px,32vw,360px);height:auto;object-fit:contain;opacity:0;transform:translateY(18px) scale(.94);filter:blur(6px);animation:sr-mg-in .72s cubic-bezier(.2,.85,.25,1) forwards}' +
  '@keyframes sr-mg-in{to{opacity:1;transform:none;filter:none}}' +
  '.sr-mg-track{position:relative;display:block;height:3.5px;width:min(240px,54vw);border-radius:999px;background:#e8eef0;overflow:hidden}' +
  '.sr-mg-fill{position:absolute;inset:0 auto 0 0;width:100%;border-radius:999px;background:linear-gradient(90deg,#1fb8a6 0%,#66d8a2 55%,#e49ab0 100%);transform-origin:0 50%;transform:scaleX(0);animation:sr-mg-load 2.45s cubic-bezier(.22,.65,.2,1) .15s forwards}' +
  '@keyframes sr-mg-load{0%{transform:scaleX(0)}35%{transform:scaleX(.42)}72%{transform:scaleX(.84)}100%{transform:scaleX(1)}}' +
  '.sr-mg-sub{font-size:clamp(11px,1.05vw,13px);letter-spacing:.24em;text-transform:uppercase;color:#52616b;font-weight:600;opacity:0;transform:translateY(8px);animation:sr-mg-sub .5s ease .38s forwards}' +
  '@keyframes sr-mg-sub{to{opacity:.9;transform:none}}' +
  // ---- Nav (Large pill-free Coloverate wordmark + working anchors + 1 CTA)
  `.sr-nav{position:fixed;top:0;left:0;right:0;z-index:50;display:flex;align-items:center;gap:12px;padding:calc(var(--u) * .9) var(--g) 0;pointer-events:none;transition:opacity .6s ${EASE}}` +
  '.sr-root[data-phase=mograph] .sr-nav,.sr-root[data-phase=fade] .sr-nav{opacity:0}' +
  '.sr-nav a,.sr-nav button{pointer-events:auto}' +
  '.sr-logo-link{display:inline-flex;align-items:center;margin-right:auto;padding:4px 0;transition:transform .22s ease}' +
  '.sr-root .sr-logo-light{display:block;height:clamp(34px,calc(var(--u) * 2.9),48px);width:auto;object-fit:contain;filter:drop-shadow(0 4px 14px rgba(0,0,0,.4))}' +
  '.sr-root .sr-logo-dark{display:none;height:clamp(34px,calc(var(--u) * 2.9),48px);width:auto;object-fit:contain;filter:drop-shadow(0 2px 8px rgba(255,255,255,.35))}' +
  '.sr-root[data-nav=light] .sr-logo-light{display:none}' +
  '.sr-root[data-nav=light] .sr-logo-dark{display:block}' +
  '.sr-links{display:flex;gap:2px;padding:5px;border-radius:999px;background:rgba(36,38,22,.58);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);transition:background .5s}' +
  '.sr-links a{padding:9px clamp(12px,calc(var(--u) * 1.2),20px);border-radius:999px;font-weight:600;font-size:clamp(12px,calc(var(--u) * .92),15px);color:#f4f1e8;transition:background .25s}' +
  '.sr-root[data-nav=light] .sr-links{background:rgba(70,70,62,.45)}' +
  `.sr-say{padding:11px clamp(18px,calc(var(--u) * 1.8),28px);border-radius:999px;background:rgba(246,243,234,.95);color:#2c2d1e;font-weight:600;font-size:clamp(12px,calc(var(--u) * .92),15px);box-shadow:inset 0 0 0 2px rgba(255,255,255,.55);transition:background .25s,transform .25s ${EASE}}` +
  // ---- Pinned reel & smooth settle (starts during slit, zero snap at open)
  '.sr-reel{position:relative;z-index:1}' +
  '.sr-stage{position:sticky;top:0;width:100%;overflow:hidden;background:#3c3e27}' +
  '.sr-films-bg,.sr-film-bg{position:absolute;inset:0}' +
  '.sr-film-bg{opacity:0;transition:opacity .8s ease}' +
  '.sr-film-bg.sr-is{opacity:1}' +
  '.sr-table{position:absolute;inset:0;transform-origin:50% 50%;transform:scale(1.06);transition:transform 1.15s cubic-bezier(.22,1,.36,1)}' +
  '.sr-root[data-phase=slit] .sr-table,.sr-root[data-phase=open] .sr-table{transform:scale(1)}' +
  '.sr-layer{position:absolute;inset:0;transform-origin:0 0;perspective:1100px}' +
  '.sr-felt{position:absolute;left:-6%;top:-6%;width:112%;height:112%;object-fit:cover;filter:brightness(1.06) saturate(.92) contrast(.95)}' +
  // ---- Visible Wedding Florals, Petals & Golden-Hour Bloom (GPU-friendly, zero blur jank)
  '.sr-bloom-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden}' +
  '.sr-bloom-orb{position:absolute;border-radius:50%;mix-blend-mode:screen}' +
  '.sr-bloom-1{left:-10%;top:-14%;width:58vw;height:58vw;background:radial-gradient(circle,rgba(255,240,196,.48) 0%,rgba(248,192,102,.2) 38%,transparent 70%)}' +
  '.sr-bloom-2{right:-10%;top:4%;width:50vw;height:50vw;background:radial-gradient(circle,rgba(255,244,224,.4) 0%,rgba(244,198,142,.15) 42%,transparent 70%)}' +
  '.sr-bloom-3{left:30%;bottom:-16%;width:56vw;height:44vw;background:radial-gradient(circle,rgba(255,226,174,.36) 0%,rgba(240,180,96,.12) 45%,transparent 68%)}' +
  '.sr-floral{position:absolute;width:clamp(240px,26vw,380px);height:auto}' +
  '.sr-floral-tr{right:-16px;top:-14px}' +
  '.sr-floral-bl{left:-18px;bottom:-18px}' +
  '.sr-petal{position:absolute;border-radius:70% 30% 65% 35%/55% 45% 55% 45%;background:radial-gradient(circle at 35% 35%,#fffdf8 0%,#f5e6cc 75%,#dfc7a0 100%);box-shadow:3px 5px 8px rgba(20,24,6,.28)}' +
  '.sr-p1{left:22%;top:22%;width:22px;height:14px;transform:rotate(-28deg)}' +
  '.sr-p2{right:26%;top:18%;width:18px;height:12px;transform:rotate(34deg)}' +
  '.sr-p3{left:44%;bottom:18%;width:20px;height:13px;transform:rotate(18deg)}' +
  '.sr-p4{right:32%;bottom:24%;width:16px;height:11px;transform:rotate(-42deg)}' +
  '.sr-bokeh{position:absolute;border-radius:50%;mix-blend-mode:screen;background:radial-gradient(circle,rgba(255,252,235,.86) 0%,rgba(255,214,132,.3) 45%,transparent 70%)}' +
  '.sr-b1{left:16%;top:14%;width:26px;height:26px;opacity:.8}' +
  '.sr-b2{left:46%;top:8%;width:40px;height:40px;opacity:.62}' +
  '.sr-b3{right:20%;top:26%;width:32px;height:32px;opacity:.72}' +
  '.sr-b4{left:26%;bottom:24%;width:46px;height:46px;opacity:.52}' +
  '.sr-b5{right:14%;bottom:30%;width:28px;height:28px;opacity:.7}' +
  // ---- Soft Pastel Blush Pink Accent for 'LOVE' inside Coloverate
  '.sr-love-hero{font-style:normal;color:#f6b8cc;text-shadow:0 1px 0 #e29eb5,0 2px 0 #cc859d,0 3px 0 #b56d86,0 4px 0 #9d5770,0 10px 18px rgba(18,22,4,.5)}' +
  '.sr-love-extrude{font-style:normal;color:#f6bfd1;text-shadow:0 -3px 0 #df9eb4,0 -6px 0 #c68299,0 -9px 0 #ac687f,0 -12px 0 #914f66,0 24px 36px rgba(0,0,0,.6)}' +
  '.sr-love-inline{font-style:normal;color:#f6b8cc;font-weight:700}' +
  '.sr-drop,.sr-prop{position:absolute;opacity:0;transform:translate(-50%,-50%) rotateX(24deg) rotate(var(--r));transform-style:preserve-3d}' +
  '.sr-root[data-phase=slit] .sr-drop,.sr-root[data-phase=slit] .sr-prop,.sr-root[data-phase=open] .sr-drop,.sr-root[data-phase=open] .sr-prop{animation:sr-drop .8s cubic-bezier(.22,.9,.3,1.04) both;animation-delay:calc(var(--i) * 38ms + 80ms)}' +
  '@keyframes sr-drop{from{opacity:0;transform:translate(-50%,-50%) translateY(-42%) rotateX(24deg) rotate(calc(var(--r) - 10deg)) scale(1.45)}35%{opacity:1}to{opacity:1;transform:translate(-50%,-50%) rotateX(24deg) rotate(var(--r))}}' +
  '.sr-target-slot{transform:translate(-50%,-50%);perspective:2400px}' +
  '.sr-root[data-phase=slit] .sr-target-slot,.sr-root[data-phase=open] .sr-target-slot{animation-name:sr-drop-flat}' +
  '@keyframes sr-drop-flat{from{opacity:0;transform:translate(-50%,-50%) translateY(-42%) scale(1.45)}35%{opacity:1}to{opacity:1;transform:translate(-50%,-50%)}}' +
  '.sr-target{transform-origin:50% 50%;will-change:transform}' +
  '.sr-prop img{width:100%;height:auto;filter:drop-shadow(10px 16px 14px rgba(25,30,8,.5))}' +
  '.sr-print-in{background:#f4f1ea;padding:6% 6% 19%;box-shadow:9px 14px 16px rgba(24,30,8,.42),0 0 0 1px rgba(0,0,0,.05)}' +
  '.sr-print-in.sr-cream{background:#eee6d6}' +
  '.sr-print-in img{width:100%;aspect-ratio:1/1;object-fit:cover;object-position:center 20%;background:#2b2b2b}' +
  '.sr-hero-copy{position:absolute;left:var(--g);bottom:6.6%;z-index:3;transform-origin:20% 100%;pointer-events:none;will-change:transform,opacity}' +
  `.sr-headline{font-family:${DISPLAY};font-size:min(calc(var(--u) * 8.4),6.2vw);line-height:.92;color:#f6f4ec;letter-spacing:.005em;display:flex;flex-direction:column;transform:perspective(1000px) rotateX(26deg) rotate(-3.5deg) skewX(-8deg) scaleX(1.06);transform-origin:left bottom;text-shadow:0 1px 0 #d8d4c2,0 2px 0 #c3bfac,0 3px 0 #aeaa95,0 4px 0 #9a9681,0 10px 18px rgba(18,22,4,.5)}` +
  '.sr-headline span:first-child{padding-left:.18em}' +
  `.sr-root[data-phase=slit] .sr-headline,.sr-root[data-phase=open] .sr-headline{animation:sr-rise .95s ${EASE} both .18s}` +
  '@keyframes sr-rise{from{opacity:0;filter:blur(6px)}to{opacity:1;filter:none}}' +
  '.sr-card-wrap{position:absolute;right:var(--g);bottom:6.6%;z-index:4;width:max(300px,28%)}' +
  '.sr-card{padding:calc(var(--u) * 1.45) calc(var(--u) * 1.45) calc(var(--u) * 1.6);background:rgba(58,61,34,.84);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,244,218,.18);border-radius:12px;color:#f4f0e4;font-size:clamp(13px,calc(var(--u) * 1.02),16px);line-height:1.62}' +
  `.sr-root[data-phase=slit] .sr-card,.sr-root[data-phase=open] .sr-card{animation:sr-up .85s ${EASE} both .32s}` +
  '@keyframes sr-up{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}' +
  '.sr-card-actions{display:flex;margin-top:calc(var(--u) * 1.2)}' +
  '.sr-card-actions .sr-btn{min-width:68%}' +
  `.sr-btn{display:inline-flex;align-items:center;justify-content:center;padding:.9em 1.9em;border-radius:999px;background:#f4a52a;color:#3b2a0e;font-weight:600;font-size:clamp(13px,calc(var(--u) * .95),15px);box-shadow:inset 0 -3px 0 rgba(150,80,0,.25);transition:transform .25s ${EASE},background .25s}` +
  '.sr-flash{position:absolute;inset:0;z-index:5;background:#fffaf0;opacity:0;pointer-events:none}' +
  '.sr-bleed{position:absolute;z-index:8;overflow:hidden;visibility:hidden;left:0;top:0;width:100%;height:100%;transform-origin:50% 50%;will-change:transform,opacity}' +
  '.sr-bleed img,.sr-bleed video{width:100%;height:100%;object-fit:cover;object-position:center 18%}' +
  // ---- Morphing device showcase & words (headroom-safe object-position)
  '.sr-films{position:absolute;inset:0;z-index:7;pointer-events:none}' +
  '.sr-films[data-on=\'1\'] .sr-rule{transform:none}' +
  '.sr-films[data-on=\'1\'] .sr-picker{opacity:1;transform:translate(-50%,0);pointer-events:auto}' +
  '.sr-words{position:absolute;inset:0}' +
  `.sr-w{position:absolute;top:50%;font-family:${DISPLAY};font-size:min(calc(var(--u) * 10.2),calc((50vw - var(--dev-w) / 2) / 4.8));line-height:1;letter-spacing:.005em;white-space:nowrap;text-shadow:0 8px 24px rgba(0,0,0,.18);opacity:0;filter:blur(16px);transition:opacity .6s ease,filter .75s ${EASE},transform .9s ${EASE},left .6s ${EASE},right .6s ${EASE}}` +
  '.sr-w>span{display:inline-block}.sr-wl>span{transform-origin:100% 50%}.sr-wr>span{transform-origin:0 50%}' +
  '.sr-wl{right:calc(50% + var(--dev-w) / 2 + var(--u) * 2.4);transform:translate(-24vw,-56%)}' +
  '.sr-wr{left:calc(50% + var(--dev-w) / 2 + var(--u) * 2.4);transform:translate(24vw,-56%)}' +
  '.sr-words.sr-is .sr-w{opacity:1;filter:none;transform:translate(0,-56%);transition-delay:.22s}' +
  '.sr-words.sr-gone .sr-w{transition-duration:.3s,.45s,.7s}' +
  '.sr-words.sr-gone .sr-wl{transform:translate(-14vw,-56%)}.sr-words.sr-gone .sr-wr{transform:translate(14vw,-56%)}' +
  `.sr-note,.sr-rule{position:absolute;font-size:clamp(13px,calc(var(--u) * 1.08),17px);line-height:1.55;opacity:0;transition:opacity .45s linear,transform .6s ${EASE}}` +
  '.sr-note{left:var(--g);bottom:calc(var(--row) + 12px);line-height:22px;transform:translateY(10px);max-width:26%}' +
  '.sr-note.sr-is{opacity:.88;transform:none}' +
  '.sr-rule{right:var(--g);bottom:calc(var(--row) + 12px);line-height:22px;max-width:26%;text-align:right;transform:translateY(10px)}' +
  '.sr-root .sr-rule{opacity:0}.sr-films[data-on=\'1\'] .sr-rule{opacity:.88}' +
  `.sr-phone{position:absolute;left:50%;top:48.5%;height:var(--dev-h);width:var(--dev-w);transform:translate(-50%,-50%);border-radius:var(--dev-r);background:#0c0c0e;box-shadow:0 0 0 calc(var(--h) * .006) #e8e3d4,0 0 0 calc(var(--h) * .008) #b9b4a6,0 30px 60px rgba(0,0,0,.35);opacity:0;--shot:0;transition:width .65s ${EASE},height .65s ${EASE},border-radius .65s ${EASE}}` +
  `.sr-notch{position:absolute;left:50%;top:2.8%;width:30%;height:4.4%;transform:translateX(-50%);border-radius:999px;background:#000;z-index:2;transition:all .45s ${EASE}}` +
  '.sr-phone[data-device=ipad-landscape] .sr-notch{width:8px;height:8px;left:auto;right:2.2%;top:50%;transform:translateY(-50%);background:#262626;box-shadow:inset 0 0 0 1.5px #444}' +
  '.sr-phone[data-device=ipad-portrait] .sr-notch{width:8px;height:8px;top:2.2%;background:#262626;box-shadow:inset 0 0 0 1.5px #444}' +
  '.sr-phone[data-device=stand] .sr-notch{width:10px;height:10px;top:2.6%;background:#262626;box-shadow:0 0 0 2px #3b3b3b}' +
  '.sr-stand-neck,.sr-stand-foot{position:absolute;left:50%;transform:translateX(-50%);opacity:0;pointer-events:none;transition:opacity .45s ease}' +
  '.sr-stand-neck{top:100%;width:14%;height:34px;background:linear-gradient(180deg,#b9b4a6,#6d695e)}' +
  '.sr-stand-foot{top:calc(100% + 30px);width:42%;height:10px;border-radius:999px;background:linear-gradient(90deg,#9b968a,#e8e3d4,#9b968a);box-shadow:0 8px 20px rgba(0,0,0,.45)}' +
  '.sr-phone[data-device=stand] .sr-stand-neck,.sr-phone[data-device=stand] .sr-stand-foot{opacity:1}' +
  '.sr-screen{position:absolute;inset:0;display:flex;flex-direction:column;padding:6.5% 5.5% 5.5%;font-size:calc(var(--h) * .0118);color:#e9e7e1}' +
  '.sr-phone[data-device=phone] .sr-screen{padding:13% 6.5% 9%}' +
  '.sr-bar{display:flex;justify-content:space-between;align-items:center;margin-bottom:4%}' +
  '.sr-chip{padding:.35em .9em;border-radius:999px;border:1px solid rgba(255,255,255,.25);font-weight:600}' +
  '.sr-rec-badge{display:inline-flex;align-items:center;gap:.45em;padding:.3em .78em;border-radius:999px;background:rgba(239,68,68,.18);border:1px solid rgba(248,113,113,.45);color:#fecaca;font-weight:700;font-size:.82em;letter-spacing:.12em}' +
  '.sr-rec-badge i{width:.58em;height:.58em;border-radius:50%;background:#ef4444;box-shadow:0 0 8px rgba(239,68,68,.85);animation:sr-rec-pulse 1.5s ease-in-out infinite}' +
  '@keyframes sr-rec-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.82)}}' +
  '.sr-shot{position:relative;flex:1;min-height:0;border-radius:10px;overflow:hidden;background:#222}' +
  '.sr-frames{position:absolute;inset:0;opacity:var(--shot)}' +
  `.sr-frames img,.sr-frames video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 16%;opacity:0;transform:scale(1.04);transition:opacity .5s ease .12s,transform .9s ${EASE} .12s}` +
  '.sr-frames img.sr-is,.sr-frames video.sr-is{opacity:1;transform:none}' +
  '.sr-blink{position:absolute;inset:0;background:#050505;opacity:0;pointer-events:none}' +
  '.sr-blink.sr-go{animation:sr-blink .42s ease-out}' +
  '@keyframes sr-blink{0%{opacity:0}18%{opacity:.92}100%{opacity:0}}' +
  '.sr-shot-btn{position:absolute;right:4%;top:4%;width:24px;height:24px;border-radius:50%;background:rgba(0,0,0,.4);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.7);opacity:var(--shot)}' +
  '.sr-shot-chips{position:absolute;left:0;right:0;bottom:5%;display:flex;justify-content:center;gap:.6em;opacity:var(--shot)}' +
  '.sr-shot-chips span{padding:.3em .8em;border-radius:999px;background:rgba(0,0,0,.6);font-weight:600}' +
  '.sr-meta{display:flex;justify-content:space-between;margin-top:3.5%;font-size:.75em;letter-spacing:.14em;color:#8d8b85;text-transform:uppercase}' +
  '.sr-controls{display:flex;justify-content:space-between;align-items:center;margin-top:3.5%;padding:0 3%}' +
  '.sr-phone[data-device=ipad-landscape] .sr-controls,.sr-phone[data-device=stand] .sr-controls{display:none}' +
  '.sr-thumb{width:16%;aspect-ratio:1;border-radius:7px;overflow:hidden;box-shadow:0 0 0 2px #fff}' +
  '.sr-thumb img{width:100%;height:100%;object-fit:cover}' +
  '.sr-shutter{width:22%;aspect-ratio:1;border-radius:50%;background:#f2f1ee;box-shadow:0 0 0 3px #0c0c0e,0 0 0 5px #f2f1ee}' +
  '.sr-flip{width:11%;aspect-ratio:1.2;border-radius:4px;border:2px solid #cfcdc7}' +
  '.sr-eject{position:absolute;left:0;top:0;z-index:4;opacity:0;pointer-events:none;will-change:transform}' +
  '.sr-pc1-slot{position:absolute;left:-2%;top:-2%;width:22%;aspect-ratio:.83;pointer-events:none;z-index:3}' +
  '.sr-pc1-static{display:none;transform:rotate(-5deg)}' +
  `.sr-picker{position:absolute;left:50%;bottom:var(--row);height:46px;box-sizing:border-box;transform:translate(-50%,10px);display:flex;align-items:center;gap:12px;padding:6px;border-radius:999px;background:rgba(255,255,255,.13);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.18);color:#f4f2ec;font-size:clamp(12px,calc(var(--u) * .9),15px);opacity:0;transition:opacity .5s linear,transform .6s ${EASE}}` +
  '.sr-root[data-nav=light] .sr-picker{background:rgba(70,70,60,.45)}' +
  '.sr-picker b{font-weight:700;margin-right:.6em}.sr-picker span{color:rgba(244,242,236,.85);min-width:16em;text-align:center}' +
  '.sr-picker button{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.14);font-size:20px;line-height:1;display:grid;place-items:center;transition:background .2s}' +
  // ---- Night section & Proper Pengalaman Cluster (zero overlap)
  '.sr-night{position:relative;z-index:3;background:linear-gradient(180deg,#25170f 0%,#2f1d12 22%,#40271a 52%,#2a1a11 78%,#160f0b 100%);color:#f5efe4}' +
  '.sr-torn,.sr-rim{position:absolute;left:0;right:0;top:calc(var(--u) * -3);height:calc(var(--u) * 3.2);pointer-events:none}' +
  '.sr-torn{background:#25170f}' +
  '.sr-rim{background:linear-gradient(90deg,#b5521a,#f2a63c 20%,#c3601f 38%,#f6b14a 55%,#b04e18 72%,#ee9a35 90%,#c2621f);filter:saturate(1.1)}' +
  '.sr-lights{position:absolute;left:0;top:0;width:100%;height:calc(var(--h) * 1.15);object-fit:cover;opacity:.95;-webkit-mask-image:linear-gradient(180deg,#000 55%,transparent);mask-image:linear-gradient(180deg,#000 55%,transparent);pointer-events:none}' +
  '.sr-block{position:relative;overflow:visible}' +
  '.sr-one{display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr);gap:4.5vw;align-items:center;padding:calc(var(--u) * 7) var(--g)}' +
  '.sr-copy{position:relative;z-index:2;min-width:0}' +
  `.sr-big{font-family:${DISPLAY};font-size:min(calc(var(--u) * 9.2),6.4vw);line-height:.92;color:#f7f3ea;display:flex;flex-direction:column;transform-origin:0 50%;text-shadow:0 0 22px rgba(255,214,160,.22),0 5px 0 rgba(0,0,0,.35)}` +
  `[data-reveal]{transition:opacity .9s ${EASE},filter .9s ${EASE},transform 1s ${EASE}}` +
  '.sr-para[data-reveal]{opacity:0;filter:blur(8px);transform:translateY(16px);transition-delay:.2s}' +
  '.sr-root .sr-in[data-reveal]{opacity:1;filter:none;transform:none}' +
  '.sr-para{margin-top:calc(var(--u) * 1.8);max-width:36ch;font-size:clamp(15px,calc(var(--u) * 1.2),19px);line-height:1.58;color:#efe8dc}' +
  '.sr-cluster{position:relative;width:100%;aspect-ratio:1.18}' +
  '.sr-cta{display:inline-flex;align-items:center;gap:14px;margin-top:calc(var(--u) * 2.2);padding:6px 6px 6px 22px;border-radius:999px;background:rgba(40,30,22,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);font-weight:600;font-size:clamp(12px,calc(var(--u) * .95),15px)}' +
  '.sr-cta[data-reveal]{opacity:0;transform:translateY(16px);transition-delay:.35s}' +
  '.sr-cluster>[data-reveal]{position:absolute;opacity:0;filter:blur(8px);transform:translateY(60px) scale(1.08) rotate(var(--r,0deg))}' +
  '.sr-root .sr-cluster>.sr-in{opacity:1;filter:none;transform:rotate(var(--r,0deg))}' +
  '.sr-greeting-card{left:16%;top:18%;width:46%;--r:-2deg;background:#f8f4ea;color:#1f1f1a;border-radius:18px;padding:22px;box-shadow:0 28px 54px rgba(0,0,0,.45),0 0 0 1px rgba(215,187,131,.45);z-index:6;display:flex;flex-direction:column;gap:14px}' +
  '.sr-gc-top{display:flex;align-items:center;justify-content:space-between;gap:8px}' +
  '.sr-gc-logo{height:20px;width:auto;object-fit:contain}' +
  '.sr-gc-tag{font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:#ece6d8;color:#4a463a}' +
  '.sr-gc-quote{font-size:clamp(12px,calc(var(--u) * .95),15px);line-height:1.55;color:#2b2923}' +
  '.sr-gc-author{display:flex;flex-direction:column;gap:2px;padding-top:10px;border-top:1px solid #e4dccb;font-size:12px}' +
  '.sr-gc-author strong{color:#1d1b16;font-size:13px}' +
  '.sr-gc-author span{color:#766f60}' +
  '.sr-pc2{left:2%;bottom:4%;width:26%;--r:-6deg;z-index:3;transition-delay:.28s}' +
  '.sr-mini{right:0%;top:14%;width:34%;aspect-ratio:.56;--r:3deg;border-radius:calc(var(--u) * 1.8);background:#0e0d0c;box-shadow:0 0 0 4px #d8d1c2,0 30px 50px rgba(0,0,0,.5);overflow:hidden;z-index:7;transition-delay:.4s}' +
  '.sr-album{display:flex;flex-direction:column;height:100%;font-size:calc(var(--u) * .78)}' +
  '.sr-album>img{width:100%;height:46%;object-fit:cover;object-position:center 20%}' +
  '.sr-album-body{display:flex;flex-direction:column;gap:.45em;padding:8% 8% 10%;flex:1;min-height:0}' +
  '.sr-album-body b{font-size:1.45em;font-weight:700}.sr-album-body small{color:#9b958b}' +
  '.sr-album-row{display:flex;gap:4%;margin-top:.4em}.sr-album-row img{width:30%;aspect-ratio:.8;object-fit:cover;object-position:center 20%;border-radius:4px}' +
  '.sr-album-btn{margin-top:auto;padding:.72em;border-radius:999px;background:#f4a52a;text-align:center;font-weight:700;color:#2c1f08}' +
  // ---- Redesigned Cara Kerja (3 clear visual cards)
  '.sr-two{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.15fr) minmax(0,.75fr);gap:3.6vw;align-items:center;padding:calc(var(--u) * 6) var(--g)}' +
  '.sr-two-cta{margin-top:calc(var(--u) * 2)}' +
  '.sr-two-cta[data-reveal]{opacity:0;transform:translateY(14px);transition-delay:.3s}' +
  '.sr-journey-list{display:grid;gap:16px;position:relative;z-index:3}' +
  '.sr-journey-list[data-reveal]{opacity:0;transform:translateY(32px);transition-delay:.18s}' +
  '.sr-journey-card{display:grid;grid-template-columns:52px minmax(0,1fr);gap:16px;align-items:start;padding:22px;border-radius:18px;background:rgba(255,250,240,.07);border:1px solid rgba(255,244,218,.16);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}' +
  `.sr-journey-num{width:46px;height:46px;border-radius:14px;background:#f4a52a;color:#2c1f08;display:grid;place-items:center;font-family:${DISPLAY};font-size:24px;line-height:1}` +
  '.sr-journey-card h3{font-size:clamp(16px,calc(var(--u) * 1.15),20px);font-weight:700;color:#fbf8f0;margin-bottom:6px}' +
  '.sr-journey-card p{font-size:clamp(13px,calc(var(--u) * .96),15px);line-height:1.58;color:#dfd6c5}' +
  '.sr-stack{position:relative;height:calc(var(--h) * .68)}' +
  '.sr-extrude{position:relative;z-index:3;line-height:1.06;color:#fbfaf6;text-shadow:0 -3px 0 #d6d2ca,0 -6px 0 #c0bcb3,0 -9px 0 #aaa69e,0 -12px 0 #95918a,0 24px 36px rgba(0,0,0,.6)}' +
  '.sr-ghost{position:absolute;transform:rotate(var(--r));opacity:.32;filter:blur(1.5px)}' +
  `.sr-ghost.sr-lit{opacity:1;filter:none;pointer-events:auto;transition:transform .35s ${EASE}}` +
  '.sr-btn-sm{margin:0;padding:.85em 1.6em}' +
  '.sr-foot{position:relative;padding:calc(var(--u) * 6) var(--g) calc(var(--u) * 3);display:flex;flex-direction:column;gap:calc(var(--u) * 1.6)}' +
  `.sr-foot-big{font-family:${DISPLAY};font-size:calc(var(--u) * 6.4);line-height:.95;text-transform:uppercase;max-width:14ch}` +
  '.sr-foot-actions{display:flex;flex-wrap:wrap;gap:12px}' +
  '.sr-foot-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;margin-top:calc(var(--u) * 3);padding-top:18px;border-top:1px solid rgba(255,255,255,.12);color:#a39a8d;font-size:13px}' +
  '@media (hover:hover) and (pointer:fine){' +
  '.sr-logo-link:hover{transform:translateY(-1px)}' +
  '.sr-links a:hover{background:rgba(255,255,255,.14)}' +
  '.sr-say:hover{background:#fff;transform:translateY(-1px)}' +
  '.sr-btn:hover{background:#ffb640;transform:translateY(-2px)}' +
  '.sr-picker button:hover{background:rgba(255,255,255,.28)}' +
  '.sr-ghost.sr-lit:hover{transform:rotate(0deg) scale(1.06)}' +
  '}' +
  '@media (max-width:960px){' +
  '.sr-two{grid-template-columns:minmax(0,1fr);gap:32px}' +
  '.sr-stack{display:none}' +
  '}' +
  '@media (max-width:767px){' +
  '.sr-root .sr-logo-light,.sr-root .sr-logo-dark{height:28px}' +
  '.sr-floral{width:170px}' +
  '.sr-root,.sr-root[data-device=ipad-landscape],.sr-root[data-device=stand]{--dev-w:84vw;--dev-h:54vw}' +
  '.sr-root[data-device=phone]{--dev-w:calc(var(--h) * .27);--dev-h:calc(var(--h) * .5)}' +
  '.sr-root[data-device=ipad-portrait]{--dev-w:calc(var(--h) * .36);--dev-h:calc(var(--h) * .48)}' +
  '.sr-links{display:none}' +
  '.sr-hero-copy{left:var(--g);right:var(--g);bottom:35%}' +
  '.sr-headline{font-size:12.5vw}' +
  '.sr-card-wrap{left:var(--g);right:var(--g);width:auto;bottom:3.5%}.sr-card{padding:16px}' +
  '.sr-card-actions .sr-btn{width:100%}' +
  '.sr-wl,.sr-wr{left:50%;right:auto;font-size:14vw}' +
  '.sr-wl{top:calc(48.5% - var(--dev-h) / 2 - 12vw);transform:translate(-50%,-140%)}' +
  '.sr-wr{top:calc(48.5% + var(--dev-h) / 2 + 12vw);transform:translate(-50%,40%)}' +
  '.sr-words.sr-is .sr-wl,.sr-words.sr-is .sr-wr{transform:translate(-50%,-50%)}' +
  '.sr-words.sr-gone .sr-wl{transform:translate(-90%,-50%)}.sr-words.sr-gone .sr-wr{transform:translate(-10%,-50%)}' +
  '.sr-screen{font-size:calc(var(--h) * .0096)}' +
  '.sr-note,.sr-rule{display:none}' +
  '.sr-picker{bottom:3.5%;white-space:nowrap}.sr-picker span{min-width:0}' +
  '.sr-one{grid-template-columns:minmax(0,1fr);gap:10vw;padding-top:calc(var(--u) * 8)}' +
  '.sr-big,.sr-two .sr-big{font-size:14.5vw}' +
  '.sr-root .sr-low{display:none}' +
  '.sr-cluster{aspect-ratio:1.05}.sr-greeting-card{left:2%;top:8%;width:58%;padding:14px}.sr-mini{width:38%;top:10%}.sr-album{font-size:2vw}' +
  '.sr-eject{display:none}.sr-pc1-static{display:block}' +
  '.sr-cta{gap:8px;padding-left:14px}.sr-cta span{max-width:14em;line-height:1.3}' +
  '.sr-journey-card{padding:16px;gap:12px;grid-template-columns:42px minmax(0,1fr)}' +
  '.sr-journey-num{width:40px;height:40px;font-size:20px}' +
  '.sr-foot-big{font-size:11.5vw}' +
  '}' +
  '@media (prefers-reduced-motion:reduce){' +
  '.sr-root .sr-drop,.sr-root .sr-prop,.sr-root .sr-table,.sr-root .sr-headline,.sr-root .sr-card,.sr-mg-logo,.sr-mg-line,.sr-mg-sub{animation:none!important;transition:none!important;opacity:1;transform:none;filter:none}' +
  '.sr-root .sr-w,.sr-root .sr-film-bg,.sr-root [data-reveal],.sr-root .sr-note{transition:none!important;filter:none!important}' +
  '}';
