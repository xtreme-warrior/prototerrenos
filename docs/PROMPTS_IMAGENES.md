# Prompts de imágenes para el prototipo

Las imágenes son **solo de ejemplo** para la demo. Genéralas con cualquier agente de IA y guárdalas con el **nombre y la carpeta exactos** que se indican. El prototipo las carga desde esas rutas.

## Reglas comunes (añádelas a TODOS los prompts)

> Fotografía inmobiliaria profesional y fotorrealista, ambientada en una ciudad andina del Perú (estilo Cusco/Arequipa), luz natural de día o de hora dorada, colores naturales. **Sin personas, sin texto, sin marcas de agua, sin logotipos ni placas legibles.** Lente gran angular sin distorsión exagerada, líneas verticales rectas, nitidez alta.

| Tipo de archivo | Relación | Tamaño de entrega | Formato |
|---|---|---|---|
| Portada (tarjeta del listado) | 16:10 | 1600 × 1000 px | JPG, calidad 80, < 350 KB |
| Galería | 3:2 | 1800 × 1200 px | JPG, calidad 80, < 450 KB |
| 360 de mano (equirectangular) | **2:1 exacto** | 6000 × 3000 px (mínimo 4096 × 2048) | JPG, calidad 80, < 3 MB |
| 360 de dron (equirectangular) | **2:1 exacto** | 6000 × 3000 px (mínimo 4096 × 2048) | JPG, calidad 80, < 3 MB |
| Plano | 3:2 | 2400 × 1600 px | PNG (o JPG si pesa más de 1 MB) |
| Hero premium (escritorio) | 16:9 | 2560 × 1440 px | JPG, calidad 75, < 500 KB |
| Hero premium (móvil) | 9:16 | 1080 × 1920 px | JPG, calidad 75, < 400 KB |

No hace falta que conviertas a WebP ni que generes miniaturas: de eso me encargo yo con un script.

**Nota sobre las 360:** las imágenes equirectangulares deben **cerrar sin costura** entre el borde izquierdo y el derecho, y el horizonte debe quedar en el centro vertical exacto. Los generadores generales suelen fallar en esto. Usa uno especializado en panoramas 360 o *skyboxes* (por ejemplo, Blockade Labs Skybox AI) o un modelo que admita explícitamente el modo «equirectangular 360». Si el resultado tiene costura, igual sirve para la demo.

Prioridad: **P1** = imprescindible para la demo · **P2** = recomendable · **P3** = opcional.

---

## Recorridos inmersivos (2 ejemplos)

Cada recorrido tiene dos vistas del mapa, que se alternan con un botón:
1. **Catastro / plano real**: la imagen que generas tú (A2 y H2).
2. **Plano simplificado**: solo el perímetro y los puntos con sus nombres. **Lo dibujo yo en SVG**, no hay que generarlo.

Los puntos se ubican por coordenadas sobre el plano, así que **la distribución que describe cada prompt debe respetarse** para que el recorrido sea coherente.

---

## A. Recorrido 1: terreno «Lote Valle Sagrado», 2 500 m² (360 de dron + 360 de mano) — P1

Todas las imágenes de este bloque representan **el mismo terreno** y deben ser coherentes entre sí. Descripción fija para pegar en cada prompt:

> Terreno rectangular plano de 50 × 50 m en un valle andino verde, rodeado de montañas altas con algo de nieve en las cumbres. Lindero marcado con estacas de madera y alambre. Lado SUR: camino de tierra afirmada con una tranquera (portón) de madera al centro. Lado ESTE: hilera de eucaliptos altos. Lado NORTE: pequeño riachuelo con piedras y arbustos. Lado OESTE: terreno de cultivo vecino y, al fondo, una casa de adobe con techo de tejas. Pasto corto con algunas flores silvestres amarillas. Cielo azul con nubes cúmulo.

Carpeta: `assets/items/valle-sagrado/`

