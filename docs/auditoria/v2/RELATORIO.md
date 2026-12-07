# Auditoria da V2.0 · SyncUp 1.28

Data: 07/12/2026. Branch `v2/auditoria`. A auditoria foi só de leitura: nenhum arquivo de `site/` mudou por causa dela.

## Escopo e cobertura

| Alvo | Larguras | Como foi visto |
|---|---|---|
| Landing (`site/index.html`) | 360, 412, 1440 | capturas em `landing/`, detector em URL e arquivos |
| Entrada e resultados do app (4 modos) | 360, 412, 1440 | capturas em `app-entrada/`; no navegador: Dupla e Batalha de exemplo, Wrapped com nome de 40 caracteres |
| Stories (`site/app/js/stories/*`) | story de 320 a 360 px | navegador e código |

| Assunto | Dono | Situação |
|---|---|---|
| Tiques de IA | `impeccable detect` | feito (`detect-*.json`) |
| UX, hierarquia e fluxo | `impeccable critique` | feito, em contexto único (sem segunda avaliação) |
| Acessibilidade | `better-accessibility` | feito em 360 px; 412 px e zoom de 200% não |
| Estrutura, texto, tipo, cor, acabamento | `better-layout`, `-writing`, `-typography`, `-colors`, `-ui` | feito |
| Microinterações | `emil-design-eng` | feito |
| Movimento e FPS | `improve-animations`, `review-animations`, `remove-animations`, `find-animation-opportunities`, `animation-performance` | feito por leitura de código; FPS no Redmi não medido |
| Celular | `mobile-native` | feito por código e em 360 px; aparelho real não |
| Dados extremos | `break-ui` | feito; Wrapped com nome longo testado ao vivo |
| Elementos que pulam | `fix-layout-shift` (só medir) | CLS = 0 no app em 360 px; landing e capas dos stories não medidos |

## Notas por tela (critique, 0 a 10)

| Tela | Modo | Hierarquia | Clareza | Acabamento |
|---|---|---|---|---|
| Landing | Persuade | 6 | 7 | 8 |
| Entrada e resultados | Operate | 5 | 6 | 8 |
| Stories | Experience | 8 | 7 | 8 |

Leitura: o acabamento é bom em tudo. O que pesa é a **ordem das coisas**: o que aparece primeiro, o que se repete e o que confunde.

## Achados (lista única)

Nenhum gatilho de bloqueio de acessibilidade. Os achados estão ordenados por impacto em quem usa e, dentro do mesmo nível, pelo alcance da correção. Esforço: P = pequeno, M = médio, G = grande.

