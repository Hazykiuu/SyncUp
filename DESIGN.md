---
name: SyncUp
description: Histórico de escuta virando stories e pôsteres para comparar com os amigos.
colors:
  canvas: "#0a0a0c"
  surface-1: "#121212"
  surface-2: "#181818"
  text: "#ffffff"
  text-sub: "#b3b3b3"
  text-faint: "#8a8a8a"
  hairline: "rgba(255,255,255,.1)"
  person-a-green: "#1ed760"
  person-a-green-hover: "#3be477"
  person-b-lilac: "#c4b7ff"
  together-pink: "#f573a0"
  campo-boa: "#4f1430"
  campo-media: "#542514"
  campo-baixa: "#1f2430"
  campo-alta: "#2a1d63"
  battle-orange: "#ffa42b"
  medal-gold: "#f5c542"
  medal-silver: "#c9d1d9"
  medal-bronze: "#d08b4f"
typography:
  display:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 7vw, 5rem)"
    fontWeight: 900
    lineHeight: 0.95
    letterSpacing: "-0.045em"
  headline:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "clamp(2rem, 4.2vw, 3.2rem)"
    fontWeight: 900
    lineHeight: 1.04
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 800
    lineHeight: 1.3
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "0.85rem"
    fontWeight: 700
rounded:
  cover: "4px"
  field: "12px"
  card: "26px"
  pill: "9999px"
spacing:
  e1: "0.25rem"
  e2: "0.5rem"
  e3: "0.75rem"
  e4: "1rem"
  e5: "1.5rem"
  e6: "2rem"
  e7: "3rem"
components:
  button-primary:
    backgroundColor: "{colors.person-a-green}"
    textColor: "#000000"
    rounded: "{rounded.pill}"
    padding: "0.4rem 1.5rem"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.person-a-green-hover}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
    padding: "0.875rem 1.5rem"
  card:
    backgroundColor: "{colors.surface-2}"
    rounded: "{rounded.card}"
    padding: "{spacing.e4}"
  input:
    backgroundColor: "rgba(0,0,0,.3)"
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
    padding: "0.5rem 0.75rem"
    height: "44px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.text-sub}"
    rounded: "{rounded.pill}"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.text}"
    textColor: "#000000"
---

# Design System: SyncUp

<!-- Registro do mundo visual da V2.0 (commits d02a555 a e0e7f95): faixas de campo, Verde É Você e anti-slop com tom musical. -->

## Overview

**Creative North Star: "Encarte de disco"**

O SyncUp se lê como o encarte de um álbum ouvido de fone, à noite, com os amigos. As capas dos discos são as protagonistas: aparecem nítidas e inteiras, e a cor delas tinge o fundo do story. Cada modo tem um campo chapado, como uma faixa de encarte: vinho, cobre, ardósia e violeta. Ao redor, tipografia pesada e apertada (Figtree 900, tracking negativo) faz o papel dos créditos do encarte, e fios finos separam as seções no lugar de caixas.

O clima é noturno, caloroso e brincalhão. O exagero é bem-vindo, mas na dose certa: um momento grande por tela (o número gigante, a agulha do afinador, o pódio), com o resto calmo em volta. Tudo é escuro por padrão (`color-scheme: dark`). Não há luz ambiente nem brilho atrás das telas: a cor vem das capas, dos campos e das cores de pessoa.

Anti-referências confirmadas: a interface do Spotify (player falso, navegação dele, fundo ou brilho verde) e a "cara de IA" (degradê roxo genérico, grade de cartões iguais, vidro em tudo, emoji como ícone).

**Key Characteristics:**
- Capas nítidas como herói; o fundo do story herda a cor média da capa.
- Tipografia display em peso 900, apertada, com `text-wrap: balance`; números sempre em `tabular-nums`.
- Superfícies sólidas e escuras; vidro só no que flutua.
- Campos chapados por modo, sem degradê; degradê só na logo e no fio da tracklist.
- O que é música fica e fica claro (Lado A/B, faixas, tracklist); o padrão genérico sai.
- Cores com papel fixo: cada pessoa tem a sua cor.
- Um exagero por tela; movimento só com função.

