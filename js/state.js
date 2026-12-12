// Estado do jogo, dados do projeto, grelha do terreno e gravação local (localStorage).

export const SAVE_KEY = 'obraFeita.save.v2';

// ---- Grelha do terreno (células de 5 cm) ----
export const GX0 = -4, GZ0 = -4.5, GC = 0.05, GNX = 160, GNZ = 180, GN = GNX * GNZ;
export const DECAP = { x0: -3, x1: 3, z0: -3.5, z1: 3.5 };
export const cel = (x, z) => { const i = Math.floor((x - GX0) / GC), j = Math.floor((z - GZ0) / GC); return (i < 0 || j < 0 || i >= GNX || j >= GNZ) ? -1 : j * GNX + i; };
export const celX = (n) => GX0 + ((n % GNX) + 0.5) * GC;
export const celZ = (n) => GZ0 + (Math.floor(n / GNX) + 0.5) * GC;
export const naZonaDecap = (x, z) => x > DECAP.x0 && x < DECAP.x1 && z > DECAP.z0 && z < DECAP.z1;

// ---- Projeto: anexo 3,90 × 4,90 m (faces exteriores dos pilares) ----
export const COTA_DECAP = 0.20;   // terra vegetal (m)
export const COTA_FUND = 1.00;    // fundo das escavações abaixo do terreno original = 0,80 abaixo do decapado
export const H_LIMPEZA = 0.10;
export const H_ELEM = 0.40;
export const TOPO_ELEM = -(COTA_FUND - H_LIMPEZA - H_ELEM); // −0,50: topo de sapatas e vigas

export const CANTOS = [[-1.95, -2.45], [1.95, -2.45], [1.95, 2.45], [-1.95, 2.45]]; // A B C D
export const LADO_X = 3.90, LADO_Z = 4.90;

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
export const dentro = (e, x, z, tol = 0) => Math.abs(x - e.x) < e.sx / 2 + tol && Math.abs(z - e.z) < e.sz / 2 + tol;
export const elementoEm = (x, z, tol = 0.03) => ELEMENTOS.find(e => dentro(e, x, z, tol)) || null;
// células de cada elemento (pré-calculado)
export const CELS = Object.fromEntries(ELEMENTOS.map(e => {
  const out = [];
  for (let n = 0; n < GN; n++) if (dentro(e, celX(n), celZ(n))) out.push(n);
  return [e.id, out];
}));
export const volElem = e => e.sx * e.sz * H_ELEM;
export const volLimp = e => e.sx * e.sz * H_LIMPEZA;
export const VOL_TOTAL = ELEMENTOS.reduce((s, e) => s + volElem(e), 0); // 2,608 m³

// profundidade (m, abaixo do terreno original) das células de um elemento
export function profElem(st, e) {
  const c = CELS[e.id]; let mn = 9, mx = 0, s = 0;
  for (const n of c) { const d = st.cav[n] / 100; mn = Math.min(mn, d); mx = Math.max(mx, d); s += d; }
  const curtas = c.filter(n => st.cav[n] < 78 + 20).length / c.length; // fração abaixo da cota (tol. 2 cm)
  return { min: mn, max: mx, med: s / c.length, curtas };
}
// volume de betão necessário para encher o elemento até ao topo de projeto (conta com sobre-escavação)
export function volNecessario(st, e) {
  const p = profElem(st, e).med;
  return Math.max(volElem(e), e.sx * e.sz * ((p - H_LIMPEZA) + TOPO_ELEM));
}

// fração da zona a decapar que já está decapada
const CELS_DECAP = []; for (let n = 0; n < GN; n++) if (naZonaDecap(celX(n), celZ(n))) CELS_DECAP.push(n);
export function decapFrac(st) { let k = 0; for (const n of CELS_DECAP) if (st.cav[n] >= 20) k++; return k / CELS_DECAP.length; }
// volume escavado fora da marcação (m³), com 6 cm de tolerância
export function foraMarcacao(st) {
  let v = 0;
  for (const n of CELS_DECAP) if (st.cav[n] > 25 && !elementoEm(celX(n), celZ(n), 0.06)) v += (st.cav[n] - 20) / 100 * GC * GC;
  return v;
}
export const CELS_ZONA = CELS_DECAP;
// fração das células do elemento sem terra solta
export function limpoFrac(st, e) { const c = CELS[e.id]; return c.filter(n => !st.solta[n]).length / c.length; }
export const calFrac = (st, e) => { const s = st.cal[e.id] || ''; let k = 0; for (const ch of s) if (ch === '1') k++; return k / CONTORNO[e.id].length; };

