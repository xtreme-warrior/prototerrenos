// Ficha del ítem: galería, experiencia (recorrido / 360 / dron / planos), datos, mapa y contacto.
import * as store from './store.js';
import { html, render, $, $$, qs, formatPrice, fmtArea, esc } from './dom.js';
import { icon } from './icons.js';
import { typeById, opById, BRAND } from './catalog.js';
import { initMedia, img, hydrate, loadLeaflet, resolveSrc } from './media.js';
import { mountHeader, footerTpl, toast } from './ui.js';
import { cardTpl } from './cards.js';
import { mountTour, mountPanoList } from './tour.js';

let it, destroyStage = () => {};

async function main() {
  mountHeader($('#hdr'), { solid: true });
  render($('#ftr'), footerTpl());
  await Promise.all([store.load(), initMedia()]);
  it = store.item(qs('id'));
  if (!it || !it.active) {
    render($('#app'), html`<div class="empty" style="margin-top:60px">Este espacio no existe o ya no está disponible. <a class="btn btn-primary" href="index.html" style="margin-left:10px">Ver catálogo</a></div>`);
    return;
  }
  document.title = `${it.title} · ${BRAND.name}`;
  page();
  hydrate($('#app'));
  tabs();
  map();
  contact();
}

const gallery = () => [{ src: it.media.cover, name: it.title }, ...(it.media.gallery || [])].filter(g => g.src);

function page() {
  const m = it.media, adv = store.user(it.advisorId) || {};
  const g = gallery();
  const tour = m.tourId && store.tour(m.tourId);
  const spec = [
    ['area', 'Área total', fmtArea(it.area)], ['area', 'Área construida', fmtArea(it.builtArea)],
    ['bed', 'Dormitorios', it.bedrooms], ['bath', 'Baños', it.bathrooms], ['car', 'Estacionamientos', it.parking],
    ['building', 'Piso', it.floor], ['star', 'Estado', it.state], ['briefcase', 'Operación', opById(it.op).label + (it.termYears ? ` (${it.termYears} años)` : '')],
  ].filter(s => s[2]);
  const similar = store.items({ activeOnly: true }).filter(x => x.id !== it.id && (x.type === it.type || x.city === it.city)).slice(0, 3);

  render($('#app'), html`
    <nav class="crumbs"><a href="index.html">Inicio</a>/<a href="index.html#explorar">${typeById(it.type).label}</a>/<span>${it.city}</span></nav>
    <div class="d-head">
      <div>
        <span class="badge badge-${it.op}">${opById(it.op).label}</span> ${tour ? html`<span class="live" style="margin-left:6px">Recorrido 360°</span>` : ''}
        <h1 class="display">${it.title}</h1>
        <span class="loc">${icon('pin')} ${it.district}, ${it.city} · ${typeById(it.type).label}</span>
      </div>
      <div class="d-price"><span>${it.op === 'alquiler' ? 'Alquiler mensual' : it.op === 'anticresis' ? 'Monto de anticresis' : 'Precio de venta'}</span><b>${formatPrice(it)}</b></div>
    </div>

    <div class="mosaic n${Math.min(g.length, 5)}">
      ${g.slice(0, 5).map((x, i) => html`<button data-lb="${i}" aria-label="Ver foto ${i + 1}">${img(x.src, { type: it.type, alt: x.name || it.title, small: i > 0, eager: i === 0 })}</button>`)}
      <button class="btn btn-ghost btn-sm all" data-lb="0" style="position:absolute">${icon('photo')} Ver ${g.length} fotos</button>
    </div>

    <section class="xp" id="recorrido">
      <div class="tabs" id="tabs" role="tablist">
        ${tour ? html`<button class="tab" data-tab="tour" role="tab">${icon('tour')} Recorrido inmersivo <small>${tour.points.length} puntos</small></button>` : ''}
        ${m.pano?.length ? html`<button class="tab" data-tab="pano" role="tab">${icon('p360')} Fotos 360° <small>${m.pano.length}</small></button>` : ''}
        ${m.drone?.length ? html`<button class="tab" data-tab="drone" role="tab">${icon('drone')} Dron 360° <small>${m.drone.length}</small></button>` : ''}
        ${m.plans?.length ? html`<button class="tab" data-tab="plans" role="tab">${icon('plan')} Planos <small>${m.plans.length}</small></button>` : ''}
        <button class="tab" data-tab="photos" role="tab">${icon('photo')} Fotos <small>${g.length}</small></button>
      </div>
      <div class="stage" id="stage"></div>
    </section>

    <div class="d-body">
      <div>
        <section><h2 class="display">Descripción</h2><p class="desc">${it.description}</p></section>
        <section><h2 class="display">Ficha técnica</h2>
          <div class="sheet">${spec.map(([ic, k, v]) => html`<div><small>${icon(ic)} ${k}</small><b>${v}</b></div>`)}</div></section>
        ${it.features?.length ? html`<section><h2 class="display">Características</h2><div class="feats">${it.features.map(f => html`<span class="chip">${icon('check')} ${f}</span>`)}</div></section>` : ''}
        <section><h2 class="display">Ubicación</h2><div id="dMap"></div><p class="muted" style="margin-top:8px;font-size:.82rem">Ubicación referencial en ${it.district}, ${it.city}.</p></section>
      </div>
      <aside class="contact" id="contact">
        <div class="advisor"><span class="avatar">${(adv.name || 'A').split(' ').map(s => s[0]).join('').slice(0, 2)}</span>
          <div><small>Asesor comercial</small><b>${adv.name || 'Equipo comercial'}</b></div></div>
        <a class="btn btn-wa" id="wa" target="_blank" rel="noopener">${icon('whatsapp')} Escribir por WhatsApp</a>
        <form id="leadForm" class="contact-form" style="display:grid;gap:10px">
          <p class="muted" style="font-size:.85rem">O déjanos tus datos y te contactamos:</p>
          <label class="field"><span>Nombre</span><input class="input" name="name" required autocomplete="name"></label>
          <label class="field"><span>Teléfono</span><input class="input" name="phone" required inputmode="tel" pattern="[0-9 +]{6,}" autocomplete="tel"></label>
          <label class="field"><span>Mensaje</span><textarea class="input" name="message" rows="3">Hola, me interesa «${it.title}». ¿Podemos coordinar una visita?</textarea></label>
          <button class="btn btn-primary">Solicitar información</button>
        </form>
      </aside>
    </div>

    ${similar.length ? html`<section class="similar"><div class="section-head"><h2 class="display" style="font-size:2rem">También te puede interesar</h2></div><div class="grid">${similar.map(cardTpl)}</div></section>` : ''}
  `);

  $('#app').addEventListener('click', e => { const b = e.target.closest('[data-lb]'); if (b) lightbox(g, +b.dataset.lb); });
}

