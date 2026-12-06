// Recorrido inmersivo (Pannellum + minimapa sobre catastro/plano) y visores 360 simples.
import { html, raw, render, $, $$, esc } from './dom.js';
import { icon } from './icons.js';
import { loadPannellum, exists, resolveSrc, placeholderPano } from './media.js';
import { toast } from './ui.js';

const KIND = { ground: ['A pie', 'p360'], drone: ['Dron', 'drone'], interior: ['Interior', 'p360'] };
const deg = r => r * 180 / Math.PI;

async function panoUrl(p) {
  if (await exists(p.src)) return (await resolveSrc(p.src)) || p.src;
  return placeholderPano(p.name, p.kind, p.src);
}

function hotspotPitch(from, to) {
  if (from.kind === 'drone' && to.kind !== 'drone') return -42;
  if (from.kind !== 'drone' && to.kind === 'drone') return 28;
  if (from.kind === 'drone') return -14;
  return from.kind === 'interior' ? -16 : -9;
}

function hsTooltip(div, args) {
  div.classList.add('hs-go');
  if (args.drone) div.classList.add('drone');
  div.innerHTML = `<div class="disc">${icon(args.drone ? 'drone' : 'right')}</div><span class="lab">${esc(args.name)}</span>`;
}

function stopLoop(state) { if (state.raf) cancelAnimationFrame(state.raf); state.raf = 0; }

