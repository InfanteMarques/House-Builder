// Mini-escavadora articulada: lagartas + lâmina, torre rotativa, lança, braço e balde.
// Comandos ISO: joystick esquerdo ↔ rodar torre, ↕ braço; joystick direito ↕ lança, ↔ balde.
import * as THREE from 'three';
import { cel, celX, celZ, GC, GNX, GN, naZonaDecap, COTA_DECAP } from './state.js';
import { alturaEm } from './terrain.js';

const L1 = 1.55, L2 = 1.05, L3 = 0.42;   // lança, braço, balde
export const CAP_BALDE = 0.045;           // m³ por balde (mini-escavadora de 1,5 t)
const LIM = { b: [-0.75, 1.05], s: [-2.55, -0.45], k: [-2.3, 0.6] };

const mat = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6 }, o));
function box(w, h, d, m, x = 0, y = 0, z = 0) { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; return me; }

export class Escavadora {
  constructor(scene) {
    const amarelo = mat({ color: '#f2b705' }), escuro = mat({ color: '#25282b', roughness: 0.8 }), metal = mat({ color: '#6d7175', metalness: 0.6, roughness: 0.4 });
    const vidro = mat({ color: '#2b3a44', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.45 });
    this.g = new THREE.Group(); scene.add(this.g);
    // base: lagartas e lâmina (frente = +X)
    for (const z of [-0.5, 0.5]) { this.g.add(box(1.55, 0.32, 0.3, escuro, 0, 0.16, z)); this.g.add(box(1.2, 0.08, 0.32, metal, 0, 0.34, z)); }
    this.g.add(box(0.9, 0.2, 0.75, escuro, 0, 0.32, 0));
    this.lamina = new THREE.Group(); this.lamina.position.set(0.85, 0.25, 0);
    this.lamina.add(box(0.12, 0.3, 1.3, amarelo, 0.18, -0.05, 0)); this.lamina.add(box(0.35, 0.06, 0.1, escuro, 0, 0, 0.35)); this.lamina.add(box(0.35, 0.06, 0.1, escuro, 0, 0, -0.35));
    this.g.add(this.lamina);
    // torre
    this.torre = new THREE.Group(); this.torre.position.y = 0.42; this.g.add(this.torre);
    this.torre.add(box(1.15, 0.42, 1.05, amarelo, -0.1, 0.21, 0));
    this.torre.add(box(0.55, 0.35, 1.0, escuro, -0.55, 0.3, 0)); // contrapeso
    const cab = new THREE.Group(); cab.position.set(-0.15, 0.42, 0.15); this.torre.add(cab);
    cab.add(box(0.7, 0.05, 0.62, amarelo, 0, 0.95, 0));
    for (const [x, z] of [[-0.33, -0.29], [0.33, -0.29], [-0.33, 0.29], [0.33, 0.29]]) cab.add(box(0.05, 0.95, 0.05, escuro, x, 0.47, z));
    cab.add(box(0.02, 0.6, 0.58, vidro, 0.33, 0.6, 0)); cab.add(box(0.62, 0.6, 0.02, vidro, 0, 0.6, 0.3)); cab.add(box(0.62, 0.6, 0.02, vidro, 0, 0.6, -0.3));
    cab.add(box(0.35, 0.35, 0.42, escuro, -0.12, 0.17, 0)); // banco
    // manípulos dentro da cabine
    this.manE = box(0.03, 0.18, 0.03, escuro, 0.05, 0.42, 0.2); this.manD = box(0.03, 0.18, 0.03, escuro, 0.05, 0.42, -0.2);
    cab.add(this.manE, this.manD);
    this.cab = cab;
    // lança → braço → balde
    this.lanca = new THREE.Group(); this.lanca.position.set(0.45, 0.35, -0.15); this.torre.add(this.lanca);
    this.lanca.add(box(L1, 0.16, 0.14, amarelo, L1 / 2, 0, 0));
    this.lanca.add(box(0.7, 0.07, 0.07, metal, 0.45, -0.13, 0)); // cilindro
    this.braco = new THREE.Group(); this.braco.position.set(L1, 0, 0); this.lanca.add(this.braco);
    this.braco.add(box(L2, 0.12, 0.12, amarelo, L2 / 2, 0, 0));
    this.braco.add(box(0.6, 0.06, 0.06, metal, 0.3, 0.1, 0));
    this.balde = new THREE.Group(); this.balde.position.set(L2, 0, 0); this.braco.add(this.balde);
    const bm = escuro;
    this.balde.add(box(L3, 0.04, 0.32, bm, L3 / 2, -0.12, 0)); // fundo
    this.balde.add(box(0.04, 0.26, 0.32, bm, 0.02, -0.02, 0)); // costas
    this.balde.add(box(L3, 0.26, 0.03, bm, L3 / 2, -0.02, 0.16)); this.balde.add(box(L3, 0.26, 0.03, bm, L3 / 2, -0.02, -0.16));
    for (const z of [-0.12, -0.04, 0.04, 0.12]) this.balde.add(box(0.08, 0.03, 0.03, metal, L3 + 0.03, -0.12, z)); // dentes
    this.terraBalde = box(L3 * 0.8, 0.14, 0.26, mat({ color: '#7a5635', roughness: 1 }), L3 * 0.45, -0.03, 0); this.balde.add(this.terraBalde);
    this.ponta = new THREE.Object3D(); this.ponta.position.set(L3 + 0.06, -0.12, 0); this.balde.add(this.ponta);
    this.g.traverse(o => { if (o.isMesh) o.userData.alvo = { k: 'escavadora' }; });
    this.pick = box(2.2, 2.0, 1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 1.0, 0); this.pick.userData.alvo = { k: 'escavadora' }; this.g.add(this.pick);
    this._v = new THREE.Vector3();
  }

