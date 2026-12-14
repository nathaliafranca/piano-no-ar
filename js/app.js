// Piano no Ar: telas, aulas, tocador de músicas/exercícios e o desenho (teclado, mãos, notas caindo).
import * as M from "./maos.js";
import * as S from "./som.js";
import { EXERCICIOS, MUSICAS, NOME_DEDO, NOME_MAO, COR_DEDO, notaDoDedo, nomeNota } from "./musicas.js";

const $ = s => document.querySelector(s);
const cv = $("#tela"), ctx = cv.getContext("2d");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const SERIF = 'Georgia, "Times New Roman", serif';
let W = 0, H = 0, U = 1;
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight; U = Math.min(W, H) / 700;
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize); resize();

const config = { modo: localStorage.getItem("piano-modo") || "espera", vel: Number(localStorage.getItem("piano-vel") || 1), nomes: true };
const progresso = JSON.parse(localStorage.getItem("piano-progresso") || "{}");
let tela = "inicio", aviso = null, efeitos = [];

// ---------- teclado na tela (Dó3 até Si4) ----------
const BRANCAS = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71];
const ehPreta = m => [1, 3, 6, 8, 10].includes(m % 12);
function teclado() {
  const ww = Math.min((W * 0.94) / 14, 96), h = Math.min(H * 0.27, ww * 4.3);
  return { ww, h, x0: (W - ww * 14) / 2, y0: H - h - 16 };
}
function tecla(m) {
  const k = teclado();
  if (!ehPreta(m)) { const i = BRANCAS.indexOf(m); return { x: k.x0 + i * k.ww, y: k.y0, w: k.ww, h: k.h }; }
  const i = BRANCAS.indexOf(m - 1);
  return { x: k.x0 + (i + 1) * k.ww - k.ww * 0.31, y: k.y0, w: k.ww * 0.62, h: k.h * 0.62, preta: true };
}
// qual dedo toca cada tecla da posição de Dó
const DEDO_DA_TECLA = new Map();
for (const mao of ["L", "R"]) for (let d = 1; d <= 5; d++) DEDO_DA_TECLA.set(notaDoDedo(mao, d), { mao, dedo: d });

// ---------- avisos e efeitos ----------
function avisar(txt, cor = "#fff", ms = 1600) { aviso = { txt, cor, t: performance.now(), ms }; }
function efeito(m, cor, tipo = "ok") { efeitos.push({ m, cor, tipo, t: performance.now() }); }

// ---------- quando um dedo desce ----------
function tocou(mao, dedo, now) {
  const m = notaDoDedo(mao, dedo);
  S.nota(m, 0.8);
  efeito(m, COR_DEDO[dedo], "nota");
  if (tela === "dedos") licaoDedos(mao, dedo, now);
  else if (tela === "tocar") playerTocou(mao, dedo, now);
  else if (tela === "calib") teste.add(mao + dedo);
}

