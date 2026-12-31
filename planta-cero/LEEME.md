# Planta Cero

Terror en primera persona para el navegador, en ordenador y móvil. Bajas en el ascensor de un hospital abandonado y decides quién sube: las personas sí, las anomalías no.

## Instalarla como app

Abre https://ramdom222.github.io/-ltima-Luz/planta-cero/ y luego:

- **Android u ordenador (Chrome o Edge):** botón **Instalar la app** de la portada, o la opción de instalar del menú del navegador.
- **iPhone o iPad (Safari):** botón Compartir, **Añadir a pantalla de inicio**.

La primera vez ábrela con conexión. Después funciona sin internet. Al cambiar algún archivo, sube el número de versión de `sw.js`.

## Cómo está hecho

No hay que compilar nada ni hay texturas, modelos o sonidos descargados: todo se genera al arrancar. Hace falta abrirlo desde un servidor (GitHub Pages, Netlify), no con doble clic en el archivo.

| Archivo | Qué hace |
|---|---|
| `src/texturas.js` | Texturas PBR: color, normales, rugosidad, metal y oclusión |
| `src/pasillo.js` | Pasillo, muebles, ascensor, charcos y desgaste de las paredes |
| `src/render.js` | Sombras suaves (PCSS), oclusión ambiental, niebla volumétrica, bloom, ACES Filmic y reflejos |
| `src/personas.js` | Personas y anomalías, con esqueleto, ropa y animación |
| `src/sonido.js` | Sonido generado |
| `src/datos.js` | Modos, anomalías, frases y calidades de imagen |
| `src/instalar.js` | Botón «Instalar la app» y uso sin conexión |
| `src/utiles.js` | Funciones pequeñas que usan varios archivos |
| `src/juego.js` | Reglas, luces, controles y carga |

Las reglas de cada modo están en `MODOS` y las pistas de cada anomalía en `ANOMALIAS`, las dos en `src/datos.js`. En la dirección se puede añadir `?calidad=alta`, `media` o `baja`.

Usa Three.js 0.170 (licencia MIT, en `LICENCIA-three.txt`).
