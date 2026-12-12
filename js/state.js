// Estado do jogo, dados do projeto e gravação local (localStorage).

export const SAVE_KEY = 'obraFeita.save.v1';

// ---- Projeto: anexo 3,90 × 4,90 m (faces exteriores dos pilares) ----
// Pilares 0,30 × 0,30 nos cantos, centrados em (±1,80 ; ±2,30).
export const COTA_DECAP = 0.20;      // terra vegetal removida (m)
export const COTA_FUND = 1.00;       // fundo das escavações abaixo do terreno original (m) = 0,80 abaixo do decapado
export const PASSO_ESC = 0.20;       // cada passagem da mini-escavadora
export const H_LIMPEZA = 0.10;       // betão de limpeza
export const H_ELEM = 0.40;          // altura de sapatas e vigas de fundação

export const CANTOS = [[-1.95, -2.45], [1.95, -2.45], [1.95, 2.45], [-1.95, 2.45]]; // A B C D
export const LADO_X = 3.90, LADO_Z = 4.90, DIAG = Math.hypot(LADO_X, LADO_Z);

export const ELEMENTOS = [
  { id: 'S1', tipo: 'sapata', x: -1.8, z: -2.3, sx: 0.8, sz: 0.8 },
  { id: 'S2', tipo: 'sapata', x: 1.8, z: -2.3, sx: 0.8, sz: 0.8 },
  { id: 'S3', tipo: 'sapata', x: 1.8, z: 2.3, sx: 0.8, sz: 0.8 },
  { id: 'S4', tipo: 'sapata', x: -1.8, z: 2.3, sx: 0.8, sz: 0.8 },
  { id: 'VF1', tipo: 'viga', x: -1.8, z: 0, sx: 0.3, sz: 3.8 },
  { id: 'VF2', tipo: 'viga', x: 1.8, z: 0, sx: 0.3, sz: 3.8 },
  { id: 'VF3', tipo: 'viga', x: 0, z: -2.3, sx: 2.8, sz: 0.3 },
  { id: 'VF4', tipo: 'viga', x: 0, z: 2.3, sx: 2.8, sz: 0.3 },
];
export const EL = Object.fromEntries(ELEMENTOS.map(e => [e.id, e]));
export const volElem = e => e.sx * e.sz * H_ELEM;
export const volLimp = e => e.sx * e.sz * H_LIMPEZA;
export const VOL_TOTAL = ELEMENTOS.reduce((s, e) => s + volElem(e), 0); // 2,608 m³

// Kits de armadura (o projeto pede o B para sapatas e o E para vigas)
export const KITS = {
  sapata: [
    { id: 'A', nome: 'Malha Ø8 // 0,30', desc: 'Varões de 8 mm a cada 30 cm, nas duas direções.', kg: 3.2 },
    { id: 'B', nome: 'Malha Ø12 // 0,15', desc: 'Varões de 12 mm a cada 15 cm, nas duas direções.', kg: 9.0, certo: true },
    { id: 'C', nome: 'Malha Ø16 // 0,10', desc: 'Varões de 16 mm a cada 10 cm, nas duas direções.', kg: 22.0 },
  ],
  viga: [
    { id: 'D', nome: '2Ø10 + estribos Ø6 // 0,30', desc: 'Só 2 varões longitudinais e estribos espaçados.', kg: 9.5 },
    { id: 'E', nome: '4Ø12 + estribos Ø6 // 0,15', desc: '4 varões de 12 mm (2 em cima, 2 em baixo) e estribos de 6 mm a cada 15 cm.', kg: 19.0, certo: true },
    { id: 'F', nome: '6Ø20 + estribos Ø10 // 0,10', desc: '6 varões de 20 mm e estribos de 10 mm a cada 10 cm.', kg: 58.0 },
  ],
};

// Preços indicativos (Portugal, 2026, IVA incluído, valores aproximados para efeitos de jogo)
export const PRECO = {
  epi: 95, limpezaArbusto: 15, pedra: 5, decapagem: 320, estacas: 18, cavaletes: 45, cal: 8,
  escavacaoPasso: 22, betaoLimpezaM3: 88, acoKg: 1.35, espacadoresElem: 3, esperas: 7,
  betaoM3: 108, deslocacaoAutobetoneira: 85, vibradorDia: 32, regaDia: 2,
};

export function novoEstado() {
  return {
    v: 1, fase: 0, din: 20000, gasto: 0, dia: 1, hora: 8,
    epi: false,
    arbustos: [1, 1, 1, 1, 1, 1], pedras: [1, 1, 1, 1],
    decapado: false,
    estacas: [null, null, null, null], esquadriaOk: false, cavaletes: false,
    marcado: false, marcadoComErro: false, cavaletesAntesEscavar: null,
    prof: Object.fromEntries(ELEMENTOS.map(e => [e.id, 0])), // profundidade total abaixo do terreno original
    fundoLimpo: {}, limpeza: {}, limpezaSemLimparFundo: false,
    arm: {}, espac: {}, esperas: {},
    betao: { encomendado: 0, restante: 0, camiao: false, entregas: 0, desperdicio: 0, falta: false },
    betonado: {}, vibrado: {}, betonadoDia: {}, regas: [], ultimaBetonagem: null,
    vistorias: {}, correcoes: {},
    ajudas: {}, log: [], fim: false,
  };
}

export const S = { st: novoEstado() };

export function guardar() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S.st)); } catch (e) { /* sem armazenamento */ }
}
export function temGravacao() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
}
export function carregar() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    S.st = Object.assign(novoEstado(), d);
    return true;
  } catch (e) { return false; }
}
export function apagar() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } S.st = novoEstado(); }

export const euro = v => v.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
export const m = (v, d = 2) => v.toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });
