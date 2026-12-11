/**
 * Coloverate Post-Event Video Compilation Manifest (Remotion Foundation)
 * Included as 00_Coloverate_Remotion_Manifest.json inside ZIP exports so a
 * Remotion render worker can compile all guest greetings automatically after the event.
 */
import { BRAND } from '../../config/brand.js';

export function buildCompilationManifest({ event, recordings = [], thankYouAsset = null }) {
  const ordered = [...recordings].sort((a, b) => (a.recordedAt || 0) - (b.recordedAt || 0));

  return {
    schemaVersion: '1.0',
    brand: BRAND.name,
    canonicalUrl: BRAND.canonicalUrl,
    generatedAt: new Date().toISOString(),
    composition: {
      id: 'ColoverateWeddingWrap',
      fps: 30,
      width: 1920,
      height: 1080,
    },
    event: {
      id: event?.id || 'evt_default',
      title: event?.title || 'Mempelai Pria & Mempelai Wanita',
      subtitle: event?.subtitle || '',
      venue: event?.venue || '',
      theme: event?.theme || 'royal-ivory',
    },
    thankYouVideo: thankYouAsset
      ? {
          filename: thankYouAsset.filename || 'couple_thankyou.mp4',
          mimeType: thankYouAsset.mimeType || 'video/mp4',
          sizeBytes: thankYouAsset.sizeBytes || 0,
        }
      : null,
    clips: ordered.map((rec, index) => ({
      order: index + 1,
      id: rec.id,
      guestName: rec.guestName || 'Tamu Anonim',
      guestOrigin: rec.guestOrigin || '',
      recordedAt: rec.recordedAt,
      dateStamp: rec.dateStamp,
      timeStamp: rec.timeStamp,
      durationSeconds: rec.durationSeconds || 0,
      mimeType: rec.mimeType || 'video/mp4',
      filename: rec.filename,
      relativePath: `Videos/${rec.filename}`,
    })),
  };
}
