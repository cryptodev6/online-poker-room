# QA — VOSS Rooms Lima

## V2.0.0 «Obsidian Glass» — 15–16 dic 2026

Herramientas: Chrome de escritorio (Playwright con emulación móvil), axe-core, Lighthouse 12. **No se probó en un iPhone físico, en Safari real ni en navegadores integrados de redes sociales**: todo es emulación de Chrome.

### Compilación
El proyecto no tiene proceso de compilación ni suite de pruebas propia; las pruebas se ejecutaron con scripts externos al repositorio.

### Calendario intacto
Huella de estilos calculados y geometría de 25 elementos del calendario (cabecera del día, selector semanal, calendario mensual, sus botones) en 390×844 y 1440×900, antes y después: **1.254 propiedades comparadas, 0 diferencias**. Los selectores `.dayhead*`, `.week*`, `.day*`, `.month*`, `.mday*` no aparecen en `glass.css`.

### Pruebas funcionales (69/69 superadas)
Además de las pruebas V1 (fecha de Lima con el dispositivo en Tokio, navegación semanal y mensual, teclado del calendario, búsqueda, carrusel y ampliación, estados vacíos, WhatsApp con sala y fecha, medianoche con reloj simulado, caducidad de confirmaciones, sin conexión, página principal intacta):

| Área | Comprobación | Resultado |
|---|---|---|
| Filtros | No aparecen Torneos/Cash; chips NLH · PLO4 · PLO5 · PLO6 · Double Board | ✅ |
| Filtros | NLH (3 de 8); NLH + PLO6 multiselección (4); Double Board (1); «Todas» restablece | ✅ |
| Filtros | NLH + Miraflores combinados, contador coincide, se conservan al volver de la ficha | ✅ |
| Filtros | PLO6 + Double Board → «Prueba con otros filtros.» | ✅ |
| Identidad | Logotipo de agenda 62 px con luz de color de identidad; sin «Demo» por tarjeta; aviso global visible | ✅ |
| Cristal | Toque: compresión y luz en el punto de contacto; un desplazamiento la libera; el toque navega | ✅ |
| Cristal | Escritorio: la luz sigue al cursor y la tarjeta se eleva 2 px | ✅ |
| Navegación | Barra flotante a 16 px de los bordes; indicador se desplaza a Salas en la ficha; se aparta con el teclado y vuelve | ✅ |
| Ficha | «El equipo» con 4 campos (Sala Alameda), 1 campo (Vértice), omitida si no hay datos (Salón Uno) | ✅ |
| Movimiento | Luz ambiental animada; en pausa con la página oculta; estática con «reducir movimiento» | ✅ |

### Accesibilidad (axe-core)
0 infracciones en agenda, directorio, ficha con y sin foto, Más, panel de filtros, calendario y ampliación. (Se detectó y corrigió una lista de definiciones mal formada en «El equipo».)

### Resoluciones
375×667, 375×812, 390×844, 393×852, 402×874, 430×932, 768×1024, 1024×768, 1440×900 y 1920×1080 en las 4 vistas: sin desbordamiento horizontal, sin destinos táctiles < 32 px y sin contenido tapado por la barra flotante.

### Rendimiento (Lighthouse móvil, limitación simulada, servidor local; datos de laboratorio)

| Vista | Rendimiento | Accesibilidad | Buenas prácticas | SEO* | LCP | CLS |
|---|---|---|---|---|---|---|
| Agenda | 97 | 100 | 100 | 66 | 2,4 s | 0,002 |
| Salas | 91 | 100 | 100 | 66 | 3,5 s | 0 |
| Ficha | 94 | 100 | 100 | 66 | 2,9 s | 0 |
| Más | 90–94 | 100 | 100 | 66 | 1,4–3,1 s | 0–0,172 |

* SEO 66 solo por `noindex` intencionado mientras haya datos ficticios.
Más: en 2 de 3 ejecuciones el cambio de fuente de Google Fonts («Web font loaded») desplaza el bloque de texto (CLS 0,172). Se corregiría alojando las fuentes en el sitio con métricas de respaldo ajustadas; no se cambió la pila tipográfica para no alterar el calendario.
Respecto a V1, el LCP subió entre 0,1 y 0,4 s en Salas y Ficha.

### Limitaciones V2
- Efectos de cristal verificados solo en Chrome. Safari soporta `backdrop-filter` con prefijo y `mask` (incluidos), pero falta comprobarlo en un iPhone real, en especial la fluidez de la luz ambiental y el desenfoque de la barra flotante.
- Las capturas de página completa muestran la parte inferior más oscura: la luz ambiental es fija respecto a la pantalla, como en el dispositivo.

---

