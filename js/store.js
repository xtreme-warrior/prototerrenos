// Persistencia del prototipo: data/seed.json + localStorage.
import { defaultMedia } from './catalog.js';
import { uid } from './dom.js';
import { clearFiles } from './media.js';

const KEY = 'umbral.db.v1';
let db = null;

function normalize(d) {
  d.items.forEach(it => {
    const def = defaultMedia(it);
    it.media = { ...def, ...(it.media || {}) };
    it.features ||= [];
    it.updatedAt ||= it.createdAt;
  });
  d.leads ||= [];
  return d;
}

export async function load() {
  if (db) return db;
  const cached = localStorage.getItem(KEY);
  if (cached) { try { db = JSON.parse(cached); return db; } catch { /* semilla */ } }
  const r = await fetch('data/seed.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('No se pudo cargar data/seed.json. Abre el sitio desde un servidor (XAMPP o GitHub Pages), no con doble clic.');
  db = normalize(await r.json());
  save();
  return db;
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { alert('El almacenamiento del navegador está lleno. Exporta los datos o reinicia la demo.'); throw e; }
}

export async function reset() { localStorage.removeItem(KEY); await clearFiles().catch(() => {}); db = null; return load(); }
export const exportJSON = () => JSON.stringify(db, null, 2);
export function importJSON(text) {
  const d = JSON.parse(text);
  if (!Array.isArray(d.items) || !Array.isArray(d.users)) throw new Error('Formato inválido: faltan "items" o "users".');
  db = normalize(d); save();
}

// ---------- Ítems ----------
export const items = ({ activeOnly = false } = {}) => db.items.filter(i => !activeOnly || i.active);
export const item = id => db.items.find(i => String(i.id) === String(id));

export function saveItem(data, userId) {
  const now = new Date().toISOString();
  if (data.id) {
    const i = db.items.findIndex(x => x.id === data.id);
    db.items[i] = { ...db.items[i], ...data, updatedAt: now, updatedBy: userId };
  } else {
    data.id = Math.max(0, ...db.items.map(i => +i.id || 0)) + 1;
    data.createdAt = now; data.updatedAt = now; data.advisorId ||= userId;
    if (data.active === undefined) data.active = true;
    db.items.unshift(data);
  }
  save();
  return data.id;
}
export function patchItem(id, patch) { Object.assign(item(id), patch, { updatedAt: new Date().toISOString() }); save(); }
export function deleteItem(id) { db.items = db.items.filter(i => i.id !== id); save(); }

// ---------- Recorridos ----------
export const tour = id => db.tours.find(t => t.id === id);
export const tours = () => db.tours;

// ---------- Usuarios ----------
export const users = () => db.users;
export const user = id => db.users.find(u => u.id === id);
export function saveUser(u) {
  if (db.users.some(x => x.username === u.username && x.id !== u.id)) throw new Error('Ese nombre de usuario ya existe.');
  if (u.id) Object.assign(user(u.id), u);
  else db.users.push({ ...u, id: uid('u') });
  save();
}
export function deleteUser(id) { db.users = db.users.filter(u => u.id !== id); save(); }

// ---------- Leads ----------
export const leads = () => db.leads;
export function addLead(l) { db.leads.unshift({ ...l, id: uid('l'), status: 'nuevo', createdAt: new Date().toISOString() }); save(); }
export function patchLead(id, patch) { Object.assign(db.leads.find(l => l.id === id), patch); save(); }
