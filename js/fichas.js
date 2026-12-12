// Conteúdo didático: fichas técnicas por tarefa, glossário e planta de fundações.
// Valores indicativos para aprendizagem; numa obra real manda sempre o projeto e o diretor de obra.

const num = (arr) => `<div class="num">${arr.map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join('')}</div>`;

export const FICHAS = {
  epi: { t: 'Segurança e EPI', h: `
<p>EPI quer dizer <b>Equipamento de Proteção Individual</b>. Numa obra em Portugal, ninguém entra no estaleiro sem o mínimo: capacete, botas de biqueira e palmilha de aço e colete refletor. Luvas e óculos usam-se conforme a tarefa.</p>
${num([['EN 397', 'capacete de obra'], ['S3', 'botas: biqueira + palmilha de aço + impermeáveis'], ['EN ISO 20471', 'colete de alta visibilidade']])}
<h4>Na obra real</h4>
<ul><li>A obra tem um <b>Plano de Segurança e Saúde (PSS)</b>, exigido pelo Decreto-Lei 273/2003 (estaleiros temporários ou móveis).</li>
<li>Na entrada há a <b>placa de obra</b> com o n.º da licença, o dono de obra e o diretor de obra. É obrigatória.</li>
<li>O <b>livro de obra</b> regista o que se faz e as visitas da fiscalização.</li>
<li>Protetores auriculares para a rebarbadora, o martelo pneumático e o vibrador. Máscara para o pó de corte (sílica).</li></ul>
<div class="alerta">Um trabalhador sem EPI pode ser mandado sair da obra, e a empresa pode ser multada pela ACT (Autoridade para as Condições do Trabalho).</div>` },

  projeto: { t: 'Ler o projeto (planta de fundações)', h: `
<p>Na obra trabalha-se <b>sempre a partir do projeto</b>. O projeto de estabilidade (estruturas) diz as dimensões de cada sapata e viga, as armaduras e a classe do betão. Quem lê bem a planta evita a maior parte dos erros.</p>
<h4>Como ler</h4>
<ul><li><b>S1…S4</b> são sapatas (pés das colunas). <b>VF1…VF4</b> são vigas de fundação (lintéis) que ligam as sapatas.</li>
<li>As cotas estão em metros. "0,80 × 0,80 × 0,40" quer dizer largura × comprimento × altura.</li>
<li>"Ø12 // 0,15" lê-se "varões de 12 mm de diâmetro, espaçados de 15 em 15 cm".</li>
<li>"4Ø12 + est. Ø6 // 0,15" quer dizer 4 varões de 12 mm a todo o comprimento, mais estribos (anéis) de 6 mm a cada 15 cm.</li>
<li>"C25/30 XC2" é a classe do betão: resistência 25 MPa (cilindro) / 30 MPa (cubo), ambiente XC2 (enterrado, húmido).</li></ul>` },

  limpeza: { t: 'Limpeza e desmatação', h: `
<p>Antes de tudo, retira-se do terreno a vegetação (arbustos, raízes) e as pedras grandes. Raízes e matéria orgânica apodrecem com o tempo e deixam vazios por baixo da construção, que acaba por abater.</p>
<h4>Na obra real</h4>
<ul><li>Faz-se com roçadora, motosserra ou com a própria máquina, se houver muito mato.</li>
<li>Árvores protegidas (sobreiro, azinheira) <b>não se podem cortar</b> sem autorização (ICNF).</li>
<li>Os resíduos verdes vão para um operador licenciado ou compostagem. Não se queimam na obra.</li></ul>` },

  decapagem: { t: 'Decapagem da terra vegetal', h: `
<p><b>Decapar</b> é tirar a camada de cima do terreno, a <b>terra vegetal</b>. É escura, cheia de raízes e matéria orgânica, e não aguenta cargas. Por baixo está o terreno "natural", mais firme.</p>
${num([['15–30 cm', 'espessura típica da terra vegetal'], ['20 cm', 'neste projeto']])}
<h4>Na obra real</h4>
<ul><li>A terra vegetal guarda-se num monte à parte, porque é boa para o jardim no fim da obra.</li>
<li>Só depois de decapar se faz a implantação. Se pusesses as estacas antes, a máquina arrancava-as.</li></ul>` },

  implantacao: { t: 'Implantação e esquadria', h: `
<p><b>Implantar</b> é marcar no terreno onde a construção fica exatamente, com estacas nos cantos, a partir da planta de implantação e dos alinhamentos aprovados na Câmara.</p>
<h4>Verificar a esquadria (ângulos retos)</h4>
<ul><li>Num retângulo, as <b>duas diagonais têm de ser iguais</b>. Se não forem, os cantos não estão a 90°.</li>
<li>Regra do <b>3-4-5</b>: medes 3 m num lado e 4 m no outro a partir do canto. A distância entre essas duas marcas tem de dar 5 m.</li></ul>
${num([['3,90 m', 'lado curto (A–B)'], ['4,90 m', 'lado comprido (B–C)'], ['6,26 m', 'diagonal (√(3,9²+4,9²))'], ['± 1 cm', 'tolerância neste jogo']])}
<h4>Na obra real</h4><ul><li>Em obras maiores, a implantação é feita por um <b>topógrafo</b> com estação total, a partir de marcos de referência.</li></ul>` },

  cavaletes: { t: 'Cavaletes (réguas) de implantação', h: `
<p>As estacas dos cantos ficam exatamente onde se vai escavar, por isso desaparecem quando a máquina entra. Para não perder a implantação, montam-se <b>cavaletes</b>: tábuas pregadas em estacas, cerca de 1 a 1,5 m <b>para fora</b> da obra. Nelas esticam-se <b>fios (linhas)</b> que passam exatamente sobre os alinhamentos das paredes.</p>
<ul><li>Com os fios esticados, em qualquer momento sabes onde fica cada face, mesmo com as valas abertas.</li>
<li>Os cavaletes também servem de referência de nível: a tábua fica todo à mesma cota, verificada com o nível.</li></ul>
<div class="alerta">Escavar sem cavaletes é perder as referências. Depois é preciso refazer a implantação com as valas já abertas.</div>` },

  marcacao: { t: 'Marcação das escavações', h: `
<p>Com os fios dos cavaletes esticados, baixa-se cada alinhamento ao chão com um fio de prumo e marca-se o contorno de cada sapata e vala com <b>cal</b> ou tinta em spray. É por essa marcação que o manobrador da máquina escava.</p>
<ul><li>Se a implantação estiver fora de esquadria, a marcação também fica torta, e tudo o que se faz depois herda o erro.</li></ul>` },

  escavacao: { t: 'Escavação de sapatas e valas', h: `
<p>A escavação vai até ao <b>terreno firme</b>, à cota de fundação definida no projeto, com base no estudo geotécnico ou na observação do terreno.</p>
${num([['0,80 m', 'abaixo do terreno decapado (neste projeto)'], ['1,00 m', 'abaixo do terreno original'], ['~45 L', 'balde de uma mini-escavadora de 1,5 t']])}
<h4>Como se opera a mini-escavadora (comandos ISO)</h4>
<ul><li><b>Joystick esquerdo:</b> para a frente/trás estende ou recolhe o braço; para os lados roda a torre.</li>
<li><b>Joystick direito:</b> para a frente/trás desce ou sobe a lança; para os lados fecha (cava) ou abre (despeja) o balde.</li>
<li><b>Ciclo de escavação:</b> balde aberto, desce a lança até os dentes entrarem na terra, recolhe o braço e fecha o balde ao mesmo tempo (a terra enche o balde), sobe a lança, roda para o monte e abre o balde.</li>
<li>Escava por camadas de 20 a 35 cm. Mede com a fita a meio do trabalho, para não passares a cota.</li>
<li>As terras vão para o monte, longe do bordo das valas. Nunca as despejes para dentro da obra.</li></ul>
<h4>Erros comuns</h4>
<ul><li><b>Escavar de menos</b>: a fundação fica em terreno fraco, a casa assenta e fissura.</li>
<li><b>Escavar de mais</b>: não é perigoso, mas gasta-se mais betão para encher (betão pobre ou de limpeza).</li></ul>
<div class="alerta">Segurança: valas com mais de 1,20 m de profundidade têm de ser entivadas (escoradas) ou abertas com talude (Decreto n.º 41821/58). As terras escavadas ficam a pelo menos 0,60 m do bordo da vala.</div>` },

  fundo: { t: 'Limpeza do fundo das escavações', h: `
<p>A máquina deixa terra solta no fundo. Esta terra não está compactada, por isso, se ficar debaixo da fundação, vai abater. O fundo limpa-se à pá até aparecer o terreno firme e regulariza-se (fica plano e nivelado).</p>
<ul><li>Se chover e o fundo ficar com lama, volta-se a limpar antes de betonar.</li></ul>` },

  betaoLimpeza: { t: 'Betão de limpeza (regularização)', h: `
<p>É uma camada fina de betão pobre, deitada no fundo das escavações <b>antes</b> das armaduras.</p>
${num([['5–10 cm', 'espessura'], ['C12/15', 'classe típica']])}
<h4>Para que serve</h4>
<ul><li>Cria uma base limpa e plana para assentar as armaduras.</li>
<li>Impede que o aço fique em contacto com a terra, onde enferruja.</li>
<li>Evita que a terra contamine o betão da sapata.</li></ul>` },

  armaduras: { t: 'Armaduras (ferro)', h: `
<p>O betão resiste muito bem à compressão, mas mal à tração. O <b>aço</b> (o "ferro", na linguagem da obra) é que aguenta a tração. Juntos formam o <b>betão armado</b>.</p>
${num([['A500 NR', 'aço nervurado, tensão de cedência 500 MPa'], ['0,888 kg/m', 'peso do varão Ø12'], ['0,222 kg/m', 'peso do varão Ø6']])}
<h4>Na obra real</h4>
<ul><li>As armaduras chegam muitas vezes já cortadas e dobradas de uma oficina de moldagem, conforme a lista do projeto.</li>
<li>Os varões atam-se com <b>arame recozido</b> e alicate de armador.</li>
<li>Usar menos aço do que o projeto pede compromete a segurança. Usar mais é desperdício e pode impedir o betão de envolver bem os varões.</li></ul>
<div class="alerta">O projeto manda. Na dúvida, pergunta ao diretor de obra. Nunca "a olho".</div>` },

  espacadores: { t: 'Espaçadores e recobrimento', h: `
<p>O <b>recobrimento</b> é a espessura de betão entre o aço e a face exterior da peça. É ele que protege o aço da ferrugem e do fogo. Para garantir o recobrimento, as armaduras assentam em <b>espaçadores</b> (calços de plástico ou de argamassa).</p>
${num([['4–5 cm', 'recobrimento sobre betão de limpeza'], ['7,5 cm', 'se o betão for deitado diretamente sobre a terra']])}
<p>Referência: Eurocódigo 2 (NP EN 1992-1-1). Sem espaçadores, os varões ficam encostados ao fundo, sem betão por baixo, e a ferrugem começa por aí.</p>` },

  arranques: { t: 'Arranques (esperas) dos pilares', h: `
<p>Os <b>arranques</b> (ou "esperas") são os varões que saem da sapata para cima. Depois liga-se a eles a armadura do pilar, por sobreposição.</p>
${num([['4Ø12', 'arranques de cada pilar neste projeto'], ['≈ 50 Ø', 'comprimento de sobreposição (≈ 60 cm para Ø12)']])}
<div class="alerta">Esquecer os arranques é um erro grave: depois de betonar, a solução é furar o betão e selar varões com resina (buchas químicas), com cálculo do engenheiro. Isto custa dinheiro e tempo.</div>` },

  encomenda: { t: 'Encomendar o betão (cálculo de volume)', h: `
<p>O betão chega <b>pronto</b> numa autobetoneira ("camião do betão"). Encomenda-se em m³, por isso é preciso <b>calcular o volume</b>:</p>
<p><b>Volume = comprimento × largura × altura</b></p>
<table class="t"><tr><th>Elemento</th><th>Cálculo</th><th>m³</th></tr>
<tr><td>4 sapatas</td><td>4 × 0,80 × 0,80 × 0,40</td><td>1,024</td></tr>
<tr><td>VF1 e VF2</td><td>2 × 3,80 × 0,30 × 0,40</td><td>0,912</td></tr>
<tr><td>VF3 e VF4</td><td>2 × 2,80 × 0,30 × 0,40</td><td>0,672</td></tr>
<tr><td><b>Total</b></td><td></td><td><b>2,608</b></td></tr></table>
<p>Junta-se sempre uma <b>margem de 5 a 10 %</b> para perdas e irregularidades das escavações. Aqui dá ≈ 2,8 m³.</p>
<h4>Como se pede o betão</h4>
<p>Exemplo: <b>"C25/30 XC2 (P) Cl 0,4 Dmáx 22 S3"</b>, segundo a NP EN 206 e a especificação LNEC E 464.</p>
<ul><li>C25/30: classe de resistência.</li><li>XC2: classe de exposição (fundações enterradas).</li><li>Cl 0,4: teor máximo de cloretos.</li><li>Dmáx 22: tamanho máximo da brita, em mm.</li><li>S3: consistência (abaixamento médio, trabalhável).</li></ul>
<div class="alerta">Se faltar betão, a segunda autobetoneira demora. Entretanto, o betão já colocado começa a endurecer e fica uma <b>junta fria</b>, um ponto fraco. Se sobrar betão, paga-se na mesma.</div>` },

  betonagem: { t: 'Betonagem', h: `
<p>Deitar o betão nas cofragens ou escavações chama-se <b>betonar</b>. Antes de betonar, o diretor de obra ou a fiscalização <b>verifica as armaduras</b>.</p>
<ul><li>Coloca-se o betão perto do sítio final, sem o fazer "correr" grandes distâncias, porque a brita separa-se (segregação).</li>
<li>Não se deixa cair o betão de mais de 1,5–2 m de altura.</li>
<li>Regra prática: o betão pronto deve ser colocado até cerca de 1h30 depois de fabricado. Nunca se lhe junta água "para ficar mais mole".</li></ul>` },

  vibracao: { t: 'Vibração do betão', h: `
<p>O betão fresco tem bolhas de ar. A <b>agulha vibradora</b> faz o betão assentar, sair o ar e envolver bem as armaduras.</p>
<ul><li>Mete-se a agulha na vertical, a cada <b>40–50 cm</b>, durante <b>5–15 segundos</b>, até deixarem de sair bolhas à superfície.</li>
<li>Não se encosta a agulha às armaduras, nem se usa para "empurrar" o betão de lado.</li>
<li>Tem de ser feita <b>logo</b>, com o betão fresco. Depois de começar a presa já não serve.</li></ul>
<div class="alerta">Betão mal vibrado fica com <b>"chochos"</b> (ninhos de brita): vazios onde o aço fica exposto.</div>` },

  cura: { t: 'Cura do betão', h: `
<p>O betão não "seca": <b>endurece por reação química do cimento com a água</b> (hidratação). Se a água evaporar cedo demais, sobretudo com calor ou vento, o betão fica mais fraco e fissura por retração.</p>
${num([['≥ 7 dias', 'manter húmido (regar, tapar)'], ['≈ 70 %', 'resistência aos 7 dias'], ['28 dias', 'resistência de projeto']])}
<p>Faz-se regando várias vezes ao dia, tapando com plástico ou serapilheira molhada, ou com produtos de cura (NP EN 13670).</p>` },

  vistoria: { t: 'Vistoria e fiscalização', h: `
<p>No fim de cada fase, a <b>fiscalização</b> verifica se a obra cumpre o projeto e as regras. O fiscal é um técnico que representa o dono de obra. A Câmara Municipal também pode inspecionar.</p>
<ul><li>As não conformidades ficam registadas e corrigem-se antes de avançar.</li>
<li>Numa obra real, algumas correções custam muito mais do que fazer bem à primeira. É isso que o jogo te quer mostrar.</li></ul>` },
};

