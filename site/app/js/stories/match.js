// Stories do Match como duetos, desenhados a partir de duetos() (match.js), na moldura dos stories.
// Ordem: abertura, um story por dupla (ou trio) formada e o dueto mais afinado por último (pôster).
import { html, useContext, useRef } from 'preact-htm';
import { CORES } from '../batalha.js';
import { duetos, faixaDoNivel, linhaDoPar, melhorPar } from '../match.js';
import { fmtNum } from './logica.js';
import { Barras3D, Contador, FraseCtx, LOGO, Revelacao, Slide, useCaberCaixa, useFixo } from './slides.js';

const ROSA = [245, 115, 160];
export const LIMITE_STORY = 3; // refrão e Lado B nos stories e no pôster

// Duas faixas, uma por pessoa, sobrepostas no meio: o trecho comum tem a largura do jaccard (com piso visível).
// shortcut: as duas pessoas ganham a mesma largura (o resultado não traz o tamanho de cada ranking).
export const larguraComum = (j) => (j > 0 ? Math.max(j, 0.04) : 0);
export function Faixas({ l, cor }) {
  const n = l.refrao.length;
  return html`<div class="faixas" style=${{ '--j': larguraComum(l.jaccard), '--ca': cor(l.x), '--cb': cor(l.y) }} role="img"
    aria-label=${n ? `Faixas de ${l.x} e ${l.y}: o trecho do meio são os ${n === 1 ? 'artista em comum' : `${n} artistas em comum`}` : `Faixas de ${l.x} e ${l.y}: nenhum artista em comum`}>
    <i class="faixa-a"></i><i class="faixa-b"></i><i class="faixa-comum"></i></div>
    <p class="faixas-legenda">Artistas em comum</p>`;
}
export const Nomes = ({ nomes, cor, tag = 'h3', classe = '' }) => html`<${tag} class=${`dueto-nomes ${classe}`}>${nomes.map((n, k) => html`${k > 0 && html`<span class="dueto-x" aria-hidden="true"> × </span>`}<span style=${{ color: cor(n) }}>${n}</span>`)}<span class="sr-only">${nomes.join(' e ')}</span></${tag}>`;
const refraoTexto = (lista) => lista.slice(0, LIMITE_STORY).join(' · ');

// V2.0: abertura no preto de respiro, com a logo em 3D e o elenco, cada nome na cor da sua pessoa.
function Abertura({ r, cor, i }) {
  const n = r.pares.length;
  return html`<${Slide} tipo="abertura" classe="sm st-mundo" i=${i}>
    <span class="mn-kicker">SyncUp · Match</span>
    <h2 class="mn-titulo-xl mn-match-titulo">Os duetos do grupo</h2>
    <div class="mn-match-palco"><${Barras3D} alturas=${LOGO.map(([h]) => h)} /></div>
    <ul class="mn-elenco" data-n=${r.nomes.length}>${r.nomes.map((nome, k) => html`<li style=${{ '--k': k, color: cor(nome) }}>${nome}</li>`)}</ul>
    <p class="mn-fio">${r.nomes.length} pessoas, ${n} ${n === 1 ? 'grupo' : 'grupos'}. O dueto mais afinado sai no fim.</p>
  <//>`;
}

// V2.0: uma pílula 3D por pessoa; o trecho claro na ponta é a parte em comum (Jaccard), igual para as duas.
function Pilulas({ l, cor }) {
  const n = l.refrao.length;
  return html`<div class="mn-duo-pilulas" style=${{ '--j': larguraComum(l.jaccard) }} role="img"
    aria-label=${n ? `${l.x} e ${l.y}: o trecho claro são os ${n === 1 ? 'artista em comum' : `${n} artistas em comum`}` : `${l.x} e ${l.y}: nenhum artista em comum`}>
    ${[l.x, l.y].map((nome, k) => html`<div class="mn-duo-pilula" style=${{ '--c': cor(nome), '--k': k }}><span>${nome}</span><i><b></b></i></div>`)}
  </div>`;
}

function LinhaMundo({ l, cor, ativo, grande }) {
  return html`<div class=${`mn-duo-linha${grande ? ' grande' : ''}`}>
    ${!grande && html`<p class="mn-duo-sub">${l.x} × ${l.y}</p>`}
    <p class="mn-duo-nota"><b>${grande && ativo !== undefined ? html`<${Contador} valor=${l.pontuacao} casas=${1} ativo=${ativo} />` : fmtNum(l.pontuacao, 1)}%</b><span>${l.nivel}</span></p>
    <${Pilulas} l=${l} cor=${cor} /></div>`;
}

