---
version: 1
slug: "site-app"
primary_target: "site/app"
related_targets: ["site/app/app.css", "site/app/js/main.js", "site/app/js/envio.js", "site/app/js/resultado.js", "site/estilo.css"]
---

# App (entrada e resultado): superfície Operate

Escopo: a entrada de cada modo (topo, caixa de soltar o ZIP, progresso) e a tela de resultado (abas, cartões, rankings, "tocando agora", dock) em `site/app`. Os stories em si têm brief próprio (`site-app-js-stories.md`). Os arquivos em `site/app` saem de `python tools/empacotar_web.py`.
Para quê serve: levar a pessoa do ZIP ao resultado sem dúvida, e do resultado aos stories e ao pôster. Ferramenta, não vitrine: claro, rápido, sem enfeite.
Público: amigos do Carlos no Brasil, no celular, com o ZIP do Spotify na mão. Referência de aparelho: Redmi.
Intocáveis: a logo (4 barras verde → violeta) e as capas do Spotify sempre nítidas.
Parece errado: cara de feito por IA; painel genérico de dashboard.

## Estado (09/12/2026)
- **Base (commit `d02a555`):** saem as luzes coloridas do topo de cada modo e o texto em degradê (vira verde chapado).
- **Topo dos modos (commits `9dc611e`, `e0e7f95`):** faixa chapada no campo do modo (vinho Dupla, cobre Wrapped, ardósia Batalha, violeta Match), como na landing, numa frase só. Saem a capa quadrada com ícone e a luz ambiente verde e lilás padrão; sem luz ambiente nem com capas (a função luzAmbiente ainda grava --luz-*, mas nada lê). O que sai do aparelho com "Capas e som" ligado fica junto da caixa, por modo.
- **Sem verde genérico (commit `3272ac0`):** sai a luz atrás do resultado e a `--tinta` dos modos. A capa vazia do "tocando agora" fica chapada no campo. Fila atual, barra do trecho, abas, alternadores e links "ponte" deixam o verde.
- **Dupla como Lado A e Lado B (commit `ab84054`, `envio.js`):** os cartões viram "Lado A" e "Lado B" com o avatar; sai o "Pessoa A" e o rótulo repetido. Área de soltar e progresso chapados.
- **Abas como lado de disco (commit `ee5d7b5`):** só texto, com o sulco que cresce na aba ativa. Rótulos num estilo só (caixa normal, `.85–.9rem`, 700, `--sub`). Botão de contorno com canto 12px, seta sem círculo que anda no hover, pílula só no botão verde.
- **Rankings (commit `e0e7f95`, `resultado.js`):** a faixa 1 cresce, a barra fica só no top 3 e o quadrado de iniciais fica chapado. "Só X" vazio vira uma nota em vez de cartão.

## Direction contract
THESIS: O app é o toca-discos: põe o ZIP, toca o resultado. Mesmo mundo dos stories, mais quieto, porque aqui a pessoa está operando.
OWN-WORLD: Preto de respiro, topo numa faixa chapada do campo do modo. Verde É Você: verde só na pessoa A / Lado A, no botão principal, na palavra que fala com o leitor e no foco. Sem luz ambiente, sem degradê decorativo. Vidro só no topo, na barra de modos, no dock e nos controles dos stories.
STORY: A pessoa escolhe o modo, solta o ZIP, vê o progresso, lê o resultado em lados de disco e abre os stories.
FIRST VIEWPORT: Faixa do modo com uma frase, a caixa de soltar logo abaixo e o aviso do que sai do aparelho junto dela.
FORM: canon (ferramenta), com o tom musical nos detalhes: Lado A/B, abas como lado de disco com sulco, rankings com a faixa 1 maior.

## O que não fazer
- Verde em barra, aba, alternador, link ou fundo que não seja "você".
- Luz ambiente atrás do resultado ou do topo; degradê fora da logo e do fio da tracklist.
- Vidro em cartões.
- Pílula fora do botão verde; caixa alta em rótulos.
- Cartão vazio só para dizer que não há dado: use uma nota.
- "Pessoa A / Pessoa B" no lugar de Lado A / Lado B.

## Em aberto (para depois)
- Capas reais nos rankings: precisam de busca na rede (respeitar o "Capas e som" e o aviso de privacidade; sem rede no "Ver um exemplo").
- Ainda não medido no Redmi.
