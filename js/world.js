// Cena 3D: estaleiro (estático) + elementos da obra (reconstruídos a partir do estado).
import * as THREE from 'three';
import { tex } from './textures.js';
import { Terreno } from './terrain.js';
import { Escavadora } from './escavadora.js';
import { ELEMENTOS, CANTOS, COTA_DECAP, H_LIMPEZA, H_ELEM, TOPO_ELEM, CONTORNO, pontos, profElem, volNecessario, decapFrac } from './state.js';

const mat = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o));
const M = {};
function mats() {
  Object.assign(M, {
    madeira: mat({ map: tex('madeira') }),
    betao: mat({ map: tex('betao') }),
    betaoFresco: mat({ map: tex('betao'), color: '#d2d0ca', roughness: 0.6 }),
    betaoMolhado: mat({ map: tex('betao'), color: '#b9b8b3', roughness: 0.3 }),
    limpeza: mat({ map: tex('betao'), color: '#bdb8ae' }),
    aco: mat({ color: '#6e4a36', roughness: 0.6, metalness: 0.5 }),
    metal: mat({ map: tex('metal') }),
    amarelo: mat({ color: '#f2b705', roughness: 0.5 }),
    escuro: mat({ color: '#2b2e31', roughness: 0.7 }),
    branco: mat({ color: '#f4f1ea', roughness: 0.6 }),
    laranja: mat({ color: '#e86d1f', roughness: 0.6 }),
    vermelho: mat({ color: '#c0392b', roughness: 0.6 }),
    tijolo: mat({ map: tex('tijolo') }),
    arbusto: mat({ color: '#3f6b2a', roughness: 1 }),
    pedra: mat({ color: '#8c8a83', roughness: 1, flatShading: true }),
    cal: new THREE.MeshBasicMaterial({ color: '#f7f7f2' }),
    fantasma: new THREE.MeshBasicMaterial({ color: '#f2b705', transparent: true, opacity: 0.45, depthWrite: false }),
    guia: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, depthWrite: false }),
    ponto: new THREE.MeshBasicMaterial({ color: '#ffd400' }),
    arame: mat({ color: '#9aa0a6', metalness: 0.6 }),
    pick: new THREE.MeshBasicMaterial({ visible: false }),
    rede: new THREE.MeshStandardMaterial({ color: '#d8dde0', transparent: true, opacity: 0.28, side: THREE.DoubleSide, roughness: 0.9 }),
    vegetacao: mat({ color: '#4b7a32', roughness: 1 }),
    tronco: mat({ color: '#6a4a2f' }),
    reboco: mat({ color: '#e9e2d3' }),
    telha: mat({ color: '#a8462b' }),
    placa: new THREE.MeshBasicMaterial({ map: tex('placa') }),
    terraMonte: mat({ map: tex('terra'), color: '#8a5f3a', roughness: 1, flatShading: true }),
  });
}

function box(w, h, d, m, x = 0, y = 0, z = 0) {
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; return me;
}
function cyl(rt, rb, h, m, seg = 12) { const me = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); me.castShadow = true; me.receiveShadow = true; return me; }
// caixas com UV proporcionais ao tamanho (texturas sem esticar)
function boxUV(w, h, d, m, s = 1) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const [a, b] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h];
    uv.setXY(i, uv.getX(i) * a * s, uv.getY(i) * b * s);
  }
  const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; return me;
}

export class Mundo {
  constructor(renderer) {
    mats();
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#cfdbe3', 40, 140);
    this.picks = [];
    this.estatico();
    this.terreno = new Terreno(this.scene);
    this.din = new THREE.Group(); this.scene.add(this.din);
    this.maquina = new Escavadora(this.scene);
    this.dinPicks = []; this.solidos = [];
  }

  estatico() {
    const s = this.scene;
    // céu
    const ceu = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.MeshBasicMaterial({ map: tex('ceu'), side: THREE.BackSide, fog: false }));
    s.add(ceu);
    s.add(new THREE.HemisphereLight('#d6e8ff', '#8a7456', 1.7));
    s.add(new THREE.AmbientLight('#ffffff', 0.35));
    const sol = new THREE.DirectionalLight('#fff1d6', 2.2);
    sol.position.set(14, 22, 9); sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
    sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.02;
    s.add(sol); s.add(sol.target);

