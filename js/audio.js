// Efeitos sonoros sintetizados com Web Audio (sem ficheiros).
let ctx = null, ligado = true, master;

export function iniciarAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch (e) { ctx = null; }
}
export function setSom(v) { ligado = v; }
export function somLigado() { return ligado; }

function ruido(dur) {
  const b = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * dur | 0), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b; return s;
}
function env(g, t, a, s, r, v = 1) {
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.setValueAtTime(v, t + a + s); g.gain.exponentialRampToValueAtTime(0.0001, t + a + s + r);
}
function tom(tipo, f, t, dur, v = 0.3, f2) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, 0.01, dur * 0.6, dur * 0.4, v); o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function ruidoF(t, dur, tipo, f, v, q = 1) {
  const s = ruido(dur), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; env(g, t, 0.02, dur * 0.5, dur * 0.48, v);
  s.connect(fl).connect(g).connect(master); s.start(t);
}
function motor(t, dur, f, v = 0.12) {
  const o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.value = f; l.frequency.value = 9; lg.gain.value = f * 0.08;
  l.connect(lg).connect(o.frequency); fl.type = 'lowpass'; fl.frequency.value = 600;
  env(g, t, 0.15, dur - 0.4, 0.25, v); o.connect(fl).connect(g).connect(master);
  o.start(t); l.start(t); o.stop(t + dur); l.stop(t + dur);
}

export function som(nome) {
  if (!ctx || !ligado) return;
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime;
  switch (nome) {
    case 'clique': tom('square', 1800, t, 0.04, 0.12); break;
    case 'ok': tom('sine', 660, t, 0.12, 0.25); tom('sine', 990, t + 0.1, 0.2, 0.25); break;
    case 'erro': tom('square', 180, t, 0.18, 0.15); tom('square', 140, t + 0.15, 0.22, 0.15); break;
    case 'escavar': motor(t, 1.6, 55, 0.14); ruidoF(t + 0.5, 0.8, 'lowpass', 400, 0.5); break;
    case 'rocadora': motor(t, 1.0, 180, 0.07); ruidoF(t + 0.1, 0.8, 'bandpass', 2500, 0.25, 2); break;
    case 'pa': ruidoF(t, 0.35, 'lowpass', 900, 0.6); break;
    case 'martelo': for (let i = 0; i < 3; i++) { ruidoF(t + i * 0.22, 0.06, 'bandpass', 1500, 0.8, 3); tom('triangle', 220, t + i * 0.22, 0.08, 0.3, 120); } break;
    case 'fita': ruidoF(t, 0.25, 'highpass', 3000, 0.15); tom('square', 2200, t + 0.25, 0.03, 0.08); break;
    case 'spray': ruidoF(t, 0.6, 'highpass', 5000, 0.2); break;
    case 'betao': motor(t, 2.2, 70, 0.1); ruidoF(t + 0.3, 1.8, 'lowpass', 300, 0.6); break;
    case 'vibrar': motor(t, 1.2, 140, 0.12); break;
    case 'agua': ruidoF(t, 1.0, 'bandpass', 1200, 0.3, 0.6); break;
    case 'aco': for (let i = 0; i < 2; i++) tom('triangle', 1300 + i * 300, t + i * 0.12, 0.25, 0.12); break;
    case 'telefone': for (let i = 0; i < 2; i++) { tom('sine', 440, t + i * 0.5, 0.3, 0.15); tom('sine', 480, t + i * 0.5, 0.3, 0.15); } break;
    case 'carrinho': ruidoF(t, 0.8, 'lowpass', 500, 0.4); break;
    case 'dia': tom('sine', 523, t, 0.2, 0.2); tom('sine', 392, t + 0.2, 0.35, 0.2); break;
  }
}