## Colors

Noite quase preta, com três cores de pessoa que carregam significado e nunca são decoração.

### Primary
- **Verde Pessoa A** (`person-a-green`): a primeira pessoa de uma comparação, o botão principal, o foco do teclado e o selecionado. É o "você" (Verde É Você Rule), nunca um fundo. Ao passar o mouse, o botão clareia para `person-a-green-hover`.

### Secondary
- **Lilás Pessoa B** (`person-b-lilac`): a segunda pessoa, sempre em par com o verde. Também fecha o degradê da logo.

### Tertiary
- **Rosa Juntos** (`together-pink`): o que é dos dois (sintonia, Em sintonia, duetos do Match).
- **Laranja Batalha** (`battle-orange`): detalhes da Batalha dentro dos stories; não tinge mais a interface.
- **Campos** (`--campo-boa` vinho `#4f1430` na Dupla, `--campo-media` cobre `#542514` no Wrapped, `--campo-baixa` ardósia `#1f2430` na Batalha, `--campo-alta` violeta `#2a1d63` no Match, em `site/estilo.css`): os fundos chapados dos stories, que também viram as faixas dos modos na landing, os números, a jornada e o topo de cada modo no app. Na landing, cada faixa tem um `--destaque` claro para número, fatos e link.
- **Medalhas** (`medal-gold`, `medal-silver`, `medal-bronze`): só no pódio e no quadro de medalhas.

### Neutral
- **Noite** (`canvas`): o fundo de tudo.
- **Superfície 1 e 2** (`surface-1`, `surface-2`): degraus tonais; os cartões usam a 2.
- **Texto, Sub e Fraco** (`text`, `text-sub`, `text-faint`): os três níveis de texto. O Fraco só vale para texto auxiliar que passa de 4,5:1 sobre o fundo.
- **Fio** (`hairline`): bordas de 1 px e separadores.

### Named Rules
**The Cor de Pessoa Rule.** No app, verde é a pessoa A, lilás é a B e rosa é "juntos", em todos os modos, stories e pôsteres. Uma cor de pessoa nunca é usada só para enfeitar. Na landing, as cores da logo seguem a Logo Rule.

**The Logo Rule.** O degradê verde → violeta nasce nas 4 barras da logo (`--logo-1..4`, feitas com `color-mix`) e quer dizer "você → a outra pessoa". Fora da logo, o único degradê decorativo é o fio da tracklist. A cor da capa no fundo do story continua, porque vem da música. Os modos, os números e a jornada da landing usam os campos (Faixas de Campo Rule), e o texto que antes era em degradê agora é verde chapado.

**The Verde É Você Rule.** O verde é o aceno ao Spotify e quer dizer "você": o começo da logo, a pessoa A, o botão principal e a palavra da frase que fala com quem lê ("Quanto **você** e seus amigos combinam?"). Fica em traço, texto e botão sobre o preto, e no foco; nunca vira fundo, campo de cor, brilho ou destaque genérico (decisão de 09/12/2026). Por isso a aba ativa, o alternador, a fila atual, a barra do trecho e os links "ponte" ficam em branco, não em verde. A regra vale também nos stories. Em Horários da Dupla, o verde identifica a pessoa A na pílula vertical atrás do nome, sobre `#0c0b10`, e nunca vira fundo da tela.

**The Faixas de Campo Rule.** Cada modo tem o seu campo (vinho na Dupla, cobre no Wrapped, ardósia na Batalha, violeta no Match), sempre chapado, como uma faixa de encarte. Saíram a `--tinta` e a luz ambiente: nenhum modo tinge a interface com brilho, só com a faixa do campo.

## Typography

**Display Font:** Figtree (variável 300-900, arquivo local `site/assets/Figtree.ttf`), com fallback system-ui e sans-serif.
**Body Font:** Figtree.
**Label/Mono Font:** Figtree em caixa normal; monoespaçada só nas caixas de convite do Match.

