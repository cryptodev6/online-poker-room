# Reorganización de vosspoker.org: inicio presencial

Estado: **local, sin publicar**. Sitio estático, sin build ni dependencias nuevas.

## Rutas

| Ruta | Contenido | Archivos |
|---|---|---|
| `/` | Nuevo inicio: franja, menú, mesa de los viernes con tarjeta, directorio, online, libro, Alexander Voss, pie | `index.html`, `assets/home/*`, `assets/live/*` |
| `/online/` | Landing de ClubGG anterior, sin rediseñar (globo, horarios, Club ID, mesa animada, FAQ, soporte) | `online/index.html`, `online/platforms.js`, `online/online.css` |
| `/private-game/` | Página de la mesa de los viernes (antes era una redirección a WhatsApp) | `private-game/index.html`, `private-game/private-game.css` |
| `/rooms-lima` | Directorio de mesas presenciales. Solo se cambió el nombre | `rooms-lima/data/config.js` (`naming`) |
| `/mindset`, `/coaching/`, `/payment` | Sin cambios. `/payment` no aparece en el menú global | — |

Enlaces antiguos: `/#acceso`, `/#mesas`, `/#horarios`, `/#experiencia` y `/#faq` redirigen a `/online/#…` con `location.replace`, así el botón Atrás no entra en bucle. `/#juego-privado` lleva a la sección presencial del inicio.

## Publicar una sesión presencial

Todo se edita en **un solo archivo**: `assets/live/voss-live-data.js`. Desde ahí se alimentan a la vez la tarjeta, la franja, la barra móvil y `/private-game/`.

- `status`: `confirmed`, `pending` o `cancelled`. Una sesión cancelada o vencida desaparece de los tres componentes al mismo tiempo.
- Fechas y horas en hora de Lima. Una sesión vence en su `end` o, si no lo tiene, al terminar su día.
- Si un campo no está confirmado, se deja en `null` y no se muestra. Cada mínimo va asociado a su modalidad.
- Este archivo solo lee sesiones con `type: "presencial"`. Coincidir en viernes no basta para que una sesión online se muestre aquí.
- «Pedir asiento» y «Consultar disponibilidad» abren WhatsApp solo si la sesión está confirmada y `contact.verified` es `true`. En cualquier otro caso el botón dice «Ver detalles» y lleva a `/private-game/`.

Sin una sesión confirmada, los componentes muestran «Viernes en Lima», «Horario por confirmar» y «Ver detalles».

## Plataformas online

`online/platforms.js`: ClubGG está activa. Suprema Poker y PPPoker están preparadas pero ocultas (`active: false`, `verified: false`). El bloque se muestra solo cuando hay al menos dos plataformas verificadas.

## Medición

Se usa el `dataLayer` existente; no se añadió ninguna herramienta nueva. Eventos: `inperson_details_click` e `inperson_inquiry_click` (con `placement`: `card` o `bar`), `home_directory_click`, `home_online_click`, `home_book_click`, `nav_*`. Se miden clics; la consulta efectiva solo se confirma cuando llega a WhatsApp. **Hoy no hay ningún contenedor (GTM u otro) cargado**, así que los eventos quedan en cola y no se envían.

## Pendiente de validar

1. No hay ninguna sesión presencial futura confirmada en el repositorio.
2. Confirmar que el WhatsApp 573007068986 atiende consultas de la mesa presencial. Es el destino que ya usaba `/private-game/`.
3. Autorización del retrato `coaching/voss.png`, usado en `assets/home/alexander-voss-700.webp`.
4. Revisión legal de los textos de privacidad y juego responsable del pie.
5. Distrito, mínimos y segundo horario de la mesa de los viernes.

Capturas: `antes/`, `despues/` y `comparativa/`, con las tres referencias aprobadas. Resultados de QA: `QA-resultados.txt`.
