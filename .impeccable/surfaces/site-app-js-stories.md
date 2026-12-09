---
version: 1
slug: "site-app-js-stories"
primary_target: "site/app/js/stories"
related_targets: ["site/app/stories.css"]
---

# Stories (todos os modos): superfície Experience

Escopo: os stories de Wrapped, Dupla, Match e Batalha (`site/app/js/stories/*`, `site/app/stories.css`). Primeira superfície do mundo novo da V2.0; landing e app herdam dele depois.
Público: amigos do Carlos no Brasil, no celular, de noite, que compartilham no Instagram. Referência de aparelho: Redmi.
Intocáveis: a logo (4 barras verde → violeta) e as capas do Spotify sempre nítidas. 3D é bem-vindo mesmo com custo; tem de haver modo leve.
Parece errado: cara de feito por IA; ficar sério.
Histórico: a Pista de baile + Videokê foi prototipada e recusada ("cara de barato e de IA"). No segundo sorteio o Carlos tomou a saída padrão: "mais parecido com o Wrapped do Spotify, mas único". Barra de acabamento: Spotify Wrapped e YouTube Music Recap.

## Estado (08/12/2026)
- Protótipo aprovado pelo Carlos ("ficou perfeito"): `site/app/prototipo-v2.html`, abertura da Dupla em dois tempos.
- Fundo da revelação trocado (07/12): o amarelo saiu; o Carlos escolheu o **violeta profundo `#2a1d63` com o número em dourado** (entre rosa "juntos", violeta e creme). Texto branco, Compartilhar branco, destaque da frase em dourado. As 4 barras ficam com contraste de 7,4 a 8:1 sobre ele.
- Ainda não medido no Redmi.
- No app (07/12): abertura e os 7 stories da Dupla no mundo novo (`site/app/js/stories/dupla.js`, seção 7 de `stories.css`, classe `.st-mundo`). O suspense dura 2,4 s e se revela sozinho, ou antes com um toque (não pausa o player).
- Rodada 2, item 1 + Pôster "Capa do disco" (08/12, aprovados pelo Carlos por capturas):
  - **Faixas calibradas nos históricos reais (`faixaEmComum` / `fraseEmComum`, cortes `20 / 30 / 40%`):** medição local em 12 históricos reais (77 pares distintos em `log1p`: mín `12,1%`, mediana `30,6%`, P90 `40,9%`, máx `47,6%`) mostrou que os cortes antigos (`10 / 30 / 60%`) concentravam 100% dos pares nas duas faixas do meio.
  - **Paleta aprovada (`data-faixa`):** `baixa` (`< 20%`, "Cada um no seu som.") ardósia `#1f2430` + `#ffffff`; `media` (`20–29%`, "Alguns pontos em comum.") cobre `#542514` + `#f6efe2` (escolha do Carlos entre azul-marinho e cobre); `boa` (`30–39%`, "Bastante coisa em comum.") vinho `#4f1430` + `#faafc9`; `alta` (`≥ 40%`, "Na mesma trilha.") violeta `#2a1d63` + `#ffd23f`. Todas com contraste das 4 barras e das cores de pessoa entre `6,3:1` e `8,6:1` e texto branco `≥ 12,7:1`.
  - **Pôster "Capa do disco" (`s-poster`, story 7):** refeito na cor da faixa com cabeçalho centralizado (`SYNCUP · PERÍODO`), 4 barras 3D paradas na pose da logo, `%` gigante, nomes, carimbo `<mark>` da frase, encarte com fios de 1 px (`EM SINTONIA` em `--rosa-claro` + lista numerada `01–03` de artistas em comum com plays em verde/lilás) e `useCaber` para nomes longos. Pôster em PNG (Canvas, `site/app/js/poster.js`) também refeito para "Capa do disco" (`1080×1920`, 4 faixas, aprovado em 08/12).