// Pontos de trabalho de cada elemento (atar, arranques, espaçadores, vibração)
export function pontos(e, tipo) {
  const ao = (n, m = 0.12) => { const L = Math.max(e.sx, e.sz) - 2 * m, ax = e.sx > e.sz; return Array.from({ length: n }, (_, i) => { const u = -L / 2 + (n === 1 ? L / 2 : i * L / (n - 1)); return ax ? [e.x + u, e.z] : [e.x, e.z + u]; }); };
  const q = (d) => [[-d, -d], [d, -d], [d, d], [-d, d]].map(([a, b]) => [e.x + a, e.z + b]);
  if (tipo === 'atar') return e.tipo === 'sapata' ? q(0.22) : ao(4, 0.3);
  if (tipo === 'esperas') return q(0.1);
  if (tipo === 'espac') return e.tipo === 'sapata' ? q(0.25) : ao(5, 0.2);
  if (tipo === 'vib') return e.tipo === 'sapata' ? [[e.x, e.z]] : ao(Math.round(Math.max(e.sx, e.sz) / 0.5), 0.2);
  return [];
}

// Contorno a marcar com cal (pontos a cada 5 cm)
export const CONTORNO = Object.fromEntries(ELEMENTOS.map(e => {
  const pts = [], hx = e.sx / 2, hz = e.sz / 2;
  const seg = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.05)); for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n]); };
  seg(e.x - hx, e.z - hz, e.x + hx, e.z - hz); seg(e.x + hx, e.z - hz, e.x + hx, e.z + hz);
  seg(e.x + hx, e.z + hz, e.x - hx, e.z + hz); seg(e.x - hx, e.z + hz, e.x - hx, e.z - hz);
  return [e.id, pts];
}));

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

// Preços indicativos (Portugal, 2026, IVA incluído; aproximados, para efeitos de jogo)
export const PRECO = {
  epi: 95, estacas: 18, madeiraCavalete: 12, prego: 0.05, cal: 8,
  escavadoraDia: 185, betaoLimpezaM3: 88, acoKg: 1.35, espacador: 0.4, esperas: 7,
  betaoM3: 108, deslocacaoAutobetoneira: 85, vibradorDia: 32, agua: 2, entulho: 4,
  ajudanteHora: 14, sobreEscavacaoM3: 60,
};
export const CARRINHO_M3 = 0.08; // ≈ 80 litros

export function novoEstado() {
  return {
    v: 2, fase: 0, din: 20000, gasto: 0, gastos: {}, dia: 1, hora: 8,
    epi: false,
    arbustos: [1, 1, 1, 1, 1, 1], pedras: [1, 1, 1, 1],
    cav: new Uint8Array(GN), solta: new Uint8Array(GN), // profundidade (cm) e terra solta por célula
    monte: 0, dentroDespejo: false, maq: { x: 5.2, z: -2.5, h: Math.PI, c: 0, b: 0.5, s: -1.7, k: -0.8, carga: 0, diaAluguer: 0 },
    estacas: [null, null, null, null], esquadriaOk: false,
    cavaletes: [0, 0, 0, 0], pregosTortos: 0, fios: false,
    cal: {}, marcadoComErro: null, cavaletesAntesEscavar: null,
    carrinho: { carga: null, qt: 0 },
    limp: {}, limpezaSemLimparFundo: false, limpDesperdicio: 0,
    arm: {}, atar: {}, espac: {}, esperas: {},
    betao: { encomendado: 0, restante: 0, camiao: false, entregas: 0, desperdicio: 0, falta: false },
    enche: {}, betonadoDia: {}, vib: {}, molhado: {}, diasCura: 0,
    vistorias: {}, ajudas: {}, log: [], fim: false,
  };
}

export const S = { st: novoEstado() };

const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
const unb64 = (t) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };

export function guardar() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S.st, (k, v) => v instanceof Uint8Array ? { u8: b64(v) } : v)); } catch (e) { /* sem armazenamento */ }
}
export function temGravacao() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
export function carregar() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return false;
    const d = JSON.parse(raw, (k, v) => v && typeof v === 'object' && typeof v.u8 === 'string' ? unb64(v.u8) : v);
    const base = novoEstado();
    S.st = Object.assign(base, d, { maq: Object.assign(base.maq, d.maq), betao: Object.assign(base.betao, d.betao), carrinho: Object.assign(base.carrinho, d.carrinho) });
    if (!(S.st.cav instanceof Uint8Array) || S.st.cav.length !== GN) S.st.cav = new Uint8Array(GN);
    if (!(S.st.solta instanceof Uint8Array) || S.st.solta.length !== GN) S.st.solta = new Uint8Array(GN);
    return true;
  } catch (e) { return false; }
}
export function apagar() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } S.st = novoEstado(); }

export const euro = v => v.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
export const m = (v, d = 2) => v.toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });
