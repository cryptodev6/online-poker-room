# Cambios de V2 a V3
- index.html, tools/serve.mjs y assets/fonts incorporan estilos, Inter y Manrope en WOFF2 latino con sus licencias (Fontsource). Sin nuevas dependencias de ejecución.
- components/atmosphere.js comparte una escena Canvas 2D y un lienzo visible. Tres cortinas esmeralda y ámbar con distintas frecuencias, partículas de oro en tres planos, ajuste de resolución y pausa en segundo plano. El desplazamiento óptico vuelve a muestrear el fondo en tres bandas curvas por borde con aumento creciente y reflejo direccional. Es una aproximación de la refracción de la escena ambiental. No deforma texto, fotos ni otros elementos HTML.
- styles/immersive.css y assets/brand/nap.png añaden trama de terciopelo, iluminación de contacto, brillo de emblemas, cristal, filtros en dos filas en móvil y contraste de la barra.
- components/glass.js y components/ui.js añaden seguimiento táctil y soporte para monogramas.
- main.js y components/immersive.js integran transiciones compartidas con View Transitions, paleta de cada imagen por muestreo local, paralaje móvil y resorte de la cápsula. Sin View Transitions se mantiene la entrada de V2. Si una imagen externa bloquea lectura, se mantiene la paleta base.
- voss-visual-config.js centraliza los diez efectos. No se modificaron datos, reglas de actividad ni componentes de calendario.
