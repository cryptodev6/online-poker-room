# Pruebas V3
Servidor Node local y Chromium headless con Playwright. Sintaxis de módulos JS validada. Sin errores de consola en la última prueba de V3. La primera prueba usó fuentes de sistema al fallar Google Fonts. La versión final carga las fuentes locales.
- Agenda sin desbordamiento horizontal del documento en 375×667, 375×812, 390×844, 393×852, 402×874, 430×932, 1366×768, 1440×900 y 1920×1080.
- En 390×844 se abrió una ficha desde Agenda y otra desde Salas, se volvió atrás, se abrió y cerró el filtro, se seleccionó una modalidad y se restablecieron todas. La posición de la agenda volvió a 380 px después del detalle. Se probó el botón siguiente del carrusel durante la grabación.
- En movimiento reducido se compararon dos lecturas del lienzo separadas por 320 ms. Fueron idénticas. El módulo de calendario coincide con el original.
- Evidencia en la carpeta contigua. La captura original V2 usa fuente de sistema. La V3 incluye las fuentes locales. La grabación es una prueba de navegación, no una medida de fluidez.
- Pendientes de verificación física Safari/iOS, consumo prolongado, FPS, memoria y Core Web Vitals. La disponibilidad de transiciones nativas y del recorte de bordes Path2D.roundRect depende del navegador.
