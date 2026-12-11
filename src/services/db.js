/**
 * ColoverateDB — Offline IndexedDB & Local Config Persistence
 * Stores: events, recordings, assets (thankyou_video:<eventId>, brand_logo)
 */
import { BRAND } from '../config/brand.js';

const STORES = {
  EVENTS: 'events',
  RECORDINGS: 'recordings',
  ASSETS: 'assets',
};

const DEFAULT_CONFIG = {
  operatorPin: BRAND.defaultPin,
  mirrorCamera: true,
  preferredCameraId: null,
  preferredMicId: null,
};

let dbPromise = null;

// Request persistent storage so iPad Safari does not evict guest videos under pressure
if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
  navigator.storage.persist().catch(() => {});
}

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(BRAND.dbName, BRAND.dbVersion);

    req.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORES.EVENTS)) {
        db.createObjectStore(STORES.EVENTS, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.RECORDINGS)) {
        const recStore = db.createObjectStore(STORES.RECORDINGS, { keyPath: 'id' });
        recStore.createIndex('eventId', 'eventId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.ASSETS)) {
        db.createObjectStore(STORES.ASSETS, { keyPath: 'key' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function runTx(storeName, mode, operation) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const request = operation(store);
        if (request) {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        } else {
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error);
        }
      }),
  );
}

