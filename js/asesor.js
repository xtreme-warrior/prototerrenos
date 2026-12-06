// Panel del asesor comercial: crea y edita ítems (todos), gestiona medios e interesados.
import * as store from './store.js';
import * as auth from './auth.js';
import { html, render, $, $$, esc } from './dom.js';
import { icon } from './icons.js';
import { TYPES, OPS, CITIES, STATES, defaultMedia } from './catalog.js';
import { initMedia, img, hydrate, putFile, compressImage, loadLeaflet } from './media.js';
import { toast, confirmDialog } from './ui.js';
import { mountShell, head, itemsTable, leadsTable } from './panel.js';

await store.load();
await initMedia();
const me = auth.require('asesor');
let shell;

const MEDIA_SETS = [
  { key: 'gallery', label: 'Galería de fotos', icon: 'photo', hint: 'Fotos horizontales, ideal 1800 × 1200 px. Se comprimen automáticamente.', max: 1800, q: .82 },
  { key: 'pano', label: 'Fotos 360° (cámara de mano)', icon: 'p360', hint: 'Imágenes equirectangulares 2:1 (p. ej. 6000 × 3000). Se reducen a 4096 × 2048.', max: 4096, q: .85 },
  { key: 'drone', label: 'Fotos 360° de dron', icon: 'drone', hint: 'Panorámicas equirectangulares 2:1 tomadas con dron.', max: 4096, q: .85 },
  { key: 'plans', label: 'Planos', icon: 'plan', hint: 'Planos de distribución, catastro o isométricos.', max: 2400, q: .9 },
];

const myNewLeads = () => store.leads().filter(l => l.status === 'nuevo' && store.item(l.itemId)?.advisorId === me.id).length;

shell = mountShell(me, [
  { id: 'items', label: 'Ítems', icon: 'grid', count: () => store.items().length,
    view: el => {
      render(el, head('Ítems', 'Crea y actualiza los espacios. El administrador decide cuáles se publican.', html`<a class="btn btn-primary" href="#editar">${icon('plus')} Nuevo ítem</a>`));
      const w = document.createElement('div'); el.append(w);
      itemsTable(w, { admin: false, onEdit: id => (location.hash = `editar/${id}`) });
    } },
  { id: 'editar', label: 'Nuevo ítem', icon: 'plus', view: editor, navAs: 'editar' },
  { id: 'leads', label: 'Interesados', icon: 'inbox', count: myNewLeads,
    view: el => {
      render(el, html`${head('Interesados', 'Solicitudes recibidas desde las fichas.', html`<select class="input" id="lf"><option value="mine">De mis ítems</option><option value="all">Todos</option></select>`)}<div id="lt"></div>`);
      const draw = v => { const w = $('#lt', el); w.replaceWith(Object.assign(document.createElement('div'), { id: 'lt' })); leadsTable($('#lt', el), v === 'all' ? undefined : l => store.item(l.itemId)?.advisorId === me.id, () => shell.refreshCounts()); };
      $('#lf', el).addEventListener('change', e => draw(e.target.value));
      draw('mine');
    } },
]);

// ---------- Editor de ítems ----------

