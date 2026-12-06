// Catálogos y configuración general del prototipo.
export const BRAND = { name: 'Umbral', tagline: 'Propiedades & espacios', whatsappDefault: '51900000000' };

export const TYPES = [
  { id: 'terreno', label: 'Terreno', icon: 'land', asset: 'terreno-urbano' },
  { id: 'departamento', label: 'Departamento', icon: 'building', asset: 'departamento' },
  { id: 'minidepartamento', label: 'Mini departamento', icon: 'door', asset: 'minidepartamento' },
  { id: 'casa', label: 'Casa', icon: 'home', asset: 'casa' },
  { id: 'garage', label: 'Garage', icon: 'garage', asset: 'garage' },
  { id: 'cochera', label: 'Cochera', icon: 'car', asset: 'cochera' },
  { id: 'salon', label: 'Salón de eventos', icon: 'star', asset: 'salon-eventos' },
  { id: 'local', label: 'Local comercial', icon: 'shop', asset: 'local-comercial' },
  { id: 'oficina', label: 'Oficina', icon: 'briefcase', asset: 'oficina' },
  { id: 'deposito', label: 'Depósito', icon: 'box', asset: 'deposito' },
];

export const OPS = [
  { id: 'venta', label: 'Venta' },
  { id: 'alquiler', label: 'Alquiler' },
  { id: 'anticresis', label: 'Anticresis' },
];

export const CITIES = [
  { id: 'Cusco', center: [-13.5226, -71.9673] },
  { id: 'Arequipa', center: [-16.3989, -71.5350] },
  { id: 'Lima', center: [-12.1100, -77.0300] },
];

export const STATES = ['estreno', 'preventa', 'usado', 'en planos'];

export const THEMES = [
  { id: 'dark', label: 'Dark Luxury', swatch: ['#0c0c0e', '#c9a96e'] },
  { id: 'glass', label: 'Glass Blue', swatch: ['#e6eefb', '#2563eb'] },
  { id: 'andino', label: 'Andino Natural', swatch: ['#efe6d8', '#b5532e'] },
  { id: 'editorial', label: 'Light Editorial', swatch: ['#f7f4ee', '#1f3d2b'] },
];

export const typeById = id => TYPES.find(t => t.id === id) || TYPES[0];
export const opById = id => OPS.find(o => o.id === id) || OPS[0];

// Medios por defecto según tipo (se usan si el ítem no define los suyos).
const DM = 'assets/items/depa-mirador/';
const PANO_BY_TYPE = {
  departamento: [[DM + '360-p2-sala.jpg', 'Sala'], [DM + '360-p6-dormitorio.jpg', 'Dormitorio principal']],
  local: [['assets/types/360/local-comercial.jpg', 'Interior del local']],
  salon: [['assets/types/360/salon-eventos.jpg', 'Salón principal']],
  oficina: [['assets/types/360/oficina.jpg', 'Planta libre']],
};
const PLAN_BY_TYPE = {
  departamento: [[DM + 'plano.png', 'Plano de distribución']],
  minidepartamento: [['assets/types/planos/minidepartamento.png', 'Plano de distribución']],
  local: [['assets/types/planos/local-comercial.png', 'Plano de planta']],
};
const GALLERY_KEY = { garage: 'garage', cochera: 'garage', deposito: 'garage', salon: 'salon-eventos', local: 'local-comercial' };

export function defaultMedia(item) {
  const a = item.assetKey || typeById(item.type).asset;
  const g = GALLERY_KEY[item.type] || a;
  const pair = ([src, name]) => ({ src, name });
  return {
    cover: `assets/types/${a}.jpg`,
    gallery: [1, 2, 3].map(n => ({ src: `assets/types/galeria/${g}-0${n}.jpg`, name: '' })),
    pano: (PANO_BY_TYPE[item.type] || []).map(pair),
    drone: a === 'terreno-urbano' ? [{ src: 'assets/types/360/terreno-urbano-dron.jpg', name: 'Vista aérea' }] : [],
    plans: (PLAN_BY_TYPE[item.type] || []).map(pair),
    tourId: null,
  };
}
