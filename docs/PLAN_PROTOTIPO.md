# Plan de implementación del prototipo

## Estado (06/12/2026)

| Fase | Estado |
|---|---|
| F0 Base · F1 Datos y sesión | ✅ Completas |
| F2 Vista cliente · F3 Detalle · F4 Recorrido | ✅ Completas, probadas en escritorio y en un ancho móvil de 390 px |
| F5 Panel admin · F6 Panel asesor | ✅ Completas |
| F7 Imágenes | ⏳ Marcadores y script `scripts/optimizar-imagenes.ps1` listos; **faltan las imágenes generadas** |
| F8 QA y publicación | 🟡 Sin errores de consola en todas las páginas; falta Lighthouse con imágenes reales y la subida a GitHub Pages |

El prototipo anterior (`app.js`, `data.json`, `styles.css`) quedó en `_legacy/`.

## Decisiones tomadas

| # | Tema | Decisión |
|---|---|---|
| 1 | Persistencia | `data/seed.json` trae los datos iniciales y los cambios se guardan en `localStorage`. Habrá botones para **reiniciar la demo** y para **exportar/importar JSON**. Funciona igual en XAMPP y en GitHub Pages. |
| 2 | Permisos | El **admin** gestiona usuarios (crear, editar, activar/desactivar, rol) y activa o desactiva cualquier ítem. El **asesor** crea y edita **todos** los ítems. Los ítems nuevos se publican activos y el admin puede desactivarlos. |
| 3 | Estilo | 4 temas que el cliente elige: **Dark Luxury (por defecto)**, Glass Blue (claro), Andino Natural y Light Editorial. Todos con fotos protagonistas y la elección se recuerda. |
| 4 | Intro | El logo se dibuja con un trazo SVG, se abre un telón sobre el hero con zoom lento y las tarjetas entran en cascada. Dura unos 1,8 s, se puede saltar, aparece una vez por sesión y se omite si el sistema pide reducir el movimiento (`prefers-reduced-motion`). |
| 5 | Visor 360 | **Pannellum**, incluido en el proyecto (`vendor/`) y cargado solo en el detalle. |
| 6 | Recorrido | **Solo visualización**, con 2 demos prearmadas (departamento y terreno con dron). El minimapa alterna entre el **catastro o plano real** y el **plano simplificado SVG** (perímetro + puntos con nombre), muestra el punto actual y un cono que indica hacia dónde mira el usuario. |
| 7 | Detalle | Página propia `detalle.html?id=…` que se puede compartir. |
| 8 | Contacto | **WhatsApp** con mensaje prellenado + **formulario de interés**. Los interesados (leads) se ven en los paneles. |
| 9 | Mapa | **Leaflet + OpenStreetMap**, cargado solo cuando se usa: un mapa en el detalle y una vista «Mapa» en el listado. |
| 10 | Datos demo | ~24 ítems de todos los tipos, operaciones y 3 ciudades. Los 2 ítems con recorrido van primero. |

## Estructura de archivos

```
test/
├─ index.html            Vista cliente premium (listado)
├─ detalle.html          Ficha del ítem + 360 + recorrido
├─ login.html            Acceso para admin y asesor
├─ admin.html            Panel de administrador
├─ asesor.html           Panel de asesor comercial
├─ .nojekyll             Para que GitHub Pages sirva tal cual
├─ css/  base.css · themes.css · client.css · detail.css · panel.css
├─ js/
│  ├─ store.js           Datos: semilla + localStorage + exportar/importar
│  ├─ auth.js            Sesión y roles (simulada, solo para la demo)
│  ├─ dom.js             Helpers seguros (sin innerHTML con datos del usuario)
│  ├─ client.js          Listado, filtros, temas, intro, vista mapa
│  ├─ detail.js          Galería, pestañas de medios, ficha, contacto
│  ├─ tour.js            Recorrido inmersivo (Pannellum + minimapa)
│  ├─ admin.js · asesor.js
├─ data/seed.json        Ítems, usuarios, recorridos
├─ vendor/pannellum/ · vendor/leaflet/
├─ assets/               Imágenes (ver PROMPTS_IMAGENES.md)
└─ docs/                 Planes y prompts
```

Todas las rutas son **relativas**, así que el mismo código sirve en `http://localhost/test/` y en `https://usuario.github.io/repo/`. La carpeta `venv/` y la antigua `img/` quedan fuera de lo que se publica.

