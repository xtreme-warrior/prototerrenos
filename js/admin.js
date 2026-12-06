// Panel de administrador: resumen, usuarios, ítems (activar/desactivar), interesados y datos.
import * as store from './store.js';
import * as auth from './auth.js';
import { html, render, $ } from './dom.js';
import { icon } from './icons.js';
import { OPS, TYPES } from './catalog.js';
import { initMedia } from './media.js';
import { toast, modal, confirmDialog } from './ui.js';
import { mountShell, head, itemsTable, leadsTable } from './panel.js';

await store.load();
await initMedia();
const me = auth.require('admin');
let shell;

const newLeads = () => store.leads().filter(l => l.status === 'nuevo').length;

shell = mountShell(me, [
  { id: 'resumen', label: 'Resumen', icon: 'dash', view: dashboard },
  { id: 'usuarios', label: 'Usuarios', icon: 'users', view: usersView, count: () => store.users().length },
  { id: 'items', label: 'Ítems', icon: 'grid', view: el => { render(el, head('Ítems', 'Activa o desactiva lo que ven los clientes y elige los destacados.')); const w = document.createElement('div'); el.append(w); itemsTable(w, { admin: true, onChange: () => shell.refreshCounts() }); }, count: () => store.items().length },
  { id: 'leads', label: 'Interesados', icon: 'inbox', view: el => { render(el, head('Interesados', 'Solicitudes de todos los ítems.')); const w = document.createElement('div'); el.append(w); leadsTable(w, undefined, () => shell.refreshCounts()); }, count: newLeads },
  { id: 'datos', label: 'Datos de la demo', icon: 'db', view: dataView },
]);

