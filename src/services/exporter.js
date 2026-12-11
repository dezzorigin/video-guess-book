/**
 * Coloverate Export & ZIP Bundling Service
 * - Authentic filenames: Coloverate_<NamaTamu>_<YYYY-MM-DD>_<HH-mm-ss>.<mp4|webm>
 * - Preserves authentic blob bytes without fake MP4 wrapping
 * - Uses JSZip STORE compression so iPad Safari exports safely without CPU/RAM spikes
 * - Supports safe batch splitting (15 clips per ZIP)
 */
import JSZip from 'jszip';
import { BRAND } from '../config/brand.js';
import { buildCompilationManifest } from '../modules/compilation/manifest.js';

export const EXPORT_BATCH_SIZE = 15;

function pad2(num) {
  return String(num).padStart(2, '0');
}

export function formatDateStamp(ms = Date.now()) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatTimeStamp(ms = Date.now()) {
  const d = new Date(ms);
  return `${pad2(d.getHours())}-${pad2(d.getMinutes())}-${pad2(d.getSeconds())}`;
}

export function formatDisplayDateTime(ms = Date.now()) {
  const d = new Date(ms);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function sanitizeSlug(input, fallback = 'Tamu_Anonim') {
  const cleaned = (input || '')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .replace(/_+/g, '_')
    .slice(0, 48);
  return cleaned || fallback;
}

export function buildRecordingFilename(guestName, recordedAtMs, extension = 'mp4') {
  const slug = sanitizeSlug(guestName, 'Tamu_Anonim');
  const dateStamp = formatDateStamp(recordedAtMs);
  const timeStamp = formatTimeStamp(recordedAtMs);
  const ext = extension === 'webm' ? 'webm' : 'mp4';
  return `${BRAND.name}_${slug}_${dateStamp}_${timeStamp}.${ext}`;
}

export function splitIntoBatches(recordings = [], batchSize = EXPORT_BATCH_SIZE) {
  const batches = [];
  for (let i = 0; i < recordings.length; i += batchSize) {
    batches.push(recordings.slice(i, i + batchSize));
  }
  return batches;
}

function escapeCsvCell(val) {
  return `"${String(val ?? '').replace(/"/g, '""')}"`;
}

export function generateGuestCSV(recordings = []) {
  const headers = [
    'No',
    'Nama Tamu',
    'Asal / Alamat / Instansi',
    'Tanggal',
    'Jam',
    'Durasi (detik)',
    'Ukuran (MB)',
    'Format',
    'Nama File',
  ];

  const rows = recordings.map((rec, idx) => [
    idx + 1,
    escapeCsvCell(rec.guestName || 'Tamu Anonim'),
    escapeCsvCell(rec.guestOrigin || '-'),
    escapeCsvCell(rec.dateStamp || formatDateStamp(rec.recordedAt)),
    escapeCsvCell((rec.timeStamp || formatTimeStamp(rec.recordedAt)).replace(/-/g, ':')),
    rec.durationSeconds || 0,
    rec.sizeMB || '0.00',
    escapeCsvCell((rec.extension || 'mp4').toUpperCase()),
    escapeCsvCell(rec.filename || ''),
  ].join(','));

  return [headers.join(','), ...rows].join('\n');
}

export function generateGuestTXT(recordings = [], event = null) {
  const totalMB = recordings.reduce((sum, r) => sum + Number.parseFloat(r.sizeMB || 0), 0);
  const lines = [
    '================================================================',
    `  REKAPITULASI VIDEO GUESTBOOK - ${BRAND.name.toUpperCase()}`,
    '================================================================',
    `Acara       : ${event?.title || 'Acara Coloverate'}`,
    `Tanggal     : ${event?.subtitle || '-'}`,
    `Lokasi      : ${event?.venue || '-'}`,
    `Total Tamu  : ${recordings.length} Rekaman`,
    `Total Size  : ${totalMB.toFixed(2)} MB`,
    `Diexport    : ${formatDisplayDateTime(Date.now())}`,
    '----------------------------------------------------------------',
    '',
    'DAFTAR UCAPAN TAMU:',
  ];

  recordings.forEach((rec, idx) => {
    const timeFormatted = (rec.timeStamp || formatTimeStamp(rec.recordedAt)).replace(/-/g, ':');
    const originPart = rec.guestOrigin ? ` (${rec.guestOrigin})` : '';
    lines.push(
      `${idx + 1}. [${rec.dateStamp || formatDateStamp(rec.recordedAt)} ${timeFormatted}] ${rec.guestName || 'Tamu Anonim'}${originPart} - ${rec.durationSeconds || 0}s (${rec.sizeMB || '0.00'} MB)`,
    );
    lines.push(`   File: ${rec.filename}`);
  });

  lines.push('');
  lines.push('================================================================');
  lines.push(`  Disimpan offline via ${BRAND.name} (${BRAND.canonicalUrl})`);
  lines.push('================================================================');

  return lines.join('\n');
}

export const exportService = {
  generateGuestCSV,
  generateGuestTXT,

  async buildExportZip({
    recordings = [],
    event = null,
    thankYouAsset = null,
    batchIndex = null,
    batchTotal = null,
    onProgress = null,
  }) {
    const zip = new JSZip();
    const videosFolder = zip.folder('Videos');

    zip.file('00_Rekap_Tamu_Coloverate.csv', generateGuestCSV(recordings));
    zip.file('00_Rekap_Tamu_Coloverate.txt', generateGuestTXT(recordings, event));

    const manifest = buildCompilationManifest({ event, recordings, thankYouAsset });
    zip.file('00_Coloverate_Remotion_Manifest.json', JSON.stringify(manifest, null, 2));

    if (thankYouAsset?.blob && (!batchIndex || batchIndex === 1)) {
      const tyExt = thankYouAsset.mimeType?.includes('webm') ? 'webm' : 'mp4';
      zip.file(`01_Video_Terima_Kasih_Pengantin.${tyExt}`, thankYouAsset.blob);
    }

    const total = recordings.length;
    for (let i = 0; i < total; i += 1) {
      const rec = recordings[i];
      const targetName = rec.filename || buildRecordingFilename(rec.guestName, rec.recordedAt, rec.extension);
      if (rec.blob) {
        videosFolder.file(targetName, rec.blob);
      }
      if (onProgress) {
        const pct = Math.round(((i + 1) / Math.max(total, 1)) * 60);
        onProgress(pct, `Menyiapkan ${i + 1}/${total}: ${rec.guestName || 'Tamu'}`);
      }
    }

    if (onProgress) {
      const batchNote = batchIndex && batchTotal ? ` (Batch ${batchIndex}/${batchTotal})` : '';
      onProgress(65, `Membundel arsip ZIP${batchNote}...`);
    }

    // STORE mode avoids CPU/memory spikes on iPad Safari when bundling large video blobs
    return zip.generateAsync(
      { type: 'blob', compression: 'STORE' },
      (meta) => {
        if (onProgress) {
          const pct = 65 + Math.round((meta.percent / 100) * 35);
          onProgress(pct, `Membundel ZIP: ${Math.round(meta.percent)}%`);
        }
      },
    );
  },

  downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
};
