// Plantillas seguras: todo valor interpolado se escapa salvo que se marque con raw().
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(String(s));

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);

function fmt(v) {
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(fmt).join('');
  if (v === false || v === null || v === undefined) return '';
  return esc(v);
}

export function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => { out += fmt(v) + strings[i + 1]; });
  return new Raw(out);
}

export function render(el, tpl) { el.innerHTML = fmt(tpl); return el; }

// Solo URLs seguras para href/src provenientes de datos editables.
export function safeUrl(u) {
  const s = String(u ?? '').trim();
  if (/^(https?:|blob:|idb:|data:image\/)/i.test(s)) return s;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return '#';
  return s;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function on(root, event, selector, fn) {
  root.addEventListener(event, e => {
    const t = e.target.closest(selector);
    if (t && root.contains(t)) fn(e, t);
  });
}

export const qs = name => new URLSearchParams(location.search).get(name);

export function formatPrice(item) {
  if (!item.price) return 'Precio a consultar';
  const cur = item.currency === 'USD' ? 'USD' : 'PEN';
  const n = new Intl.NumberFormat('es-PE', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(item.price);
  if (item.op === 'alquiler') return `${n} /mes`;
  if (item.op === 'anticresis' && item.termYears) return `${n} · ${item.termYears} ${item.termYears === 1 ? 'año' : 'años'}`;
  return n;
}

export const fmtArea = m2 => m2 ? `${new Intl.NumberFormat('es-PE').format(m2)} m²` : '';
export const fmtDate = iso => iso ? new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
export const uid = (p = 'id') => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const slugify = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