  aplicar(q, st) {
    this.g.position.set(q.x, alturaMaq(st, q.x, q.z), q.z);
    this.g.rotation.y = q.h; this.torre.rotation.y = q.c;
    this.lanca.rotation.z = q.b; this.braco.rotation.z = q.s; this.balde.rotation.z = q.k;
    this.lamina.position.y = q.lam ? 0.08 : 0.25;
    this.terraBalde.visible = q.carga > 0.05; this.terraBalde.scale.y = Math.max(0.2, Math.min(1, q.carga));
    this.g.updateMatrixWorld(true);
  }
  pontaMundo() { return this.ponta.getWorldPosition(this._v.clone()); }
  frente(q) { return new THREE.Vector3(Math.cos(q.h), 0, -Math.sin(q.h)); }

  // Câmara: dentro da cabine ou por fora
  camara(cam, q, vista, olhar) {
    if (vista === 'cabine') {
      const p = this.cab.localToWorld(new THREE.Vector3(-0.02, 0.95, 0.1));
      cam.position.copy(p);
      cam.rotation.set(olhar.p, q.h + q.c - Math.PI / 2 + olhar.y, 0, 'YXZ');
    } else {
      const ang = q.h + q.c;
      const atras = new THREE.Vector3(-Math.cos(ang), 0, Math.sin(ang)), lado = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));
      const base = this.g.position.clone();
      cam.position.copy(base).addScaledVector(atras, 3.0).addScaledVector(lado, 1.6).add(new THREE.Vector3(0, 2.6, 0));
      const alvo = this.pontaMundo().lerp(base, 0.35); cam.lookAt(alvo);
    }
  }

  // Um passo de simulação. j = {L:{x,y}, R:{x,y}}; modo 'braco' | 'lagartas'. Devolve eventos.
  passo(dt, st, j, modo) {
    const q = st.maq, ev = { escavou: 0, despejou: 0, despejoDentro: false, decapou: 0, bloqueio: null, cheio: false };
    if (modo === 'lagartas') {
      const v = j.L.y * 1.1 * dt, rot = -j.L.x * 0.9 * dt;
      const nh = q.h + rot, dir = new THREE.Vector3(Math.cos(nh), 0, -Math.sin(nh));
      const nx = q.x + dir.x * v, nz = q.z + dir.z * v;
      const yAqui = alturaMaq(st, q.x, q.z), yLa = alturaMaq(st, nx, nz);
      const fora = Math.abs(nx) > 8.0 || Math.abs(nz) > 9.0 || (nx < -5.3 && nz < -2.8 && nz > -9.5);
      if (fora) ev.bloqueio = 'Não há espaço para passar por aí.';
      else if (lagartaNaVala(st, nx, nz, nh)) ev.bloqueio = 'Cuidado! Uma lagarta ia cair na vala. Mantém a máquina afastada do bordo das escavações.';
      else if (yLa < yAqui - 0.3) ev.bloqueio = 'Degrau demasiado alto para a máquina.';
      else { q.x = nx; q.z = nz; q.h = nh; }
      if (q.lam && Math.abs(v) > 0) ev.decapou = this.decapar(st, q);
      return ev;
    }
    const pk = q.k, pb = q.b, ps = q.s, pc = q.c;
    const t0 = this.pontaMundo(), pen0 = alturaEm(st, t0.x, t0.z) - t0.y;
    q.c -= j.L.x * 0.95 * dt;
    q.s = clamp(q.s + j.L.y * 0.85 * dt, LIM.s);
    q.b = clamp(q.b - j.R.y * 0.55 * dt, LIM.b);
    q.k = clamp(q.k + j.R.x * 1.25 * dt, LIM.k);
    this.aplicar(q, st);
    let tip = this.pontaMundo(), pen = alturaEm(st, tip.x, tip.z) - tip.y;
    // o terreno resiste: o balde não se enterra mais de 35 cm de uma vez (pode arrastar, não afundar mais)
    if ((pen > 0.35 && pen > pen0 + 1e-4) || tip.y < -1.75) { q.b = pb; q.s = ps; q.c = pc; this.aplicar(q, st); tip = this.pontaMundo(); pen = alturaEm(st, tip.x, tip.z) - tip.y; }
    // cava quando os dentes se movem dentro da terra (a fechar o balde ou a arrastá-lo), sem estar a abrir
    const moveu = Math.abs(q.k - pk) + Math.abs(q.s - ps) + Math.abs(q.b - pb) + Math.abs(q.c - pc) > 1e-4;
    if (pen > 0.02 && moveu && q.k <= pk + 1e-4) {
      if (q.carga >= 1) ev.cheio = true;
      else {
        const vol = cavarEm(st, tip.x, tip.z, Math.min(1.75, -tip.y), 0.2);
        q.carga = Math.min(1, q.carga + vol / CAP_BALDE); ev.escavou = vol;
      }
    }
    if (q.carga > 0 && q.k > 0.05 && q.k > pk) {
      const vol = q.carga * CAP_BALDE * Math.min(1, (q.k - pk) * 6);
      q.carga = Math.max(0, q.carga - vol / CAP_BALDE);
      if (naZonaDecap(tip.x, tip.z)) { encherEm(st, tip.x, tip.z, vol); ev.despejoDentro = true; }
      else st.monte += vol;
      ev.despejou = vol;
    }
    return ev;
  }

  decapar(st, q) {
    if (st.arbustos.some(Boolean) || st.pedras.some(Boolean)) return -1;
    const f = this.frente(q), lado = new THREE.Vector3(-f.z, 0, f.x);
    const c = new THREE.Vector3(q.x, 0, q.z).addScaledVector(f, 1.05);
    let vol = 0;
    for (let a = -0.65; a <= 0.65; a += GC * 0.8) for (let b = -0.12; b <= 0.12; b += GC * 0.8) {
      const x = c.x + lado.x * a + f.x * b, z = c.z + lado.z * a + f.z * b, n = cel(x, z);
      if (n < 0 || !naZonaDecap(x, z) || st.cav[n] >= 20) continue;
      vol += (20 - st.cav[n]) / 100 * GC * GC; st.cav[n] = 20;
    }
    st.monte += vol;
    return vol;
  }
}

