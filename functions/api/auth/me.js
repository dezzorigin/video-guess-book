import { ensureAuthBootstrap, getSessionUser, json } from '../../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  if (!env?.DB) {
    return json({ ok: false, authenticated: false, user: null }, 200);
  }

  await ensureAuthBootstrap(env.DB);
  const user = await getSessionUser(env.DB, request);
  if (!user) {
    return json({ ok: true, authenticated: false, user: null }, 200);
  }

  return json({ ok: true, authenticated: true, user }, 200);
}
