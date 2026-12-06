// Estructura común de los paneles (admin y asesor): menú lateral, rutas por hash y tablas compartidas.
import * as store from './store.js';
import * as auth from './auth.js';
import { html, render, $, $$, formatPrice, fmtDate } from './dom.js';
import { icon } from './icons.js';
import { typeById, opById } from './catalog.js';
import { img, hydrate } from './media.js';
import { brandTpl, themeMenuTpl, bindThemeMenu, toast, confirmDialog } from './ui.js';

/** sections: [{ id, label, icon, count?:()=>n, view:(el, arg)=>void }] */
export function mountShell(user, sections) {
  const root = $('#panel');
  render(root, html`<aside class="side">
      ${brandTpl('index.html')}
      ${sections.filter(s => !s.hidden).map(s => html`<a class="nav-i" href="#${s.id}" data-sec="${s.id}">${icon(s.icon)}<span class="t">${s.label}</span>${s.count ? html`<span class="count" data-count="${s.id}"></span>` : ''}</a>`)}
      <a class="nav-i" href="index.html" target="_blank">${icon('eye')}<span class="t">Ver sitio</span></a>
      <div class="me"><div><small>${user.role === 'admin' ? 'Administrador' : 'Asesor comercial'}</small><b>${user.name}</b></div>
        <div class="row">${themeMenuTpl()}<button class="btn btn-sm btn-ghost" id="logout">${icon('logout')} Salir</button></div></div>
    </aside>
    <main class="main" id="view"></main>`);
  bindThemeMenu(root);
  $('.theme-menu', root).style.cssText = 'bottom:calc(100% + 10px);top:auto;left:0;right:auto';
  $('#logout').addEventListener('click', auth.logout);

  const route = () => {
    const [id, arg] = (location.hash.slice(1) || sections[0].id).split('/');
    const sec = sections.find(s => s.id === id) || sections[0];
    $$('.nav-i', root).forEach(a => a.classList.toggle('on', a.dataset.sec === (sec.navAs || sec.id)));
    const v = $('#view');
    v.replaceWith(v.cloneNode(false));
    sec.view($('#view'), arg);
    hydrate($('#view'));
    refreshCounts();
    scrollTo(0, 0);
  };
  const refreshCounts = () => sections.forEach(s => { const c = s.count && $(`[data-count="${s.id}"]`, root); if (c) { const n = s.count(); c.textContent = n || ''; c.hidden = !n; } });
  addEventListener('hashchange', route);
  route();
  return { route, refreshCounts };
}

export const head = (title, sub, actions = '') => html`<div class="main-head"><div><h1 class="display">${title}</h1>${sub ? html`<p>${sub}</p>` : ''}</div><div class="toolbar">${actions}</div></div>`;

const mediaIcons = it => {
  const m = it.media || {};
  return html`<span class="icons">${m.tourId ? icon('tour') : ''}${m.pano?.length ? icon('p360') : ''}${m.drone?.length ? icon('drone') : ''}${m.plans?.length ? icon('plan') : ''}</span>`;
};