export const GLOSSARIO = [
  ['Alinhamento', 'Linha que define onde fica a face da construção. É aprovada pela Câmara.'],
  ['Arame recozido', 'Arame macio usado para atar os varões das armaduras.'],
  ['Armadura', 'Conjunto de varões de aço dentro do betão.'],
  ['Arranque / espera', 'Varões que ficam de fora para ligar ao elemento seguinte (ex.: pilar).'],
  ['Autobetoneira', 'Camião com tambor rotativo que traz o betão pronto da central.'],
  ['Betão armado', 'Betão com armaduras de aço. O betão resiste à compressão e o aço à tração.'],
  ['Betão de limpeza', 'Camada fina de betão pobre no fundo das escavações.'],
  ['Betonar', 'Colocar o betão.'],
  ['Cavalete', 'Tábua em estacas, fora da obra, onde se prendem os fios dos alinhamentos.'],
  ['Chocho / ninho de brita', 'Vazio no betão por falta de vibração.'],
  ['Cofragem', 'Molde (madeira ou metal) onde se deita o betão.'],
  ['Cota', 'Altura ou medida de referência num desenho ou na obra.'],
  ['Cura', 'Manter o betão húmido nos primeiros dias para endurecer bem.'],
  ['Decapagem', 'Remoção da camada superficial de terra vegetal.'],
  ['Diretor de obra', 'Técnico responsável pela execução da obra pelo lado do empreiteiro.'],
  ['Encarregado', 'Quem organiza o dia a dia da obra e as equipas.'],
  ['Entivação', 'Escoramento das paredes de uma vala para não desabarem.'],
  ['EPI', 'Equipamento de Proteção Individual.'],
  ['Espaçador', 'Calço que garante o recobrimento das armaduras.'],
  ['Esquadria', 'Estar em ângulo reto (90°).'],
  ['Estribo', 'Anel de varão fino que abraça os varões longitudinais de vigas e pilares.'],
  ['Fiscal', 'Técnico que verifica a obra em nome do dono de obra.'],
  ['Implantação', 'Marcar no terreno a posição exata da construção.'],
  ['Junta fria', 'Ligação fraca entre betão já endurecido e betão novo.'],
  ['Livro de obra', 'Registo oficial dos acontecimentos da obra.'],
  ['m³', 'Metro cúbico: 1 m × 1 m × 1 m. Unidade do betão e das terras.'],
  ['Presa', 'Início do endurecimento do betão (horas depois da amassadura).'],
  ['Recobrimento', 'Espessura de betão entre o aço e a superfície.'],
  ['Sapata', 'Fundação alargada debaixo de um pilar, que distribui a carga pelo terreno.'],
  ['Segregação', 'Separação da brita e da pasta de cimento, por queda ou transporte mal feito.'],
  ['Varão', 'Barra de aço das armaduras. Ø12 = 12 mm de diâmetro.'],
  ['Viga de fundação (lintel)', 'Viga enterrada que liga as sapatas e recebe as paredes.'],
  ['Vibrador (agulha)', 'Ferramenta que faz vibrar o betão para tirar o ar.'],
];