**Character:** uma família só, que vai do corpo calmo em 400 até títulos em 900 apertados como letreiro de show. O contraste vem do peso e do tamanho, nunca de uma segunda fonte.

### Hierarchy
- **Display** (900, `clamp(2.4rem, 7vw, 5rem)` no app e `clamp(2.6rem, 7.5vw, 6.5rem)` nos respiros da landing, lh .95-.98, tracking -.045em): títulos de página e frases-respiro.
- **Headline** (900, `clamp(2rem, 4.2vw, 3.2rem)`, lh 1.04, -.04em): títulos de seção e dos modos.
- **Title** (800, 1.05-1.3rem, lh 1.3): títulos de cartão, de gráfico e de lista.
- **Body** (400, 1rem, lh 1.55, `text-wrap: pretty`): textos corridos; o sub da landing vai até `clamp(1.05rem, 1.4vw, 1.25rem)`.
- **Label** (700, .85-.9rem, caixa normal, cor `--sub`): rótulos de seção, de número, de coluna e do palco. Caixa alta com espaçamento só na telemetria e nos selos que copiam o kicker dos stories.
- **Story** (em `cqw`, relativo à largura do story): kicker 2.9cqw, título 10cqw, número gigante 19cqw, nome 12.5cqw em caixa alta, corpo 4.1cqw.

### Named Rules
**The Rótulo Único Rule.** Todo rótulo usa um estilo só: caixa normal, .85-.9rem, peso 700, cor `--sub`. Nada de caixa alta espaçada em rótulo comum.

**The Número Gigante Rule.** Os números são o exagero do SyncUp: peso 900, tracking -.04em, `tabular-nums`, e contando até o valor quando o movimento é permitido. Um por tela.

## Layout

A landing é editorial: `.shell` com até 80rem e laterais `clamp(1.25rem, 4vw, 3rem)`, seções empilhadas e separadas por fios e respiros, sem grade de cartões iguais. O app é mobile-first, com a escala de espaço `--e1..e7` (4 a 48 px). Os cartões têm `--pad-cartao` de 16 px e vão de 12 px, que sobem para 24 px e 16 px a partir de 900 px.

O ponto de quebra principal é 900 px. Abaixo dele, a barra de modos fica embaixo da tela (itens de 56 px). A partir dele, vira uma lateral de 15rem. O palco dos stories no PC entra a partir de 1240 px. Os stories são um quadro 9:16 de até 430 px com `container-type: inline-size`, e todo o conteúdo interno escala em `cqw`. Nada pode rolar de lado em 360 px.

## Elevation & Depth

Um sistema híbrido. A profundidade vem principalmente de degraus tonais (Noite → Superfície 1 → Superfície 2), das faixas chapadas de campo e de fios de 1 px. Não há luz ambiente, aura nem brilho atrás de painéis, stories ou resultado. As sombras são curtas e escuras, e o vidro fosco é reservado ao que flutua sobre o conteúdo.

### Shadow Vocabulary
- **Superfície** (`inset 0 1px 0 rgb(255 255 255 / .06), 0 1px 3px rgb(0 0 0 / .45)`): cartões `.superficie`, com um fio de luz no topo e uma sombra rente.
- **Flutuante** (`0 12px 32px -12px rgb(0 0 0 / .8)`): dock e placa do palco.
- **Vidro** (`--vidro-sombra`): a barra do topo da landing.
- **Capa** (`0 16px 48px -8px rgb(0 0 0 / .6)`): capas grandes fora dos stories.
- **Foco de campo** (`0 0 0 3px rgba(30,215,96,.25)`): anel do input em foco.

### Named Rules
**The Vidro Só Flutua Rule.** `backdrop-filter` só no topo, na barra de modos, no dock, nos controles dos stories e na placa do palco, e o blur real só com `(hover: hover) and (pointer: fine)`, porque o Redmi cai para 30-40 fps. O resto é superfície sólida, e com `prefers-reduced-transparency` o vidro também vira sólido.