const clamp = (v, [a, b]) => Math.max(a, Math.min(b, v));
function alturaMaq(st, x, z) { return Math.min(0, Math.max(-COTA_DECAP, alturaEm(st, x, z))); }
function lagartaNaVala(st, x, z, h) {
  const f = [Math.cos(h), -Math.sin(h)], l = [-f[1], f[0]];
  for (const a of [-0.75, 0, 0.75]) for (const b of [-0.55, 0.55]) {
    const px = x + f[0] * a + l[0] * b, pz = z + f[1] * a + l[1] * b, n = cel(px, pz);
    if (n >= 0 && st.cav[n] > 35) return true;
  }
  return false;
}
// cava até à profundidade p (m) num círculo de raio r; devolve volume (m³)
export function cavarEm(st, x, z, p, r) {
  let vol = 0; const pc = Math.round(p * 100);
  for (let a = -r; a <= r; a += GC) for (let b = -r; b <= r; b += GC) {
    if (a * a + b * b > r * r) continue;
    const n = cel(x + a, z + b); if (n < 0) continue;
    if (st.cav[n] < pc) { vol += (pc - st.cav[n]) / 100 * GC * GC; st.cav[n] = pc; st.solta[n] = 1; }
  }
  return vol;
}
// devolve terra a um ponto (enche as células mais fundas em volta)
export function encherEm(st, x, z, vol) {
  const r = 0.3, cels = [];
  for (let a = -r; a <= r; a += GC) for (let b = -r; b <= r; b += GC) { const n = cel(x + a, z + b); if (n >= 0 && st.cav[n] > 20) cels.push(n); }
  if (!cels.length) return;
  const dh = Math.round(vol / (cels.length * GC * GC) * 100);
  for (const n of cels) { st.cav[n] = Math.max(20, st.cav[n] - Math.max(1, dh)); st.solta[n] = 1; }
}
export { celX, celZ, GNX, GN };
