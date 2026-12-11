import {
  buildSessionCookie,
  createSession,
  ensureAuthBootstrap,
  json,
  verifyPassword,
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

  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');

  if (!email || !password) {
    return json({ ok: false, error: 'Email dan kata sandi wajib diisi.' }, 400);
  }

  await ensureAuthBootstrap(env.DB);

  const user = await env.DB.prepare(
    'SELECT id, email, name, role, password_hash, password_salt FROM users WHERE email = ?',
  )
    .bind(email)
    .first();

  if (!user) {
    return json({ ok: false, error: 'Email atau kata sandi salah.' }, 401);
  }

  const valid = await verifyPassword(password, user.password_salt, user.password_hash);
  if (!valid) {
    return json({ ok: false, error: 'Email atau kata sandi salah.' }, 401);
  }

  const { token } = await createSession(env.DB, user.id);

  return json(
    {
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    },
    200,
    { 'Set-Cookie': buildSessionCookie(token) },
  );
}