// ---------- Pestañas de experiencia ----------
function tabs() {
  const t = $('#tabs');
  const first = t.querySelector('.tab');
  const open = async btn => {
    $$('.tab', t).forEach(b => b.classList.toggle('on', b === btn));
    destroyStage(); destroyStage = () => {};
    const stage = $('#stage'), m = it.media, k = btn.dataset.tab;
    stage.replaceWith(stage.cloneNode(false)); // limpia listeners previos
    const s = $('#stage');
    if (k === 'tour') destroyStage = await mountTour(s, store.tour(m.tourId));
    else if (k === 'pano') destroyStage = await mountPanoList(s, m.pano, 'pano');
    else if (k === 'drone') destroyStage = await mountPanoList(s, m.drone, 'drone');
    else if (k === 'plans') imageStage(s, m.plans, 'plan');
    else imageStage(s, gallery(), 'photo');
  };
  t.addEventListener('click', e => { const b = e.target.closest('.tab'); if (b && !b.classList.contains('on')) open(b); });
  // Inicia el visor solo cuando la sección entra en pantalla (no penaliza la carga).
  const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); open(first); } }, { rootMargin: '200px' });
  io.observe($('#stage'));
  if (location.hash === '#recorrido') setTimeout(() => $('#recorrido').scrollIntoView({ behavior: 'smooth' }), 150);
}