## V1.0.0 (histórico)

Fecha de las pruebas: 15 de diciembre de 2026 (noche, hora de Lima).
Entorno: Windows 11, Chrome de escritorio (headless) controlado con Playwright; servidor local `rooms-lima/tools/serve.mjs`.

> **Importante.** Todas las pruebas móviles se hicieron con **emulación** (viewport, táctil y escala de píxeles en Chrome). **No se probó en un iPhone físico ni en Safari real**, ni en navegadores integrados de redes sociales. Las métricas de rendimiento son **mediciones locales de laboratorio** (Lighthouse con limitación simulada), no datos de usuarios reales.

## 1. Compilación y pruebas existentes

- El repositorio no tiene proceso de compilación, `package.json` ni pruebas automatizadas: no había nada que ejecutar. VOSS Rooms tampoco las necesita (módulos ES nativos).
- No hay TypeScript en el proyecto.
- La página principal (`/`) sigue respondiendo 200 y carga su título; no se modificó ningún archivo fuera de `rooms-lima/` (verificado con `git status`).

## 2. Pruebas funcionales automatizadas (46/46 superadas)

| Área | Prueba | Resultado |
|---|---|---|
| Fecha | Fecha inicial = hoy en Lima con el dispositivo configurado en Tokio | ✅ |
| Fecha | Título «Hoy» + fecha larga en español | ✅ |
| Fechas | Semana siguiente, botón «Hoy» visible fuera de hoy, regresar a hoy | ✅ |
| Fechas | Calendario mensual: diciembre 2026 → enero 2027 → noviembre 2026 | ✅ |
| Fechas | Teclado en calendario (flecha → + Intro) selecciona el día siguiente | ✅ |
| Estados vacíos | Día sin horarios: «Aún no hay horarios publicados para esta fecha.» | ✅ |
| Filtros | Filtro rápido Cash (5 de 8 registros) | ✅ |
| Filtros | Combinados Cash + Miraflores; contador del panel coincide con el resultado | ✅ |
| Filtros | Indicador de filtros activos (número + etiquetas eliminables) | ✅ |
| Filtros | Se mantienen al abrir una ficha y volver | ✅ |
| Filtros | Sin coincidencias: «Prueba con otros filtros.» y limpieza | ✅ |
| Panel | Se abre con el foco dentro; Esc lo cierra y el foco vuelve al botón «Filtros» | ✅ |
| Navegación | Abrir ficha desde la agenda; la ficha abre arriba | ✅ |
| Navegación | Volver restaura la posición de desplazamiento (600 → 600 px) | ✅ |
| Directorio | Búsqueda «VERTICE» encuentra «Vértice» (mayúsculas/tildes) | ✅ |
| Directorio | Búsqueda parcial «surc» encuentra Santiago de Surco | ✅ |
| Directorio | Sin resultados: «No encontramos establecimientos con ese nombre.» | ✅ |
| Directorio | Limpieza rápida; filtro por distrito; distritos generados (Todos + 5) | ✅ |
| Carrusel | Contador 1/4 → 2/4 con botón; la ampliación abre en la foto 2/4 | ✅ |
| Carrusel | Con una sola foto no hay flechas, puntos ni contador | ✅ |
| Ficha | Sin foto ni logo: respaldo tipográfico | ✅ |
| Ficha | Sala pendiente: «Esta información está pendiente de revisión.» | ✅ |
| Ficha | Registro cancelado: «Esta actividad fue cancelada.» | ✅ |
| Ficha | Slug inexistente: «No encontramos este establecimiento.» | ✅ |
| Contacto | Mensaje de corrección incluye sala y fecha («…de Mesa Norte Demo para el martes 15 de diciembre de 2026.») | ✅ |
| Reloj | 23:58:30 → tras 2,5 min simulados la agenda pasa sola al 16 y sigue diciendo «Hoy» | ✅ |
| Reloj | A las 19:30: una «Actividad confirmada»; registros de las 20:00 no muestran «Inicio previsto» | ✅ |
| Caducidad | 95 min después la confirmación expira y el estado se degrada (0 activas) | ✅ |
| Red | Evento sin conexión → «Sin conexión. La información podría estar desactualizada.» | ✅ |
| Consola | Sin errores de JavaScript en todo el recorrido | ✅ |

Pruebas adicionales:

