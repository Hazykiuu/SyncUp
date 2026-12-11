// Stories da Batalha, desenhados a partir do JSON de montarBatalha (batalha.js), na moldura dos stories.
// Ordem: abertura, uma rodada por story, dupla mais afinada, suspense, quadro de medalhas e o pódio por último (regra do Carlos).
// V2.0: tudo no mundo novo (.st-mundo); pódio sem mola nem quique (trava anti-slop do plano).
import { html, useContext, useRef } from 'preact-htm';
import { TEMA } from '../batalha-temas.js';
import { acesas, fmtNum, NOTA_APROX, piso } from './logica.js';
import { Barras3D, Camadas, Contador, Entra, FraseCtx, LOGO, Revelacao, Slide, useCaber, useCaberCaixa, useFixo } from './slides.js';

const SELOS = { 'por-um-triz': 'Por um triz', massacre: 'Massacre' };
const MEDALHAS = [['ouro', 'ouro', 'ouros'], ['prata', 'prata', 'pratas'], ['bronze', 'bronze', 'bronzes']];
const textoMedalhas = (m) => MEDALHAS.filter(([t]) => m[t]).map(([t, um, varios]) => `${m[t]} ${m[t] === 1 ? um : varios}`).join(', ') || 'sem medalha';
const ordemMedalhas = (b) => b.lutadores.map((_, i) => i).sort((i, j) => {
  const x = b.lutadores[i].medalhas, y = b.lutadores[j].medalhas;
  return y.ouro - x.ouro || y.prata - x.prata || y.bronze - x.bronze || i - j;
});

// V2.0: abertura no preto, com a logo em 3D e o elenco, cada nome na cor da sua pessoa (mesmo desenho da do Match).
function Abertura({ b, i }) {
  return html`<${Slide} tipo="abertura" classe="sb st-mundo" i=${i}>
    <span class="mn-kicker">SyncUp · Batalha</span>
    <h2 class="mn-titulo-xl mn-match-titulo">${b.lutadores.length} na arena</h2>
    <div class="mn-match-palco"><${Barras3D} alturas=${LOGO.map(([h]) => h)} /></div>
    <ul class="mn-elenco" data-n=${b.lutadores.length}>${b.lutadores.map((l, k) => html`<li style=${{ '--k': k, color: l.cor }}>${l.nome}</li>`)}</ul>
    <p class="mn-fio">${b.rodadas.length} rodadas. Quem vence leva ouro; o pódio sai no fim.</p>
  <//>`;
}

// Cada rodada usa o desenho do seu modelo (registro: `desenho` em batalha-temas.js), na ordem da classificação.
// Os 10 temas de antes guardam os desenhos já aprovados; os outros usam o padrão do modelo: pista (corrida), anel
// (porcentagem), janela (relógio), folha (calendário), corrente (sequência) e pontos (contagem).
// Frações: do maior valor da rodada, ou da escala do registro (% e 24 h). Valor maior que 0 sempre aparece (piso);
// o número vem escrito ao lado. Animações: só transform, opacidade e traço.
const arco = (f, classe = '', r = 15) => html`<circle class="sb-arco-fundo" cx="20" cy="20" r=${r} pathLength="1" />
  ${f > 0 && html`<circle class=${`sb-arco ${classe}`} cx="20" cy="20" r=${r} pathLength="1" style=${{ '--f': f, strokeDasharray: `${f} 1` }} />`}`; // 0: sem ponto
