# Plan de trabajo: versión final del portal inmobiliario con recorridos 360°

> Documento de arranque para un proyecto nuevo. Es **agnóstico de framework**: define qué construir, con qué reglas y en qué orden, pero deja la elección de tecnologías a la Fase 0 (sección 7), con criterios explícitos para decidir.
> Este plan sale del prototipo estático `test/` (diciembre de 2026), que validó la experiencia de usuario y el modelo de datos.

---

## 1. Visión

Un portal donde una inmobiliaria publica **todo tipo de espacios** (terrenos, departamentos, casas, garajes, cocheras, salones, locales, oficinas, depósitos) en **venta, alquiler o anticresis**, y donde el cliente vive una **experiencia premium**: fotos de alta calidad, fotos 360 de mano y de dron, planos, y **recorridos inmersivos** que conectan puntos 360 sobre el catastro o el plano.

Objetivos medibles para la v1.0:

| Objetivo | Métrica |
|---|---|
| Carga rápida pese a la estética premium | LCP < 2,5 s y CLS < 0,1 en 4G (p75 de Core Web Vitals) |
| Convertir visitas en contactos | ≥ 3 % de las fichas vistas generan un lead (WhatsApp o formulario) |
| Que el asesor sea autónomo | Publicar un ítem completo, con medios, en < 10 min |
| Que se encuentre en buscadores | Fichas indexables con datos estructurados `RealEstateListing` |

## 2. Lo que validó el prototipo (no rediscutir)

1. **Tres superficies**: sitio público premium, panel de administrador y panel de asesor comercial.
2. **Temas visuales**: Dark Luxury por defecto, más Glass Blue, Andino Natural y Light Editorial. Todos se construyen con variables de diseño (*design tokens*), sin duplicar CSS.
3. **Intro animada** (logo trazado + telón, unos 1,8 s): se puede saltar, aparece una vez por sesión y respeta `prefers-reduced-motion`. No bloquea el contenido.
4. **Ficha** en URL propia que se puede compartir, con pestañas: Recorrido · 360 · Dron · Planos · Fotos.
5. **Recorrido inmersivo**: Pannellum (o equivalente) con escenas enlazadas. El minimapa alterna **catastro/plano real ↔ plano simplificado** (perímetro + puntos con nombre), y muestra el punto actual y un cono de visión. Las flechas se calculan desde las coordenadas del plano y `northOffset`.
6. **Contacto**: WhatsApp con mensaje prellenado + formulario de interés. Ambos generan un *lead* asociado al ítem y al asesor.
7. **Mapa** con OpenStreetMap: pines por operación en el listado y ubicación referencial en la ficha.
8. **Permisos validados**: el asesor edita todos los ítems y el admin activa/desactiva, destaca y gestiona usuarios.

## 3. Roles y permisos (RBAC)

| Acción | Visitante | Cliente registrado (v1.1) | Asesor | Supervisor (opcional) | Admin |
|---|:-:|:-:|:-:|:-:|:-:|
| Ver ítems publicados, recorridos, mapa | ✔ | ✔ | ✔ | ✔ | ✔ |
| Enviar interés / WhatsApp | ✔ | ✔ | — | — | — |
| Guardar favoritos y alertas de búsqueda | — | ✔ | — | — | — |
| Crear y editar ítems | — | — | ✔ (todos)* | ✔ | ✔ |
| Subir medios y vincular recorridos | — | — | ✔ | ✔ | ✔ |
| Publicar / despublicar, destacar | — | — | ✖* | ✔ | ✔ |
| Eliminar ítems (borrado lógico) | — | — | ✖ | ✖ | ✔ |
| Ver y gestionar leads | — | — | Propios (+ todos si se habilita) | Todos | Todos |
| Gestionar usuarios y roles | — | — | — | — | ✔ |
| Configuración, auditoría, respaldos | — | — | — | — | ✔ |