    // vedação de obra (rede com postes), com portão a sul
    const vX = 9, vZ = 10, alt = 2;
    const g = new THREE.Group();
    const lado = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 3.5);
      for (let i = 0; i <= n; i++) {
        const t = i / n, p = cyl(0.03, 0.03, alt, M.escuro, 6);
        p.position.set(x0 + (x1 - x0) * t, alt / 2, z0 + (z1 - z0) * t); g.add(p);
        const base = box(0.6, 0.15, 0.25, M.betao); base.position.set(p.position.x, 0.07, p.position.z); g.add(base);
      }
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(L, alt - 0.1), M.rede);
      pl.position.set((x0 + x1) / 2, alt / 2, (z0 + z1) / 2); pl.rotation.y = -Math.atan2(z1 - z0, x1 - x0); g.add(pl);
    };
    lado(-vX, -vZ, -vX, vZ); lado(vX, -vZ, vX, vZ); lado(-vX, vZ, vX, vZ);
    lado(-vX, -vZ, -2.5, -vZ); lado(2.5, -vZ, vX, -vZ);
    s.add(g);
    // placa de obra
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.25), M.placa);
    pl.position.set(-4.5, 1.6, -vZ - 0.02); pl.rotation.y = Math.PI; s.add(pl);
    const pl2 = pl.clone(); pl2.rotation.y = 0; pl2.position.z = -vZ + 0.02; s.add(pl2);

    // contentor de estaleiro
    const ct = new THREE.Group();
    const corpo = boxUV(2.44, 2.6, 6.0, M.metal, 0.6); corpo.position.y = 1.3; ct.add(corpo);
    const porta = box(0.05, 2.0, 0.9, M.escuro, 1.23, 1.0, 1.5); ct.add(porta);
    const jan = box(0.05, 0.9, 1.4, mat({ color: '#9fc3dd', roughness: 0.2, metalness: 0.3 }), 1.23, 1.6, -1.2); ct.add(jan);
    ct.position.set(-6.8, 0, -6.2); s.add(ct);
    // armário de EPI (pendurado no contentor) — interativo
    this.armarioEPI = new THREE.Group();
    const tab = box(0.06, 1.3, 1.3, M.madeira, 0, 1.35, 0); this.armarioEPI.add(tab);
    const capacete = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.amarelo);
    capacete.position.set(0.1, 1.75, -0.35); this.armarioEPI.add(capacete);
    const colete = box(0.04, 0.55, 0.42, M.laranja, 0.07, 1.3, 0.25); this.armarioEPI.add(colete);
    const faixa = box(0.045, 0.05, 0.43, M.branco, 0.07, 1.2, 0.25); this.armarioEPI.add(faixa);
    const bota = box(0.3, 0.16, 0.13, M.escuro, 0.2, 0.08, -0.3); this.armarioEPI.add(bota);
    const bota2 = bota.clone(); bota2.position.z = -0.12; this.armarioEPI.add(bota2);
    const luvas = box(0.05, 0.18, 0.12, M.amarelo, 0.08, 1.0, -0.3); this.armarioEPI.add(luvas);
    this.armarioEPI.position.set(-5.55, 0, -4.3); s.add(this.armarioEPI);
    this.armarioEPI.userData.vis = [capacete, colete, faixa, bota, bota2, luvas];
    this.pickFixo(this.armarioEPI, 0.5, 2.0, 1.4, -5.45, 1.0, -4.3, { k: 'epi' });
    // mesa com telefone
    const mesa = new THREE.Group();
    mesa.add(box(1.0, 0.05, 0.6, M.madeira, 0, 0.78, 0));
    for (const [a, b] of [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]]) mesa.add(box(0.05, 0.78, 0.05, M.escuro, a, 0.39, b));
    mesa.add(box(0.22, 0.05, 0.14, M.escuro, 0.1, 0.83, 0));
    mesa.add(box(0.4, 0.02, 0.3, M.branco, -0.25, 0.81, 0)); // plantas
    mesa.position.set(-5.0, 0, -8.0); s.add(mesa);
    this.pickFixo(null, 1.1, 1.0, 0.8, -5.0, 0.5, -8.0, { k: 'telefone' });

    // betoneira (decorativa)
    const bt = new THREE.Group();
    const tambor = cyl(0.35, 0.5, 0.8, M.laranja, 16); tambor.rotation.z = 0.9; tambor.position.set(0, 1.0, 0); bt.add(tambor);
    bt.add(box(0.1, 0.9, 0.1, M.escuro, 0.3, 0.45, 0)); bt.add(box(1.2, 0.08, 0.08, M.escuro, 0, 0.3, 0));
    const roda = cyl(0.25, 0.25, 0.1, M.escuro, 16); roda.rotation.x = Math.PI / 2; roda.position.set(-0.5, 0.25, 0.25); bt.add(roda);
    bt.position.set(6.5, 0, -6.5); s.add(bt);
    // pilha de varões e paletes de tijolo (para fases seguintes)
    const pv = new THREE.Group();
    for (let i = 0; i < 18; i++) { const v = cyl(0.008, 0.008, 6, M.aco, 5); v.rotation.z = Math.PI / 2; v.position.set(0, 0.2 + (i % 3) * 0.02, -0.2 + i * 0.022); pv.add(v); }
    pv.add(box(0.12, 0.18, 0.6, M.madeira, -2, 0.09, 0)); pv.add(box(0.12, 0.18, 0.6, M.madeira, 2, 0.09, 0));
    pv.position.set(5.8, 0, 3.5); pv.rotation.y = Math.PI / 2; s.add(pv);
    for (let k = 0; k < 2; k++) {
      const pal = new THREE.Group();
      pal.add(box(1.2, 0.14, 1.0, M.madeira, 0, 0.07, 0));
      const tj = boxUV(1.1, 0.9, 0.9, M.tijolo, 2.5); tj.position.y = 0.6; pal.add(tj);
      pal.position.set(6.8, 0, 6.5 - k * 1.5); s.add(pal);
    }
    // sacos de cimento
    for (let i = 0; i < 6; i++) { const sc = box(0.45, 0.12, 0.65, M.branco, 4.5 + (i % 3) * 0.48, 0.18 + Math.floor(i / 3) * 0.12, 7.5); s.add(sc); }
    s.add(box(1.5, 0.12, 1.1, M.madeira, 5.0, 0.06, 7.5));

    // contentor de entulho (para pedras e restos)
    const ent = new THREE.Group();
    ent.add(boxUV(1.8, 0.9, 1.2, mat({ color: '#c0392b', roughness: 0.7 }), 1)); ent.children[0].position.y = 0.45;
    ent.add(box(1.7, 0.05, 1.1, M.escuro, 0, 0.88, 0));
    ent.position.set(5.6, 0, -8.6); s.add(ent);
    this.pickFixo(null, 2.0, 1.2, 1.4, 5.6, 0.6, -8.6, { k: 'entulho' });
    this.pickFixo(null, 1.6, 1.6, 1.0, 6.5, 0.8, -6.5, { k: 'betoneira' });

    // carrinho de mão (decorativo)
    const cm = new THREE.Group();
    const caixa = box(0.6, 0.25, 0.8, mat({ color: '#2f6b3a' }), 0, 0.45, 0); cm.add(caixa);
    const rd = cyl(0.17, 0.17, 0.08, M.escuro, 14); rd.rotation.z = Math.PI / 2; rd.position.set(0, 0.17, -0.5); cm.add(rd);
    cm.add(box(0.04, 0.04, 1.2, M.escuro, -0.25, 0.35, 0.2)); cm.add(box(0.04, 0.04, 1.2, M.escuro, 0.25, 0.35, 0.2));
    cm.position.set(4.0, 0, -7.6); cm.rotation.y = 0.6; s.add(cm);

    // árvores e casa vizinha fora da vedação
    const arv = (x, z, k = 1) => {
      const t = cyl(0.15 * k, 0.2 * k, 2.4 * k, M.tronco, 8); t.position.set(x, 1.2 * k, z); s.add(t);
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 * k, 1), M.vegetacao); c.position.set(x, 3.1 * k, z); c.castShadow = true; s.add(c);
    };
    arv(-13, 4, 1.2); arv(-12, -9, 1); arv(13, 12, 1.3); arv(14, -4, 0.9); arv(-3, 15, 1.1); arv(6, 16, 1.4);
    const casa = new THREE.Group();
    casa.add(box(9, 5.5, 7, M.reboco, 0, 2.75, 0));
    const tel = new THREE.Mesh(new THREE.ConeGeometry(6.6, 2.4, 4), M.telha); tel.rotation.y = Math.PI / 4; tel.position.y = 6.7; tel.scale.set(1, 1, 0.8); casa.add(tel);
    for (let i = 0; i < 3; i++) casa.add(box(1.0, 1.3, 0.05, mat({ color: '#5e7d92', roughness: 0.3 }), -3 + i * 3, 3.6, -3.53));
    casa.add(box(1.1, 2.2, 0.05, mat({ color: '#6b4a2b' }), 3, 1.1, -3.53));
    casa.position.set(-2, 0, 18); casa.rotation.y = Math.PI; s.add(casa);
  }

  pickFixo(obj, w, h, d, x, y, z, alvo) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.pick);
    p.position.set(x, y, z); p.userData.alvo = alvo; this.scene.add(p); this.picks.push(p);
  }
  addPick(geo, x, y, z, alvo) {
    const p = new THREE.Mesh(geo, M.pick);
    p.position.set(x, y, z); p.userData.alvo = alvo; this.din.add(p); this.dinPicks.push(p); return p;
  }
  // tudo aquilo em que se pode apontar
  alvos() { return [...this.picks, ...this.dinPicks, this.maquina.pick, ...this.terreno.malhas, ...this.solidos]; }

  // Reconstrói os objetos que dependem do estado (o terreno é à parte: construirTerreno)
  construirTerreno(st) { this.terreno.construir(st); }

  sync(st, ferr) {
    for (const c of [...this.din.children]) { this.din.remove(c); c.traverse(o => { if (o.geometry && !o.userData.partilhada) o.geometry.dispose(); }); }
    this.dinPicks = []; this.solidos = [];
    const D = this.din, caixa = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    this.maquina.aplicar(st.maq, st);
    for (const v of this.armarioEPI.userData.vis) v.visible = !st.epi;

    // arbustos (encolhem à medida que se cortam) e pedras
    const posA = [[-1.6, -1.2], [1.2, 1.6], [-0.4, 2.6], [2.4, -0.6], [0.6, -2.2], [-2.5, 0.8]];
    st.arbustos.forEach((v, i) => {
      if (!v) return; const [x, z] = posA[i], k = Math.max(0.25, v);
      const g = new THREE.Group();
      for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28 + j * 0.05, 0), M.arbusto); b.position.set(Math.sin(j * 2.1 + i) * 0.22, 0.25 + j * 0.08, Math.cos(j * 1.7 + i) * 0.22); b.castShadow = true; g.add(b); }
      g.scale.set(1, k, 1); g.position.set(x, 0, z); D.add(g);
      this.addPick(caixa(0.9, 0.9, 0.9), x, 0.45, z, { k: 'arbusto', id: i });
    });
    const posP = [[0.3, 0.4], [-2.2, -2.6], [2.0, 2.8], [-0.9, -0.3]];
    st.pedras.forEach((v, i) => {
      if (!v) return; const [x, z] = posP[i];
      const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + (i % 2) * 0.08, 0), M.pedra);
      p.position.set(x, 0.12, z); p.rotation.set(i, i * 2, 0); p.scale.y = 0.7; p.castShadow = true; D.add(p);
      this.addPick(caixa(0.6, 0.5, 0.6), x, 0.2, z, { k: 'pedra', id: i });
    });

    // monte de terras
    const vm = st.monte;
    if (vm > 0.02) {
      const r = Math.cbrt(vm) * 1.15;
      const mo = new THREE.Mesh(new THREE.ConeGeometry(r, r * 0.75, 10, 2), M.terraMonte);
      mo.position.set(5.6, r * 0.37, 1.5); mo.castShadow = mo.receiveShadow = true; D.add(mo);
    }
    // zona do monte (sinalizada até haver terra)
    if (st.fase === 0) { const z = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.2, 24), M.cal); z.rotation.x = -Math.PI / 2; z.position.set(5.6, 0.01, 1.5); D.add(z); }

    // estacas: fantasmas (marcas provisórias), estacas pousadas e cravadas
    const escavou = ELEMENTOS.some(e => profElem(st, e).max > COTA_DECAP + 0.05), decapOk = decapFrac(st) >= 0.95;
    CANTOS.forEach(([cx, cz], i) => {
      const e = st.estacas[i], y = -COTA_DECAP;
      if (e && !escavou) {
        const est = new THREE.Group(), alt = 0.55 - 0.1 * Math.min(3, e.golpes);
        est.add(box(0.04, alt, 0.04, M.madeira, 0, alt / 2, 0)); est.add(box(0.045, 0.06, 0.045, M.vermelho, 0, alt - 0.03, 0));
        est.position.set(e.x, y, e.z); D.add(est);
        this.addPick(caixa(0.3, 0.8, 0.3), e.x, y + 0.3, e.z, { k: 'estaca', id: i });
      } else if (!e && !escavou && decapOk && ferr === 'estacas') {
        const f = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.1, 16), M.fantasma); f.rotation.x = -Math.PI / 2; f.position.set(cx, y + 0.01, cz); D.add(f);
      }
    });
    if (!escavou && st.estacas.every(Boolean)) {
      const pts = [...st.estacas, st.estacas[0]].map(e => new THREE.Vector3(e.x, -COTA_DECAP + 0.3, e.z));
      D.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#ff3b7a' })));
    }

    // cavaletes (cada um montado à martelada) + fios
    const off = 1.2;
    CANTOS.forEach(([cx, cz], i) => {
      const sx = Math.sign(cx), sz = Math.sign(cz), px = cx + sx * off, pz = cz + sz * off;
      if (st.cavaletes[i]) {
        const g = new THREE.Group();
        g.add(box(1.4, 0.15, 0.03, M.madeira, px - sx * 0.55, 0.65, pz)); g.add(box(0.03, 0.15, 1.4, M.madeira, px, 0.65, pz - sz * 0.55));
        for (const [a, b] of [[px, pz], [px - sx * 1.15, pz], [px, pz - sz * 1.15]]) g.add(box(0.06, 0.8, 0.06, M.madeira, a, 0.35, b));
        D.add(g);
        this.addPick(caixa(1.4, 0.9, 1.4), px - sx * 0.5, 0.45, pz - sz * 0.5, { k: 'cavalete', id: i });
      } else if (st.estacas.every(e => e && e.golpes >= 3) && !escavou) {
        const f = box(0.06, 0.8, 0.06, M.fantasma, px, 0.4, pz); f.castShadow = false; D.add(f);
        const f2 = box(1.4, 0.15, 0.03, M.fantasma, px - sx * 0.55, 0.65, pz); f2.castShadow = false; D.add(f2);
        const f3 = box(0.03, 0.15, 1.4, M.fantasma, px, 0.65, pz - sz * 0.55); f3.castShadow = false; D.add(f3);
        this.addPick(caixa(1.4, 0.9, 1.4), px - sx * 0.5, 0.45, pz - sz * 0.5, { k: 'cavaleteG', id: i });
      }
    });
    if (st.fios) {
      const y = 0.72, mx = 1.95 + off, mz = 2.45 + off, fios = [];
      for (const x of [-1.95, 1.95]) fios.push([x, -mz, x, mz]);
      for (const z of [-2.45, 2.45]) fios.push([-mx, z, mx, z]);
      for (const [a, b, c, d] of fios) D.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a, y, b), new THREE.Vector3(c, y, d)]), new THREE.LineBasicMaterial({ color: '#ff3b7a' })));
    }

    // cal: contornos (guia ténue quando tens a lata na mão) + pontos já pintados
    const pint = [], guia = [];
    ELEMENTOS.forEach(e => {
      const pts = CONTORNO[e.id], feito = st.cal[e.id] || '';
      const o = st.marcadoComErro ? 0.09 : 0;
      pts.forEach(([x, z], i) => { if (feito[i] === '1') pint.push([x + o, z + o * 0.5]); else if (ferr === 'cal' && st.fios) guia.push([x, z]); });
    });
    const pinta = (lista, m, y) => {
      if (!lista.length) return;
      const g = new THREE.PlaneGeometry(0.06, 0.06); g.rotateX(-Math.PI / 2);
      const im = new THREE.InstancedMesh(g, m, lista.length), mt = new THREE.Matrix4();
      lista.forEach(([x, z], i) => { mt.makeTranslation(x, y - Math.max(0, 0) , z); im.setMatrixAt(i, mt); });
      D.add(im);
    };
    pinta(pint, M.cal, -COTA_DECAP + 0.005); pinta(guia, M.guia, -COTA_DECAP + 0.004);

    // elementos (limpeza, armaduras, espaçadores, arranques, betão) e pontos de trabalho
    ELEMENTOS.forEach(e => this.elemento(st, e, ferr));

    // autobetoneira
    if (st.betao.camiao) {
      const t = new THREE.Group();
      t.add(box(2.4, 0.5, 7.5, M.escuro, 0, 0.75, 0));
      t.add(box(2.4, 1.6, 1.9, M.branco, 0, 1.75, -2.7));
      t.add(box(2.3, 0.7, 0.05, mat({ color: '#3a4f60', roughness: 0.2 }), 0, 2.15, -3.66));
      const tb = cyl(0.8, 1.15, 3.4, M.laranja, 18); tb.rotation.x = Math.PI / 2 + 0.25; tb.position.set(0, 2.25, 0.8); t.add(tb);
      const calha = box(0.35, 0.1, 2.2, M.escuro, 0, 1.4, 4.2); calha.rotation.x = 0.35; t.add(calha);
      for (const z of [-2.6, 1.0, 2.6]) for (const x of [-1.15, 1.15]) { const r = cyl(0.5, 0.5, 0.35, M.escuro, 14); r.rotation.z = Math.PI / 2; r.position.set(x, 0.5, z); t.add(r); }
      t.position.set(0, 0, -9.0); D.add(t); this.tambor = tb;
      this.addPick(caixa(2.6, 3, 7.6), 0, 1.5, -9.0, { k: 'camiao' });
    } else this.tambor = null;
  }

  elemento(st, e, ferr) {
    const D = this.din, pe = profElem(st, e);
    if (pe.max <= COTA_DECAP + 0.02) return;
    const fundo = -pe.med; let yb = fundo;
    const lv = st.limp[e.id] || 0, need = e.sx * e.sz * H_LIMPEZA;
    if (lv > 0.001) { const h = H_LIMPEZA * Math.min(1, lv / need); const l = boxUV(e.sx, h, e.sz, M.limpeza, 1.5); l.position.set(e.x, fundo + h / 2, e.z); D.add(l); this.solidos.push(l); }
    if (lv >= need * 0.9) yb += H_LIMPEZA;
    const kitId = st.arm[e.id], bars = [];
    const esp = st.espac[e.id] || [], espOk = esp.length && esp.every(Boolean);
    if (kitId) {
      const rec = espOk ? 0.05 : 0.008;
      if (e.tipo === 'sapata') {
        const s = { A: 0.3, B: 0.15, C: 0.1 }[kitId], r = { A: 0.004, B: 0.006, C: 0.008 }[kitId];
        const n = Math.max(2, Math.round((e.sx - 0.1) / s));
        for (let i = 0; i <= n; i++) {
          const t = -e.sx / 2 + 0.05 + i * (e.sx - 0.1) / n;
          bars.push([e.x + t, yb + rec, e.z - e.sz / 2 + 0.05, e.x + t, yb + rec, e.z + e.sz / 2 - 0.05, r]);
          bars.push([e.x - e.sx / 2 + 0.05, yb + rec + 2 * r, e.z + t, e.x + e.sx / 2 - 0.05, yb + rec + 2 * r, e.z + t, r]);
        }
        (st.esperas[e.id] || []).forEach((ok, i) => {
          if (!ok) return; const [a, b] = [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]][i];
          bars.push([e.x + a, yb + rec, e.z + b, e.x + a, TOPO_ELEM + 0.9, e.z + b, 0.006]);
          bars.push([e.x + a, yb + rec + 0.01, e.z + b, e.x + a * 2.5, yb + rec + 0.01, e.z + b * 2.5, 0.006]);
        });
        if ((st.esperas[e.id] || []).every(Boolean) && (st.esperas[e.id] || []).length) for (let k = 0; k < 4; k++) {
          const y = yb + 0.25 + k * 0.25, q = 0.12;
          bars.push([e.x - q, y, e.z - q, e.x + q, y, e.z - q, 0.003], [e.x + q, y, e.z - q, e.x + q, y, e.z + q, 0.003], [e.x + q, y, e.z + q, e.x - q, y, e.z + q, 0.003], [e.x - q, y, e.z + q, e.x - q, y, e.z - q, 0.003]);
        }
      } else {
        const k = { D: [2, 0.005, 0.3], E: [4, 0.006, 0.15], F: [6, 0.01, 0.1] }[kitId];
        const L = Math.max(e.sx, e.sz), alongX = e.sx > e.sz, wd = Math.min(e.sx, e.sz);
        const P = (u, y, v) => alongX ? [e.x + u, y, e.z + v] : [e.x + v, y, e.z + u];
        const q = wd / 2 - 0.04, yl = yb + rec, yh = yb + H_ELEM - 0.04;
        const lon = k[0] === 2 ? [[yl, 0], [yh, 0]] : k[0] === 4 ? [[yl, -q], [yl, q], [yh, -q], [yh, q]] : [[yl, -q], [yl, 0], [yl, q], [yh, -q], [yh, 0], [yh, q]];
        for (const [y, v] of lon) bars.push([...P(-L / 2 - 0.15, y, v), ...P(L / 2 + 0.15, y, v), k[1]]);
        const ne = Math.floor(L / k[2]);
        for (let i = 0; i <= ne; i++) { const u = -L / 2 + i * L / ne, c = [P(u, yl, -q), P(u, yl, q), P(u, yh, q), P(u, yh, -q)]; for (let j = 0; j < 4; j++) bars.push([...c[j], ...c[(j + 1) % 4], 0.003]); }
      }
      // arame das atadoras
      (st.atar[e.id] || []).forEach((ok, i) => { if (!ok) return; const [x, z] = pontos(e, 'atar')[i]; const a = box(0.025, 0.025, 0.025, M.arame, x, yb + rec + 0.012, z); D.add(a); });
      esp.forEach((ok, i) => { if (!ok) return; const [x, z] = pontos(e, 'espac')[i]; D.add(box(0.05, 0.05, 0.05, M.escuro, x, yb + 0.025, z)); });
    }
    if (bars.length) D.add(barras(bars));
    // betão (sobe com o enchimento)
    const vol = st.enche[e.id] || 0, nec = volNecessario(st, e);
    if (vol > 0.001) {
      const H = TOPO_ELEM - yb, h = Math.max(0.01, H * Math.min(1.08, vol / nec));
      const fresco = st.dia - (st.betonadoDia[e.id] ?? st.dia) < 3, molh = (st.molhado[e.id] || 0) >= 1;
      const c = boxUV(e.sx, h, e.sz, molh ? M.betaoMolhado : fresco ? M.betaoFresco : M.betao, 1.5);
      c.position.set(e.x, yb + h / 2, e.z); D.add(c); this.solidos.push(c);
    }
    // pontos de trabalho (só aparecem com a ferramenta certa na mão)
    const mostrar = (tipo, f, lista) => {
      if (ferr !== f || !lista) return;
      pontos(e, tipo).forEach(([x, z], i) => {
        if (lista[i]) return;
        const y = tipo === 'vib' ? yb + Math.min(TOPO_ELEM - yb, H_ELEM * Math.min(1, vol / nec)) + 0.04 : tipo === 'esperas' ? yb + 0.35 : yb + 0.06;
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), M.ponto); s.position.set(x, y, z); D.add(s);
        this.addPick(new THREE.SphereGeometry(0.14, 8, 6), x, y, z, { k: 'ponto', tipo, el: e.id, i });
      });
    };
    if (!vol) {
      const atar = st.atar[e.id];
      mostrar('atar', 'armador', kitId && atar && !atar.every(Boolean) ? atar : null);
      mostrar('esperas', 'armador', e.tipo === 'sapata' && kitId && atar?.every(Boolean) ? (st.esperas[e.id] || [0, 0, 0, 0]) : null);
      mostrar('espac', 'espacadores', kitId ? (esp.length ? esp : pontos(e, 'espac').map(() => 0)) : null);
    }
    if (vol > 0.001 && st.betonadoDia[e.id] === st.dia) mostrar('vib', 'vibrador', st.vib[e.id] || pontos(e, 'vib').map(() => 0));
  }

  atualizar(dt) { if (this.tambor) this.tambor.rotation.y += dt * 1.5; }
}

// Todas as barras de aço num único InstancedMesh
const _geoBar = new THREE.CylinderGeometry(1, 1, 1, 6);
function barras(list) {
  const im = new THREE.InstancedMesh(_geoBar, M.aco, list.length);
  im.userData.partilhada = true;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), mtx = new THREE.Matrix4(), s = new THREE.Vector3();
  list.forEach((l, i) => {
    a.set(l[0], l[1], l[2]); b.set(l[3], l[4], l[5]);
    const len = a.distanceTo(b), dir = b.clone().sub(a).normalize();
    q.setFromUnitVectors(up, dir); s.set(l[6], len, l[6]);
    mtx.compose(a.clone().add(b).multiplyScalar(0.5), q, s); im.setMatrixAt(i, mtx);
  });
  im.castShadow = true; return im;
}