const traco = (h, classe) => {
  const a = (h / 24) * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a);
  return html`<line x1=${(20 + 17 * s).toFixed(1)} y1=${(20 - 17 * c).toFixed(1)} x2=${(20 + 14.5 * s).toFixed(1)} y2=${(20 - 14.5 * c).toFixed(1)} class=${classe} style=${{ '--n': h }} />`;
};
const HORAS = Array.from({ length: 24 }, (_, h) => h);
// Pequenos múltiplos: um desenho por pessoa, numa grade. (f, v, k, tema)
const GLIFOS = {
  vinil: (f, v) => html`<svg viewBox="0 0 40 40" class="sb-glifo"><circle cx="20" cy="20" r="18" class="sb-vinil" />
    ${[13, 9.5].map((r) => html`<circle cx="20" cy="20" r=${r} class="sb-sulco" />`)}${arco(piso(v, f, 0.04))}<circle cx="20" cy="20" r="3.4" class="sb-selo-disco" /></svg>`,
  anel: (f, v) => html`<svg viewBox="0 0 40 40" class="sb-glifo">${arco(piso(v, f, 0.04), 'grosso')}</svg>`,
  horas24: (f, v) => html`<svg viewBox="0 0 40 40" class="sb-glifo">${HORAS.map((h) => traco(h, h < acesas(v, f, 24) ? 'sb-hora acesa' : 'sb-hora'))}</svg>`,
  lua: (f, v, k, t) => html`<svg viewBox="0 0 40 40" class="sb-glifo"><defs><clipPath id=${`sb-lua-${t.chave}-${k}`}><rect x="4" y="2" width=${(32 * piso(v, f, 0.06)).toFixed(1)} height="36" class="sb-lua-luz" /></clipPath></defs>
    <circle cx="20" cy="20" r="16" class="sb-lua" /><circle cx="20" cy="20" r="16" class="sb-lua acesa" clip-path=${`url(#sb-lua-${t.chave}-${k})`} /></svg>`,
  // Relógio: as horas do tema marcadas no mostrador e, dentro, o anel da fatia de cada um.
  janela: (f, v, k, t) => html`<svg viewBox="0 0 40 40" class="sb-glifo">${HORAS.map((h) => traco(h, h >= t.janela[0] && h < t.janela[1] ? 'sb-hora na-janela' : 'sb-hora'))}
    ${arco(piso(v, f, 0.04), 'grosso', 9)}</svg>`,
  // Calendário: 35 dias sob um fio de cabeçalho, sem caixa (nada de cartão); acende, linha a linha, a fração de cada um.
  folha: (f, v) => {
    const n = acesas(v, f, 35);
    return html`<svg viewBox="0 0 40 40" class="sb-glifo"><rect x="4.9" y="7" width="30.2" height="2.4" rx="1.2" class="sb-folha-topo" />
      ${Array.from({ length: 35 }, (_, d) => html`<rect x=${(4.9 + (d % 7) * 4.5).toFixed(1)} y=${(12.6 + Math.floor(d / 7) * 4.5).toFixed(1)} width="3.2" height="3.2" rx=".6"
        class=${d < n ? 'sb-dia acesa' : 'sb-dia'} style=${{ '--n': d }} />`)}</svg>`;
  },
};
// Lineares: uma linha por pessoa. (f, v, maior)
const LINHAS = {
  // V2.0: a pista vira uma pílula 3D na cor da pessoa, sobre um trilho apagado.
  pista: (f, v) => html`<span class="sb-pilula">${v > 0 && html`<i style=${{ '--f': f }}></i>`}</span>`,
  pontos: (f, v) => html`<span class="sb-pontos">${Array.from({ length: 20 }, (_, n) => html`<i class=${n < acesas(v, f, 20) ? 'aceso' : ''} style=${{ '--n': n }}></i>`)}</span>`,
  corrente: (f, v) => html`<span class="sb-corrente">${Array.from({ length: 14 }, (_, n) => html`<i class=${n < acesas(v, f, 14) ? 'aceso' : ''} style=${{ '--n': n }}></i>`)}</span>`,
  tally: (f, v, maior) => {
    const marcas = maior <= 25 ? v : acesas(v, f, 25);
    return html`<span class="sb-tally">${Array.from({ length: Math.ceil(marcas / 5) }, (_, g) => {
      const n = Math.min(5, marcas - g * 5);
      return html`<i class=${`g${n}`} style=${{ '--n': g }}>${Array.from({ length: Math.min(n, 4) }, () => html`<b></b>`)}${n === 5 && html`<s></s>`}</i>`;
    })}</span>`;
  },
  casas: (f, v) => html`<span class="sb-casas">${Array.from({ length: 10 }, (_, n) => html`<i class=${n < acesas(v, f, 10) ? 'pulou' : ''} style=${{ '--n': n }}></i>`)}</span>`,
};

function Rodada({ b, r, i }) {
  const ordem = r.valores.map((_, k) => k).sort((x, y) => r.posicoes[x] - r.posicoes[y] || x - y);
  const venc = ordem.filter((k) => r.posicoes[k] === 1);
  const maior = Math.max(...r.valores) || 1;
  const tema = TEMA[r.chave];
  const escala = tema.escala ?? maior;
  const fracao = (v) => Math.min(1, v / escala);
  const pessoa = (k) => b.lutadores[k];
  const d = tema.desenho;
  const medida = useRef(null);
  useCaber(medida, [r]); // 6 pessoas de nome longo: tudo encolhe junto (--e) em vez de vazar
  let corpo;
  if (GLIFOS[d]) {
    corpo = html`<ol class=${`sb-grade sb-${r.chave} sb-d-${d}`}>${ordem.map((k, n) => html`
      <li class=${`entra${r.posicoes[k] === 1 ? ' lider' : ''}`} style=${{ '--i': 3 + n * 0.4, '--lut': pessoa(k).cor }}>
        ${GLIFOS[d](fracao(r.valores[k]), r.valores[k], k, tema)}<span class="sb-nome">${pessoa(k).nome}</span><em>${fmtNum(r.valores[k], r.casas)}</em></li>`)}</ol>`;
  } else if (d === 'estante') {
    corpo = html`<ol class=${`sb-estante sb-${r.chave}`}>${ordem.map((k, n) => html`
      <li class=${`entra${r.posicoes[k] === 1 ? ' lider' : ''}`} style=${{ '--i': 3 + n * 0.4, '--lut': pessoa(k).cor, '--f': piso(r.valores[k], fracao(r.valores[k]), 0.03) }}>
        <em>${fmtNum(r.valores[k], r.casas)}</em><span class="sb-lombada"></span><span class="sb-nome">${pessoa(k).nome}</span></li>`)}</ol>`;
  } else {
    corpo = html`<ol class=${`sb-linhas sb-${r.chave} sb-d-${d}`}>${ordem.map((k, n) => html`
      <li class=${`entra${r.posicoes[k] === 1 ? ' lider' : ''}`} style=${{ '--i': 3 + n * 0.4, '--lut': pessoa(k).cor }}>
        <span class="sb-pos">${r.posicoes[k]}º</span><span class="sb-nome">${pessoa(k).nome}</span>
        ${LINHAS[d](fracao(r.valores[k]), r.valores[k], maior)}<em>${fmtNum(r.valores[k], r.casas)}</em></li>`)}</ol>`;
  }
  // V2.0: preto de respiro, tema pequeno, vencedor gigante na cor dele, número grande, carimbo e rodapé com fio.
  return html`<${Slide} tipo=${`rodada-${r.chave}`} classe=${`sb st-mundo sb-rodada sb-r-${r.chave}`} i=${i}>
    <span ref=${medida} hidden></span>
    <div class="sb-r-topo"><span class="mn-kicker">${r.titulo}</span>${r.destaque && html`<span class="sb-carimbo">${SELOS[r.destaque]}</span>`}</div>
    <h3 class="sb-r-vence" data-n=${venc.length}>${venc.map((k, n) => html`${n > 0 && html`<span class="sb-r-e"> e </span>`}<span style=${{ color: pessoa(k).cor }}>${pessoa(k).nome}</span>`)}</h3>
    <p class="sb-r-valor"><b>${fmtNum(r.valores[venc[0]], r.casas)}${r.unidade.startsWith('%') ? '%' : ''}</b> <span>${r.unidade.replace(/^%\s*/, '')}</span></p>
    ${corpo}
    <div class="mn-fio sb-r-pe">
      <p>${tema.frase}${b.aproximado && tema.aprox ? ` ${NOTA_APROX}` : ''}</p>
      ${r.alerta && html`<p><span class="sb-carimbo mini">Dedinho nervoso</span> ${r.alerta.nome} pulou ${fmtNum(r.alerta.valor, 1)}%</p>`}
    </div>
  <//>`;
}

// V2.0: a dupla mais afinada no campo ameixa da Sintonia (sem vidro): logo em 3D, nomes nas cores e o % gigante em rosa.
function Afinada({ b, ativo, i }) {
  const [x, y] = b.afinada.par.map((k) => b.lutadores[k]);
  const medida = useRef(null);
  useCaber(medida, [b]);
  return html`<${Slide} tipo="afinada" classe="sb st-mundo st-cabe" i=${i}>
    <span ref=${medida} hidden></span>
    <span class="mn-kicker">A dupla mais afinada</span>
    <div class="mn-sintonia-logo"><${Barras3D} alturas=${LOGO.map(([h]) => h)} /></div>
    <h3 class="sb-af-nomes"><span style=${{ color: x.cor }}>${x.nome}</span><span class="sb-r-e"> & </span><span style=${{ color: y.cor }}>${y.nome}</span></h3>
    <div class="mn-sintonia-num"><div class="mn-sintonia-mega"><${Contador} valor=${b.afinada.valor} casas=${1} ativo=${ativo} />%</div>
      <span class="mn-sintonia-rotulo">de escuta em comum</span></div>
    <div class="mn-fio sb-r-pe">
      ${b.afinada.artistaComum && html`<p>Unidos por <strong>${b.afinada.artistaComum}</strong></p>`}
      <p>Conta só o que vocês ouviram neste período.</p>
    </div>
  <//>`;
}

// V2.0: encarte numerado (01, 02…) com fios de 1 px; cada medalha é uma bolinha na cor do metal.
const Bolinhas = ({ m }) => html`<span class="sb-bolinhas"><span class="sr-only">${textoMedalhas(m)}</span>
  ${MEDALHAS.flatMap(([t]) => Array.from({ length: m[t] }, () => html`<i class=${t} aria-hidden="true"></i>`))}</span>`;
// V2.0: quadro de medalhas em dois tempos: "Quem levou a Batalha?" no preto e, na revelação, sobe o campo ardósia
// (o violeta fica para o pódio logo depois) com o encarte 01… e uma bolinha por medalha. (Substitui o suspense separado.)
function Quadro({ b, ativo, i }) {
  const bloco = useRef(null);
  useCaberCaixa(bloco, [b]);
  return html`<${Revelacao} tipo="medalhas" classe="sb" faixa="baixa" i=${i} ativo=${ativo}
    deps=${[]} pergunta="Quem levou a Batalha?"
    revela=${() => html`<div ref=${bloco} class="sb-q-bloco">
      <span class="mn-kicker">Quadro de medalhas</span>
      <h3 class="sb-q-titulo">${b.detalhe ? 'Decidido no detalhe' : 'Contagem final'}</h3>
      <ol class="sb-encarte">${ordemMedalhas(b).map((k, n) => {
        const l = b.lutadores[k];
        return html`<li style=${{ '--k': n }}><span class="sb-enc-num">${String(n + 1).padStart(2, '0')}</span>
          <b style=${{ color: l.cor }}>${l.nome}</b><${Bolinhas} m=${l.medalhas} /></li>`;
      })}</ol>
      <p class="mn-fio sb-r-pe"><span><i class="sb-leg ouro"></i>ouro <i class="sb-leg prata"></i>prata <i class="sb-leg bronze"></i>bronze</span></p>
    </div>`} />`;
}

// Último story: o pódio no visual "Capa do disco" (violeta + dourado): degraus em pílula 3D na cor de cada um (2º, 1º, 3º),
// o campeão gigante, o título de classe no carimbo e o placar no encarte. Empates: "Empate no topo" ou "Empate geral".
function Podio({ b, ativo, i }) {
  const campeoes = b.campeoes.map((k) => b.lutadores[k]);
  const ordem = ordemMedalhas(b);
  const igual = (x, y) => x.ouro === y.ouro && x.prata === y.prata && x.bronze === y.bronze;
  const pos = ordem.map((k, n) => 1 + ordem.slice(0, n).filter((j) => !igual(b.lutadores[j].medalhas, b.lutadores[k].medalhas)).length);
  const geral = campeoes.length >= 3;
  const medida = useRef(null), frase = useFixo(useContext(FraseCtx), ativo);
  useCaber(medida, [b, frase]);
  const sep = (n, total) => (n === 0 ? '' : n === total - 1 ? ' e ' : ', '); // A, B e C
  const nomes = campeoes.map((l, n) => html`${n > 0 && html`<span class="sb-r-e">${sep(n, campeoes.length)}</span>`}<span style=${{ color: l.cor }}>${l.nome}</span>`);
  return html`<${Slide} tipo="podio" classe="sb st-mundo s-poster" faixa="alta" i=${i}>
    <span ref=${medida} hidden></span>
    <${Entra} i=${0} tag="p" classe="mn-poster-topo"><b>SyncUp</b> · Batalha<//>
    <${Entra} i=${1} classe="mn-poster-capa">
      <span class="mn-poster-kicker">${campeoes.length === 1 ? 'Quem levou' : campeoes.length === 2 ? 'Empate no topo' : 'Empate geral'}</span>
      ${!geral && html`<ol class="sb-degraus" aria-label="Pódio">${[1, 0, 2].filter((n) => n < ordem.length).map((n) => {
        const l = b.lutadores[ordem[n]];
        return html`<li class=${`p${pos[n]}`} style=${{ '--lut': l.cor, '--k': 2 - n }}><b>${l.nome}</b><i class="mn-pilula"><${Camadas} /><span>${pos[n]}º</span></i></li>`;
      })}</ol>`}
      <h2 class="mn-poster-nomes sb-campeao" data-n=${campeoes.length}>${nomes}</h2>
      <p class="mn-poster-frase">${b.titulo && !geral && html`<mark>${b.titulo}</mark>`} <span>${geral ? 'Todos com ' : ''}${textoMedalhas(campeoes[0].medalhas)}</span></p>
      ${frase && html`<p class="mn-poster-ia">${frase}</p>`}
    <//>
    <${Entra} i=${2} classe="mn-poster-encarte">
      <span class="mn-poster-kicker">Placar final</span>
      <ol class="mn-poster-faixas">${ordem.slice(0, 3).map((k, n) => {
        const l = b.lutadores[k];
        return html`<li><span class="mn-faixa-num">0${pos[n]}</span><b style=${{ color: l.cor }}>${l.nome}</b><${Bolinhas} m=${l.medalhas} /></li>`;
      })}</ol>
      <p class="sb-p-afinada"><span class="mn-poster-kicker">A dupla mais afinada</span>
        ${b.lutadores[b.afinada.par[0]].nome} & ${b.lutadores[b.afinada.par[1]].nome} · ${fmtNum(b.afinada.valor, 1)}%</p>
    <//>
    <${Entra} i=${3} tag="p" classe="mn-poster-pe">Compare comigo · <b>hazykiuu.github.io/SyncUp</b><//>
  <//>`;
}

// Slides na ordem do plano; cada rodada tem tipo próprio (o player usa o tipo como chave).
export function slidesDaBatalha(b) {
  return [
    { tipo: 'abertura', render: (p) => html`<${Abertura} b=${b} ...${p} />` },
    ...b.rodadas.map((r) => ({ tipo: `rodada-${r.chave}`, titulo: r.titulo, render: (p) => html`<${Rodada} b=${b} r=${r} ...${p} />` })),
    { tipo: 'afinada', render: (p) => html`<${Afinada} b=${b} ...${p} />` },
    { tipo: 'medalhas', render: (p) => html`<${Quadro} b=${b} ...${p} />` },
    { tipo: 'podio', render: (p) => html`<${Podio} b=${b} ...${p} />` },
  ];
}
