// Terreno em grelha (células de 5 cm) com escavações de paredes verticais.
import * as THREE from 'three';
import { tex } from './textures.js';
import { ELEMENTOS, COTA_DECAP } from './state.js';

const X0 = -4, X1 = 4, Z0 = -4.5, Z1 = 4.5, C = 0.05;
const NX = Math.round((X1 - X0) / C), NZ = Math.round((Z1 - Z0) / C);
// zona decapada (terra vegetal removida)
export const DECAP = { x0: -3, x1: 3, z0: -3.5, z1: 3.5 };

const COR = {
  g: new THREE.Color('#ffffff'),
  d: new THREE.Color('#7a5635'),
  e: new THREE.Color('#a9764a'),
  s: new THREE.Color('#5e4129'),
};
const parede = (y) => new THREE.Color('#7a5635').lerp(new THREE.Color('#b07c4c'), Math.min(1, -y / 1.1));

export class Terreno {
  constructor(scene) {
    this.scene = scene;
    this.depth = new Float32Array(NX * NZ);
    this.key = new Uint8Array(NX * NZ); // 0 g,1 d,2 e,3 s
    this.matRelva = new THREE.MeshStandardMaterial({ map: tex('relva'), roughness: 1 });
    this.matTerra = new THREE.MeshStandardMaterial({ map: tex('terra'), vertexColors: true, roughness: 1, side: THREE.DoubleSide });
    this.mRelva = new THREE.Mesh(new THREE.BufferGeometry(), this.matRelva);
    this.mTerra = new THREE.Mesh(new THREE.BufferGeometry(), this.matTerra);
    for (const mm of [this.mRelva, this.mTerra]) { mm.receiveShadow = true; scene.add(mm); }
    // relva exterior (quatro faixas grandes em volta da grelha)
    const R = 80, g = new THREE.Group();
    const faixa = (x0, x1, z0, z1) => {
      const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0); geo.rotateX(-Math.PI / 2);
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 2, uv.getY(i) * (z1 - z0) / 2);
      const me = new THREE.Mesh(geo, this.matRelva); me.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); me.receiveShadow = true; g.add(me);
    };
    faixa(-R, R, -R, Z0); faixa(-R, R, Z1, R); faixa(-R, X0, Z0, Z1); faixa(X1, R, Z0, Z1);
    scene.add(g);
  }

  // calcula profundidade de cada célula a partir do estado
  calcular(st) {
    const d = this.depth, k = this.key;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = X0 + (i + 0.5) * C, z = Z0 + (j + 0.5) * C, n = j * NX + i;
      let dep = 0, key = 0;
      if (st.decapado && x > DECAP.x0 && x < DECAP.x1 && z > DECAP.z0 && z < DECAP.z1) { dep = COTA_DECAP; key = 1; }
      for (const e of ELEMENTOS) {
        const p = st.prof[e.id];
        if (p > dep && Math.abs(x - e.x) < e.sx / 2 && Math.abs(z - e.z) < e.sz / 2) { dep = p; key = st.fundoLimpo[e.id] ? 2 : 3; }
      }
      d[n] = dep; k[n] = key;
    }
  }

  construir(st) {
    this.calcular(st);
    const d = this.depth, k = this.key;
    const P = [[], []], N = [[], []], U = [[], []], Co = [[], []]; // 0 relva, 1 terra
    const quad = (t, a, b, c, e, nrm, uvs, col) => {
      for (const v of [a, b, c, a, c, e]) P[t].push(...v);
      for (let q = 0; q < 6; q++) N[t].push(...nrm);
      for (const uv of [uvs[0], uvs[1], uvs[2], uvs[0], uvs[2], uvs[3]]) U[t].push(...uv);
      for (let q = 0; q < 6; q++) { const cc = Array.isArray(col) ? col[[0, 1, 2, 0, 2, 3][q]] : col; Co[t].push(cc.r, cc.g, cc.b); }
    };
    // topos (com fusão de células iguais em cada linha)
    for (let j = 0; j < NZ; j++) {
      let i = 0;
      while (i < NX) {
        const n = j * NX + i, dep = d[n], key = k[n];
        let i2 = i + 1;
        while (i2 < NX && d[j * NX + i2] === dep && k[j * NX + i2] === key) i2++;
        const x0 = X0 + i * C, x1 = X0 + i2 * C, z0 = Z0 + j * C, z1 = z0 + C, y = -dep;
        const t = key === 0 ? 0 : 1, s = t === 0 ? 0.5 : 0.7;
        quad(t, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0],
          [[x0 * s, z1 * s], [x1 * s, z1 * s], [x1 * s, z0 * s], [x0 * s, z0 * s]], COR['gdes'[key]]);
        i = i2;
      }
    }
    // paredes verticais
    const wall = (xa, za, xb, zb, yTop, yBot, nrm) => {
      const s = 0.7, L = Math.hypot(xb - xa, zb - za);
      quad(1, [xa, yTop, za], [xb, yTop, zb], [xb, yBot, zb], [xa, yBot, za], nrm,
        [[0, yTop * s], [L * s, yTop * s], [L * s, yBot * s], [0, yBot * s]], [parede(yTop), parede(yTop), parede(yBot), parede(yBot)]);
    };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const n = j * NX + i, a = d[n];
      const x0 = X0 + i * C, z0 = Z0 + j * C;
      if (i + 1 < NX) { // fronteira em x = x0 + C
        const b = d[n + 1];
        if (a !== b) {
          const xe = x0 + C;
          if (a > b) wall(xe, z0, xe, z0 + C, -b, -a, [-1, 0, 0]); // célula atual mais funda: parede vira para -x
          else wall(xe, z0 + C, xe, z0, -a, -b, [1, 0, 0]);
        }
      }
      if (j + 1 < NZ) {
        const b = d[n + NX];
        if (a !== b) {
          const ze = z0 + C;
          if (a > b) wall(x0 + C, ze, x0, ze, -b, -a, [0, 0, -1]);
          else wall(x0, ze, x0 + C, ze, -a, -b, [0, 0, 1]);
        }
      }
    }
    // bordas exteriores da grelha não precisam de paredes (profundidade 0 nas margens)
    const set = (mesh, t) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P[t], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N[t], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U[t], 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Co[t], 3));
      mesh.geometry.dispose(); mesh.geometry = g;
    };
    set(this.mRelva, 0); set(this.mTerra, 1);
  }

  alturaEm(x, z) {
    const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C);
    if (i < 0 || j < 0 || i >= NX || j >= NZ) return 0;
    return -this.depth[j * NX + i];
  }
}
