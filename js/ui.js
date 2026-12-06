// Componentes compartidos: encabezado, temas, toast, modal.
import { html, render, $, esc } from './dom.js';
import { icon, LOGO } from './icons.js';
import { BRAND, THEMES } from './catalog.js';

export const THEME_KEY = 'umbral.theme';
export const getTheme = () => document.documentElement.dataset.theme || 'dark';
export function setTheme(id) { document.documentElement.dataset.theme = id; localStorage.setItem(THEME_KEY, id); dispatchEvent(new CustomEvent('themechange', { detail: id })); }

export const brandTpl = (href = 'index.html') => html`<a class="brand" href="${href}">${LOGO}<span>${BRAND.name}<small>${BRAND.tagline}</small></span></a>`;

export function themeMenuTpl() {
  return html`<div class="theme-pop" id="themePop">
    <button class="btn btn-icon btn-ghost" id="themeBtn" aria-haspopup="true" aria-label="Cambiar tema" title="Cambiar tema">${icon('palette')}</button>
    <div class="theme-menu" role="menu">${THEMES.map(t => html`
      <button role="menuitemradio" data-theme-id="${t.id}" class="${t.id === getTheme() ? 'on' : ''}">
        <span class="swatch" style="background:linear-gradient(135deg,${t.swatch[0]} 50%,${t.swatch[1]} 50%)"></span>${t.label}</button>`)}
    </div></div>`;
}

export function bindThemeMenu(root = document) {
  const pop = $('#themePop', root);
  if (!pop) return;
  $('#themeBtn', pop).addEventListener('click', e => { e.stopPropagation(); pop.classList.toggle('open'); });
  pop.addEventListener('click', e => {
    const b = e.target.closest('[data-theme-id]');
    if (!b) return;
    setTheme(b.dataset.themeId);
    pop.querySelectorAll('[data-theme-id]').forEach(x => x.classList.toggle('on', x === b));
    pop.classList.remove('open');
  });
  document.addEventListener('click', () => pop.classList.remove('open'));
}

export function mountHeader(el, { solid = false, nav = true } = {}) {
  render(el, html`<div class="container">
    ${brandTpl()}
    ${nav ? html`<nav class="nav"><a href="index.html#explorar">Explorar</a><a href="index.html#recorridos">Recorridos 360</a><a href="index.html#mapa" data-view="map">Mapa</a></nav>` : ''}
    <div class="header-actions">${themeMenuTpl()}
      <a class="btn btn-sm btn-ghost" href="login.html" title="Acceso para administradores y asesores">${icon('user')}<span>Acceso</span></a></div>
  </div>`);
  el.classList.add('site-header');
  if (solid) el.classList.add('solid');
  else { const f = () => el.classList.toggle('scrolled', scrollY > 40); addEventListener('scroll', f, { passive: true }); f(); }
  bindThemeMenu(el);
}

export function footerTpl() {
  return html`<div class="container"><span>${brandTpl()}</span>
    <span>Prototipo de demostración · Las imágenes y los datos son ilustrativos.</span>
    <span>© ${new Date().getFullYear()} ${BRAND.name}</span></div>`;
}

export function toast(msg, type = '') {
  let w = $('.toast-wrap');
  if (!w) { w = document.createElement('div'); w.className = 'toast-wrap'; document.body.append(w); }
  const t = document.createElement('div');
  t.className = 'toast ' + type; t.textContent = msg; t.setAttribute('role', 'status');
  w.append(t); setTimeout(() => t.remove(), 3200);
}

/** Abre un modal. body: html``; devuelve {el, close}. onSubmit recibe el form. */
export function modal({ title, body, submitLabel = 'Guardar', onSubmit, wide = false }) {
  const m = document.createElement('div');
  m.className = 'modal';
  render(m, html`<form class="modal-card" style="${wide ? 'width:min(920px,100%)' : ''}" novalidate>
    <div class="modal-head"><h3 class="display" style="font-size:1.5rem">${title}</h3>
      <button type="button" class="btn btn-icon btn-ghost" data-close aria-label="Cerrar">${icon('close')}</button></div>
    <div class="modal-body">${body}</div>
    ${onSubmit ? html`<div class="modal-foot"><button type="button" class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-primary">${submitLabel}</button></div>` : ''}
  </form>`);
  const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) close(); });
  const form = m.querySelector('form');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    try { if (await onSubmit(form) !== false) close(); } catch (err) { toast(err.message, 'err'); }
  });
  document.body.append(m);
  m.querySelector('input,select,textarea')?.focus();
  return { el: m, close };
}

export function confirmDialog(text) { return Promise.resolve(confirm(text)); }
export { esc };