**The Capa Nítida Rule.** Nunca blur, texto ou véu por cima de uma capa do Spotify. Da capa sai só a cor, que tinge o fundo do story.

## Shapes

Cantos generosos e consistentes: 26 px (`card`) para cartões, faixas de campo, o topo dos modos e o quadro dos stories, 12 px (`field`) para campos, área de soltar arquivo, botão de contorno, abas e itens da navegação, pílula para o botão verde (exceções que seguem pílula: o dock, a barra de pessoas da Batalha, o alternador e as etiquetas dos rankings, o selo do deck e o marcador da barra de modos), e 4 px para capas pequenas. Os blocos do pódio são a exceção (18 px em cima, 6 px embaixo). Bordas sempre de 1 px. Os avatares são iniciais em círculo, nunca fotos.

## Components

### Buttons
- **Shape:** o botão verde é pílula (`9999px`); o de contorno tem canto de 12 px. Altura mínima de 44 px (3.2rem no app).
- **Primary:** fundo verde e texto preto, .95rem/700. Opcionalmente leva uma `.seta` solta, preta, sem círculo.
- **Hover / Focus:** só em `(hover: hover)`: escala 1.03, verde mais claro e a seta andando 4 px para a direita. Pressionado: escala .97 em .1s. Foco: contorno verde de 3 px, afastado 3 px.
- **Ghost (contorno):** canto de 12 px, borda de 1 px em branco 25-28%, fundo transparente, e branco 6-8% ao passar o mouse.
- **Disabled:** opacidade .45, sem movimento.

### Chips
- **Style:** pílula de 44 px, borda com o fio, texto Sub.
- **State:** o selecionado fica branco com texto preto (o verde é só da pessoa A). Pressionado: escala .97.

### Cards / Containers
- **Corner Style:** 26 px.
- **Background:** Superfície 2, sólida e sem blur.
- **Shadow Strategy:** a sombra Superfície.
- **Border:** fio de 1 px. O cartão de uma pessoa tinge a borda com a cor dela a 45%. Com `prefers-contrast: more`, a borda vira branca.
- **Internal Padding:** 16 px, que sobem para 24 px a partir de 900 px.

### Inputs / Fields
- **Style:** 44 px, raio de 12 px, fio de 1 px, fundo preto a 30%, texto 1rem.
- **Focus:** borda verde e um anel verde de 3 px a 25%.
- **Área de soltar (`.soltar`):** côncava (sombra interna), chapada e raio de 12 px. Ao arrastar um arquivo por cima, ganha borda e anel na cor da pessoa; com erro, borda rosa. Sem brilho nem degradê.

### Cartões da Dupla
Os dois lados são "Lado A" e "Lado B", com o avatar de iniciais, como os lados de um disco.

### Abas do resultado
Abas como lados de disco: só texto (800, cor Sub), e a ativa fica branca com um sulco de 2 px embaixo que cresce do meio.

### Rankings
Lidos como uma tracklist: a faixa 1 é maior (1.2rem/900), a barra só aparece no top 3 e o quadrado de iniciais é chapado.

### Faixas da landing
Os 4 modos ficam em faixas de campo com o story real ao lado, "faixa 01–04" em cima do número e a tracklist com ▶. Os números ficam numa faixa cobre, com o 2,4 s contando do zero. A jornada fica no campo violeta, sem numerais. O rodapé tem a pauta.

### Navigation
- **Topo de cada modo no app:** faixa chapada no campo do modo, raio 26 px, com o tipo, o título e uma frase. Sem capa quadrada nem ícone.
- **Barra de modos:** fundo `rgba(14,14,14,.82)` com vidro. No celular fica embaixo; o modo atual ganha uma pílula verde a 16% atrás do ícone. No PC é uma lateral de 15rem com itens de 44 px; o item atual fica com fundo branco a 10% e o ícone verde.
- **Topo da landing:** pílula de vidro fixa, de 4rem.

