// Mãos em primeira pessoa, em blocos (estilo voxel), a segurar a ferramenta escolhida.
import * as THREE from 'three';

const mat = (c, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
const M = {};
function b(w, h, d, m, x = 0, y = 0, z = 0) { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); return me; }

export class Maos {
  constructor() {
    Object.assign(M, {
      pele: mat('#d9a77c'), manga: mat('#5b6770'), luva: mat('#e8b923'), luvaD: mat('#b98f12'), colete: mat('#ff7a1a'),
      madeira: mat('#b98c55'), escuro: mat('#2b2e31'), metal: mat('#9aa0a6'), aco: mat('#6e4a36'), laranja: mat('#e86d1f'),
      verde: mat('#2f6b3a'), branco: mat('#f4f1ea'), vermelho: mat('#c0392b'), amarelo: mat('#f2b705'), cinza: mat('#8f8b84'),
      terra: mat('#7a5635'), betao: mat('#a8a6a0'), pedra: mat('#8c8a83'), azul: mat('#2a6fb0'), mangueira: mat('#3d8b3d'),
    });
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#8a7456', 1.6));
    const dl = new THREE.DirectionalLight('#fff1d6', 1.4); dl.position.set(0.5, 1, 0.6); this.scene.add(dl);
    this.cam = new THREE.PerspectiveCamera(58, 1, 0.01, 10); this.cam.position.set(0, 0.06, 0.42);
    this.raiz = new THREE.Group(); this.scene.add(this.raiz);
    this.dir = this.braco(1); this.esq = this.braco(-1);
    this.raiz.add(this.dir.g, this.esq.g);
    this.extra = new THREE.Group(); this.raiz.add(this.extra); // objetos à frente (carrinho)
    this.t = 0; this.golpeT = 0; this.usar = 0; this.ferr = null; this.passo = 0;
  }

  braco(lado) {
    const g = new THREE.Group(), pulso = new THREE.Group();
    const manga = b(0.12, 0.12, 0.3, M.manga, 0, 0, 0.15);
    const ante = b(0.1, 0.1, 0.22, M.pele, 0, 0, -0.1);
    pulso.position.z = -0.22;
    const mao = b(0.115, 0.115, 0.12, M.pele, 0, 0, -0.05);
    pulso.add(mao);
    g.add(manga, ante, pulso);
    g.userData = { lado, mao, pulso };
    return { g, pulso, mao };
  }

  setEPI(epi) { for (const a of [this.dir, this.esq]) a.mao.material = epi ? M.luva : M.pele; }

