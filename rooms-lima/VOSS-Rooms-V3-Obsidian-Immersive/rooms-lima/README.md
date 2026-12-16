# VOSS Rooms — Lima · v2.0.0 «Obsidian Glass»

Directorio informativo de establecimientos y agendas de póker de Lima, integrado en vosspoker.org.

- Ruta pública prevista: `https://vosspoker.org/rooms-lima`
- Vista local: `http://localhost:8080/rooms-lima/` (ver «Ejecución local»)
- Estado: **V2 (rediseño visual Obsidian Glass) con datos de demostración**. No está desplegada.

Para editar contenidos (salas, horarios, fotos, contacto) lee **[CONTENT-GUIDE.md](CONTENT-GUIDE.md)**.
Las pruebas realizadas y sus resultados están en **[QA.md](QA.md)**.

---

## 1. Tecnología

Sigue la misma tecnología que el resto del sitio: **HTML + CSS + JavaScript sin framework ni proceso de compilación**, servido por Apache.

- Módulos ES nativos (`<script type="module">`). Ninguna dependencia npm.
- Iconos SVG en línea basados en [Lucide](https://lucide.dev) (licencia ISC).
- Tipografías Manrope (titulares) e Inter (interfaz y datos), desde Google Fonts, igual que otras secciones del sitio.
- Navegación por hash (`#/`, `#/salas`, `#/sala/<slug>`, `#/mas`): no necesita reglas de reescritura en el servidor y es compatible con el gesto «atrás».

## 2. Estructura

```
rooms-lima/
├── index.html              Shell de la página: metadatos SEO/OG, cabecera, navegación, diálogos
├── app.js                  Punto de entrada: carga main.js y muestra un error amable si algo falla
├── main.js                 Estado, enrutador, vistas, eventos, reloj de Lima
├── data/
│   ├── catalog.js          ★ CATÁLOGO EDITABLE (salas reales, horarios, confirmaciones, vocabularios)
│   ├── demo.js             Seis salas ficticias y horarios generados alrededor de hoy
│   └── config.js           Contacto editorial (WhatsApp), versión, reglas globales
├── components/             Piezas de interfaz (funciones que devuelven HTML)
│   ├── agenda.js           Filas de la agenda y elementos de programación de la ficha
│   ├── calendar.js         Selector semanal y calendario mensual
│   ├── carousel.js         Carrusel manual de fotografías (scroll-snap nativo)
│   ├── filters.js          Estado y formulario de filtros
│   ├── icons.js            Iconos SVG
│   ├── more.js             Pantalla «Más»
│   ├── rooms.js            Tarjetas del directorio y ficha de establecimiento
│   ├── sheet.js            Bottom sheets y modal (sobre <dialog> nativo)
│   ├── ui.js               Insignias de estado, logotipos con luz de identidad, modalidades, fotos, contacto
│   └── glass.js            Cristal interactivo (luz bajo el cursor / al tocar), pausa de la luz ambiental, teclado
├── utilities/
│   ├── time.js             Fechas y horas siempre en America/Lima (nunca la zona del dispositivo)
│   ├── status.js           Sistema de estados editoriales y temporales
│   ├── store.js            Une catálogo + demo, valida y expande horarios semanales
│   ├── contact.js          Enlaces de WhatsApp
│   └── text.js             Escapado HTML, búsqueda sin tildes, plantillas
├── styles/
│   ├── tokens.css          Variables de diseño (color, tipografía, espaciado, radios, movimiento)
│   ├── app.css             Estructura y componentes V1 (incluye el calendario aprobado, sin cambios)
│   └── glass.css           Capa visual V2 Obsidian Glass (luz ambiental, cristal, logotipos, navegación flotante)
├── assets/
│   ├── brand/              Logotipo VOSS recortado del original (assets/logo-web.jpeg) e imagen OG
│   ├── rooms/<slug>/       Una carpeta por establecimiento (logotipo y fotografías)
│   └── placeholders/       Imágenes ilustrativas temporales (WebP 1280 y 640 px, 16:10)
├── documentation/screenshots/  Capturas de QA
├── tools/serve.mjs         Servidor local de vista previa (solo desarrollo)
├── README.md · CONTENT-GUIDE.md · QA.md
```

## 3. Arquitectura

```
data/catalog.js ─┐
data/demo.js ────┼─► utilities/store.js ─► main.js ─► components/* ─► DOM
data/config.js ──┘        (validación,         (estado, rutas,
                           expansión semanal,    reloj de Lima)
                           excepciones)
```

- **Una sola fuente de datos.** Agenda, directorio y fichas consumen el mismo `store`. Los componentes no contienen datos.
- **Horarios**: fecha única o semanal (`weekdays` + vigencia `validFrom`/`validUntil`). Una excepción (`overrides`) cambia o cancela un día concreto de un horario semanal.
- **Estados** (`utilities/status.js`): el catálogo fija el estado editorial (publicado, confirmado, pendiente, modificado, cancelado). Sobre él se calculan:
  - *Inicio previsto*: la hora de Lima alcanzó la hora anunciada. Nunca se interpreta como actividad en curso.
  - *Actividad confirmada*: solo mientras una confirmación manual (`updates`) esté vigente (90 min por defecto, configurable). Al expirar se muestra como expirada y el registro vuelve a su estado editorial.
- **Reloj**: cada 20 s (y al volver a la pestaña) se recalculan estados. A medianoche de Lima, si el usuario estaba en «Hoy», la agenda pasa al nuevo día.
- **Persistencia**: fecha seleccionada, filtros y búsqueda se guardan en `sessionStorage` (solo durante la sesión, en el dispositivo). Sin cookies, sin cuentas, sin analítica.
- **Errores**: si un módulo o el catálogo no carga, se muestra «No pudimos cargar la información.» con botón de reintento. Registros mal formados se omiten y se avisa solo en la consola del navegador.

## 4. Ejecución local

Requiere Node.js 18 o superior (no instala nada).

```bash
# desde la raíz del repositorio
node rooms-lima/tools/serve.mjs
# abre http://localhost:8080/rooms-lima/
```

El servidor sirve la raíz del repositorio para que funcionen las mismas rutas absolutas que en producción (`/rooms-lima/…`, `/favicon.ico`, `/assets/favicon/…`). Cualquier otro servidor estático en la raíz sirve igual (los módulos ES no funcionan abriendo el archivo con `file://`).

## 5. Integración con vosspoker.org

- **No se modificó ningún archivo fuera de `rooms-lima/`.**
- Apache sirve `rooms-lima/index.html` para `/rooms-lima/` (índice de directorio) y redirige `/rooms-lima` → `/rooms-lima/` (comportamiento por defecto de `mod_dir`). La regla actual de `.htaccess` no interfiere porque solo actúa cuando la ruta no es un directorio.
- La página no carga estilos ni scripts globales del sitio: no hereda barra promocional, ventana del libro ni otros elementos comerciales.
- Enlazarla desde la página principal queda a decisión del propietario (no se hizo).

## 6. Dependencias

Ninguna en tiempo de ejecución salvo Google Fonts (si no carga, se usan fuentes del sistema). Sin paquetes npm. Las herramientas de QA (Playwright, axe-core, Lighthouse) se usaron fuera del repositorio y no forman parte del proyecto.

## 7. Componentes principales

| Componente | Archivo | Notas |
|---|---|---|
| Encabezado (logo VOSS + Rooms, «Lima, Perú», calendario) | `index.html`, `glass.css` | 64 px móvil / 72 px escritorio, logo VOSS 40/46 px, aviso global «Entorno de demostración» |
| Navegación inferior flotante (Agenda · Salas · Más) | `index.html`, `glass.css` | Cápsula de cristal separada 16 px de los bordes, indicador lima deslizante, se aparta con el teclado; en escritorio, navegación superior |
| Selector semanal | `calendar.js › weekStrip` | Pulsar, flechas, gesto horizontal, «Hoy», días sin horarios atenuados |
| Calendario mensual | `calendar.js › monthCalendar` | Bottom sheet en móvil, panel lateral en escritorio; teclado (flechas, RePág/AvPág) |
| Agenda cronológica | `agenda.js` | Tarjetas de cristal: logotipo 62 px, nombre en 2 líneas, hora destacada, modalidades; solo marca estados que requieren atención. Agrupa Mañana/Tarde/Noche con ≥ 5 registros |
| Filtros | `filters.js`, `sheet.js` | Chips rápidos multiselección NLH · PLO4 · PLO5 · PLO6 · Double Board; panel con fecha, modalidad, formato, distrito y estado; contador en vivo |
| Directorio | `rooms.js › roomCard` | Foto que se funde con el cristal, logotipo superpuesto con luz de identidad, descripción, modalidades |
| Ficha | `rooms.js › roomDetail` | Carrusel manual, logotipo de 90/108 px, programación con estado y procedencia, «El equipo», referencia aproximada, correcciones |
| Ampliación de fotos | `carousel.js` + `#lightbox` | Abre en la foto actual |
| Estados | `status.js`, `ui.js › statusBadge` | Icono + texto + color; nunca solo color |

## 8. Sistema de diseño

Todos los valores están en `styles/tokens.css`. Los tokens V1 (primera parte del archivo) no cambiaron: el calendario aprobado los sigue usando. Los parámetros V2 están en el bloque **OBSIDIAN GLASS** (prefijo `--og-`).

### 8.1 Obsidian Glass (V2)

Capas de profundidad: 0 fondo obsidiana · 1 luz esmeralda principal · 1 luz verde bosque secundaria · 2 reflejo champagne · 3 textura microscópica · 4 cristal · 5 contenido · 6 logotipos iluminados · 7 navegación flotante · 8 paneles.

| Qué ajustar | Token | Valor |
|---|---|---|
| Intensidad luz principal / secundaria / champagne | `--og-light-main` / `--og-light-second` / `--og-light-champagne` | 0.62 / 0.46 / 0.09 |
| Ciclo de cada luz | `--og-light-main-cycle` / `-second-cycle` / `-champagne-cycle` | 28 s / 36 s / 45 s |
| Textura y viñeta | `--og-grain` / `--og-vignette` | 0.045 / 0.55 |
| Opacidad del cristal (tarjetas) | `--og-glass-alpha` | 0.5 (menos = más transparente) |
| Opacidad barras / paneles (con desenfoque) | `--og-glass-alpha-bar` / `--og-glass-alpha-sheet` | 0.6 / 0.84 |
| Desenfoque (solo barras y paneles) | `--og-blur` | 22px |
| Reflejo interior / borde superior / borde inferior / destello de esquina | `--og-glass-sheen` / `--og-edge-top` / `--og-edge-bottom` / `--og-edge-corner` | 0.075 / 0.24 / 0.035 / 0.42 |
| Luz de identidad del logotipo (cercana / lejana) | `--og-logo-glow-near` / `--og-logo-glow-far` | 0.5 / 0.26 |
| Reflejo de identidad sobre la tarjeta | `--og-card-wash` | 0.16 |
| Luz interactiva (cursor / toque) | `--og-spot` | 0.11 |
| Respuesta táctil / recuperación / luz / elevación / indicador | `--og-press-in` / `--og-press-out` / `--og-light-in` / `--og-lift` / `--og-indicator` | 100 / 220 / 260 / 180 / 420 ms |

Rendimiento: las luces son gradientes radiales estáticos que solo se mueven con `transform` (sin `filter: blur` animado); se pausan con la página oculta y quedan fijas con «reducir movimiento» (la composición estática conserva la iluminación). El desenfoque de fondo se limita a la cabecera, la barra inferior y los paneles; las tarjetas son translúcidas sin desenfoque. La luz interactiva escribe dos propiedades CSS como máximo una vez por fotograma.

Color de identidad por sala: campo `accent` del catálogo (ver CONTENT-GUIDE.md). Se convierte en `--accent` / `--accent-rgb` en línea sobre la tarjeta, el logotipo y la ficha.

### 8.2 Base V1 (vigente)

- **Color**: fondos verde bosque (`#070C0A`, `#0B1510`), superficies `#101D16 → #192C21`, lima `#B7ED68` para selección e interacción, dorado `#C9AC72` solo para identidad editorial (distrito, monogramas). Se aclaró ligeramente *Text Muted* (`#8A9B90`) para garantizar contraste AA.
- **Tipografía**: Manrope 28/21/17 px para títulos, horas y nombres; Inter 15/13,5/12,5 px para interfaz. Horas y fechas con cifras tabulares.
- **Espaciado** en múltiplos de 4; márgenes laterales 16 px (20 px desde 400 px de ancho); radios 14–18 px.
- **Movimiento**: fecha 180 ms, sección 180 ms, ficha 240 ms, filtros 260 ms, selección 120 ms, expansión 200 ms, foto 250 ms. Todo se desactiva con «reducir movimiento».
- **Puntos de corte**: móvil < 640 px, tablet 640–1023 px, escritorio ≥ 1024 px (navegación superior, agenda + calendario lateral, cuadrícula de 3 columnas, ficha en dos columnas).

## 9. Despliegue (cuando se autorice)

1. Sustituir los datos de demostración (CONTENT-GUIDE.md › «Eliminar los datos de demostración»).
2. En `index.html`, cambiar `<meta name="robots" content="noindex, nofollow">` por `index, follow` **solo** cuando los datos sean reales.
3. Confirmar el número de WhatsApp en `data/config.js`.
4. Subir la carpeta `rooms-lima/` completa (se puede omitir `tools/` y `documentation/`).
5. Al cambiar CSS/JS, subir el número `?v=` en `index.html` para invalidar cachés.