### Story (componente-assinatura)
Quadro 9:16 de raio 26 px. A cor média da capa vira um degradê radial no topo, coberto por um véu escuro que vai de 42% a 82%. O conteúdo vem em `cqw`, com um kicker, um título ou número gigante e cartões `.st-vidro` (borda branca a 16%, preto a 28%, sem blur). A barra de progresso fica no topo e os controles são círculos de 44 px. Cada elemento entra em escada (`--i × 90ms`), com a curva `--sai`.

### Dock
Pílula flutuante de vidro, centrada sobre a barra de modos, com a capa da música atual, o botão de mudo, o progresso de 30 s (em branco) e "Compartilhar pôster". Entra subindo 1.5rem em .25s.

### Palco no celular
Com a tela em pé e até 899 px, o resultado é um `<dialog>` de tela cheia (`tela-cheia.js`, `palco.css`) com três estados no histórico do navegador: fechado, stories e segunda tela. O "voltar" fecha um por vez. No computador e com o celular deitado ao abrir, continua a seção de sempre.
- **Cor até as bordas:** cada fundo de story declara `--st-borda` ao lado do `background`; o palco estende essa cor para fora do quadro 9:16. Fundo novo sem `--st-borda` aparece com emenda.
- **Só o story na tela:** controles em cima (contador que abre a lista, pausar, fechar) e uma faixa embaixo, sem blur, com alvos de 44 px ou mais. Nada passa por cima das capas.
- **Troca de story:** o fundo entra inteiro no primeiro quadro e só o conteúdo aparece aos poucos. Campo de cor que sobe passa do topo com velocidade; rente, a desaceleração deixa uma barra preta.

## Do's and Don'ts

### Named Rules
**The Tom Musical Rule.** O que é música fica e fica mais claro: Lado A/B, "faixa 01–04", tracklist com ▶, pauta no rodapé, contagem do 2,4 s, abas como lado de disco, rankings com a faixa 1 maior. O padrão genérico de interface sai.

**The Pílula É Verde Rule.** A pílula é a forma do botão verde. Botão de contorno tem canto de 12 px, a seta anda solta sem círculo e abas não são pílulas. Seguem pílula, como exceção listada em Shapes, só peças pequenas de controle (dock, alternador, etiquetas, selo, barra de pessoas, marcador da navegação); peça nova não entra na lista.

### Do:
- **Do** usar a curva `--sai` (`cubic-bezier(.16,1,.3,1)`) em entradas, stories e transições de tela, e animar só `transform` e `opacity`.
- **Do** manter os números em Figtree 900 com `tabular-nums`, e um número gigante por tela.
- **Do** respeitar `prefers-reduced-motion` (sem animação, valor final direto), `prefers-reduced-transparency` (vidro sólido), `prefers-contrast: more` e `forced-colors`.
- **Do** manter os alvos de toque com pelo menos 44 px e o contraste do texto com pelo menos 4,5:1.
- **Do** usar fios de 1 px para separar seções editoriais, no lugar de grades de caixas.
- **Do** pôr cada modo no seu campo chapado.

### Don't:
- **Don't** pôr blur, texto ou véu sobre capas do Spotify.
- **Don't** usar `backdrop-filter` em cartões ou em qualquer coisa que não flutue.
- **Don't** imitar o Spotify: nada de player falso, de "Início/Buscar/Biblioteca" ou de fundo, campo ou brilho verde.
- **Don't** usar degradê roxo ou índigo genérico, grade de cartões iguais ou emoji como ícone.
- **Don't** usar o cinza `#71717A`.
- **Don't** fazer quicar nada na interface fora dos stories, exceto a agulha do afinador. Dentro dos stories de “Barras e palavras”, o quique é permitido.
- **Don't** juntar vários exageros na mesma tela: um momento grande, e o resto calmo.
- **Don't** pôr luz ambiente, aura, brilho ou degradê decorativo atrás de painéis e stories.
- **Don't** usar rótulo em caixa alta, pílula fora do botão verde (e das exceções de Shapes), seta em círculo ou trio de ícone + título.
