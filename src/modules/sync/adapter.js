/**
 * Coloverate Cloud Sync Adapter Contract
 * Offline event execution runs with NoopSyncAdapter ('local').
 * Post-event or SaaS deployment can swap in Cloudflare R2 + D1 adapter without touching UI.
 */

export const SYNC_STATUS = {
  LOCAL: 'local',
  QUEUED: 'queued',
  SYNCED: 'synced',
};

export function createNoopSyncAdapter() {
  return {
    getMode() {
      return 'offline-local';
    },
    async enqueueRecording(recordingId) {
      return { queued: false, recordingId, reason: 'Offline-first mode active' };
    },
    async syncPending() {
      return { syncedCount: 0, failedCount: 0 };
    },
    async getPendingCount() {
      return 0;
    },
  };
}
