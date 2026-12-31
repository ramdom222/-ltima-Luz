// Velocidad de la mira y sonidos.
// ---------- audio ----------
let sensitivity = +storage.get('ultimaLuzSens') || 1.6;
const sensitivityInput = document.getElementById('sens');
const sensitivityOutput = document.getElementById('sensO');
function setSensitivity(v, show) {
  sensitivity = Math.round(Math.max(0.5, Math.min(3, v)) * 10) / 10;
  sensitivityInput.value = sensitivity;
  sensitivityOutput.textContent = sensitivity.toFixed(1) + '×';
  storage.set('ultimaLuzSens', sensitivity);
  if (show) {
    say('Mira ' + sensitivity.toFixed(1) + '×', 1);
  }
}
sensitivityInput.addEventListener('input', () => setSensitivity(+sensitivityInput.value));
setSensitivity(sensitivity);
let audioCtx = null;
function audio() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      /* no audio: play in silence */
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function noise(dur, freq, vol) {
  if (!audioCtx) return;
  const n = Math.floor(audioCtx.sampleRate * dur);
  const b = audioCtx.createBuffer(1, n, audioCtx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = audioCtx.createBufferSource();
  s.buffer = b;
  const f = audioCtx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = freq;
  const v = audioCtx.createGain();
  v.gain.value = vol;
  s.connect(f).connect(v).connect(audioCtx.destination);
  s.start();
}
function tone(f1, f2, dur, vol, type = 'sawtooth') {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator();
  const v = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f1, audioCtx.currentTime);
  o.frequency.exponentialRampToValueAtTime(f2, audioCtx.currentTime + dur);
  v.gain.setValueAtTime(vol, audioCtx.currentTime);
  v.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  o.connect(v).connect(audioCtx.destination);
  o.start();
  o.stop(audioCtx.currentTime + dur);
}