export const dbService = {
  loadConfig() {
    try {
      const raw = localStorage.getItem(BRAND.configKey);
      if (raw) {
        return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
      }
    } catch (e) {
      console.warn('[ColoverateDB] loadConfig warning:', e);
    }
    return { ...DEFAULT_CONFIG };
  },

  saveConfig(partial) {
    const merged = { ...this.loadConfig(), ...partial };
    try {
      localStorage.setItem(BRAND.configKey, JSON.stringify(merged));
    } catch (e) {
      console.warn('[ColoverateDB] saveConfig warning:', e);
    }
    return merged;
  },

  getActiveEventId() {
    try {
      return localStorage.getItem(BRAND.activeEventKey) || null;
    } catch {
      return null;
    }
  },

  setActiveEventId(eventId) {
    try {
      localStorage.setItem(BRAND.activeEventKey, eventId);
      return true;
    } catch {
      return false;
    }
  },

  async getAllEvents() {
    try {
      const list = await runTx(STORES.EVENTS, 'readonly', (s) => s.getAll());
      return (list || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } catch (e) {
      console.error('[ColoverateDB] getAllEvents error:', e);
      return [];
    }
  },

  async createEvent({
    ownerId = null,
    ownerRole = 'couple',
    groomName = 'Abdi',
    brideName = 'Wafa',
    subtitle = 'Hari Bahagia Kami',
    eventDate = '',
    venue = 'Sribudaya Hall',
    theme = 'emerald-ivory',
    frameStyle = 'classic-wide',
    boothLayout = 'landscape-split',
    welcomeHeadline = 'Kirimkan Doa & Ucapan Terbaik',
    welcomeSubtext = 'Rekam pesan hangat Anda untuk kedua mempelai. Cukup pindai QR lewat HP atau rekam langsung di layar ini.',
    allowQrPhoneMode = true,
    enableIntroMedia = false,
    enableOutroMedia = true,
    outroMediaType = 'video',
    recordSeconds = 60,
  } = {}) {
    const cleanGroom = groomName.trim() || 'Mempelai Pria';
    const cleanBride = brideName.trim() || 'Mempelai Wanita';
    const now = Date.now();
    const record = {
      id: `evt_${now}`,
      ownerId,
      ownerRole,
      groomName: cleanGroom,
      brideName: cleanBride,
      title: `${cleanGroom} & ${cleanBride}`,
      subtitle: subtitle.trim(),
      eventDate: String(eventDate || '').trim(),
      venue: venue.trim(),
      theme,
      frameStyle,
      boothLayout,
      welcomeHeadline,
      welcomeSubtext,
      allowQrPhoneMode: Boolean(allowQrPhoneMode),
      enableIntroMedia: Boolean(enableIntroMedia),
      enableOutroMedia: Boolean(enableOutroMedia),
      outroMediaType,
      recordSeconds: Number.parseInt(recordSeconds, 10) || 60,
      createdAt: now,
      updatedAt: now,
      status: 'active',
    };

    await runTx(STORES.EVENTS, 'readwrite', (s) => s.add(record));
    this.setActiveEventId(record.id);
    return record;
  },

  async updateEvent(eventId, fields = {}) {
    const existing = await runTx(STORES.EVENTS, 'readonly', (s) => s.get(eventId));
    if (!existing) return null;

    const groomName = fields.groomName !== undefined ? fields.groomName.trim() : existing.groomName;
    const brideName = fields.brideName !== undefined ? fields.brideName.trim() : existing.brideName;
    const title =
      groomName && brideName
        ? `${groomName} & ${brideName}`
        : fields.title || existing.title;

    const updated = {
      ...existing,
      ...fields,
      groomName,
      brideName,
      title,
      recordSeconds:
        fields.recordSeconds !== undefined
          ? Number.parseInt(fields.recordSeconds, 10) || 60
          : existing.recordSeconds,
      updatedAt: Date.now(),
    };

    await runTx(STORES.EVENTS, 'readwrite', (s) => s.put(updated));
    return updated;
  },

  async ensureActiveEvent() {
    const events = await this.getAllEvents();
    if (events.length === 0) {
      return this.createEvent();
    }
    const activeId = this.getActiveEventId();
    const match = events.find((evt) => evt.id === activeId) || events[0];
    if (match && match.id !== activeId) {
      this.setActiveEventId(match.id);
    }
    return match;
  },

  async saveRecording(record) {
    await runTx(STORES.RECORDINGS, 'readwrite', (s) => s.put(record));
    return record;
  },

  async getAllRecordings() {
    try {
      const list = await runTx(STORES.RECORDINGS, 'readonly', (s) => s.getAll());
      return (list || []).sort((a, b) => (b.recordedAt || 0) - (a.recordedAt || 0));
    } catch (e) {
      console.error('[ColoverateDB] getAllRecordings error:', e);
      return [];
    }
  },

  async getRecordingsByEvent(eventId) {
    if (!eventId || eventId === 'all') return this.getAllRecordings();
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORES.RECORDINGS, 'readonly');
        const index = tx.objectStore(STORES.RECORDINGS).index('eventId');
        const req = index.getAll(eventId);
        req.onsuccess = () => {
          const items = req.result || [];
          resolve(items.sort((a, b) => (b.recordedAt || 0) - (a.recordedAt || 0)));
        };
        req.onerror = () => resolve([]);
      });
    } catch (e) {
      console.error('[ColoverateDB] getRecordingsByEvent error:', e);
      return [];
    }
  },

  async deleteRecording(id) {
    try {
      await runTx(STORES.RECORDINGS, 'readwrite', (s) => s.delete(id));
      return true;
    } catch (e) {
      console.error('[ColoverateDB] deleteRecording error:', e);
      return false;
    }
  },

  async deleteRecordings(ids = []) {
    if (!ids.length) return true;
    try {
      await runTx(STORES.RECORDINGS, 'readwrite', (s) => {
        for (const id of ids) {
          s.delete(id);
        }
        return null;
      });
      return true;
    } catch (e) {
      console.error('[ColoverateDB] deleteRecordings error:', e);
      return false;
    }
  },

  async saveAsset(asset) {
    await runTx(STORES.ASSETS, 'readwrite', (s) => s.put(asset));
    return asset;
  },

  async getAsset(key) {
    try {
      return (await runTx(STORES.ASSETS, 'readonly', (s) => s.get(key))) || null;
    } catch {
      return null;
    }
  },

  async deleteAsset(key) {
    try {
      await runTx(STORES.ASSETS, 'readwrite', (s) => s.delete(key));
      return true;
    } catch {
      return false;
    }
  },

  async getStorageStatus() {
    if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
      return { usedMB: 0, availableMB: 0, quotaMB: 0, isPersisted: false };
    }
    try {
      const est = await navigator.storage.estimate();
      const used = est.usage || 0;
      const quota = est.quota || 0;
      const isPersisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
      return {
        usedMB: used / (1024 * 1024),
        availableMB: Math.max(0, quota - used) / (1024 * 1024),
        quotaMB: quota / (1024 * 1024),
        isPersisted,
      };
    } catch {
      return { usedMB: 0, availableMB: 0, quotaMB: 0, isPersisted: false };
    }
  },
};
