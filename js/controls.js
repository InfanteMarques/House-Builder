// Controlos em primeira pessoa: joystick flutuante (esquerda), arrastar para olhar (direita),
// toque rápido para interagir. No computador: WASD + arrastar o rato + clique.
import * as THREE from 'three';

export class Controlos {
  constructor(canvas, camera, { onTap }) {
    this.cam = camera; this.onTap = onTap;
    this.yaw = Math.PI; this.pitch = -0.15;
    this.pos = new THREE.Vector3(0, 1.65, -8);
    this.mv = { x: 0, y: 0 }; this.keys = {};
    this.limites = { x: 8.6, z: 9.6 };
    this.obst = []; // caixas [x0,x1,z0,z1]
    this.ativo = false;
    const joy = document.getElementById('joy'), knob = joy.firstElementChild;
    const ptrs = new Map();
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.ativo) return;
      canvas.setPointerCapture(e.pointerId);
      const esq = e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.42;
      ptrs.set(e.pointerId, { esq, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), mov: 0 });
      if (esq) { joy.style.display = 'block'; joy.style.left = (e.clientX - 60) + 'px'; joy.style.top = (e.clientY - 60) + 'px'; knob.style.transform = ''; }
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      p.mov += Math.abs(dx) + Math.abs(dy);
      if (p.esq) {
        let jx = e.clientX - p.x0, jy = e.clientY - p.y0; const l = Math.hypot(jx, jy), mx = 50;
        if (l > mx) { jx *= mx / l; jy *= mx / l; }
        knob.style.transform = `translate(${jx}px,${jy}px)`;
        this.mv.x = jx / mx; this.mv.y = -jy / mx;
      } else if (p.mov > 6) {
        const k = e.pointerType === 'mouse' ? 0.0042 : 0.0055;
        this.yaw -= dx * k; this.pitch = Math.max(-1.35, Math.min(1.2, this.pitch - dy * k));
      }
    });
    const up = (e) => {
      const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
      if (p.esq) { joy.style.display = 'none'; this.mv.x = this.mv.y = 0; }
      else if (e.type === 'pointerup' && p.mov < 12 && performance.now() - p.t < 600) this.onTap(e.clientX, e.clientY);
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    addEventListener('keydown', (e) => { this.keys[e.code] = true; });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; });
  }

  update(dt) {
    let fx = this.mv.y, sx = this.mv.x;
    const k = this.keys;
    if (k.KeyW || k.ArrowUp) fx += 1; if (k.KeyS || k.ArrowDown) fx -= 1;
    if (k.KeyD) sx += 1; if (k.KeyA) sx -= 1;
    if (k.ArrowLeft) this.yaw += dt * 1.8; if (k.ArrowRight) this.yaw -= dt * 1.8;
    const l = Math.hypot(fx, sx); if (l > 1) { fx /= l; sx /= l; }
    const v = 3.0 * dt;
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const rgt = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const nx = this.pos.x + (fwd.x * fx + rgt.x * sx) * v, nz = this.pos.z + (fwd.z * fx + rgt.z * sx) * v;
    const livre = (x, z) => Math.abs(x) < this.limites.x && Math.abs(z) < this.limites.z && !this.obst.some(o => x > o[0] && x < o[1] && z > o[2] && z < o[3]);
    if (livre(nx, this.pos.z)) this.pos.x = nx;
    if (livre(this.pos.x, nz)) this.pos.z = nz;
    this.cam.position.copy(this.pos);
    this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