- Catálogo bloqueado (fallo de carga) → «No pudimos cargar la información.» con «Reintentar». ✅
- Todas las fotos y logotipos bloqueados → respaldo tipográfico en las 6 tarjetas, sin iconos de imagen rota. ✅
- `INCLUDE_DEMO = false` sin salas reales → agenda y directorio con estados vacíos correctos, sin errores. ✅
- Hash desconocido en la URL → redirige a la agenda (antes quedaba en el esqueleto de carga; **defecto encontrado y corregido**).
- Cambio de ruta con un panel abierto (gesto atrás) → el panel se cierra (**defecto encontrado y corregido**).
- Cambio de mes en el calendario lanzaba un error al recolocar el foco (**defecto encontrado y corregido**).

## 3. Resoluciones evaluadas

375×667 · 375×812 · 390×844 · 393×852 · 402×874 · 430×932 · 768×1024 · 1024×768 · 1440×900, en Agenda, Salas, Ficha (nombre más largo) y Más.

- Desbordamiento horizontal: **ninguno** en las 36 combinaciones.
- Contenido tapado por la barra inferior al final de la página: **ninguno**.
- Áreas táctiles < 32 px: solo el enlace «vosspoker.org» de los créditos (**corregido** a 44 px de alto).
- Capturas en `documentation/screenshots/`.

## 4. Accesibilidad

- **axe-core 4** (WCAG 2.0/2.1/2.2 A y AA + buenas prácticas): 0 infracciones en Agenda, Salas, ficha con fotos, ficha sin fotos, Más, panel de filtros, calendario y ampliación de fotos. Se detectó y corrigió un contraste insuficiente en los días fuera de mes del calendario.
- Lighthouse Accesibilidad: 100 en las cuatro vistas.
- Revisado manualmente en el código: un `h1` por vista, foco movido al título al navegar, `aria-current` en la navegación, `aria-pressed` en fechas y filtros, etiquetas accesibles en botones de icono, estados con icono + texto, `<dialog>` modal con foco contenido, alternativas por botón para todos los gestos (semana, carrusel, cierre de paneles), `prefers-reduced-motion` respetado.
- **No probado**: VoiceOver (iOS/macOS) ni TalkBack reales.

## 5. Rendimiento (Lighthouse 12, móvil, limitación simulada, servidor local)

| Vista | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Agenda `#/` | 98 | 100 | 100 | 66* | 2,3 s | 0,011 | 0 ms |
| Salas `#/salas` | 92 | 100 | 100 | 66* | 3,3 s | 0,001 | 0 ms |
| Ficha | 97 | 100 | 100 | 66* | 2,5 s | 0,001 | 0 ms |
| Más | 98 | 100 | 100 | 66* | 2,3 s | 0,025 | 0 ms |

\* SEO 66 se debe **únicamente** a `noindex`, puesto a propósito mientras haya datos ficticios. El resto de auditorías SEO pasan.

INP no se puede medir en laboratorio; TBT = 0 ms indica que no hay tareas largas que lo comprometan. En producción influirán la latencia real del servidor, la compresión y la caché de Apache (no medidas).

## 6. Limitaciones conocidas

1. **Sin pruebas en dispositivos reales** (iPhone/Safari, Android, navegadores de Instagram/Facebook/TikTok).
2. **LCP del directorio (3,3 s simulado)** al entrar directamente en `#/salas`: la portada se descubre tras ejecutar JavaScript. No afecta a la entrada principal (agenda).
3. **Enlaces por hash** (`#/sala/…`): los buscadores y las vistas previas de redes sociales ven los metadatos generales de la página, no los de cada sala.
4. **Número de WhatsApp sin confirmar**: se usa el de la página principal (`573007068986`); `/coaching` usa otro (`51929000877`).
5. **Fotografías ilustrativas**: todas son renders conceptuales del propio sitio (`lima/assets`, `assets`), marcados como «Imagen ilustrativa». Ninguna representa un local real.
6. Google Fonts es una petición externa; sin conexión se usan fuentes del sistema.
7. El calendario mensual no tiene selector directo de año (se navega mes a mes).

## 7. Funcionalidades pendientes (fuera del alcance de V1)

Panel editorial, historial de cambios, mapa de ubicaciones públicas, exportación a calendario, otras ciudades, internacionalización, analítica respetuosa con la privacidad.

## 8. Recomendaciones técnicas

1. Probar en iPhone real (Safari + Instagram in-app) antes de publicar: barra dinámica, gesto atrás, teclado con el buscador.
2. Activar compresión (`mod_deflate`/Brotli) y caché larga para `/rooms-lima/assets/` en Apache.
3. Autoalojar Manrope e Inter (WOFF2) para eliminar la petición externa y mejorar LCP.
4. Cuando haya salas reales, generar páginas estáticas por sala (o migrar a rutas reales con una regla en `.htaccess`) para metadatos individuales y SEO.
5. Si el catálogo crece mucho, pasar los datos a un JSON y cargarlo con `fetch`, manteniendo el mismo formato.