  // Monta a ferramenta na mão
  setFerramenta(id, st) {
    const chave = id + '|' + (st.carrinho?.carga || '') + (st.carrinho?.qt || 0);
    if (this.ferr === chave) return; this.ferr = chave;
    for (const a of [this.dir, this.esq]) { while (a.pulso.children.length > 1) a.pulso.remove(a.pulso.children[1]); }
    this.extra.clear();
    const D = this.dir.pulso, E = this.esq.pulso;
    const two = (on) => { this.esq.g.visible = on; };
    this.pose = 'normal'; two(false);
    switch (id) {
      case 'mao': two(true); break;
      case 'rocadora': {
        two(true); const h = new THREE.Group();
        h.add(b(0.03, 0.03, 1.4, M.laranja, 0, 0, -0.5)); h.add(b(0.09, 0.08, 0.12, M.laranja, 0, -0.06, 0.05)); h.add(b(0.24, 0.025, 0.025, M.escuro, 0, 0.03, -0.18));
        const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 10), M.metal); disco.position.set(0, -0.02, -1.2); h.add(disco); this.disco = disco;
        h.add(b(0.22, 0.02, 0.1, M.escuro, 0, 0.03, -1.12));
        h.rotation.x = -0.12; h.rotation.y = 0.3; D.add(h); this.pose = 'duas'; break;
      }
      case 'carrinho': {
        two(true); const c = new THREE.Group();
        c.add(b(0.55, 0.06, 0.7, M.verde, 0, -0.02, -0.55)); c.add(b(0.55, 0.22, 0.05, M.verde, 0, 0.08, -0.9)); c.add(b(0.05, 0.2, 0.7, M.verde, 0.27, 0.08, -0.55)); c.add(b(0.05, 0.2, 0.7, M.verde, -0.27, 0.08, -0.55));
        c.add(b(0.04, 0.04, 0.8, M.escuro, 0.22, -0.05, -0.15)); c.add(b(0.04, 0.04, 0.8, M.escuro, -0.22, -0.05, -0.15));
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 12), M.escuro); r.rotation.z = Math.PI / 2; r.position.set(0, -0.18, -1.0); c.add(r);
        const cg = st.carrinho || {};
        if (cg.carga === 'pedra') for (let i = 0; i < cg.qt; i++) c.add(b(0.2, 0.14, 0.18, M.pedra, -0.1 + i * 0.18, 0.08, -0.55 - i * 0.1));
        if (cg.carga === 'betao') c.add(b(0.47, 0.13, 0.6, M.betao, 0, 0.08, -0.56));
        c.position.set(0, -0.3, -0.45); c.rotation.x = 0.12; this.extra.add(c); this.pose = 'carrinho'; break;
      }
      case 'pa': {
        two(true); const h = new THREE.Group();
        h.add(b(0.035, 0.035, 1.1, M.madeira, 0, 0, -0.35));
        h.add(b(0.24, 0.02, 0.28, M.metal, 0, -0.02, -1.0)); h.add(b(0.12, 0.05, 0.05, M.escuro, 0, 0, 0.2));
        h.rotation.x = -0.15; h.rotation.y = 0.25; D.add(h); this.pose = 'duas'; break;
      }
      case 'estacas': {
        const mc = new THREE.Group(); mc.add(b(0.035, 0.035, 0.45, M.madeira, 0, 0, -0.18)); mc.add(b(0.09, 0.09, 0.18, M.escuro, 0, 0, -0.42));
        mc.rotation.x = 0.2; D.add(mc);
        two(true); const e = new THREE.Group(); e.add(b(0.04, 0.5, 0.04, M.madeira, 0, 0.05, -0.06)); e.add(b(0.045, 0.06, 0.045, M.vermelho, 0, 0.3, -0.06)); E.add(e); break;
      }
      case 'fita': { const f = new THREE.Group(); f.add(b(0.1, 0.1, 0.06, M.amarelo, 0, 0.02, -0.08)); f.add(b(0.02, 0.005, 0.2, M.amarelo, 0, 0.0, -0.2)); D.add(f); break; }
      case 'martelo': { const h = new THREE.Group(); h.add(b(0.03, 0.03, 0.34, M.madeira, 0, 0, -0.12)); h.add(b(0.05, 0.12, 0.05, M.escuro, 0, 0.03, -0.3)); D.add(h); break; }
      case 'cal': { const c = new THREE.Group(); c.add(b(0.07, 0.07, 0.22, M.branco, 0, 0.02, -0.12)); c.add(b(0.04, 0.04, 0.04, M.vermelho, 0, 0.02, -0.25)); D.add(c); break; }
      case 'armador': {
        const a = new THREE.Group(); a.add(b(0.02, 0.02, 0.18, M.vermelho, 0.02, 0, -0.08)); a.add(b(0.02, 0.02, 0.18, M.vermelho, -0.02, 0, -0.08)); a.add(b(0.03, 0.02, 0.08, M.metal, 0, 0, -0.2)); D.add(a);
        two(true); const r = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), M.metal); r.position.z = -0.08; E.add(r); break;
      }
      case 'espacadores': { D.add(b(0.06, 0.05, 0.06, M.cinza, 0, 0.03, -0.1)); break; }
      case 'calha': { two(true); const c = new THREE.Group(); c.add(b(0.26, 0.05, 0.9, M.escuro, 0, -0.05, -0.55)); c.add(b(0.03, 0.12, 0.9, M.escuro, 0.13, 0.0, -0.55)); c.add(b(0.03, 0.12, 0.9, M.escuro, -0.13, 0.0, -0.55)); this.betaoCalha = b(0.2, 0.03, 0.85, M.betao, 0, -0.01, -0.55); c.add(this.betaoCalha); c.position.set(0, -0.3, -0.45); c.rotation.x = 0.1; this.extra.add(c); this.pose = 'calha'; break; }
      case 'vibrador': { two(true); const v = new THREE.Group(); v.add(b(0.035, 0.035, 0.6, M.escuro, 0, 0, -0.2)); v.add(b(0.05, 0.05, 0.35, M.metal, 0, 0, -0.6)); v.rotation.x = -0.3; v.rotation.y = 0.25; D.add(v); this.pose = 'duas'; break; }
      case 'mangueira': { const m = new THREE.Group(); m.add(b(0.04, 0.04, 0.2, M.mangueira, 0, 0, -0.05)); m.add(b(0.05, 0.05, 0.1, M.amarelo, 0, 0, -0.19)); D.add(m); break; }
      case 'rebarbadora': { const r = new THREE.Group(); r.add(b(0.07, 0.07, 0.28, M.azul, 0, 0, -0.1)); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 12), M.metal); d.position.set(0, -0.05, -0.25); r.add(d); D.add(r); break; }
    }
  }

  golpe() { this.golpeT = 1; }

  update(dt, a) { // a = { andar: 0..1, usar: bool, ferr }
    this.t += dt; this.passo += dt * 8 * a.andar;
    this.golpeT = Math.max(0, this.golpeT - dt * 3.2);
    this.usar += ((a.usar ? 1 : 0) - this.usar) * Math.min(1, dt * 10);
    const bob = Math.sin(this.passo) * 0.018 * a.andar, sway = Math.sin(this.t * 1.6) * 0.004;
    const g = this.golpeT, gs = Math.sin(g * Math.PI); // 0→1→0
    const u = this.usar, osc = Math.sin(this.t * 18) * u;
    const R = this.dir.g, L = this.esq.g, f = a.ferr;
    // poses base
    R.position.set(0.3, -0.3 + bob + sway, -0.42); R.rotation.set(0.15, 0.12, 0);
    L.position.set(-0.3, -0.3 - bob + sway, -0.42); L.rotation.set(0.15, -0.12, 0);
    this.extra.position.set(0, bob * 0.5, 0); this.extra.rotation.set(0, 0, 0);
    if (this.pose === 'duas') { R.position.set(0.24, -0.27 + bob, -0.38); L.position.set(-0.08, -0.28 + bob, -0.5); L.rotation.set(0.2, -0.4, 0); }
    if (this.pose === 'carrinho' || this.pose === 'calha') { R.position.set(0.24, -0.33 + bob, -0.62); L.position.set(-0.24, -0.33 + bob, -0.62); R.rotation.set(0.05, 0, 0); L.rotation.set(0.05, 0, 0); }
    // animações por ferramenta
    if (f === 'martelo' || f === 'estacas') { R.rotation.x += -1.2 * gs + 0.6 * gs * gs; R.position.y += 0.12 * gs; R.position.z += 0.05 * gs; if (u > 0.1) { R.rotation.x += Math.sin(this.t * 10) * 0.6 * u; } }
    else if (f === 'pa') { R.position.z -= 0.12 * (gs + u * (0.5 + 0.5 * Math.sin(this.t * 7))); L.position.z -= 0.12 * (gs + u * (0.5 + 0.5 * Math.sin(this.t * 7))); R.rotation.x -= 0.3 * u * (0.5 + 0.5 * Math.sin(this.t * 7)); }
    else if (f === 'rocadora') { const s = Math.sin(this.t * 5) * 0.35 * u; R.rotation.y += s; L.rotation.y += s; if (this.disco) this.disco.rotation.y += dt * 40 * (0.2 + u); }
    else if (f === 'cal' || f === 'mangueira') { R.position.x += osc * 0.006; R.position.y += Math.cos(this.t * 18) * 0.004 * u; R.rotation.x -= 0.3 * u; }
    else if (f === 'vibrador') { R.position.x += osc * 0.01; L.position.x += osc * 0.01; R.position.z -= 0.05 * u; L.position.z -= 0.05 * u; }
    else if (f === 'carrinho') { this.extra.rotation.x = -0.35 * u - 0.5 * gs; R.position.y += 0.1 * (u + gs); L.position.y += 0.1 * (u + gs); }
    else if (f === 'calha') { this.extra.rotation.x = -0.25 * u; if (this.betaoCalha) this.betaoCalha.visible = u > 0.2; }
    else if (f === 'armador') { R.rotation.z += Math.sin(this.t * 20) * 0.5 * (gs + u); R.position.z -= 0.08 * gs; }
    else { R.position.z -= 0.1 * gs; R.rotation.x -= 0.4 * gs; if (f === 'mao') { L.position.z -= 0.1 * gs; } }
  }

  render(renderer, aspect) {
    this.cam.aspect = aspect; this.cam.updateProjectionMatrix();
    renderer.clearDepth(); renderer.render(this.scene, this.cam);
  }
}
