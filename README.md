# Coloverate

Offline-first video guestbook PWA built for weddings and private events on iPad, Android, and desktop browsers.

## Architecture

- `/` — SaaS landing page (`LandingPage`)
- `/booth` — Guest recording kiosk (`BoothShell`), isolated from operator controls
- `/studio` — Couple & operator studio (`StudioShell`), PIN-gated (`1234` default)

## Key Capabilities

- 100% offline execution after initial PWA install (`Workbox` precache + self-hosted fonts + strict `self` CSP)
- Auto-save immediately on recording completion to `ColoverateDB` (IndexedDB with `navigator.storage.persist()`)
- Native MP4 priority for iPad/Safari and authentic container extensions without MIME spoofing
- Optional couple thank-you video playback right after guest recording completes
- Batch and full ZIP export using `STORE` mode (iPad RAM safe) with CSV, TXT, and `00_Coloverate_Remotion_Manifest.json`

## Development

```bash
npm install
npm run dev
npm run build
npm run pwa:audit
npm run test:e2e
npm run deploy
```

Canonical domain: `https://coloverate.my.id`
