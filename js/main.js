// Obra Feita — arranque, ciclo de jogo, modos (a pé / na máquina) e interação manual.
import * as THREE from 'three';
import { Mundo } from './world.js';
import { Controlos } from './controls.js';
import { Maos } from './maos.js';
import { criarObra, FASES } from './obra.js';
import { criarUI } from './ui.js';
import { alturaEm } from './terrain.js';
import { S, guardar, carregar, temGravacao, apagar, novoEstado, PRECO, COTA_DECAP, decapFrac, ELEMENTOS, CELS, profElem, m, euro } from './state.js';
import { iniciarAudio, som, setSom, somLigado } from './audio.js';
import { CAP_BALDE } from './escavadora.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.autoClear = false;
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400);
const mundo = new Mundo(renderer);
const maos = new Maos();

let ferramenta = 'mao', pausado = true, olharPara = null, tempoMira = 0;
let hitAtual = null, acaoAtual = null, segurar = null; // segurar = { acao, px, py, tSom }
let modo = 'pe', maqModo = 'braco', vista = 'cabine';
let sujoDin = false, sujoTerr = false, tSync = 0, tTerr = 0, tGuardar = 0, tManob = 0;
const avisos = {}; // limitar avisos repetidos
const ray = new THREE.Raycaster(); ray.far = 6.5;
const realce = new THREE.BoxHelper(undefined, '#f2b705'); realce.visible = false; mundo.scene.add(realce);

