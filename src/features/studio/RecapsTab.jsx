import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  FileArchive,
  FileSpreadsheet,
  FileText,
  Film,
  HardDrive,
  Play,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../app/AppContext.jsx';
import { SYNC_STATUS } from '../../modules/sync/adapter.js';
import { dbService } from '../../services/db.js';
import {
  EXPORT_BATCH_SIZE,
  exportService,
  formatDateStamp,
  formatDisplayDateTime,
  sanitizeSlug,
  splitIntoBatches,
} from '../../services/exporter.js';

export function RecapsTab() {
  const { activeEvent, eventsList, thankYouAsset, showToast, showConfirm } = useApp();

  const [recordings, setRecordings] = useState([]);
  const [storage, setStorage] = useState({ usedMB: 0, availableMB: 0, quotaMB: 0, isPersisted: false });
  const [eventFilter, setEventFilter] = useState('active');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedIds, setSelectedIds] = useState(new Set());

  const [isExporting, setIsExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [exportLabel, setExportLabel] = useState('');

  const [previewRec, setPreviewRec] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const loadData = useCallback(async () => {
    const [all, quota] = await Promise.all([
      dbService.getAllRecordings(),
      dbService.getStorageStatus(),
    ]);
    setRecordings(all);
    setStorage(quota);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!previewRec?.blob) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(previewRec.blob);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [previewRec]);

  const filtered = useMemo(() => {
    let list = [...recordings];
    if (eventFilter === 'active' && activeEvent) {
      list = list.filter((r) => r.eventId === activeEvent.id);
    } else if (eventFilter !== 'all' && eventFilter !== 'active') {
      list = list.filter((r) => r.eventId === eventFilter);
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (r) =>
          (r.guestName || '').toLowerCase().includes(q) ||
          (r.guestOrigin || '').toLowerCase().includes(q) ||
          (r.filename || '').toLowerCase().includes(q) ||
          (r.dateStamp || '').toLowerCase().includes(q),
      );
    }

    list.sort((a, b) => {
      if (sortBy === 'oldest') return (a.recordedAt || 0) - (b.recordedAt || 0);
      if (sortBy === 'name') return (a.guestName || '').localeCompare(b.guestName || '');
      return (b.recordedAt || 0) - (a.recordedAt || 0);
    });

    return list;
  }, [recordings, eventFilter, activeEvent, search, sortBy]);

  const totalSizeMB = useMemo(
    () => filtered.reduce((acc, r) => acc + Number.parseFloat(r.sizeMB || 0), 0),
    [filtered],
  );

  const batches = useMemo(() => splitIntoBatches(filtered, EXPORT_BATCH_SIZE), [filtered]);

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length && filtered.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((r) => r.id)));
    }
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runZipExport = async (targetRecordings, batchIndex = null, batchTotal = null) => {
    if (!targetRecordings.length || isExporting) {
      showToast('Belum ada rekaman untuk diexport.', 'info');
      return;
    }

    setIsExporting(true);
    setExportPct(5);
    setExportLabel('Mempersiapkan arsip...');

    try {
      const zipBlob = await exportService.buildExportZip({
        recordings: targetRecordings,
        event: activeEvent,
        thankYouAsset,
        batchIndex,
        batchTotal,
        onProgress: (pct, msg) => {
          setExportPct(pct);
          setExportLabel(msg);
        },
      });

      const eventSlug = sanitizeSlug(activeEvent?.title || 'Event', 'Event');
      const batchSuffix = batchIndex ? `_Batch${batchIndex}dari${batchTotal}` : '';
      const zipName = `Coloverate_Rekap_${eventSlug}_${formatDateStamp(Date.now())}${batchSuffix}.zip`;
      exportService.downloadBlob(zipBlob, zipName);
      showToast(`Arsip ${zipName} berhasil diunduh.`, 'success');
    } catch (err) {
      console.error('[RecapsTab] Export ZIP error:', err);
      showToast('Gagal membuat file ZIP. Coba Export Batch per 15 video.', 'error');
    } finally {
      setIsExporting(false);
      setExportPct(0);
      setExportLabel('');
    }
  };

  const handleExportCSV = () => {
    if (!filtered.length) return;
    const csv = exportService.generateGuestCSV(filtered);
    const slug = sanitizeSlug(activeEvent?.title || 'Event', 'Event');
    exportService.downloadBlob(
      new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
      `Coloverate_Rekap_${slug}_${formatDateStamp(Date.now())}.csv`,
    );
    showToast('Rekap CSV berhasil diunduh.', 'success');
  };

  const handleExportTXT = () => {
    if (!filtered.length) return;
    const txt = exportService.generateGuestTXT(filtered, activeEvent);
    const slug = sanitizeSlug(activeEvent?.title || 'Event', 'Event');
    exportService.downloadBlob(
      new Blob([txt], { type: 'text/plain;charset=utf-8;' }),
      `Coloverate_Rekap_${slug}_${formatDateStamp(Date.now())}.txt`,
    );
    showToast('Rekap TXT berhasil diunduh.', 'success');
  };

  const handleDeleteOne = async (rec) => {
    const ok = await showConfirm(
      'Hapus Rekaman Video?',
      `Video dari "${rec.guestName}" (${rec.sizeMB} MB) akan dihapus permanen dari iPad ini.`,
      'Hapus Permanen',
    );
    if (!ok) return;
    await dbService.deleteRecording(rec.id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(rec.id);
      return next;
    });
    await loadData();
    showToast('Rekaman dihapus.', 'success');
  };

  const handleDeleteSelected = async () => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    const ok = await showConfirm(
      'Hapus Video Terpilih?',
      `${ids.length} rekaman video akan dihapus permanen dari penyimpanan lokal.`,
      'Hapus Semua Terpilih',
    );
    if (!ok) return;
    await dbService.deleteRecordings(ids);
    setSelectedIds(new Set());
    await loadData();
    showToast(`${ids.length} video dihapus.`, 'success');
  };

  const selectedRecords = filtered.filter((r) => selectedIds.has(r.id));

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <section className="clv-kpi-grid" aria-label="Ringkasan Rekapan">
        <div className="clv-card clv-kpi-card">
          <span className="clv-kpi-label">Total Video Tamu</span>
          <span className="clv-kpi-value">{filtered.length}</span>
          <span className="clv-kpi-sub">{activeEvent?.title || 'Acara Aktif'}</span>
        </div>

        <div className="clv-card clv-kpi-card">
          <span className="clv-kpi-label">Total Ukuran Video</span>
          <span className="clv-kpi-value">{totalSizeMB.toFixed(1)} MB</span>
          <span className="clv-kpi-sub">Mode ZIP STORE aman di iPad</span>
        </div>

        <div className="clv-card clv-kpi-card">
          <span className="clv-kpi-label">Status Storage Perangkat</span>
          <span className="clv-kpi-value" style={{ fontSize: '1.35rem' }}>
            {storage.isPersisted ? 'Persisted' : 'Lokal Aktif'}
          </span>
          <span className="clv-kpi-sub">
            Terpakai {storage.usedMB.toFixed(1)} MB • Tersisa {storage.availableMB.toFixed(0)} MB
          </span>
        </div>

        <div className="clv-card clv-kpi-card">
          <span className="clv-kpi-label">Fondasi Sync &amp; Remotion</span>
          <span className="clv-kpi-value" style={{ fontSize: '1.35rem' }}>
            Siap
          </span>
          <span className="clv-kpi-sub">Manifest JSON otomatis di tiap ZIP</span>
        </div>
      </section>

      <section className="clv-card clv-panel" aria-label="Daftar Rekaman Tamu">
        <div className="clv-toolbar">
          <div className="clv-toolbar-group" style={{ flex: 1 }}>
            <div className="clv-search-wrap">
              <Search size={16} />
              <input
                type="search"
                className="clv-input"
                placeholder="Cari nama tamu, asal/instansi, atau tanggal..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Cari rekaman tamu"
              />
            </div>

            <select
              className="clv-select"
              style={{ width: 'auto', minHeight: 44 }}
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              aria-label="Filter acara"
            >
              <option value="active">Acara Aktif</option>
              <option value="all">Semua Acara</option>
              {eventsList.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.title}
                </option>
              ))}
            </select>

            <select
              className="clv-select"
              style={{ width: 'auto', minHeight: 44 }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Urutkan rekaman"
            >
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="name">Nama A–Z</option>
            </select>
          </div>

          <div className="clv-toolbar-group">
            <button
              type="button"
              className="clv-btn clv-btn-gold clv-btn-sm"
              disabled={!filtered.length || isExporting}
              onClick={() => runZipExport(filtered)}
            >
              <FileArchive size={16} />
              <span>Export ZIP Lengkap</span>
            </button>

            {selectedRecords.length > 0 && (
              <button
                type="button"
                className="clv-btn clv-btn-maroon clv-btn-sm"
                disabled={isExporting}
                onClick={() => runZipExport(selectedRecords)}
              >
                <FileArchive size={16} />
                <span>Export Terpilih ({selectedRecords.length})</span>
              </button>
            )}

            <button
              type="button"
              className="clv-btn clv-btn-outline clv-btn-sm"
              disabled={!filtered.length}
              onClick={handleExportCSV}
            >
              <FileSpreadsheet size={15} />
              <span>CSV</span>
            </button>

            <button
              type="button"
              className="clv-btn clv-btn-outline clv-btn-sm"
              disabled={!filtered.length}
              onClick={handleExportTXT}
            >
              <FileText size={15} />
              <span>TXT</span>
            </button>

            {selectedRecords.length > 0 && (
              <button
                type="button"
                className="clv-btn clv-btn-danger clv-btn-sm"
                onClick={handleDeleteSelected}
              >
                <Trash2 size={15} />
                <span>Hapus ({selectedRecords.length})</span>
              </button>
            )}
          </div>
        </div>

        {batches.length > 1 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--c-ink-muted)' }}>
              <HardDrive size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
              Export Aman Per Batch ({EXPORT_BATCH_SIZE} video):
            </span>
            {batches.map((batch, idx) => (
              <button
                key={idx}
                type="button"
                className="clv-btn clv-btn-outline clv-btn-sm"
                disabled={isExporting}
                onClick={() => runZipExport(batch, idx + 1, batches.length)}
              >
                Batch {idx + 1} ({batch.length} video)
              </button>
            ))}
          </div>
        )}

        {isExporting && (
          <div style={{ display: 'grid', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
              <span>{exportLabel}</span>
              <span>{exportPct}%</span>
            </div>
            <div className="clv-progress-bar">
              <div className="clv-progress-fill" style={{ width: `${exportPct}%` }} />
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <div style={{ padding: '42px 20px', textAlign: 'center', color: 'var(--c-ink-muted)' }}>
            <Film size={32} style={{ margin: '0 auto 10px', opacity: 0.6 }} />
            <p style={{ margin: '0 0 4px', fontWeight: 600, color: 'var(--c-ink)' }}>
              Belum ada rekaman video tamu.
            </p>
            <p style={{ margin: 0, fontSize: 14 }}>
              Buka Booth Tamu untuk mulai merekam ucapan. Setiap video otomatis muncul di sini.
            </p>
          </div>
        ) : (
          <div className="clv-table-wrap">
            <table className="clv-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.size === filtered.length && filtered.length > 0}
                      onChange={toggleSelectAll}
                      aria-label="Pilih semua rekaman"
                    />
                  </th>
                  <th>Nama Tamu</th>
                  <th>Asal / Instansi</th>
                  <th>Waktu Rekam</th>
                  <th>Durasi &amp; File</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((rec) => (
                  <tr key={rec.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(rec.id)}
                        onChange={() => toggleOne(rec.id)}
                        aria-label={`Pilih ${rec.guestName}`}
                      />
                    </td>
                    <td>
                      <strong>{rec.guestName || 'Tamu Anonim'}</strong>
                    </td>
                    <td>{rec.guestOrigin || '-'}</td>
                    <td>
                      <span>{formatDisplayDateTime(rec.recordedAt)}</span>
                    </td>
                    <td>
                      <div>{rec.durationSeconds || 0}s • {rec.sizeMB} MB</div>
                      <div className="font-mono" style={{ fontSize: 11, color: 'var(--c-ink-muted)' }}>
                        {rec.filename}
                      </div>
                    </td>
                    <td>
                      <span className="clv-badge clv-badge-ok">
                        {rec.syncStatus === SYNC_STATUS.SYNCED ? 'Synced' : 'Lokal'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="clv-btn clv-btn-outline clv-btn-sm"
                          onClick={() => setPreviewRec(rec)}
                          title="Putar video"
                          aria-label={`Putar ${rec.guestName}`}
                        >
                          <Play size={14} />
                        </button>
                        <button
                          type="button"
                          className="clv-btn clv-btn-outline clv-btn-sm"
                          onClick={() => exportService.downloadBlob(rec.blob, rec.filename)}
                          title="Unduh file video"
                          aria-label={`Unduh ${rec.guestName}`}
                        >
                          <Download size={14} />
                        </button>
                        <button
                          type="button"
                          className="clv-btn clv-btn-outline clv-btn-sm"
                          onClick={() => handleDeleteOne(rec)}
                          title="Hapus video"
                          aria-label={`Hapus ${rec.guestName}`}
                        >
                          <Trash2 size={14} color="var(--c-danger)" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {previewRec && (
        <div className="clv-modal-backdrop" role="dialog" aria-modal="true" aria-label="Pratinjau Video Tamu">
          <div className="clv-modal clv-modal-wide">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <h3 className="font-serif" style={{ margin: 0, fontSize: '1.4rem', color: 'var(--c-maroon)' }}>
                  {previewRec.guestName}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--c-ink-muted)' }}>
                  {previewRec.guestOrigin || 'Tanpa asal'} • {formatDisplayDateTime(previewRec.recordedAt)} • {previewRec.filename}
                </p>
              </div>
              <button
                type="button"
                className="clv-btn clv-btn-outline clv-btn-sm"
                onClick={() => setPreviewRec(null)}
                aria-label="Tutup pratinjau"
              >
                <X size={16} />
              </button>
            </div>

            <div className="clv-couple-player" style={{ margin: 0 }}>
              {previewUrl && <video src={previewUrl} controls autoPlay playsInline />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