function Grupo({ d, n, cor, ativo, i }) {
  const trio = d.nomes.length === 3;
  return html`<${Slide} tipo=${`par-${n}`} classe=${`sm st-mundo mn-duo${trio ? ' mn-trio' : ''}`} i=${i}>
    <span class="mn-kicker">${trio ? 'Um trio' : `Dueto nº ${n + 1}`}</span>
    <${Nomes} nomes=${d.nomes} cor=${cor} classe="mn-duo-nomes" />
    <div class="mn-duo-linhas">${d.linhas.map((l) => html`<${LinhaMundo} l=${l} cor=${cor} ativo=${ativo} grande=${!trio} />`)}</div>
    <dl class="mn-duo-encarte">
      <div><dt>Refrão em comum</dt><dd>${d.refrao.length ? refraoTexto(d.refrao) : 'Nenhum artista em comum nos rankings.'}</dd></div>
      ${!trio && d.ladoB.map((p) => html`<div><dt>Lado B de ${p.para}</dt><dd>${p.origens[0].artistas.length ? refraoTexto(p.origens[0].artistas) : 'nada de novo para indicar.'}</dd></div>`)}
    </dl>
  <//>`;
}

// V2.0: pôster em dois tempos: "Qual é o dueto mais afinado?" no preto e, na revelação, sobe o campo do nível do melhor par
// com o %, os nomes, o nível e o refrão em comum. As barras da revelação fazem o papel das barras do pôster.
function Poster({ r, cor, ativo, i }) {
  const [x, y] = melhorPar(r);
  const l = linhaDoPar(r, x, y), bloco = useRef(null), frase = useFixo(useContext(FraseCtx), ativo);
  useCaberCaixa(bloco, [r, frase]);
  const refrao = l.refrao.slice(0, LIMITE_STORY);
  return html`<${Revelacao} tipo="dueto" classe="sm mn-match-poster" faixa=${faixaDoNivel(l.nivel)} i=${i} ativo=${ativo}
    deps=${[]} pergunta="Qual é o dueto mais afinado?"
    revela=${(revelado) => html`<div ref=${bloco} class="mn-match-bloco">
      <div class="mn-poster-capa">
        <span class="mn-poster-kicker">O dueto mais afinado</span>
        <p class="mn-poster-pct"><${Contador} valor=${l.pontuacao} casas=${1} ativo=${ativo && revelado} /><small>%</small></p>
        <${Nomes} nomes=${[x, y]} cor=${cor} tag="h3" classe="mn-poster-nomes" />
        <p class="mn-poster-frase"><mark>${l.nivel}</mark> <span>${l.refrao.length} ${l.refrao.length === 1 ? 'artista' : 'artistas'} em comum</span></p>
        ${frase && html`<p class="mn-poster-ia">${frase}</p>`}
      </div>
      <div class="mn-poster-encarte">
        <span class="mn-poster-kicker">Refrão em comum</span>
        ${refrao.length ? html`<ol class="mn-poster-faixas">${refrao.map((a, k) => html`<li><span class="mn-faixa-num">0${k + 1}</span><b>${a}</b></li>`)}</ol>`
          : html`<p class="mn-poster-vazio">Nenhum artista em comum nos rankings.</p>`}
      </div>
      <p class="mn-poster-pe"><b>SyncUp</b> · Match · Qual é a nossa sintonia? · <b>hazykiuu.github.io/SyncUp</b></p>
    </div>`} />`;
}

export function slidesDoMatch(r) {
  const cor = (n) => CORES[r.nomes.indexOf(n) % CORES.length];
  return [
    { tipo: 'abertura', render: (p) => html`<${Abertura} r=${r} cor=${cor} ...${p} />` },
    ...duetos(r).map((d, n) => ({ tipo: `par-${n}`, titulo: d.nomes.join(' × '), render: (p) => html`<${Grupo} d=${d} n=${n} cor=${cor} ...${p} />` })),
    { tipo: 'dueto', titulo: 'O dueto mais afinado', render: (p) => html`<${Poster} r=${r} cor=${cor} ...${p} />` },
  ];
}
