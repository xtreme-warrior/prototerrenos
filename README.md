# Umbral: prototipo de portal inmobiliario con recorridos 360°

Prototipo estático: HTML, CSS y JavaScript nativo (módulos ES), sin frameworks ni compilación.
Funciona igual en **XAMPP** y en **GitHub Pages**.

## Páginas

| Página | Para quién | Qué hace |
|---|---|---|
| `index.html` | Cliente | Vista premium: intro animada, 4 temas, recorridos destacados, filtros, vista cuadrícula y mapa |
| `detalle.html?id=N` | Cliente | Galería, recorrido inmersivo, fotos 360, dron, planos, ficha, mapa, WhatsApp y formulario |
| `login.html` | Admin / asesor | Acceso con los usuarios de demostración (se muestran en la pantalla) |
| `admin.html` | Administrador | Resumen, usuarios (crear, editar, activar/desactivar), ítems (activar/desactivar, destacar, eliminar), interesados, exportar/importar/reiniciar |
| `asesor.html` | Asesor comercial | Crear y editar ítems (datos, ubicación en el mapa, portada, galería, 360, dron, planos y vínculo al recorrido) e interesados |

Usuarios de demostración: `admin / admin123`, `asesor1 / asesor123`, `asesor2 / asesor123`.

Parámetros útiles en la URL: `?theme=dark|glass|andino|editorial` fija el tema; `?nointro` salta la animación inicial.

## Ejecutar en XAMPP

1. Copia la carpeta completa a `C:\xampp\htdocs\test\`. Las carpetas `venv`, `img` y `_legacy` no son necesarias.
2. Abre `http://localhost/test/`.

> No abras los HTML con doble clic (`file://`): el navegador bloquea la carga de `data/seed.json` y de los módulos JS.

## Publicar en GitHub Pages

1. Crea un repositorio y sube el contenido de esta carpeta. `.gitignore` ya excluye lo que no debe publicarse.
2. En **Settings → Pages**, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`.
3. El sitio queda en `https://<usuario>.github.io/<repo>/`. Todas las rutas son relativas, así que no hay que configurar nada más.

## Datos

- La semilla está en `data/seed.json` (ítems, usuarios, recorridos e interesados).
- Los cambios hechos en los paneles se guardan **en el navegador**: `localStorage` para los datos e IndexedDB para las imágenes subidas. Cada navegador tiene su propia copia.
- Para que los cambios formen parte del sitio publicado: **Admin → Datos de la demo → Descargar JSON**, y luego reemplaza `data/seed.json`. Las imágenes subidas desde el navegador no se exportan: cópialas a `assets/` y usa su ruta.

## Imágenes

1. Genera las imágenes con los prompts de `docs/PROMPTS_IMAGENES.md` y guárdalas con el nombre y la carpeta indicados.
2. Ejecuta el optimizador, que crea miniaturas, reduce el peso y genera `assets/manifest.json`:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\optimizar-imagenes.ps1
   ```
3. Mientras falte alguna imagen, el sitio muestra un marcador SVG. Si falta una 360, genera una panorámica de ejemplo con el nombre del punto.

## Recorridos inmersivos

Están definidos en `data/seed.json → tours`. Cada punto tiene:

- `x`, `y`: posición sobre el plano, de 0 a 1.
- `kind`: `ground`, `drone` o `interior`.
- `northOffset`: grados entre el centro de la foto 360 y el norte.
- `links`: puntos a los que se puede ir desde ese punto.

Las flechas de navegación dentro del 360 se calculan solas a partir de la posición en el plano. Si una foto real no apunta al norte en su centro, ajusta `northOffset` de ese punto.

## Librerías incluidas (`vendor/`)

- [Pannellum 2.5.6](https://pannellum.org) (MIT): visor 360.
- [Leaflet 1.9.4](https://leafletjs.com) (BSD-2) con mosaicos de © OpenStreetMap.