function editor(el, id) {
  const editing = id ? store.item(id) : null;
  if (id && !editing) { render(el, html`<div class="empty">Ítem no encontrado.</div>`); return; }
  const it = editing ? structuredClone(editing) : { type: 'departamento', op: 'venta', currency: 'USD', city: 'Arequipa', state: 'estreno', features: [], media: { cover: '', gallery: [], pano: [], drone: [], plans: [], tourId: null } };
  $$('.nav-i').forEach(a => a.classList.toggle('on', a.dataset.sec === (editing ? 'items' : 'editar')));
  const v = (k, d = '') => it[k] ?? d;
  const opt = (list, sel) => list.map(o => html`<option value="${o.id ?? o}" ${(o.id ?? o) === sel ? 'selected' : ''}>${o.label ?? o.id ?? o}</option>`);

  render(el, html`${head(editing ? 'Editar ítem' : 'Nuevo ítem', editing ? `ID ${it.id} · ${it.active ? 'publicado' : 'desactivado por el administrador'}` : 'Se publicará en cuanto lo guardes; el administrador puede desactivarlo.',
      html`<a class="btn btn-ghost" href="#items">${icon('left')} Volver</a>${editing ? html`<a class="btn btn-ghost" href="detalle.html?id=${it.id}" target="_blank">${icon('eye')} Ver ficha</a>` : ''}`)}
  <form class="card-p" id="itemForm" novalidate>
    <div class="fsec"><h3 class="display">${icon('edit')} Datos generales</h3>
      <div class="form-grid">
        <label class="field span2"><span>Título *</span><input class="input" name="title" required maxlength="90" value="${v('title')}" placeholder="Ej.: Departamento con vista en Cayma"></label>
        <label class="field"><span>Tipo *</span><select class="input" name="type">${opt(TYPES, it.type)}</select></label>
        <label class="field" id="assetKeyF"><span>Tipo de terreno</span><select class="input" name="assetKey">${opt([{ id: 'terreno-urbano', label: 'Urbano' }, { id: 'terreno-campestre', label: 'Campestre' }], it.assetKey)}</select></label>
        <label class="field"><span>Operación *</span><select class="input" name="op">${opt(OPS, it.op)}</select></label>
        <label class="field" id="termF"><span>Plazo (años)</span><input class="input" name="termYears" type="number" min="1" max="20" value="${v('termYears')}"></label>
        <label class="field"><span>Precio *</span><input class="input" name="price" type="number" min="0" step="1" required value="${v('price')}"></label>
        <label class="field"><span>Moneda</span><select class="input" name="currency">${opt([{ id: 'USD', label: 'US$ dólares' }, { id: 'PEN', label: 'S/ soles' }], it.currency)}</select></label>
        <label class="field"><span>Estado</span><select class="input" name="state">${opt(STATES, it.state)}</select></label>
        <label class="field full"><span>Descripción</span><textarea class="input" name="description" rows="4" maxlength="1500">${v('description')}</textarea></label>
        <label class="field full"><span>Características (una por línea)</span><textarea class="input" name="features" rows="3">${(it.features || []).join('\n')}</textarea></label>
      </div></div>

    <div class="fsec"><h3 class="display">${icon('area')} Medidas y ambientes</h3>
      <div class="form-grid">
        ${[['area', 'Área total (m²)'], ['builtArea', 'Área construida (m²)'], ['bedrooms', 'Dormitorios'], ['bathrooms', 'Baños'], ['parking', 'Estacionamientos'], ['floor', 'Piso']]
          .map(([k, l]) => html`<label class="field"><span>${l}</span><input class="input" name="${k}" type="number" min="0" step="any" value="${v(k)}"></label>`)}
      </div></div>

    <div class="fsec"><h3 class="display">${icon('pin')} Ubicación</h3>
      <div class="form-grid">
        <label class="field"><span>Ciudad *</span><select class="input" name="city">${opt(CITIES, it.city)}</select></label>
        <label class="field"><span>Distrito *</span><input class="input" name="district" required value="${v('district')}"></label>
        <label class="field"><span>Latitud</span><input class="input" name="lat" type="number" step="any" value="${v('lat')}"></label>
        <label class="field"><span>Longitud</span><input class="input" name="lng" type="number" step="any" value="${v('lng')}"></label>
        <div class="full"><div id="pickMap"></div><p class="hint muted" style="font-size:.8rem;margin-top:6px">Haz clic en el mapa para fijar la ubicación.</p></div>
      </div></div>

    <div class="fsec"><h3 class="display">${icon('photo')} Portada</h3>
      <p class="hint">Imagen principal de la tarjeta (ideal 1600 × 1000 px).</p>
      <div class="media-list" data-set="cover"></div></div>
    ${MEDIA_SETS.map(s => html`<div class="fsec"><h3 class="display">${icon(s.icon)} ${s.label}</h3><p class="hint">${s.hint}</p><div class="media-list" data-set="${s.key}"></div></div>`)}

    <div class="fsec"><h3 class="display">${icon('tour')} Recorrido inmersivo</h3>
      <p class="hint">Los recorridos se diseñan con el software dedicado; aquí solo se vinculan al ítem.</p>
      <label class="field" style="max-width:420px"><span>Recorrido vinculado</span><select class="input" name="tourId"><option value="">Sin recorrido</option>${store.tours().map(t => html`<option value="${t.id}" ${it.media.tourId === t.id ? 'selected' : ''}>${t.name} (${t.points.length} puntos)</option>`)}</select></label>
    </div>

    <div class="form-actions">
      ${editing ? html`<button type="button" class="btn btn-ghost" id="dup">Duplicar</button>` : ''}
      <a class="btn btn-ghost" href="#items">Cancelar</a>
      <button class="btn btn-primary">${icon('check')} ${editing ? 'Guardar cambios' : 'Crear ítem'}</button>
    </div>
  </form>`);

  const f = $('#itemForm', el);
  const toggles = () => {
    $('#termF', f).hidden = f.elements.op.value !== 'anticresis';
    $('#assetKeyF', f).hidden = f.elements.type.value !== 'terreno';
  };
  f.elements.op.addEventListener('change', toggles); f.elements.type.addEventListener('change', toggles); toggles();

  // ---- Medios ----
  const media = it.media;
  const drawSet = key => {
    const box = $(`[data-set="${key}"]`, f);
    const single = key === 'cover';
    const list = single ? (media.cover ? [{ src: media.cover, name: 'Portada' }] : []) : (media[key] || []);
    render(box, html`${list.map((m, i) => html`<div class="m-item" data-i="${i}">
        ${img(m.src, { type: f.elements.type.value, small: key !== 'pano' && key !== 'drone' })}
        <div class="m-foot">
          ${single ? '' : html`<input class="input" data-name placeholder="Nombre (p. ej. Sala)" value="${m.name || ''}">`}
          <div class="row"><span class="src" title="${m.src}">${m.src.startsWith('idb:') ? 'Archivo subido' : m.src}</span>
            <span>${single ? '' : html`<button type="button" class="btn btn-icon btn-sm btn-ghost" data-up title="Mover antes">${icon('left')}</button>`}
            <button type="button" class="btn btn-icon btn-sm btn-ghost" data-rm title="Quitar">${icon('trash')}</button></span></div>
        </div></div>`)}
      ${!single || !list.length ? html`<div class="m-add">${icon('upload')}<span>${single ? 'Agregar portada' : 'Agregar imágenes'}</span>
        <div class="row"><label class="btn btn-sm btn-primary">Subir<input type="file" accept="image/*" ${single ? '' : 'multiple'} hidden data-file></label>
        <button type="button" class="btn btn-sm btn-ghost" data-url>URL / ruta</button></div></div>` : ''}`);
    hydrate(box);
  };
  const setFor = el2 => el2.closest('[data-set]').dataset.set;
  const cfg = key => MEDIA_SETS.find(s => s.key === key) || { max: 1800, q: .82 };
  const add = (key, src, name = '') => { if (key === 'cover') media.cover = src; else (media[key] ||= []).push({ src, name }); drawSet(key); };

  f.addEventListener('change', async e => {
    if (e.target.matches('[data-file]')) {
      const key = setFor(e.target), c = cfg(key);
      for (const file of e.target.files) {
        try {
          toast(`Procesando ${file.name}…`);
          const blob = await compressImage(file, c.max, c.q);
          add(key, await putFile(blob), file.name.replace(/\.[^.]+$/, ''));
        } catch (err) { toast(`No se pudo procesar ${file.name}`, 'err'); }
      }
    }
    if (e.target.matches('[data-name]')) media[setFor(e.target)][+e.target.closest('.m-item').dataset.i].name = e.target.value.trim();
  });
  f.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-url]')) {
      const key = setFor(t);
      const src = prompt('Ruta relativa (assets/…) o URL https:// de la imagen:');
      if (src && /^(https?:\/\/|assets\/)/.test(src.trim())) add(key, src.trim());
      else if (src) toast('Usa una ruta assets/… o una URL https://', 'err');
    }
    const it2 = t.closest('.m-item'); if (!it2) return;
    const key = setFor(t), i = +it2.dataset.i;
    if (t.closest('[data-rm]')) { if (key === 'cover') media.cover = ''; else media[key].splice(i, 1); drawSet(key); }
    if (t.closest('[data-up]') && i > 0) { const a = media[key]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; drawSet(key); }
  });
  ['cover', ...MEDIA_SETS.map(s => s.key)].forEach(drawSet);
  f.elements.type.addEventListener('change', () => ['cover', 'gallery'].forEach(drawSet));

  // ---- Mapa selector ----
  (async () => {
    await loadLeaflet(); const L = window.L;
    const c = CITIES.find(x => x.id === f.elements.city.value)?.center || CITIES[0].center;
    const start = it.lat ? [it.lat, it.lng] : c;
    const m = L.map($('#pickMap', f), { scrollWheelZoom: false }).setView(start, it.lat ? 15 : 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m);
    const icon2 = L.icon({ iconUrl: 'vendor/leaflet/images/marker-icon.png', shadowUrl: 'vendor/leaflet/images/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41] });
    let mk = it.lat ? L.marker(start, { icon: icon2 }).addTo(m) : null;
    m.on('click', ev => {
      const { lat, lng } = ev.latlng;
      f.elements.lat.value = lat.toFixed(5); f.elements.lng.value = lng.toFixed(5);
      mk ? mk.setLatLng(ev.latlng) : (mk = L.marker(ev.latlng, { icon: icon2 }).addTo(m));
    });
    f.elements.city.addEventListener('change', () => m.setView(CITIES.find(x => x.id === f.elements.city.value).center, 12));
  })().catch(() => { $('#pickMap', f).outerHTML = '<p class="muted">No se pudo cargar el mapa (sin conexión). Ingresa latitud y longitud manualmente.</p>'; });

  // ---- Guardar ----
  const collect = () => {
    const g = n => f.elements[n].value.trim();
    const num = n => (g(n) === '' ? undefined : +g(n));
    const data = {
      ...it, title: g('title'), type: g('type'), op: g('op'), price: num('price'), currency: g('currency'), state: g('state'),
      termYears: g('op') === 'anticresis' ? num('termYears') : undefined, assetKey: g('type') === 'terreno' ? g('assetKey') : undefined,
      description: g('description'), features: g('features').split('\n').map(s => s.trim()).filter(Boolean),
      area: num('area'), builtArea: num('builtArea'), bedrooms: num('bedrooms'), bathrooms: num('bathrooms'), parking: num('parking'), floor: num('floor'),
      city: g('city'), district: g('district'), lat: num('lat'), lng: num('lng'),
      media: { ...media, tourId: g('tourId') || null },
    };
    if (!data.media.cover) data.media.cover = defaultMedia(data).cover;
    return data;
  };
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (!f.checkValidity()) { f.reportValidity(); return; }
    const data = collect();
    const newId = store.saveItem(data, me.id);
    toast(editing ? 'Cambios guardados' : 'Ítem creado y publicado');
    location.hash = editing ? 'items' : `editar/${newId}`;
    shell.refreshCounts();
  });
  $('#dup', f)?.addEventListener('click', async () => {
    if (!await confirmDialog('¿Crear una copia de este ítem?')) return;
    const data = collect(); delete data.id; data.title += ' (copia)'; data.advisorId = me.id;
    const nid = store.saveItem(data, me.id); toast('Copia creada'); location.hash = `editar/${nid}`;
  });
}