const G = {
  st: () => S.st,
  som, setSom, somLigado,
  salvar: guardar,
  sync: () => { mundo.construirTerreno(S.st); mundo.sync(S.st, ferramenta); },
  redesenhar: () => { sujoDin = true; },
  terrenoMudou: () => { sujoTerr = true; },
  atualizar: () => { ui.hud(S.st); calcularAcao(); },
  pausa: (v) => { pausado = v; if (v) pararSegurar(false); },
  golpe: () => maos.golpe(),
  gastar(v, cat) { const st = S.st; v = Math.round(v * 100) / 100; st.din -= v; st.gasto += v; st.gastos[cat] = (st.gastos[cat] || 0) + v; },
  horas(h) { const st = S.st; st.hora += h; while (st.hora >= 18) { const r = st.hora - 18; G.terminarDia(true); st.hora = 8 + r; } },
  terminarDia(auto) {
    const st = S.st;
    // cura: o dia conta se todo o betão já deitado foi regado
    const bet = ELEMENTOS.filter(e => (st.enche[e.id] || 0) > 0.01);
    if (bet.length && bet.every(e => (st.molhado[e.id] || 0) >= 1)) st.diasCura++;
    else if (bet.length && st.diasCura < 7) ui.toast('Ficou betão por regar hoje: este dia não conta para a cura.', 'bad');
    st.molhado = {};
    st.dia++; st.hora = 8;
    if (st.betao.camiao) {
      st.betao.camiao = false;
      if (st.betao.restante > 0.01) { st.betao.desperdicio += st.betao.restante; ui.toast(`A autobetoneira foi-se embora com ${m(st.betao.restante, 1)} m³ que sobraram.`, 'bad'); st.betao.restante = 0; }
    }
    if (!auto) { som('dia'); ui.toast(`Dia ${st.dia} de obra.`, 'info'); depois(() => { }); }
  },
  toast: (t, k) => ui.toast(t, k),
  fala: (t) => ui.fala(t),
  painel: (k, a) => ui.painel(k, a),
  minijogo: (o) => ui.minijogo(o),
  depoisMinijogo: () => depois(() => { }),
  escolher(f) { ferramenta = f; ui.marcarFerramenta(f); maos.setFerramenta(f, S.st); som('clique'); mundo.sync(S.st, f); calcularAcao(); },
  usarInicio() { iniciarSegurar(null, null); },
  usarFim() { pararSegurar(true); },
  repetir() { const a = segurar?.acao || acaoAtual; if (a?.ok && a.ajudante) { pararSegurar(false); depois(() => a.ajudante.run()); } },
  olhar(p) { olharPara = p ? new THREE.Vector3(...p) : null; },
  entrarMaquina() {
    const st = S.st;
    if (st.maq.diaAluguer !== st.dia) { st.maq.diaAluguer = st.dia; G.gastar(PRECO.escavadoraDia, 'Aluguer da mini-escavadora'); ui.toast(`Aluguer da mini-escavadora: ${PRECO.escavadoraDia} € por dia.`, 'info'); }
    modo = 'maquina'; pararSegurar(false); realce.visible = false; ui.maqHUD(true); ui.maqModo(maqModo, !!st.maq.lam, vista); som('escavar');
    if (!st.ajudas.maq) { st.ajudas.maq = 1; ui.fala(decapFrac(st) < 0.95 ? 'Estás na cabine! Primeiro a decapagem: carrega em "Lagartas", baixa a lâmina e anda para a frente e para trás por cima da zona da obra, em faixas. O botão "Comandos" explica os dois joysticks.' : 'Na cabine. Joystick esquerdo: rodar a torre e estender ou recolher o braço. Joystick direito: subir ou descer a lança e fechar ou abrir o balde. Fecha o balde dentro da terra para cavar e despeja no círculo branco, fora da obra.'); }
  },
  sairMaquina() {
    const st = S.st, q = st.maq; modo = 'pe'; ui.maqHUD(false);
    const lado = new THREE.Vector3(Math.sin(q.h), 0, Math.cos(q.h));
    controls.pos.set(q.x + lado.x * 1.4, 1.65, q.z + lado.z * 1.4); controls.yaw = q.h - Math.PI / 2 + Math.PI; controls.pitch = -0.2;
    depois(() => { });
  },
  maqSet(o) {
    const q = S.st.maq;
    if (o.modo) maqModo = o.modo;
    if (o.lam) { q.lam = !q.lam; if (q.lam && (S.st.arbustos.some(Boolean) || S.st.pedras.some(Boolean))) { q.lam = false; ui.toast('Primeiro limpa os arbustos e as pedras: a lâmina não decapa com cepos e pedras grandes.', 'bad'); } }
    if (o.vista) vista = vista === 'cabine' ? 'exterior' : 'cabine';
    ui.maqModo(maqModo, !!q.lam, vista); som('clique');
  },
  // depois de abrir sozinho uma escavação à cota, um manobrador pode acabar as restantes
  manobrador() {
    const st = S.st, falta = ELEMENTOS.filter(e => profElem(st, e).curtas > 0.08);
    if (!falta.length) { ui.toast('As escavações já estão todas à cota.', 'info'); return; }
    if (falta.length === ELEMENTOS.length) { ui.toast('Abre tu primeiro uma escavação inteira até à cota. Depois o manobrador faz as restantes.', 'bad'); return; }
    const custo = 55 * falta.length;
    if (!confirm(`O manobrador abre as ${falta.length} escavações que faltam, pela marcação e à cota certa, por ${euro(custo)}. Aceitas?`)) return;
    if (st.cavaletesAntesEscavar === null) st.cavaletesAntesEscavar = st.cavaletes.every(Boolean) && st.fios;
    falta.forEach(e => CELS[e.id].forEach(n => { if (st.cav[n] < 100) { st.monte += (100 - st.cav[n]) / 100 * 0.0025; st.cav[n] = 100; st.solta[n] = 1; } }));
    G.gastar(custo, 'Manobrador'); G.horas(0.6 * falta.length); som('escavar');
    G.sairMaquina(); ui.fala('Escavações abertas. Agora desce com a pá e limpa a terra solta do fundo: o betão de limpeza tem de assentar em terreno firme.');
  },
  avancarFase() {
    const st = S.st;
    if (st.fase < FASES.length - 1) {
      st.fase++; guardar(); G.sync(); G.atualizar(); som('ok');
      ui.fala('Terreno aprovado! Agora as fundações. Primeiro lê a planta no Caderno › Projeto: diz que armaduras leva cada elemento.');
      ui.fala('A ordem: betão de limpeza (carrinho de mão: enche na betoneira laranja e despeja na escavação) → armaduras (alicate) → atar nos pontos amarelos → espaçadores → arranques → encomendar o betão (telefone) → betonar com a calha até ao topo → vibrar logo → regar 7 dias.');
    } else { st.fim = true; guardar(); G.atualizar(); ui.painel('fim'); }
  },
  recomecar() { apagar(); S.st = novoEstado(); modo = 'pe'; ui.maqHUD(false); G.sync(); G.atualizar(); maos.setEPI(false); maos.ferr = null; maos.setFerramenta(ferramenta, S.st); controls.pos.set(0, 1.65, -8); controls.yaw = Math.PI; introducao(); },
  ecraInteiro() { const d = document.documentElement; try { (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d)?.catch?.(() => { }); screen.orientation?.lock?.('landscape').catch(() => { }); } catch (e) { } },
};
const ui = criarUI(G);
const obra = criarObra(G); G.obra = obra;