| # | Archivo | Prompt (agrega la descripción fija y las reglas comunes) |
|---|---|---|
| A1 | `cover.jpg` (1600×1000) | Vista aérea oblicua desde un dron a unos 40 m de altura, mirando hacia el norte, con el lote completo visible y la tranquera en primer plano. |
| A2 | `catastro.png` (2400×1600) | **Plano catastral** 2D cenital, con el norte arriba y el estilo de un plano de catastro municipal peruano: fondo blanco, parcelas vecinas delimitadas con líneas finas negras, el **lote cuadrado del centro resaltado** con relleno amarillo pálido y borde rojo grueso, camino al sur como franja gris, riachuelo al norte como línea azul, eucaliptos al este como círculos verdes pequeños, flecha de norte y escala gráfica. Números de parcela ilegibles o ausentes, **sin texto legible**. El lote ocupa el 60 % central de la imagen. Ilustración técnica plana, no fotografía. |
| A3 | `360-p1-entrada.jpg` (6000×3000) | Panorama 360 equirectangular tomado a 1,6 m del suelo **justo dentro de la tranquera** (centro del lado sur). Mirando al norte se ve el lote completo; detrás quedan la tranquera y el camino. |
| A4 | `360-p2-centro.jpg` (6000×3000) | Panorama 360 equirectangular a 1,6 m del suelo en el **centro del lote**. Los eucaliptos quedan al este, el riachuelo al norte y la tranquera al sur, a 25 m. |
| A5 | `360-p3-riachuelo.jpg` (6000×3000) | Panorama 360 equirectangular a 1,6 m del suelo en la **esquina noreste**, junto al riachuelo y a los eucaliptos. Primer plano de agua y piedras. |
| A6 | `360-p4-oeste.jpg` (6000×3000) | Panorama 360 equirectangular a 1,6 m del suelo en el **centro del lado oeste**, con el cultivo vecino y la casa de adobe detrás. |
| A7 | `360-d1-dron-60m.jpg` (6000×3000) | Panorama 360 equirectangular **aéreo de dron a 60 m de altura sobre el centro del lote**: el lote se ve cuadrado debajo, el valle y las montañas en el horizonte, y arriba el cielo completo. |
| A8 | `360-d2-dron-25m.jpg` (6000×3000) | Panorama 360 equirectangular **aéreo de dron a 25 m sobre la tranquera** (lado sur): el camino de acceso y el lote se ven en detalle. |
| A9 | `galeria-01.jpg` (1800×1200) | Fotografía a nivel del suelo desde el camino hacia la tranquera, con el lote detrás. |
| A10 | `galeria-02.jpg` (1800×1200) | Detalle del riachuelo con los eucaliptos y las montañas de fondo. |
| A11 | `galeria-03.jpg` (1800×1200) | Atardecer dorado sobre el lote, mirando al oeste. |

Nombres de los puntos en el recorrido: P1 «Ingreso», P2 «Centro del lote», P3 «Riachuelo», P4 «Lindero oeste», D1 «Vista aérea 60 m», D2 «Vista aérea acceso».

---

## H. Recorrido 2: «Departamento Mirador», 3 dormitorios, 110 m² (360 de mano) — P1

Todas las imágenes de este bloque representan **el mismo departamento**. Descripción fija para pegar en cada prompt:

> Departamento moderno de 110 m² en un piso 9, en una ciudad andina, recién entregado y amoblado en estilo contemporáneo cálido. Piso de madera de roble claro, paredes blancas, carpintería de ventanas negra, cocina blanca con encimera de cuarzo gris claro, luces empotradas cálidas y plantas de interior. Por los ventanales se ve la ciudad y las montañas. Día soleado.

Distribución (norte arriba): ingreso y hall al **sur-centro**; sala al **suroeste** con ventanal y **balcón al oeste**; comedor al **noroeste**, junto a la sala; **cocina abierta al norte-centro**, conectada al comedor; pasillo hacia el **este**; **dormitorio principal al noreste** con baño propio; dos dormitorios secundarios al **sureste**; baño común en el pasillo.

Carpeta: `assets/items/depa-mirador/`

