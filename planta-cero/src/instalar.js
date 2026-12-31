// App instalable: botón «Instalar la app», pasos a mano y uso sin conexión.
import { $, url } from './utiles.js';

const enlace = location.origin + location.pathname;
const UA = navigator.userAgent;
const ANDROID = /Android/.test(UA);
const IOS = /iPhone|iPad|iPod/.test(UA) || (/Mac/.test(UA) && navigator.maxTouchPoints > 1);
const comoApp = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true;
const propia = comoApp && (url.has('app') || IOS); // el icono de Planta Cero abre con ?app
$('instalar').hidden = propia || /claude/.test(location.hostname);
addEventListener('appinstalled', () => {
  window.pideInstalar = null;
  $('instalar').hidden = true;
});
$('instalar').onclick = async () => {
  const p = window.pideInstalar;
  if (p) {
    window.pideInstalar = null;
    await p.prompt();
    return;
  }
  let txt;
  let pasos;
  const quita = 'Mantén pulsado el icono de Última Luz y elige Desinstalar. Si pregunta por los datos, no los borres.';
  if (comoApp) {
    txt = 'Ahora mismo estás dentro de otra app, probablemente Última Luz, y desde aquí no se puede instalar.';
    pasos = [
      quita,
      'Abre este enlace en Chrome y vuelve a pulsar Instalar la app.',
      'Después puedes instalar Última Luz otra vez.',
    ];
  } else if (IOS) {
    txt = 'En iPhone y iPad se instala desde Safari.';
    pasos = ['Abre este enlace en Safari.', 'Pulsa el botón Compartir.', 'Elige Añadir a pantalla de inicio.'];
  } else if (/; wv\)|FBAN|FBAV|Instagram|TikTok|musical_ly/.test(UA)) {
    txt = 'Estás en el navegador de otra app, que no deja instalar.';
    pasos = ['Abre este enlace en Chrome.', 'Vuelve a pulsar Instalar la app.'];
  } else if (ANDROID) {
    txt = 'Chrome todavía no ofrece la instalación directa.';
    pasos = [
      'Pulsa los tres puntos de Chrome y elige Añadir a pantalla de inicio o Instalar aplicación.',
      'Si no sale esa opción y tienes Última Luz instalada, quítala antes. ' + quita,
      'Recarga esta página y prueba otra vez.',
    ];
  } else {
    txt = 'El navegador todavía no ofrece la instalación directa.';
    pasos = [
      'Busca el icono de instalar en la barra de direcciones, o la opción Instalar del menú de Chrome o Edge.',
      'Si no aparece, recarga la página y prueba otra vez.',
    ];
  }
  $('insTxt').textContent = txt;
  $('insPasos').replaceChildren(
    ...pasos.map(t => {
      const l = document.createElement('li');
      l.textContent = t;
      return l;
    }),
  );
  $('insChrome').hidden = !ANDROID;
  $('insChrome').href = `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`;
  $('insCopia').textContent = 'Copiar el enlace';
  $('dInstalar').showModal();
  $('dInstalar').scrollTop = 0;
};
$('insCopia').onclick = async () => {
  try {
    await navigator.clipboard.writeText(enlace);
    $('insCopia').textContent = 'Enlace copiado';
  } catch {
    $('insCopia').textContent = enlace;
  }
};
if (
  'serviceWorker' in navigator &&
  location.protocol.startsWith('http') &&
  !/claude/.test(location.hostname) &&
  !url.has('prueba')
)
  navigator.serviceWorker.register('sw.js').catch(() => {});