function imageStage(s, list, ic) {
  render(s, html`<div class="plan-view" style="${ic === 'photo' ? 'background:#0a0a0c' : ''}">${img(list[0]?.src, { type: it.type, alt: list[0]?.name, attrs: 'id="ivImg"' })}</div>
    <div class="stage-bar">${list.map((p, i) => html`<button class="pchip ${i ? '' : 'on'}" data-i="${i}">${icon(ic)}${p.name || `Imagen ${i + 1}`}</button>`)}</div>`);
  hydrate(s);
  s.addEventListener('click', e => {
    const b = e.target.closest('.pchip');
    if (b) { const p = list[b.dataset.i]; render($('.plan-view', s), img(p.src, { type: it.type, alt: p.name, attrs: 'id="ivImg"' })); hydrate(s); $$('.pchip', s).forEach(x => x.classList.toggle('on', x === b)); }
    if (e.target.closest('#ivImg')) lightbox(list, +($('.pchip.on', s)?.dataset.i || 0));
  });
}

// ---------- Lightbox ----------
function lightbox(list, i) {
  const lb = document.createElement('div');
  lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
  const draw = () => {
    render(lb, html`<div class="lb-top"><span>${i + 1} / ${list.length} · ${list[i].name || it.title}</span><button class="tool" data-x aria-label="Cerrar">${icon('close')}</button></div>
      <div class="lb-img">${img(list[i].src, { type: it.type, alt: list[i].name, eager: true })}
        <button class="tool lb-nav prev" data-d="-1" aria-label="Anterior">${icon('left')}</button><button class="tool lb-nav next" data-d="1" aria-label="Siguiente">${icon('right')}</button></div>
      <div class="lb-thumbs">${list.map((x, k) => html`<button class="${k === i ? 'on' : ''}" data-k="${k}">${img(x.src, { type: it.type, small: true })}</button>`)}</div>`);
    hydrate(lb);
  };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };
  const step = d => { i = (i + d + list.length) % list.length; draw(); };
  const close = () => { lb.remove(); removeEventListener('keydown', key); document.body.style.overflow = ''; };
  lb.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) return close();
    const d = e.target.closest('[data-d]'); if (d) return step(+d.dataset.d);
    const k = e.target.closest('[data-k]'); if (k) { i = +k.dataset.k; draw(); }
  });
  addEventListener('keydown', key);
  document.body.style.overflow = 'hidden';
  draw(); document.body.append(lb);
}

// ---------- Mapa ----------
function map() {
  const el = $('#dMap');
  if (!it.lat) { el.parentElement.hidden = true; return; }
  const io = new IntersectionObserver(async es => {
    if (!es.some(x => x.isIntersecting)) return;
    io.disconnect();
    await loadLeaflet();
    const L = window.L;
    const m = L.map(el, { scrollWheelZoom: false }).setView([it.lat, it.lng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m);
    L.circle([it.lat, it.lng], { radius: 180, color: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c9a96e', weight: 1.5, fillOpacity: .15 }).addTo(m);
    L.marker([it.lat, it.lng], { icon: L.divIcon({ className: '', html: `<span class="pin ${esc(it.op)}">${esc(typeById(it.type).label)}</span>`, iconSize: [0, 0] }) }).addTo(m);
  }, { rootMargin: '300px' });
  io.observe(el);
}

// ---------- Contacto ----------
function contact() {
  const adv = store.user(it.advisorId);
  const phone = (adv && adv.whatsapp) || BRAND.whatsappDefault;
  const msg = `Hola${adv ? ' ' + adv.name.split(' ')[0] : ''}, vi «${it.title}» (${formatPrice(it)}) en ${BRAND.name} y me gustaría más información: ${location.href}`;
  $('#wa').href = `https://wa.me/${encodeURIComponent(phone)}?text=${encodeURIComponent(msg)}`;
  $('#wa').addEventListener('click', () => store.addLead({ itemId: it.id, name: 'Contacto por WhatsApp', phone: '—', message: 'Clic en el botón de WhatsApp', channel: 'whatsapp' }));
  const f = $('#leadForm');
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (!f.checkValidity()) { f.reportValidity(); return; }
    const v = n => f.elements[n].value.trim();
    store.addLead({ itemId: it.id, name: v('name'), phone: v('phone'), message: v('message'), channel: 'formulario' });
    f.reset();
    render(f, html`<div class="empty" style="padding:24px">${icon('check')} ¡Gracias! Un asesor te contactará pronto.</div>`);
    toast('Solicitud enviada');
  });
}

main().catch(e => { console.error(e); render($('#app'), html`<div class="empty" style="margin-top:60px">${e.message}</div>`); });
