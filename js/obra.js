// Lógica da obra: ferramentas, fases, tarefas, ações sobre os alvos e vistorias.
import {
  ELEMENTOS, EL, CANTOS, LADO_X, LADO_Z, COTA_DECAP, COTA_FUND, PASSO_ESC, KITS, PRECO,
  volElem, volLimp, VOL_TOTAL, m, euro,
} from './state.js';

export const FERRAMENTAS = [
  ['mao', 'Mãos'], ['rocadora', 'Roçadora'], ['carrinho', 'Carrinho de mão'], ['pa', 'Pá'],
  ['escavadora', 'Mini-escavadora'], ['estacas', 'Estacas e maceta'], ['fita', 'Fita métrica'],
  ['martelo', 'Martelo e pregos'], ['cal', 'Cal (marcação)'], ['armador', 'Alicate de armador'],
  ['espacadores', 'Espaçadores'], ['calha', 'Calha do betão'], ['vibrador', 'Vibrador'],
  ['mangueira', 'Mangueira'], ['rebarbadora', 'Rebarbadora'],
].map(([id, nome]) => ({ id, nome }));
export const NOME_F = Object.fromEntries(FERRAMENTAS.map(f => [f.id, f.nome]));

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function medidas(est) {
  const [A, B, C, D] = est;
  return { AB: dist(A, B), BC: dist(B, C), CD: dist(C, D), DA: dist(D, A), AC: dist(A, C), BD: dist(B, D) };
}
export function esquadriaOk(est) {
  if (!est.every(Boolean)) return false;
  const q = medidas(est), t = 0.0105;
  return Math.abs(q.AB - LADO_X) <= t && Math.abs(q.CD - LADO_X) <= t && Math.abs(q.BC - LADO_Z) <= t && Math.abs(q.DA - LADO_Z) <= t && Math.abs(q.AC - q.BD) <= t;
}

const escavado = (st, id) => st.prof[id] > COTA_DECAP + 1e-6;
const profRel = (st, id) => st.prof[id] - COTA_DECAP; // abaixo do decapado

