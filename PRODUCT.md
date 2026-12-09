# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Os amigos do Carlos, no Brasil, que querem comparar o gosto musical e rever a própria escuta. Cada pessoa chega com o ZIP do "Histórico ampliado de streams" do Spotify ou com um nome de usuário do Last.fm, quase sempre pelo celular e por indicação de um amigo. A situação típica é uma conversa em grupo: alguém gera um resultado, compartilha o pôster ou o story, e os outros entram para comparar também.

Possibilidade futura, ainda sem decisão: abrir para um público maior no Brasil, por uma postagem em rede social. Hoje o projeto é pessoal e para uso entre amigos.

## Product Purpose

O SyncUp transforma o histórico de escuta em stories e pôsteres para comparar e compartilhar. Os modos do app no navegador são:

- **Dupla:** a sintonia entre duas pessoas, em 7 stories, mais rankings, gráficos, um pôster e a playlist em comum em CSV.
- **Wrapped:** a vida toda de uma pessoa no Spotify, em 14 stories com capas e trechos de 30 s, mais um pôster PNG de 1080×1920. Exige pelo menos 100 plays.
- **Match:** de 2 a 16 pessoas, por ZIP ou convite. Forma os duetos que mais combinam e destaca o "dueto mais afinado".
- **Batalha:** de 3 a 6 pessoas. Sorteia 10 temas entre 56, com medalhas e pódio.
- **Convite por código:** só os rankings viajam; o histórico fica com o dono.

O sucesso é a pessoa entender o resultado sem explicação, rir ou se reconhecer, e querer compartilhar.

## Positioning

Funciona inteiro no navegador, sem conta, sem instalar e sem servidor próprio: o histórico não sai do aparelho. Lê o histórico completo da vida toda, não só o último ano, e compara pessoas (dupla, grupo, batalha) em vez de mostrar só uma. Todo número vem de uma regra visível e verificável. Código aberto (MIT), nascido de um projeto de Ciência de Dados I (UCL, CRISP-DM).

## Operating Context

- Publicado no GitHub Pages: landing em https://hazykiuu.github.io/SyncUp/ e app em https://hazykiuu.github.io/SyncUp/app/.
- Uso principal no celular. O Redmi do Carlos é o aparelho de referência de desempenho; ele já caiu para 30-40 fps com vidro em blur.
- Quem ainda não tem o histórico usa "Ver um exemplo". O ZIP do Spotify leva em geral menos de 1 dia para chegar por e-mail.
- Os resultados circulam como PNG no Instagram e no WhatsApp, pela folha de compartilhar do celular.
- O app de PC (Gradio) e o notebook saíram na fase 0 da V2.0; ficam no release v1.28.0.

## Capabilities and Constraints

- Sem etapa de build: Preact e htm copiados em `site/app/vendor/`, carregados por importmap, sem CDN no app. Os cálculos rodam em Web Workers em JS puro.
- Fonte Figtree local (`site/assets/Figtree.ttf`), sem Google Fonts.
- Todo o texto em português do Brasil (`lang="pt-BR"`).
- Redes externas, só quando ligadas: capas do Spotify (oEmbed), trechos de 30 s do iTunes, artistas do MusicBrainz, escutas do Last.fm. O README lista exatamente o que sai.
- Regras de marca do Spotify: capas nítidas e inteiras, sem blur nem texto por cima, com logo e link de volta.
- Os cálculos do app web têm testes próprios em JavaScript (`tests/js/`).
- Testes: pytest (~390), `node --test` (~154), Playwright (~59), ruff.

## Brand Commitments

- Nome **SyncUp**; logo de 4 barras em degradê verde → violeta.
- Cores de pessoa com papel fixo: verde para a pessoa A, lilás para a pessoa B, rosa para "juntos".
- Nada de imitar o Spotify: sem player falso e sem a navegação dele. O verde fica como aceno ao Spotify, no papel de "você" (decisão do Carlos, 09/12/2026): começo da logo, pessoa A, botão principal e a palavra que fala com quem lê. Nunca como fundo, campo ou brilho.
- Regras "sem cara de IA", decididas pelo Carlos e registradas em "SyncUp - Decisões" (seção App web) e no plano anti-slop da 1.21 (§4).
- Voz direta e brincalhona, em pt-BR do dia a dia, sem tom de anúncio. Avisos honestos ficam visíveis: as métricas descrevem o recorte de escuta, não medem personalidade nem afinidade amorosa.
- O Match é sobre duetos musicais, não namoro.

## Evidence on Hand

- Demos com pessoas fictícias (Rafa, Lu, Teo, Nina) no "Ver um exemplo".
- Capturas de referência em `.claude/capturas/v1.28/` e `docs/auditoria/rodada-2/`.
- Não existem depoimentos, números de uso nem estatísticas agregadas de usuários. Nenhuma tela deve inventar porcentagens do tipo "só 6% das pessoas".

## Product Principles

1. O histórico é da pessoa: nada sai do aparelho sem ela saber o quê e para onde.
2. Cada número tem uma regra que dá para explicar; quando é estimado, aparece marcado.
3. Feito para compartilhar: todo resultado termina em algo que se posta ou se manda para um amigo.
4. Rápido no celular comum: o Redmi é a régua, não o computador.
5. Graça sem crueldade: brincar com os hábitos de escuta, nunca com coisas sensíveis da pessoa.

## Accessibility & Inclusion

Contraste de pelo menos 4,5:1 no texto, sem rolagem lateral em 360 e 412 px, `prefers-reduced-motion` respeitado e stories navegáveis pelo teclado. O leitor de tela nos stories ainda está na fila de prioridade.
