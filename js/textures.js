// Texturas procedurais (geradas em canvas) — nada de ficheiros externos.
import * as THREE from 'three';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function toTex(c, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ruído em manchas: base + n camadas de pontos
function speckle(ctx, w, h, colors, n, rmin, rmax, r) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[(r() * colors.length) | 0];
    ctx.globalAlpha = 0.15 + r() * 0.5;
    const x = r() * w, y = r() * h, rad = rmin + r() * (rmax - rmin);
    ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
    // repetir nas bordas para tornar contínua
    if (x < rad) { ctx.beginPath(); ctx.arc(x + w, y, rad, 0, 7); ctx.fill(); }
    if (y < rad) { ctx.beginPath(); ctx.arc(x, y + h, rad, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

const cache = {};
export function tex(name) {
  if (cache[name]) return cache[name];
  const r = rng(name.length * 977 + name.charCodeAt(0));
  let c, ctx, t;
  switch (name) {
    case 'relva': {
      c = canvas(256); ctx = c.getContext('2d');
      ctx.fillStyle = '#5d7f3a'; ctx.fillRect(0, 0, 256, 256);
      speckle(ctx, 256, 256, ['#4a6b2c', '#6f9044', '#7d9a4a', '#3d5a25', '#8a8a4a'], 2600, 0.8, 3, r);
      for (let i = 0; i < 1400; i++) { ctx.strokeStyle = r() < .5 ? '#86a552' : '#3f5f26'; ctx.globalAlpha = .5; const x = r() * 256, y = r() * 256; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - .5) * 3, y - 3 - r() * 4); ctx.stroke(); }
      t = toTex(c); break;
    }
    case 'terra': { // neutra clara: multiplicada pela cor dos vértices
      c = canvas(256); ctx = c.getContext('2d');
      ctx.fillStyle = '#d8d2c8'; ctx.fillRect(0, 0, 256, 256);
      speckle(ctx, 256, 256, ['#b9b0a2', '#efe9de', '#a89c8a', '#cfc6b6', '#8d8270'], 3500, 0.6, 3.2, r);
      speckle(ctx, 256, 256, ['#7a6e5c', '#f7f2e8'], 300, 1.5, 4, r);
      t = toTex(c); break;
    }
    case 'betao': {
      c = canvas(256); ctx = c.getContext('2d');
      ctx.fillStyle = '#c4c2bc'; ctx.fillRect(0, 0, 256, 256);
      speckle(ctx, 256, 256, ['#aeaca6', '#d2d0ca', '#b8b5ad', '#dcd9d1', '#9c9a94'], 4000, 0.4, 2.2, r);
      for (let i = 0; i < 90; i++) { ctx.fillStyle = '#5f5d58'; ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(r() * 256, r() * 256, 0.6 + r() * 1.2, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; t = toTex(c); break;
    }
    case 'madeira': {
      c = canvas(128, 256); ctx = c.getContext('2d');
      ctx.fillStyle = '#b98c55'; ctx.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 60; i++) { ctx.strokeStyle = r() < .5 ? '#a0723f' : '#cfa46c'; ctx.globalAlpha = .5; ctx.lineWidth = 1 + r() * 2; const x = r() * 128; ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 6, 80, x - 6, 170, x + 2, 256); ctx.stroke(); }
      ctx.globalAlpha = 1; t = toTex(c); break;
    }
    case 'metal': { // contentor ondulado
      c = canvas(256); ctx = c.getContext('2d');
      for (let x = 0; x < 256; x++) { const v = Math.sin(x / 256 * Math.PI * 2 * 16); const l = 120 + v * 40; ctx.fillStyle = `rgb(${l * 0.35 | 0},${l * 0.55 | 0},${l * 0.8 | 0})`; ctx.fillRect(x, 0, 1, 256); }
      speckle(ctx, 256, 256, ['#5a3c22', '#2b3a4a'], 200, 0.5, 2, r);
      t = toTex(c); break;
    }
    case 'tijolo': { // tijolo furado com ranhuras verticais
      c = canvas(256); ctx = c.getContext('2d');
      ctx.fillStyle = '#c4683e'; ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 8) { ctx.fillStyle = '#a9532f'; ctx.fillRect(x, 0, 2, 256); ctx.fillStyle = '#d97f52'; ctx.fillRect(x + 3, 0, 2, 256); }
      speckle(ctx, 256, 256, ['#9b4a28', '#e08c5f'], 500, 0.4, 1.5, r);
      t = toTex(c); break;
    }
    case 'ceu': {
      c = canvas(16, 256); ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#3c78b8'); g.addColorStop(0.45, '#8fb6da'); g.addColorStop(0.52, '#d9e4ea'); g.addColorStop(1, '#d9e4ea');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 16, 256);
      t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; break;
    }
    case 'placa': {
      c = canvas(512, 320); ctx = c.getContext('2d');
      ctx.fillStyle = '#f4f1ea'; ctx.fillRect(0, 0, 512, 320);
      ctx.fillStyle = '#f2b705'; ctx.fillRect(0, 0, 512, 70);
      ctx.fillStyle = '#1b1d1f'; ctx.font = 'bold 46px sans-serif'; ctx.fillText('OBRA FEITA', 22, 52);
      ctx.font = 'bold 24px sans-serif'; ctx.fillText('Construção de anexo — habitação', 22, 115);
      ctx.font = '22px sans-serif';
      ['Licença de construção: n.º 000/2026 (fictícia)', 'Dono de obra: Particular', 'Diretor de obra: Eng.º Civil responsável', 'Prazo: 120 dias', 'Uso obrigatório de EPI'].forEach((l, i) => ctx.fillText(l, 22, 155 + i * 32));
      t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; break;
    }
  }
  cache[name] = t;
  return t;
}
