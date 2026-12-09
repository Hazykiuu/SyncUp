# SyncUp v1.28

Compare o seu histórico do Spotify com o dos amigos e veja com quem você está em sintonia, em stories. **Use direto no navegador**, no computador ou no celular: sem instalar, sem conta, sem anúncios, e o histórico não sai do seu aparelho. Projeto de ciência de dados, **código aberto** ([licença MIT](LICENSE)).

[![Testes](https://github.com/Hazykiuu/SyncUp/actions/workflows/testes.yml/badge.svg)](https://github.com/Hazykiuu/SyncUp/actions/workflows/testes.yml)
[![Lint](https://github.com/Hazykiuu/SyncUp/actions/workflows/lint.yml/badge.svg)](https://github.com/Hazykiuu/SyncUp/actions/workflows/lint.yml)
[![Versão](https://img.shields.io/github/v/release/Hazykiuu/SyncUp?label=vers%C3%A3o)](https://github.com/Hazykiuu/SyncUp/releases/latest)
[![Licença](https://img.shields.io/github/license/Hazykiuu/SyncUp?label=licen%C3%A7a)](LICENSE)

**Site:** <https://hazykiuu.github.io/SyncUp/> · **App no navegador:** <https://hazykiuu.github.io/SyncUp/app/>

![Início do SyncUp](docs/img/inicio.jpg)

> **Aviso:** as métricas descrevem o recorte de escuta enviado. Elas não medem personalidade nem afinidade amorosa.

## Usar no navegador

1. Peça o seu histórico ao Spotify (veja abaixo).
2. Abra <https://hazykiuu.github.io/SyncUp/app/> no computador ou no celular.
3. Envie o ZIP: na **Dupla**, o de duas pessoas; no **Wrapped**, o seu; na **Batalha**, o de 3 a 6 pessoas. Não precisa extrair.

Sem histórico ainda? Use **"Ver um exemplo"**.

## Peça o seu histórico ao Spotify

No Spotify, abra [spotify.com/account/privacy](https://www.spotify.com/account/privacy/) no navegador (no celular também, mas não pelo app do Spotify), vá em **Baixe seus dados** e marque só o **Histórico ampliado de streams**. O Spotify manda um ZIP por e-mail, em geral em menos de 1 dia. Esse ZIP é o que você envia no SyncUp. Não precisa extrair. Quem usa o Last.fm pode entrar só com o nome de usuário.

> **App para PC:** até a 1.28 havia também um app para PC (Gradio), com o Grupo, o ListenBrainz e a playlist da festa, e um notebook do CRISP-DM. Os dois saíram na V2.0 e continuam no [release v1.28.0](https://github.com/Hazykiuu/SyncUp/releases/tag/v1.28.0).

## O que dá para fazer

### Dupla: a história de duas pessoas, em stories

No navegador, a Dupla vira 7 stories: o quanto a escuta se parece (num afinador: 100% é "afinados", a 440 Hz), o que une vocês, o favorito de cada um, um som de cada um para o outro, os relógios de escuta e **Em sintonia**, os minutos em que vocês ouviram a mesma música ao mesmo tempo. Depois vêm os rankings, os gráficos (em HTML, sem Plotly, com o fato principal no título de cada um), os detalhes técnicos, um pôster para o Instagram e a playlist em comum em CSV.

![Dupla e Wrapped no navegador](docs/img/recursos.jpg)

### Match: quem combina com quem

O Match junta de 2 a 16 pessoas por ZIP ou convite e mostra cada par como um dueto: a nota de sintonia, as faixas que os dois têm em comum e o Lado B, com o que cada um deveria ouvir do outro. Tem stories com som e pôster do "dueto mais afinado". O convite é um código que o amigo gera no SyncUp dele e manda por mensagem. Só os rankings viajam.

### Wrapped: a sua vida toda no Spotify

Envie o seu histórico completo e veja, em stories com as capas e trechos das suas músicas, o artista e a música da vida, os anos, os recordes, o relógio musical e o seu arquétipo de escuta. No fim, um pôster em PNG 1080×1920 para postar.

### Batalha: de 3 a 6 pessoas

Um histórico por pessoa, no mesmo período (nos temas de descoberta e em "Chegou primeiro", "novo" é a primeira vez no histórico inteiro de cada um). A cada cálculo, o SyncUp sorteia 10 temas de uma lista de 56 (mais horas, mais artistas, coruja, fim de semana, maior sequência de dias, menos músicas puladas…), e cada tema vira uma rodada com ouro, prata e bronze. Só entram temas que dão para calcular para todos do grupo, no máximo 2 do mesmo tipo (só passa disso se faltar tema para completar os 10) e, enquanto a página estiver aberta, nenhum da batalha anterior (quando sobram temas suficientes). Por isso, o mesmo grupo pode ter outro campeão a cada vez. Os stories mostram cada rodada, a dupla mais afinada, o quadro de medalhas e, por último, o pódio, com um título para o campeão conforme o tipo de tema em que mais venceu. "Ver de novo" e o pôster em PNG mostram os mesmos 10 temas. É uma brincadeira com os números do período: não mede gosto nem personalidade.

## Projeto acadêmico (CRISP-DM)

O SyncUp nasceu como projeto de **Ciência de Dados I (UCL)**. O notebook com as 6 fases do CRISP-DM e o motor em Python ficam no release v1.28.0. Hoje o cálculo inteiro roda em JavaScript, em `site/app/js/`.

## Privacidade

- **App no navegador, Wrapped:** para as capas e o som (ligados por padrão; a opção "Capas e som" desliga antes do cálculo), o SyncUp envia os códigos das suas músicas mais ouvidas para o Spotify (capas e fotos), o nome dos seus artistas para o MusicBrainz e para a Apple/iTunes, e os nomes das músicas para a Apple/iTunes (trechos de 30 s), além do seu endereço IP. Para as eras do gosto, os nomes dos seus artistas mais ouvidos (até 40) vão para a IA do Google (Gemini) por um Worker do SyncUp na Cloudflare (`worker/`), que guarda a chave e não registra nada; no plano grátis do Gemini, o Google pode usar o que recebe para melhorar os produtos. O histórico e o seu nome não saem do aparelho. O navegador guarda só os endereços das capas e os gêneros, por até 30 dias; o botão "Apagar dados guardados" limpa na hora. A escolha de "Silenciar" também fica guardada no navegador.
- **App no navegador, Dupla:** para as capas e o som dos stories (controlados por "Capas e som"), o SyncUp envia códigos das músicas ao Spotify (capas), nomes dos artistas dos stories ao MusicBrainz e à Apple/iTunes, e nomes das músicas à Apple/iTunes (trechos de 30 s), além do endereço IP. Para a frase final da Dupla e do Match, o nível, a %, quantos artistas em comum (até 3 nomes) e, na Dupla, os minutos ouvindo juntos vão para a IA do Google (Gemini) pelo mesmo Worker, com as pessoas trocadas por "P1" e "P2"; os nomes voltam só no aparelho. Os históricos e os nomes das duas pessoas não saem do aparelho.
- **App no navegador, Last.fm:** quem usa "Usar o Last.fm" envia ao Last.fm só o nome de usuário digitado (e o IP); as escutas públicas desse perfil vêm de lá direto para o navegador, sem passar por servidor do SyncUp. As capas dessas músicas vêm do CDN do Last.fm (com o IP). Elas ficam guardadas no navegador para a próxima vez buscar só as novas; depois de 7 dias sem uso, são apagadas quando o app abrir de novo. No Wrapped, com um resultado na tela, "Apagar dados guardados" limpa na hora. Os minutos são estimados pela duração das músicas no Last.fm (com "≈").
- **Nunca é guardado:** o IP e o modelo do aparelho.

**Créditos:** capas e fotos de artistas vêm do Spotify; o logo do Spotify é marca da Spotify AB, usado conforme as [diretrizes de design](https://developer.spotify.com/documentation/design) e fora da licença MIT. Trechos de áudio: iTunes (Apple). Dados de artistas: MusicBrainz. Gêneros das eras: Gemini (Google). Foto da sala do story das top músicas: gerada com o Gemini (Google).

## Limitações

- Rankings e traços usam plays de 30 s ou mais. Horas incluem todas as execuções válidas.
- Arquétipos são regras simples e visíveis na tela (por exemplo, top 2 artistas com 60% ou mais dos plays). Amostras pequenas podem distorcer.
- Coincidências no tempo não provam influência. Nomes de artistas iguais escritos de jeitos diferentes não são unidos automaticamente.
- A similaridade não é uma recomendação validada com usuários reais.

### Por que não há login com o Spotify

As regras do Spotify em novembro de 2026 tornam o login inviável num site público:

- um app novo funciona para no máximo 5 contas, cadastradas à mão pelo dono;
- o dono precisa de Premium;
- o uso público só é liberado para empresas com 250 mil usuários ativos por mês.

Além disso, a Web API não entrega o histórico completo: o ZIP continua sendo a fonte. As fontes oficiais e a decisão estão em [docs/decisao-spotify.md](docs/decisao-spotify.md).

## Para desenvolvedores

```bash
python -m pip install -r requirements-dev.txt
python -m pytest -q
python -m ruff check .
python -m ruff format --check .
```

O CI roda os mesmos comandos no GitHub, mais `node --test tests/js/*.test.mjs` para o cálculo do app e os testes de navegador (`python -m pip install -r requirements-e2e.txt` e `python -m pytest -m navegador`).

**App do navegador (`site/`) num servidor local:** rode antes `python tools/empacotar_web.py`. Ele gera em `site/app/` as demos `demo-wrapped.zip`, `demo-bruno.zip`, `demo-carla.zip` e `demo-davi.zip`, que não ficam no Git; sem elas o "Ver um exemplo" não funciona.

**Dependências**, todas abertas (`tests/test_licencas.py` confere): pytest, Ruff e Playwright (MIT e Apache-2.0) e a fonte Figtree (SIL OFL 1.1). O site (`site/`) usa a Lenis (MIT), o Preact (MIT) e o htm (Apache-2.0); o app serve uma cópia dos dois últimos, com as licenças em `site/app/vendor/`.

**Contribuir:** abra uma *issue* ou um *pull request*. Nunca envie históricos reais: são dados pessoais. O histórico de cada versão está no [CHANGELOG](CHANGELOG.md).

## Rumo à 2.0

Uma ideia para o futuro é **descobrir pessoas com gosto parecido** e conversar com elas no app. Isso exigiria um servidor com consentimento explícito e cuidado com a LGPD, descoberta só por perfil resumido, moderação e, para o chat, um protocolo aberto como o [Matrix](https://matrix.org).

## Créditos

Feito por Carlos: [GitHub](https://github.com/Hazykiuu/SyncUp) · [X @HazyKiuu](https://x.com/HazyKiuu). Licença [MIT](LICENSE).
