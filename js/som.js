// Som de piano sintetizado (harmônicos que somem aos poucos + filtro que "escurece" a nota),
// metrônomo e efeitos. Nada de arquivos de áudio.
let actx = null, out = null, verb = null;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export function iniciarSom() {
  if (actx) { actx.resume(); return; }
  actx = new (window.AudioContext || window.webkitAudioContext)();
  out = actx.createGain(); out.gain.value = 0.7;
  const comp = actx.createDynamicsCompressor();         // segura o volume quando várias notas tocam juntas
  out.connect(comp).connect(actx.destination);
  verb = actx.createConvolver();
  const len = actx.sampleRate * 2.2, ir = actx.createBuffer(2, len, actx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  verb.buffer = ir;
  const wet = actx.createGain(); wet.gain.value = 0.22; verb.connect(wet).connect(comp);
}
export const agora = () => actx ? actx.currentTime : 0;

export function nota(m, vel = 0.8, quando = 0) {
  if (!actx) return;
  const t = quando || actx.currentTime, f = hz(m);
  const dur = Math.max(1.2, 3.4 - (m - 48) * 0.05);    // notas graves duram mais
  const g = actx.createGain(), lp = actx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(Math.min(16000, f * 9), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(200, f * 1.8), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.32 * vel, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.1 * vel, t + 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(lp); lp.connect(out); lp.connect(verb);
  [[1, 1], [2.002, 0.42], [3.005, 0.18], [4.012, 0.1], [5.02, 0.04]].forEach(([k, a]) => {
    const o = actx.createOscillator(), og = actx.createGain();
    o.frequency.value = f * k; og.gain.value = a;
    o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.05);
  });
}
function bip(f, t, dur, vol, type = "sine") {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
export function clique(forte = false, quando = 0) { if (actx) bip(forte ? 1760 : 1320, quando || actx.currentTime, 0.05, forte ? 0.18 : 0.1, "square"); }
export function erro() { if (actx) { const t = actx.currentTime; bip(180, t, 0.18, 0.12, "triangle"); } }
export function brilho() { if (actx) { const t = actx.currentTime; [84, 88, 91, 96].forEach((m, i) => bip(hz(m), t + i * 0.05, 0.4, 0.06)); } }
export function fanfarra() { if (!actx) return; const t = actx.currentTime; [60, 64, 67, 72].forEach((m, i) => nota(m, 0.7, t + i * 0.12)); nota(76, 0.8, t + 0.5); nota(72, 0.6, t + 0.5); }
