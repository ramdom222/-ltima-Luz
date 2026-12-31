# Sin Rescate

Escape room en 3D para el navegador, en ordenador y móvil, para una a cuatro personas. Despiertas en la celda de una mansión y tienes que salir antes de que vuelva el secuestrador. El tiempo lo eligen los jugadores: 30, 45, 60, 75 o 90 minutos, otro cualquiera de 10 a 180, o sin reloj.

Cada partida es una casa distinta. Un número al azar y la dificultad deciden qué mecanismos salen (de 17 tipos, más el candado de la celda y la puerta principal), en qué pared, con qué solución y dónde está escondida cada cosa.

| Dificultad | Puzles | Tiempo recomendado |
|---|---|---|
| Fácil | 9 | 45 min |
| Normal | 11 | 60 min |
| Difícil | 13 | 75 min |
| Experto | 15 | 90 min |

Hay seis ranuras para partidas empezadas, en solitario o en grupo. Se guardan solas en el dispositivo de quien crea la partida. Una partida en grupo se reabre con el mismo código, si sigue libre.

## Instalarla como app

Abre https://ramdom222.github.io/-ltima-Luz/sin-rescate/ y luego:

- **Android u ordenador (Chrome o Edge):** botón **Instalar la app** de la portada, o la opción de instalar del menú del navegador.
- **iPhone o iPad (Safari):** botón Compartir, **Añadir a pantalla de inicio**.

La primera vez ábrela con conexión. Después se puede jugar en solitario sin internet. Al cambiar algún archivo, sube el número de versión de `sw.js`.

## Jugar en grupo

Una persona crea la sala y manda el enlace o el código. La partida vive en su dispositivo y los demás se conectan a él directamente (WebRTC). El servidor gratuito de PeerJS solo sirve para que se encuentren y, si la red no deja conectar directo, para repetir la señal cifrada. Si quien creó la sala se va, los demás siguen por su cuenta desde donde estaban.

## Cómo está hecho

No hay que compilar nada ni hay texturas, modelos o sonidos descargados: todo se genera al arrancar. Hace falta abrirlo desde un servidor (GitHub Pages, Netlify), no con doble clic en el archivo.

| Archivo | Qué hace |
|---|---|
| `src/tipos.js` | Los 17 tipos de puzle: cómo se generan, sus notas, jugadas, solución y pistas. No depende de la pantalla |
| `src/reglas.js` | Monta la casa a partir del número y la dificultad, y lleva el estado de la partida. No depende de la pantalla |
| `src/mansion.js`, `src/obra.js` | Salas, muebles, puertas y luces |
| `src/mecanismos.js` | Los mecanismos en 3D |
| `src/puzles.js` | Coloca los mecanismos, las cosas, los papeles y las puertas de cada casa |
| `src/papeles.js` | Las notas con las pistas y el emblema de cada mecanismo |
| `src/portada.js` | Dibujos de la portada y de la sala de espera |
| `src/dibujos.js`, `src/texturas.js` | Símbolos, cuadros y materiales |
| `src/gente.js` | Los demás jugadores |
| `src/red.js` | Salas y conexión |
| `src/sonido.js` | Sonido generado |
| `src/instalar.js` | Botón «Instalar la app» y uso sin conexión |
| `src/utiles.js` | Funciones pequeñas que usan varios archivos |
| `src/juego.js` | Luces, controles, menús y carga |

En la dirección se puede añadir `?calidad=alta`, `media` o `baja`.

Usa Three.js 0.170 y PeerJS 1.5.5 (licencia MIT las dos) y las letras Grenze y Grenze Gotisch (licencia OFL). Los textos de las licencias están en esta carpeta.
