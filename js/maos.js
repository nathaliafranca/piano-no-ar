// Leitura das mãos: qual mão é qual, e qual dedo "abaixou" (tocou a tecla).
//
// Como saber se um dedo dobrou, de qualquer ângulo de câmera?
// O MediaPipe também devolve a mão em 3D, em metros ("worldLandmarks"). Pra cada dedo medimos
// o quanto ele está "reto": distância da base até a ponta dividida pelo comprimento somado dos ossos.
// Dedo esticado ≈ 1; dobrado, bem menos. Comparamos com o "repouso" de cada dedo (calibração):
// abaixou mais que o limite = tocou.
import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

export const video = document.createElement("video");
video.playsInline = true; video.muted = true;

// quanto o dedo precisa dobrar (queda da "retidão") pra contar como toque
export const SENSIBILIDADE = { facil: 0.035, normal: 0.05, dificil: 0.07 };
export const config = { sens: localStorage.getItem("piano-sens") || "normal" };

let det = null, lastVT = -1;
export async function iniciar() {
  const vision = await FilesetResolver.forVisionTasks(WASM);
  const opts = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: "VIDEO", numHands: 2 });
  try { det = await HandLandmarker.createFromOptions(vision, opts("GPU")); }
  catch { det = await HandLandmarker.createFromOptions(vision, opts("CPU")); }
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, height: { ideal: 540 }, facingMode: "user" }, audio: false });
  await video.play();
}
export const pronto = () => !!det && video.readyState >= 2;

// cadeias de cada dedo (pontos do MediaPipe): polegar parte da base do polegar; os outros, do pulso
const CADEIA = [[1, 2, 3, 4], [0, 5, 6, 7, 8], [0, 9, 10, 11, 12], [0, 13, 14, 15, 16], [0, 17, 18, 19, 20]];
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function retidao(w, f) {
  const c = CADEIA[f];
  let len = 0;
  for (let i = 0; i < c.length - 1; i++) len += d3(w[c[i]], w[c[i + 1]]);
  return d3(w[c[0]], w[c[c.length - 1]]) / (len || 1);
}

function novoLado() { return { visivel: false, lm: null, s: [0, 0, 0, 0, 0], base: [null, null, null, null, null], baixo: [false, false, false, false, false], queda: [0, 0, 0, 0, 0] }; }
export const lados = { L: novoLado(), R: novoLado() };

// calibração: guarda a média da retidão de cada dedo com as mãos relaxadas
const calib = { ativa: false, amostras: { L: [[], [], [], [], []], R: [[], [], [], [], []] } };
export function comecarCalibracao() { calib.ativa = true; for (const k of ["L", "R"]) calib.amostras[k] = [[], [], [], [], []]; }
export function progressoCalibracao() {
  return Math.min(1, Math.min(...["L", "R"].map(k => calib.amostras[k][1].length)) / 45);
}
export function terminarCalibracao() {
  calib.ativa = false;
  for (const k of ["L", "R"]) for (let f = 0; f < 5; f++) {
    const a = calib.amostras[k][f];
    if (a.length) lados[k].base[f] = a.reduce((s, v) => s + v, 0) / a.length;
  }
  localStorage.setItem("piano-base", JSON.stringify({ L: lados.L.base, R: lados.R.base }));
}
export function calibrado() { return lados.L.base[1] !== null && lados.R.base[1] !== null; }
try {
  const salvo = JSON.parse(localStorage.getItem("piano-base"));
  if (salvo?.L && salvo?.R) { lados.L.base = salvo.L; lados.R.base = salvo.R; }
} catch {}

// lê um quadro novo e devolve os eventos [{mao:"L"|"R", dedo:1..5, tipo:"desce"|"sobe"}]
export function atualizar(now) {
  const ev = [];
  if (!pronto() || video.currentTime === lastVT) return ev;
  lastVT = video.currentTime;
  const res = det.detectForVideo(video, now);
  const hs = (res.landmarks ?? []).map((lm, i) => ({ lm, w: res.worldLandmarks?.[i], x: 1 - lm[0].x }));
  // qual é qual: a mão que aparece mais à esquerda na tela (imagem espelhada) é a esquerda
  hs.sort((a, b) => a.x - b.x);
  const atrib = {};
  if (hs.length >= 2) { atrib.L = hs[0]; atrib.R = hs[hs.length - 1]; }
  else if (hs.length === 1) atrib[hs[0].x < 0.5 ? "L" : "R"] = hs[0];
  const limite = SENSIBILIDADE[config.sens] ?? 0.05;
  for (const k of ["L", "R"]) {
    const lado = lados[k], h = atrib[k];
    if (!h || !h.w) {
      for (let f = 0; f < 5; f++) if (lado.baixo[f]) { lado.baixo[f] = false; ev.push({ mao: k, dedo: f + 1, tipo: "sobe" }); }
      lado.visivel = false; lado.lm = null; continue;
    }
    lado.visivel = true; lado.lm = h.lm;
    for (let f = 0; f < 5; f++) {
      const s = retidao(h.w, f);
      lado.s[f] = s;
      if (calib.ativa) { calib.amostras[k][f].push(s); continue; }
      if (lado.base[f] === null) lado.base[f] = s;
      const queda = lado.base[f] - s;
      lado.queda[f] = queda;
      if (!lado.baixo[f] && queda > limite) { lado.baixo[f] = true; ev.push({ mao: k, dedo: f + 1, tipo: "desce" }); }
      else if (lado.baixo[f] && queda < limite * 0.5) { lado.baixo[f] = false; ev.push({ mao: k, dedo: f + 1, tipo: "sobe" }); }
      // o repouso se ajusta devagar (a mão relaxa ou muda de posição com o tempo)
      if (!lado.baixo[f]) lado.base[f] += (s - lado.base[f]) * (s > lado.base[f] ? 0.15 : 0.01);
    }
  }
  return ev;
}