\* Configurable: el flujo «el asesor crea → el admin aprueba» queda detrás de un *setting* (`requireApproval`).
**Todas las reglas se verifican en el servidor**; la interfaz solo oculta lo que no corresponde.

## 4. Requisitos funcionales por módulo

### 4.1 Sitio público
- Home premium: intro, hero con buscador (operación, tipo, ciudad y texto), cifras animadas, carrusel de recorridos destacados y catálogo.
- Catálogo: filtros (tipo, operación, ciudad/distrito, rango de precio con moneda, área, dormitorios, «solo 360»), orden y paginación o *scroll* incremental. Los filtros se reflejan en la URL para poder compartirlos y que los indexe el buscador.
- Vista mapa con agrupación de pines (*clustering*) y búsqueda en el área visible (v1.1).
- Ficha: mosaico + *lightbox*, pestañas de experiencia, ficha técnica, características, mapa, asesor, contacto, ítems similares y botón compartir.
- SEO: URLs con *slug* (`/propiedad/departamento-mirador-cayma-123`), metadatos Open Graph, `sitemap.xml`, datos estructurados y páginas renderizadas en servidor o pregeneradas (SSR/SSG).
- Selector de tema persistente. Idioma: español (preparar i18n para inglés en v1.2).

### 4.2 Recorridos inmersivos
- **Visor**: escenas equirectangulares; dos capas (a pie y dron); minimapa con dos vistas; cono de visión; autorrotación; pantalla completa; soporte táctil y giroscopio en móvil.
- **Formato de intercambio** (sección 6.3): el editor de recorridos lo hará el cliente en un software dedicado, así que la plataforma **importa y valida** recorridos en JSON + imágenes (ZIP).
- Editor básico dentro del panel (v1.1): colocar puntos sobre el plano, enlazarlos y fijar `northOffset` con una vista previa en vivo.
- Imágenes 360 en **multirresolución** (mosaicos o *cube tiles*) para cargar rápido en móvil.

### 4.3 Panel del asesor
- Lista de ítems con búsqueda, filtros y estado (borrador · pendiente · publicado · despublicado · vendido/alquilado).
- Editor por secciones: datos generales, medidas, ubicación (seleccionar en el mapa + dirección), precio (moneda, plazo de anticresis, «precio a consultar»), características (catálogo + texto libre), medios y recorrido.
- Medios: subida múltiple con arrastre, reordenar, portada, descripción alternativa (*alt*) obligatoria, validación de 2:1 para 360 y progreso de carga.
- Leads: bandeja con estados (nuevo → contactado → visita → cerrado/perdido), notas y recordatorios.
- Historial de cambios del ítem.

### 4.4 Panel del administrador
- Dashboard: ítems por estado, tipo y operación; leads por canal y asesor; ítems más vistos.
- Usuarios: crear, invitar por correo, activar/desactivar, rol y restablecer contraseña.
- Moderación: publicar, despublicar, destacar y ordenar destacados.
- Catálogos: tipos, ciudades/distritos (ubigeo), características y estados.
- Configuración: marca, WhatsApp por defecto, tema por defecto, `requireApproval`, tipo de cambio de referencia.
- Auditoría (quién cambió qué y cuándo) y exportación CSV/JSON.

### 4.5 Leads y notificaciones
- Captura con consentimiento explícito de tratamiento de datos (Ley N.º 29733 de Protección de Datos Personales del Perú) y protección anti-spam (*honeypot* + límite de envíos o *captcha* invisible).
- Aviso al asesor por correo (y, opcionalmente, por WhatsApp Business API en v1.2).
- Registro de clics en WhatsApp como evento, no como lead completo.

## 5. Requisitos no funcionales

