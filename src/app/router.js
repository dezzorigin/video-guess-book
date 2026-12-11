/**
 * Coloverate Route Resolver
 * Supports path routing (/, /login, /booth, /call/:sessionId, /studio, /admin) and subdomain isolation.
 */

export function resolveRoute(loc = window.location) {
  const host = (loc.hostname || '').toLowerCase();
  if (host.startsWith('booth.')) return 'booth';
  if (host.startsWith('studio.') || host.startsWith('admin.')) return 'studio';

  const path = (loc.pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/login' || path.startsWith('/login/')) return 'login';
  if (path === '/call' || path.startsWith('/call/')) return 'call';
  if (path === '/booth' || path.startsWith('/booth/')) return 'booth';
  if (path === '/studio' || path.startsWith('/studio/') || path === '/admin' || path.startsWith('/admin/')) {
    return 'studio';
  }
  return 'landing';
}

export function getCallSessionId(loc = window.location) {
  const parts = (loc.pathname || '').split('/').filter(Boolean);
  if (parts[0]?.toLowerCase() === 'call' && parts[1]) {
    return parts[1].trim().toUpperCase();
  }
  return '';
}

export function navigateTo(path) {
  const target = path.startsWith('/') ? path : `/${path}`;
  if (window.location.pathname === target) return;
  window.history.pushState({}, '', target);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