// Planta de fundações em SVG (escala: 1 m = 70 px)
export function plantaSVG() {
  const k = 70, ox = 230, oy = 230;
  const r = (x, z, w, d, cls, lab) => `<rect x="${ox + (x - w / 2) * k}" y="${oy + (z - d / 2) * k}" width="${w * k}" height="${d * k}" class="${cls}"/>` + (lab ? `<text x="${ox + x * k}" y="${oy + z * k + 5}" text-anchor="middle">${lab}</text>` : '');
  const els = [[-1.8, -2.3, 'S1'], [1.8, -2.3, 'S2'], [1.8, 2.3, 'S3'], [-1.8, 2.3, 'S4']];
  return `<svg viewBox="0 0 770 470" style="width:100%;max-width:760px;background:#f4f1ea;border-radius:10px">
<style>.s{fill:#cfcac0;stroke:#1b1d1f;stroke-width:2}.v{fill:#e2ddd2;stroke:#1b1d1f;stroke-width:1.5}.p{fill:#1b1d1f}text{font:600 14px Barlow,sans-serif;fill:#1b1d1f}.c{stroke:#c0392b;stroke-width:1;fill:none}.ct{fill:#c0392b;font-size:12px}</style>
${r(-1.8, 0, 0.3, 3.8, 'v', 'VF1')}${r(1.8, 0, 0.3, 3.8, 'v', 'VF2')}${r(0, -2.3, 2.8, 0.3, 'v', 'VF3')}${r(0, 2.3, 2.8, 0.3, 'v', 'VF4')}
${els.map(([x, z, l]) => r(x, z, 0.8, 0.8, 's', '') + r(x, z, 0.3, 0.3, 'p', '') + `<text x="${ox + x * k + (x < 0 ? -38 : 38)}" y="${oy + z * k + (z < 0 ? -34 : 44)}" text-anchor="middle">${l}</text>`).join('')}
<path class="c" d="M${ox - 1.95 * k} ${oy + 2.95 * k}h${3.9 * k}M${ox - 1.95 * k} ${oy + 2.85 * k}v20M${ox + 1.95 * k} ${oy + 2.85 * k}v20"/>
<text class="ct" x="${ox}" y="${oy + 2.95 * k + 16}" text-anchor="middle">3,90 (faces exteriores dos pilares)</text>
<path class="c" d="M${ox + 2.75 * k} ${oy - 2.45 * k}v${4.9 * k}M${ox + 2.65 * k} ${oy - 2.45 * k}h20M${ox + 2.65 * k} ${oy + 2.45 * k}h20"/>
<text class="ct" x="${ox + 2.75 * k + 8}" y="${oy}" >4,90</text>
<text x="490" y="40">QUADRO DE ELEMENTOS</text>
<text x="490" y="70" style="font-size:12px">S1–S4: 0,80×0,80×0,40</text>
<text x="490" y="88" style="font-size:12px">malha inf. Ø12 // 0,15</text>
<text x="490" y="106" style="font-size:12px">arranques 4Ø12 (pilar 0,30×0,30)</text>
<text x="490" y="136" style="font-size:12px">VF1–VF4: 0,30×0,40</text>
<text x="490" y="154" style="font-size:12px">4Ø12 + est. Ø6 // 0,15</text>
<text x="490" y="184" style="font-size:12px">Betão: C25/30 XC2 S3 D22</text>
<text x="490" y="202" style="font-size:12px">Aço: A500 NR</text>
<text x="490" y="220" style="font-size:12px">Limpeza: 0,10 C12/15</text>
<text x="490" y="238" style="font-size:12px">Recobrimento: 5 cm</text>
<text x="490" y="268" style="font-size:12px">Cota de fundação:</text>
<text x="490" y="286" style="font-size:12px">−0,80 m (terreno decapado)</text>
<text x="490" y="440" style="font-size:11px">Planta de fundações · esc. 1:50 (indicativa)</text>
</svg>`;
}