export const FASES = [
  {
    id: 'terreno', nome: 'Fase 1 · Preparação do terreno',
    tarefas: [
      { txt: 'Vestir o EPI (armário no contentor)', f: 'epi', ok: s => s.epi },
      { txt: 'Cortar a vegetação com a roçadora', f: 'limpeza', ok: s => s.arbustos.every(v => !v) },
      { txt: 'Retirar as pedras com o carrinho de mão', f: 'limpeza', ok: s => s.pedras.every(v => !v) },
      { txt: 'Decapar a terra vegetal (mini-escavadora)', f: 'decapagem', ok: s => s.decapado },
      { txt: 'Cravar as estacas nos 4 cantos', f: 'implantacao', ok: s => s.estacas.every(Boolean) },
      { txt: 'Conferir medidas e esquadria com a fita métrica', f: 'implantacao', ok: s => s.esquadriaOk },
      { txt: 'Montar os cavaletes e esticar os fios (martelo)', f: 'cavaletes', ok: s => s.cavaletes },
      { txt: 'Marcar as escavações com cal', f: 'marcacao', ok: s => s.marcado },
      { txt: 'Escavar sapatas e valas até à cota de fundação', f: 'escavacao', ok: s => ELEMENTOS.every(e => profRel(s, e.id) >= 0.8 - 1e-6) },
      { txt: 'Limpar o fundo das escavações com a pá', f: 'fundo', ok: s => ELEMENTOS.every(e => s.fundoLimpo[e.id]) },
      { txt: 'Pedir a vistoria ao fiscal', f: 'vistoria', ok: s => !!s.vistorias.terreno },
    ],
    podeVistoria: s => (!s.decapado || !ELEMENTOS.every(e => escavado(s, e.id))) ? 'O fiscal só vem quando as escavações estiverem todas abertas.' : null,
    itens: [
      { n: 'Limpeza do terreno', w: 10, f: 'limpeza', foco: [0, 0, 0], ver: s => [s.arbustos.every(v => !v) && s.pedras.every(v => !v) ? 2 : 0, 'Sem vegetação nem pedras na zona da construção.'] },
      { n: 'Decapagem da terra vegetal', w: 10, f: 'decapagem', foco: [0, -0.2, 0], ver: s => [s.decapado ? 2 : 0, 'Terra vegetal removida (0,20 m). O terreno firme está à vista.'] },
      {
        n: 'Implantação e esquadria', w: 20, f: 'implantacao', foco: [1.95, -0.2, 2.45],
        ver: s => s.marcadoComErro ? [0, 'A marcação foi feita sem conferir a esquadria. As diagonais não batem certo e as escavações ficaram desviadas uns centímetros.'] : [2, 'Medidas 3,90 × 4,90 m e diagonais iguais. A casa está em esquadria.'],
        fix: { t: 'Topógrafo corrige a implantação e acerta as escavações', c: 380, d: 1, run: s => { s.marcadoComErro = false; s.esquadriaOk = true; } },
      },
      {
        n: 'Referências preservadas (cavaletes)', w: 15, f: 'cavaletes', foco: [3.15, 0.6, 3.65],
        ver: s => s.cavaletesAntesEscavar ? [2, 'Cavaletes montados antes de escavar. Os alinhamentos continuam marcados pelos fios.'] : [0, 'Escavaste sem cavaletes: as estacas foram-se com a terra e perdeu-se a referência dos alinhamentos.'],
        fix: { t: 'Refazer a implantação e os cavaletes com as valas já abertas', c: 220, d: 1, run: s => { s.cavaletes = true; s.cavaletesAntesEscavar = true; } },
      },
      {
        n: 'Cota de fundação', w: 25, f: 'escavacao', foco: [-1.8, -1, -2.3],
        ver: s => {
          const pr = ELEMENTOS.map(e => profRel(s, e.id));
          if (pr.some(p => p < 0.8 - 1e-6)) return [0, `Há escavações pouco fundas (mín. ${m(Math.min(...pr))} m). O projeto pede 0,80 m abaixo do decapado, até ao terreno firme.`];
          if (pr.some(p => p > 0.8 + 1e-6)) return [1, `Escavaste de mais (até ${m(Math.max(...pr))} m). É seguro, mas vai ser preciso mais betão para encher.`];
          return [2, 'Todas as escavações à cota de 0,80 m abaixo do decapado, em terreno firme.'];
        },
        fix: { t: 'Acertar a cota (aprofundar ou encher o excesso com betão pobre)', c: 160, d: 1, run: s => { ELEMENTOS.forEach(e => { s.prof[e.id] = COTA_FUND; }); } },
      },
      {
        n: 'Fundo das escavações limpo', w: 10, f: 'fundo', foco: [1.8, -1, 0],
        ver: s => ELEMENTOS.every(e => s.fundoLimpo[e.id]) ? [2, 'Fundo limpo de terra solta e regularizado.'] : [0, 'Ficou terra solta no fundo. Debaixo da fundação, isso abate com o peso.'],
        fix: { t: 'Limpar o fundo à pá', c: 40, d: 0.5, run: s => { ELEMENTOS.forEach(e => { s.fundoLimpo[e.id] = true; }); } },
      },
      { n: 'Segurança (EPI e valas)', w: 10, f: 'epi', foco: [-5.5, 1.2, -4.3], ver: s => [2, 'Trabalhadores com EPI. As valas têm menos de 1,20 m, por isso não precisam de entivação.'] },
    ],
  },
  {
    id: 'fundacoes', nome: 'Fase 2 · Fundações',
    tarefas: [
      { txt: 'Ler a planta de fundações (Caderno › Projeto)', f: 'projeto', ok: s => !!s.ajudas.planta },
      { txt: 'Betão de limpeza em todas as escavações (carrinho de mão)', f: 'betaoLimpeza', ok: s => ELEMENTOS.every(e => s.limpeza[e.id]) },
      { txt: 'Colocar as armaduras segundo o projeto (alicate de armador)', f: 'armaduras', ok: s => ELEMENTOS.every(e => s.arm[e.id]) },
      { txt: 'Pôr espaçadores debaixo das armaduras', f: 'espacadores', ok: s => ELEMENTOS.every(e => s.espac[e.id]) },
      { txt: 'Colocar os arranques dos pilares nas sapatas', f: 'arranques', ok: s => ELEMENTOS.filter(e => e.tipo === 'sapata').every(e => s.esperas[e.id]) },
      { txt: 'Encomendar o betão (telefone no contentor)', f: 'encomenda', ok: s => s.betao.entregas > 0 },
      { txt: 'Betonar todos os elementos (calha do betão)', f: 'betonagem', ok: s => ELEMENTOS.every(e => s.betonado[e.id]) },
      { txt: 'Vibrar o betão logo a seguir a betonar', f: 'vibracao', ok: s => ELEMENTOS.every(e => s.vibrado[e.id]) },
      { txt: 'Curar o betão: regar durante 7 dias', f: 'cura', ok: s => s.regas.length >= 7 },
      { txt: 'Pedir a vistoria ao fiscal', f: 'vistoria', ok: s => !!s.vistorias.fundacoes },
    ],
    podeVistoria: s => ELEMENTOS.every(e => s.betonado[e.id]) ? null : 'O fiscal só vem quando todos os elementos estiverem betonados.',
    itens: [
      {
        n: 'Betão de limpeza', w: 15, f: 'betaoLimpeza', foco: [-1.8, -0.9, 2.3],
        ver: s => {
          const falta = ELEMENTOS.filter(e => !s.limpeza[e.id]).map(e => e.id);
          if (falta.length) return [0, `Sem betão de limpeza em ${falta.join(', ')}: o betão estrutural ficou em contacto com a terra.`];
          if (s.limpezaSemLimparFundo) return [1, 'Betão de limpeza deitado sobre terra solta em algumas escavações.'];
          return [2, 'Camada de 10 cm de betão de limpeza em todas as escavações.'];
        },
        fix: { t: 'Demolir e refazer os elementos sem limpeza (com parecer do engenheiro)', c: s => 60 + ELEMENTOS.filter(e => !s.limpeza[e.id]).length * 320, d: 2, run: s => { ELEMENTOS.forEach(e => { s.limpeza[e.id] = true; }); s.limpezaSemLimparFundo = false; } },
      },
      {
        n: 'Armaduras conforme projeto', w: 20, f: 'armaduras', foco: [1.8, -0.9, -2.3],
        ver: s => {
          const sem = ELEMENTOS.filter(e => !s.arm[e.id]).map(e => e.id);
          const errado = ELEMENTOS.filter(e => s.arm[e.id] && !KITS[e.tipo].find(k => k.id === s.arm[e.id]).certo).map(e => e.id);
          if (sem.length) return [0, `ELEMENTOS SEM ARMADURA: ${sem.join(', ')}. É betão simples onde o projeto pede betão armado, um risco estrutural grave.`];
          if (errado.length) return [0, `Armadura diferente do projeto em ${errado.join(', ')}. Menos aço é inseguro, mais aço é desperdício e dificulta a betonagem.`];
          return [2, 'Sapatas com malha Ø12//0,15 e vigas com 4Ø12 + estribos Ø6//0,15, como no projeto.'];
        },
        fix: { t: 'Demolir e refazer os elementos com a armadura certa', c: s => ELEMENTOS.filter(e => !s.arm[e.id] || !KITS[e.tipo].find(k => k.id === s.arm[e.id]).certo).length * 450, d: 3, run: s => { ELEMENTOS.forEach(e => { if (!s.arm[e.id] || !KITS[e.tipo].find(k => k.id === s.arm[e.id]).certo) { s.arm[e.id] = KITS[e.tipo].find(k => k.certo).id; s.espac[e.id] = true; s.vibrado[e.id] = true; } }); } },
      },
      {
        n: 'Recobrimento (espaçadores)', w: 15, f: 'espacadores', foco: [0, -0.9, 2.3],
        ver: s => { const f = ELEMENTOS.filter(e => s.arm[e.id] && !s.espac[e.id]).map(e => e.id); return f.length ? [0, `Sem espaçadores em ${f.join(', ')}: os varões ficaram encostados ao fundo, sem betão por baixo, e vão enferrujar.`] : [2, 'Armaduras assentes em espaçadores, com recobrimento de 5 cm.']; },
        fix: { t: 'Carotes de inspeção + proteção anticorrosiva e reforço do recobrimento', c: s => ELEMENTOS.filter(e => s.arm[e.id] && !s.espac[e.id]).length * 140, d: 1, run: s => { ELEMENTOS.forEach(e => { if (s.arm[e.id]) s.espac[e.id] = true; }); } },
      },
      {
        n: 'Arranques dos pilares', w: 15, f: 'arranques', foco: [-1.8, 0.2, -2.3],
        ver: s => { const f = ELEMENTOS.filter(e => e.tipo === 'sapata' && !s.esperas[e.id]).map(e => e.id); return f.length ? [0, `Faltam os arranques em ${f.join(', ')}. Os pilares não têm onde amarrar.`] : [2, '4Ø12 de arranque em cada sapata, prontos para o pilar.']; },
        fix: { t: 'Furar e selar arranques com resina epóxi (buchas químicas)', c: s => ELEMENTOS.filter(e => e.tipo === 'sapata' && !s.esperas[e.id]).length * 160, d: 1, run: s => { ELEMENTOS.forEach(e => { if (e.tipo === 'sapata') s.esperas[e.id] = true; }); } },
      },
      {
        n: 'Encomenda do betão', w: 10, f: 'encomenda', foco: [0, 1.5, -9],
        ver: s => {
          if (s.betao.entregas > 1) return [0, `Foram precisas ${s.betao.entregas} autobetoneiras. Ficou uma junta de betonagem não prevista e pagaste deslocações a mais.`];
          const sobra = s.betao.desperdicio + s.betao.restante;
          if (sobra > 0.45) return [1, `Sobraram ${m(sobra, 1)} m³ de betão (≈ ${euro(sobra * PRECO.betaoM3)} deitados fora). A margem recomendada é de 5 a 10 %.`];
          return [2, `Quantidade bem calculada (${m(s.betao.encomendado, 1)} m³ para ${m(VOL_TOTAL, 2)} m³ de volume teórico).`];
        },
      },
      {
        n: 'Vibração', w: 15, f: 'vibracao', foco: [1.8, -0.7, 0],
        ver: s => { const f = ELEMENTOS.filter(e => s.betonado[e.id] && !s.vibrado[e.id]).map(e => e.id); return f.length ? [0, `Betão não vibrado em ${f.join(', ')}: ficaram chochos (ninhos de brita) com o aço à vista.`] : [2, 'Betão bem vibrado, compacto e sem vazios.']; },
        fix: { t: 'Picar e reparar os chochos com argamassa de reparação', c: s => ELEMENTOS.filter(e => !s.vibrado[e.id]).length * 120, d: 1, run: s => { ELEMENTOS.forEach(e => { s.vibrado[e.id] = true; }); } },
      },
      {
        n: 'Cura do betão', w: 10, f: 'cura', foco: [0, -0.7, -2.3],
        ver: s => s.regas.length >= 7 ? [2, 'Betão mantido húmido durante 7 dias.'] : s.regas.length >= 3 ? [1, `Só ${s.regas.length} dias de rega. Apareceram algumas fissuras de retração à superfície.`] : [0, `Cura insuficiente (${s.regas.length} dias de rega). O betão fissurou por retração e perdeu resistência à superfície.`],
        fix: { t: 'Selagem de fissuras e acompanhamento', c: 150, d: 1, run: s => { while (s.regas.length < 7) s.regas.push(-s.regas.length - 1); } },
      },
    ],
  },
];