/** Tabla de ítems. opts: { admin:boolean, onEdit(id) } */
export function itemsTable(el, opts) {
  let q = '', fActive = '';
  const draw = () => {
    const list = store.items().filter(i => (!q || `${i.title} ${i.district} ${i.city}`.toLowerCase().includes(q)) && (fActive === '' || String(i.active) === fActive));
    render($('#tbody', el), list.length ? list.map(it => {
      const adv = store.user(it.advisorId);
      return html`<tr class="${it.active ? '' : 'off'}" data-id="${it.id}">
        <td>${img(it.media?.cover, { type: it.type, small: true, cls: 'thumb' })}</td>
        <td><div class="t-title">${it.title}</div><div class="t-sub">${typeById(it.type).label} · ${it.district}, ${it.city}</div></td>
        <td><span class="badge badge-${it.op}">${opById(it.op).label}</span></td>
        <td style="white-space:nowrap">${formatPrice(it)}</td>
        <td>${mediaIcons(it)}</td>
        <td class="t-sub">${adv ? adv.name : '—'}<br>${fmtDate(it.updatedAt)}</td>
        <td>${opts.admin
          ? html`<label class="switch" title="Activar / desactivar"><input type="checkbox" data-act="active" ${it.active ? 'checked' : ''}><span></span></label>`
          : html`<span class="pill ${it.active ? 'ok' : 'no'}">${it.active ? 'Publicado' : 'Desactivado'}</span>`}</td>
        ${opts.admin ? html`<td><label class="switch" title="Destacar"><input type="checkbox" data-act="featured" ${it.featured ? 'checked' : ''}><span></span></label></td>` : ''}
        <td><div class="acts">
          <a class="btn btn-icon btn-ghost btn-sm" href="detalle.html?id=${it.id}" target="_blank" title="Ver">${icon('eye')}</a>
          ${opts.onEdit ? html`<button class="btn btn-icon btn-ghost btn-sm" data-act="edit" title="Editar">${icon('edit')}</button>` : ''}
          ${opts.admin ? html`<button class="btn btn-icon btn-ghost btn-sm" data-act="del" title="Eliminar">${icon('trash')}</button>` : ''}
        </div></td></tr>`;
    }) : html`<tr><td colspan="9" class="empty-row">Sin resultados</td></tr>`);
    hydrate(el);
  };
  render(el, html`<div class="card-p"><div class="toolbar" style="padding:12px">
      <input class="input" id="iq" placeholder="Buscar ítem…" style="flex:1;min-width:200px">
      <select class="input" id="ia"><option value="">Todos</option><option value="true">Publicados</option><option value="false">Desactivados</option></select></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Ítem</th><th>Operación</th><th>Precio</th><th>Medios</th><th>Asesor / edición</th><th>${opts.admin ? 'Activo' : 'Estado'}</th>${opts.admin ? html`<th>Destacado</th>` : ''}<th></th></tr></thead>
    <tbody id="tbody"></tbody></table></div></div>`);
  $('#iq', el).addEventListener('input', e => { q = e.target.value.toLowerCase(); draw(); });
  $('#ia', el).addEventListener('change', e => { fActive = e.target.value; draw(); });
  el.addEventListener('change', e => {
    const a = e.target.dataset.act; if (!a) return;
    const id = +e.target.closest('tr').dataset.id;
    store.patchItem(id, { [a]: e.target.checked });
    toast(a === 'active' ? (e.target.checked ? 'Ítem publicado' : 'Ítem desactivado: ya no se muestra a los clientes') : (e.target.checked ? 'Marcado como destacado' : 'Quitado de destacados'));
    draw(); opts.onChange?.();
  });
  el.addEventListener('click', async e => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const id = +b.closest('tr').dataset.id;
    if (b.dataset.act === 'edit') opts.onEdit(id);
    if (b.dataset.act === 'del' && await confirmDialog('¿Eliminar este ítem definitivamente? (Puedes desactivarlo en lugar de eliminarlo.)')) { store.deleteItem(id); toast('Ítem eliminado'); draw(); opts.onChange?.(); }
  });
  draw();
}

/** Tabla de leads. filter: (lead)=>boolean */
export function leadsTable(el, filter = () => true, onChange) {
  const draw = () => {
    const list = store.leads().filter(filter);
    render(el, html`<div class="card-p"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Interesado</th><th>Ítem</th><th>Mensaje</th><th>Canal</th><th>Estado</th></tr></thead><tbody>
      ${list.length ? list.map(l => {
        const it = store.item(l.itemId);
        return html`<tr data-id="${l.id}"><td class="t-sub" style="white-space:nowrap">${fmtDate(l.createdAt)}</td>
          <td><div class="t-title">${l.name}</div><div class="t-sub">${l.phone}</div></td>
          <td>${it ? html`<a href="detalle.html?id=${it.id}" target="_blank">${it.title}</a>` : '—'}</td>
          <td class="t-sub" style="max-width:320px">${l.message}</td>
          <td><span class="pill">${l.channel || 'formulario'}</span></td>
          <td><select class="input" data-status style="padding:.35em 2em .35em .6em;font-size:.82rem">
            ${['nuevo', 'contactado', 'cerrado'].map(s => html`<option ${l.status === s ? 'selected' : ''}>${s}</option>`)}</select></td></tr>`;
      }) : html`<tr><td colspan="6" class="empty-row">Aún no hay interesados.</td></tr>`}
      </tbody></table></div></div>`);
  };
  el.addEventListener('change', e => { if (e.target.matches('[data-status]')) { store.patchLead(e.target.closest('tr').dataset.id, { status: e.target.value }); toast('Estado actualizado'); onChange?.(); } });
  draw();
}