| Área | Requisito |
|---|---|
| Rendimiento | LCP < 2,5 s; JS inicial del sitio público < 100 KB comprimido; librerías 360 y mapas cargadas bajo demanda; imágenes AVIF/WebP con `srcset`; CDN |
| Seguridad | OWASP ASVS nivel 2; contraseñas con Argon2id/bcrypt; sesiones en cookie `HttpOnly`/`Secure`/`SameSite`; CSRF; límite de intentos de login; RBAC en servidor; validación MIME y re-encodificación de toda imagen subida; CSP estricta; registros de auditoría |
| Accesibilidad | WCAG 2.2 AA: contraste en los 4 temas, foco visible, navegación por teclado en visor y lightbox, `alt` obligatorio |
| Disponibilidad | 99,5 % mensual; respaldos diarios de la BD y del almacenamiento de objetos, retenidos 30 días; restauración probada |
| Observabilidad | Logs estructurados, métricas, alertas y monitoreo de errores del frontend |
| Privacidad | Política de privacidad, consentimiento, derecho de supresión de leads y analítica sin datos personales innecesarios |
| Mantenibilidad | Tipado estático, *lint*, pruebas automatizadas en CI y migraciones versionadas |

## 6. Modelo de datos y contratos

### 6.1 Entidades principales (relacional)

```
users(id, name, email, username, password_hash, role, whatsapp, active, last_login_at, created_at)
properties(id, slug, title, type, asset_variant, operation, status, price, currency, term_years,
           price_on_request, city_id, district, address, lat, lng, area_total, area_built,
           bedrooms, bathrooms, parking, floor, condition, description, featured, featured_order,
           advisor_id, created_by, updated_by, published_at, created_at, updated_at, deleted_at)
property_features(property_id, feature_id | free_text)
media(id, property_id, kind[cover|photo|pano|drone|plan], storage_key, width, height, bytes,
      alt, caption, sort, variants_json, created_at)
tours(id, property_id, name, map_media_id, map_label, aspect, perimeter_json, features_json, start_point_id, version)
tour_points(id, tour_id, name, kind[ground|drone|interior], media_id, x, y, north_offset, altitude, sort)
tour_links(from_point_id, to_point_id)              -- dirigido; el par inverso se crea por defecto
leads(id, property_id, advisor_id, name, phone, email, message, channel, status, consent_at, ip_hash, created_at)
lead_events(id, lead_id, user_id, type, note, created_at)
audit_log(id, user_id, entity, entity_id, action, diff_json, created_at)
settings(key, value_json)
cities(id, name, region, ubigeo, lat, lng)
```

### 6.2 API (REST/JSON, versionada `/api/v1`)

- Público: `GET /properties` (filtros + paginación), `GET /properties/{slug}`, `GET /tours/{id}`, `POST /leads`, `POST /events` (vistas, clics en WhatsApp).
- Autenticación: `POST /auth/login`, `POST /auth/logout`, `POST /auth/password/reset`.
- Asesor: `GET|POST /admin/properties`, `GET|PATCH /admin/properties/{id}`, `POST /admin/properties/{id}/media` (subida firmada), `PATCH /admin/media/{id}`, `POST /admin/tours/import`, `GET|PATCH /admin/leads`.
- Admin: `PATCH /admin/properties/{id}/publish`, `/feature`, `DELETE /admin/properties/{id}`, `CRUD /admin/users`, `GET /admin/audit`, `GET|PUT /admin/settings`, `GET /admin/export`.
- Documentación OpenAPI generada y publicada.

### 6.3 Contrato de importación de recorridos (para el software del cliente)

Un ZIP con `tour.json` + imágenes. `tour.json` (es el mismo formato del prototipo, más una versión):

```json
{
  "schema": "umbral.tour/1",
  "name": "Recorrido Lote Valle Sagrado",
  "map": { "image": "catastro.png", "imageLabel": "Catastro", "aspect": 1.5,
           "perimeter": [[0.3,0.2],[0.7,0.2],[0.7,0.8],[0.3,0.8]],
           "features": [{ "kind": "road|water|trees|wall", "points": [[0.05,0.86],[0.95,0.86]] }] },
  "start": "d1",
  "points": [
    { "id": "d1", "name": "Vista aérea 60 m", "kind": "drone", "altitude": 60,
      "src": "360-d1.jpg", "x": 0.53, "y": 0.47, "northOffset": 0, "links": ["p2"] }
  ]
}
```

