function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function ensureTable(db) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS booth_sessions (
        id TEXT PRIMARY KEY,
        event_id TEXT NOT NULL,
        event_title TEXT NOT NULL,
        event_venue TEXT NOT NULL DEFAULT '',
        state TEXT NOT NULL DEFAULT 'waiting',
        guest_name TEXT NOT NULL DEFAULT '',
        guest_origin TEXT NOT NULL DEFAULT '',
        frame_style TEXT NOT NULL DEFAULT 'classic-wide',
        theme TEXT NOT NULL DEFAULT 'emerald-ivory',
        audio_mode TEXT NOT NULL DEFAULT 'pending',
        phone_connected INTEGER NOT NULL DEFAULT 0,
        phone_offer TEXT,
        ipad_answer TEXT,
        phone_ice TEXT NOT NULL DEFAULT '[]',
        ipad_ice TEXT NOT NULL DEFAULT '[]',
        updated_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      )`,
    )
    .run();
}

function makeShortId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export async function onRequestPost(context) {
  try {
    const db = context.env?.DB;
    if (!db) {
      return json({ ok: false, error: 'Database belum terhubung.' }, 503);
    }
    await ensureTable(db);

    const body = await context.request.json().catch(() => ({}));
    const id = makeShortId();
    const now = Date.now();

    const eventId = String(body.eventId || 'evt_default').slice(0, 80);
    const eventTitle = String(body.eventTitle || 'Hari Bahagia').slice(0, 120);
    const eventVenue = String(body.eventVenue || '').slice(0, 120);
    const frameStyle = String(body.frameStyle || 'classic-wide').slice(0, 40);
    const theme = String(body.theme || 'emerald-ivory').slice(0, 40);

    await db
      .prepare(
        `INSERT INTO booth_sessions
          (id, event_id, event_title, event_venue, state, frame_style, theme, updated_at, created_at)
         VALUES (?, ?, ?, ?, 'waiting', ?, ?, ?, ?)`,
      )
      .bind(id, eventId, eventTitle, eventVenue, frameStyle, theme, now, now)
      .run();

    // Prune stale sessions older than 12 hours
    await db
      .prepare('DELETE FROM booth_sessions WHERE updated_at < ?')
      .bind(now - 12 * 60 * 60 * 1000)
      .run()
      .catch(() => {});

    return json({
      ok: true,
      session: {
        id,
        eventId,
        eventTitle,
        eventVenue,
        state: 'waiting',
        frameStyle,
        theme,
        phoneConnected: false,
        updatedAt: now,
      },
    });
  } catch (err) {
    return json({ ok: false, error: err?.message || 'Gagal membuat sesi booth.' }, 500);
  }
}