const controls = new Controlos(canvas, camera, {
  onTap: (x, y) => {
    if (modo !== 'pe' || pausado) return;
    const h = hitEm(x, y); if (!h) return;
    const a = obra.acao(h, ferramenta);
    if (!a) return;
    if (!a.ok) { som('erro'); ui.toast(a.a, 'bad'); return; }
    if (a.tipo === 'tap') executar(a);
    else ui.toast('Mantém o dedo premido (ou o botão MANTER) para fazer isto.', 'info');
  },
  onHoldStart: (x, y) => { if (modo === 'pe' && !pausado) iniciarSegurar(x, y); },
  onHoldMove: (x, y) => { if (segurar) { segurar.px = x; segurar.py = y; } },
  onHoldEnd: () => pararSegurar(true),
});
controls.obst = [[-8.2, -5.5, -9.4, -3.0], [-5.6, -4.4, -8.4, -7.6], [6.0, 7.5, -7.1, -5.9], [6.1, 7.5, 4.8, 7.2], [4.6, 6.6, -9.3, -7.9]];

// ---------- mira e alvos ----------
function hitEm(px, py) {
  ray.setFromCamera(new THREE.Vector2((px / innerWidth) * 2 - 1, -(py / innerHeight) * 2 + 1), camera);
  const h = ray.intersectObjects(mundo.alvos(), false)[0];
  if (!h) return null;
  const al = h.object.userData.alvo;
  return { alvo: al || { k: 'chao' }, p: h.point, obj: h.object };
}
function mostrarRealce(h) {
  if (h && h.alvo.k !== 'chao' && h.alvo.k !== 'escavadora') { realce.setFromObject(h.obj); realce.visible = true; } else realce.visible = false;
}
function calcularAcao() {
  if (modo !== 'pe') { ui.prompt(null); return; }
  acaoAtual = hitAtual ? obra.acao(hitAtual, ferramenta) : null;
  ui.prompt(segurar ? segurar.acao : acaoAtual);
}

// ---------- tocar / manter premido ----------
function executar(a) {
  if (!a) return;
  if (!a.ok) { som('erro'); ui.toast(a.a, 'bad'); return; }
  if (a.golpe || ['martelo', 'estacas', 'armador'].includes(ferramenta)) maos.golpe();
  depois(() => a.run());
}
function iniciarSegurar(px, py) {
  if (modo !== 'pe' || pausado) return;
  const h = px === null ? hitAtual : hitEm(px, py);
  const a = h ? obra.acao(h, ferramenta) : null;
  if (!a) return;
  if (!a.ok) { som('erro'); ui.toast(a.a, 'bad'); return; }
  if (a.tipo === 'tap') { executar(a); return; }
  segurar = { acao: a, px, py, tSom: 0 }; ui.prompt(a);
}
function pararSegurar(guardarJa) {
  if (!segurar) return;
  segurar = null;
  if (guardarJa) depois(() => { });
}
function depois(fn) {
  const st = S.st, F = st.fim ? null : FASES[st.fase];
  const antes = F ? F.tarefas.map(t => t.ok(st)) : [];
  fn();
  mundo.construirTerreno(S.st); mundo.sync(S.st, ferramenta); sujoDin = sujoTerr = false; guardar();
  maos.setEPI(S.st.epi); maos.setFerramenta(ferramenta, S.st);
  const F2 = S.st.fim ? null : FASES[S.st.fase];
  if (F2 && F2 === F) {
    F2.tarefas.forEach((t, i) => { if (!antes[i] && t.ok(S.st)) { ui.toast('Tarefa feita: ' + t.txt, 'ok'); som('ok'); } });
    const falta = F2.tarefas.filter(t => !t.ok(S.st));
    if (falta.length === 1 && falta[0].f === 'vistoria' && !S.st.ajudas['vist' + S.st.fase]) { S.st.ajudas['vist' + S.st.fase] = 1; ui.fala('Parece-me tudo feito. Quando quiseres, carrega em "Pedir vistoria" lá em cima. O fiscal não perdoa!'); }
  }
  if (S.st.din < 0 && !S.st.ajudas.saldo) { S.st.ajudas.saldo = 1; ui.fala('Estás a gastar acima do orçamento! Numa obra real, era preciso falar com o dono de obra.'); }
  tempoMira = 0; ui.hud(S.st); calcularAcao();
}
const aviso = (k, txt, tipo = 'bad', seg = 3) => { const t = performance.now(); if ((avisos[k] || 0) > t) return; avisos[k] = t + seg * 1000; ui.toast(txt, tipo); };

