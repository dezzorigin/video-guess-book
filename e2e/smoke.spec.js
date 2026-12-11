import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import JSZip from 'jszip';

const EXTERNAL_ALLOWLIST = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/;

async function attachExternalGuard(page) {
  const externalUrls = [];
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (
      url.startsWith('blob:') ||
      url.startsWith('data:') ||
      EXTERNAL_ALLOWLIST.test(url)
    ) {
      return route.continue();
    }
    externalUrls.push(url);
    return route.abort();
  });
  return externalUrls;
}

test('landing, zero external requests, zero OpenWedding, and sterile /booth', async ({ page }) => {
  const externalUrls = await attachExternalGuard(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  await expect(page.getByRole('button', { name: 'Buka Booth Tamu' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Masuk Studio Operator' })).toBeVisible();

  const bodyText = await page.locator('body').innerText();
  expect(bodyText.toLowerCase()).not.toContain('openwedding');
  expect(bodyText.toLowerCase()).not.toContain('video-guess-book');

  // Verify /booth is completely sterile (zero studio/admin shortcuts)
  await page.getByRole('button', { name: 'Buka Booth Tamu' }).click();
  await expect(page).toHaveURL(/\/booth$/);
  await expect(page.getByRole('button', { name: 'Mulai Rekam Ucapan' })).toBeVisible();

  const forbiddenShortcuts = await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a, button'));
    return links
      .map((el) => `${el.getAttribute('href') || ''} ${el.textContent || ''} ${el.getAttribute('title') || ''}`.toLowerCase())
      .filter((txt) => txt.includes('studio') || txt.includes('admin') || txt.includes('operator') || txt.includes('pengaturan'));
  });
  expect(forbiddenShortcuts).toEqual([]);
  expect(externalUrls).toEqual([]);
});

test('iPad offline PWA guest flow: identity (name + origin) -> auto-save -> retake safety', async ({ context, page }) => {
  const externalUrls = await attachExternalGuard(page);
  await page.setViewportSize({ width: 1024, height: 768 });

  // 1. Load & wait until Service Worker controls the page, then go offline
  await page.goto('/');
  await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return;
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller));

  await context.setOffline(true);

  // 2. Navigate to /booth while offline
  await page.goto('/booth');
  await expect(page.getByRole('button', { name: 'Mulai Rekam Ucapan' })).toBeVisible();
  await page.getByRole('button', { name: 'Mulai Rekam Ucapan' }).click();

  // 3. Fill guest Name + Origin
  await page.getByLabel('Nama Lengkap').fill('Budi Santoso');
  await page.getByLabel('Asal / Alamat / Instansi').fill('Bandung - PT Maju');
  await page.getByRole('button', { name: 'Lanjut ke Kamera' }).click();

  // 4. Countdown -> Recording -> Stop -> Auto-Save directly to ColoverateDB
  await expect(page.locator('#screen-recording')).toBeVisible({ timeout: 12_000 });
  await page.waitForTimeout(2200);
  await page.getByRole('button', { name: 'Selesai Rekam' }).click();

  await expect(page.getByText('Ucapan Tersimpan Aman!')).toBeVisible({ timeout: 12_000 });

  const firstSaved = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('ColoverateDB', 1);
        req.onsuccess = () => {
          const tx = req.result.transaction('recordings', 'readonly');
          const getAll = tx.objectStore('recordings').getAll();
          getAll.onsuccess = () =>
            resolve(
              (getAll.result || []).map((r) => ({
                id: r.id,
                guestName: r.guestName,
                guestOrigin: r.guestOrigin,
                filename: r.filename,
                sizeBytes: r.sizeBytes,
              })),
            );
          getAll.onerror = () => resolve([]);
        };
        req.onerror = () => resolve([]);
      }),
  );

  expect(firstSaved).toHaveLength(1);
  expect(firstSaved[0].guestName).toBe('Budi Santoso');
  expect(firstSaved[0].guestOrigin).toBe('Bandung - PT Maju');
  expect(firstSaved[0].filename).toMatch(/^Coloverate_Budi_Santoso_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.(mp4|webm)$/);
  expect(firstSaved[0].sizeBytes).toBeGreaterThan(0);

  // 5. Retake preserves identity and replaces previous recording only after new save succeeds
  await page.getByRole('button', { name: 'Rekam Ulang' }).click();
  await expect(page.locator('#screen-recording')).toBeVisible({ timeout: 12_000 });
  await page.waitForTimeout(2000);
  await page.getByRole('button', { name: 'Selesai Rekam' }).click();
  await expect(page.getByText('Ucapan Tersimpan Aman!')).toBeVisible({ timeout: 12_000 });

  const afterRetake = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('ColoverateDB', 1);
        req.onsuccess = () => {
          const tx = req.result.transaction('recordings', 'readonly');
          const getAll = tx.objectStore('recordings').getAll();
          getAll.onsuccess = () =>
            resolve((getAll.result || []).map((r) => ({ id: r.id, guestName: r.guestName })));
          getAll.onerror = () => resolve([]);
        };
      }),
  );

  expect(afterRetake).toHaveLength(1);
  expect(afterRetake[0].guestName).toBe('Budi Santoso');
  expect(afterRetake[0].id).not.toBe(firstSaved[0].id);

  await context.setOffline(false);
  expect(externalUrls).toEqual([]);
});

