// Gestión de medios: marcadores, manifest de assets, IndexedDB para subidas y carga diferida de librerías.
import { esc, raw, uid } from './dom.js';
import { typeById } from './catalog.js';

let manifest = null; // { files: { "assets/x.jpg": { sm: true, w, h } } }

export async function initMedia() {
  try {
    const r = await fetch('assets/manifest.json', { cache: 'no-cache' });
    if (r.ok) manifest = await r.json();
  } catch { /* sin manifest: se usa la cadena onerror */ }
}

const isLocalAsset = s => /^assets\//.test(s || '');
// El manifest (generado por scripts/optimizar-imagenes.ps1) solo acelera: si un archivo no figura, igual se intenta cargar.
const known = s => !!s;
const hasSm = s => manifest && manifest.files[s] && manifest.files[s].sm;
const smOf = s => s.replace(/\.(jpe?g|png)$/i, '-sm.jpg');

// ---------- Marcadores SVG por tipo ----------
const HUES = { terreno: 95, departamento: 215, minidepartamento: 190, casa: 25, garage: 260, cochera: 280, salon: 330, local: 40, oficina: 200, deposito: 160 };
const ICONS = {
  terreno: 'M30 70 55 38l14 18 10-12 21 26z', departamento: 'M40 78V30h26v48M66 46h14v32M46 40h6M46 50h6M46 60h6',
  minidepartamento: 'M42 78V30h36v48M70 56h.1', casa: 'm30 52 30-22 30 22M36 48v30h48V48', garage: 'M30 78V46l30-16 30 16v32M40 78V56h40v22M40 64h40M40 71h40',
  cochera: 'M34 64h52M38 64l5-14h34l5 14M34 64v8m52-8v8', salon: 'm60 30 7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z',
  local: 'M32 46h56l-3-14H35zM35 46v32h50V46M54 78V62h12v16', oficina: 'M34 40h52v38H34zM50 40v-8h20v8M34 56h52',
  deposito: 'm60 28 28 14v28L60 84 32 70V42zM32 42l28 14 28-14M60 56v28',
};
const phCache = new Map();
export function placeholder(type = 'departamento', label = '') {
  const key = type + '|' + label;
  if (phCache.has(key)) return phCache.get(key);
  const h = HUES[type] ?? 210;
  const t = typeById(type).label;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},28%,22%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},32%,9%)"/></linearGradient>