/** Monta el recorrido inmersivo dentro de `stage`. Devuelve destroy(). */
export async function mountTour(stage, tour) {
  const A = tour.map.aspect || 1.5, VW = 100 * A, VH = 100;
  const pts = tour.points;
  const byId = Object.fromEntries(pts.map(p => [p.id, p]));
  const hasImage = tour.map.image && await exists(tour.map.image);
  const st = { cur: tour.start || pts[0].id, mode: hasImage ? 'image' : 'simple', filter: 'all', size: '', raf: 0 };

  render(stage, html`<div class="tour">
    <div class="tour-pano" id="tourPano"></div>
    <div class="tour-hint">${icon('compass')} Arrastra para mirar · toca los círculos para avanzar</div>
    <div class="tour-top">
      <div class="tour-title"><small>${tour.name}</small><b id="tName"></b><span class="kind" id="tKind"></span></div>
      <div class="tour-tools">
        <button class="tool" id="tAuto" title="Giro automático">${icon('refresh')}</button>
        <button class="tool" id="tFull" title="Pantalla completa">${icon('expand')}</button>
      </div>
    </div>
    <div class="tour-map" id="tMap">
      <div class="tm-head">
        <div class="seg">
          <button data-mode="image" ${hasImage ? '' : 'disabled title="Imagen pendiente de carga"'}>${tour.map.imageLabel || 'Plano'}</button>
          <button data-mode="simple">Simplificado</button>
        </div>
        <button class="tool" data-size="big" title="Agrandar mapa">${icon('expand')}</button>
        <button class="tool" data-size="min" title="Ocultar mapa">${icon('layers')}</button>
      </div>
      <div class="tm-canvas" style="aspect-ratio:${A}">
        ${hasImage ? html`<img id="tImg" src="${tour.map.image}" alt="${tour.map.imageLabel || 'Plano'}">` : ''}
        <svg id="tSimple" viewBox="0 0 ${VW} ${VH}" aria-hidden="true">${simplifiedSvg(tour, VW, VH)}</svg>
        <svg class="overlay" id="tOver" viewBox="0 0 ${VW} ${VH}">
          <defs><radialGradient id="coneGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(22)">
            <stop offset="0" stop-color="#c9a96e" stop-opacity=".75"/><stop offset="1" stop-color="#c9a96e" stop-opacity="0"/></radialGradient></defs>
          <g id="tLinks"></g><path id="tCone" class="cone" d=""/><g id="tPts"></g>
        </svg>
      </div>
    </div>
    <div class="tour-points">
      ${pts.some(p => p.kind === 'drone') ? html`<div class="seg" role="group" aria-label="Filtrar puntos">
        <button data-f="all" class="on">Todos</button><button data-f="drone">${icon('drone')} Dron</button><button data-f="ground">A pie</button>
      </div>` : ''}
      <div class="list" id="tList"></div>
    </div>
  </div>`);

  // Enlaces y puntos del minimapa
  const seen = new Set();
  render($('#tLinks', stage), pts.flatMap(p => (p.links || []).map(l => {
    const q = byId[l]; const k = [p.id, l].sort().join('|');
    if (!q || seen.has(k)) return '';
    seen.add(k);
    return html`<line class="link ${p.kind === 'drone' || q.kind === 'drone' ? 'air' : ''}" x1="${p.x * VW}" y1="${p.y * VH}" x2="${q.x * VW}" y2="${q.y * VH}"/>`;
  })));
  render($('#tPts', stage), pts.map((p, i) => html`<g class="mp ${p.kind}" data-id="${p.id}" tabindex="0" role="button" aria-label="${p.name}">
    <circle class="ring" cx="${p.x * VW}" cy="${p.y * VH}" r="4.6" style="display:none"/>
    ${p.kind === 'drone'
      ? html`<rect class="dot-r" x="${p.x * VW - 3.3}" y="${p.y * VH - 3.3}" width="6.6" height="6.6" rx="1.2" transform="rotate(45 ${p.x * VW} ${p.y * VH})" fill="#1a1a1a" stroke="#fff" stroke-width=".6"/>`
      : html`<circle class="dot" cx="${p.x * VW}" cy="${p.y * VH}" r="3.6"/>`}
    <text x="${p.x * VW}" y="${p.y * VH + .3}">${i + 1}</text>
    <text class="lbl" x="${p.x * VW}" y="${p.y * VH - 6}">${p.name}</text></g>`));
  render($('#tList', stage), pts.map((p, i) => html`<button class="pchip" data-id="${p.id}"><span class="n">${i + 1}</span>${p.kind === 'drone' ? icon('drone') : ''}${p.name}</button>`));

  const setMode = m => {
    st.mode = m;
    $$('[data-mode]', stage).forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    const im = $('#tImg', stage); if (im) im.style.display = m === 'image' ? '' : 'none';
    $('#tSimple', stage).style.display = m === 'simple' ? '' : 'none';
  };
  setMode(st.mode);

  // Pannellum
  const placeholders = [];
  try { await loadPannellum(); } catch { render(stage, html`<div class="stage-empty">No se pudo cargar el visor 360.</div>`); return () => {}; }
  const scenes = {};
  await Promise.all(pts.map(async p => {
    const url = await panoUrl(p);
    if (url.startsWith('data:')) placeholders.push(p.name);
    scenes[p.id] = {
      title: p.name, type: 'equirectangular', panorama: url, northOffset: p.northOffset || 0,
      hfov: p.kind === 'drone' ? 110 : 100, pitch: p.kind === 'drone' ? -20 : 0,
      hotSpots: (p.links || []).filter(l => byId[l]).map(l => {
        const q = byId[l];
        const bearing = (deg(Math.atan2((q.x - p.x) * A, -(q.y - p.y))) + 360) % 360;
        return { type: 'scene', sceneId: l, yaw: ((bearing - (p.northOffset || 0) + 540) % 360) - 180, pitch: hotspotPitch(p, q),
          createTooltipFunc: hsTooltip, createTooltipArgs: { name: q.name, drone: q.kind === 'drone' } };
      }),
    };
  }));
  const viewer = window.pannellum.viewer($('#tourPano', stage), {
    default: { firstScene: st.cur, sceneFadeDuration: 900, autoLoad: true, showControls: false, compass: false, autoRotate: -1.5, autoRotateInactivityDelay: 6000 },
    scenes,
  });
  if (placeholders.length) toast('Recorrido con vistas 360 de ejemplo: reemplázalas por las fotos reales.');

  const syncUI = id => {
    st.cur = id; const p = byId[id];
    $('#tName', stage).textContent = p.name;
    const [k, ic] = KIND[p.kind] || KIND.ground;
    render($('#tKind', stage), html`${icon(ic)} ${k}${p.altitude ? ` · ${p.altitude} m` : ''}`);
    $$('.mp', stage).forEach(g => { const on = g.dataset.id === id; g.classList.toggle('cur', on); g.querySelector('.ring').style.display = on ? '' : 'none'; });
    $$('#tList .pchip', stage).forEach(b => b.classList.toggle('on', b.dataset.id === id));
    $(`#tList [data-id="${id}"]`, stage)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  };
  viewer.on('scenechange', syncUI);
  syncUI(st.cur);

  // Cono de visión (actualizado por frame)
  const cone = $('#tCone', stage);
  const loop = () => {
    const p = byId[st.cur];
    if (p && viewer.isLoaded && viewer.isLoaded()) {
      const heading = viewer.getYaw() + (p.northOffset || 0), half = Math.min(viewer.getHfov(), 120) / 2, R = 22;
      const cx = p.x * VW, cy = p.y * VH;
      const a1 = (heading - half - 90) * Math.PI / 180, a2 = (heading + half - 90) * Math.PI / 180;
      cone.setAttribute('d', `M${cx} ${cy}L${cx + R * Math.cos(a1)} ${cy + R * Math.sin(a1)}A${R} ${R} 0 0 1 ${cx + R * Math.cos(a2)} ${cy + R * Math.sin(a2)}Z`);
      cone.setAttribute('fill', `url(#coneGrad)`);
      $('#coneGrad', stage).setAttribute('gradientTransform', `translate(${cx} ${cy}) scale(${R})`);
    }
    st.raf = requestAnimationFrame(loop);
  };
  loop();

  // Interacciones
  const go = id => { if (id && id !== st.cur) viewer.loadScene(id); };
  stage.addEventListener('click', e => {
    const t = e.target;
    const pt = t.closest('.mp, .pchip'); if (pt) return go(pt.dataset.id);
    const m = t.closest('[data-mode]'); if (m && !m.disabled) return setMode(m.dataset.mode);
    const s = t.closest('[data-size]');
    if (s) { const map = $('#tMap', stage); const v = s.dataset.size; const on = !map.classList.contains(v); map.classList.remove('big', 'min'); if (on) map.classList.add(v); return; }
    const f = t.closest('[data-f]');
    if (f) {
      st.filter = f.dataset.f;
      $$('[data-f]', stage).forEach(b => b.classList.toggle('on', b === f));
      const vis = p => st.filter === 'all' || (st.filter === 'drone' ? p.kind === 'drone' : p.kind !== 'drone');
      $$('.mp', stage).forEach(g => g.classList.toggle('dim', !vis(byId[g.dataset.id])));
      $$('#tList .pchip', stage).forEach(b => b.classList.toggle('dim', !vis(byId[b.dataset.id])));
      const first = pts.find(vis); if (first && !vis(byId[st.cur])) go(first.id);
      return;
    }
    if (t.closest('#tFull')) { const el = stage.closest('.stage') || stage; document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.(); return; }
    if (t.closest('#tAuto')) { const b = $('#tAuto', stage); const on = !b.classList.contains('on'); b.classList.toggle('on', on); on ? viewer.startAutoRotate(-4) : viewer.stopAutoRotate(); }
  });
  stage.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.mp')) go(e.target.closest('.mp').dataset.id); });

  return () => { stopLoop(st); try { viewer.destroy(); } catch { } };
}

