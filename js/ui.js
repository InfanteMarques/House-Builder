// Interface (HTML por cima do 3D): HUD, ferramentas, encarregado, caderno, painéis e vistoria.
import { FASES, FERRAMENTAS, medidas, esquadriaOk, avaliar, custoFix } from './obra.js';
import { FICHAS, GLOSSARIO, plantaSVG } from './fichas.js';
import { KITS, CANTOS, PRECO, VOL_TOTAL, euro, m } from './state.js';

const $ = (s) => document.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICON = {
  mao: '<path d="M12 22V11a2 2 0 0 1 4 0v8M16 18V8a2 2 0 0 1 4 0v10M20 18V9a2 2 0 0 1 4 0v10M24 19v-6a2 2 0 0 1 4 0v9c0 7-4 11-10 11-4 0-6-2-8-5l-4-6a2 2 0 0 1 3-3l3 3"/>',
  rocadora: '<path d="M8 34 30 10M30 10l4-2M8 34l-2 2"/><circle cx="7" cy="35" r="4"/><path d="M18 22h6"/>',
  carrinho: '<path d="M6 14h22l-4 10H10zM24 24l6 6M10 24l-4 6"/><circle cx="31" cy="31" r="3"/>',
  pa: '<path d="M20 4v20"/><path d="M14 24h12l-2 10h-8z"/><path d="M17 4h6"/>',
  escavadora: '<rect x="4" y="26" width="18" height="6" rx="3"/><rect x="7" y="16" width="11" height="10"/><path d="M18 18 28 10l6 8"/><path d="M34 18l-4 5h6z"/>',
  estacas: '<path d="M12 10v24l2 3 2-3V10z"/><rect x="22" y="6" width="12" height="7" rx="1"/><path d="M28 13v18"/>',
  fita: '<rect x="4" y="12" width="18" height="18" rx="3"/><circle cx="13" cy="21" r="4"/><path d="M22 26h14v-4H22"/>',
  martelo: '<path d="M10 14h16l2-6H14z"/><path d="M20 14v22"/>',
  cal: '<rect x="12" y="12" width="12" height="22" rx="2"/><path d="M15 12V7h6v5M21 7l6-2M28 8l4-1M28 11l4 1"/>',
  armador: '<path d="M14 6l6 14 6-14M20 20l-8 14M20 20l8 14"/><circle cx="20" cy="20" r="2"/>',
  espacadores: '<path d="M8 28h24M12 28l4-10h8l4 10"/><path d="M6 16h28"/>',
  calha: '<path d="M4 12l30 10-2 6L4 18z"/><path d="M30 28l2 8"/>',
  vibrador: '<path d="M20 4v18"/><rect x="17" y="22" width="6" height="12" rx="3"/><path d="M12 26l-3 2M28 26l3 2M12 32l-3 2M28 32l3 2"/>',
  mangueira: '<path d="M8 30c0-10 8-10 10-18M18 12l8-4 2 4-8 4z"/><path d="M30 18v3M33 20v3M30 24v3"/>',
  rebarbadora: '<rect x="4" y="16" width="18" height="8" rx="4"/><circle cx="29" cy="20" r="7"/><path d="M22 20h2"/>',
};
const svg = (id) => `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON[id]}</svg>`;

