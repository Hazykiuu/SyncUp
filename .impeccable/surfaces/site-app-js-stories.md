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

## Estado (07/12/2026)
- Protótipo aprovado pelo Carlos ("ficou perfeito"): `site/app/prototipo-v2.html`, abertura da Dupla em dois tempos.
- Fundo da revelação trocado (07/12): o amarelo saiu; o Carlos escolheu o **violeta profundo `#2a1d63` com o número em dourado** (entre rosa "juntos", violeta e creme). Texto branco, Compartilhar branco, destaque da frase em dourado. As 4 barras ficam com contraste de 7,4 a 8:1 sobre ele.
- Ainda não medido no Redmi.
- No app (07/12): abertura e "Em comum" da Dupla já no mundo novo (`site/app/js/stories/dupla.js`, seção 7 de `stories.css`, classe `.st-mundo`). O suspense dura 2,4 s e se revela sozinho, ou antes com um toque (não pausa o player). O Carlos aprovou, e os 7 stories da Dupla estão no mundo novo (sem rótulo acima do título, sem vidro; rosa só na sintonia, dourado só no % revelado e no pôster). Pedidos do Carlos para a rodada 2 (antes de Wrapped, Match e Batalha): a cor do campo da revelação muda com o nível de compatibilidade, testada com históricos reais, porque o exemplo dá 93% e os reais variam muito; e os stories 2 a 7 merecem o mesmo capricho da abertura (barras da logo como personagem e um momento por story). Plano no cofre: "SyncUp - Plano da Dupla no mundo novo (rodada 2)". O pôster em PNG (canvas) continua no visual antigo.
- Ideias do Tuiter Wrapped ainda abertas: story secreto por regra real e compartilhar cada story.

## Direction contract
THESIS: Retrospectiva no padrão Wrapped, feita com o capricho dele, onde a forma é a logo: as 4 barras do SyncUp são o personagem de todo story. Recusa o Wrapped genérico de blobs e degradês.
OWN-WORLD: Cada story é um campo de cor chapada que toma a tela inteira: preto de respiro (`#0c0b10`) nos stories de dados e violeta profundo (`#2a1d63`) na revelação. Campos verdes ou lilases ficaram de fora porque apagam a barra e a cor de pessoa do mesmo tom (verde = A, lilás = B). As 4 barras em pílula viram objetos 3D com espessura, que giram, sobem como equalizador, viram gráfico, régua e moldura. Tipografia Figtree 900 enorme e apertada, em preto ou branco, nunca degradê. Dourado só para o momento revelado.
STORY: A pessoa sente suspense, toca para revelar, entende o número que veio do histórico dela (nada inventado) e compartilha.
FIRST VIEWPORT: Story 9:16 em dois tempos. Suspense: campo preto, a pergunta em letra gigante no alto, as 4 barras 3D girando devagar embaixo e "Toque para revelar". Revelação: o campo vira violeta num corte de baixo para cima, as barras saltam como equalizador e assentam no desenho da logo, o "72%" em dourado ocupa a largura, com os nomes, a frase e a nota embaixo. No app, compartilhar é o "Baixar pôster" do dock (sem segundo botão); sem capa na abertura, porque não há dado de "música que mais une" nela.
FORM: Saída padrão da categoria (canon), executada no nível do Spotify Wrapped e do YouTube Music Recap; o que a torna única são as barras da logo em 3D e a revelação com suspense. seed: none (canon) · seed:93c09b7bb0653bff
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