Reglas de validación: coordenadas de 0 a 1; imágenes 360 en 2:1 (con tolerancia de ±1 %); `links` que apunten a ids existentes; al menos un punto; `start` válido. La importación es **atómica**: si algo falla, no se guarda nada.

## 7. Arquitectura de referencia (sin elegir producto)

```
[Navegador] ── CDN ──▶ [Frontend renderizado en servidor o pregenerado]
                      │
                      ▼
                 [API de aplicación] ──▶ [BD relacional]
                      │       └──────▶ [Cola de trabajos] ──▶ [Worker de medios]
                      ▼                                          │
              [Almacenamiento de objetos] ◀──────────────────────┘
                      ▲ (subidas firmadas directas desde el navegador)
```

**Decisiones de la Fase 0**, cada una con su criterio:

| Decisión | Opciones típicas | Criterio |
|---|---|---|
| Frontend | Framework con SSR/SSG (basado en componentes) o HTML del servidor + islas de JS | SEO, rendimiento, curva del equipo, reutilizar el CSS del prototipo |
| Backend/API | Cualquier lenguaje con ORM, migraciones y buena gestión de subidas | Experiencia del equipo y del hosting disponible |
| Base de datos | Relacional (PostgreSQL o MySQL/MariaDB) | Consultas geográficas (PostGIS es un plus), respaldos gestionados |
| Almacenamiento | Compatible con S3 + CDN | Costo por GB servido; URLs firmadas |
| Medios | Worker propio (librerías de imágenes) o servicio de transformación | Variantes AVIF/WebP, mosaicos 360, costo |
| Hosting | PaaS, VPS o *serverless* | Presupuesto mensual, operación, región cercana a Perú |
| Autenticación | Propia (sesiones) o proveedor externo | Simplicidad frente a funciones extra (SSO, MFA) |

Salida de la Fase 0: un **ADR** (Architecture Decision Record) por decisión, en `docs/adr/`.

## 8. Pipeline de medios

1. El navegador pide una URL de subida firmada y sube el archivo directo al almacenamiento.
2. El worker lo valida: tipo real, dimensiones y relación 2:1 para las 360. Re-encodifica y elimina los metadatos EXIF de GPS si se pide.
3. Genera variantes: fotos de 400 / 800 / 1600 / 2400 px en AVIF + WebP + JPG; 360 en multirresolución (*cube tiles*) más una vista previa de 2048 px; planos de 1200 / 2400 px.
4. Guarda `variants_json` y el color dominante (para mostrar un marcador mientras carga).
5. El frontend usa `<picture>` con `srcset`.

## 9. Fases y entregables

| Fase | Duración estimada | Entregables | Criterio de salida |
|---|---|---|---|
| **0. Descubrimiento y arquitectura** | 1–2 semanas | ADRs, diagrama, *backlog* priorizado, diseño de BD, sistema de diseño (*tokens* de los 4 temas) | Stack aprobado; *backlog* estimado |
| **1. Base técnica** | 1–2 semanas | Repositorio, CI (lint + tests + build), entornos *dev/staging/prod*, autenticación, RBAC, migraciones, *seed* desde `data/seed.json` del prototipo | Login con roles en *staging* |
| **2. Catálogo y ficha públicos** | 2–3 semanas | Home premium, catálogo con filtros en la URL, mapa, ficha, SEO, *lightbox* | Lighthouse ≥ 90 (rendimiento, accesibilidad y SEO) |
| **3. Medios y visor 360** | 2 semanas | Subidas firmadas, worker, variantes, visor 360/dron, planos | Subir una 360 de 6000 px y verla en móvil en < 3 s |
| **4. Recorridos** | 2 semanas | Importador `umbral.tour/1`, visor con minimapa doble y cono, capas dron/a pie | Las dos demos del prototipo importadas y navegables |
| **5. Panel asesor** | 2–3 semanas | Editor por secciones, medios, estados, leads con notas, historial | Un ítem completo publicado en < 10 min |
| **6. Panel admin** | 1–2 semanas | Dashboard, usuarios, moderación, catálogos, configuración, auditoría, exportación | Todos los permisos de la sección 3 cubiertos por tests |
| **7. Leads y notificaciones** | 1 semana | Consentimiento, anti-spam, correos al asesor, eventos de WhatsApp | Lead de punta a punta probado |
| **8. Calidad y lanzamiento** | 1–2 semanas | Pruebas E2E, pruebas de carga, revisión de seguridad, accesibilidad, analítica, respaldos, *runbook* | Checklist de lanzamiento firmado |
| **v1.1** | — | Editor visual de recorridos, cliente registrado (favoritos y alertas), *clustering* y búsqueda en el área del mapa | — |
| **v1.2** | — | Inglés, WhatsApp Business API, comparador de ítems, multiempresa (si aplica) | — |

