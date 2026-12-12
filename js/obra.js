// Lógica da obra: ferramentas, fases, tarefas, ações manuais (tocar / manter premido) e vistorias.
import {
  ELEMENTOS, EL, CANTOS, LADO_X, LADO_Z, COTA_DECAP, KITS, PRECO, CARRINHO_M3, CELS, CONTORNO, GC,
  volLimp, volNecessario, VOL_TOTAL, profElem, decapFrac, foraMarcacao, limpoFrac, calFrac, elementoEm, pontos,
  CELS_ZONA, celX, celZ, cel, m, euro,
} from './state.js';

export const FERRAMENTAS = [
  ['mao', 'Mãos'], ['rocadora', 'Roçadora'], ['carrinho', 'Carrinho de mão'], ['pa', 'Pá'],
  ['estacas', 'Estacas e maceta'], ['fita', 'Fita métrica'], ['martelo', 'Martelo e pregos'], ['cal', 'Cal (marcação)'],
  ['armador', 'Alicate de armador'], ['espacadores', 'Espaçadores'], ['calha', 'Calha do betão'], ['vibrador', 'Vibrador'],
  ['mangueira', 'Mangueira'], ['rebarbadora', 'Rebarbadora'],
].map(([id, nome]) => ({ id, nome }));
export const NOME_F = Object.fromEntries(FERRAMENTAS.map(f => [f.id, f.nome]));

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function medidas(est) { const [A, B, C, D] = est; return { AB: dist(A, B), BC: dist(B, C), CD: dist(C, D), DA: dist(D, A), AC: dist(A, C), BD: dist(B, D) }; }
export function esquadriaOk(est) {
  if (!est.every(Boolean)) return false;
  const q = medidas(est), t = 0.0105;
  return Math.abs(q.AB - LADO_X) <= t && Math.abs(q.CD - LADO_X) <= t && Math.abs(q.BC - LADO_Z) <= t && Math.abs(q.DA - LADO_Z) <= t && Math.abs(q.AC - q.BD) <= t;
}
const todos = (a, n) => Array.isArray(a) && a.length === n && a.every(Boolean);
export const betonado = (st, e) => (st.enche[e.id] || 0) >= volNecessario(st, e) * 0.97;
const limpezaOk = (st, e) => (st.limp[e.id] || 0) >= volLimp(e) * 0.9;
const cotaOk = (st, e) => profElem(st, e).curtas <= 0.08;

