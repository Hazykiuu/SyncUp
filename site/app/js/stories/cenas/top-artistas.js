// Cena "Top artistas" (Stories vivos · Barras e palavras): desfile em tela cheia do N-ésimo ao 1º,
// com faixas de cor chapada, capas quadradas nítidas, posição e lista completa 01–0N embaixo.
// O estado base do CSS é o quadro final completo (1º no palco + lista 01–0N).
import { html, useContext } from 'preact-htm';
import { aprox, fmtNum, NOTA_APROX } from '../logica.js';
import { Capa, CapasCtx, capaTeste, chaveCapa, doSpotify, Slide } from '../base.js';

const DUR = 12;
const seg = (s) => `${s.toFixed(2)}s`;

// Cores chapadas do 1º ao 5º lugar (sempre com tinta escura #0c0b10 por cima).
export const CORES_DESFILE = ['#ffd23f', '#f6efe2', 'var(--logo-3)', '#faafc9', '#c4b7ff'];

// Formata horas do artista: abaixo de 0,5 h vira "menos de 1 h" (evita "0 h" no halfEven).
export function formatarHorasArtista(horas, aproximado = false) {
  const h = Number(horas) || 0;
  if (h < 0.5) return 'menos de 1 h';
  return `${aprox(aproximado)}${fmtNum(Math.max(1, h))} h`;
}

// Cronograma da cena (s): sem buraco no desfile e quadro final completo em <= 70% de 12 s (8,4 s).
// Razão exata overlap / durPassa = 0,28 / 1,40 = 0,20 (bate com 20%/80% em @keyframes sv-ta-passa).
export function cronogramaTopArtistas(n) {
  const total = Math.max(1, Math.min(5, Math.round(Number(n) || 1)));
  if (total === 1) {
    return {
      dur: DUR,
      passo: 0,
      overlap: 0.5,
      durPassa: 0,
      entraInicio: 0.2,
      entraDur: 0.5,
      desfileFim: 0.7,
      listaIni: 1.15,
      listaPasso: 0.22,
      listaFim: 1.63,
      fim: 2.03,
      laco: 2.6,
    };
  }
  const passo = 1.12;
  const overlap = 0.28;
  const durPassa = 1.4;
  const entraInicio = Number(((total - 1) * passo).toFixed(2));
  const entraDur = overlap;
  const desfileFim = Number((entraInicio + entraDur).toFixed(2));
  const listaIni = Number((desfileFim + 0.65).toFixed(2));
  const listaPasso = 0.3;
  const listaDur = 0.48;
  const listaFim = Number((listaIni + (total - 1) * listaPasso + listaDur).toFixed(2));
  const fim = Number((listaFim + 0.4).toFixed(2));
  const laco = total === 5 ? 8.4 : Number((fim + 0.6).toFixed(2));
  return {
    dur: DUR,
    passo,
    overlap,
    durPassa,
    entraInicio,
    entraDur,
    desfileFim,
    listaIni,
    listaPasso,
    listaFim,
    fim,
    laco,
  };
}

export function TopArtistas({ d, i }) {
  const capas = useContext(CapasCtx);
  const top = (d.top_artistas || []).slice(0, 5);
  if (!top.length) return null;

  const n = top.length;
  const lerUrl = (a) => capaTeste(a) || capas?.get(chaveCapa(a, 'artista'))?.url || null;
  const capaSpotify = top.map(lerUrl).find(doSpotify);
  const temMarca = Boolean(capaSpotify);
  const c = cronogramaTopArtistas(n);
  const ordem = [...top].reverse(); // do N-ésimo ao 1º: o 1º chega por último e fica

  const kicker = n === 5
    ? 'Seu top 5 de todos os tempos'
    : n === 1
      ? 'Seu artista nº 1 de todos os tempos'
      : `Seu top ${n} de todos os tempos`;

  const resumoSr = [
    `${kicker}.`,
    ...top.map((a, idx) => `${idx + 1}º lugar: ${a.nome}, ${formatarHorasArtista(a.horas, d.aproximado)}.`),
    d.aproximado ? NOTA_APROX : '',
  ].filter(Boolean).join(' ');

  return html`<${Slide} tipo="top_artistas" classe="st-mundo sv" capa=${capaSpotify} i=${i}>
    <div class=${`sv-cena sv-ta-cena${n === 1 ? ' sv-ta-um' : ''}${temMarca ? ' sv-ta-com-marca' : ''}`} style=${{
      '--sv-ta-passo': seg(c.passo),
      '--sv-ta-dur-passa': seg(c.durPassa),
      '--sv-ta-entra-ini': seg(c.entraInicio),
      '--sv-ta-entra-dur': seg(c.entraDur),
      '--sv-ta-lista-ini': seg(c.listaIni),
      '--sv-ta-lista-passo': seg(c.listaPasso),
      '--sv-ta-nota-ini': seg(c.listaFim),
      '--sv-ta-laco': seg(c.laco),
    }}>
      <p class="sr-only">${resumoSr}</p>

      <header class="sv-ta-topo" aria-hidden="true">
        <span class="sv-ta-kicker">${kicker}</span>
        <h3 class="mn-titulo-xl sv-ta-titulo">${n === 1 ? 'Artista' : 'Artistas'}</h3>
      </header>

      <div class="sv-ta-desfile" aria-hidden="true">
        ${ordem.map((a, k) => {
          const pos = n - k;
          const fica = k === n - 1;
          const cor = CORES_DESFILE[(pos - 1) % CORES_DESFILE.length];
          return html`<div
            class=${`sv-ta-item${fica ? ' sv-ta-fica' : ''}`}
            style=${{ '--sv-ta-k': k, '--sv-ta-c': cor }}
          >
            <span class="sv-ta-nome"><span>${a.nome}</span></span>
            <${Capa} item=${a} tipo="artista" classe="sv-ta-foto" />
            <span class="sv-ta-pos">${pos}º</span>
          </div>`;
        })}
      </div>

      <ol class="sv-ta-lista" aria-hidden="true">
        ${top.map((a, k) => html`<li style=${{ '--sv-ta-k': k }}>
          <span class="sv-ta-rank">0${k + 1}</span>
          <b class="sv-ta-lista-nome">${a.nome}</b>
          <em class="sv-ta-horas">${formatarHorasArtista(a.horas, d.aproximado)}</em>
        </li>`)}
      </ol>

      ${d.aproximado && html`<p class="sv-nota" aria-hidden="true">${NOTA_APROX}</p>`}
    </div>
  <//>`;
}