function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- ciclo ----------
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta()), st = S.st;
  if (modo === 'pe') {
    if (!pausado) controls.update(dt);
    const q = st.maq; controls.obst[5] = [q.x - 1.1, q.x + 1.1, q.z - 1.1, q.z + 1.1];
    controls.pos.y = 1.65 + Math.max(-COTA_DECAP, alturaEm(st, controls.pos.x, controls.pos.z));
    if (olharPara) {
      const d = olharPara.clone().sub(controls.pos), yaw = Math.atan2(-d.x, -d.z), pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      let dy = yaw - controls.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      controls.yaw += dy * Math.min(1, dt * 4); controls.pitch += (pitch - controls.pitch) * Math.min(1, dt * 4);
    }
    camera.position.copy(controls.pos); camera.rotation.set(controls.pitch, controls.yaw, 0, 'YXZ');
    // a segurar: aplica o trabalho no sítio para onde se aponta
    if (segurar && !pausado) {
      const h = segurar.px === null ? hitEm(innerWidth / 2, innerHeight / 2) : hitEm(segurar.px, segurar.py);
      segurar.tSom -= dt; if (segurar.tSom <= 0 && segurar.acao.som) { som(segurar.acao.som); segurar.tSom = 1.1; }
      if (segurar.acao.tick(dt, h)) pararSegurar(true);
    }
    tempoMira -= dt;
    if (!pausado && tempoMira <= 0 && !segurar) {
      tempoMira = 0.12;
      const h = hitEm(innerWidth / 2, innerHeight / 2);
      mostrarRealce(h);
      const chave = h ? JSON.stringify(h.alvo) + (h.alvo.k === 'chao' ? Math.round(h.p.x * 4) + ',' + Math.round(h.p.z * 4) + ',' + Math.round(h.p.y * 20) : '') : '';
      if (chave !== hitAtual?.chave) { hitAtual = h; if (h) h.chave = chave; calcularAcao(); } else if (h) { hitAtual.p = h.p; }
    }
  } else {
    // ---- na mini-escavadora ----
    const ev = pausado ? {} : mundo.maquina.passo(dt, st, ui.lerJoy(), maqModo);
    if (ev.escavou > 0) { sujoTerr = true; if (st.cavaletesAntesEscavar === null) st.cavaletesAntesEscavar = st.cavaletes.every(Boolean) && st.fios; }
    if (ev.decapou > 0) sujoTerr = true;
    if (ev.decapou === -1) aviso('lam', 'Ainda há arbustos ou pedras: a lâmina não decapa com eles no caminho.');
    if (ev.bloqueio) aviso('bl', ev.bloqueio);
    if (ev.cheio) aviso('cheio', 'Balde cheio! Sobe a lança, roda para o monte (círculo branco) e abre o balde.', 'info');
    if (ev.despejoDentro) { st.dentroDespejo = true; sujoTerr = true; aviso('dentro', 'Estás a despejar terra para dentro da obra! As terras vão para o monte, fora da zona de trabalho.'); }
    if (ev.despejou > 0) sujoDin = true;
    if (!pausado) G.horas(dt * 0.012);
    mundo.maquina.aplicar(st.maq, st);
    mundo.maquina.camara(camera, st.maq, vista, { y: 0.1, p: -0.5 });
    const tip = mundo.maquina.pontaMundo(), rel = -tip.y - COTA_DECAP;
    ui.maqInfo(maqModo === 'lagartas'
      ? `Lâmina ${st.maq.lam ? 'em baixo' : 'em cima'} · decapado ${Math.round(decapFrac(st) * 100)} % · dia ${st.dia}`
      : `Ponta do balde: ${rel >= 0 ? m(rel) + ' m abaixo do decapado' : m(-rel) + ' m acima do decapado'} · balde ${Math.round(st.maq.carga * 100)} % (${m(st.maq.carga * CAP_BALDE * 1000, 0)} L)`);
    tGuardar += dt; if (tGuardar > 6) { tGuardar = 0; guardar(); ui.hud(st); }
    if ((tManob -= dt) <= 0) { tManob = 1; const n = ELEMENTOS.filter(e => profElem(st, e).curtas <= 0.08).length; document.getElementById('mManob').style.display = n >= 1 && n < 8 && st.fase === 0 ? '' : 'none'; }
  }
  // reconstruções limitadas no tempo (o terreno é pesado)
  tTerr -= dt; tSync -= dt;
  if (sujoTerr && tTerr <= 0) { tTerr = 0.15; sujoTerr = false; mundo.construirTerreno(st); sujoDin = true; }
  if (sujoDin && tSync <= 0) { tSync = 0.12; sujoDin = false; mundo.sync(st, ferramenta); }
  mundo.atualizar(dt);
  renderer.clear(); renderer.render(mundo.scene, camera);
  if (modo === 'pe') {
    maos.update(dt, { andar: pausado ? 0 : controls.andar, usar: !!segurar, ferr: ferramenta });
    maos.render(renderer, camera.aspect);
  }
}

