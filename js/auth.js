// Sesión simulada (solo demo; NO es seguridad real).
import * as store from './store.js';

const SKEY = 'umbral.session';

export function login(username, password) {
  const u = store.users().find(x => x.username === username.trim() && x.password === password);
  if (!u) throw new Error('Usuario o contraseña incorrectos.');
  if (!u.active) throw new Error('Tu usuario está desactivado. Contacta al administrador.');
  sessionStorage.setItem(SKEY, JSON.stringify({ id: u.id, at: Date.now() }));
  return u;
}

export function current() {
  try {
    const s = JSON.parse(sessionStorage.getItem(SKEY));
    const u = s && store.user(s.id);
    return u && u.active ? u : null;
  } catch { return null; }
}

export function logout() { sessionStorage.removeItem(SKEY); location.href = 'login.html'; }

/** Exige un rol; si no, redirige al login. */
export function require(role) {
  const u = current();
  if (!u || (role && u.role !== role)) { location.replace('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop())); throw new Error('redirect'); }
  return u;
}

export const homeFor = u => (u.role === 'admin' ? 'admin.html' : 'asesor.html');