// ================= TELAS =================
function mostrar(id) {
  for (const s of ["#menu", "#lista", "#calib", "#resultado"]) $(s).hidden = s !== id;
  $("#barra").hidden = !["livre", "dedos", "tocar", "calib"].includes(tela);
}
function irMenu() {
  tela = "menu"; player = null; licao = null;
  mostrar("#menu");
  $("#menu .cards").innerHTML = `
    <button class="card" data-ir="dedos"><span>✋</span><b>Conheça seus dedos</b><small>aprenda os números de 1 a 5 de cada mão</small></button>
    <button class="card" data-ir="exercicios"><span>🏋️</span><b>Exercícios</b><small>solte e fortaleça os dedos</small>${resumo(EXERCICIOS)}</button>
    <button class="card" data-ir="musicas"><span>🎵</span><b>Músicas</b><small>melodias com o dedilhado certo</small>${resumo(MUSICAS)}</button>
    <button class="card" data-ir="livre"><span>🎹</span><b>Tocar livre</b><small>experimente à vontade</small></button>`;
  $("#menu .cards").querySelectorAll("[data-ir]").forEach(b => b.onclick = () => {
    const ir = b.dataset.ir;
    if (ir === "dedos") iniciarLicao();
    else if (ir === "livre") { tela = "livre"; $("#titulo").textContent = "🎹 Tocar livre"; opcoesLivre(); mostrar(null); }
    else abrirLista(ir === "musicas" ? MUSICAS : EXERCICIOS, ir === "musicas" ? "🎵 Músicas" : "🏋️ Exercícios");
  });
  $("#sens").value = M.config.sens;
}
const estrelas = n => "★".repeat(n) + "☆".repeat(3 - n);
function resumo(lista) {
  const total = lista.reduce((s, p) => s + (progresso[p.id]?.estrelas ?? 0), 0);
  return `<em>${total}/${lista.length * 3} ★</em>`;
}
function abrirLista(lista, titulo) {
  tela = "lista"; mostrar("#lista");
  $("#lista").innerHTML = `
    <h2>${titulo}</h2>
    <div class="modos">
      <label><input type="radio" name="modo" value="espera" ${config.modo === "espera" ? "checked" : ""}> ⏸ espera <small>(o app espera você acertar)</small></label>
      <label><input type="radio" name="modo" value="ritmo" ${config.modo === "ritmo" ? "checked" : ""}> ⏱ ritmo <small>(com metrônomo)</small></label>
      <label>velocidade <select id="vel"><option value="0.6">devagar</option><option value="0.8">média</option><option value="1">normal</option></select></label>
    </div>
    <div class="itens">${lista.map(p => `
      <button class="item" data-id="${p.id}">
        <b>${p.nome}</b><small>${p.desc}</small>
        <span class="nivel">${"●".repeat(p.nivel)}${"○".repeat(3 - p.nivel)}</span>
        <span class="est">${estrelas(progresso[p.id]?.estrelas ?? 0)}</span>
      </button>`).join("")}</div>
    <button class="sec" id="listaVoltar">← menu</button>`;
  $("#vel").value = String(config.vel);
  $("#vel").onchange = e => { config.vel = Number(e.target.value); localStorage.setItem("piano-vel", config.vel); };
  $("#lista").querySelectorAll('input[name="modo"]').forEach(r => r.onchange = () => { config.modo = r.value; localStorage.setItem("piano-modo", r.value); });
  $("#lista").querySelectorAll(".item").forEach(b => b.onclick = () => tocarPeca(lista.find(p => p.id === b.dataset.id)));
  $("#listaVoltar").onclick = irMenu;
}
function opcoesLivre() {
  $("#opcoes").innerHTML = `<label><input type="checkbox" id="nomes" ${config.nomes ? "checked" : ""}> nomes das notas</label>`;
  $("#nomes").onchange = e => config.nomes = e.target.checked;
}

// ---------- calibração ----------
let teste = new Set(), calibFase = "esperando";
function abrirCalibracao() {
  tela = "calib"; calibFase = "esperando"; teste = new Set(); calibMontada = null;
  $("#titulo").textContent = "🎯 Calibrar"; $("#opcoes").innerHTML = "";
  mostrar("#calib");
  M.comecarCalibracao();
}
// o painel é montado uma vez por fase; depois só as partes que mudam são atualizadas
let calibMontada = null;
function montarCalibracao() {
  calibMontada = calibFase;
  if (calibFase === "esperando") {
    $("#calib").innerHTML = `
      <h2>Vamos conhecer suas mãos</h2>
      <ol>
        <li>Coloque <b>as duas mãos</b> na frente da câmera, como se estivessem sobre um piano.</li>
        <li>Dedos <b>relaxados e levemente curvados</b>. A câmera precisa ver todos os dedos.</li>
        <li>Fique paradinha uns segundos…</li>
      </ol>
      <div class="prog"><i></i></div>
      <p class="dica"></p>`;
    return;
  }
  const linha = mao => (mao === "L" ? [5, 4, 3, 2, 1] : [1, 2, 3, 4, 5]).map(d => `<span data-k="${mao}${d}" style="--c:${COR_DEDO[d]}">${d}</span>`).join("");
  $("#calib").innerHTML = `
    <h2>✓ Pronto! Agora teste</h2>
    <p>Dobre <b>cada dedo</b>, um de cada vez, como se apertasse uma tecla. Cada um que funcionar acende:</p>
    <div class="teste"><div><small>esquerda</small>${linha("L")}</div><div><small>direita</small>${linha("R")}</div></div>
    <p class="dica">Dedo não acende? Aumente a sensibilidade. Acendendo sem querer? Diminua.</p>
    <label>sensibilidade <select id="sens2"><option value="facil">alta (dobra pouco)</option><option value="normal">normal</option><option value="dificil">baixa (dobra bem)</option></select></label>
    <div class="botoes"><button class="sec" id="recal">↺ calibrar de novo</button><button id="calibOk">pronto →</button></div>`;
  $("#calibOk").onclick = irMenu;
  $("#recal").onclick = abrirCalibracao;
  $("#sens2").value = M.config.sens;
  $("#sens2").onchange = e => { M.config.sens = e.target.value; localStorage.setItem("piano-sens", e.target.value); };
}
function atualizarCalibracao() {
  const p = M.progressoCalibracao(), ambas = M.lados.L.visivel && M.lados.R.visivel;
  if (calibFase === "esperando" && p >= 1) { M.terminarCalibracao(); calibFase = "teste"; S.brilho(); }
  if (calibMontada !== calibFase) montarCalibracao();
  if (calibFase === "esperando") {
    $("#calib .prog i").style.width = `${(p * 100) | 0}%`;
    $("#calib .dica").innerHTML = ambas ? "✓ estou vendo as duas mãos, segura assim…" : "👀 mostre as <b>duas</b> mãos";
  } else $("#calib").querySelectorAll("[data-k]").forEach(s => s.classList.toggle("ok", teste.has(s.dataset.k)));
}