## Modelo de datos (resumen)

- **item**: id, slug, título, tipo, operación (venta/alquiler/anticresis), ciudad, distrito, coordenadas, precio, moneda (PEN/USD), área total/construida, dormitorios, baños, cocheras, piso, antigüedad, estado (estreno/preventa/usado), descripción, características[], asesorId, activo, destacado, fechas de creación y edición, y `media` (portada, galería[], pano360[], dron360[], planos[], tourId).
- **tour**: id, mapas (imagen del catastro, polígono del perímetro en coordenadas 0–1), puntos[] (id, nombre, tipo mano/dron, imagen, x, y, orientación al norte, enlaces a otros puntos).
- **user**: id, nombre, usuario, contraseña (demo), rol (admin/asesor), WhatsApp, activo.
- **lead**: id, itemId, nombre, teléfono, mensaje, fecha, estado (nuevo/contactado/cerrado).

## Fases

| Fase | Entregable | Criterio de aceptación |
|---|---|---|
| **F0** Base | Estructura nueva, `.nojekyll`, vendors descargados, migración de datos, rutas relativas | Abre sin errores en XAMPP y como sitio estático |
| **F1** Datos y sesión | `store.js`, `auth.js`, `seed.json` con ~24 ítems, 3 usuarios y 2 recorridos | Crear o editar algo y recargar conserva el cambio; «Reiniciar demo» restaura todo |
| **F2** Vista cliente | 4 temas, intro animada, hero, filtros (tipo, operación, ciudad, precio, área, texto, orden), tarjetas con carga diferida, vista mapa | Solo se muestran ítems activos; los que tienen recorrido van primero con insignia «Recorrido 360» |
| **F3** Detalle | Galería con lightbox, pestañas Fotos / 360 / Dron / Planos / Recorrido (solo las que tengan contenido), ficha técnica, mapa, WhatsApp y formulario | Enlace compartible; el formulario genera un lead visible en los paneles |
| **F4** Recorrido inmersivo | Escenas Pannellum enlazadas, minimapa con alternancia catastro ↔ simplificado, punto actual, cono de visión, lista de puntos, filtro mano/dron | Ambas demos se recorren completas, en escritorio y en móvil |
| **F5** Panel admin | Usuarios (CRUD + activar/desactivar), ítems (activar/desactivar, destacar), leads, exportar/importar y reinicio | Un asesor desactivado no puede entrar; un ítem desactivado desaparece del listado |
| **F6** Panel asesor | CRUD de ítems con todos los campos, carga de medios por URL o archivo (comprimido en el navegador), vista previa, leads | Un ítem nuevo aparece en el listado con su galería y sus 360 |
| **F7** Imágenes | Marcadores SVG mientras no existan las fotos; script que convierte tus imágenes a WebP con miniaturas | Peso de la portada < 120 KB y de la miniatura < 40 KB |
| **F8** QA y publicación | Pruebas en XAMPP, GitHub Pages y móvil; Lighthouse; README con pasos de despliegue | Lighthouse con Rendimiento ≥ 90 y Accesibilidad ≥ 90 en el listado |

Además, durante todas las fases se va escribiendo `docs/PLAN_VERSION_FINAL.md`, el plan del producto final sin atarlo a un framework.

## Rendimiento (para que la vista premium no pese)

- Sin frameworks. Pannellum y Leaflet se cargan solo cuando se necesitan.
- Animaciones solo con CSS `transform`/`opacity`. La intro no bloquea la carga, porque el listado se pinta detrás del telón.
- Imágenes con `srcset` (600 / 1600 px), `loading="lazy"` y un color de fondo dominante mientras cargan.
- Fuentes: una sola familia serif (para los títulos) + la fuente del sistema, ambas con `font-display: swap`.

## Credenciales de la demo (se mostrarán en el login)

- Admin: `admin` / `admin123`
- Asesores: `asesor1` / `asesor123` y `asesor2` / `asesor123`

> Aviso: la autenticación es **simulada** en el navegador y no sirve como seguridad real. En la versión final la reemplaza un backend con contraseñas hasheadas y sesiones.

## Supuestos (avísame si alguno no aplica)

- **Garage** es un garaje cerrado individual y **cochera** es un espacio de estacionamiento en edificio.
- Ciudades de la demo: Cusco, Arequipa y Lima.
- Precios en S/ o US$ según el ítem. En anticresis se muestra el monto y el plazo.
