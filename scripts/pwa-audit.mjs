#!/usr/bin/env node
/**
 * Coloverate PWA & Brand Audit
 * Validates dist/ manifest, service worker precache, SPA redirects, self-hosted fonts,
 * zero external Google Fonts, and zero leftover legacy branding.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

let failures = 0;
function check(ok, label, detail = '') {
  console.log(`${ok ? '  ok ' : ' FAIL'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}

function mustExist(rel) {
  const p = join(dist, rel);
  const ok = existsSync(p) && statSync(p).size > 0;
  check(ok, `${rel} ada & tidak kosong`, ok ? `${statSync(p).size} byte` : 'hilang/kosong');
  return ok ? p : null;
}

function walkFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

const indexPath = mustExist('index.html');
if (indexPath) {
  const html = readFileSync(indexPath, 'utf8');
  check(html.includes('rel="manifest"'), 'index.html menautkan manifest');
  check(html.includes('name="theme-color"'), 'index.html memuat theme-color');
  check(html.includes('https://coloverate.my.id/'), 'index.html memuat URL kanonis coloverate.my.id');
  check(html.includes('id="root"'), 'index.html memuat #root React');
}

const manifestPath = mustExist('manifest.webmanifest');
if (manifestPath) {
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    check(true, 'manifest.webmanifest ter-parse sebagai JSON');
  } catch (e) {
    check(false, 'manifest.webmanifest ter-parse sebagai JSON', String(e));
  }
  if (manifest) {
    check(manifest.name === 'Coloverate', 'manifest.name = Coloverate', manifest.name);
    check(manifest.short_name === 'Coloverate', 'manifest.short_name = Coloverate', manifest.short_name);
    check(manifest.display === 'standalone', 'manifest.display = standalone', manifest.display);
    check(manifest.start_url === '/', 'manifest.start_url = /', manifest.start_url);
    const sizes = (manifest.icons || []).map((i) => i.sizes);
    check(sizes.includes('192x192'), 'manifest punya ikon 192x192', sizes.join(', '));
    check(sizes.includes('512x512'), 'manifest.punya ikon 512x512', sizes.join(', '));
    check((manifest.icons || []).some((i) => (i.purpose || '').includes('maskable')), 'manifest punya ikon maskable');
  }
}

const swPath = mustExist('sw.js');
if (swPath) {
  const sw = readFileSync(swPath, 'utf8');
  check(sw.includes('precacheAndRoute'), 'sw.js memakai precacheAndRoute (Workbox)');
  const precacheCount = (sw.match(/revision:/g) || []).length;
  check(precacheCount >= 10, 'sw.js membawa precache yang substansial', `${precacheCount} entri revision`);
  check(sw.includes('index.html'), 'sw.js menyertakan navigateFallback index.html');
}

mustExist('registerSW.js');
mustExist('_headers');
mustExist('_redirects');
mustExist('brand/logo.svg');
mustExist('icons/icon-192.png');
mustExist('icons/icon-512.png');
mustExist('icons/apple-touch-icon.png');
mustExist('og-image.png');

const workboxFiles = readdirSync(dist).filter((f) => f.startsWith('workbox-') && f.endsWith('.js'));
check(workboxFiles.length === 1, 'tepat 1 file workbox-* di dist/', workboxFiles.join(', '));

const allDistFiles = walkFiles(dist);
const woffFiles = allDistFiles.filter((f) => f.endsWith('.woff2'));
check(woffFiles.length >= 2, 'font woff2 self-hosted tersedia di dist/', `${woffFiles.length} berkas`);

// Scan dist text files for forbidden legacy brand or external font strings
const forbidden = ['openwedding', 'video-guess-book', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const textExts = ['.html', '.js', '.css', '.webmanifest', '.txt', '.xml'];
const leaks = [];
for (const file of allDistFiles) {
  if (!textExts.some((ext) => file.endsWith(ext))) continue;
  const content = readFileSync(file, 'utf8').toLowerCase();
  for (const term of forbidden) {
    if (content.includes(term)) {
      leaks.push(`${file.replace(dist + '/', '')} -> "${term}"`);
    }
  }
}
check(leaks.length === 0, 'nihil sisa OpenWedding atau Google Fonts di dist/', leaks.join('; '));

if (failures > 0) {
  console.log(`\nPWA audit GAGAL: ${failures} pemeriksaan tidak lolos.`);
  process.exit(1);
}
console.log('\nPWA audit OK: Coloverate siap 100% offline.');
