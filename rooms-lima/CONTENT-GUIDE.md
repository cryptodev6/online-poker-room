# Guía de contenidos — VOSS Rooms Lima

Esta guía explica cómo mantener la información sin conocer el código. Todo se edita en **tres archivos de texto**:

| Qué | Archivo |
|---|---|
| Salas, horarios, confirmaciones | `rooms-lima/data/catalog.js` |
| Contacto de WhatsApp y mensajes | `rooms-lima/data/config.js` |
| Imágenes y logotipos | carpeta `rooms-lima/assets/rooms/<slug>/` |

Después de guardar, recarga la página. Si un registro tiene un error de formato, simplemente no aparece (el resto sigue funcionando); abre la consola del navegador (F12) para ver un aviso que empieza por `[VOSS Rooms]`.

> **Reglas editoriales.** Nunca inventes direcciones, coordenadas ni datos. No publiques direcciones privadas sin autorización escrita. No incluyas comisiones, condiciones económicas internas, ocupación ni número de participantes. Marca como ilustrativa (`illustrative: true`) cualquier imagen que no sea una fotografía real verificada del local.

Formato: las fechas se escriben `"AAAA-MM-DD"` (ej. `"2026-12-15"`), las horas `"HH:MM"` en 24 h hora de Lima (ej. `"20:00"`), y los momentos exactos con zona `"2026-12-15T18:20:00-05:00"`. Cada elemento de una lista termina en coma.

---

## 1. Incorporar un establecimiento

1. Elige un identificador corto, en minúsculas y con guiones, por ejemplo `club-ejemplo`. Será también su dirección: `#/sala/club-ejemplo`. **No lo cambies después**: romperías enlaces compartidos.
2. Crea la carpeta `rooms-lima/assets/rooms/club-ejemplo/`.
3. En `data/catalog.js`, dentro de `export const rooms = [ … ];`, pega la plantilla que aparece comentada encima y complétala:

```js
export const rooms = [
  {
    id: "club-ejemplo",
    slug: "club-ejemplo",
    name: "Club Ejemplo",
    logo: "/rooms-lima/assets/rooms/club-ejemplo/logo.svg",
    cover: {
      src: "/rooms-lima/assets/rooms/club-ejemplo/salon-1280.webp",
      srcSmall: "/rooms-lima/assets/rooms/club-ejemplo/salon-640.webp",
      alt: "Salón principal con cuatro mesas",
      illustrative: false,
    },
    gallery: [],
    district: "Miraflores",
    zone: "Miraflores centro",
    reference: "Referencia próxima al parque central.",
    description: "Descripción editorial breve (2–3 frases).",
    modalities: ["nlh", "plo4"],
    doubleBoard: false,
    accent: "champagne",
    team: {
      organizer: "Club Ejemplo",
      dealer: "Dealers de la casa",
    },
    services: {
      accessibility: "Acceso a nivel de calle.",
    },
    source: { type: "contacto-directo" },
    lastReviewed: "2026-12-15",
    status: "revisado",
    demo: false,
  },
];
```

Campos obligatorios: `id`, `slug`, `name`, `district`. El resto es opcional: si falta, la interfaz no muestra ese bloque (no aparecen campos vacíos).

- `status`: `"revisado"`, `"pendiente"` (muestra «Esta información está pendiente de revisión.») o `"sin-informacion"`.
- Los distritos del directorio se generan solos a partir de las salas: no hay que darlos de alta.

### Color de identidad (`accent`)

Genera la luz difusa alrededor del logotipo y un reflejo suave sobre su tarjeta. Representa **solo la identidad gráfica** del establecimiento: no indica horarios, ocupación ni disponibilidad.

- Valores preparados: `champagne`, `esmeralda`, `petroleo`, `plata`, `burdeos`, `amatista`, `ambar` (lista `ACCENTS` en `catalog.js`).
- También acepta un color propio: `accent: "#3a7bd5"`.
- Sin `accent` (o con un valor no válido) se usa la luz esmeralda neutra (`DEFAULT_ACCENT`).

### El equipo (`team`)

Sección opcional de la ficha. Campos: `organizer` (Organizador), `dealer` (Dealer), `staff` (Equipo de atención), `hospitality` (Hospitalidad).

- Escribe solo **nombres públicos, marcas o seudónimos autorizados**. No publiques nombres personales sin autorización expresa.
- Un campo vacío u omitido no se muestra; si no hay ninguno, la sección entera desaparece.