export const FASES = [
  {
    id: 'terreno', nome: 'Fase 1 · Preparação do terreno',
    tarefas: [
      { txt: 'Vestir o EPI (armário no contentor)', f: 'epi', ok: s => s.epi },
      { txt: 'Cortar os arbustos com a roçadora (manter premido)', f: 'limpeza', ok: s => s.arbustos.every(v => !v) },
      { txt: 'Levar as pedras ao contentor de entulho (carrinho de mão)', f: 'limpeza', ok: s => s.pedras.every(v => !v) },
      { txt: 'Decapar com a lâmina da mini-escavadora', f: 'decapagem', ok: s => decapFrac(s) >= 0.95 },
      { txt: 'Pôr e cravar as estacas nos 4 cantos (maceta)', f: 'implantacao', ok: s => s.estacas.every(e => e && e.golpes >= 3) },
      { txt: 'Conferir medidas e esquadria com a fita métrica', f: 'implantacao', ok: s => s.esquadriaOk },
      { txt: 'Pregar os 4 cavaletes (martelo)', f: 'cavaletes', ok: s => s.cavaletes.every(Boolean) },
      { txt: 'Esticar os fios nos cavaletes (mãos)', f: 'cavaletes', ok: s => s.fios },
      { txt: 'Marcar o contorno das escavações com cal', f: 'marcacao', ok: s => ELEMENTOS.every(e => calFrac(s, e) >= 0.9) },
      { txt: 'Escavar com a mini-escavadora até 0,80 m (abaixo do decapado)', f: 'escavacao', ok: s => ELEMENTOS.every(e => cotaOk(s, e)) },
      { txt: 'Limpar a terra solta do fundo com a pá', f: 'fundo', ok: s => ELEMENTOS.every(e => limpoFrac(s, e) >= 0.9) },
      { txt: 'Pedir a vistoria ao fiscal', f: 'vistoria', ok: s => !!s.vistorias.terreno },
    ],
    podeVistoria: s => ELEMENTOS.every(e => profElem(s, e).med > 0.5) ? null : 'O fiscal só vem quando as escavações estiverem todas abertas.',
    itens: [
      { n: 'Limpeza do terreno', w: 10, f: 'limpeza', foco: [0, 0, 0], ver: s => [s.arbustos.every(v => !v) && s.pedras.every(v => !v) ? 2 : 0, 'Sem vegetação nem pedras na zona da construção.'] },
      {
        n: 'Decapagem da terra vegetal', w: 10, f: 'decapagem', foco: [0, -0.2, 0],
        ver: s => { const f = decapFrac(s); return f >= 0.95 ? [2, 'Terra vegetal removida (0,20 m) em toda a zona.'] : [0, `Só ${Math.round(f * 100)} % da zona foi decapada. Ficou terra vegetal por baixo da construção.`]; },
        fix: { t: 'Acabar a decapagem', c: 120, d: 0.5, run: s => { for (const n of CELS_ZONA) if (s.cav[n] < 20) s.cav[n] = 20; } },
      },
      {
        n: 'Implantação e esquadria', w: 15, f: 'implantacao', foco: [1.95, -0.2, 2.45],
        ver: s => s.marcadoComErro ? [0, 'A marcação foi feita sem conferir a esquadria. As diagonais não batem certo e as escavações ficaram desviadas uns centímetros.'] : [2, 'Medidas 3,90 × 4,90 m e diagonais iguais. A casa está em esquadria.'],
        fix: { t: 'Topógrafo corrige a implantação e acerta as escavações', c: 380, d: 1, run: s => { s.marcadoComErro = false; s.esquadriaOk = true; } },
      },
      {
        n: 'Referências preservadas (cavaletes)', w: 10, f: 'cavaletes', foco: [3.15, 0.6, 3.65],
        ver: s => s.cavaletesAntesEscavar ? [2, 'Cavaletes e fios montados antes de escavar. Os alinhamentos não se perderam.'] : [0, 'Escavaste sem cavaletes nem fios: as estacas foram-se com a terra e perdeu-se a referência dos alinhamentos.'],
        fix: { t: 'Refazer a implantação e os cavaletes com as valas abertas', c: 220, d: 1, run: s => { s.cavaletes = [1, 1, 1, 1]; s.fios = true; s.cavaletesAntesEscavar = true; } },
      },
      {
        n: 'Cota de fundação', w: 25, f: 'escavacao', foco: [-1.8, -1, -2.3],
        ver: s => {
          const curtos = ELEMENTOS.filter(e => !cotaOk(s, e)).map(e => e.id);
          if (curtos.length) return [0, `Escavações pouco fundas em ${curtos.join(', ')}. O projeto pede 0,80 m abaixo do decapado, até ao terreno firme.`];
          const fundos = ELEMENTOS.filter(e => profElem(s, e).med > 1.08).map(e => e.id);
          if (fundos.length) return [1, `Escavaste de mais em ${fundos.join(', ')}. É seguro, mas vai ser preciso mais betão.`];
          return [2, 'Todas as escavações à cota de 0,80 m abaixo do decapado, em terreno firme.'];
        },
        fix: { t: 'Acertar a cota (aprofundar ou encher o excesso com betão pobre)', c: 160, d: 1, run: s => { ELEMENTOS.forEach(e => CELS[e.id].forEach(n => { s.cav[n] = 100; })); } },
      },
      {
        n: 'Escavação dentro da marcação', w: 10, f: 'escavacao', foco: [0, -0.4, 0],
        ver: s => { const v = foraMarcacao(s); return v <= 0.06 ? [2, 'Escavações certinhas pela marcação a cal.'] : v <= 0.3 ? [1, `Escavaste ${m(v)} m³ fora da marcação. Mais terra para tirar e voltar a pôr.`] : [0, `Escavaste ${m(v)} m³ fora da marcação. É preciso encher e compactar essas zonas.`]; },
        fix: { t: 'Encher e compactar as zonas escavadas a mais', c: s => Math.round(80 + foraMarcacao(s) * 120), d: 1, run: s => { for (const n of CELS_ZONA) if (s.cav[n] > 20 && !elementoEm(celX(n), celZ(n), 0.06)) { s.cav[n] = 20; s.solta[n] = 0; } } },
      },
      {
        n: 'Fundo das escavações limpo', w: 10, f: 'fundo', foco: [1.8, -1, 0],
        ver: s => ELEMENTOS.every(e => limpoFrac(s, e) >= 0.9) ? [2, 'Fundo limpo de terra solta e regularizado.'] : [0, 'Ficou terra solta no fundo. Debaixo da fundação, abate com o peso.'],
        fix: { t: 'Limpar o fundo à pá', c: 40, d: 0.5, run: s => { ELEMENTOS.forEach(e => CELS[e.id].forEach(n => { s.solta[n] = 0; })); } },
      },
      { n: 'Estaleiro organizado (terras)', w: 10, f: 'escavacao', foco: [5.6, 0.5, 1.5], ver: s => s.dentroDespejo ? [1, 'Despejaste terra de volta para dentro da obra. As terras vão para o monte, longe do bordo das valas (≥ 0,60 m).'] : [2, 'Terras no monte, longe das valas. EPI em uso.'] },
    ],
  },
  {
    id: 'fundacoes', nome: 'Fase 2 · Fundações',
    tarefas: [
      { txt: 'Ler a planta de fundações (Caderno › Projeto)', f: 'projeto', ok: s => !!s.ajudas.planta },
      { txt: 'Betão de limpeza: encher o carrinho na betoneira e despejar', f: 'betaoLimpeza', ok: s => ELEMENTOS.every(e => limpezaOk(s, e)) },
      { txt: 'Escolher as armaduras pela planta (alicate de armador)', f: 'armaduras', ok: s => ELEMENTOS.every(e => s.arm[e.id]) },
      { txt: 'Atar as armaduras nos pontos amarelos', f: 'armaduras', ok: s => ELEMENTOS.every(e => todos(s.atar[e.id], 4)) },
      { txt: 'Pôr os espaçadores debaixo das armaduras', f: 'espacadores', ok: s => ELEMENTOS.every(e => todos(s.espac[e.id], pontos(e, 'espac').length)) },
      { txt: 'Colocar os arranques dos pilares nas sapatas', f: 'arranques', ok: s => ELEMENTOS.filter(e => e.tipo === 'sapata').every(e => todos(s.esperas[e.id], 4)) },
      { txt: 'Encomendar o betão (telefone no contentor)', f: 'encomenda', ok: s => s.betao.entregas > 0 },
      { txt: 'Betonar com a calha até ao topo (manter premido)', f: 'betonagem', ok: s => ELEMENTOS.every(e => betonado(s, e)) },
      { txt: 'Vibrar o betão logo a seguir, ponto a ponto', f: 'vibracao', ok: s => ELEMENTOS.every(e => todos(s.vib[e.id], pontos(e, 'vib').length)) },
      { txt: 'Curar o betão: regar todos os dias, 7 dias', f: 'cura', ok: s => s.diasCura >= 7 },
      { txt: 'Pedir a vistoria ao fiscal', f: 'vistoria', ok: s => !!s.vistorias.fundacoes },
    ],
    podeVistoria: s => ELEMENTOS.every(e => (s.enche[e.id] || 0) > 0.01) ? null : 'O fiscal só vem quando todos os elementos estiverem betonados.',
    itens: [
      {
        n: 'Betão de limpeza', w: 15, f: 'betaoLimpeza', foco: [-1.8, -0.9, 2.3],
        ver: s => { const f = ELEMENTOS.filter(e => !limpezaOk(s, e)).map(e => e.id); return f.length ? [0, `Betão de limpeza em falta ou insuficiente em ${f.join(', ')}: o betão estrutural ficou em contacto com a terra.`] : s.limpezaSemLimparFundo ? [1, 'Betão de limpeza deitado sobre terra solta nalgumas escavações.'] : [2, 'Camada de 10 cm de betão de limpeza em todas as escavações.']; },
        fix: { t: 'Demolir e refazer os elementos sem limpeza (com parecer do engenheiro)', c: s => 60 + ELEMENTOS.filter(e => !limpezaOk(s, e)).length * 320, d: 2, run: s => { ELEMENTOS.forEach(e => { s.limp[e.id] = volLimp(e); }); s.limpezaSemLimparFundo = false; } },
      },
      {
        n: 'Armaduras conforme projeto', w: 15, f: 'armaduras', foco: [1.8, -0.9, -2.3],
        ver: s => {
          const sem = ELEMENTOS.filter(e => !s.arm[e.id]).map(e => e.id);
          const errado = ELEMENTOS.filter(e => s.arm[e.id] && !KITS[e.tipo].find(k => k.id === s.arm[e.id]).certo).map(e => e.id);
          const solta = ELEMENTOS.filter(e => s.arm[e.id] && !todos(s.atar[e.id], 4)).map(e => e.id);
          if (sem.length) return [0, `ELEMENTOS SEM ARMADURA: ${sem.join(', ')}. É betão simples onde o projeto pede betão armado, um risco estrutural grave.`];
          if (errado.length) return [0, `Armadura diferente do projeto em ${errado.join(', ')}. Menos aço é inseguro, mais aço é desperdício.`];
          if (solta.length) return [1, `Armadura mal atada em ${solta.join(', ')}: os varões mexeram-se durante a betonagem.`];
          return [2, 'Sapatas com malha Ø12//0,15 e vigas com 4Ø12 + estribos Ø6//0,15, bem atadas.'];
        },
        fix: { t: 'Demolir e refazer os elementos com a armadura certa', c: s => Math.max(150, ELEMENTOS.filter(e => !s.arm[e.id] || !KITS[e.tipo].find(k => k.id === s.arm[e.id]).certo).length * 450), d: 3, run: s => { ELEMENTOS.forEach(e => { s.arm[e.id] = KITS[e.tipo].find(k => k.certo).id; s.atar[e.id] = [1, 1, 1, 1]; }); } },
      },
      {
        n: 'Recobrimento (espaçadores)', w: 10, f: 'espacadores', foco: [0, -0.9, 2.3],
        ver: s => { const f = ELEMENTOS.filter(e => !todos(s.espac[e.id], pontos(e, 'espac').length)).map(e => e.id); return f.length ? [0, `Espaçadores em falta em ${f.join(', ')}: os varões ficaram encostados ao fundo e vão enferrujar.`] : [2, 'Armaduras assentes em espaçadores, com recobrimento de 5 cm.']; },
        fix: { t: 'Carotes de inspeção + proteção anticorrosiva', c: s => ELEMENTOS.filter(e => !todos(s.espac[e.id], pontos(e, 'espac').length)).length * 140, d: 1, run: s => { ELEMENTOS.forEach(e => { s.espac[e.id] = pontos(e, 'espac').map(() => 1); }); } },
      },
      {
        n: 'Arranques dos pilares', w: 10, f: 'arranques', foco: [-1.8, 0.2, -2.3],
        ver: s => { const f = ELEMENTOS.filter(e => e.tipo === 'sapata' && !todos(s.esperas[e.id], 4)).map(e => e.id); return f.length ? [0, `Faltam arranques em ${f.join(', ')}. Os pilares não têm onde amarrar.`] : [2, '4Ø12 de arranque em cada sapata, prontos para o pilar.']; },
        fix: { t: 'Furar e selar arranques com resina epóxi (buchas químicas)', c: s => ELEMENTOS.filter(e => e.tipo === 'sapata' && !todos(s.esperas[e.id], 4)).length * 160, d: 1, run: s => { ELEMENTOS.forEach(e => { if (e.tipo === 'sapata') s.esperas[e.id] = [1, 1, 1, 1]; }); } },
      },
      {
        n: 'Elementos cheios até à cota', w: 10, f: 'betonagem', foco: [0, -0.5, -2.3],
        ver: s => { const f = ELEMENTOS.filter(e => !betonado(s, e)).map(e => e.id); return f.length ? [0, `${f.join(', ')} ficaram abaixo da cota de projeto. Falta betão.`] : [2, 'Sapatas e vigas cheias até à cota de projeto (−0,50 m).']; },
        fix: { t: 'Completar com betão novo (junta tratada com ponte de aderência)', c: s => 90 + ELEMENTOS.filter(e => !betonado(s, e)).length * 70, d: 1, run: s => { ELEMENTOS.forEach(e => { s.enche[e.id] = Math.max(s.enche[e.id] || 0, volNecessario(s, e)); }); } },
      },
      {
        n: 'Encomenda do betão', w: 10, f: 'encomenda', foco: [0, 1.5, -9],
        ver: s => {
          if (s.betao.entregas > 1 || s.betao.falta) return [0, `O betão não chegou${s.betao.entregas > 1 ? ` e foram precisas ${s.betao.entregas} autobetoneiras` : ''}. Ficou uma junta de betonagem não prevista.`];
          const sobra = s.betao.desperdicio + s.betao.restante;
          if (sobra > 0.45) return [1, `Desperdiçaste ${m(sobra, 1)} m³ de betão (≈ ${euro(sobra * PRECO.betaoM3)}). A margem recomendada é de 5 a 10 %.`];
          return [2, `Quantidade bem calculada (${m(s.betao.encomendado, 1)} m³ para ${m(VOL_TOTAL, 2)} m³ de volume teórico).`];
        },
      },
      {
        n: 'Vibração', w: 15, f: 'vibracao', foco: [1.8, -0.7, 0],
        ver: s => { const f = ELEMENTOS.filter(e => !todos(s.vib[e.id], pontos(e, 'vib').length)).map(e => e.id); return f.length ? [0, `Betão mal vibrado em ${f.join(', ')}: ficaram chochos (ninhos de brita) com o aço à vista.`] : [2, 'Betão bem vibrado, compacto e sem vazios.']; },
        fix: { t: 'Picar e reparar os chochos com argamassa de reparação', c: s => ELEMENTOS.filter(e => !todos(s.vib[e.id], pontos(e, 'vib').length)).length * 120, d: 1, run: s => { ELEMENTOS.forEach(e => { s.vib[e.id] = pontos(e, 'vib').map(() => 1); }); } },
      },
      {
        n: 'Cura do betão', w: 15, f: 'cura', foco: [0, -0.7, -2.3],
        ver: s => s.diasCura >= 7 ? [2, 'Betão mantido húmido durante 7 dias.'] : s.diasCura >= 3 ? [1, `Só ${s.diasCura} dias de cura completa. Apareceram fissuras de retração à superfície.`] : [0, `Cura insuficiente (${s.diasCura} dias). O betão fissurou e perdeu resistência à superfície.`],
        fix: { t: 'Selagem de fissuras e acompanhamento', c: 150, d: 1, run: s => { s.diasCura = 7; } },
      },
    ],
  },
];