export function criarUI(G) {
  // ---------- ferramentas ----------
  const tb = $('#tools');
  tb.innerHTML = FERRAMENTAS.map((f, i) => `<button data-f="${f.id}" title="${f.nome} (${i + 1})">${svg(f.id)}<span>${f.nome}</span></button>`).join('');
  tb.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) G.escolher(b.dataset.f); });
  addEventListener('keydown', (e) => {
    const n = parseInt(e.key, 10); if (n >= 1 && n <= 9) G.escolher(FERRAMENTAS[n - 1].id);
    if (e.key === '0') G.escolher(FERRAMENTAS[9].id);
    if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat && !$('#mini').classList.contains('on')) G.usarInicio();
    if (e.code === 'KeyR') G.repetir();
    if (e.code === 'KeyC') abrirCaderno();
  });
  addEventListener('keyup', (e) => { if (e.code === 'KeyE' || e.code === 'Space') G.usarFim(); });
  function marcarFerramenta(id) {
    tb.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.f === id));
    tb.querySelector(`[data-f="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // ---------- HUD ----------
  function hud(st) {
    const F = st.fim ? null : FASES[st.fase];
    const tf = F ? F.tarefas : [];
    $('#fase b').textContent = F ? F.nome : 'Fatia 1 concluída';
    const prox = tf.find(t => !t.ok(st));
    $('#fase span').textContent = F ? `${tf.filter(t => t.ok(st)).length}/${tf.length} tarefas · a seguir: ${prox ? prox.txt : '—'}` : '';
    $('#sDin').textContent = euro(st.din);
    const mins = Math.floor(st.hora * 60 + 1e-6);
    $('#sDia').textContent = `${st.dia} · ${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    $('#sDin').className = st.din < 0 ? 'bad' : '';
  }

  // ---------- prompt ----------
  const pr = $('#prompt'), usar = $('#usar'), rep = $('#repetir');
  function prompt(a) {
    if (!a) { pr.style.display = 'none'; usar.disabled = true; usar.textContent = 'USAR'; rep.style.display = 'none'; return; }
    pr.style.display = 'block';
    pr.querySelector('.t').textContent = a.t;
    const ax = pr.querySelector('.a'); ax.textContent = a.a; ax.className = 'a' + (a.ok ? '' : ' no');
    usar.disabled = !a.ok; usar.textContent = a.ok && a.tipo === 'hold' ? 'MANTER' : 'USAR';
    if (a.ok && a.ajudante) { rep.style.display = 'block'; rep.textContent = a.ajudante.txt; } else rep.style.display = 'none';
  }
  usar.addEventListener('pointerdown', (e) => { e.preventDefault(); usar.setPointerCapture(e.pointerId); G.usarInicio(); });
  const solta = () => G.usarFim();
  usar.addEventListener('pointerup', solta); usar.addEventListener('pointercancel', solta);
  rep.addEventListener('click', () => G.repetir());

  // ---------- minijogo dos pregos (martelada no tempo certo) ----------
  const MJ = $('#mini');
  function minijogo({ titulo, pregos, onFim }) {
    let n = 0, hits = 0, tortos = 0, t = 0, vivo = true, zona = [0.4, 0.62];
    $('#miniT').textContent = titulo;
    const novaZona = () => { const w = 0.2 - Math.min(0.08, n * 0.015), a = 0.15 + Math.random() * (0.7 - w); zona = [a, a + w]; const z = $('#miniZ'); z.style.left = a * 100 + '%'; z.style.width = w * 100 + '%'; };
    const draw = () => {
      $('#miniP').innerHTML = Array.from({ length: pregos }, (_, i) => `<span class="${i < n ? 'ok' : i === n ? 'at' : ''}">Prego ${i + 1}${i === n ? ` · ${hits}/2` : ''}</span>`).join('');
      $('#miniS').textContent = tortos ? `${tortos} torto(s)` : 'Bate quando o cursor estiver no verde';
    };
    let tAnt = performance.now();
    const loop = () => { if (!vivo) return; const agora = performance.now(), d = Math.min(0.05, (agora - tAnt) / 1000); tAnt = agora; t += d * (1.1 + n * 0.12); const x = 0.5 + 0.5 * Math.sin(t * 2.4); $('#miniC').style.left = x * 100 + '%'; MJ.x = x; requestAnimationFrame(loop); };
    const bater = () => {
      G.golpe(); G.som('martelo');
      if (MJ.x >= zona[0] && MJ.x <= zona[1]) { hits++; if (hits >= 2) { n++; hits = 0; G.toast('Prego pregado.', 'ok'); } }
      else { tortos++; hits = 0; G.som('erro'); G.toast('Prego torto! Tira-o com a orelha do martelo e põe outro.', 'bad'); }
      if (n >= pregos) { fim(); onFim(tortos); return; }
      novaZona(); draw();
    };
    const fim = () => { vivo = false; MJ.classList.remove('on'); $('#bater').onpointerdown = null; G.pausa(false); };
    $('#bater').onpointerdown = (e) => { e.preventDefault(); bater(); };
    $('#miniX').onclick = () => { fim(); G.toast('Cavalete por acabar.', 'info'); };
    G.pausa(true); MJ.classList.add('on'); novaZona(); draw(); loop();
  }
  addEventListener('keydown', (e) => { if (MJ.classList.contains('on') && (e.code === 'Space' || e.code === 'KeyE')) { e.preventDefault(); $('#bater').onpointerdown?.(e); } });

  // ---------- HUD da mini-escavadora ----------
  const MQ = $('#maq');
  const joy = { L: { x: 0, y: 0 }, R: { x: 0, y: 0 } };
  for (const [id, k] of [['#jsL', 'L'], ['#jsR', 'R']]) {
    const el = $(id), knob = el.querySelector('i');
    const mover = (e) => { const r = el.getBoundingClientRect(), mx = r.width / 2 - 20; let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; const l = Math.hypot(x, y); if (l > mx) { x *= mx / l; y *= mx / l; } knob.style.transform = `translate(${x}px,${y}px)`; joy[k].x = x / mx; joy[k].y = -y / mx; };
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); mover(e); });
    el.addEventListener('pointermove', (e) => { if (el.hasPointerCapture(e.pointerId)) mover(e); });
    const fim = () => { knob.style.transform = ''; joy[k].x = joy[k].y = 0; };
    el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
  }
  // teclado na máquina: WASD (esquerdo) e setas (direito)
  const tk = {}; addEventListener('keydown', e => { tk[e.code] = 1; }); addEventListener('keyup', e => { tk[e.code] = 0; });
  function lerJoy() {
    const L = { x: joy.L.x + (tk.KeyD ? 1 : 0) - (tk.KeyA ? 1 : 0), y: joy.L.y + (tk.KeyW ? 1 : 0) - (tk.KeyS ? 1 : 0) };
    const R = { x: joy.R.x + (tk.ArrowRight ? 1 : 0) - (tk.ArrowLeft ? 1 : 0), y: joy.R.y + (tk.ArrowUp ? 1 : 0) - (tk.ArrowDown ? 1 : 0) };
    const c = (v) => Math.max(-1, Math.min(1, Math.abs(v) < 0.12 ? 0 : v));
    return { L: { x: c(L.x), y: c(L.y) }, R: { x: c(R.x), y: c(R.y) } };
  }
  function maqModo(modo, lam, vista) {
    $('#mBraco').classList.toggle('on', modo === 'braco'); $('#mLag').classList.toggle('on', modo === 'lagartas');
    $('#jsR').style.display = modo === 'braco' ? '' : 'none';
    $('#jLt').textContent = modo === 'braco' ? 'braço: estender' : 'andar para a frente';
    $('#jLb').textContent = modo === 'braco' ? 'braço: recolher' : 'marcha-atrás';
    $('#jLl').textContent = modo === 'braco' ? 'rodar torre' : 'virar'; $('#jLr').textContent = modo === 'braco' ? 'rodar torre' : 'virar';
    $('#mLam').textContent = lam ? 'Lâmina: em baixo' : 'Lâmina: em cima'; $('#mLam').classList.toggle('on', lam);
    $('#mVista').textContent = vista === 'cabine' ? 'Vista: cabine' : 'Vista: exterior';
  }
  function maqHUD(on) {
    MQ.classList.toggle('on', on);
    for (const id of ['#tools', '#acoes', '#prompt', '#joyhint', '#mira', '#top']) $(id).style.visibility = on ? 'hidden' : '';
  }
  $('#mBraco').onclick = () => G.maqSet({ modo: 'braco' });
  $('#mLag').onclick = () => G.maqSet({ modo: 'lagartas' });
  $('#mLam').onclick = () => G.maqSet({ lam: 'toggle' });
  $('#mVista').onclick = () => G.maqSet({ vista: 'toggle' });
  $('#mSair').onclick = () => G.sairMaquina();
  $('#mManob').onclick = () => G.manobrador();
  $('#mAjuda').onclick = () => painel('Comandos da mini-escavadora (padrão ISO)', `<p>São os comandos das máquinas a sério em Portugal (padrão ISO). Aprende-os aqui e já não estranhas numa obra.</p>
<table class="t"><tr><th></th><th>Joystick esquerdo</th><th>Joystick direito</th></tr>
<tr><td>Para a frente</td><td>Estender o braço (afasta o balde)</td><td>Descer a lança</td></tr>
<tr><td>Para trás</td><td>Recolher o braço (puxa o balde)</td><td>Subir a lança</td></tr>
<tr><td>Esquerda / direita</td><td>Rodar a torre</td><td>Fechar o balde (cavar) / abrir (despejar)</td></tr></table>
<h3 class="cond" style="margin:14px 0 4px">Como se escava</h3>
<ol><li>Põe a máquina ao lado da vala, com as lagartas paralelas e afastadas do bordo.</li><li>Estende o braço e desce a lança até o balde entrar na terra.</li><li>Fecha o balde e recolhe o braço: o balde enche.</li><li>Sobe a lança, roda a torre para o monte de terras (círculo branco, fora da obra) e abre o balde.</li><li>Mede com a fita métrica: 0,80 m abaixo do terreno decapado.</li></ol>
<h3 class="cond" style="margin:14px 0 4px">Decapagem</h3><p>Em modo Lagartas, baixa a lâmina e anda para a frente e para trás por cima da zona da obra, em faixas, até tirares os 20 cm de terra vegetal.</p>
<p style="color:var(--mut);font-size:14px">No PC: WASD é o joystick esquerdo e as setas o direito.</p>`);

  // ---------- encarregado e avisos ----------
  const fila = [];
  const falaEl = $('#fala');
  function fala(txt) { fila.push(txt); if (falaEl.style.display !== 'block') proxFala(); }
  function proxFala() {
    if (!fila.length) { falaEl.style.display = 'none'; return; }
    falaEl.querySelector('.txt').textContent = fila.shift(); falaEl.style.display = 'block';
  }
  $('#falaOk').addEventListener('click', proxFala);
  function toast(txt, tipo = 'info') {
    const d = document.createElement('div'); d.className = tipo; d.textContent = txt; $('#toast').prepend(d);
    setTimeout(() => d.remove(), tipo === 'bad' ? 5200 : 3800);
    while ($('#toast').children.length > 4) $('#toast').lastChild.remove();
  }

  // ---------- modais ----------
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => fechar(b.closest('.modal'))));
  function abrir(id) { $(id).classList.add('on'); G.pausa(true); }
  function fechar(el) { el.classList.remove('on'); if (!document.querySelector('.modal.on')) G.pausa(false); if (el.onfechar) { const f = el.onfechar; el.onfechar = null; f(); } }

  // ---------- caderno ----------
  const TABS = [['tarefas', 'Tarefas'], ['projeto', 'Projeto'], ['fichas', 'Fichas técnicas'], ['glossario', 'Glossário'], ['registo', 'Registo']];
  let tabAtual = 'tarefas';
  $('#cTabs').innerHTML = TABS.map(([id, n]) => `<button data-t="${id}">${n}</button>`).join('');
  $('#cTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) tab(b.dataset.t); });
  function ficha(id) {
    const f = FICHAS[id];
    return `<div class="ficha"><h3>${f.t}</h3>${f.h}</div>`;
  }
  function tab(id, arg) {
    tabAtual = id; const st = G.st(), B = $('#cBody');
    $('#cTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === id));
    if (id === 'tarefas') {
      const F = FASES[st.fase];
      B.innerHTML = (F ? `<h3 class="cond" style="margin:0 0 6px;font-size:24px">${F.nome}</h3>` + F.tarefas.map(t => `<div class="task ${t.ok(st) ? 'done' : ''}"><div class="ck">${t.ok(st) ? '✓' : ''}</div><div class="tt">${esc(t.txt)}</div><button class="btn" data-ficha="${t.f}">Ficha</button></div>`).join('') : '<p>Fatia 1 concluída.</p>')
        + `<p style="color:var(--mut);font-size:14px;margin-top:14px">Podes fazer as tarefas pela ordem que quiseres, mas a ordem certa é a de cima. Se saltares algum passo, o fiscal apanha-o na vistoria.</p>`;
    } else if (id === 'projeto') {
      st.ajudas.planta = true; G.salvar();
      B.innerHTML = plantaSVG() + ficha('projeto');
    } else if (id === 'fichas') {
      if (arg) { B.innerHTML = `<button class="btn" data-t2="fichas" style="margin-bottom:10px">‹ Todas as fichas</button>` + ficha(arg); }
      else B.innerHTML = `<div class="flist">${Object.entries(FICHAS).map(([k, f]) => `<button data-ficha="${k}"><b>${f.t}</b></button>`).join('')}</div>`;
    } else if (id === 'glossario') {
      B.innerHTML = `<dl class="glos">${GLOSSARIO.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl>`;
    } else if (id === 'registo') {
      const gs = Object.entries(st.gastos || {}).sort((a, b) => b[1] - a[1]);
      const vs = Object.entries(st.vistorias);
      B.innerHTML = `<h3 class="cond" style="margin:0;font-size:22px">Despesas</h3><table class="t">${gs.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${euro(v)}</td></tr>`).join('')}<tr><th>Total gasto</th><th>${euro(st.gasto)}</th></tr></table>`
        + `<h3 class="cond" style="margin:18px 0 0;font-size:22px">Vistorias</h3>` + (vs.length ? `<table class="t">${vs.map(([k, v]) => `<tr><td>${k === 'terreno' ? 'Terreno' : 'Fundações'}</td><td>1.ª nota: <b>${v.nota}</b>/100</td><td>${v.corrigido ? 'corrigida' : ''}</td></tr>`).join('')}</table>` : '<p>Ainda nenhuma.</p>')
        + `<h3 class="cond" style="margin:18px 0 0;font-size:22px">Lições aprendidas</h3>` + (st.log.length ? `<ul>${st.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : '<p>Os erros apanhados nas vistorias aparecem aqui.</p>');
    }
    B.scrollTop = 0;
  }
  $('#cBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ficha]'); if (b) { tab('fichas', b.dataset.ficha); return; }
    const t = e.target.closest('[data-t2]'); if (t) tab(t.dataset.t2);
  });
  function abrirCaderno(t = 'tarefas', arg) { tab(t, arg); abrir('#mCaderno'); }
  $('#bCaderno').addEventListener('click', () => abrirCaderno());

  // ---------- painel genérico ----------
  const P = $('#mPainel');
  function painel(tit, html, onfechar) { $('#pTit').textContent = tit; $('#pBody').innerHTML = html; P.onfechar = onfechar || null; abrir('#mPainel'); return $('#pBody'); }
  const fecharPainel = () => fechar(P);

  // Implantação: medir e acertar estacas
  function pImplantacao() {
    const st = G.st(); let sel = 1;
    const body = painel('Implantação: medir e acertar', '', () => { G.sync(); G.salvar(); G.atualizar(); });
    const draw = () => {
      const q = medidas(st.estacas), ok = esquadriaOk(st.estacas);
      st.esquadriaOk = ok;
      const linha = (n, v, alvo) => { const d = (v - alvo) * 100; const bom = Math.abs(d) <= 1.05; return `<tr><td>${n}</td><td><b>${m(v, 3)} m</b></td><td>${m(alvo, 2)} m</td><td class="${bom ? 'okc' : 'bad'}">${bom ? 'OK' : (d > 0 ? '+' : '') + m(d, 1) + ' cm'}</td></tr>`; };
      const dd = (q.AC - q.BD) * 100, bomD = Math.abs(dd) <= 1.05;
      const k = 52, ox = 140, oy = 150;
      const pts = st.estacas.map(e => [ox + e.x * k, oy + e.z * k]);
      body.innerHTML = `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:16px;align-items:start">
<svg viewBox="0 0 280 300" style="background:#5c4128;border-radius:10px;width:100%">
${CANTOS.map(([x, z]) => `<rect x="${ox + x * k - 3}" y="${oy + z * k - 3}" width="6" height="6" fill="none" stroke="#f2b705" stroke-dasharray="2 2"/>`).join('')}
<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="#ff3b7a" stroke-width="2"/>
<line x1="${pts[0][0]}" y1="${pts[0][1]}" x2="${pts[2][0]}" y2="${pts[2][1]}" stroke="#fff" stroke-dasharray="4 3"/><line x1="${pts[1][0]}" y1="${pts[1][1]}" x2="${pts[3][0]}" y2="${pts[3][1]}" stroke="#fff" stroke-dasharray="4 3"/>
${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === sel ? 9 : 6}" fill="${i === 0 ? '#aaa' : i === sel ? '#f2b705' : '#fff'}"/><text x="${p[0] + (i === 1 || i === 2 ? 12 : -22)}" y="${p[1] + (i < 2 ? -8 : 18)}" fill="#fff" font-weight="700">${'ABCD'[i]}</text>`).join('')}
</svg>
<div>
<table class="t">${linha('A–B', q.AB, 3.9)}${linha('B–C', q.BC, 4.9)}${linha('C–D', q.CD, 3.9)}${linha('D–A', q.DA, 4.9)}
<tr><td>Diagonais</td><td><b>${m(q.AC, 3)} / ${m(q.BD, 3)}</b></td><td>iguais</td><td class="${bomD ? 'okc' : 'bad'}">${bomD ? 'OK' : 'dif. ' + m(Math.abs(dd), 1) + ' cm'}</td></tr></table>
<p style="margin:10px 0 6px">${ok ? '<b class="okc">Implantação em esquadria!</b> Agora monta os cavaletes com o martelo.' : 'A estaca A é a referência (fixa). Escolhe uma estaca e acerta-a 1 cm de cada vez.'}</p>
<div class="row" style="margin-bottom:8px">${[1, 2, 3].map(i => `<button class="btn ${i === sel ? 'y' : ''}" data-sel="${i}">Estaca ${'ABCD'[i]}</button>`).join('')}</div>
<div style="display:grid;grid-template-columns:repeat(3,56px);gap:6px">
<span></span><button class="btn" data-mv="0,-1">▲</button><span></span>
<button class="btn" data-mv="-1,0">◀</button><span style="display:grid;place-items:center;font-size:12px;color:var(--mut)">1 cm</span><button class="btn" data-mv="1,0">▶</button>
<span></span><button class="btn" data-mv="0,1">▼</button><span></span></div>
<button class="btn" data-ficha="implantacao" style="margin-top:10px">Como se faz? (ficha)</button>
</div></div>`;
    };
    body.onclick = (e) => {
      const s = e.target.closest('[data-sel]'); if (s) { sel = +s.dataset.sel; draw(); return; }
      const mv = e.target.closest('[data-mv]');
      if (mv) { const [dx, dz] = mv.dataset.mv.split(',').map(Number); const p = st.estacas[sel]; p.x = +(p.x + dx * 0.01).toFixed(2); p.z = +(p.z + dz * 0.01).toFixed(2); G.horas(0.05); G.som('clique'); draw(); G.atualizar(); return; }
      if (e.target.closest('[data-ficha]')) { fecharPainel(); abrirCaderno('fichas', 'implantacao'); }
    };
    draw();
  }

  // Escolha do kit de armadura
  function pKit({ el }) {
    const kits = KITS[el.tipo];
    const body = painel(`Armadura · ${el.id}`, `<p>Que armadura pede o projeto para ${el.tipo === 'sapata' ? 'esta sapata' : 'esta viga de fundação'}?</p>