// ---------- lição: conheça seus dedos ----------
let licao = null;
function iniciarLicao() {
  tela = "dedos"; mostrar(null);
  $("#titulo").textContent = "✋ Conheça seus dedos"; $("#opcoes").innerHTML = "";
  licao = { rodada: 0, total: 12, acertos: 0, erros: 0, t0: performance.now(), alvo: null, livreAte: 0 };
  novoAlvo();
}
function novoAlvo() {
  let a;
  do a = { mao: Math.random() < 0.5 ? "L" : "R", dedo: 1 + ((Math.random() * 5) | 0) };
  while (licao.alvo && a.mao === licao.alvo.mao && a.dedo === licao.alvo.dedo);
  licao.alvo = a;
}
function licaoDedos(mao, dedo, now) {
  if (now < licao.livreAte) return;
  const a = licao.alvo;
  if (mao === a.mao && dedo === a.dedo) {
    licao.acertos++; licao.rodada++; S.brilho();
    efeito(notaDoDedo(mao, dedo), "#7dffb2", "ok");
    avisar(["isso! ✨", "muito bem! 👏", "acertou! 🎉", "perfeito! ⭐"][licao.rodada % 4], "#7dffb2");
    if (licao.rodada >= licao.total) return terminar({ id: "licao-dedos", nome: "Conheça seus dedos" }, licao.acertos, licao.erros, 0, licao.t0);
    licao.livreAte = now + 550;
    setTimeout(novoAlvo, 450);
  } else {
    licao.erros++; S.erro();
    efeito(notaDoDedo(mao, dedo), "#ff5a5a", "erro");
    avisar(`esse foi o dedo ${dedo} (${NOME_DEDO[dedo]}) da mão ${NOME_MAO[mao]}`, "#ffb3b3", 1800);
  }
}