| # | Nível | Achado | Evidência | Correção mais barata | Esforço | Redmi |
|---|---|---|---|---|---|---|
| 1 | ALTO | Quem chega sem o ZIP (a maioria dos amigos) só tem uma ação possível, "Ver um exemplo", a ~1.550 px do topo, depois de dois formulários que não consegue usar | `main.js:81-85`, `wrapped.js:166-170`; `app-entrada/412x915-full.png` | Pôr "Ver um exemplo" e "Usar o Last.fm" no topo da entrada, ou deixar o exemplo como botão principal enquanto não houver arquivo | P | — |
| 2 | ALTO | O vidro fosco roda em todo aparelho. A decisão da 1.7 limitou o blur a `(hover: hover) and (pointer: fine)` porque o Redmi cai para 30-40 fps, e nenhum `backdrop-filter` respeita isso. Os controles dos stories ficam sobre um slide que anima 10 s seguidos | `stories.css:16`, `app.css:24,493`, `estilo.css:97,444`; mais custo de pintura em `estilo.css:141` (blur de 64 px nas capas da landing) e `stories.css:32` (transição de fundo de 0,6 s) | Pôr cada `backdrop-filter` dentro da media query e usar os fundos sólidos que o `prefers-reduced-transparency` já define | P | alto |
| 3 | ALTO | Texto dos stories cai para 8-10 px em 360 px: kicker, selos, notas, contador, legendas de colunas, anéis e rótulos do Match | `stories.css:23,51,82,95,125,157,321,456` | O próprio arquivo já usa `max(12px, Ncqw)` (`:59`, `:346`); aplicar nesses seletores | P | — |
| 4 | ALTO | Cores dos lutadores da Batalha e do Match reaproveitam as cores de pessoa (verde, lilás, rosa "juntos"). A 6ª é quase o ouro da medalha, e a partir de 7 pessoas a lista repete, então um dueto pode ter dois nomes da mesma cor. O `.selo` da landing vaza para o app com fundo lilás | `batalha.js:9`, `stories/match.js:66`, `match-tela.js:50`, `app.css:88`; `estilo.css:215` com `app.css:183` | Paleta própria para lutadores, fora dos matizes de pessoa e das medalhas, com uma regra para cor repetida no mesmo dueto. Apagar `estilo.css:215` (nenhum `.selo` na landing) | M | — |
| 5 | ALTO | O % do Match contradiz o da Dupla: 18,4% é "Alta compatibilidade" no Match, enquanto 73% é "Quase a mesma trilha" na Dupla. Story e pôster do Match, que são o que circula, não mostram a escala | `match.js:18-24`, `stories/match.js:39`, `poster.js` (Match); mocks em `index.html:74,171` | No story e no pôster, o nível vira o título e o número fica secundário, com a escala junto | P | — |
| 6 | ALTO | Convites sem nome viram todos "Eu", e o Match só falha depois de ler tudo, com "Cada pessoa precisa de um nome diferente". Quem recebeu os convites não consegue renomear | `match-tela.js:99`, `match-worker.js:37-38` | Exigir o nome para gerar o convite, ou acrescentar um sufixo automático ("Eu (2)") com aviso | P | — |
| 7 | ALTO | A landing tem ~12.800 px em 412. A promessa "não sai do aparelho" aparece 5 vezes (hero, jornada, respiro, números, privacidade); o "100%" é número de enchimento; o bloqueio real (pedir o ZIP e esperar até 1 dia) só aparece a 60% da página; e não existe "Ver um exemplo" | `index.html:51,197,258-273,282`; `estilo.css:375`; `landing/412x915-full.png` | Trocar o CTA secundário do hero por "Ver um exemplo", juntar respiro, números e privacidade num bloco só e cortar a lista de arquivos JSON da jornada | M | — |
| 8 | MÉDIO | Não há escala de tipo: são ~100 tamanhos de fonte soltos (55 no `app.css`, 31 no `estilo.css`); o papel "rótulo" é escrito de 12 jeitos; o `nucleo.css` usa px | detector (`detect-arquivos.json`); `app.css:104,119,148,184,187,221,533,549,578`; `estilo.css:107,388,424`; `nucleo.css:9,11,25,28` | Criar tokens de tipo (`--t-rotulo`, `--t-titulo`…) no `:root` do `estilo.css` e trocar px por rem | M | — |
| 9 | MÉDIO | Textos que se contradizem ou soam técnicos. "Histórico Estendido" vs. o nome real no Spotify, "Histórico ampliado de streams". "iTunes" e "Apple" na mesma frase. "Até oito stories" vs. 7. "Arraste" num app de celular. "Pessoa A" e "LADO A" repetidos. "Baixar pôster" vs. "Compartilhar pôster", e o botão duas vezes na tela. "Pelo cosseno", "−14 cents", "Web Worker". A dica "tire um print" contradiz o botão | `index.html:51,74,95,217,270,282,287`; `main.js:112-113`; `envio.js:107-132`; `worker.js:10`; `batalha.js:235`; `wrapped.js:188` | Um nome por coisa (o do Spotify), apagar o jargão e apagar a dica do print | P | — |
| 10 | MÉDIO | Um gesto vertical no story, no topo da página, pode disparar o pull-to-refresh do Chrome Android, que recarrega a página e perde o resultado, porque o histórico fica só na memória | `stories.css:11` (`touch-action: pan-y`); nenhum `overscroll-behavior` no CSS | `html, body { overscroll-behavior: none }` no app | P | — |
| 11 | MÉDIO | Animações que pesam por quadro: a corrida de meses anima `width` e `left` (layout) em cada barra a cada passo, com brilho; o contador re-renderiza o Preact ~72 vezes em 1,2 s, junto com as entradas do slide | `nucleo.css:40,52-53`, `corrida.js:103-122`; `slides.js:70` | Na corrida, `scaleX` e `translate`, sem brilho. No contador, escrever o texto direto no nó, sem estado | M | médio |
| 12 | MÉDIO | Alvos de toque abaixo de 24 px: as 24 horas do relógio da landing (11 px cada), "Ainda não tem o ZIP?" (18 px) e os links do rodapé (16 px) | `estilo.css:162,253`; `.app-como-pedir` | `min-height` de 24 a 44 px nos links (o padrão `.cols li a` já existe); agrupar as horas de 2 em 2 abaixo de 600 px | P | — |
| 13 | BAIXO | Toque com retorno duplo: o `:active` global (opacidade .75) soma com a escala de cada botão. Falta `touch-action: manipulation` e `user-select: none` nos botões. Três hovers usam só `(hover: hover)`. A meta viewport não tem `interactive-widget=resizes-content`. Um `85vh` deveria ser `svh` | `estilo.css:5,58-63,362`; `app.css:13,271`; `app/index.html:4` | Restringir o `:active` global a links, escala única de .97, e as regras de toque no `estilo.css` | P | — |
| 14 | BAIXO | Restos de "cara de Spotify": o verde oficial `#1db954` fora do token, uma faixa `#1ed760 !important` e um comentário que pede essa cara | `stories.css:170`, `nucleo.css:67`, `app.css:546` | Usar `var(--verde)` e apagar a regra e o comentário | P | — |
| 15 | BAIXO | Casos extremos: com 1 ano de histórico, o story "Fiel" diz "top 5 anual em 1 de 1 ano"; a abertura do Match com 16 nomes longos (convite aceita 60 caracteres) não usa o `useCaber` e passa da altura | `logica.js:156`, `slides.js:292`; `stories/match.js` (Abertura), `convite.js:11` | Só incluir o "Fiel" com vários anos; usar o `useCaber` na abertura do Match | P | — |

