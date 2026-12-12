// Obra Feita — arranque, ciclo de jogo e ligação entre cena, lógica e interface.
import * as THREE from 'three';
import { Mundo } from './world.js';
import { Controlos } from './controls.js';
import { criarObra, FASES } from './obra.js';
import { criarUI } from './ui.js';
import { S, guardar, carregar, temGravacao, apagar, novoEstado, PRECO } from './state.js';
import { iniciarAudio, som, setSom, somLigado } from './audio.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400);
const mundo = new Mundo(renderer);

let alvo = null, acaoAtual = null, ferramenta = 'mao', pausado = true, olharPara = null, tempoMira = 0;
const ray = new THREE.Raycaster(); ray.far = 6.5;
const realce = new THREE.BoxHelper(undefined, '#f2b705'); realce.visible = false; mundo.scene.add(realce);

const G = {
  st: () => S.st,
  som, setSom, somLigado,
  salvar: guardar,
  sync: () => { mundo.sync(S.st); },
  atualizar: () => { ui.hud(S.st); calcularAcao(); },
  pausa: (v) => { pausado = v; },
  gastar(v, cat) { const st = S.st; v = Math.round(v * 100) / 100; st.din -= v; st.gasto += v; st.gastos = st.gastos || {}; st.gastos[cat] = (st.gastos[cat] || 0) + v; },
  horas(h) { const st = S.st; st.hora += h; while (st.hora >= 18) { const resto = st.hora - 18; G.terminarDia(true); st.hora = 8 + resto; } },
  terminarDia(auto) {
    const st = S.st;
    st.dia++; st.hora = 8;
    if (st.betao.camiao) {
      st.betao.camiao = false;
      if (st.betao.restante > 0.01) { st.betao.desperdicio += st.betao.restante; ui.toast(`A autobetoneira foi-se embora com ${st.betao.restante.toFixed(1).replace('.', ',')} m³ que sobraram.`, 'bad'); st.betao.restante = 0; }
    }
    if (!auto) { som('dia'); ui.toast(`Dia ${st.dia} de obra.`, 'info'); G.sync(); guardar(); G.atualizar(); }
  },
  toast: (t, k) => ui.toast(t, k),
  fala: (t) => ui.fala(t),
  painel: (k, a) => ui.painel(k, a),
  escavadora: (x, z) => { mundo.moverEscavadora(x, z); mundo.escavadora.userData.cavar = 1.6; },
  escolher(f) { ferramenta = f; ui.marcarFerramenta(f); som('clique'); calcularAcao(); },
  usar() { executar(acaoAtual); },
  repetir() { if (acaoAtual?.ok && acaoAtual.lote) depois(() => acaoAtual.lote.run()); },
  olhar(p) { olharPara = p ? new THREE.Vector3(...p) : null; },
  avancarFase() {
    const st = S.st;
    if (st.fase < FASES.length - 1) {
      st.fase++; guardar(); G.sync(); G.atualizar(); som('ok');
      ui.fala('Terreno aprovado! Agora as fundações. Primeiro lê a planta de fundações no Caderno › Projeto: diz que armaduras leva cada elemento.');
      ui.fala('A ordem é esta: betão de limpeza (carrinho de mão) → armaduras (alicate de armador) → espaçadores → arranques dos pilares → encomendar o betão (telefone) → betonar (calha) → vibrar logo → regar durante 7 dias.');
    } else { st.fim = true; guardar(); G.atualizar(); ui.painel('fim'); }
  },
  recomecar() { apagar(); S.st = novoEstado(); G.sync(); G.atualizar(); controls.pos.set(0, 1.65, -8); controls.yaw = Math.PI; introducao(); },
  ecraInteiro() { const d = document.documentElement; try { (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d)?.catch?.(() => { }); screen.orientation?.lock?.('landscape').catch(() => { }); } catch (e) { } },
};
const ui = criarUI(G);
const obra = criarObra(G); G.obra = obra;

const controls = new Controlos(canvas, camera, { onTap: (x, y) => { const a = alvoEm(x, y); if (a) { alvo = a; calcularAcao(); executar(acaoAtual); } } });
controls.obst = [[-8.2, -5.5, -9.4, -3.0], [-5.6, -4.4, -8.4, -7.6], [6.0, 7.5, -7.1, -5.9], [6.1, 7.5, 4.8, 7.2]];