// --------------------- Ações ---------------------
// Cada ação: { t, a, ok, tipo: 'tap' | 'hold', run?(), tick?(dt, hit) → true quando acaba, ajudante?: { txt, run } }
export function criarObra(G) {
  const S = () => G.st();
  const no = (t, a) => ({ t, a, ok: false });
  const MSG = {
    rebarbadora: 'A rebarbadora corta metal, pedra e tijolo. Aqui não serve (e exige óculos e protetores auriculares).',
    mao: 'Só com as mãos não dá. Escolhe a ferramenta certa.',
  };
  const naoServe = (t, f) => no(t, MSG[f] || `${NOME_F[f]} não serve para isto.`);
  const ajud = (txt, horas, run) => ({ txt: `${txt} · ajudante ${euro(horas * PRECO.ajudanteHora)}`, run: () => { G.gastar(horas * PRECO.ajudanteHora, 'Mão de obra (ajudante)'); G.horas(horas * 0.5); run(); } });

  function acao(hit, f) {
    const st = S(), fase = st.fim ? null : FASES[st.fase].id;
    if (!hit) return null;
    const alvo = hit.alvo;
    if (st.fim) return no('Obra parada', 'A fatia 1 acabou. As próximas fases chegam na próxima versão.');
    if (alvo.k === 'epi') {
      if (f !== 'mao') return no('Armário de EPI', 'Usa as Mãos para vestir o EPI.');
      if (st.epi) return no('Armário de EPI', 'Já tens o EPI vestido.');
      return { t: 'Armário de EPI', a: 'Vestir capacete, botas S3, colete, luvas e óculos', ok: true, tipo: 'tap', run: () => {
        st.epi = true; G.gastar(PRECO.epi, 'EPI'); G.som('ok');
        G.fala('Assim sim! Repara nas luvas. Primeiro a limpeza: escolhe a roçadora e mantém premido o botão (ou o dedo no arbusto) até o cortares. As pedras vão no carrinho de mão para o contentor vermelho do entulho.');
      } };
    }
    if (alvo.k === 'telefone') {
      if (f !== 'mao') return no('Telefone da obra', 'Usa as Mãos para telefonar.');
      if (fase !== 'fundacoes') return no('Telefone da obra', 'Ainda não há nada para encomendar. Na fase de fundações vais ligar para a central de betão.');
      return { t: 'Telefone da obra', a: 'Ligar para a central de betão', ok: true, tipo: 'tap', run: () => { G.som('telefone'); G.painel('encomenda'); } };
    }
    if (alvo.k === 'camiao') return no('Autobetoneira', `Tem ${m(st.betao.restante, 2)} m³ no tambor. Pega na Calha e aponta para a escavação.`);
    if (!st.epi) return no('Alto!', 'Sem EPI não trabalhas na obra. Vai ao armário de EPI no contentor e usa as Mãos.');
    if (alvo.k === 'escavadora') {
      if (f !== 'mao') return no('Mini-escavadora', 'Usa as Mãos para subir para a cabine.');
      return { t: 'Mini-escavadora', a: 'Subir para a cabine e operar', ok: true, tipo: 'tap', run: () => G.entrarMaquina() };
    }

    switch (alvo.k) {
      case 'arbusto': {
        if (f !== 'rocadora') return f === 'pa' ? no('Arbusto', 'À pá ficavas aqui o dia inteiro e as raízes ficavam. Usa a roçadora.') : naoServe('Arbusto', f);
        const i = alvo.id, feitos = st.arbustos.filter(v => !v).length, resto = st.arbustos.filter(Boolean).length;
        return {
          t: 'Arbusto', a: `Manter premido para cortar · ${Math.round((1 - st.arbustos[i]) * 100)} %`, ok: true, tipo: 'hold', som: 'rocadora',
          tick: (dt) => { st.arbustos[i] = Math.max(0, st.arbustos[i] - dt / 1.8); if (st.arbustos[i] <= 0.001) { st.arbustos[i] = 0; G.horas(0.3); G.toast('Arbusto cortado e raízes arrancadas.', 'ok'); return true; } return false; },
          ajudante: feitos >= 1 && resto > 1 ? ajud(`Ajudante corta os outros ${resto - 1}`, 0.4 * resto, () => { st.arbustos = st.arbustos.map(() => 0); }) : null,
        };
      }
      case 'pedra': {
        if (f === 'mao') return no('Pedra', 'Pesa demais para levar à mão (e as costas?). Usa o carrinho de mão.');
        if (f !== 'carrinho') return naoServe('Pedra', f);
        const c = st.carrinho;
        if (c.carga === 'betao') return no('Pedra', 'O carrinho tem betão! Despeja-o primeiro.');
        if (c.carga === 'pedra' && c.qt >= 2) return no('Pedra', 'O carrinho está cheio. Vai despejá-lo ao contentor de entulho (vermelho).');
        return { t: 'Pedra', a: 'Carregar no carrinho', ok: true, tipo: 'tap', run: () => { st.pedras[alvo.id] = 0; c.carga = 'pedra'; c.qt++; G.som('pa'); G.horas(0.1); G.toast(`Pedra no carrinho (${c.qt}/2).`, 'info'); } };
      }
      case 'entulho': {
        if (f !== 'carrinho') return no('Contentor de entulho', 'Traz o carrinho de mão com as pedras.');
        const c = st.carrinho;
        if (c.carga === 'betao') return no('Contentor de entulho', 'Betão no entulho, não! Vai para as escavações.');
        if (c.carga !== 'pedra') return no('Contentor de entulho', 'O carrinho está vazio.');
        const resto = st.pedras.filter(Boolean).length;
        return {
          t: 'Contentor de entulho', a: `Despejar ${c.qt} pedra(s)`, ok: true, tipo: 'tap', run: () => { G.gastar(PRECO.entulho * c.qt, 'Entulho'); c.carga = null; c.qt = 0; G.som('carrinho'); G.horas(0.2); st.ajudas.pedra1 = 1; },
          ajudante: resto > 0 && st.ajudas.pedra1 ? ajud(`Ajudante leva as outras ${resto}`, 0.3 * resto, () => { st.pedras = st.pedras.map(() => 0); c.carga = null; c.qt = 0; }) : null,
        };
      }
      case 'betoneira': {
        if (f !== 'carrinho') return no('Betoneira', 'Traz o carrinho de mão para o encher.');
        if (fase !== 'fundacoes') return no('Betoneira', 'A betoneira é para o betão de limpeza, na fase de fundações.');
        const c = st.carrinho;
        if (c.carga) return no('Betoneira', c.carga === 'betao' ? 'O carrinho já está cheio de betão. Leva-o à escavação.' : 'Esvazia primeiro o carrinho.');
        let t = 0;
        return { t: 'Betoneira', a: `Manter premido para encher o carrinho (${m(CARRINHO_M3, 2)} m³ de C12/15)`, ok: true, tipo: 'hold', som: 'betao', tick: (dt) => {
          t += dt; if (t < 1.2) return false;
          c.carga = 'betao'; c.qt = CARRINHO_M3; G.gastar(CARRINHO_M3 * PRECO.betaoLimpezaM3, 'Betão de limpeza'); G.horas(0.15); G.toast('Carrinho cheio de betão de limpeza.', 'info'); return true;
        } };
      }
      case 'estaca': {
        const e = st.estacas[alvo.id], nome = 'Estaca ' + 'ABCD'[alvo.id];
        if (!e) return no(nome, 'Esta estaca ainda não foi espetada.');
        if (f === 'estacas') {
          if (e.golpes >= 3) return no(nome, 'Já está cravada. Usa a fita métrica para conferir a posição.');
          return { t: nome, a: `Bater com a maceta (${e.golpes}/3)`, ok: true, tipo: 'tap', golpe: true, run: () => { e.golpes++; G.som('martelo'); G.horas(0.05); if (st.estacas.every(x => x && x.golpes >= 3)) G.fala('Estacas cravadas! Agora a fita métrica: toca numa estaca para medir os lados e as diagonais. Os lados têm de dar 3,90 e 4,90 m e as diagonais têm de ser iguais.'); } };
        }
        if (f === 'fita') return { t: nome, a: 'Medir lados e diagonais', ok: true, tipo: 'tap', run: () => { if (!st.estacas.every(Boolean)) { G.toast('Põe primeiro as 4 estacas.', 'bad'); return; } G.som('fita'); G.painel('implantacao'); } };
        return naoServe(nome, f);
      }
      case 'cavaleteG': {
        if (f !== 'martelo') return no('Cavalete ' + (alvo.id + 1), 'Pega no martelo e pregos para montar o cavalete.');
        const feitos = st.cavaletes.filter(Boolean).length;
        return {
          t: 'Cavalete ' + (alvo.id + 1), a: 'Pregar as tábuas (4 pregos)', ok: true, tipo: 'tap', run: () => {
            G.minijogo({ titulo: `Cavalete ${alvo.id + 1}: pregar 4 pregos`, pregos: 4, onFim: (tortos) => {
              st.cavaletes[alvo.id] = 1; st.pregosTortos += tortos; G.gastar(PRECO.madeiraCavalete + PRECO.prego * (4 + tortos), 'Cavaletes'); G.horas(0.7);
              G.toast(tortos ? `Cavalete pregado (${tortos} prego(s) torto(s) pelo caminho).` : 'Cavalete pregado. Marteladas certeiras!', 'ok');
              if (st.cavaletes.every(Boolean)) G.fala('Cavaletes prontos! Agora estica os fios: usa as Mãos num cavalete. Os fios ficam exatamente por cima das faces da construção.');
              G.depoisMinijogo();
            } });
          },
          ajudante: feitos >= 1 && feitos < 4 ? ajud(`Ajudante prega os outros ${4 - feitos}`, 0.8 * (4 - feitos), () => { G.gastar((PRECO.madeiraCavalete + 4 * PRECO.prego) * (4 - feitos), 'Cavaletes'); st.cavaletes = [1, 1, 1, 1]; }) : null,
        };
      }
      case 'cavalete': {
        if (f === 'mao' && !st.fios) {
          if (!st.cavaletes.every(Boolean)) return no('Cavalete', 'Primeiro monta os 4 cavaletes.');
          return { t: 'Cavaletes', a: 'Esticar os fios pelos alinhamentos', ok: true, tipo: 'tap', run: () => { st.fios = true; G.horas(0.5); G.som('clique'); G.fala(st.esquadriaOk ? 'Fios esticados. Agora pega na cal e pinta o contorno das sapatas e das vigas: mantém premido e passa a mira pelas linhas brancas.' : 'Fios esticados... mas conferiste a esquadria com a fita? Os fios copiam o que está nas estacas.'); } };
        }
        return no('Cavalete', st.fios ? 'Cavaletes e fios prontos.' : 'Usa as Mãos para esticar os fios.');
      }
      case 'ponto': return ponto(st, alvo, f);
      case 'chao': return chao(st, fase, hit, f);
    }
    return null;
  }

  function chao(st, fase, hit, f) {
    const p = hit.p, el = elementoEm(p.x, p.z), n = Math.round(-p.y * 100);
    const nome = el ? (el.tipo === 'sapata' ? 'Sapata ' : 'Viga de fundação ') + el.id : 'Terreno';
    if (f === 'fita') return { t: nome, a: 'Medir a profundidade aqui', ok: true, tipo: 'tap', run: () => {
      G.som('fita');
      const rel = -p.y - COTA_DECAP;
      if (rel <= 0.02) { G.toast(n <= 1 ? 'Terreno natural (ainda com terra vegetal).' : `Terreno decapado (−${m(-p.y)} m).`, 'info'); return; }
      const msg = rel < 0.78 ? `Faltam ${m(0.8 - rel)} m.` : rel > 0.88 ? `Passaste ${m(rel - 0.8)} m da cota!` : 'Cota certa!';
      G.toast(`${el ? el.id + ': ' : ''}${m(rel)} m abaixo do decapado. ${msg}`, rel > 0.88 ? 'bad' : rel >= 0.78 ? 'ok' : 'info');
    } };
    if (fase === 'terreno') {
      if (f === 'estacas') {
        if (decapFrac(st) < 0.95) return no('Terreno', 'Primeiro decapa a zona toda com a lâmina da escavadora. Senão a máquina arranca as estacas.');
        const livres = CANTOS.map(([x, z], i) => ({ i, d: Math.hypot(p.x - x, p.z - z) })).filter(o => !st.estacas[o.i]).sort((a, b) => a.d - b.d);
        if (!livres.length) return no('Terreno', 'As 4 estacas já estão postas.');
        if (livres[0].d > 0.4) return no('Terreno', 'Põe a estaca numa das marcas amarelas (as marcas do topógrafo nos cantos).');
        const i = livres[0].i;
        return { t: 'Canto ' + 'ABCD'[i], a: 'Espetar a estaca aqui', ok: true, tipo: 'tap', run: () => {
          if (!st.estacas.some(Boolean)) G.gastar(PRECO.estacas, 'Estacas e fio');
          st.estacas[i] = { x: +p.x.toFixed(2), z: +p.z.toFixed(2), golpes: 0 }; G.som('clique'); G.horas(0.1);
          G.toast('Estaca espetada. Agora bate-lhe 3 vezes com a maceta (toca na estaca).', 'info');
        } };
      }
      if (f === 'cal') {
        if (!st.fios) return no('Terreno', 'Sem os fios esticados nos cavaletes não tens referência para marcar.');
        const els = ELEMENTOS.filter(e => calFrac(st, e) >= 0.9).length;
        return {
          t: 'Marcação', a: `Manter premido e passar pelas linhas · ${els}/8 elementos marcados`, ok: true, tipo: 'hold', som: 'spray',
          tick: (dt, h) => {
            if (!h || h.alvo.k !== 'chao') return false;
            if (st.marcadoComErro === null) st.marcadoComErro = !st.esquadriaOk;
            let mudou = false;
            for (const e of ELEMENTOS) {
              const pts = CONTORNO[e.id]; let s = st.cal[e.id] || '0'.repeat(pts.length);
              const arr = s.split('');
              pts.forEach(([x, z], i) => { if (arr[i] !== '1' && Math.hypot(x - h.p.x, z - h.p.z) < 0.14) { arr[i] = '1'; mudou = true; } });
              st.cal[e.id] = arr.join('');
            }
            if (mudou) G.redesenhar();
            return false;
          },
          ajudante: els >= 1 && els < 8 ? ajud(`Ajudante marca os outros ${8 - els}`, 1, () => { if (st.marcadoComErro === null) st.marcadoComErro = !st.esquadriaOk; ELEMENTOS.forEach(e => { st.cal[e.id] = '1'.repeat(CONTORNO[e.id].length); }); G.gastar(PRECO.cal, 'Cal de marcação'); }) : null,
        };
      }
      if (f === 'pa') {
        if (n <= 20) return no('Terreno', 'Aqui não há terra solta. A pá é para limpar o fundo das escavações.');
        const prontos = ELEMENTOS.filter(e => limpoFrac(st, e) >= 0.9).length;
        return {
          t: nome, a: `Manter premido para tirar a terra solta${el ? ' · ' + Math.round(limpoFrac(st, el) * 100) + ' % limpo' : ''}`, ok: true, tipo: 'hold', som: 'pa',
          tick: (dt, h) => {
            if (!h || h.alvo.k !== 'chao') return false;
            let k = 0;
            for (let a = -0.22; a <= 0.22; a += GC) for (let b = -0.22; b <= 0.22; b += GC) {
              const x = h.p.x + a, z = h.p.z + b, c = cel(x, z);
              if (c >= 0 && st.solta[c] && Math.random() < dt * 6) { st.solta[c] = 0; k++; }
            }
            if (k) { G.terrenoMudou(); G.horas(dt * 0.02); }
            return false;
          },
          ajudante: prontos >= 1 && prontos < 8 ? ajud(`Ajudante limpa o fundo das restantes`, 2, () => { ELEMENTOS.forEach(e => CELS[e.id].forEach(c => { st.solta[c] = 0; })); G.terrenoMudou(); }) : null,
        };
      }
      if (['carrinho', 'armador', 'espacadores', 'calha', 'vibrador', 'mangueira'].includes(f)) return no(nome, 'Isso é da fase de Fundações. Primeiro acaba o terreno e passa a vistoria.');
      if (f === 'martelo') return no(nome, 'O martelo é para pregar os cavaletes (fantasmas amarelos nos cantos, depois de cravares as estacas).');
      if (f === 'rocadora') return no(nome, 'Aqui não há nada para cortar.');
      return naoServe(nome, f);
    }

    // ---- fundações ----
    if (!el) return no('Terreno', 'Aponta para dentro de uma escavação (sapata ou viga).');
    const need = volLimp(el), lv = st.limp[el.id] || 0, nec = volNecessario(st, el), ench = st.enche[el.id] || 0;
    switch (f) {
      case 'carrinho': {
        const c = st.carrinho;
        if (st.arm[el.id]) return no(nome, 'Já tem armadura. O betão de limpeza já não entra por baixo!');
        const prontos = ELEMENTOS.filter(e => limpezaOk(st, e)).length;
        const ajLimp = prontos >= 1 && prontos < 8 ? ajud('Ajudante faz a limpeza das restantes', 2, () => { ELEMENTOS.forEach(e => { const f2 = volLimp(e) - (st.limp[e.id] || 0); if (f2 > 0 && !st.arm[e.id]) { G.gastar(f2 * PRECO.betaoLimpezaM3, 'Betão de limpeza'); st.limp[e.id] = volLimp(e); } }); }) : null;
        if (c.carga !== 'betao') {
          if (!ajLimp) return no(nome, 'O carrinho não tem betão. Enche-o na betoneira (laranja).');
          return { t: nome, a: 'Carrinho vazio: enche-o na betoneira (laranja)', ok: true, tipo: 'tap', run: () => G.toast('Enche o carrinho na betoneira laranja, ou deixa o ajudante acabar.', 'info'), ajudante: ajLimp };
        }
        return {
          t: nome, a: `Manter premido para despejar · limpeza ${Math.round(Math.min(1, lv / need) * 100)} %`, ok: true, tipo: 'hold', som: 'carrinho',
          tick: (dt) => {
            const q = Math.min(c.qt, 0.06 * dt), falta = Math.max(0, need - (st.limp[el.id] || 0));
            st.limp[el.id] = (st.limp[el.id] || 0) + Math.min(q, falta);
            if (q > falta) st.limpDesperdicio += q - falta;
            c.qt -= q; if (limpoFrac(st, el) < 0.9) st.limpezaSemLimparFundo = true;
            G.redesenhar();
            if (c.qt <= 1e-4) { c.carga = null; c.qt = 0; G.horas(0.2); G.toast('Carrinho vazio. Volta à betoneira.', 'info'); return true; }
            return false;
          },
          ajudante: ajLimp,
        };
      }
      case 'armador': {
        if (ench > 0.01) return no(nome, 'Já está betonado.');
        if (!st.arm[el.id]) {
          const ref = ELEMENTOS.find(o => o.tipo === el.tipo && st.arm[o.id] && todos(st.atar[o.id], 4));
          const falta = ELEMENTOS.filter(o => o.tipo === el.tipo && !st.arm[o.id]);
          return {
            t: nome, a: 'Escolher e pousar a armadura', ok: true, tipo: 'tap', run: () => G.painel('kit', { el }),
            ajudante: ref ? ajud(`Ajudante arma e ata as outras ${el.tipo === 'sapata' ? 'sapatas' : 'vigas'} (${falta.length}) com o mesmo kit`, 1.2 * falta.length, () => { falta.forEach(o => { colocarKit(o, st.arm[ref.id]); st.atar[o.id] = [1, 1, 1, 1]; }); }) : null,
          };
        }
        if (!todos(st.atar[el.id], 4)) return no(nome, 'Ata a armadura nos pontos amarelos (toca em cada um).');
        if (el.tipo === 'sapata' && !todos(st.esperas[el.id], 4)) return no(nome, 'Coloca os arranques do pilar nos 4 pontos amarelos.');
        return no(nome, 'Armadura completa.');
      }
      case 'espacadores': return no(nome, st.arm[el.id] ? 'Toca nos pontos amarelos debaixo da armadura.' : 'Primeiro a armadura; depois os espaçadores levantam-na.');
      case 'calha': {
        if (!st.betao.camiao) return no(nome, 'Não há betão na obra. Encomenda-o pelo telefone do contentor.');
        return {
          t: nome, a: `Manter premido para betonar · ${Math.round(Math.min(1.1, ench / nec) * 100)} % (${m(st.betao.restante, 2)} m³ no tambor)${st.arm[el.id] ? '' : ' · SEM ARMADURA!'}`, ok: true, tipo: 'hold', som: 'betao',
          tick: (dt) => {
            if (st.betao.restante <= 1e-4) {
              if (!st.betao.falta) { st.betao.falta = true; G.som('erro'); G.fala('Acabou o betão! Pede outra autobetoneira. Enquanto não chega, o betão deitado começa a fazer presa, e fica uma junta de betonagem não prevista. Para a próxima, calcula o volume com margem.'); }
              return true;
            }
            const q = Math.min(st.betao.restante, 0.11 * dt), antes = st.enche[el.id] || 0;
            st.enche[el.id] = antes + q; st.betao.restante -= q;
            if (st.enche[el.id] > nec * 1.06) { st.betao.desperdicio += st.enche[el.id] - nec * 1.06; st.enche[el.id] = nec * 1.06; }
            if (antes < nec * 0.97 && st.enche[el.id] >= nec * 0.97) { st.betonadoDia[el.id] = st.dia; G.toast(`${el.id} cheio! Larga o botão.`, 'ok'); }
            else if (antes < nec * 1.03 && st.enche[el.id] >= nec * 1.03) G.toast('Está a transbordar! Betão desperdiçado.', 'bad');
            if (!st.betonadoDia[el.id] && antes === 0) st.betonadoDia[el.id] = st.dia;
            G.redesenhar(); G.horas(dt * 0.02);
            return false;
          },
        };
      }
      case 'vibrador': return no(nome, betonado(st, el) ? (st.betonadoDia[el.id] === st.dia ? 'Toca e mantém premido em cada ponto amarelo.' : 'Tarde demais: o betão já fez presa. A agulha já não entra.') : 'Só se vibra betão fresco, logo depois de betonar.');
      case 'mangueira': {
        if (ench < 0.01) return no(nome, 'Ainda não há betão para curar.');
        const ajCura = st.diasCura >= 1 && st.diasCura < 7 ? ajud(`Ajudante mantém a cura até 7 dias`, (7 - st.diasCura) * 1, () => { while (st.diasCura < 7) { ELEMENTOS.forEach(e => { if ((st.enche[e.id] || 0) > 0.01) st.molhado[e.id] = 1; }); G.gastar(PRECO.agua, 'Água'); G.terminarDia(true); } }) : null;
        if ((st.molhado[el.id] || 0) >= 1) {
          const falta = ELEMENTOS.filter(e => (st.enche[e.id] || 0) > 0.01 && (st.molhado[e.id] || 0) < 1).map(e => e.id);
          if (falta.length) return no(nome, `Este já está regado hoje. Faltam: ${falta.join(', ')}.`);
          return { t: nome, a: `Tudo regado hoje (${st.diasCura}/7 dias de cura). Terminar o dia`, ok: true, tipo: 'tap', run: () => G.terminarDia(), ajudante: ajCura };
        }
        return {
          t: nome, a: `Manter premido para regar · ${Math.round((st.molhado[el.id] || 0) * 100)} %`, ok: true, tipo: 'hold', som: 'agua',
          tick: (dt) => { st.molhado[el.id] = Math.min(1, (st.molhado[el.id] || 0) + dt / 1.5); if (st.molhado[el.id] >= 1) { G.redesenhar(); G.horas(0.15); return true; } return false; },
          ajudante: ajCura,
        };
      }
      case 'pa': case 'cal': case 'estacas': return no(nome, 'A escavação já foi aprovada. Agora são as fundações.');
    }
    return naoServe(nome, f);
  }

  function ponto(st, a, f) {
    const el = EL[a.el], nomes = { atar: 'Atar a armadura', esperas: 'Arranque do pilar', espac: 'Espaçador', vib: 'Vibração' };
    const precisa = { atar: 'armador', esperas: 'armador', espac: 'espacadores', vib: 'vibrador' }[a.tipo];
    if (f !== precisa) return no(nomes[a.tipo], `Aqui usa-se: ${NOME_F[precisa]}.`);
    const lista = (k, n) => { if (!st[k][el.id] || st[k][el.id].length !== n) st[k][el.id] = Array(n).fill(0); return st[k][el.id]; };
    const n = pontos(el, a.tipo).length;
    const completos = (k) => ELEMENTOS.filter(e => todos(st[k][e.id], pontos(e, a.tipo === 'esperas' ? 'esperas' : k).length)).length;
    if (a.tipo === 'atar') return { t: `${el.id} · ${nomes.atar}`, a: 'Dar a volta ao arame com o alicate', ok: true, tipo: 'tap', golpe: true, run: () => { lista('atar', 4)[a.i] = 1; G.som('aco'); G.horas(0.05); } };
    if (a.tipo === 'esperas') return {
      t: `${el.id} · ${nomes.esperas}`, a: 'Colocar e atar um varão Ø12 de arranque', ok: true, tipo: 'tap', golpe: true,
      run: () => { lista('esperas', 4)[a.i] = 1; G.gastar(PRECO.esperas / 4, 'Arranques'); G.som('aco'); G.horas(0.08); },
      ajudante: completos('esperas') >= 1 ? ajud('Ajudante põe os arranques nas outras sapatas', 1.5, () => { ELEMENTOS.forEach(e => { if (e.tipo === 'sapata' && st.arm[e.id] && !(st.enche[e.id] > 0.01) && !todos(st.esperas[e.id], 4)) { st.esperas[e.id] = [1, 1, 1, 1]; G.gastar(PRECO.esperas, 'Arranques'); } }); }) : null,
    };
    if (a.tipo === 'espac') return {
      t: `${el.id} · ${nomes.espac}`, a: 'Levantar a armadura e calçar', ok: true, tipo: 'tap', golpe: true,
      run: () => { lista('espac', n)[a.i] = 1; G.gastar(PRECO.espacador, 'Espaçadores'); G.som('clique'); G.horas(0.03); },
      ajudante: completos('espac') >= 1 ? ajud('Ajudante calça as outras armaduras', 1, () => { ELEMENTOS.forEach(e => { if (st.arm[e.id] && !(st.enche[e.id] > 0.01)) st.espac[e.id] = pontos(e, 'espac').map(() => 1); }); }) : null,
    };
    if (a.tipo === 'vib') {
      let t = 0;
      return {
        t: `${el.id} · ${nomes.vib}`, a: 'Manter premido: agulha na vertical, 5 a 15 s', ok: true, tipo: 'hold', som: 'vibrar',
        tick: (dt) => { t += dt; if (t < 1.3) return false; lista('vib', n)[a.i] = 1; if (st.vibradorDia !== st.dia) { st.vibradorDia = st.dia; G.gastar(PRECO.vibradorDia, 'Aluguer do vibrador'); } G.horas(0.05); return true; },
        ajudante: completos('vib') >= 1 ? ajud('Ajudante vibra o resto do betão de hoje', 1, () => { ELEMENTOS.forEach(e => { if (st.betonadoDia[e.id] === st.dia) st.vib[e.id] = pontos(e, 'vib').map(() => 1); }); }) : null,
      };
    }
    return null;
  }

  function colocarKit(el, kitId) {
    const st = S(), kit = KITS[el.tipo].find(k => k.id === kitId);
    st.arm[el.id] = kitId; st.atar[el.id] = [0, 0, 0, 0]; G.gastar(kit.kg * PRECO.acoKg, 'Aço A500 NR'); G.horas(0.4);
  }
  return { acao, colocarKit };
}
export function avaliar(st, faseIdx) {
  const F = FASES[faseIdx];
  const res = F.itens.map(it => { const [r, txt] = it.ver(st); return { it, r, txt, pts: r === 2 ? it.w : r === 1 ? Math.round(it.w / 2) : 0 }; });
  return { res, nota: res.reduce((s, x) => s + x.pts, 0) };
}
export const custoFix = (fix, st) => typeof fix.c === 'function' ? fix.c(st) : fix.c;
