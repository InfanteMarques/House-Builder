// Controlos em primeira pessoa: joystick flutuante (esquerda), arrastar para olhar (direita),
// toque rápido = usar; manter o dedo parado = trabalho contínuo no sítio do dedo.
// No computador: WASD + arrastar o rato + clique (manter o clique = manter premido).
import * as THREE from 'three';

const T_HOLD = 230; // ms parado para começar a "manter premido"

export class Controlos {
  constructor(canvas, camera, cb) {
    this.cam = camera; this.cb = cb;
    this.yaw = Math.PI; this.pitch = -0.15;
    this.pos = new THREE.Vector3(0, 1.65, -8);
    this.mv = { x: 0, y: 0 }; this.keys = {};
    this.limites = { x: 8.6, z: 9.6 };
    this.obst = [];
    this.ativo = false; this.andar = 0;
    const joy = document.getElementById('joy'), knob = joy.firstElementChild;
    const ptrs = new Map();
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.ativo) return;
      canvas.setPointerCapture(e.pointerId);
      const esq = e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.42;
      const p = { esq, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), mov: 0, hold: false, olhar: false };
      ptrs.set(e.pointerId, p);
      if (esq) { joy.style.display = 'block'; joy.style.left = (e.clientX - 60) + 'px'; joy.style.top = (e.clientY - 60) + 'px'; knob.style.transform = ''; }
      else p.timer = setTimeout(() => { if (!p.olhar && ptrs.get(e.pointerId) === p) { p.hold = true; this.cb.onHoldStart(p.x, p.y); } }, T_HOLD);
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
      } else if (p.hold) {
        this.cb.onHoldMove(p.x, p.y);
      } else if (p.mov > 10) {
        p.olhar = true; clearTimeout(p.timer);
        const k = e.pointerType === 'mouse' ? 0.0042 : 0.0055;
        this.yaw -= dx * k; this.pitch = Math.max(-1.35, Math.min(1.2, this.pitch - dy * k));
      }
    });
    const up = (e) => {
      const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId); clearTimeout(p.timer);
      if (p.esq) { joy.style.display = 'none'; this.mv.x = this.mv.y = 0; }
      else if (p.hold) this.cb.onHoldEnd();
      else if (e.type === 'pointerup' && !p.olhar && p.mov < 12) this.cb.onTap(e.clientX, e.clientY);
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
    this.andar = Math.min(1, l);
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
