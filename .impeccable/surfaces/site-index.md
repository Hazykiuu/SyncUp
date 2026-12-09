---
version: 1
slug: "site-index"
primary_target: "site/index.html"
related_targets: ["site/estilo.css", "site/assets/stories", "tools/capturar_stories.py"]
---

# Landing (página inicial): superfície Persuade

Escopo: a página inicial `site/index.html` e o estilo comum em `site/estilo.css`. Herda o mundo novo dos stories (`site-app-js-stories.md`).
Para quê serve: convencer o amigo do Carlos a pedir o histórico ao Spotify hoje e abrir o app amanhã. Mostrar o que sai no fim (os stories reais) e que nada sai do aparelho.
Público: amigos do Carlos no Brasil, no celular, que chegam por um link ou por um story compartilhado. Referência de aparelho: Redmi.
Intocáveis: a logo (4 barras verde → violeta) e as capas do Spotify sempre nítidas.
Parece errado: cara de feito por IA; landing de SaaS genérica (ícone + título × 3, pílulas por todo lado, brilhos).

## Estado (09/12/2026)
- **Base (commit `d02a555`):** saem as auras dos modos, da privacidade e do respiro, e o texto em degradê. O que era degradê vira verde chapado. O preto e os 4 campos viram variáveis `--campo-*` em `site/estilo.css`.
- **Topo (commit `f2a13a9`):** título "Quanto *você* e seus amigos combinam?" com o "você" em verde e, ao lado, a abertura da Dupla em dois tempos com o HTML dos stories. Revela 2,4 s depois de aparecer na tela, na hora com menos movimento; um clique revela ou repete. Saem a luz das capas e a placa de vidro.
- **Os 4 modos (commits `b797828`, `fc9480e`):** cada modo numa faixa chapada do seu campo: vinho `#4f1430` Dupla, cobre `#542514` Wrapped, ardósia `#1f2430` Batalha, violeta `#2a1d63` Match. O destaque do campo vai no número, nos fatos e no link. "faixa" pequeno em cima do número (`faixa 01–04`). Imagens dos stories atuais em `site/assets/stories/*.jpg`, geradas por `tools/capturar_stories.py` a partir do "Ver um exemplo".
- **Números (commit `807f01a`, `fc9480e`):** faixa cobre com os números maiores; o 2,4 s conta do zero quando aparece (pronto com menos movimento).
- **Jornada "Do ZIP ao story" (commits `807f01a`, `ab84054`, `fc9480e`):** painel chapado no campo violeta, sem brilho e sem numerais (os numerais ficam só nos modos, como faixas). As pílulas dos stories viraram uma frase.
- **Privacidade (commit `fc9480e`):** aparece uma vez em cada forma: a frase do respiro sem botão repetido, a faixa só com o 2,4 s contando e as colunas sem ícones.
- **Fecho (commit `fc9480e`):** "Abrir o app" é o botão verde; "Pedir o histórico ao Spotify" vira link sublinhado. A pauta do rodapé fica.
- **Botões e rótulos (commit `ee5d7b5`):** pílula só no botão verde; botão de contorno com canto 12px; a seta perde o círculo e anda para a direita no hover. Rótulos num estilo só: caixa normal, `.85–.9rem`, peso 700, cor `--sub`.

## Direction contract
THESIS: A landing é o encarte do disco: mostra as faixas (os 4 modos) com os stories reais e convence sem gritar. O que é música fica e fica mais claro; o padrão genérico de landing sai.
OWN-WORLD: Preto de respiro e faixas chapadas nos campos dos stories (vinho, cobre, ardósia, violeta), em largura total, como encarte. Verde É Você: verde só no logo, no "você" do título, no botão principal e no foco. Sem luz ambiente, sem degradê decorativo (degradê só na logo e no fio da tracklist). Vidro só no topo.
STORY: A pessoa vê a abertura revelar sozinha, entende os 4 modos pelas faixas, confia que nada sai do aparelho e pede o histórico ao Spotify.
FIRST VIEWPORT: Título curto com "você" em verde e a abertura da Dupla em dois tempos ao lado (no celular, embaixo), revelando em 2,4 s.
FORM: canon (landing de produto), com o tom musical como assinatura: Lado A/B, `faixa 01–04`, tracklist com ▶, pauta do rodapé, contagem do 2,4 s.

## O que não fazer
- Verde em fundo, campo, brilho ou destaque genérico.
- Degradê, aura ou luz atrás de cartões e imagens.
- Vidro fora do topo.
- Pílula fora do botão verde; seta dentro de círculo.
- Ícone + título × 3; repetir a privacidade em várias seções.
- Caixa alta em rótulos (só na telemetria e nos selos que copiam o kicker dos stories).
- Mocks no lugar dos stories reais.

## Em aberto (para depois)
- Fundir "Do ZIP ao story, sem sair do aparelho" com "Como usar o SyncUp": hoje as duas seções contam o mesmo caminho.
- Faixas dos modos sem canto (de ponta a ponta, como encarte) e a Batalha com outra composição, para as 4 faixas não ficarem iguais.
- Ainda não medido no Redmi.
