// Tarjeta de ítem reutilizable (listado, similares).
import * as store from './store.js';
import { html, formatPrice, fmtArea } from './dom.js';
import { icon } from './icons.js';
import { typeById, opById } from './catalog.js';
import { img } from './media.js';

export const hasTour = it => !!(it.media && it.media.tourId && store.tour(it.media.tourId));
export const has360 = it => !!(it.media && (it.media.pano?.length || it.media.drone?.length || hasTour(it)));

export function cardTpl(it, i = 0) {
  const m = it.media || {}, tour = hasTour(it);
  return html`<a class="card ${tour ? 'has-tour' : ''}" href="detalle.html?id=${it.id}" style="--i:${Math.min(i, 11)}">
    <div class="card-media">
      ${img(m.cover, { type: it.type, alt: it.title, small: true })}
      <div class="card-badges"><span class="badge badge-${it.op}">${opById(it.op).label}</span>${it.state ? html`<span class="badge badge-soft">${it.state}</span>` : ''}</div>
      <div class="card-icons">
        ${tour ? html`<span class="tour" title="Recorrido inmersivo">${icon('tour')}</span>` : ''}
        ${m.pano?.length ? html`<span title="Fotos 360°">${icon('p360')}</span>` : ''}
        ${m.drone?.length ? html`<span title="Tomas de dron">${icon('drone')}</span>` : ''}
        ${m.plans?.length ? html`<span title="Planos">${icon('plan')}</span>` : ''}
      </div>
      <div class="card-price">${formatPrice(it)}</div>
    </div>
    <div class="card-body">
      <span class="card-type">${typeById(it.type).label}</span>
      <h3 class="display">${it.title}</h3>
      <span class="loc">${icon('pin')} ${it.district}, ${it.city}</span>
      <div class="specs">
        ${it.area ? html`<span>${icon('area')} ${fmtArea(it.area)}</span>` : ''}
        ${it.bedrooms ? html`<span>${icon('bed')} ${it.bedrooms}</span>` : ''}
        ${it.bathrooms ? html`<span>${icon('bath')} ${it.bathrooms}</span>` : ''}
        ${it.parking ? html`<span>${icon('car')} ${it.parking}</span>` : ''}
      </div>
    </div></a>`;
}
