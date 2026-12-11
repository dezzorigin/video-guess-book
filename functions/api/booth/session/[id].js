function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function serialize(row) {
  if (!row) return null;
  let phoneIce = [];
  let ipadIce = [];
  try {
    phoneIce = JSON.parse(row.phone_ice || '[]');
  } catch {
    phoneIce = [];
  }
  try {
    ipadIce = JSON.parse(row.ipad_ice || '[]');
  } catch {
    ipadIce = [];
  }

  return {
    id: row.id,
    eventId: row.event_id,
    eventTitle: row.event_title,
    eventVenue: row.event_venue,
    state: row.state,
    guestName: row.guest_name,
    guestOrigin: row.guest_origin,
    frameStyle: row.frame_style,
    theme: row.theme,
    audioMode: row.audio_mode,
    phoneConnected: Boolean(row.phone_connected),
    phoneOffer: row.phone_offer ? JSON.parse(row.phone_offer) : null,
    ipadAnswer: row.ipad_answer ? JSON.parse(row.ipad_answer) : null,
    phoneIce,
    ipadIce,
    updatedAt: row.updated_at,
  };
}

export async function onRequestGet(context) {
  try {
    const db = context.env?.DB;
    if (!db) return json({ ok: false, error: 'Database belum terhubung.' }, 503);

    const id = String(context.params?.id || '').toUpperCase();
    if (!id) return json({ ok: false, error: 'ID sesi tidak valid.' }, 400);

    const row = await db.prepare('SELECT * FROM booth_sessions WHERE id = ?').bind(id).first();
    if (!row) return json({ ok: false, error: 'Sesi booth tidak ditemukan atau sudah berakhir.' }, 404);

    return json({ ok: true, session: serialize(row) });
  } catch (err) {
    return json({ ok: false, error: err?.message || 'Gagal membaca sesi.' }, 500);
  }
}

export async function onRequestPost(context) {
  try {
    const db = context.env?.DB;
    if (!db) return json({ ok: false, error: 'Database belum terhubung.' }, 503);

    const id = String(context.params?.id || '').toUpperCase();
    const row = await db.prepare('SELECT * FROM booth_sessions WHERE id = ?').bind(id).first();
    if (!row) return json({ ok: false, error: 'Sesi tidak ditemukan.' }, 404);

    const body = await context.request.json().catch(() => ({}));
    const now = Date.now();

    // Dynamic partial UPDATE so concurrent signaling / state / field patches never overwrite each other
    const sets = [];
    const values = [];

    if (body.state !== undefined) {
      sets.push('state = ?');
      values.push(String(body.state).slice(0, 30));
    }
    if (body.guestName !== undefined) {
      sets.push('guest_name = ?');
      values.push(String(body.guestName).trim().slice(0, 100));
    }
    if (body.guestOrigin !== undefined) {
      sets.push('guest_origin = ?');
      values.push(String(body.guestOrigin).trim().slice(0, 100));
    }
    if (body.frameStyle !== undefined) {
      sets.push('frame_style = ?');
      values.push(String(body.frameStyle).slice(0, 40));
    }
    if (body.theme !== undefined) {
      sets.push('theme = ?');
      values.push(String(body.theme).slice(0, 40));
    }
    if (body.audioMode !== undefined) {
      sets.push('audio_mode = ?');
      values.push(String(body.audioMode).slice(0, 30));
    }
    if (body.phoneConnected !== undefined) {
      sets.push('phone_connected = ?');
      values.push(body.phoneConnected ? 1 : 0);
    }
    if (body.resetSignals) {
      sets.push('phone_offer = NULL', 'ipad_answer = NULL', "phone_ice = '[]'", "ipad_ice = '[]'");
    } else {
      if (body.phoneOffer !== undefined) {
        sets.push('phone_offer = ?');
        values.push(body.phoneOffer ? JSON.stringify(body.phoneOffer) : null);
      }
      if (body.ipadAnswer !== undefined) {
        sets.push('ipad_answer = ?');
        values.push(body.ipadAnswer ? JSON.stringify(body.ipadAnswer) : null);
      }
      if (body.addPhoneIce) {
        let phoneIceList = [];
        try {
          phoneIceList = JSON.parse(row.phone_ice || '[]');
        } catch {}
        phoneIceList.push(body.addPhoneIce);
        if (phoneIceList.length > 30) phoneIceList = phoneIceList.slice(-30);
        sets.push('phone_ice = ?');
        values.push(JSON.stringify(phoneIceList));
      }
      if (body.addIpadIce) {
        let ipadIceList = [];
        try {
          ipadIceList = JSON.parse(row.ipad_ice || '[]');
        } catch {}
        ipadIceList.push(body.addIpadIce);
        if (ipadIceList.length > 30) ipadIceList = ipadIceList.slice(-30);
        sets.push('ipad_ice = ?');
        values.push(JSON.stringify(ipadIceList));
      }
    }

    sets.push('updated_at = ?');
    values.push(now, id);

    await db
      .prepare(`UPDATE booth_sessions SET ${sets.join(', ')} WHERE id = ?`)
      .bind(...values)
      .run();

    const updated = await db.prepare('SELECT * FROM booth_sessions WHERE id = ?').bind(id).first();
    return json({ ok: true, session: serialize(updated) });
  } catch (err) {
    return json({ ok: false, error: err?.message || 'Gagal memperbarui sesi.' }, 500);
  }
}
