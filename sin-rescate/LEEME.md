# Sin Rescate

Escape room en 3D para el navegador, en ordenador y móvil, para una a cuatro personas. Despiertas en la celda de una mansión y tienes que salir antes de que vuelva el secuestrador. El tiempo lo eligen los jugadores: 20, 30, 45, 60 o 90 minutos, otro cualquiera de 10 a 180, o sin reloj.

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
| `src/reglas.js` | Puzles, soluciones, pistas, mensajes y estado de la partida. No depende de la pantalla |
| `src/mansion.js`, `src/obra.js` | Salas, muebles, puertas y luces |
| `src/puzles.js` | Los nueve mecanismos |
| `src/dibujos.js`, `src/texturas.js` | Papeles, símbolos, cuadros y materiales |
| `src/gente.js` | Los demás jugadores |
| `src/red.js` | Salas y conexión |
| `src/sonido.js` | Sonido generado |
| `src/juego.js` | Luces, controles, menús y carga |

En la dirección se puede añadir `?calidad=alta`, `media` o `baja`.

Usa Three.js 0.170 y PeerJS 1.5.5 (licencia MIT las dos) y las letras Grenze y Grenze Gotisch (licencia OFL). Los textos de las licencias están en esta carpeta.