function introducao() {
  ui.fala('Bem-vindo à obra! Sou o Armando, o encarregado. Vamos construir um anexo de 3,90 × 4,90 m e aqui fazes tu tudo com as tuas mãos: roçadora, carrinho, maceta, martelo, cal e até a mini-escavadora.');
  ui.fala('Regra n.º 1: ninguém trabalha sem EPI. O armário está à tua direita, na parede do contentor azul. Escolhe as Mãos na barra de baixo, aproxima-te e toca no armário.');
  ui.fala('Toca num objeto para usar a ferramenta. Nos trabalhos contínuos (cortar, pintar, escavar, betonar) mantém o dedo premido. O Caderno (botão em cima) tem as tarefas, a planta e as fichas técnicas.');
}

function comecar(novo) {
  iniciarAudio(); G.ecraInteiro();
  if (novo) { apagar(); S.st = novoEstado(); } else carregar();
  document.getElementById('inicio').style.display = 'none';
  controls.ativo = true; pausado = false;
  maos.setEPI(S.st.epi); maos.setFerramenta(ferramenta, S.st);
  G.sync(); ui.marcarFerramenta(ferramenta); G.atualizar();
  if (novo) introducao(); else ui.toast(`Bem-vindo de volta. Dia ${S.st.dia} de obra.`, 'info');
}
const bJ = document.getElementById('bJogar'), bC = document.getElementById('bContinuar');
bJ.onclick = () => comecar(true);
if (temGravacao()) { bC.style.display = ''; bJ.textContent = 'Nova obra'; bJ.classList.remove('y'); bC.classList.add('y'); }
bC.onclick = () => comecar(false);
document.getElementById('carregaTxt').textContent = 'Pronto.';
document.querySelector('#carregar i').style.width = '100%';
setTimeout(() => document.getElementById('carregar').style.display = 'none', 400);

G.sync(); ui.hud(S.st);
loop();
window.__obra = { S, G, mundo, controls, obra, maos, depois, hitEm, get modo() { return modo; }, get maqModo() { return maqModo; } }; // para testes
