// Cena "Top músicas" (Stories vivos · Barras e palavras): campo cobre chapado (#542514, zero degradê de capa),
// capa quadrada da nº 1 + vinil CSS girando + Rolo de plays + tracklist "A seguir" (02–0N).
// O estado base do CSS é o quadro final completo.
import { html, useContext } from 'preact-htm';
import { fmtNum } from '../logica.js';
import { Cabe, Capa, CapasCtx, capaTeste, chaveCapa, doSpotify, Rolo, Slide } from '../base.js';

const DUR = 12;
const MAX_PASSOS = 8;
const seg = (s) => `${s.toFixed(2)}s`;

// Passos crescentes para o Rolo CSS de plays da música nº 1 (1 play fica fixo sem rolagem vazia).
export function passosPlaysMusica(plays) {
  const alvo = Math.max(1, Math.round(Number(plays) || 1));
  if (alvo === 1) return [1];
  const qtd = Math.min(MAX_PASSOS, alvo);
  return Array.from({ length: qtd }, (_, k) =>
    (k === qtd - 1 ? alvo : Math.max(1, Math.round(1 + ((alvo - 1) * k) / (qtd - 1))))
  );
}

// Cronograma da cena (s): quadro final completo em <= 6,50 s (54,2% de 12 s; <= 70%).
export function cronogramaTopMusicas(n) {
  const total = Math.max(1, Math.min(5, Math.round(Number(n) || 1)));
  const resto = total - 1;
  const listaIni = 4.1;
  const listaPasso = 0.5;
  const listaDur = 0.55;
  const listaFim = resto > 0 ? Number((listaIni + (resto - 1) * listaPasso + listaDur).toFixed(2)) : 3.5;
  const fim = resto > 0 ? Number((listaFim + 0.35).toFixed(2)) : 3.9;
  return {
    dur: DUR,
    capaIni: 0.5,
    capaFim: 1.4,
    vinilIni: 1.0,
    vinilFim: 1.9,
    roloIni: 1.4,
    roloFim: 3.5,
    listaTituloIni: resto > 0 ? 3.8 : 0,
    listaIni: resto > 0 ? listaIni : 0,
    listaPasso,
    listaFim,
    fim,
    laco: 1.2,
  };
}

export function TopMusicas({ d, i }) {
  const capas = useContext(CapasCtx);
  const top = (d.top_musicas || []).slice(0, 5);
  if (!top.length) return null;

  const n = top.length;
  const [um, ...resto] = top;
  const lerCapa = (m) => (capaTeste(m) ? { url: capaTeste(m) } : capas?.get(chaveCapa(m, 'faixa')) || null);
  const capaUm = lerCapa(um);
  const capaSpotify = top.map((m) => lerCapa(m)?.url).find(doSpotify);
  const temMarca = Boolean(capaSpotify);

  const playsUm = Math.max(1, Math.round(Number(um.plays) || 1));
  const passos = passosPlaysMusica(playsUm);
  const digitos = fmtNum(playsUm).length;
  const c = cronogramaTopMusicas(n);

  const kicker = n === 1 ? 'A que mais tocou' : 'As que mais tocaram';
  const unidadeUm = playsUm === 1 ? 'play' : 'plays';
  const resumoSr = [
    `${kicker}.`,
    `1º lugar: ${um.nome}, de ${um.artista}, ${fmtNum(playsUm)} ${unidadeUm}.`,
    ...resto.map((m, idx) => `${idx + 2}º lugar: ${m.nome}, de ${m.artista}, ${fmtNum(m.plays)} ${m.plays === 1 ? 'play' : 'plays'}.`),
  ].join(' ');

  return html`<${Slide}
    tipo="top_musicas"
    classe="st-mundo sv"
    faixa="media"
    i=${i}
    capa=${capaSpotify}
    link=${n === 1 ? capaUm?.link : undefined}
  >
    <div
      class=${`sv-cena sv-tm-cena${n === 1 ? ' sv-tm-so-uma' : ''}${passos.length <= 1 ? ' sv-tm-um-play' : ''}${temMarca ? ' sv-tm-com-marca' : ''}`}
      style=${{
        '--sv-tm-n': passos.length,
        '--sv-tm-digitos': digitos,
        '--sv-tm-curva': passos.length > 1 ? `steps(${passos.length}, jump-none)` : 'linear',
        '--sv-tm-capa-ini': seg(c.capaIni),
        '--sv-tm-vinil-ini': seg(c.vinilIni),
        '--sv-tm-rolo-ini': seg(c.roloIni),
        '--sv-tm-rolo-dur': seg(c.roloFim - c.roloIni),
        '--sv-tm-seguir-ini': seg(c.listaTituloIni),
        '--sv-tm-lista-ini': seg(c.listaIni),
        '--sv-tm-lista-passo': seg(c.listaPasso),
        '--sv-tm-laco': seg(c.laco),
      }}
    >
      <p class="sr-only">${resumoSr}</p>

      <div class="sv-tm-corpo" aria-hidden="true">
        <header class="sv-tm-topo">
          <span class="sv-tm-kicker">${kicker}</span>
          <h3 class="mn-titulo-xl sv-tm-titulo">${n === 1 ? 'Música' : 'Músicas'}</h3>
        </header>

        <div class="sv-tm-um">
          <div class="sv-tm-palco">
            <div class="sv-tm-disco" aria-hidden="true">
              <span class="sv-tm-vinil"></span>
              <${Capa} item=${um} tipo="faixa" classe="sv-tm-capa-um" />
            </div>

            <div class=${`sv-tm-plays-bloco${digitos >= 4 ? ' sv-tm-num-longo' : ''}`}>
              <${Rolo} itens=${passos.map((v) => fmtNum(v))} classe="sv-tm-rolo" />
              <span class="sv-tm-plays-un">${unidadeUm}</span>
            </div>
          </div>

          <div class="sv-tm-um-meta">
            <${Cabe} tag="h2" classe="sv-tm-um-nome" texto=${um.nome} />
            <p class="sv-tm-um-artista">${um.artista}</p>
          </div>
        </div>

        ${resto.length > 0 && html`<div class="sv-tm-seguintes">
          <p class="sv-tm-seguir">A seguir</p>
          <ol class="sv-tm-lista">
            ${resto.map((m, k) => html`<li style=${{ '--sv-tm-k': k }}>
              <span class="sv-tm-rank">0${k + 2}</span>
              <${Capa} item=${m} tipo="faixa" classe="sv-tm-mini-capa" />
              <span class="sv-tm-meta">
                <b>${m.nome}</b>
                <small>${m.artista}</small>
              </span>
              <em class="sv-tm-qtd">${fmtNum(m.plays)}×</em>
            </li>`)}
          </ol>
        </div>`}
      </div>
    </div>
  <//>`;
}