// ---------- tocador de exercícios e músicas ----------
let player = null;
function tocarPeca(peca) {
  tela = "tocar"; mostrar(null);
  $("#titulo").textContent = `${peca.nome} · ${peca.desc}`;
  $("#opcoes").innerHTML = `<span class="tag">${config.modo === "espera" ? "⏸ espera" : "⏱ ritmo"}</span>`;
  const now = performance.now(), beat = 60000 / (peca.bpm * config.vel);
  const p = { peca, modo: config.modo, beat, i: 0, marcados: new Set(), acertos: 0, erros: 0, perdidas: 0, t0: now };
  if (p.modo === "ritmo") {
    p.inicio = now + beat * 4;                       // 4 tempos de contagem antes de começar
    p.notas = []; let b = 0;
    peca.itens.forEach((it, k) => { for (const [mao, dedo] of it.n) p.notas.push({ k, mao, dedo, t: p.inicio + b * beat, d: it.d, hit: false, miss: false }); b += it.d; });
    p.fim = p.inicio + b * beat;
    p.proxClique = now; p.cliques = 0;
  }
  player = p;
}
function playerTocou(mao, dedo, now) {
  const p = player;
  if (!p) return;
  if (p.modo === "espera") {
    const it = p.peca.itens[p.i];
    if (!it) return;
    const chave = mao + dedo;
    if (it.n.some(([m, d]) => m + d === chave) && !p.marcados.has(chave)) {
      p.marcados.add(chave); p.acertos++;
      if (p.marcados.size === it.n.length) {
        p.i++; p.marcados.clear();
        if (p.i >= p.peca.itens.length) terminar(p.peca, p.acertos, p.erros, 0, p.t0);
      }
    } else if (!p.marcados.has(chave)) {
      p.erros++; S.erro();
      efeito(notaDoDedo(mao, dedo), "#ff5a5a", "erro");
      const [m0, d0] = it.n.find(([m, d]) => !p.marcados.has(m + d)) ?? it.n[0];
      avisar(`era o dedo ${d0} (${NOME_DEDO[d0]}) da mão ${NOME_MAO[m0]}`, "#ffb3b3");
    }
  } else {
    const cands = p.notas.filter(n => !n.hit && !n.miss && n.mao === mao && n.dedo === dedo && Math.abs(now - n.t) < 320);
    if (cands.length) {
      const n = cands.reduce((a, b) => Math.abs(now - a.t) < Math.abs(now - b.t) ? a : b);
      n.hit = true; p.acertos++;
      const dt = Math.abs(now - n.t);
      avisar(dt < 110 ? "perfeito!" : "bom!", dt < 110 ? "#7dffb2" : "#ffe08f", 600);
    } else { p.erros++; efeito(notaDoDedo(mao, dedo), "#ff5a5a", "erro"); }
  }
}
function atualizarPlayer(now) {
  const p = player;
  if (!p || p.modo !== "ritmo") return;
  if (now >= p.proxClique && now < p.fim + p.beat) { S.clique(p.cliques % 4 === 0); p.cliques++; p.proxClique += p.beat; }
  for (const n of p.notas) if (!n.hit && !n.miss && now > n.t + 320) { n.miss = true; p.perdidas++; }
  if (now > p.fim + 1200) terminar(p.peca, p.acertos, p.erros, p.perdidas, p.t0);
}

// ---------- resultado ----------
function terminar(peca, acertos, erros, perdidas, t0) {
  const prec = acertos / Math.max(1, acertos + erros + perdidas);
  const est = prec >= 0.95 ? 3 : prec >= 0.8 ? 2 : prec >= 0.5 ? 1 : 0;
  const antes = progresso[peca.id];
  if (!antes || est > antes.estrelas || (est === antes.estrelas && prec > antes.prec)) {
    progresso[peca.id] = { estrelas: est, prec };
    localStorage.setItem("piano-progresso", JSON.stringify(progresso));
  }
  const seg = Math.round((performance.now() - t0) / 1000);
  tela = "resultado"; const ultimo = player?.peca ?? null; player = null; licao = null;
  mostrar("#resultado");
  if (est >= 2) S.fanfarra();
  $("#resultado").innerHTML = `
    <h2>${est === 3 ? "Maravilhoso! 🎉" : est === 2 ? "Muito bem! 👏" : est === 1 ? "Bom começo! 💪" : "Vamos de novo? 🙂"}</h2>
    <div class="grande">${estrelas(est)}</div>
    <p>${peca.nome}</p>
    <div class="numeros"><div><b>${Math.round(prec * 100)}%</b><small>precisão</small></div><div><b>${acertos}</b><small>acertos</small></div><div><b>${erros + perdidas}</b><small>erros</small></div><div><b>${seg}s</b><small>tempo</small></div></div>
    <div class="botoes"><button class="sec" id="resMenu">← menu</button><button id="resDeNovo">↺ tentar de novo</button></div>`;
  $("#resMenu").onclick = irMenu;
  $("#resDeNovo").onclick = () => ultimo ? tocarPeca(ultimo) : iniciarLicao();
}

// ================= DESENHO =================
function fitVideo() {
  const v = M.video, vw = v.videoWidth || 16, vh = v.videoHeight || 9, s = Math.max(W / vw, H / vh);
  return { ox: (W - vw * s) / 2, oy: (H - vh * s) / 2, dw: vw * s, dh: vh * s };
}
const naTela = (p, f) => ({ x: W - (f.ox + p.x * f.dw), y: f.oy + p.y * f.dh });

