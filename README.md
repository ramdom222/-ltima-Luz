# Última Luz

Juego de zombis en primera persona para el navegador (ordenador y móvil). Instalable como app.

La web se publica tal cual está en la carpeta raíz, sin compilar.

El código está en `src/`. Los archivos comparten variables y `index.html` los carga en este orden:

| Archivo | Qué hace |
| --- | --- |
| `escena.js` | Lo primero de todo: página, guardado de ajustes, cámara, luces y texturas. |
| `mundo.js` | Obstáculos, materiales y mundo abierto por trozos. |
| `mapas.js` | Planos de los mapas: el de las oleadas y los de supervivencia pequeños. |
| `construir-mundo.js` | Pone en la escena todo lo que dice el plano: casas, coches, árboles, farolas… |
| `sonido.js` | Velocidad de la mira y sonidos. |
| `datos.js` | Armas y tipos de zombi. |
| `arma.js` | El arma en la mano, partículas y sangre. |
| `zombis.js` | Cuerpo de los zombis. |
| `partida.js` | Estado de la partida: jugador, oleadas, supervivencia y objetos del suelo. |
| `controles.js` | Teclado y ratón. |
| `tactil.js` | Modo ordenador o móvil y controles táctiles. |
| `menus.js` | Portada, pausa, final y ranuras de supervivencia. |
| `acciones.js` | Disparar, recargar, esquivar y chocar. |
| `tutorial.js` | Pasos del tutorial. |
| `paso.js` | Lo que pasa en cada instante de juego. |
| `caminos.js` | Camino más corto de los zombis hasta el jugador. |
| `mapa.js` | Mapa completo y minimapa. |
| `habilidades.js` | Habilidades, cortes de luz y agua, huerto y cocina. |
| `necesidades.js` | Sed, heridas, infección y sueño. |
| `mochila.js` | Golpear, ruido, sigilo y mochila. |
| `autobus.js` | El autobús. |
| `casas-piezas.js` | Paredes, suelos, tejados y muebles. |
| `casas.js` | Construye cada casa y sus puertas, surtidores y campos. |
| `sentidos.js` | Lo que ven los zombis y cómo golpean puertas. |
| `refugio.js` | Barricadas, camas, hogueras y cajas. |
| `coches.js` | Conducir. |
| `supervivencia.js` | Dificultad, rasgos, hora del día y cielo. |
| `botin.js` | Qué se encuentra y dónde se guarda. Usar, comer y curarse. |
| `guardado.js` | Aparición de zombis y partidas guardadas. |
| `mover-zombis.js` | Movimiento de los zombis y de las partículas. |
| `pantalla.js` | Dibuja cada fotograma y los datos en pantalla. |
| `inicio.js` | Bucle principal y arranque. Va el último. |

El mundo grande de Supervivencia está en [`mundo-abierto/`](mundo-abierto/LEEME.md). Al añadir un archivo a `src/`, ponlo en `index.html` y en la lista `CODIGO` de `sw.js`.

## Isla Mansa

La carpeta `isla-mansa/` es otro juego, de construcción tranquila en una isla flotante. Es una app independiente, con su propio icono y su propia caché.

## Planta Cero

La carpeta `planta-cero/` es un juego de terror en primera persona: un ascensor de hospital, una linterna y la duda de quién es una persona. También es una app independiente.

## Sin Rescate

La carpeta `sin-rescate/` es un escape room en 3D para una a cuatro personas: cada partida es una mansión distinta, con cuatro dificultades y dos alas que se resuelven a la vez. También es una app independiente.

## Cambiar el código

- Todos los juegos usan el mismo formato: `npx prettier@3 --write "**/*.{js,mjs,css}"`.
- Para buscar fallos y código sin usar: `npx eslint@9 .`
- Al publicar un cambio, sube el número de `CACHE` en el `sw.js` de ese juego. Si no, la app instalada puede tardar en recibirlo.
- Isla Mansa se escribe en otra carpeta y aquí solo está el resultado: no se edita `isla-mansa/index.html` a mano.
