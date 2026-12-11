import {
  buildSessionCookie,
  createSession,
  ensureAuthBootstrap,
  hashPassword,
  json,
} from '../../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  if (!env?.DB) {
    return json({ ok: false, error: 'Database Cloudflare D1 belum terhubung.' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Format permintaan tidak valid.' }, 400);
  }

  const name = String(body?.name || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');
  const role = body?.role === 'wo' ? 'wo' : 'couple';

  if (!name || !email || !email.includes('@')) {
    return json({ ok: false, error: 'Nama dan email yang valid wajib diisi.' }, 400);
  }
  if (password.length < 6) {
    return json({ ok: false, error: 'Kata sandi minimal 6 karakter.' }, 400);
  }

  await ensureAuthBootstrap(env.DB);

  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (existing) {
    return json({ ok: false, error: 'Email sudah terdaftar. Silakan masuk.' }, 409);
  }

  const id = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const { salt, hash } = await hashPassword(password);

  await env.DB.prepare(
    'INSERT INTO users (id, email, name, role, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(id, email, name, role, hash, salt, Date.now())
    .run();

  const { token } = await createSession(env.DB, id);

  return json(
    {
      ok: true,
      user: { id, email, name, role },
    },
    201,
    { 'Set-Cookie': buildSessionCookie(token) },
  );
}