${kits.map(k => `<button class="opt" data-k="${k.id}"><b>${k.nome}</b><br>${k.desc} <span style="color:var(--mut)">(≈ ${m(k.kg, 1)} kg · ${euro(k.kg * PRECO.acoKg)})</span></button>`).join('')}
<button class="btn" data-planta>Ver a planta de fundações</button>`);
    body.onclick = (e) => {
      const b = e.target.closest('[data-k]');
      if (b) { G.obra.colocarKit(el, b.dataset.k); G.som('aco'); fecharPainel(); G.sync(); G.salvar(); G.atualizar(); G.toast(`Armadura pousada em ${el.id}. Agora ata-a nos 4 pontos amarelos com o alicate.`, 'info'); return; }
      if (e.target.closest('[data-planta]')) { fecharPainel(); abrirCaderno('projeto'); }
    };
  }

  // Encomenda do betão
  function pEncomenda() {
    const st = G.st(); let v = 2.0; let ajuda = false;
    const body = painel('Central de betão', '');
    const draw = () => {
      const custo = v * PRECO.betaoM3 + PRECO.deslocacaoAutobetoneira;
      body.innerHTML = `<p>"Central de betão, bom dia! Qual é o betão e quantos metros cúbicos?"</p>
<p><b>Betão:</b> C25/30 XC2 (P) Cl 0,4 Dmáx 22 S3 · ${euro(PRECO.betaoM3)}/m³ + ${euro(PRECO.deslocacaoAutobetoneira)} de deslocação</p>
${st.betao.entregas ? `<p class="bad">Já vieram ${st.betao.entregas} autobetoneira(s). No tambor ainda há ${m(st.betao.restante, 2)} m³.</p>` : ''}
<div class="step"><button data-d="-0.5">−½</button><button data-d="-0.1">−</button><output>${m(v, 1)} m³</output><button data-d="0.1">+</button><button data-d="0.5">+½</button></div>
<p>Total: <b>${euro(custo)}</b></p>
<div class="row"><button class="btn y" data-ok>Encomendar ${m(v, 1)} m³</button><button class="btn" data-aj>${ajuda ? 'Esconder' : 'Ajuda a calcular'}</button></div>
${ajuda ? `<div class="ficha" style="margin-top:12px">${FICHAS.encomenda.h}</div>` : `<p style="color:var(--mut);font-size:14px;margin-top:10px">Dica: volume = comprimento × largura × altura. As medidas estão na planta de fundações (Caderno › Projeto).</p>`}`;
    };
    body.onclick = (e) => {
      const d = e.target.closest('[data-d]'); if (d) { v = Math.max(0.5, Math.min(8, +(v + +d.dataset.d).toFixed(1))); G.som('clique'); draw(); return; }
      if (e.target.closest('[data-aj]')) { ajuda = !ajuda; draw(); return; }
      if (e.target.closest('[data-ok]')) {
        const tarde = st.hora > 13.5 && !st.betao.camiao;
        if (tarde) { G.terminarDia(true); G.toast('Já era tarde: a central entrega amanhã de manhã.', 'info'); }
        st.betao.encomendado += v; st.betao.restante += v; st.betao.camiao = true; st.betao.entregas++;
        G.gastar(v * PRECO.betaoM3 + PRECO.deslocacaoAutobetoneira, 'Betão pronto C25/30'); G.horas(tarde ? 0.5 : 1.5);
        fecharPainel(); G.sync(); G.salvar(); G.atualizar();
        G.fala(`A autobetoneira chegou com ${m(v, 1)} m³. Agora tens de trabalhar depressa: betona com a Calha e vibra logo cada elemento antes de o betão fazer presa. O camião vai-se embora no fim do dia.`);
      }
    };
    draw();
  }

  // Vistoria
  function pVistoria() {
    const st = G.st(), F = FASES[st.fase];
    const motivo = F.podeVistoria(st);
    if (motivo) { G.toast(motivo, 'bad'); G.som('erro'); return; }
    const { res, nota } = avaliar(st, st.fase);
    const primeira = !st.vistorias[F.id];
    if (primeira) { st.vistorias[F.id] = { nota }; res.filter(r => r.r < 2).forEach(r => st.log.push(`${F.nome.split('·')[1].trim()}: ${r.it.n}. ${r.txt}`)); G.salvar(); }
    const body = painel(`Vistoria · ${F.nome}`, `<p>O fiscal percorre a obra com a planta na mão…</p><div id="vl"></div><div id="vf"></div>`, () => G.olhar(null));
    const vl = body.querySelector('#vl'), vf = body.querySelector('#vf');
    let i = 0;
    const passo = () => {
      if (!P.classList.contains('on')) return;
      if (i < res.length) {
        const r = res[i++]; G.olhar(r.it.foco); G.som(r.r === 2 ? 'clique' : 'erro');
        vl.insertAdjacentHTML('beforeend', `<div class="vi ${r.r === 2 ? 'ok' : 'no'}"><div class="s">${r.r === 2 ? '✓' : r.r === 1 ? '½' : '✕'}</div><div class="d"><b>${esc(r.it.n)}</b> <span style="color:var(--mut)">${r.pts}/${r.it.w}</span><p>${esc(r.txt)}</p>${r.r < 2 && r.it.fix ? `<div class="fix">Correção: ${esc(r.it.fix.t)} · ${euro(custoFix(r.it.fix, st))} · ${r.it.fix.d} dia(s)</div>` : ''}${r.r < 2 ? `<button class="btn" data-ficha="${r.it.f}" style="margin-top:6px">Porquê? (ficha)</button>` : ''}</div></div>`);
        vl.lastElementChild.scrollIntoView({ block: 'nearest' });
        setTimeout(passo, 900);
      } else final();
    };
    const final = () => {
      const falhas = res.filter(r => r.r < 2 && r.it.fix);
      const total = falhas.reduce((s, r) => s + custoFix(r.it.fix, st), 0), dias = falhas.reduce((s, r) => s + r.it.fix.d, 0);
      const passa = nota >= 70;
      vf.innerHTML = `<div class="row" style="justify-content:space-between;margin-top:10px"><div><div class="nota">${nota}<span style="font-size:28px">/100</span></div><div>${passa ? '<b class="okc">Aprovado</b>' : '<b class="bad">Reprovado: mínimo 70</b>'}${primeira ? '' : ' · nova vistoria após correções'}</div></div>
