# VOSS Rooms · Obsidian Immersive
Extrae el ZIP conservando la carpeta rooms-lima. Desde ella, con Node 18 o superior, ejecuta `node tools/serve.mjs 8081`. Abre http://127.0.0.1:8081/rooms-lima/ . Detén el servidor con Ctrl+C. El servidor local sirve también la carpeta padre. Usa un directorio de prueba independiente. No requiere npm ni compilación. Para integrar, conserva la ruta /rooms-lima/ y los módulos ES. El catálogo sigue en modo demo.

## Ajustes
Edita voss-visual-config.js y recarga sin caché. Los valores son multiplicadores orientativos. Usa 0 para apagar un efecto o false para elastic. Para ver el nivel efectivo activa debug y consulta el atributo data-quality del canvas en DevTools.

- aurora, velvet y dust regulan luces, tejido y oro. mobile y desktop ajustan cantidades antes de aplicar calidad. speed modifica la deriva.
- refraction determina el aumento del borde, thickness su espesor y reflection la luz del canto. Prueba primero 0.5 a 0.9.
- touch, hologram, adaptive y parallax ajustan la respuesta táctil, el brillo de emblemas, la mezcla fotográfica y el desplazamiento móvil.
- shared expresa milisegundos. elastic controla el resorte adicional de navegación.
- quality admite auto, ultra, high, balanced, lite y reduced. Auto comienza en high y baja ante fotogramas lentos. Recarga para restablecerlo. Balanced limita los cristales, lite concentra la lente en la barra. Reduced congela el fondo. El ajuste del sistema para reducir movimiento tiene prioridad.

Para recuperar V2 reemplaza la carpeta por la copia original de rooms.zip, tras guardar cualquier cambio del catálogo. Para editar contenidos consulta CONTENT-GUIDE.md. Los archivos README.md y QA.md corresponden a la versión anterior.