### Apontados e deixados de fora de propósito

- **Texto em degradê, halo rosa e listras na landing:** o detector apontou, mas o respiro em degradê e as cores da logo foram escolha sua na 1.22 ("Faixas de cor", Decisões, 19/11). Ficam, e entram só na decisão do caminho visual.
- **Cartão dentro de cartão:** a área de soltar arquivo fica dentro do cartão da pessoa. Ela é côncava de propósito (DESIGN.md, Inputs), então não é ruído.
- **`@starting-style` e "Ver mais":** custo baixo e já cobertos pelo reduced-motion.

## O que está bom e não deve mudar

- **Stories:** são a parte mais autoral. Um exagero por story, com o número gigante contando até o valor, e a agulha do afinador como único quique. O relógio do player é em JS, então o reduced-motion não trava o avanço.
- **Robustez:** o `useCaber` e o `caber` do Canvas encolhem em vez de cortar, e um nome de 40 caracteres quebrou limpo ao vivo. Stories vazios saem da lista. Os plurais estão certos. Nomes repetidos são barrados com mensagem clara.
- **Acessibilidade:**
  - anel de foco verde global e o link "Pular para o conteúdo";
  - `scroll-padding` que impede o dock de cobrir o foco;
  - stories com teclado completo e botão de pausa;
  - todos os campos com rótulo e abas com setas;
  - sem rolagem lateral em 360 px.
- **Sistema:** a escala de espaço `--e1..e7` é usada de forma consistente; `tabular-nums` em quase todo número; as mensagens de erro dizem o que fazer; Batalha e Match em lista com fios, não em grade de cartões.
- **Movimento:** curva `--sai`, só `transform` e `opacity`, reduced-motion global, e a paralaxe da capa só no computador.