<div class="row">${falhas.length ? `<button class="btn ${passa ? '' : 'y'}" data-fix>Corrigir tudo (${euro(total)} · ${dias} dia(s))</button>` : ''}${passa ? `<button class="btn y" data-av>${st.fase === FASES.length - 1 ? 'Concluir fatia 1' : 'Avançar para a fase seguinte'}</button>` : ''}</div></div>
${passa && falhas.length ? '<p style="color:var(--mut);font-size:14px">Podes avançar, mas os problemas ficam na obra. Numa obra real, corrigias agora.</p>' : ''}`;
      vf.scrollIntoView({ block: 'nearest' });
    };
    body.onclick = (e) => {
      const fb = e.target.closest('[data-ficha]'); if (fb) { fecharPainel(); abrirCaderno('fichas', fb.dataset.ficha); return; }
      if (e.target.closest('[data-fix]')) {
        res.filter(r => r.r < 2 && r.it.fix).forEach(r => { G.gastar(custoFix(r.it.fix, st), 'Correções'); G.horas(r.it.fix.d * 10); r.it.fix.run(st); });
        st.vistorias[F.id].corrigido = true; G.sync(); G.salvar(); G.atualizar(); fecharPainel(); setTimeout(pVistoria, 150); return;
      }
      if (e.target.closest('[data-av]')) { fecharPainel(); G.avancarFase(); }
    };
    setTimeout(passo, 600);
  }

  function pFim() {
    const st = G.st(), vs = st.vistorias;
    const media = Math.round(((vs.terreno?.nota || 0) + (vs.fundacoes?.nota || 0)) / 2);
    painel('Fundações feitas!', `<p class="nota">${media}<span style="font-size:28px">/100</span></p>
