/*
  Directorio de mesas presenciales — entry point.
  Loads the application module; if any module (catalog, components) fails
  to load, shows a friendly error instead of an empty page.
*/
import("./main.js")
  .then((m) => m.default())
  .catch((err) => {
    console.error("[Directorio]", err);
    const view = document.getElementById("view-agenda");
    if (!view) return;
    view.hidden = false;
    view.innerHTML =
      '<div class="page page--narrow"><div class="empty" role="alert">' +
      '<p class="empty__title" id="agenda-title">No pudimos cargar la información.</p>' +
      '<p class="empty__text">Comprueba tu conexión e inténtalo de nuevo.</p>' +
      '<button type="button" class="btn btn--primary" onclick="location.reload()">Reintentar</button>' +
      "</div></div>";
  });