## As 4 ideias do Tuiter Wrapped

| Ideia | Impacto | Esforço | Onde mexe | Observação |
|---|---|---|---|---|
| Compartilhar um story como imagem | alto | M para 2-3 stories, G para todos | `poster.js` (Canvas por layout), `stories/dock.js` e as telas de resultado | Sem build, cada story é desenhado à mão no Canvas. Começar pelo arquétipo, pela sintonia da Dupla e pelo dueto do Match |
| Story secreto por regra real | médio-alto | M | `calculo.js`, `stories/logica.js`, `slides.js`, mais o motor Python e os testes de paridade | Só vale com a regra escrita no próprio story e sem "% das pessoas" |
| Tocar para revelar o arquétipo | médio | P-M | `slides.js` (`Arquetipo`), `player.js` (pausa como a do "Fiel"), `stories.css` | Precisa funcionar no teclado e, com reduced-motion, mostrar direto |
| Tela de suspense antes das revelações | baixo | P | `logica.js`, `slides.js` | O Wrapped já tem 15 stories, e o contador já faz esse suspense dentro do story. Melhor como pausa de 400-600 ms antes do número do que como story extra |

## Recomendação: refinar o visual atual

| | Refinar | Mundo visual novo |
|---|---|---|
| **Esforço** | Os 15 achados são, em sua maioria, P. Quase tudo cabe em tokens e componentes compartilhados (`estilo.css`, `stories.css`, `poster.js`) e sai em versões pequenas, uma por fase | Reescrever ~150 KB de CSS (`estilo.css`, `app.css`, `stories.css`, `nucleo.css`), os 4 pôsteres em Canvas e os mocks da landing, tudo de uma vez, e refazer as capturas aprovadas |
| **Impacto** | Resolve os 15. Nenhum deles é de identidade: são ordem de tela, texto, desempenho e casos extremos | Resolve os mesmos 15 só se forem refeitos dentro do visual novo. A identidade (Encarte de disco, cores de pessoa, capas nítidas) é justamente o que a auditoria aponta como bom |
| **Redmi** | Melhora logo na primeira fase: o achado 2 tira o blur do celular e o 11 tira layout por quadro | Risco novo: qualquer mundo mais "exagerado" tende a trazer mais efeitos, e o Redmi é a régua |

**Por quê:** as três telas tiram 8 em acabamento. O que derruba as notas é hierarquia e clareza (5-7), e isso se conserta reorganizando, não redesenhando. Trocar o visual agora gastaria a maior parte do esforço da V2.0 em algo que não está quebrado.

**O que faria da V2.0 uma "2.0" de verdade, mesmo refinando:**
- os achados 1, 5, 6 e 7, que mudam a primeira impressão de quem chega pelo grupo;
- compartilhar stories avulsos;
- o story secreto;
- históricos de exemplo com artistas reais da sua playlist, se você quiser;
- um passe de `bolder` nos stories, com o "exagero na dose certa" que você pediu.

**Ordem sugerida para o plano de execução:**
1. Desempenho e celular (2, 10, 11, 13).
2. Entrada e landing (1, 7, 9).
3. Stories (3, 4, 5, 15).
4. Sistema de tipo (8, 12, 14).
5. Recursos novos: compartilhar story, story secreto, revelar o arquétipo.

## Não verificado

- FPS no Redmi (`?fps=1`), pull-to-refresh, hover grudado e teclado do Android: nada disso foi testado em aparelho real.
- 412 px e zoom de 200% na acessibilidade; leitor de tela real.
- Contraste do texto semitransparente sobre o fundo tingido pela capa (depende da capa).
- CLS da landing e das capas carregando dentro dos stories; o FOUT da Figtree, que tem `swap` sem `preload`.
- Resultados do Wrapped e do Match no navegador (só código); Match com 16 pessoas e Batalha com 6 nomes longos renderizados; pôster PNG com nome longo.
- Som e compartilhar no celular.
