// Vista del cliente: listado premium, filtros, recorridos destacados y mapa.
import * as store from './store.js';
import { html, render, $, $$, formatPrice, fmtArea, esc } from './dom.js';
import { icon } from './icons.js';
import { TYPES, OPS, CITIES, typeById, opById } from './catalog.js';
import { initMedia, img, hydrate, loadLeaflet } from './media.js';
import { mountHeader, footerTpl, toast } from './ui.js';
import { cardTpl, hasTour, has360 } from './cards.js';

const USD_PEN = 3.75;
const toUSD = it => (it.currency === 'USD' ? it.price : it.price / USD_PEN) || 0;
const F = { q: '', type: '', city: '', op: '', maxUSD: '', only360: false, sort: 'featured', view: 'grid' };
let ALL = [];
let map, markers;

async function main() {
  mountHeader($('#hdr'));
  render($('#ftr'), footerTpl());
  try { await Promise.all([store.load(), initMedia()]); }
  catch (e) { render($('#list'), html`<div class="empty">${e.message}</div>`); return; }
  ALL = store.items({ activeOnly: true });
  heroSearch();
  stats();
  tours();
  filterBar();
  if (location.hash === '#mapa') { setView('map'); setTimeout(() => $('#explorar').scrollIntoView(), 60); }
  apply();
  $$('.nav [data-view="map"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); setView('map'); $('#explorar').scrollIntoView(); }));
}

// ---------- Hero ----------
function options(list, label, sel = '') {
  return html`<option value="">${label}</option>${list.map(o => html`<option value="${o.id}" ${o.id === sel ? 'selected' : ''}>${o.label || o.id}</option>`)}`;
}

function heroSearch() {
  const f = $('#heroSearch');
  render(f.type, options(TYPES, 'Todos los tipos'));
  render(f.city, options(CITIES, 'Todas las ciudades'));
  let op = '';
  f.querySelector('.ops').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    op = b.dataset.op;
    $$('.ops button', f).forEach(x => x.classList.toggle('on', x === b));
  });
  f.addEventListener('submit', e => {
    e.preventDefault();
    Object.assign(F, { q: f.q.value.trim(), type: f.type.value, city: f.city.value, op });
    filterBar(); apply();
    $('#explorar').scrollIntoView({ behavior: 'smooth' });
  });
}

function stats() {
  const n = ALL.length, tours = ALL.filter(hasTour).length, cities = new Set(ALL.map(i => i.city)).size;
  render($('#stats'), html`
    <div><b data-count="${n}">0</b><span>Espacios</span></div>
    <div><b data-count="${cities}">0</b><span>Ciudades</span></div>
    <div><b data-count="${ALL.filter(has360).length}">0</b><span>Con vista 360°</span></div>
    <div><b data-count="${tours}">0</b><span>Recorridos</span></div>`);
  const delay = document.documentElement.classList.contains('intro-on') ? 1500 : 300;
  setTimeout(() => $$('[data-count]').forEach(el => {
    const end = +el.dataset.count, t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 1100); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), delay);
}

// ---------- Recorridos destacados ----------
function tours() {
  const list = ALL.filter(hasTour);
  const sec = $('#recorridos');
  if (!list.length) { sec.hidden = true; return; }
  render($('#tours'), list.map((it, i) => {
    const t = store.tour(it.media.tourId);
    const drone = t.points.filter(p => p.kind === 'drone').length;
    return html`<a class="tour-card" href="detalle.html?id=${it.id}#recorrido" style="--i:${i}">
      ${img(it.media.cover, { type: it.type, alt: it.title, label: it.title })}
      <div class="top"><span class="live">Recorrido 360°</span><span class="badge badge-${it.op}">${opById(it.op).label}</span></div>
      <div class="inner">
        <span class="card-type" style="color:inherit;opacity:.8">${typeById(it.type).label} · ${it.city}</span>
        <h3 class="display">${it.title}</h3>
        <div class="row"><span class="price">${formatPrice(it)}</span>
          <span>${icon('pin')} ${it.district}</span><span>${icon('area')} ${fmtArea(it.area)}</span></div>
        <div class="row"><span>${icon('tour')} ${t.points.length} puntos</span>${drone ? html`<span>${icon('drone')} ${drone} tomas de dron</span>` : ''}<span>${icon('plan')} ${t.map.imageLabel || 'Plano'}</span></div>
        <span class="btn btn-primary cta">Iniciar recorrido ${icon('right')}</span>
      </div></a>`;
  }));
  hydrate($('#tours'));
}