function alvoEm(px, py) {
  ray.setFromCamera(new THREE.Vector2((px / innerWidth) * 2 - 1, -(py / innerHeight) * 2 + 1), camera);
  const picks = [...mundo.picks, ...(mundo.dinPicks || [])];
  const hit = ray.intersectObjects(picks, false)[0];
  if (hit) { realce.setFromObject(hit.object); realce.visible = true; realce.userData.obj = hit.object; }
  else realce.visible = false;
  return hit ? hit.object.userData.alvo : null;
}
function calcularAcao() {
  acaoAtual = alvo ? obra.acao(alvo, ferramenta) : null;
  ui.prompt(acaoAtual);
}
function depois(fn) {
  const antes = FASES[S.st.fase]?.tarefas.map(t => t.ok(S.st)) || [];
  fn();
  mundo.sync(S.st); guardar();
  // avisar tarefas concluídas
  const F = FASES[S.st.fase];
  if (F) {
    F.tarefas.forEach((t, i) => { if (!antes[i] && t.ok(S.st)) ui.toast('Tarefa feita: ' + t.txt, 'ok'); });
    const falta = F.tarefas.filter(t => !t.ok(S.st));
    if (falta.length === 1 && falta[0].f === 'vistoria' && !S.st.ajudas['vist' + S.st.fase]) {
      S.st.ajudas['vist' + S.st.fase] = 1; ui.fala('Parece-me tudo feito. Quando quiseres, carrega em "Pedir vistoria" lá em cima. O fiscal não perdoa!');
    }
  }
  if (S.st.din < 0 && !S.st.ajudas.saldo) { S.st.ajudas.saldo = 1; ui.fala('Estás a gastar acima do orçamento! Numa obra real, era preciso falar com o dono de obra. Aqui continuas, mas conta para a avaliação final.'); }
  // cada alvo pode ter desaparecido: recalcular
  alvo = null; tempoMira = 0; ui.hud(S.st); calcularAcao();
}
function executar(a) {
  if (!a) return;
  if (!a.ok) { som('erro'); ui.toast(a.a, 'bad'); return; }
  depois(() => a.run());
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta());
  if (!pausado) controls.update(dt); else { camera.position.copy(controls.pos); }
  if (olharPara) {
    const d = olharPara.clone().sub(controls.pos);
    const yaw = Math.atan2(-d.x, -d.z), pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    let dy = yaw - controls.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    controls.yaw += dy * Math.min(1, dt * 4); controls.pitch += (pitch - controls.pitch) * Math.min(1, dt * 4);
  }
  camera.rotation.set(controls.pitch, controls.yaw, 0, 'YXZ');
  mundo.atualizar(dt, clock.elapsedTime);
  tempoMira -= dt;
  if (!pausado && tempoMira <= 0) {
    tempoMira = 0.12;
    const novo = alvoEm(innerWidth / 2, innerHeight / 2);
    if (JSON.stringify(novo) !== JSON.stringify(alvo)) { alvo = novo; calcularAcao(); }
  }
  renderer.render(mundo.scene, camera);
}

function introducao() {
  ui.fala('Bem-vindo à obra! Sou o Armando, o encarregado. Vamos construir um anexo de 3,90 × 4,90 m: primeiro o terreno, depois as fundações. No fim de cada fase vem o fiscal fazer a vistoria.');
  ui.fala('Regra n.º 1: ninguém trabalha sem EPI. O armário está à tua direita, na parede do contentor azul. Escolhe as Mãos na barra de baixo, aproxima-te e toca no armário.');
  ui.fala('O Caderno (botão em cima) tem as tarefas, a planta e as fichas técnicas de tudo o que fazes. Lê-as, que é assim que se aprende o ofício.');
}

function comecar(novo) {
  iniciarAudio(); G.ecraInteiro();
  if (novo) { apagar(); S.st = novoEstado(); } else carregar();
  document.getElementById('inicio').style.display = 'none';
  controls.ativo = true; pausado = false;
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

mundo.sync(S.st); ui.hud(S.st);
loop();
window.__obra = { S, G, mundo, controls }; // para testes
