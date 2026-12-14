// Músicas e exercícios, todos na "posição de Dó" (cada dedo fica numa nota só).
// Mão direita: Dó Ré Mi Fá Sol = dedos 1 2 3 4 5 (oitava central)
// Mão esquerda: Dó Ré Mi Fá Sol = dedos 5 4 3 2 1 (uma oitava abaixo)

export const NOME_DEDO = ["", "polegar", "indicador", "médio", "anelar", "mindinho"];
export const NOME_MAO = { L: "esquerda", R: "direita" };
export const COR_DEDO = ["", "#ff7b7b", "#ffad5c", "#ffdd57", "#6fdd8b", "#5cb8ff"];
const DEDO_DA_NOTA = { R: { C: 1, D: 2, E: 3, F: 4, G: 5 }, L: { C: 5, D: 4, E: 3, F: 2, G: 1 } };
const SEMITOM = { C: 0, D: 2, E: 4, F: 5, G: 7 };

// nota MIDI tocada por um dedo
export function notaDoDedo(mao, dedo) {
  const letra = Object.keys(DEDO_DA_NOTA[mao]).find(l => DEDO_DA_NOTA[mao][l] === dedo);
  return (mao === "R" ? 60 : 48) + SEMITOM[letra];
}
const NOMES = ["Dó", "Dó#", "Ré", "Ré#", "Mi", "Fá", "Fá#", "Sol", "Sol#", "Lá", "Lá#", "Si"];
export const nomeNota = m => NOMES[m % 12];

// "E E F G. D- C2": letra = nota; sem nada = 1 tempo, "." = 1,5, "-" = meio, "2"/"3"/"4" = tempos
function melodia(mao, txt) {
  return txt.trim().split(/\s+/).map(tok => {
    const letra = tok[0], mod = tok.slice(1);
    const d = mod === "." ? 1.5 : mod === "-" ? 0.5 : mod ? Number(mod) : 1;
    return { n: [[mao, DEDO_DA_NOTA[mao][letra]]], d };
  });
}
// "1 2 3 4 5": sequência de dedos de uma mão
function dedos(mao, txt, d = 1) {
  return txt.trim().split(/\s+/).map(f => ({ n: [[mao, Number(f)]], d }));
}
// as duas mãos tocando a mesma nota (oitavas)
function juntas(letras, d = 1) {
  return letras.trim().split(/\s+/).map(l => ({ n: [["L", DEDO_DA_NOTA.L[l]], ["R", DEDO_DA_NOTA.R[l]]], d }));
}
// acorde: vários dedos ao mesmo tempo
const acorde = (mao, fs, d = 2) => ({ n: fs.map(f => [mao, f]), d });

export const EXERCICIOS = [
  { id: "ex-sobe-d", nome: "Sobe e desce", desc: "mão direita, dedo por dedo", nivel: 1, bpm: 80,
    itens: dedos("R", "1 2 3 4 5 4 3 2 1 2 3 4 5 4 3 2 1") },
  { id: "ex-sobe-e", nome: "Sobe e desce", desc: "mão esquerda, dedo por dedo", nivel: 1, bpm: 80,
    itens: dedos("L", "5 4 3 2 1 2 3 4 5 4 3 2 1 2 3 4 5") },
  { id: "ex-pulos", nome: "Dedos pulados", desc: "mão direita: 1-3, 2-4, 3-5", nivel: 2, bpm: 80,
    itens: dedos("R", "1 3 2 4 3 5 4 2 3 1 1 3 2 4 3 5") },
  { id: "ex-indep", nome: "Polegar e mindinho", desc: "independência dos dedos", nivel: 2, bpm: 72,
    itens: dedos("R", "1 5 1 5 2 4 2 4 3 3 1 5 2 4 3") },
  { id: "ex-juntas", nome: "Mãos juntas", desc: "as duas mãos na mesma nota", nivel: 3, bpm: 66,
    itens: juntas("C D E F G F E D C") },
  { id: "ex-acordes", nome: "Acordes de Dó", desc: "1-3-5 ao mesmo tempo", nivel: 3, bpm: 60,
    itens: [acorde("R", [1, 3, 5]), acorde("R", [1, 3, 5]), acorde("L", [5, 3, 1]), acorde("L", [5, 3, 1]),
      { n: [["L", 5], ["L", 3], ["L", 1], ["R", 1], ["R", 3], ["R", 5]], d: 4 }] },
];

// melodias de domínio público que cabem nas 5 notas da posição de Dó
const ODE = "E E F G G F E D C C D E E. D- D2 E E F G G F E D C C D E D. C- C2";
export const MUSICAS = [
  { id: "mus-mary", nome: "Mary tinha um carneirinho", desc: "tradicional · mão direita", nivel: 1, bpm: 100,
    itens: melodia("R", "E D C D E E E2 D D D2 E G G2 E D C D E E E E D D E D C4") },
  { id: "mus-ode-d", nome: "Ode à Alegria", desc: "Beethoven · mão direita", nivel: 1, bpm: 92, itens: melodia("R", ODE) },
  { id: "mus-ode-e", nome: "Ode à Alegria", desc: "Beethoven · mão esquerda", nivel: 2, bpm: 84, itens: melodia("L", ODE) },
  { id: "mus-jingle", nome: "Jingle Bells (refrão)", desc: "Pierpont · mão direita", nivel: 2, bpm: 110,
    itens: melodia("R", "E E E2 E E E2 E G C. D- E4 F F F. F- F E E E- E- E D D E D2 G2 E E E2 E E E2 E G C. D- E4 F F F F F E E E- E- G G F D C4") },
];
