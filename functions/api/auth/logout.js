import { buildSessionCookie, ensureAuthBootstrap, json, parseCookies, SESSION_COOKIE } from '../../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  if (env?.DB) {
    await ensureAuthBootstrap(env.DB);
    const cookies = parseCookies(request);
    const token = cookies[SESSION_COOKIE];
    if (token) {
      await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
    }
  }

  return json({ ok: true }, 200, {
    'Set-Cookie': buildSessionCookie('', 0),
  });
}