function fundo() {
  const g = ctx.createRadialGradient(W / 2, H * 0.35, 0, W / 2, H * 0.35, Math.max(W, H) * 0.8);
  g.addColorStop(0, "#1d1b3a"); g.addColorStop(1, "#07060f");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (M.pronto()) {
    const f = fitVideo();
    ctx.save(); ctx.globalAlpha = 0.22; ctx.translate(W, 0); ctx.scale(-1, 1);
    ctx.drawImage(M.video, f.ox, f.oy, f.dw, f.dh); ctx.restore();
  }
}
const OSSOS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
function maos(now) {
  if (!M.pronto()) return;
  const f = fitVideo(), lim = M.SENSIBILIDADE[M.config.sens];
  for (const k of ["L", "R"]) {
    const lado = M.lados[k];
    if (!lado.visivel || !lado.lm) continue;
    const P = i => naTela(lado.lm[i], f);
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
    for (const [a, b] of OSSOS) { const p = P(a), q = P(b); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
    [4, 8, 12, 16, 20].forEach((t, i) => {
      const d = i + 1, p = P(t), baixo = lado.baixo[i], r = (baixo ? 17 : 13) * U;
      const alvo = (tela === "dedos" && licao?.alvo.mao === k && licao.alvo.dedo === d) || (tela === "tocar" && alvoAtual(k, d));
      if (alvo) { ctx.strokeStyle = `rgba(255,224,143,${0.6 + 0.4 * Math.sin(now * 0.012)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, r + 9 * U, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = baixo ? COR_DEDO[d] : "rgba(10,10,25,.75)";
      ctx.strokeStyle = COR_DEDO[d]; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); ctx.stroke();
      // medidor: quanto falta pra "apertar"
      const q = clamp(lado.queda[i] / lim, 0, 1);
      if (!baixo && q > 0.1) { ctx.strokeStyle = COR_DEDO[d]; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, r + 5 * U, -Math.PI / 2, -Math.PI / 2 + q * TAU); ctx.stroke(); }
      ctx.fillStyle = baixo ? "#111" : "#fff"; ctx.font = `bold ${Math.round(14 * U)}px ${SERIF}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(d), p.x, p.y + 1);
    });
    const w = P(0);
    ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = `italic ${Math.round(15 * U)}px ${SERIF}`;
    ctx.fillText(`mão ${NOME_MAO[k]}`, w.x, w.y + 26 * U);
  }
}
function alvoAtual(mao, dedo) {
  const p = player;
  if (!p) return false;
  if (p.modo === "espera") { const it = p.peca.itens[p.i]; return !!it && it.n.some(([m, d]) => m === mao && d === dedo) && !p.marcados.has(mao + dedo); }
  const now = performance.now();
  return p.notas.some(n => !n.hit && !n.miss && n.mao === mao && n.dedo === dedo && Math.abs(now - n.t) < 320);
}

function desenharTeclado(now) {
  const k = teclado(), acesas = new Map(), alvos = new Set();
  for (const m of ["L", "R"]) M.lados[m].baixo.forEach((b, i) => { if (b) acesas.set(notaDoDedo(m, i + 1), COR_DEDO[i + 1]); });
  for (const [mao, dedo] of teclasTeclado) acesas.set(notaDoDedo(mao, dedo), COR_DEDO[dedo]);
  if (tela === "dedos" && licao) alvos.add(notaDoDedo(licao.alvo.mao, licao.alvo.dedo));
  if (player?.modo === "espera") { const it = player.peca.itens[player.i]; it?.n.forEach(([m, d]) => { if (!player.marcados.has(m + d)) alvos.add(notaDoDedo(m, d)); }); }
  // faixas das mãos + números dos dedos em cima das teclas
  for (const mao of ["L", "R"]) {
    const a = tecla(notaDoDedo(mao, mao === "L" ? 5 : 1)), b = tecla(notaDoDedo(mao, mao === "L" ? 1 : 5));
    ctx.fillStyle = "rgba(255,224,143,.08)"; ctx.fillRect(a.x, k.y0 - 40 * U, b.x + b.w - a.x, 36 * U);
    ctx.fillStyle = "rgba(255,224,143,.75)"; ctx.font = `italic ${Math.round(13 * U)}px ${SERIF}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(`mão ${NOME_MAO[mao]}`, (a.x + b.x + b.w) / 2, k.y0 - 50 * U);
    for (let d = 1; d <= 5; d++) {
      const t = tecla(notaDoDedo(mao, d)), cx = t.x + t.w / 2, cy = k.y0 - 22 * U;
      ctx.fillStyle = COR_DEDO[d]; ctx.beginPath(); ctx.arc(cx, cy, 11 * U, 0, TAU); ctx.fill();
      ctx.fillStyle = "#151020"; ctx.font = `bold ${Math.round(13 * U)}px ${SERIF}`; ctx.fillText(String(d), cx, cy + 1);
    }
  }
  const pintar = (m, t) => {
    const cor = acesas.get(m), alvo = alvos.has(m);
    const g = ctx.createLinearGradient(0, t.y, 0, t.y + t.h);
    if (t.preta) { g.addColorStop(0, cor ?? "#2b2838"); g.addColorStop(1, cor ?? "#0c0b12"); }
    else { g.addColorStop(0, cor ?? "#fbf8f1"); g.addColorStop(0.85, cor ?? "#efe8da"); g.addColorStop(1, cor ?? "#d9d0bf"); }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(t.x + 1, t.y + (cor ? 3 : 0), t.w - 2, t.h, [0, 0, 6, 6]); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = 1; ctx.stroke();
    if (alvo) {
      ctx.strokeStyle = `rgba(255,214,102,${0.65 + 0.35 * Math.sin(now * 0.012)})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(t.x + 3, t.y + 3, t.w - 6, t.h - 6, 6); ctx.stroke();
    }
    if (!t.preta && config.nomes) {
      ctx.fillStyle = m === 60 ? "#b8860b" : "rgba(40,30,20,.55)"; ctx.font = `${Math.round(12 * U)}px ${SERIF}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(nomeNota(m) + (m === 60 ? " central" : ""), t.x + t.w / 2, t.y + t.h - 16 * U);
    }
  };
  for (const m of BRANCAS) pintar(m, tecla(m));
  for (let m = 48; m <= 71; m++) if (ehPreta(m)) pintar(m, tecla(m));
  // brilhos e erros por cima das teclas
  efeitos = efeitos.filter(e => now - e.t < 700);
  for (const e of efeitos) {
    const t = tecla(e.m), a = 1 - (now - e.t) / 700;
    ctx.save(); ctx.globalAlpha = a;
    if (e.tipo === "erro") { ctx.fillStyle = "rgba(255,70,70,.45)"; ctx.fillRect(t.x, t.y, t.w, t.h); }
    else {
      const g = ctx.createLinearGradient(0, t.y - 120 * U * (1 - a), 0, t.y);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, e.cor);
      ctx.fillStyle = g; ctx.fillRect(t.x + t.w * 0.2, t.y - 160 * U * (1 - a) - 10, t.w * 0.6, 160 * U * (1 - a) + 10);
      if (tela === "livre" && config.nomes) { ctx.fillStyle = "#fff"; ctx.font = `bold ${Math.round(18 * U)}px ${SERIF}`; ctx.textAlign = "center"; ctx.fillText(nomeNota(e.m), t.x + t.w / 2, t.y - 70 * U - 60 * U * (1 - a)); }
    }
    ctx.restore();
  }
}

// bloquinhos das notas: no modo espera, as próximas empilhadas; no ritmo, caindo no tempo
function desenharTrilha(now) {
  const p = player;
  if (!p) return;
  const k = teclado(), base = k.y0 - 64 * U, row = 52 * U, topo = 70;
  const bloco = (mao, dedo, yBase, altura, atual, feito) => {
    const t = tecla(notaDoDedo(mao, dedo)), x = t.x + t.w * 0.1, w = t.w * 0.8;
    if (yBase < topo) return;
    ctx.save();
    ctx.globalAlpha = feito ? 0.25 : atual ? 1 : 0.75;
    ctx.fillStyle = COR_DEDO[dedo];
    if (atual) { ctx.shadowColor = COR_DEDO[dedo]; ctx.shadowBlur = 20; }
    ctx.beginPath(); ctx.roundRect(x, Math.max(topo, yBase - altura), w, Math.min(altura, yBase - topo), 8); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "#151020"; ctx.font = `bold ${Math.round(18 * U)}px ${SERIF}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (yBase - altura / 2 > topo + 10) ctx.fillText(String(dedo), x + w / 2, yBase - Math.min(altura, 40 * U) / 2);
    ctx.restore();
  };
  if (p.modo === "espera") {
    const itens = p.peca.itens;
    for (let j = 7; j >= 0; j--) {
      const it = itens[p.i + j]; if (!it) continue;
      const yb = base - j * row;
      for (const [m, d] of it.n) bloco(m, d, yb, row * 0.8, j === 0, j === 0 && p.marcados.has(m + d));
    }
    // progresso
    ctx.fillStyle = "rgba(255,224,143,.8)"; ctx.font = `italic ${Math.round(14 * U)}px ${SERIF}`; ctx.textAlign = "right"; ctx.textBaseline = "top";
    ctx.fillText(`${p.i}/${itens.length}`, W - 20, 64);
  } else {
    for (const n of p.notas) {
      const yb = base - ((n.t - now) / p.beat) * row;
      if (yb > base + 40 || yb < topo) continue;
      bloco(n.mao, n.dedo, yb, n.d * row * 0.85, Math.abs(now - n.t) < 320 && !n.hit, n.hit);
    }
    ctx.strokeStyle = "rgba(255,224,143,.5)"; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(k.x0, base); ctx.lineTo(k.x0 + k.ww * 14, base); ctx.stroke(); ctx.setLineDash([]);
    if (now < p.inicio) {
      ctx.fillStyle = "#ffe08f"; ctx.font = `bold ${Math.round(80 * U)}px ${SERIF}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(Math.ceil((p.inicio - now) / p.beat)), W / 2, H * 0.35);
    }
  }
}

// cartão da lição dos dedos: as duas mãos desenhadas com o dedo pedido aceso
function desenharLicao(now) {
  if (!licao) return;
  const a = licao.alvo, cx = W / 2, cy = H * 0.26, s = 62 * U;
  ctx.fillStyle = "rgba(10,8,25,.7)"; ctx.beginPath(); ctx.roundRect(cx - 290 * U, cy - 120 * U, 580 * U, 220 * U, 18); ctx.fill();
  ctx.fillStyle = "#ffe08f"; ctx.font = `italic ${Math.round(22 * U)}px ${SERIF}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(`dobre o dedo`, cx, cy - 92 * U);
  ctx.fillStyle = "#fff"; ctx.font = `bold ${Math.round(34 * U)}px ${SERIF}`;
  ctx.fillText(`${a.dedo} · ${NOME_DEDO[a.dedo]} da mão ${NOME_MAO[a.mao]}`, cx, cy - 56 * U);
  iconeMao(cx - 130 * U, cy + 40 * U, s, "L", a.mao === "L" ? a.dedo : 0, now);
  iconeMao(cx + 130 * U, cy + 40 * U, s, "R", a.mao === "R" ? a.dedo : 0, now);
  ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.font = `${Math.round(14 * U)}px ${SERIF}`;
  ctx.fillText(`${licao.rodada}/${licao.total}  ·  ✓ ${licao.acertos}  ✗ ${licao.erros}`, cx, cy + 88 * U);
}
// mão vista de cima, como no piano: na direita o polegar fica à esquerda; na esquerda, à direita
function iconeMao(x, y, s, mao, destaque, now) {
  const ordem = mao === "R" ? [1, 2, 3, 4, 5] : [5, 4, 3, 2, 1];
  ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.beginPath(); ctx.roundRect(x - s * 0.75, y - s * 0.15, s * 1.5, s * 0.8, s * 0.25); ctx.fill();
  ordem.forEach((d, i) => {
    const pol = d === 1, fx = x - s * 0.6 + i * s * 0.3, comp = [0, 0.55, 0.85, 0.95, 0.85, 0.65][d] * s;
    const ang = pol ? (mao === "R" ? -0.6 : 0.6) : 0, fy = pol ? y + s * 0.1 : y - s * 0.1;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(ang);
    const on = d === destaque;
    ctx.fillStyle = on ? COR_DEDO[d] : "rgba(255,255,255,.22)";
    if (on) { ctx.shadowColor = COR_DEDO[d]; ctx.shadowBlur = 16 + 8 * Math.sin(now * 0.012); }
    ctx.beginPath(); ctx.roundRect(-s * 0.11, -comp, s * 0.22, comp, s * 0.11); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = on ? "#151020" : "#fff"; ctx.font = `bold ${Math.round(s * 0.22)}px ${SERIF}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(d), 0, -comp + s * 0.14);
    ctx.restore();
  });
}

function desenharAviso(now) {
  if (!aviso) return;
  const k = (now - aviso.t) / aviso.ms;
  if (k > 1) { aviso = null; return; }
  ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 3);
  ctx.fillStyle = aviso.cor; ctx.font = `bold ${Math.round(24 * U)}px ${SERIF}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.shadowColor = "#000"; ctx.shadowBlur = 8;
  ctx.fillText(aviso.txt, W / 2, teclado().y0 - 90 * U - k * 20);
  ctx.restore();
}

// ================= LAÇO =================
function loop(now) {
  for (const e of M.atualizar(now)) if (e.tipo === "desce") tocou(e.mao, e.dedo, now);
  atualizarPlayer(now);
  fundo();
  if (tela !== "inicio") {
    if (tela === "tocar") desenharTrilha(now);
    desenharTeclado(now);
    maos(now);
    if (tela === "dedos") desenharLicao(now);
    if (tela === "calib") atualizarCalibracaoThrottle(now);
    desenharAviso(now);
  }
  requestAnimationFrame(loop);
}
let ultCalib = 0;
function atualizarCalibracaoThrottle(now) { if (now - ultCalib > 150) { ultCalib = now; atualizarCalibracao(); } }

// teclado do computador como reserva: A S D F G = mão esquerda (5 4 3 2 1), H J K L Ç = mão direita (1 2 3 4 5)
const TECLAS = { a: ["L", 5], s: ["L", 4], d: ["L", 3], f: ["L", 2], g: ["L", 1], h: ["R", 1], j: ["R", 2], k: ["R", 3], l: ["R", 4], "ç": ["R", 5], ";": ["R", 5] };
const teclasTeclado = new Set();
addEventListener("keydown", e => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.repeat) return;
  const t = TECLAS[e.key.toLowerCase()];
  if (t && tela !== "inicio") { teclasTeclado.add(t); tocou(t[0], t[1], performance.now()); }
  if (e.key === "Escape" && ["livre", "dedos", "tocar", "calib"].includes(tela)) irMenu();
});
addEventListener("keyup", e => { const t = TECLAS[e.key.toLowerCase()]; if (t) teclasTeclado.delete(t); });
// clicar/tocar nas teclas da tela também toca
cv.addEventListener("pointerdown", e => {
  if (tela === "inicio") return;
  for (let m = 71; m >= 48; m--) {                // pretas primeiro (ficam por cima das brancas)
    const t = tecla(m);
    if (!ehPreta(m)) continue;
    if (e.clientX >= t.x && e.clientX <= t.x + t.w && e.clientY >= t.y && e.clientY <= t.y + t.h) return clicouTecla(m);
  }
  for (const m of BRANCAS) { const t = tecla(m); if (e.clientX >= t.x && e.clientX <= t.x + t.w && e.clientY >= t.y && e.clientY <= t.y + t.h) return clicouTecla(m); }
});
function clicouTecla(m) {
  const pos = DEDO_DA_TECLA.get(m);
  if (pos) tocou(pos.mao, pos.dedo, performance.now());
  else { S.nota(m, 0.8); efeito(m, "#ffffff", "nota"); }
}

$("#voltar").onclick = irMenu;
$("#btnCalibrar").onclick = abrirCalibracao;
$("#sens").onchange = e => { M.config.sens = e.target.value; localStorage.setItem("piano-sens", e.target.value); };
$("#inicio button").onclick = async () => {
  S.iniciarSom();
  $("#inicio button").disabled = true;
  $("#inicio .msg").textContent = "carregando o leitor de mãos e pedindo a câmera…";
  let camOk = true;
  try { await M.iniciar(); }
  catch (e) { console.error(e); camOk = false; }
  $("#inicio").remove();
  if (!camOk) { irMenu(); avisar("sem câmera: toque pelo teclado (A S D F G · H J K L Ç) ou clicando nas teclas", "#ffe08f", 6000); }
  else if (M.calibrado()) irMenu(); else abrirCalibracao();
};
Object.assign(window, { irMenu, abrirCalibracao });
requestAnimationFrame(loop);