/** Plano simplificado: solo perímetro, elementos de referencia, rejilla y norte. */
function simplifiedSvg(tour, VW, VH) {
  const P = a => a.map(([x, y]) => `${(x * VW).toFixed(2)},${(y * VH).toFixed(2)}`).join(' ');
  const f = (tour.map.features || []).map(ft => {
    if (ft.kind === 'trees') return ft.points.map(([x, y]) => html`<circle cx="${x * VW}" cy="${y * VH}" r="2.2" fill="#7ea36a" opacity=".55"/>`);
    const cls = { road: 'stroke="#c9c3b5" stroke-width="5"', water: 'stroke="#7fb3d5" stroke-width="1.2"', wall: 'stroke="#7a7368" stroke-width=".6"' }[ft.kind] || 'stroke="#999" stroke-width=".5"';
    return html`<polyline points="${P(ft.points)}" fill="none" ${raw(cls)} stroke-linecap="round" stroke-linejoin="round"/>`;
  });
  return html`<defs><pattern id="g5" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="#000" stroke-opacity=".05" stroke-width=".3"/></pattern></defs>
    <rect width="${VW}" height="${VH}" fill="#f5f1e8"/><rect width="${VW}" height="${VH}" fill="url(#g5)"/>
    ${f}
    <polygon points="${P(tour.map.perimeter)}" fill="#c9a96e" fill-opacity=".12" stroke="#8a6d3b" stroke-width=".8" stroke-linejoin="round"/>
    <g transform="translate(${VW - 8} 9)"><path d="M0-5 2.2 2 0 .8-2.2 2z" fill="#1a1a1a"/><text class="north" y="6.5" text-anchor="middle">N</text></g>`;
}

/** Visor 360 simple con varias imágenes (pestañas 360 / Dron). */
export async function mountPanoList(stage, list, kind) {
  render(stage, html`<div class="tour"><div class="tour-pano" id="pPano"></div>
    <div class="tour-top"><div class="tour-title"><small>${kind === 'drone' ? 'Tomas de dron 360°' : 'Fotos 360°'}</small><b id="pName"></b></div>
      <div class="tour-tools"><button class="tool" id="pFull" title="Pantalla completa">${icon('expand')}</button></div></div>
    <div class="stage-bar">${list.map((p, i) => html`<button class="pchip ${i ? '' : 'on'}" data-i="${i}">${icon(kind === 'drone' ? 'drone' : 'p360')}${p.name || `Vista ${i + 1}`}</button>`)}</div></div>`);
  try { await loadPannellum(); } catch { return () => {}; }
  const scenes = {};
  await Promise.all(list.map(async (p, i) => {
    scenes['s' + i] = { type: 'equirectangular', panorama: await panoUrl({ ...p, name: p.name || `Vista ${i + 1}`, kind: kind === 'drone' ? 'drone' : 'ground' }), hfov: kind === 'drone' ? 110 : 100, pitch: kind === 'drone' ? -20 : 0 };
  }));
  const v = window.pannellum.viewer($('#pPano', stage), { default: { firstScene: 's0', autoLoad: true, sceneFadeDuration: 700, showControls: false, autoRotate: -1.5, autoRotateInactivityDelay: 6000 }, scenes });
  const name = i => { $('#pName', stage).textContent = list[i].name || `Vista ${+i + 1}`; $$('.pchip', stage).forEach(b => b.classList.toggle('on', b.dataset.i == i)); };
  name(0);
  stage.addEventListener('click', e => {
    const b = e.target.closest('.pchip'); if (b) { v.loadScene('s' + b.dataset.i); name(b.dataset.i); }
    if (e.target.closest('#pFull')) { const el = stage.closest('.stage') || stage; document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.(); }
  });
  return () => { try { v.destroy(); } catch { } };
}