| # | Archivo | Prompt (agrega la descripción fija y las reglas comunes) |
|---|---|---|
| H1 | `cover.jpg` (1600×1000) | Sala-comedor desde la esquina, con el ventanal y el balcón; vista amplia y luminosa. |
| H2 | `plano.png` (2400×1600) | **Plano arquitectónico de distribución 2D** cenital de este departamento, con el norte arriba y exactamente la distribución descrita. Muros en negro grueso, puertas con arco de giro, ventanas en línea doble, mobiliario simplificado en gris claro y pisos de madera con textura sutil en las áreas sociales. Fondo blanco, **sin texto ni cotas legibles**, flecha de norte. |
| H3 | `360-p1-hall.jpg` | Panorama 360 equirectangular a 1,5 m del suelo en el **hall de ingreso**: la puerta de entrada detrás, la sala hacia el oeste y el pasillo hacia el este. |
| H4 | `360-p2-sala.jpg` | Panorama 360 equirectangular en el **centro de la sala**, con sofá, alfombra y TV; el ventanal y el balcón al oeste. |
| H5 | `360-p3-comedor.jpg` | Panorama 360 equirectangular en el **comedor**, con mesa para 6 y lámpara colgante; la cocina abierta visible al este. |
| H6 | `360-p4-cocina.jpg` | Panorama 360 equirectangular en la **cocina abierta**, con isla, electrodomésticos de acero y vista al comedor. |
| H7 | `360-p5-balcon.jpg` | Panorama 360 equirectangular en el **balcón**: baranda de vidrio, vista a la ciudad y las montañas, y la sala visible a través del ventanal. |
| H8 | `360-p6-dormitorio.jpg` | Panorama 360 equirectangular en el **dormitorio principal**, con cama king, clóset de madera, ventana y la puerta del baño propio. |
| H9 | `360-p7-bano.jpg` | Panorama 360 equirectangular en el **baño principal**, con ducha de vidrio, lavatorio doble y porcelanato gris. |
| H10 | `galeria-01.jpg` (1800×1200) | Cocina vista desde el comedor. |
| H11 | `galeria-02.jpg` (1800×1200) | Dormitorio principal con luz de mañana. |
| H12 | `galeria-03.jpg` (1800×1200) | Vista desde el balcón al atardecer. |

Las 360 de este bloque miden 6000×3000 (2:1). Nombres de los puntos en el recorrido: «Hall», «Sala», «Comedor», «Cocina», «Balcón», «Dormitorio principal», «Baño principal».

---

## B. Portadas por tipo de inmueble — P1

Carpeta: `assets/types/` · 1600 × 1000 px. Cada portada se reutiliza en varios ítems de la demo.

| # | Archivo | Prompt |
|---|---|---|
| B1 | `terreno-urbano.jpg` | Lote urbano vacío y cercado con muro bajo de ladrillo, en una calle residencial asfaltada de Arequipa (casas de sillar blanco a los lados) y el volcán Misti al fondo. |
| B2 | `terreno-campestre.jpg` | Terreno campestre amplio con pasto, árboles dispersos y cerco de piedra, en la campiña andina con colinas verdes. |
| B3 | `departamento.jpg` | Fachada moderna de un edificio residencial de 8 pisos, con balcones de vidrio, acabado de concreto y madera y jardín frontal; vista desde la vereda en hora dorada. |
| B4 | `minidepartamento.jpg` | Interior de un minidepartamento tipo estudio de 35 m², luminoso, con cocina abierta, sofá cama, ventanal y decoración minimalista nórdica. |
| B5 | `casa.jpg` | Casa unifamiliar contemporánea de 2 pisos, con techo a dos aguas de teja roja, jardín delantero y cochera, en una urbanización tranquila. |
| B6 | `garage.jpg` | Garaje cerrado individual con portón seccional metálico abierto, piso de cemento pulido, iluminación LED y espacio para 1 auto; vista desde la entrada. |
| B7 | `cochera.jpg` | Estacionamiento subterráneo de un edificio, con espacios numerados (números sin leer), líneas amarillas, columnas y buena iluminación; un espacio vacío en el centro. |
| B8 | `salon-eventos.jpg` | Salón de eventos vacío y elegante, con piso de porcelanato, lámparas colgantes, ventanales altos y escenario pequeño al fondo; mesas sin montar. |
| B9 | `local-comercial.jpg` | Local comercial a pie de calle con vitrina de vidrio amplia y fachada limpia, vacío y listo para alquilar, en una avenida comercial. |
| B10 | `oficina.jpg` | Oficina vacía de planta libre con piso vinílico tipo madera, ventanales de piso a techo con vista a la ciudad y techo con luminarias lineales. |
| B11 | `deposito.jpg` | Almacén o depósito vacío de techo alto con estructura metálica, portón enrollable y piso de concreto. |

---

## C. Galerías por tipo — P2

Carpeta: `assets/types/galeria/` · 1800 × 1200 px · 3 imágenes por tipo, con el nombre `{tipo}-01.jpg`, `{tipo}-02.jpg` y `{tipo}-03.jpg`.

Usa el prefijo de la primera columna tal cual. Por ejemplo, `garage-01.jpg` sirve para garage, cochera y depósito.