<pattern id="p" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8 8 0" stroke="hsla(${h},40%,80%,.06)" stroke-width="1"/></pattern></defs>
<rect width="160" height="100" fill="url(#g)"/><rect width="160" height="100" fill="url(#p)"/>
<g transform="translate(20,-4)" fill="none" stroke="hsla(${h},45%,82%,.55)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[type] || ICONS.departamento}"/></g></svg>`;
  const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  phCache.set(key, uri);
  return uri;
}

// ---------- <img> con cadena de respaldo ----------
window.__imgErr = el => {
  const fb = (el.dataset.fb || '').split('|').filter(Boolean);
  const next = fb.shift();
  el.dataset.fb = fb.join('|');
  el.src = next || el.dataset.ph;
  if (!next) { el.onerror = null; el.classList.add('is-ph'); }
};

/** Devuelve HTML seguro para un <img>. opts: alt, cls, type, label, small, eager, attrs */
export function img(src, opts = {}) {
  const ph = placeholder(opts.type, opts.label);
  let first = src, fb = [];
  if (!src || !known(src)) first = ph;
  else if (src.startsWith('idb:')) first = ph;
  else if (opts.small && isLocalAsset(src) && manifest && hasSm(src)) { first = smOf(src); fb = [src]; }
  const loading = opts.eager ? 'eager" fetchpriority="high' : 'lazy';
  return raw(`<img class="${esc(opts.cls || '')}${first === ph ? ' is-ph' : ''}" src="${esc(first)}" alt="${esc(opts.alt || '')}" loading="${loading}" decoding="async"
    data-ph="${esc(ph)}" data-fb="${esc(fb.join('|'))}"${src && src.startsWith('idb:') ? ` data-idb="${esc(src)}"` : ''} onerror="__imgErr(this)" ${opts.attrs || ''}>`);
}

/** Resuelve <img data-idb> dentro de root. */
export async function hydrate(root = document) {
  for (const el of root.querySelectorAll('img[data-idb]')) {
    const url = await resolveSrc(el.dataset.idb);
    if (url) { el.src = url; el.classList.remove('is-ph'); }
    el.removeAttribute('data-idb');
  }
}

// ---------- IndexedDB para archivos subidos por el asesor ----------
let dbp;
const db = () => dbp ||= new Promise((res, rej) => {
  const r = indexedDB.open('umbral-media', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('files');
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('files', mode); const q = fn(t.objectStore('files')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };

export async function putFile(blob) { const id = 'idb:' + uid('f'); await tx('readwrite', s => s.put(blob, id)); return id; }
export async function clearFiles() { await tx('readwrite', s => s.clear()); }
const urlCache = new Map();
export async function resolveSrc(ref) {
  if (!ref) return null;
  if (!ref.startsWith('idb:')) return known(ref) ? ref : null;
  if (urlCache.has(ref)) return urlCache.get(ref);
  const blob = await tx('readonly', s => s.get(ref));
  const url = blob ? URL.createObjectURL(blob) : null;
  urlCache.set(ref, url);
  return url;
}

/** ¿Existe el archivo? (usa manifest; si no hay, consulta HEAD). */
export async function exists(ref) {
  if (!ref) return false;
  if (ref.startsWith('idb:') || /^(https?:|data:|blob:)/.test(ref)) return true;
  if (manifest && manifest.files[ref]) return true;
  try { return (await fetch(ref, { method: 'HEAD' })).ok; } catch { return false; }
}

/** Reduce una imagen en el navegador antes de guardarla. */
export async function compressImage(file, maxW = 1800, quality = 0.82) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxW / bmp.width);
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(res, 'image/jpeg', quality));
}

// ---------- Carga diferida de librerías ----------
const loaded = new Map();
export function loadScript(src) {
  if (!loaded.has(src)) loaded.set(src, new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); }));
  return loaded.get(src);
}
export function loadCss(href) {
  if (!loaded.has(href)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.append(l); loaded.set(href, Promise.resolve()); }
  return loaded.get(href);
}
export const loadPannellum = () => Promise.all([loadCss('vendor/pannellum/pannellum.css'), loadScript('vendor/pannellum/pannellum.js')]);
export const loadLeaflet = () => Promise.all([loadCss('vendor/leaflet/leaflet.css'), loadScript('vendor/leaflet/leaflet.js')]);

// ---------- Panorama 360 de ejemplo (equirectangular generado en canvas) ----------
const panoCache = new Map();
export function placeholderPano(name, kind = 'ground', file = '') {
  const key = name + kind;
  if (panoCache.has(key)) return panoCache.get(key);
  const W = 2048, H = 1024, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, H / 2);
  sky.addColorStop(0, '#1d3557'); sky.addColorStop(1, kind === 'interior' ? '#e9e4da' : '#a8c5e2');
  x.fillStyle = kind === 'interior' ? '#ece7de' : sky; x.fillRect(0, 0, W, H / 2);
  const g = x.createLinearGradient(0, H / 2, 0, H);
  if (kind === 'interior') { g.addColorStop(0, '#b08a60'); g.addColorStop(1, '#6e5238'); }
  else if (kind === 'drone') { g.addColorStop(0, '#6f8f4e'); g.addColorStop(1, '#3a4f27'); }
  else { g.addColorStop(0, '#7d9a55'); g.addColorStop(1, '#4b6131'); }
  x.fillStyle = g; x.fillRect(0, H / 2, W, H / 2);
  if (kind === 'interior') {
    x.strokeStyle = 'rgba(80,60,40,.35)'; x.lineWidth = 3;
    for (let i = 0; i < 4; i++) { const px = (i + .5) * W / 4; x.beginPath(); x.moveTo(px, H * .18); x.lineTo(px, H * .82); x.stroke(); }
    x.fillStyle = 'rgba(140,190,230,.65)';
    x.fillRect(W * .40, H * .30, W * .2, H * .17);
    x.strokeStyle = 'rgba(30,30,30,.6)'; x.strokeRect(W * .40, H * .30, W * .2, H * .17);
    x.strokeStyle = 'rgba(60,40,20,.25)'; x.lineWidth = 2;
    for (let i = 0; i < 40; i++) { x.beginPath(); x.moveTo(i * W / 40, H / 2); x.lineTo(i * W / 40, H); x.stroke(); }
  } else {
    x.fillStyle = '#4a5a6e';
    x.beginPath(); x.moveTo(0, H / 2);
    for (let px = 0; px <= W; px += 16) {
      const y = H / 2 - 40 - 70 * Math.abs(Math.sin(px / 210)) - 35 * Math.abs(Math.sin(px / 67 + 1));
      x.lineTo(px, kind === 'drone' ? H / 2 - (H / 2 - y) * .4 : y);
    }
    x.lineTo(W, H / 2); x.fill();
    if (kind === 'drone') {
      x.strokeStyle = 'rgba(230,220,180,.35)'; x.lineWidth = 2;
      for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(0, H / 2 + i * 22 + i * i * 2); x.lineTo(W, H / 2 + i * 22 + i * i * 2); x.stroke(); }
      x.strokeStyle = 'rgba(201,169,110,.9)'; x.lineWidth = 5; x.strokeRect(W * .3, H * .86, W * .4, H * .1);
    }
  }
  x.textAlign = 'center';
  const card = ['N', 'E', 'S', 'O'];
  card.forEach((c2, i) => {
    const px = ((0.5 + i * 0.25) % 1) * W;
    x.fillStyle = 'rgba(255,255,255,.85)'; x.font = 'bold 44px Georgia'; x.fillText(c2, px, H / 2 + 70);
  });
  for (let i = 0; i < 3; i++) {
    const px = ((0.5 + i / 3) % 1) * W;
    x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(px - 250, H * .36 - 50, 500, 96);
    x.fillStyle = '#fff'; x.font = '600 40px Georgia'; x.fillText(name, px, H * .36);
    x.font = '20px sans-serif'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText('Vista 360 de ejemplo' + (file ? ' · ' + file.split('/').pop() : ''), px, H * .36 + 32);
  }
  const url = c.toDataURL('image/jpeg', .85);
  panoCache.set(key, url);
  return url;
}