// ---------------- Ações ----------------
// Cada ação devolve { t: título, a: texto, ok, run?, lote?: {txt, run} }
export function criarObra(G) {
  const S = () => G.st();

  const errado = (t, a) => ({ t, a, ok: false });
  const semEPI = () => errado('Alto!', 'Sem EPI não trabalhas na obra. Vai ao armário de EPI no contentor e usa as Mãos.');

  const mensagensErradas = {
    rebarbadora: 'A rebarbadora corta metal, pedra e tijolo. Aqui não serve (e exige óculos e protetores auriculares).',
    martelo: 'O martelo não serve para isto.',
    mao: 'Só com as mãos não dá. Escolhe a ferramenta certa.',
  };
  const naoServe = (alvoNome, f) => errado(alvoNome, mensagensErradas[f] || `${NOME_F[f]} não serve para isto. Pensa na ferramenta certa.`);

  function acao(alvo, f) {
    const st = S(), fase = FASES[st.fase]?.id;
    if (!alvo) return null;
    if (st.fim) return errado('Obra parada', 'A fatia 1 acabou. As próximas fases chegam na próxima versão.');
    if (alvo.k === 'epi') {
      if (f !== 'mao') return errado('Armário de EPI', 'Usa as Mãos para vestir o EPI.');
      if (st.epi) return errado('Armário de EPI', 'Já tens o EPI vestido.');
      return {
        t: 'Armário de EPI', a: 'Vestir capacete, botas S3, colete, luvas e óculos', ok: true, run: () => {
          st.epi = true; G.gastar(PRECO.epi, 'EPI'); G.som('ok');
          G.fala('Assim sim! Capacete, botas de biqueira de aço e colete refletor são obrigatórios em toda a obra. Luvas e óculos conforme a tarefa. Agora começamos pela limpeza: corta os arbustos com a roçadora e tira as pedras com o carrinho de mão.');
        },
      };
    }
    if (alvo.k === 'telefone') {
      if (f !== 'mao') return errado('Telefone da obra', 'Usa as Mãos para telefonar.');
      if (fase !== 'fundacoes') return errado('Telefone da obra', 'Ainda não há nada para encomendar. Na fase de fundações vais ligar para a central de betão.');
      return { t: 'Telefone da obra', a: 'Ligar para a central de betão e fazer a encomenda', ok: true, run: () => { G.som('telefone'); G.painel('encomenda'); } };
    }
    if (alvo.k === 'camiao') {
      return errado('Autobetoneira', `Tem ${m(st.betao.restante, 1)} m³ de betão no tambor. Usa a Calha do betão nas escavações.`);
    }
    if (!st.epi) return semEPI();

    switch (alvo.k) {
      case 'arbusto': {
        if (f !== 'rocadora') return f === 'pa' ? errado('Arbusto', 'À pá ficavas aqui o dia inteiro e as raízes ficavam. Usa a roçadora.') : f === 'escavadora' ? errado('Arbusto', 'Para meia dúzia de arbustos não vale a pena a máquina. Usa a roçadora.') : naoServe('Arbusto', f);
        const resto = st.arbustos.filter(Boolean).length - 1, feito = st.arbustos.filter(v => !v).length;
        const cortar = (i) => { st.arbustos[i] = 0; G.gastar(PRECO.limpezaArbusto, 'Desmatação'); G.horas(0.4); };
        return {
          t: 'Arbusto', a: 'Cortar e arrancar raízes', ok: true,
          run: () => { cortar(alvo.id); G.som('rocadora'); if (!st.arbustos.some(Boolean)) G.toast('Vegetação cortada.', 'ok'); },
          lote: feito >= 1 && resto > 0 ? { txt: `Cortar os outros ${resto}`, run: () => { st.arbustos.forEach((v, i) => v && cortar(i)); G.som('rocadora'); G.toast('Vegetação cortada.', 'ok'); } } : null,
        };
      }
      case 'pedra': {
        if (f !== 'carrinho') return f === 'mao' ? errado('Pedra', 'Pesa demais para levar à mão (e as costas?). Usa o carrinho de mão.') : naoServe('Pedra', f);
        const resto = st.pedras.filter(Boolean).length - 1, feito = st.pedras.filter(v => !v).length;
        const tirar = (i) => { st.pedras[i] = 0; G.gastar(PRECO.pedra, 'Remoção de pedras'); G.horas(0.25); };
        return {
          t: 'Pedra', a: 'Carregar e levar para o contentor de entulho', ok: true,
          run: () => { tirar(alvo.id); G.som('carrinho'); },
          lote: feito >= 1 && resto > 0 ? { txt: `Retirar as outras ${resto}`, run: () => { st.pedras.forEach((v, i) => v && tirar(i)); G.som('carrinho'); } } : null,
        };
      }
      case 'terreno': {
        if (fase !== 'terreno') return errado('Terreno', 'Agora trabalha-se nas escavações. Aponta para as sapatas e valas.');
        if (f === 'escavadora') {
          if (st.decapado) return errado('Terreno decapado', st.marcado ? 'Para escavar, aponta para as zonas marcadas a cal.' : 'Antes de escavar é preciso implantar e marcar a cal.');
          if (st.arbustos.some(Boolean) || st.pedras.some(Boolean)) return errado('Terreno', 'Primeiro limpa a vegetação e as pedras. A máquina não decapa com cepos e pedras grandes.');
          return {
            t: 'Terreno', a: `Decapar a terra vegetal (${m(COTA_DECAP)} m) · ${euro(PRECO.decapagem)}`, ok: true, run: () => {
              st.decapado = true; G.gastar(PRECO.decapagem, 'Decapagem'); G.horas(6); G.escavadora(0, 0); G.som('escavar');
              G.fala('Terra vegetal fora! Fica num monte à parte, porque serve para o jardim no fim. Agora a implantação: crava as estacas nos 4 cantos marcados a amarelo e depois confere as medidas com a fita métrica.');
            },
          };
        }
        if (f === 'cal') {
          if (!st.decapado) return errado('Terreno', 'Primeiro decapa, implanta e só depois marcas.');
          if (st.marcado) return errado('Terreno', 'As escavações já estão marcadas.');
          if (!st.estacas.every(Boolean)) return errado('Terreno', 'Ainda não há implantação: crava primeiro as 4 estacas.');
          return {
            t: 'Terreno', a: 'Marcar com cal o contorno de sapatas e valas', ok: true, run: () => {
              st.marcado = true; st.marcadoComErro = !st.esquadriaOk; G.gastar(PRECO.cal, 'Cal de marcação'); G.horas(1.5); G.som('spray');
              G.fala(st.cavaletes ? 'Marcação feita a partir dos fios. Agora escava com a mini-escavadora até à cota de fundação: 0,80 m abaixo do terreno decapado. Usa a fita para medir.' : 'Marcado. Agora é escavar: 0,80 m abaixo do terreno decapado. Usa a fita para ir medindo.');
            },
          };
        }
        if (f === 'estacas') return errado('Terreno', st.decapado ? 'Aponta para os marcadores amarelos nos cantos.' : 'Primeiro decapa. Senão a máquina arranca as estacas.');
        if (f === 'martelo') return cavaletes(st);
        if (f === 'fita') return errado('Terreno', 'Usa a fita numa estaca para conferir a implantação, ou numa escavação para medir a profundidade.');
        return naoServe('Terreno', f);
      }
      case 'estacaG': {
        if (f !== 'estacas') return errado('Canto ' + 'ABCD'[alvo.id], 'Usa as Estacas e maceta para cravar aqui uma estaca.');
        const n = st.estacas.filter(Boolean).length;
        const cravar = (i) => {
          const [cx, cz] = CANTOS[i]; const r = () => (Math.random() < 0.5 ? -1 : 1) * (0.025 + Math.random() * 0.05);
          st.estacas[i] = i === 0 ? { x: cx, z: cz } : { x: +(cx + r()).toFixed(2), z: +(cz + r()).toFixed(2) };
          G.horas(0.3);
        };
        return {
          t: 'Canto ' + 'ABCD'[alvo.id], a: 'Cravar estaca', ok: true,
          run: () => { if (n === 0) G.gastar(PRECO.estacas, 'Estacas e fio'); cravar(alvo.id); G.som('martelo'); if (st.estacas.every(Boolean)) G.fala('Estacas cravadas "a olho" nunca ficam perfeitas. Pega na fita métrica e mede as estacas: os lados têm de dar 3,90 e 4,90 m e as duas diagonais têm de ser iguais.'); },
          lote: n >= 1 && n < 3 ? { txt: `Cravar as restantes ${3 - n}`, run: () => { if (n === 0) G.gastar(PRECO.estacas, 'Estacas e fio'); st.estacas.forEach((v, i) => !v && cravar(i)); G.som('martelo'); G.fala('Estacas cravadas. Agora confere com a fita métrica: os lados e as diagonais.'); } } : null,
        };
      }
      case 'estaca': {
        if (f === 'fita') return { t: 'Estaca ' + 'ABCD'[alvo.id], a: 'Medir lados e diagonais', ok: true, run: () => { G.som('fita'); G.painel('implantacao'); } };
        if (f === 'martelo') return cavaletes(st);
        if (f === 'estacas') return errado('Estaca', 'Já está cravada. Usa a fita métrica para conferir a posição.');
        return naoServe('Estaca', f);
      }
      case 'elem': return elemento(st, fase, EL[alvo.id], f);
    }
    return null;
  }

  function cavaletes(st) {
    if (st.cavaletes) return errado('Cavaletes', 'Os cavaletes já estão montados.');
    if (!st.estacas.every(Boolean)) return errado('Cavaletes', 'Os cavaletes fazem-se a partir das 4 estacas. Crava-as primeiro.');
    if (ELEMENTOS.some(e => escavado(st, e.id))) return errado('Cavaletes', 'As estacas já se foram com a escavação. Agora só o fiscal ou o topógrafo podem refazer.');
    return {
      t: 'Cavaletes de implantação', a: `Montar 4 cavaletes e esticar os fios · ${euro(PRECO.cavaletes)}`, ok: true, run: () => {
        st.cavaletes = true; G.gastar(PRECO.cavaletes, 'Cavaletes'); G.horas(3); G.som('martelo');
        G.fala(st.esquadriaOk ? 'Os fios ficam esticados por cima dos alinhamentos, mesmo depois de a máquina levar as estacas. Agora marca a cal o contorno das escavações.' : 'Cavaletes montados. Atenção: já conferiste a esquadria com a fita? Os fios vão copiar o que estiver nas estacas.');
      },
    };
  }

  function elemento(st, fase, e, f) {
    const nome = (e.tipo === 'sapata' ? 'Sapata ' : 'Viga de fundação ') + e.id;
    const pr = profRel(st, e.id);
    const info = escavado(st, e.id) ? `${m(pr)} m abaixo do decapado` : 'por escavar';
    if (fase === 'terreno') {
      if (f === 'escavadora') {
        if (st.prof[e.id] >= COTA_DECAP + 1.2 - 1e-6) return errado(nome, 'Já vai muito fundo! Mede com a fita.');
        const cavar = (el, ate) => {
          if (st.cavaletesAntesEscavar === null) st.cavaletesAntesEscavar = st.cavaletes;
          const base = Math.max(st.prof[el.id], COTA_DECAP);
          const passos = Math.round((ate - base) / PASSO_ESC);
          if (passos <= 0) return;
          st.prof[el.id] = +ate.toFixed(2); st.fundoLimpo[el.id] = false;
          G.gastar(PRECO.escavacaoPasso * passos * (el.tipo === 'sapata' ? 1 : 1.3), 'Escavação'); G.horas(0.4 * passos);
        };
        const outros = ELEMENTOS.filter(o => o.id !== e.id && st.prof[o.id] < st.prof[e.id] - 1e-6);
        return {
          t: nome, a: `Escavar mais 0,20 m (agora: ${info})`, ok: true,
          run: () => { cavar(e, Math.max(st.prof[e.id], COTA_DECAP) + PASSO_ESC); G.escavadora(e.x, e.z); G.som('escavar'); },
          lote: escavado(st, e.id) && outros.length ? { txt: `Escavar os outros ${outros.length} até ${m(pr)} m`, run: () => { outros.forEach(o => cavar(o, st.prof[e.id])); G.escavadora(e.x, e.z); G.som('escavar'); G.toast(`Escavações levadas a ${m(pr)} m.`, 'info'); } } : null,
        };
      }
      if (f === 'fita') return {
        t: nome, a: 'Medir a profundidade', ok: true, run: () => {
          G.som('fita');
          const msg = !escavado(st, e.id) ? 'Ainda não foi escavado.' : pr < 0.8 - 1e-6 ? `Faltam ${m(0.8 - pr)} m para a cota de fundação.` : pr > 0.8 + 1e-6 ? `Passaste ${m(pr - 0.8)} m da cota!` : 'Cota certa!';
          G.toast(`${e.id}: ${info}. ${msg}`, pr > 0.8 + 1e-6 ? 'bad' : (Math.abs(pr - 0.8) < 1e-6 ? 'ok' : 'info'));
        },
      };
      if (f === 'pa') {
        if (!escavado(st, e.id)) return errado(nome, 'Ainda não há nada escavado aqui.');
        if (st.fundoLimpo[e.id]) return errado(nome, 'O fundo já está limpo.');
        const sujos = ELEMENTOS.filter(o => escavado(st, o.id) && !st.fundoLimpo[o.id]);
        const limpar = (el) => { st.fundoLimpo[el.id] = true; G.horas(0.4); };
        return {
          t: nome, a: 'Limpar a terra solta do fundo', ok: true, run: () => { limpar(e); G.som('pa'); },
          lote: ELEMENTOS.some(o => st.fundoLimpo[o.id]) && sujos.length ? { txt: `Limpar os ${sujos.length} que faltam`, run: () => { sujos.forEach(limpar); G.som('pa'); } } : null,
        };
      }
      if (['carrinho', 'armador', 'espacadores', 'calha', 'vibrador', 'mangueira'].includes(f)) return errado(nome, 'Isso é da fase de Fundações. Primeiro acaba o terreno e passa a vistoria.');
      return naoServe(nome, f);
    }

    // ---- Fase de fundações ----
    const mesmos = (cond) => ELEMENTOS.filter(o => cond(o)); // inclui o elemento apontado
    const jaFez = (cond) => ELEMENTOS.some(cond);
    switch (f) {
      case 'carrinho': {
        if (st.limpeza[e.id]) return errado(nome, 'Já tem betão de limpeza.');
        if (st.arm[e.id]) return errado(nome, 'Já tem armadura. Agora o betão de limpeza já não entra por baixo!');
        const fazer = (el) => { st.limpeza[el.id] = true; if (!st.fundoLimpo[el.id]) st.limpezaSemLimparFundo = true; G.gastar(volLimp(el) * PRECO.betaoLimpezaM3, 'Betão de limpeza'); G.horas(0.5); };
        const out = mesmos(o => !st.limpeza[o.id] && !st.arm[o.id]);
        return {
          t: nome, a: `Deitar 10 cm de betão de limpeza (${m(volLimp(e), 3)} m³)`, ok: true, run: () => { fazer(e); G.som('carrinho'); },
          lote: jaFez(o => st.limpeza[o.id]) && out.length ? { txt: `Fazer em todas as que faltam (${out.length})`, run: () => { out.forEach(fazer); G.som('carrinho'); } } : null,
        };
      }
      case 'armador': {
        if (st.betonado[e.id]) return errado(nome, 'Já está betonado.');
        if (!st.arm[e.id]) {
          const out = mesmos(o => o.tipo === e.tipo && !st.arm[o.id] && !st.betonado[o.id]);
          const ref = ELEMENTOS.find(o => o.tipo === e.tipo && st.arm[o.id]);
          return {
            t: nome, a: 'Escolher e colocar a armadura', ok: true, run: () => G.painel('kit', { el: e }),
            lote: ref && out.length ? { txt: `Pôr o mesmo kit (${KITS[e.tipo].find(k => k.id === st.arm[ref.id]).nome}) nos ${out.length} que faltam`, run: () => { out.forEach(o => colocarKit(o, st.arm[ref.id])); G.som('aco'); } } : null,
          };
        }
        if (e.tipo === 'sapata' && !st.esperas[e.id]) {
          const out = mesmos(o => o.tipo === 'sapata' && st.arm[o.id] && !st.esperas[o.id] && !st.betonado[o.id]);
          const fazer = (el) => { st.esperas[el.id] = true; G.gastar(PRECO.esperas, 'Arranques'); G.horas(0.5); };
          return {
            t: nome, a: 'Colocar os arranques do pilar (4Ø12 + estribos)', ok: true, run: () => { fazer(e); G.som('aco'); },
            lote: jaFez(o => st.esperas[o.id]) && out.length ? { txt: `Pôr arranques nas ${out.length} que faltam`, run: () => { out.forEach(fazer); G.som('aco'); } } : null,
          };
        }
        return errado(nome, 'A armadura deste elemento está completa.');
      }
      case 'espacadores': {
        if (!st.arm[e.id]) return errado(nome, 'Primeiro a armadura, depois os espaçadores levantam-na.');
        if (st.betonado[e.id]) return errado(nome, 'Já está betonado. Agora é tarde para espaçadores!');
        if (st.espac[e.id]) return errado(nome, 'Já tem espaçadores.');
        const out = mesmos(o => st.arm[o.id] && !st.espac[o.id] && !st.betonado[o.id]);
        const fazer = (el) => { st.espac[el.id] = true; G.gastar(PRECO.espacadoresElem, 'Espaçadores'); G.horas(0.2); };
        return {
          t: nome, a: 'Calçar a armadura com espaçadores de 5 cm', ok: true, run: () => { fazer(e); G.som('clique'); },
          lote: jaFez(o => st.espac[o.id]) && out.length ? { txt: `Calçar os ${out.length} que faltam`, run: () => { out.forEach(fazer); G.som('clique'); } } : null,
        };
      }
      case 'calha': {
        if (!st.betao.camiao) return errado(nome, 'Não há betão na obra. Encomenda-o pelo telefone do contentor.');
        if (st.betonado[e.id]) return errado(nome, 'Já está betonado.');
        const v = volElem(e) * (1 + Math.max(0, st.prof[e.id] - COTA_FUND) / H_ELEM_REF);
        const fazer = (el) => {
          const vv = volElem(el) * (1 + Math.max(0, st.prof[el.id] - COTA_FUND) / H_ELEM_REF);
          if (st.betao.restante + 1e-6 < vv) return false;
          st.betao.restante = Math.max(0, st.betao.restante - vv); st.betonado[el.id] = true; st.betonadoDia[el.id] = st.dia; st.ultimaBetonagem = st.dia; G.horas(0.3);
          return true;
        };
        if (st.betao.restante + 1e-6 < v) return {
          t: nome, a: `Não chega! Faltam ${m(v - st.betao.restante, 2)} m³ para este elemento.`, ok: true, run: () => {
            st.betao.falta = true; G.som('erro');
            G.fala('Acabou o betão! Tens de pedir outra autobetoneira. Enquanto não chega, o betão já deitado começa a fazer presa, e fica uma junta de betonagem que não estava prevista. Para a próxima, calcula o volume com margem.');
          },
        };
        const out = mesmos(o => !st.betonado[o.id]);
        return {
          t: nome, a: `Betonar (${m(v, 2)} m³) · no tambor: ${m(st.betao.restante, 2)} m³` + (st.arm[e.id] ? '' : ' · SEM ARMADURA!'), ok: true,
          run: () => { fazer(e); G.som('betao'); if (!st.arm[e.id]) G.toast('Betonaste sem armadura…', 'bad'); },
          lote: jaFez(o => st.betonado[o.id]) && out.length ? { txt: `Betonar os ${out.length} que faltam`, run: () => { let n = 0; for (const o of out) { if (!fazer(o)) { st.betao.falta = true; G.toast('O betão acabou a meio!', 'bad'); break; } n++; } G.som('betao'); } } : null,
        };
      }
      case 'vibrador': {
        if (!st.betonado[e.id]) return errado(nome, 'Só se vibra betão fresco, logo depois de betonar.');
        if (st.vibrado[e.id]) return errado(nome, 'Já está vibrado.');
        if (st.betonadoDia[e.id] !== st.dia) return errado(nome, 'Tarde demais: o betão já fez presa. A agulha já não entra.');
        const out = mesmos(o => st.betonado[o.id] && !st.vibrado[o.id] && st.betonadoDia[o.id] === st.dia);
        const fazer = (el) => { st.vibrado[el.id] = true; G.horas(0.15); if (st.vibradorDia !== st.dia) { st.vibradorDia = st.dia; G.gastar(PRECO.vibradorDia, 'Aluguer do vibrador'); } };
        return {
          t: nome, a: 'Vibrar: agulha na vertical a cada 40–50 cm, 5–15 s', ok: true, run: () => { fazer(e); G.som('vibrar'); },
          lote: jaFez(o => st.vibrado[o.id]) && out.length ? { txt: `Vibrar os ${out.length} que faltam`, run: () => { out.forEach(fazer); G.som('vibrar'); } } : null,
        };
      }
      case 'mangueira': {
        if (!ELEMENTOS.some(o => st.betonado[o.id])) return errado(nome, 'Ainda não há betão para curar.');
        if (st.regas.length >= 7) return errado(nome, 'A cura de 7 dias está cumprida.');
        const manter = st.regas.length < 6 ? { txt: `Manter a cura até 7 dias`, run: () => { if (!st.regas.includes(st.dia)) st.regas.push(st.dia); while (st.regas.length < 7) { G.terminarDia(true); st.regas.push(st.dia); G.gastar(PRECO.regaDia, 'Água'); } G.som('agua'); G.toast('7 dias de cura cumpridos.', 'ok'); } } : null;
        if (st.regas.includes(st.dia)) return {
          t: nome, a: `Hoje já regaste (${st.regas.length} de 7). Terminar o dia e regar amanhã`, ok: true,
          run: () => { G.terminarDia(true); st.regas.push(st.dia); G.gastar(PRECO.regaDia, 'Água'); G.horas(0.5); G.som('agua'); G.toast(`Dia ${st.dia}: betão regado.`, 'info'); }, lote: manter,
        };
        return {
          t: nome, a: `Regar o betão (cura: dia ${st.regas.length + 1} de 7)`, ok: true,
          run: () => { st.regas.push(st.dia); G.gastar(PRECO.regaDia, 'Água'); G.horas(0.5); G.som('agua'); },
          lote: st.regas.length >= 1 ? manter : null,
        };
      }
      case 'fita': return {
        t: nome, a: 'Ver medidas e estado', ok: true, run: () => {
          G.som('fita');
          const kit = st.arm[e.id] ? KITS[e.tipo].find(k => k.id === st.arm[e.id]).nome : 'sem armadura';
          G.toast(`${e.id}: ${m(e.sx)} × ${m(e.sz)} × ${m(H_ELEM_REF)} m · ${m(volElem(e), 3)} m³ · ${kit}`, 'info');
        },
      };
      case 'escavadora': case 'pa': case 'cal': return errado(nome, 'A escavação já foi aprovada. Agora são as fundações.');
    }
    return naoServe(nome, f);
  }

  function colocarKit(el, kitId) {
    const st = S(), kit = KITS[el.tipo].find(k => k.id === kitId);
    st.arm[el.id] = kitId; G.gastar(kit.kg * PRECO.acoKg, 'Aço A500 NR'); G.horas(0.6);
  }

  return { acao, colocarKit };
}
const H_ELEM_REF = 0.40;

export function avaliar(st, faseIdx) {
  const F = FASES[faseIdx];
  const res = F.itens.map(it => { const [r, txt] = it.ver(st); return { it, r, txt, pts: r === 2 ? it.w : r === 1 ? Math.round(it.w / 2) : 0 }; });
  return { res, nota: res.reduce((s, x) => s + x.pts, 0) };
}
export const custoFix = (fix, st) => typeof fix.c === 'function' ? fix.c(st) : fix.c;
