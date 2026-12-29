# Mapa de mundo abierto

Mundo de 2 x 2 km en 100 chunks de 200 x 200 m, creado entero a partir de una semilla. Sirve para **Última Luz** (Three.js r128) y para **Isla Mansa** (r180).

| Archivo | Qué hace |
| --- | --- |
| `biomesConfig.js` | Ajustes: relieve, reglas de los biomas, objetos y el estilo de cada juego |
| `worldGenerator.js` | Semilla + ruido de Perlin. Calcula altura, bioma y objetos de cada chunk. No depende de Three.js |
| `settlements.js` | Pueblos, granjas, gasolineras, cabañas y carreteras. Solo con `settlements: true` |
| `chunkManager.js` | Carga y descarga chunks, dibuja la vegetación y las estructuras con `InstancedMesh` y ajusta la calidad para mantener 60 FPS |
| `index.html`, `demo.js` | Demo para recorrerlo |
| `test.mjs` | Pruebas del generador: `node mundo-abierto/test.mjs` |

La demo necesita un servidor (GitHub Pages, Netlify o `npx serve`): los módulos no se abren con doble clic.

## Uso

```js
import { ChunkManager } from './chunkManager.js';

const mundo = new ChunkManager({ THREE, scene, seed: 'rocio', profile: 'ultimaLuz' }); // o 'islaMansa'

// en cada fotograma
mundo.update(camera, dt);            // primera persona
mundo.update(camera, dt, centro);    // cámara orbital: centro = {x, z} del punto que mira
mundo.keepFrameRate(dtReal);         // baja o sube la calidad según los FPS

mundo.groundAt(x, z);                // altura del suelo
mundo.collide(pos, radio, pos.y);    // choca con árboles y casas (corrige pos.x y pos.z)
mundo.biomeAt(x, z);                 // bioma, altura, humedad...
mundo.generator.findSpawn();         // punto de salida
mundo.setWorld({ seed: 'otra' });    // otro mundo
```

`onLoad(chunk)` y `onUnload(chunk)` avisan de cada carga, para poner o quitar zombis, botín u ovejas.

## Qué decide la carga

- **Última Luz (`view: 'jugador'`)**: lo que ve el jugador. 620 m hacia donde mira y 220 m a su alrededor. Lo que queda a la espalda se descarga a los 4 segundos.
- **Isla Mansa (`view: 'perspectiva'`)**: el terreno que entra en el encuadre de la cámara. Al alejarla se cargan más chunks; al acercarla, menos.

## En Última Luz

El modo Supervivencia usa este mundo (`settlements: true`). El juego construye las casas, coches y pozos donde dice `generator.plan`, y el resto (relieve, árboles, rocas, ruinas) lo pone `ChunkManager`.

- Las partidas guardadas antes de este cambio (`v: 3`) siguen en su mapa pequeño. Las nuevas se guardan como `v: 4`.
- **Cuidado al ajustar el mundo:** cambiar números de `biomesConfig.js` o `settlements.js` cambia el mapa de las semillas, también en las partidas ya guardadas.
- Al publicar cambios, sube el número de `CACHE` en `sw.js` para que la app instalada los reciba.
