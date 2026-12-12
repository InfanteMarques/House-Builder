// Terreno em grelha (células de 5 cm) lido diretamente do estado (st.cav em cm), com paredes verticais.
import * as THREE from 'three';
import { tex } from './textures.js';
import { GX0, GZ0, GC, GNX, GNZ, GN } from './state.js';

const COR = [new THREE.Color('#ffffff'), new THREE.Color('#7a5635'), new THREE.Color('#a9764a'), new THREE.Color('#5e4129')];
const C1 = new THREE.Color('#7a5635'), C2 = new THREE.Color('#b07c4c');
const parede = (y) => C1.clone().lerp(C2, Math.min(1, -y / 1.1));

export class Terreno {
  constructor(scene) {
    this.key = new Uint8Array(GN);
    this.matRelva = new THREE.MeshStandardMaterial({ map: tex('relva'), roughness: 1 });
    this.matTerra = new THREE.MeshStandardMaterial({ map: tex('terra'), vertexColors: true, roughness: 1, side: THREE.DoubleSide });
    this.mRelva = new THREE.Mesh(new THREE.BufferGeometry(), this.matRelva);
    this.mTerra = new THREE.Mesh(new THREE.BufferGeometry(), this.matTerra);
    for (const mm of [this.mRelva, this.mTerra]) { mm.receiveShadow = true; mm.userData.terreno = true; scene.add(mm); }
    const R = 80, X1 = GX0 + GNX * GC, Z1 = GZ0 + GNZ * GC;
    const faixa = (x0, x1, z0, z1) => {
      const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0); geo.rotateX(-Math.PI / 2);
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 2, uv.getY(i) * (z1 - z0) / 2);
      const me = new THREE.Mesh(geo, this.matRelva); me.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); me.receiveShadow = true; me.userData.terreno = true; scene.add(me);
      this.faixas.push(me);
    };
    this.faixas = [];
    faixa(-R, R, -R, GZ0); faixa(-R, R, Z1, R); faixa(-R, GX0, GZ0, Z1); faixa(X1, R, GZ0, Z1);
  }

  get malhas() { return [this.mRelva, this.mTerra, ...this.faixas]; }

  construir(st) {
    const d = st.cav, k = this.key, sl = st.solta;
    for (let n = 0; n < GN; n++) k[n] = d[n] === 0 ? 0 : d[n] <= 20 ? 1 : sl[n] ? 3 : 2;
    const P = [[], []], N = [[], []], U = [[], []], Co = [[], []];
    const quad = (t, a, b, c, e, nrm, uvs, col) => {
      for (const v of [a, b, c, a, c, e]) P[t].push(v[0], v[1], v[2]);
      for (let q = 0; q < 6; q++) N[t].push(nrm[0], nrm[1], nrm[2]);
      for (const uv of [uvs[0], uvs[1], uvs[2], uvs[0], uvs[2], uvs[3]]) U[t].push(uv[0], uv[1]);
      const idx = [0, 1, 2, 0, 2, 3];
      for (let q = 0; q < 6; q++) { const cc = Array.isArray(col) ? col[idx[q]] : col; Co[t].push(cc.r, cc.g, cc.b); }
    };
    for (let j = 0; j < GNZ; j++) {
      let i = 0;
      while (i < GNX) {
        const n = j * GNX + i, dep = d[n], key = k[n];
        let i2 = i + 1;
        while (i2 < GNX && d[j * GNX + i2] === dep && k[j * GNX + i2] === key) i2++;
        const x0 = GX0 + i * GC, x1 = GX0 + i2 * GC, z0 = GZ0 + j * GC, z1 = z0 + GC, y = -dep / 100;
        const t = key === 0 ? 0 : 1, s = t === 0 ? 0.5 : 0.7;
        quad(t, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [[x0 * s, z1 * s], [x1 * s, z1 * s], [x1 * s, z0 * s], [x0 * s, z0 * s]], COR[key]);
        i = i2;
      }
    }
    const wall = (xa, za, xb, zb, yTop, yBot, nrm) => {
      const s = 0.7, L = Math.hypot(xb - xa, zb - za), cT = parede(yTop), cB = parede(yBot);
      quad(1, [xa, yTop, za], [xb, yTop, zb], [xb, yBot, zb], [xa, yBot, za], nrm, [[0, yTop * s], [L * s, yTop * s], [L * s, yBot * s], [0, yBot * s]], [cT, cT, cB, cB]);
    };
    for (let j = 0; j < GNZ; j++) for (let i = 0; i < GNX; i++) {
      const n = j * GNX + i, a = d[n] / 100, x0 = GX0 + i * GC, z0 = GZ0 + j * GC;
      if (i + 1 < GNX) { const b = d[n + 1] / 100; if (a !== b) { const xe = x0 + GC; if (a > b) wall(xe, z0, xe, z0 + GC, -b, -a, [-1, 0, 0]); else wall(xe, z0 + GC, xe, z0, -a, -b, [1, 0, 0]); } }
      if (j + 1 < GNZ) { const b = d[n + GNX] / 100; if (a !== b) { const ze = z0 + GC; if (a > b) wall(x0 + GC, ze, x0, ze, -b, -a, [0, 0, -1]); else wall(x0, ze, x0 + GC, ze, -a, -b, [0, 0, 1]); } }
    }
    const set = (mesh, t) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P[t], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N[t], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U[t], 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Co[t], 3));
      g.computeBoundingSphere(); g.computeBoundingBox();
      mesh.geometry.dispose(); mesh.geometry = g;
    };
    set(this.mRelva, 0); set(this.mTerra, 1);
  }
}

// altura do terreno (y) num ponto
export function alturaEm(st, x, z) {
  const i = Math.floor((x - GX0) / GC), j = Math.floor((z - GZ0) / GC);
  if (i < 0 || j < 0 || i >= GNX || j >= GNZ) return 0;
  return -st.cav[j * GNX + i] / 100;
}