<p>Nota média das vistorias (1.ª tentativa): terreno <b>${vs.terreno?.nota ?? '—'}</b>, fundações <b>${vs.fundacoes?.nota ?? '—'}</b>.</p>
<p>Gastaste <b>${euro(st.gasto)}</b> em ${st.dia} dias de obra. ${st.log.length ? `Aprendeste com ${st.log.length} erro(s): estão no Caderno › Registo.` : 'Sem erros na vistoria. Trabalho de profissional!'}</p>
<p>A obra fica parada aqui, com os arranques à espera dos pilares. Na próxima fatia vêm a <b>estrutura</b> (pilares, vigas e laje) e a <b>alvenaria</b> de tijolo.</p>
<div class="row"><button class="btn y" data-close2>Ver a obra</button></div>`).onclick = (e) => { if (e.target.closest('[data-close2]')) fecharPainel(); };
  }

  function pMenu() {
    const body = painel('Menu', `<div class="row" style="margin-bottom:14px"><button class="btn" data-som>${G.somLigado() ? 'Som: ligado' : 'Som: desligado'}</button><button class="btn" data-fs>Ecrã inteiro</button></div>
<h3 class="cond" style="margin:0 0 6px">Controlos</h3>
<ul><li><b>Andar:</b> arrasta o dedo na metade esquerda do ecrã (joystick). No PC: WASD.</li>
<li><b>Olhar:</b> arrasta na metade direita. No PC: arrasta o rato.</li>
<li><b>Usar:</b> escolhe a ferramenta na barra de baixo e toca no objeto, ou aponta a mira e carrega em USAR. No PC: E.</li>
<li><b>Manter premido:</b> cortar, pintar a cal, limpar à pá, despejar o carrinho, betonar, vibrar e regar fazem-se com o dedo (ou o USAR, ou E) premido.</li>
<li><b>Mini-escavadora:</b> toca nela com as Mãos para subir. Tem dois joysticks (padrão ISO) e o botão Comandos explica tudo.</li>
<li><b>Ajudante:</b> depois de fazeres uma tarefa tu mesmo, podes pagar a um ajudante para fazer as restantes iguais. No PC: R.</li></ul>
<p style="color:var(--mut);font-size:14px">O progresso fica guardado neste dispositivo. Os preços são indicativos (Portugal, 2026).</p>
<div id="rz"><button class="btn" data-rz>Recomeçar a obra do zero…</button></div>`);
    body.onclick = (e) => {
      if (e.target.closest('[data-som]')) { G.setSom(!G.somLigado()); e.target.closest('[data-som]').textContent = G.somLigado() ? 'Som: ligado' : 'Som: desligado'; }
      if (e.target.closest('[data-fs]')) G.ecraInteiro();
      if (e.target.closest('[data-rz]')) body.querySelector('#rz').innerHTML = '<p>Perdes todo o progresso. Tens a certeza?</p><div class="row"><button class="btn" style="background:#8a2a20" data-rz2>Sim, recomeçar</button><button class="btn" data-nao>Não</button></div>';
      if (e.target.closest('[data-nao]')) body.querySelector('#rz').innerHTML = '<button class="btn" data-rz>Recomeçar a obra do zero…</button>';
      if (e.target.closest('[data-rz2]')) { fecharPainel(); G.recomecar(); }
    };
  }

  $('#bVistoria').addEventListener('click', () => { if (G.st().fim) pFim(); else pVistoria(); });
  $('#bMenu').addEventListener('click', pMenu);
  $('#bDia').addEventListener('click', () => G.terminarDia(false));

  const paineis = { implantacao: pImplantacao, kit: pKit, encomenda: pEncomenda, vistoria: pVistoria, fim: pFim };
  return { marcarFerramenta, hud, prompt, fala, toast, abrirCaderno, painel: (k, a) => paineis[k](a || {}), minijogo, maqHUD, maqModo, lerJoy, maqInfo: (t) => { $('#mInfo').textContent = t; } };
}