- Próximo na rodada 2 da Dupla: dar aos stories intermediários (2 a 6: Em comum, Frente a frente, Apresentar, Relógios, Em sintonia e A música em sintonia) o mesmo capricho da abertura e do pôster (barras 3D da logo como personagem, um momento por story e capas do Spotify com `Marca`), fazendo o **"Em comum" como modelo** primeiro. Plano no cofre: "SyncUp - Plano da Dupla no mundo novo (rodada 2)".
- Rodada 2, decisões aprovadas pelo Carlos (08/12) + modelo "Em comum" pronto localmente para capturas:
  - **Modelo `Em comum` (story 2, commit `a625288`):** `<Contador>` gigante para o total de artistas, 3 faixas de encarte separadas por fios de 1 px (`01–03`), capas quadradas nítidas (`Marca` quando há capa oficial do Spotify), barras-pílula com chanfro 3D em CSS puro e coreografia com intervalos decrescentes (~1,1 s).
  - **Capas do Spotify na Dupla (commit `a625288`):** `CapasCtx` ligado em todos os stories com artista/música (*Em comum, Frente a frente, Apresentar, Música em sintonia*), respeitando o checkbox "Capas e som" e usando `capaLocal` sem rede no "Ver um exemplo"; avisos de privacidade atualizados (`main.js`, `resultado.js`, `README.md`).
  - **Campo na Sintonia (stories 6a/6b):** aprovado ameixa escuro `#24101c` (`--mn-sintonia`) para os dois stories de "Em sintonia", mantendo `#0c0b10` nos comparativos A×B (stories 2 a 5).
  - **Stories 3 a 6 (commit `28632bc`):** *Frente a frente* (capas + barras verticais 3D + horas no pé), *Apresentar* (encarte com capas + links), *Relógios* (mostrador 24 h com picos acesos + mini-pílulas 3D), *Em sintonia* (campo `#24101c`, 4 barras 3D pulsando em uníssono, `<Contador>` rosa) e *A música em sintonia* (campo `#24101c`, capa grande + `Marca` com `ABRIR NO SPOTIFY`, colunas mensais em pílulas 3D rosa).
  - **Suspenses entre stories (Opção A, aprovados em 08/12):** 3 slides curtos de `3,6 s` (`suspense_frente`, `suspense_sintonia` e `suspense_musica` em `#24101c`) com pergunta gigante e barras 3D girando; avançam sozinhos ou no toque.
- **Wrapped no mundo novo (08/12, aprovado por capturas, commits `07ad9ae` a `ed51761`):** os 17 stories em `.st-mundo`.
  - Preto de respiro nos dados; campos chapados só nos momentos fortes: *Artista da vida* e *Resumo* em violeta `#2a1d63` + dourado, *Recorde* em vinho `#4f1430` + rosa `#faafc9`, *Arquétipo* em cobre `#542514` + creme `#f6efe2`. Sem cor tirada da capa (cada pessoa teria uma paleta) e sem vidro.
  - ~~2 suspenses de 3,6 s~~ substituídos em 08/12 pelas revelações em dois tempos (abaixo). Evitar a pose de uma barra alta entre três baixas: lembra um dedo do meio.
  - Rankings e números em encarte `01–05` com fios de 1 px e pílulas 3D na cor de cada barra da logo; *Resumo* e pôster PNG (`desenharPoster`) no visual "Capa do disco" do pôster da Dupla (`.s-poster`, faixa `alta`).
  - Peças comuns em `slides.js`: `Barras3D`, `LOGO`, `Suspense`, `useCaberCaixa`.
- **Revelações em dois tempos no Wrapped (08/12, aprovadas por capturas, commits `faab58d`, `2efe20b`, `7a812ca`, `d00c8c8`, `efbedd2`):** a abertura da Dupla virou a peça comum `Revelacao` (`slides.js`) e 4 stories do Wrapped passaram a usá-la. Suspense no preto com a pergunta gigante e as barras girando; revela sozinho em 2,4 s ou antes com um toque (sem trocar de story); o campo sobe de baixo para cima e as barras assentam no alto.
  - *Abertura*: "<nome>, quantas horas de música tem a sua vida?" → período, horas gigantes e dias; o campo **continua preto**.
  - *Artista da vida*: "Quem mais tocou na sua vida?" → violeta + dourado, capa ao lado do nome, horas e fatos.
  - *Dia recorde*: "Qual foi o seu dia mais musical?" → vinho + rosa, data, horas, frase e a música repetida.
  - *Arquétipo*: "Que tipo de ouvinte você é?" → cobre + creme, ícone ao lado do nome, explicação e chips.
  - Os 2 suspenses separados saíram: o Wrapped tem 2 stories a menos. Rankings, relógio e anos ficaram como estavam.
- **Revelações no Match e na Batalha (08/12, aprovadas por capturas, commits `a5dd491`, `0345b3f`, `d256eea`):**
  - *Match*: o suspense e o pôster viraram o story `dueto`: "Qual é o dueto mais afinado?" → campo do nível do par com %, nomes, nível, refrão e rodapé "SyncUp · Match". Não usar o tipo `poster` num story em dois tempos: ele herda as regras `.s-poster` (fundo e barras da revelação já no suspense).
  - *Batalha*: o suspense e o quadro de medalhas viraram um story só (o quadro já entrega o placar, então a revelação é nele, não no pódio): "Quem levou a Batalha?" → ardósia com o encarte `01…` e as bolinhas. O pódio segue como último story, em violeta.
  - Teste `test_revela_em_dois_tempos` (Wrapped, Match e Batalha, com e sem menos movimento): suspense no preto com o campo fechado, sem spoiler, toque não troca de story e tudo cabe a 360 px. Quadro com 6 nomes longos conferido em `test_batalha_chega_ao_fim_dos_stories`.