## 2. Cambiar un logotipo

1. Guarda el logotipo **cuadrado** en la carpeta de la sala: `logo.svg` (ideal) o `logo.webp`/`logo.png` de 256 × 256 px.
2. Actualiza `logo:` con la ruta. Si escribes `logo: null`, se muestra un monograma con las iniciales (identidad tipográfica de respaldo) dentro del mismo soporte de cristal.
   Recomendación: fondo **transparente** y unos márgenes interiores del 8–10 %, para que el soporte de cristal y la luz de identidad lo enmarquen.
3. Usa solo logotipos entregados o autorizados por el establecimiento.

## 3. Sustituir fotografías

Formato recomendado: **WebP, proporción 16:10**, en dos tamaños con el mismo nombre:

- `nombre-1280.webp` (1280 × 800 px, ≈ 60–120 KB)
- `nombre-640.webp` (640 × 400 px, ≈ 20–40 KB)

Puedes exportarlos con [Squoosh](https://squoosh.app) (calidad 70–75). Si solo tienes un tamaño, pon únicamente `src` y omite `srcSmall`.

Cambia `src`, `srcSmall` y escribe un `alt` que describa lo que se ve («Sala con cuatro mesas y luz cálida»), no el nombre del local.

- Foto real verificada del local → `illustrative: false`.
- Imagen generada por IA, de archivo o de otro lugar → `illustrative: true` (muestra la etiqueta «Imagen ilustrativa»).
- Sin foto → `cover: null` (muestra el respaldo tipográfico).

## 4. Añadir una galería

`gallery` es una lista de fotos con el mismo formato que `cover`. La ficha muestra la portada seguida de la galería, **máximo 6 imágenes en total**. Con una sola imagen, el carrusel oculta flechas, puntos y contador automáticamente.

```js
gallery: [
  { src: "/rooms-lima/assets/rooms/club-ejemplo/mesa-1280.webp",
    srcSmall: "/rooms-lima/assets/rooms/club-ejemplo/mesa-640.webp",
    alt: "Mesa de juego vista desde la entrada", illustrative: false },
],
```

## 5. Modificar una referencia geográfica

```js
district: "Barranco",                      // distrito de Lima
zone: "Cerca del malecón",                 // barrio o zona (opcional)
reference: "Referencia aproximada: a pocas cuadras del malecón.",
```

Solo publica lo que el establecimiento autorice. Si únicamente autoriza el distrito, escribe por ejemplo `reference: "Ubicación reservada. El establecimiento solo autoriza publicar el distrito."` o deja `reference: ""`. La ficha nunca muestra mapas ni coordenadas.

## 6. Editar horarios

En `export const schedule = [ … ];`. Cada horario necesita un `id` único y el `roomId` de su sala.

**Un día concreto:**

```js
{ id: "club-ejemplo-omaha-20dic", roomId: "club-ejemplo", date: "2026-12-20", start: "20:00",
  modalities: ["plo4", "plo5"], doubleBoard: true, title: "Omaha Double Board",
  description: "Texto oficial publicado por el establecimiento.",
  source: { type: "sala-oficial" }, verification: "publicado",
  updatedAt: "2026-12-15T18:20:00-05:00" },
```

**Semanal** (1 = lunes, 2 = martes … 7 = domingo) con vigencia:

```js
{ id: "club-ejemplo-cash", roomId: "club-ejemplo", weekdays: [2, 4, 6], start: "19:00",
  validFrom: "2026-12-01", validUntil: "2027-01-31",
  modalities: ["nlh"], title: "Mesa de NLH",
  source: { type: "sala-oficial" }, verification: "confirmado",
  updatedAt: "2026-12-15T18:20:00-05:00" },
```

**Cambiar o cancelar un solo día** de un horario semanal (sin tocar el original):

```js
{ id: "club-ejemplo-cash-24dic", overrides: "club-ejemplo-cash", date: "2026-12-24",
  verification: "cancelado", note: "Cerrado por Nochebuena.",
  updatedAt: "2026-12-20T10:00:00-05:00" },

{ id: "club-ejemplo-cash-26dic", overrides: "club-ejemplo-cash", date: "2026-12-26",
  start: "21:00", previousStart: "19:00", verification: "modificado",
  note: "Cambio de horario comunicado por la sala.", updatedAt: "2026-12-22T12:00:00-05:00" },
```

No existe hora de cierre: no se publica.

## 7. Modificar modalidades y formato

VOSS Rooms publica una sola categoría de programación, **mesas de cash**, por eso no hay campo de categoría.

Las listas válidas están al principio de `catalog.js`:

- `MODALITIES` (etiqueta corta) y `MODALITIES_LONG` (nombre completo): `nlh` (NLH), `plo4` (PLO4), `plo5` (PLO5), `plo6` (PLO6).
- Un horario puede tener **varias** modalidades: `modalities: ["nlh", "plo4"]`.
- **Double Board** no es una modalidad sino una característica del formato: `doubleBoard: true` en el horario (y, si la sala lo ofrece habitualmente, también en la sala).

Filtros: las modalidades se combinan con «o» (NLH + PLO6 muestra las mesas que ofrecen cualquiera de las dos) y Double Board con «y» (solo mesas Double Board de las modalidades elegidas). Solo aparecen como filtro las modalidades que tienen horarios.

Para añadir una modalidad nueva, añade la misma clave en `MODALITIES` y `MODALITIES_LONG` y úsala en `modalities`. El campo antiguo `modality: "nlh"` (una sola) sigue aceptándose.

## 8. Registrar una fuente

`source: { type: "…" }` con uno de: `sala-oficial`, `redes-sala`, `contacto-directo`, `equipo-voss`. Puedes añadir un texto concreto: `source: { type: "redes-sala", label: "Instagram oficial de la sala, 14 dic" }`. Para nuevos tipos, añádelos en `SOURCES`.

## 9. Cambiar estados

**Estado editorial** de un horario (`verification`):

| Valor | Se muestra | Cuándo usarlo |
|---|---|---|
| `publicado` | Publicado | Hay una programación identificable |
| `confirmado` | Confirmado | La sala ratificó el horario |
| `pendiente` | Pendiente | Falta revisar la información |
| `modificado` | Modificado | Cambió respecto a lo publicado (añade `previousStart`) |
| `cancelado` | Cancelado | La sala comunicó la cancelación |

Actualiza siempre `updatedAt` al cambiar algo: es la «última actualización» visible.

**Estados automáticos** (no se escriben):
- *Inicio previsto*: aparece solo cuando la hora de Lima alcanza la hora anunciada.
- *Actividad confirmada*: aparece solo si registras una confirmación reciente en `updates`:

```js
export const updates = [
  { id: "conf-2026-12-15-01", entryId: "club-ejemplo-cash", date: "2026-12-15",
    kind: "actividad-confirmada",
    confirmedAt: "2026-12-15T19:40:00-05:00",
    validUntil: "2026-12-15T21:10:00-05:00",   // opcional; por defecto 90 min
    source: { type: "contacto-directo" },
    reviewedAt: "2026-12-15T19:42:00-05:00" },
];
```

Al pasar `validUntil`, el indicador desaparece solo y la ficha indica «Última confirmación … expirada». La duración por defecto se cambia en `data/config.js › activityConfirmationTtlMinutes`.

## 10. Actualizar el contacto editorial

En `data/config.js`:

```js
whatsapp: "573007068986",   // solo dígitos, con código de país, sin "+"
```

Es el número que usa actualmente la página principal de vosspoker.org. **Confírmalo**: la sección `/coaching` usa otro número (`51929000877`). Si lo dejas vacío (`whatsapp: ""`), todos los botones de contacto se muestran desactivados con «Canal en configuración», sin enlaces rotos.

Los textos de los mensajes están en `messages`. `{sala}` y `{fecha}` se sustituyen automáticamente.

## 11. Eliminar todos los datos de demostración

1. En `data/catalog.js`, cambia `export const INCLUDE_DEMO = true;` por `false`.
   Desaparecen las 6 salas ficticias, sus horarios y confirmaciones, y el aviso «Entorno de demostración» de la cabecera.
2. (Opcional) Borra `data/demo.js`, las carpetas `assets/rooms/*-demo*` y `assets/rooms/demo-uno`, y las imágenes de `assets/placeholders/` que no uses.
3. Cuando el catálogo tenga datos reales, en `index.html` cambia `noindex, nofollow` por `index, follow`.
4. Sube el número `?v=2.0.0` en `index.html` (por ejemplo a `2.0.1`) para que los navegadores descarguen la versión nueva.

Si `INCLUDE_DEMO = false` y aún no hay salas reales, la agenda muestra «Aún no hay horarios publicados para esta fecha.» y el directorio «Aún no hay establecimientos publicados.»: la página sigue funcionando.
