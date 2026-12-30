# Planta Cero

Terror en primera persona para el navegador, en ordenador y móvil. Bajas en el ascensor de un hospital abandonado y decides quién sube: las personas sí, las anomalías no.

No hay que compilar nada ni hay imágenes, modelos o sonidos descargados: todo se genera al arrancar. Hace falta abrirlo desde un servidor (GitHub Pages, Netlify), no con doble clic en el archivo.

| Archivo | Qué hace |
|---|---|
| `src/texturas.js` | Texturas PBR: color, normales, rugosidad, metal y oclusión |
| `src/pasillo.js` | Pasillo, muebles, ascensor, charcos y desgaste de las paredes |
| `src/render.js` | Sombras suaves (PCSS), oclusión ambiental, niebla volumétrica, bloom, ACES Filmic y reflejos |
| `src/personas.js` | Personas y anomalías, con esqueleto, ropa y animación |
| `src/sonido.js` | Sonido generado |
| `src/juego.js` | Reglas, luces, controles y carga |

Las reglas de cada modo están en `MODOS` y las pistas de cada anomalía en `ANOMALIAS`, las dos en `src/juego.js`. En la dirección se puede añadir `?calidad=alta`, `media` o `baja`.

Usa Three.js 0.170 (licencia MIT, en `LICENCIA-three.txt`).