// ---------- Filtros ----------
function filterBar() {
  const el = $('#filters');
  render(el, html`
    <label class="search">${icon('search')}<input class="input" id="fq" placeholder="Buscar por nombre o distrito" value="${F.q}" aria-label="Buscar"></label>
    <select class="input" id="ftype" aria-label="Tipo">${options(TYPES, 'Tipo', F.type)}</select>
    <select class="input" id="fcity" aria-label="Ciudad">${options(CITIES, 'Ciudad', F.city)}</select>
    <div class="chips" role="group" aria-label="Operación">${[{ id: '', label: 'Todas' }, ...OPS].map(o => html`<button class="chip ${F.op === o.id ? 'on' : ''}" data-op="${o.id}">${o.label}</button>`)}</div>
    <input class="input num" id="fmax" type="number" min="0" step="1000" placeholder="Precio máx. US$" value="${F.maxUSD}" aria-label="Precio máximo en dólares">
    <button class="chip ${F.only360 ? 'on' : ''}" id="f360">${icon('p360')} Solo 360°</button>
    <span class="spacer"></span>
    <select class="input" id="fsort" aria-label="Ordenar">
      ${[['featured', 'Destacados'], ['recent', 'Más recientes'], ['priceAsc', 'Precio: menor a mayor'], ['priceDesc', 'Precio: mayor a menor'], ['area', 'Mayor área']].map(([v, l]) => html`<option value="${v}" ${F.sort === v ? 'selected' : ''}>${l}</option>`)}
    </select>
    <div class="seg" role="group" aria-label="Vista">
      <button data-view="grid" class="${F.view === 'grid' ? 'on' : ''}" aria-label="Cuadrícula">${icon('grid')}</button>
      <button data-view="map" class="${F.view === 'map' ? 'on' : ''}" aria-label="Mapa">${icon('map')}</button>
    </div>`);
  const upd = () => { Object.assign(F, { q: $('#fq').value.trim(), type: $('#ftype').value, city: $('#fcity').value, maxUSD: $('#fmax').value, sort: $('#fsort').value }); apply(); };
  let t; $('#fq').addEventListener('input', () => { clearTimeout(t); t = setTimeout(upd, 200); });
  ['#ftype', '#fcity', '#fsort', '#fmax'].forEach(s => $(s).addEventListener('change', upd));
  el.addEventListener('click', e => {
    const op = e.target.closest('[data-op]');
    if (op) { F.op = op.dataset.op; $$('[data-op]', el).forEach(x => x.classList.toggle('on', x === op)); apply(); }
    if (e.target.closest('#f360')) { F.only360 = !F.only360; $('#f360').classList.toggle('on', F.only360); apply(); }
    const v = e.target.closest('.seg [data-view]');
    if (v) setView(v.dataset.view);
  });
}

function filtered() {
  const q = F.q.toLowerCase();
  let r = ALL.filter(i =>
    (!q || `${i.title} ${i.district} ${i.city} ${typeById(i.type).label}`.toLowerCase().includes(q)) &&
    (!F.type || i.type === F.type) && (!F.city || i.city === F.city) && (!F.op || i.op === F.op) &&
    (!F.maxUSD || toUSD(i) <= +F.maxUSD) && (!F.only360 || has360(i)));
  const by = {
    featured: (a, b) => (hasTour(b) - hasTour(a)) || ((b.featured ? 1 : 0) - (a.featured ? 1 : 0)) || String(b.createdAt).localeCompare(a.createdAt),
    recent: (a, b) => String(b.createdAt).localeCompare(a.createdAt),
    priceAsc: (a, b) => toUSD(a) - toUSD(b), priceDesc: (a, b) => toUSD(b) - toUSD(a),
    area: (a, b) => (b.area || 0) - (a.area || 0),
  };
  return r.sort(by[F.sort] || by.featured);
}

let renders = 0;
function apply() {
  const r = filtered();
  $('#count').textContent = `${r.length} ${r.length === 1 ? 'espacio encontrado' : 'espacios encontrados'}`;
  if (renders++ > 0) $('#list').classList.remove('first');
  if (F.view === 'map') return drawMap(r);
  render($('#list'), r.length ? r.map(cardTpl) : html`<div class="empty">No encontramos espacios con esos filtros. Prueba quitando alguno.</div>`);
  hydrate($('#list'));
}

// ---------- Mapa ----------
function setView(v) {
  F.view = v;
  $$('.seg [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v));
  $('#list').hidden = v === 'map';
  $('#mapView').hidden = v !== 'map';
  apply();
}

async function drawMap(r) {
  try { await loadLeaflet(); } catch { toast('No se pudo cargar el mapa.', 'err'); return; }
  const L = window.L;
  if (!map) {
    map = L.map('mapView', { scrollWheelZoom: false }).setView([-13.5, -74.5], 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map);
    markers = L.layerGroup().addTo(map);
  }
  markers.clearLayers();
  const pts = [];
  r.filter(i => i.lat && i.lng).forEach(it => {
    const short = formatPrice(it).replace(/\s?\/mes|·.*$/g, '').replace(/\.00$/, '');
    const mk = L.marker([it.lat, it.lng], { icon: L.divIcon({ className: '', html: `<span class="pin ${esc(it.op)}">${esc(short)}</span>`, iconSize: [0, 0] }) });
    mk.bindPopup(`<a class="map-pop" href="detalle.html?id=${esc(it.id)}">${img(it.media.cover, { type: it.type, small: true, alt: it.title })}<div><b>${esc(it.title)}</b>${esc(formatPrice(it))} · ${esc(it.district)}</div></a>`);
    markers.addLayer(mk); pts.push([it.lat, it.lng]);
  });
  setTimeout(() => { map.invalidateSize(); if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 14 }); }, 50);
}

main();