function dashboard(el) {
  const items = store.items(), act = items.filter(i => i.active);
  const byOp = OPS.map(o => [o, act.filter(i => i.op === o.id).length]);
  const byType = TYPES.map(t => [t, act.filter(i => i.type === t.id).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...byType.map(x => x[1]));
  render(el, html`${head(`Hola, ${me.name.split(' ')[0]}`, 'Resumen general del catálogo.')}
    <div class="kpis">
      <div class="kpi"><small>${icon('grid')} Publicados</small><b>${act.length}</b><span class="muted" style="font-size:.82rem">de ${items.length} ítems</span></div>
      <div class="kpi"><small>${icon('tour')} Con recorrido 360°</small><b>${act.filter(i => i.media?.tourId).length}</b></div>
      <div class="kpi"><small>${icon('inbox')} Interesados nuevos</small><b>${newLeads()}</b><span class="muted" style="font-size:.82rem">${store.leads().length} en total</span></div>
      <div class="kpi"><small>${icon('users')} Asesores activos</small><b>${store.users().filter(u => u.role === 'asesor' && u.active).length}</b></div>
      <div class="kpi"><small>Por operación</small>
        <div class="bar">${byOp.map(([o, n]) => html`<span style="width:${(n / Math.max(1, act.length)) * 100}%;background:var(--${o.id})" title="${o.label}: ${n}"></span>`)}</div>
        <div style="display:flex;gap:10px;margin-top:8px;font-size:.78rem;flex-wrap:wrap">${byOp.map(([o, n]) => html`<span><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--${o.id})"></span> ${o.label} ${n}</span>`)}</div></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px">
      <div class="card-p"><h3 class="display">Publicados por tipo</h3><div style="padding:16px 18px;display:grid;gap:10px">
        ${byType.map(([t, n]) => html`<div style="display:grid;grid-template-columns:130px 1fr 28px;gap:10px;align-items:center;font-size:.85rem"><span>${t.label}</span>
          <span style="height:8px;border-radius:4px;background:var(--line);overflow:hidden"><span style="display:block;height:100%;width:${(n / max) * 100}%;background:var(--accent)"></span></span><b style="text-align:right">${n}</b></div>`)}</div></div>
      <div class="card-p"><h3 class="display">Últimos interesados</h3><div style="padding:6px 0">
        ${store.leads().slice(0, 6).map(l => html`<div style="padding:10px 18px;border-bottom:1px solid var(--line);font-size:.86rem;display:flex;justify-content:space-between;gap:10px">
          <span><b>${l.name}</b><br><span class="muted">${store.item(l.itemId)?.title || '—'}</span></span><span class="pill ${l.status === 'nuevo' ? 'new' : ''}">${l.status}</span></div>`)}
        <a href="#leads" class="btn btn-ghost btn-sm" style="margin:12px 18px">Ver todos</a></div></div>
    </div>`);
}

function usersView(el) {
  const draw = () => render(el, html`${head('Usuarios', 'Crea administradores y asesores; desactiva el acceso cuando sea necesario.', html`<button class="btn btn-primary" id="newU">${icon('plus')} Nuevo usuario</button>`)}
    <div class="card-p"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nombre</th><th>Usuario</th><th>Rol</th><th>WhatsApp</th><th>Ítems</th><th>Activo</th><th></th></tr></thead><tbody>
    ${store.users().map(u => html`<tr class="${u.active ? '' : 'off'}" data-id="${u.id}">
      <td class="t-title">${u.name}${u.id === me.id ? html` <span class="pill">tú</span>` : ''}</td><td>${u.username}</td>
      <td><span class="pill ${u.role === 'admin' ? 'new' : ''}">${u.role === 'admin' ? 'Administrador' : 'Asesor'}</span></td>
      <td class="t-sub">${u.whatsapp || '—'}</td><td>${store.items().filter(i => i.advisorId === u.id).length}</td>
      <td><label class="switch"><input type="checkbox" data-act="active" ${u.active ? 'checked' : ''} ${u.id === me.id ? 'disabled' : ''}><span></span></label></td>
      <td><div class="acts"><button class="btn btn-icon btn-ghost btn-sm" data-act="edit" title="Editar">${icon('edit')}</button>
        ${u.id !== me.id ? html`<button class="btn btn-icon btn-ghost btn-sm" data-act="del" title="Eliminar">${icon('trash')}</button>` : ''}</div></td></tr>`)}
    </tbody></table></div></div>`);
  draw();
  el.addEventListener('click', async e => {
    if (e.target.closest('#newU')) return userForm(null, draw);
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const u = store.user(b.closest('tr').dataset.id);
    if (b.dataset.act === 'edit') userForm(u, draw);
    if (b.dataset.act === 'del' && await confirmDialog(`¿Eliminar a ${u.name}? Sus ítems se conservarán.`)) { store.deleteUser(u.id); toast('Usuario eliminado'); draw(); shell.refreshCounts(); }
  });
  el.addEventListener('change', e => {
    if (e.target.dataset.act !== 'active') return;
    const u = store.user(e.target.closest('tr').dataset.id);
    store.saveUser({ ...u, active: e.target.checked });
    toast(e.target.checked ? 'Acceso activado' : 'Acceso desactivado'); draw();
  });
}

function userForm(u, done) {
  modal({
    title: u ? 'Editar usuario' : 'Nuevo usuario',
    body: html`<div class="form-grid">
      <label class="field span2"><span>Nombre completo</span><input class="input" name="name" required value="${u?.name || ''}"></label>
      <label class="field"><span>Usuario</span><input class="input" name="username" required pattern="[a-z0-9._-]{3,}" value="${u?.username || ''}" placeholder="minúsculas, sin espacios"></label>
      <label class="field"><span>Contraseña</span><input class="input" name="password" ${u ? '' : 'required'} minlength="6" placeholder="${u ? 'Dejar vacío para no cambiar' : 'Mínimo 6 caracteres'}"></label>
      <label class="field"><span>Rol</span><select class="input" name="role" ${u?.id === me.id ? 'disabled' : ''}>
        <option value="asesor" ${u?.role === 'asesor' ? 'selected' : ''}>Asesor comercial</option><option value="admin" ${u?.role === 'admin' ? 'selected' : ''}>Administrador</option></select></label>
      <label class="field"><span>WhatsApp (con código de país)</span><input class="input" name="whatsapp" inputmode="tel" pattern="[0-9]{8,15}" value="${u?.whatsapp || ''}" placeholder="51987654321"></label>
    </div>`,
    onSubmit: f => {
      if (!f.checkValidity()) { f.reportValidity(); return false; }
      const v = n => f.elements[n].value.trim();
      const data = { ...(u || { active: true }), name: v('name'), username: v('username').toLowerCase(), role: u?.id === me.id ? me.role : v('role'), whatsapp: v('whatsapp') };
      if (v('password')) data.password = v('password');
      store.saveUser(data);
      toast(u ? 'Usuario actualizado' : 'Usuario creado');
      done(); shell.refreshCounts();
    },
  });
}

function dataView(el) {
  render(el, html`${head('Datos de la demo', 'Los cambios se guardan en este navegador (localStorage + IndexedDB para archivos subidos).')}
    <div class="kpis">
      <div class="kpi"><small>${icon('download')} Exportar</small><p class="muted" style="font-size:.85rem;margin:8px 0 12px">Descarga todos los datos en JSON (sin archivos subidos).</p><button class="btn btn-ghost" id="exp">Descargar JSON</button></div>
      <div class="kpi"><small>${icon('upload')} Importar</small><p class="muted" style="font-size:.85rem;margin:8px 0 12px">Reemplaza los datos actuales por un JSON exportado.</p><label class="btn btn-ghost">Elegir archivo<input type="file" id="imp" accept="application/json" hidden></label></div>
      <div class="kpi"><small>${icon('refresh')} Reiniciar</small><p class="muted" style="font-size:.85rem;margin:8px 0 12px">Vuelve a los datos originales de <code>data/seed.json</code>.</p><button class="btn btn-ghost" id="rst">Reiniciar demo</button></div>
    </div>
    <p class="muted" style="font-size:.85rem">Para que tus cambios formen parte del sitio publicado, exporta el JSON y reemplaza <code>data/seed.json</code>.</p>`);
  $('#exp', el).addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([store.exportJSON()], { type: 'application/json' }));
    a.download = `umbral-datos-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  });
  $('#imp', el).addEventListener('change', async e => {
    try { store.importJSON(await e.target.files[0].text()); toast('Datos importados'); shell.route(); } catch (err) { toast(err.message, 'err'); }
  });
  $('#rst', el).addEventListener('click', async () => {
    if (!await confirmDialog('¿Reiniciar la demo? Se perderán los cambios hechos en este navegador.')) return;
    await store.reset(); toast('Demo reiniciada'); location.reload();
  });
}