- **Movimento (08/12, pedido do Carlos: "alguns slides estão muito duros"):** fade de 0,34 s na troca de story, `--sai` mais macio no mundo novo (`cubic-bezier(.22, 1, .36, 1)`), barras nascendo do chão com quique e pôster em cascata. Com menos movimento, nada anima (conferido nos 27 stories).
- **Match no mundo novo (08/12, aprovado por capturas, commits `5c03d95`, `0d8e2fd`, `d74c948`):** 5 stories em `.st-mundo`.
  - *Abertura* no preto: barras 3D da logo e o elenco, cada nome na cor da pessoa; nomes longos quebram a linha, nunca são cortados.
  - *Duetos* no preto: % gigante, nível, uma pílula 3D por pessoa com o trecho em comum (Jaccard) mais claro na ponta, encarte com Refrão e Lado B. O trio mostra os 3 pares e só o Refrão.
  - Suspense "Qual é o dueto mais afinado?" (escada) antes do pôster.
  - *Pôster* e PNG (`desenharPosterMatch`) no visual "Capa do disco", no campo do nível do melhor par (`faixaDoNivel` em `site/app/js/match.js`): os dois baixos = ardósia, Boa = cobre, Alta = vinho, Sintonia rara = violeta + dourado.
- **Batalha no mundo novo (08/12, aprovada por capturas, commits `2bd130b`, `51c3b6c`, `4942c64`, `80be320`):** todos os stories em `.st-mundo`.
  - *Abertura* igual à do Match ("N na arena", logo 3D, elenco nas cores).
  - *Rodadas* no preto: tema pequeno, vencedor gigante na cor da pessoa, número grande, carimbo inclinado ("Por um triz", "Massacre"), os 11 desenhos mantidos e recoloridos (a pista virou pílula 3D) e rodapé com fio. `useCaber` encolhe tudo com 6 pessoas de nome longo; a folga de baixo é um `::after`, porque o `scrollHeight` não conta o padding de baixo.
  - **Pílulas paradas em camadas (09/12):** os degraus do *Pódio* e as colunas das *Descobertas* do Wrapped usam `<Camadas>` (slides.js) dentro de um `.mn-pilula`: a mesma pilha em `translateZ` das `Barras3D`, com as camadas do meio escurecidas por `color-mix` (sem `filter`), ~8 camadas, cor por `--pc` e profundidade por `--pz`. No pôster PNG, a lateral é uma extrusão (cópias escuras atrás). As outras pílulas ainda usam o chanfro em sombra.
  - *Dupla afinada* no ameixa `#24101c` (sem vidro) e *quadro de medalhas* em encarte `01…` com uma bolinha por medalha.
  - Suspense "Quem levou a Batalha?" antes do quadro (que já entrega o placar).
  - *Pódio* e PNG (`desenharPosterBatalha`) no visual "Capa do disco", violeta + dourado: degraus em pílula na cor de cada um, campeão gigante, título no carimbo, placar `01–03` e a dupla mais afinada.
- Próximo: medir no Redmi (`?fps=1`) e testar o Compartilhar no celular.
- Ideias do Tuiter Wrapped ainda abertas: story secreto por regra real e compartilhar cada story.

## Direction contract
THESIS: Retrospectiva no padrão Wrapped, feita com o capricho dele, onde a forma é a logo: as 4 barras do SyncUp são o personagem de todo story. Recusa o Wrapped genérico de blobs e degradês.
OWN-WORLD: Cada story é um campo de cor chapada que toma a tela inteira: preto de respiro (`#0c0b10`) nos stories de dados e, na revelação e no pôster, os 4 campos da faixa de compatibilidade — ardósia (`#1f2430` / `#ffffff`), cobre (`#542514` / `#f6efe2`), vinho (`#4f1430` / `#faafc9`) e violeta profundo (`#2a1d63` / `#ffd23f`). Campos verdes ou lilases ficaram de fora porque apagam a barra e a cor de pessoa do mesmo tom (verde = A, lilás = B). As 4 barras em pílula viram objetos 3D com espessura, que giram, sobem como equalizador, viram gráfico, régua e moldura. Tipografia Figtree 900 enorme e apertada, em preto ou branco, nunca degradê. Dourado fica reservado ao topo da compatibilidade (`alta`, `≥ 40%`).
STORY: A pessoa sente suspense, toca para revelar, entende o número que veio do histórico dela (nada inventado) e compartilha.
FIRST VIEWPORT: Story 9:16 em dois tempos. Suspense: campo preto, a pergunta em letra gigante no alto, as 4 barras 3D girando devagar embaixo e "Toque para revelar". Revelação: o campo vira violeta num corte de baixo para cima, as barras saltam como equalizador e assentam no desenho da logo, o "72%" em dourado ocupa a largura, com os nomes, a frase e a nota embaixo. No app, compartilhar é o "Baixar pôster" do dock (sem segundo botão); sem capa na abertura, porque não há dado de "música que mais une" nela.
FORM: Saída padrão da categoria (canon), executada no nível do Spotify Wrapped e do YouTube Music Recap; o que a torna única são as barras da logo em 3D e a revelação com suspense. seed: none (canon) · seed:93c09b7bb0653bff
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