## 10. Estrategia de pruebas

- **Unitarias**: reglas de precio, permisos, validación de recorridos y cálculo de rumbo y *pitch* de los hotspots.
- **Integración**: API + BD (con BD efímera en CI).
- **E2E** (navegador automatizado): búsqueda → ficha → lead; asesor crea un ítem; admin lo publica; importación de un recorrido.
- **Regresión visual**: home y ficha en los 4 temas, en escritorio y móvil.
- **Rendimiento**: presupuesto de Lighthouse en CI.
- **Seguridad**: análisis de dependencias, SAST y prueba de subida de archivos maliciosos.

## 11. Migración desde el prototipo

- `data/seed.json` → script de *seed*: `items` → `properties` + `media`; `tours` → `tours` / `tour_points` / `tour_links`; los `users` se recrean con contraseñas nuevas (nunca se migran las de la demo).
- Se reutilizan `assets/` (imágenes generadas) y `docs/PROMPTS_IMAGENES.md`.
- Se reutilizan el **CSS de temas** (variables) y los iconos SVG del prototipo como base del sistema de diseño.
- Las reglas del recorrido (`js/tour.js`: cálculo de *yaw*/*pitch*, cono de visión, plano simplificado) se portan tal cual.

## 12. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Fotos 360 pesadas en móvil | Multirresolución + vista previa + carga bajo demanda |
| Imágenes 360 de IA con costuras o horizonte torcido | Validación al subir + guía para fotógrafos; usar fotos reales en producción |
| `northOffset` mal calibrado | Herramienta de calibración en el editor (alinear con el plano) |
| Spam en formularios | *Honeypot*, límite de envíos y *captcha* invisible |
| Dependencia de mosaicos OSM | Proveedor con SLA o caché propia si crece el tráfico |
| Alcance creciente | *Backlog* priorizado y v1.1/v1.2 explícitas |

## 13. Preguntas abiertas para la Fase 0

1. ¿Una sola inmobiliaria o varias (multiempresa)?
2. ¿Presupuesto mensual de hosting y dominio propio?
3. ¿Hace falta flujo de aprobación (`requireApproval`) desde el día uno?
4. ¿Se mostrará la ubicación exacta o solo aproximada (privacidad del propietario)?
5. ¿Se necesitan reportes para propietarios (vistas de su inmueble)?
6. ¿Cómo y cuándo exportará recorridos el software propio (formato definitivo, nombres de archivo)?

## 14. Instrucción sugerida para iniciar el proyecto nuevo

> «Vamos a construir la versión final del portal descrito en `PLAN_VERSION_FINAL.md`. Empieza por la Fase 0: propón el stack con un ADR por decisión según los criterios de la sección 7, el esquema de base de datos de la sección 6.1 y el *backlog* de la Fase 1. Usa como referencia de UX el prototipo (carpeta `test/`) y sus datos `data/seed.json`.»