| Prefijo `{tipo}` | 01 | 02 | 03 |
|---|---|---|---|
| `departamento` | Sala-comedor amoblada con ventanal | Cocina moderna con isla | Dormitorio principal con baño incorporado |
| `minidepartamento` | Zona de estar | Kitchenette | Baño moderno |
| `casa` | Sala de doble altura | Jardín posterior con parrilla | Dormitorio infantil |
| `local-comercial` | Interior vacío desde la entrada | Baño y depósito posterior | Fachada de noche iluminada |
| `salon-eventos` | Salón montado para boda | Cocina industrial de apoyo | Terraza exterior |
| `oficina` | Sala de reuniones | Kitchenette de oficina | Recepción |
| `garage` | Acceso vehicular | Detalle del portón o la rampa | Vista general interior |
| `terreno-urbano` | Vista desde la esquina | Detalle del cerco de ladrillo | Vista del barrio |
| `terreno-campestre` | Vista desde el camino | Detalle del cerco de piedra | Vista de la campiña |

Esto suma 27 imágenes.

---

## D. 360 de mano adicionales (ítems no destacados) — P2

Carpeta: `assets/types/360/` · 6000 × 3000 px equirectangular, tomada a 1,5 m del suelo y en el centro del ambiente.

| # | Archivo | Prompt |
|---|---|---|
| D3 | `local-comercial.jpg` | Panorama 360 equirectangular del interior vacío de un local comercial con vitrina a la calle. |
| D4 | `salon-eventos.jpg` | Panorama 360 equirectangular de un salón de eventos elegante y vacío. |
| D5 | `oficina.jpg` | Panorama 360 equirectangular de una oficina vacía de planta libre. |

## E. 360 de dron adicional — P3

| # | Archivo | Prompt |
|---|---|---|
| E1 | `assets/types/360/terreno-urbano-dron.jpg` | Panorama 360 equirectangular aéreo de dron a 40 m sobre un lote urbano vacío en Arequipa, con la ciudad de sillar alrededor y el volcán Misti en el horizonte. |

## F. Planos — P2

Carpeta: `assets/types/planos/` · 2400 × 1600 px PNG · estilo de plano arquitectónico 2D cenital, líneas gris oscuro sobre fondo blanco, mobiliario simplificado en gris claro, **sin texto ni cotas legibles**.

| # | Archivo | Prompt |
|---|---|---|
| F2 | `minidepartamento.png` | Plano de planta de un estudio de 35 m² con baño y kitchenette. |
| F3 | `local-comercial.png` | Plano de planta de un local comercial rectangular de 80 m², con vitrina frontal, baño y depósito al fondo. |
| F4 | `assets/items/depa-mirador/plano-isometrico.png` | Plano **isométrico 3D** del «Departamento Mirador» (bloque H), con muros a media altura, pisos de madera y mobiliario, en render limpio sobre fondo blanco. (P3) |

## G. Vista premium y branding — P1

| # | Archivo | Tamaño | Prompt |
|---|---|---|---|
| G1 | `assets/brand/hero-desktop.jpg` | 2560×1440 | Fotografía cinematográfica al atardecer de un departamento de lujo con ventanal de piso a techo que mira a una ciudad andina iluminada y a las montañas. Interior en penumbra cálida con acentos dorados, gran profundidad. Dejar el **tercio izquierdo oscuro y limpio** para superponer texto. |
| G2 | `assets/brand/hero-mobile.jpg` | 1080×1920 | La misma escena que G1 en composición vertical, con el **tercio inferior oscuro** para superponer texto. |
| G3 | `assets/brand/og-share.jpg` | 1200×630 | La misma escena que G1, más centrada, para la vista previa al compartir el enlace. |

El logotipo y los íconos los hago yo en SVG; no hace falta generarlos.

---

## Resumen de cantidades

| Bloque | Cantidad | Prioridad |
|---|---|---|
| A. Recorrido terreno | 11 | P1 |
| H. Recorrido departamento | 12 | P1 |
| B. Portadas por tipo | 11 | P1 |
| G. Hero y branding | 3 | P1 |
| C. Galerías | 27 | P2 |
| D. 360 de mano | 3 | P2 |
| F. Planos | 2 (+1 en P3) | P2 |
| E. 360 de dron extra | 1 | P3 |

Mientras no estén listas, el prototipo usará marcadores livianos (degradados y SVG), así que puedes ir entregándolas de a poco.
