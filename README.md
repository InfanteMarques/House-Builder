# Obra Feita

Simulador de construção em primeira pessoa (3D, no browser) para aprender a fazer uma obra em Portugal, do terreno aos acabamentos. Pensado para tablet Android na horizontal; também funciona no computador.

## Fatia 1 (atual): terreno e fundações

Constrói as fundações de um anexo de 3,90 × 4,90 m:

1. **Segurança:** vestir o EPI.
2. **Terreno:** desmatação, decapagem da terra vegetal, implantação com estacas e verificação da esquadria (lados e diagonais), cavaletes com fios, marcação a cal, escavação até à cota de fundação e limpeza do fundo.
3. **Vistoria do fiscal:** nota de 0 a 100. Abaixo de 70 é preciso corrigir, e cada correção tem custo e dias.
4. **Fundações:** betão de limpeza, armaduras segundo a planta (Ø12, estribos Ø6), espaçadores, arranques dos pilares, cálculo e encomenda do betão (m³), betonagem, vibração e cura de 7 dias.
5. **Vistoria final da fatia.**

Tudo se faz à mão, em primeira pessoa, com as mãos à vista (estilo blocos): cortar arbustos com a roçadora, levar pedras no carrinho, cravar estacas com a maceta, pregar os cavaletes (minijogo de pontaria), pintar a marcação com cal, conduzir e operar a mini-escavadora (lâmina para decapar, braço e balde com comandos ISO), limpar o fundo à pá, despejar o betão com a calha, vibrar e regar. Depois de fazeres uma tarefa repetitiva uma vez, podes pagar a um ajudante para fazer as restantes.

O Sr. Armando (encarregado) guia o jogador. O **Caderno de obra** tem as tarefas, a planta de fundações, fichas técnicas com normas e números reais (Eurocódigo 2, NP EN 206, Decreto-Lei 273/2003, …) e um glossário.

## Controlos

- **Tablet:** arrastar à esquerda para andar (joystick) e à direita para olhar. Tocar num objeto para usar a ferramenta escolhida. Nos trabalhos contínuos (cortar, pintar, escavar à pá, betonar, regar) mantém-se o dedo premido no sítio, ou o botão MANTER.
- **Mini-escavadora:** sobe-se com as Mãos. Dois joysticks no ecrã (padrão ISO), botões para Braço/Lagartas, lâmina, vista (cabine ou exterior) e sair.
- **PC:** WASD para andar, arrastar o rato para olhar, clique ou E (manter) para usar, R para chamar o ajudante, 1–0 para as ferramentas, C para o caderno. Na máquina: WASD (joystick esquerdo) e setas (joystick direito).

## Como correr

São ficheiros estáticos, sem build. O three.js carrega do jsDelivr:

```
python3 -m http.server 8000
# abrir http://localhost:8000
```

O progresso fica gravado no `localStorage` do dispositivo.

## Estrutura

- `index.html`: interface (HUD, painéis) e estilos.
- `js/main.js`: arranque, ciclo de jogo, interação.
- `js/world.js` e `js/terrain.js`: cena 3D (estaleiro, terreno escavável em células de 5 cm, elementos da obra).
- `js/escavadora.js`: mini-escavadora articulada (lagartas, lâmina, torre, lança, braço, balde) e a física simples de cavar e despejar.
- `js/maos.js`: mãos em primeira pessoa e ferramentas, com animações.
- `js/obra.js`: lógica das fases, ações por ferramenta e critérios das vistorias.
- `js/state.js`: projeto (medidas, kits de armadura, preços indicativos) e gravação.
- `js/fichas.js`: conteúdo didático (fichas, glossário, planta).
- `js/ui.js`, `js/controls.js`, `js/audio.js`, `js/textures.js`.

## Próximas fatias

2. Estrutura (pilares, vigas, laje) e alvenaria de tijolo.
3. Eletricidade (RTIEBT), em detalhe.
4. Canalização (água e esgotos), em detalhe.
5. Cobertura, reboco e acabamentos.

Os preços e valores são indicativos e servem para aprender. Numa obra real mandam o projeto e o diretor de obra.