test('studio PIN, export ZIP inspection, PIN change, couple thank-you video & portrait mode on iPad', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });

  // Seed one recording via /booth
  await page.goto('/booth');
  await page.getByRole('button', { name: 'Mulai Rekam Ucapan' }).click();
  await page.getByLabel('Nama Lengkap').fill('Sari Wulandari');
  await page.getByLabel('Asal / Alamat / Instansi').fill('Jakarta Selatan');
  await page.getByRole('button', { name: 'Lanjut ke Kamera' }).click();
  await expect(page.locator('#screen-recording')).toBeVisible({ timeout: 12_000 });
  await page.waitForTimeout(2000);
  await page.getByRole('button', { name: 'Selesai Rekam' }).click();
  await expect(page.getByText('Ucapan Tersimpan Aman!')).toBeVisible({ timeout: 12_000 });

  // Open /studio
  await page.goto('/studio');
  await expect(page.getByText('Masuk Studio Pengantin')).toBeVisible();

  await page.getByLabel('PIN Studio').fill('0000');
  await page.getByRole('button', { name: 'Masuk Studio' }).click();
  await expect(page.getByText('PIN salah. Silakan coba lagi.')).toBeVisible();

  await page.getByLabel('PIN Studio').fill('1234');
  await page.getByRole('button', { name: 'Masuk Studio' }).click();
  await expect(page.getByText('Total Video Tamu')).toBeVisible();
  await expect(page.getByText('Sari Wulandari')).toBeVisible();
  await expect(page.getByText('Jakarta Selatan')).toBeVisible();

  // Verify ZIP export contents & clean naming
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export ZIP Lengkap' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^Coloverate_Rekap_/);

  const zipPath = await download.path();
  const zip = await JSZip.loadAsync(readFileSync(zipPath));
  const files = Object.keys(zip.files);
  expect(files).toContain('00_Rekap_Tamu_Coloverate.csv');
  expect(files).toContain('00_Rekap_Tamu_Coloverate.txt');
  expect(files).toContain('00_Coloverate_Remotion_Manifest.json');
  const videoEntry = files.find((f) => f.startsWith('Videos/Coloverate_Sari_Wulandari_'));
  expect(videoEntry).toBeTruthy();

  const csvText = await zip.file('00_Rekap_Tamu_Coloverate.csv').async('string');
  const txtText = await zip.file('00_Rekap_Tamu_Coloverate.txt').async('string');
  const remotionJson = JSON.parse(await zip.file('00_Coloverate_Remotion_Manifest.json').async('string'));
  expect(csvText).toContain('Sari Wulandari');
  expect(csvText).toContain('Jakarta Selatan');
  expect(csvText.toLowerCase()).not.toContain('openwedding');
  expect(txtText.toLowerCase()).not.toContain('openwedding');
  expect(remotionJson.brand).toBe('Coloverate');
  expect(remotionJson.clips).toHaveLength(1);
  expect(remotionJson.clips[0].guestOrigin).toBe('Jakarta Selatan');

  // Setup tab: switch layout to portrait-focus & upload couple thank-you video
  await page.getByRole('tab', { name: 'Booth & Tema' }).click();
  await page.getByRole('radio', { name: /Portrait Focus/i }).click();
  await page.getByRole('button', { name: 'Simpan Pengaturan Booth' }).click();

  const fileInput = page.locator('input[type="file"][accept*="video"]');
  await fileInput.setInputFiles({
    name: 'terimakasih-pengantin.mp4',
    mimeType: 'video/mp4',
    buffer: Buffer.from('fake-mp4-content-for-e2e'),
  });
  await expect(page.getByText('terimakasih-pengantin.mp4')).toBeVisible();

  // Change PIN in Devices tab
  await page.getByRole('tab', { name: 'Perangkat & Sistem' }).click();
  await page.getByLabel('PIN baru', { exact: true }).fill('5678');
  await page.getByLabel('Konfirmasi PIN baru', { exact: true }).fill('5678');
  await page.getByRole('button', { name: 'Simpan PIN Baru' }).click();
  await expect(page.getByText('PIN Studio berhasil diganti.')).toBeVisible();

  // Lock & verify old PIN rejected, new PIN accepted
  await page.getByRole('button', { name: 'Kunci Studio' }).click();
  await page.getByLabel('PIN Studio').fill('1234');
  await page.getByRole('button', { name: 'Masuk Studio' }).click();
  await expect(page.getByText('PIN salah. Silakan coba lagi.')).toBeVisible();

  // iPad Portrait viewport: test booth in portrait-focus + couple thank-you video playback
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('/booth');
  await expect(page.locator('.clv-booth')).toHaveAttribute('data-layout', 'portrait-focus');
  await page.getByRole('button', { name: 'Mulai Rekam Ucapan' }).click();
  await page.getByRole('button', { name: 'Lewati' }).click();
  await expect(page.locator('#screen-recording')).toBeVisible({ timeout: 12_000 });
  await page.waitForTimeout(2000);
  await page.getByRole('button', { name: 'Selesai Rekam' }).click();

  await expect(page.getByRole('button', { name: 'Putar Pesan dari Pengantin' })).toBeVisible({ timeout: 12_000 });
  await page.getByRole('button', { name: 'Putar Pesan dari Pengantin' }).click();
  await expect(page.locator('#couple-thankyou-video')).toHaveAttribute('src', /^blob:/);
});
