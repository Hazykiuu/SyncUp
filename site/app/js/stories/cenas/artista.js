// Cena "Artista" (Stories vivos · Barras e palavras): o artista da vida sem Revelacao, sobre violeta (#2a1d63).
// Grade 6×8 (48 plays) acende em fila com dourado para os plays do artista, seguida da frase de proporção e fatos.
// O estado base do CSS é o quadro final completo.
import { html } from 'preact-htm';
import { formatarHorasArtista } from './top-artistas.js';
import { aprox, fmtNum, fmtPct, mesAno, NOTA_APROX } from '../logica.js';
import { Cabe, Capa, doSpotify, Slide, useCapa } from '../base.js';

const DUR = 11;
const TOTAL_CASAS = 48;
const seg = (s) => `${s.toFixed(2)}s`;

// Distribuição das 48 casas acesas conforme a fração de plays `p` em [0, 1].
export function casasDoArtista(p, total = TOTAL_CASAS) {
  const n = Math.max(1, Math.round(Number(total) || TOTAL_CASAS));
  const frac = Math.max(0, Math.min(1, Number(p) || 0));
  if (frac <= 0) return Array(n).fill(false);
  if (frac >= 1) return Array(n).fill(true);
  const casas = Array.from({ length: n }, (_, k) => Math.floor((k + 1) * frac) > Math.floor(k * frac));
  if (!casas.some(Boolean)) casas[0] = true;
  return casas;
}

// Frase editorial sempre em PLAYS (nunca horas), com corte em 40% e teto próximo a 100%.
export function fraseProporcaoPlays(p) {
  const frac = Math.max(0, Math.min(1, Number(p) || 0));
  if (frac >= 1) return 'Todos os seus plays.';
  if (frac >= 0.995) return 'Quase todos os seus plays.';
  if (frac >= 0.4) {
    const x = Math.max(4, Math.min(10, Math.round(frac * 10)));
    return `${x} em cada 10 plays.`;
  }
  if (frac > 0) {
    const n = Math.max(2, Math.round(1 / frac));
    return `1 em cada ${fmtNum(n)} plays.`;
  }
  return '0% dos plays.';
}

export const formatarHorasArtistaVida = formatarHorasArtista;

// Cronograma da cena (s): quadro final completo em 7,05 s (64,1% de 11 s; <= 70%).
export function cronogramaArtista() {
  return {
    dur: DUR,
    cabecaFim: 0.9,
    gradeIni: 1.0,
    gradeFim: 5.32,
    fraseIni: 5.4,
    fatosIni: 6.2,
    fim: 7.05,
    laco: 7.4,
  };
}

// Escolhe até 4 batidas entre as casas acesas para o pulo sutil da capa durante a varredura.
function instantesPuloCapa(casas, ini, span) {
  const acesas = [];
  for (let k = 0; k < casas.length; k++) if (casas[k]) acesas.push(k);
  if (!acesas.length) return [];
  const amostra = acesas.length <= 4
    ? acesas
    : [acesas[0], acesas[Math.floor(acesas.length / 3)], acesas[Math.floor((acesas.length * 2) / 3)], acesas.at(-1)];
  const unicos = [...new Set(amostra)];
  const denom = Math.max(1, casas.length - 1);
  return unicos.map((k) => ini + (k / denom) * span);
}

export function Artista({ d, i }) {
  const a = d.artista_vida;
  const capa = useCapa(a, 'artista');
  if (!a) return null;

  const p = Math.max(0, Math.min(1, Number(d.participacao_artista_vida) || 0));
  const casas = casasDoArtista(p, TOTAL_CASAS);
  const frase = fraseProporcaoPlays(p);
  const horas = formatarHorasArtistaVida(a.horas, d.aproximado);
  const pctTexto = p > 0 && p < 0.001 ? '< 0,1%' : p >= 0.995 && p < 1 ? '> 99%' : fmtPct(p, p > 0 && p <= 0.005 ? 1 : 0);
  const desde = mesAno(d.descoberta_artista_vida) || '—';
  const temMarca = doSpotify(capa?.url);
  const c = cronogramaArtista();

  const spanGrade = 4.0; // 48 células entre 1,00 s e 5,00 s (+ 0,32 s de duração → 5,32 s)
  const pulos = instantesPuloCapa(casas, c.gradeIni, spanGrade);
  const animCapa = [
    'sv-ar-capa-entra .55s .15s var(--sai) both',
    ...pulos.map((t) => `sv-ar-capa-pulo .32s ${seg(t)} ease-out`),
  ].join(', ');

  const resumoSr = [
    `O artista da sua vida: ${a.nome}.`,
    frase,
    `${horas} ouvindo, ${fmtNum(a.plays)} ${a.plays === 1 ? 'play' : 'plays'}, ${pctTexto} dos plays${desde !== '—' ? `, desde ${desde}` : ''}.`,
    d.aproximado ? NOTA_APROX : '',
  ].filter(Boolean).join(' ');

  return html`<${Slide} tipo="artista" classe="st-mundo sv" faixa="alta" i=${i} capa=${capa?.url} link=${capa?.link}>
    <div
      class=${`sv-cena sv-ar-cena${temMarca ? ' sv-ar-com-marca' : ''}${d.aproximado ? ' sv-ar-com-nota' : ''}`}
      style=${{
        '--sv-ar-anim-capa': animCapa,
        '--sv-ar-frase-ini': seg(c.fraseIni),
        '--sv-ar-fatos-ini': seg(c.fatosIni),
        '--sv-ar-nota-ini': seg(c.fatosIni + 0.45),
        '--sv-ar-laco': seg(c.laco),
      }}
    >
      <p class="sr-only">${resumoSr}</p>

      <div class="sv-ar-corpo" aria-hidden="true">
        <header class="sv-ar-topo">
          <span class="sv-ar-kicker">O artista da sua vida</span>
          <div class="sv-ar-cabeca">
            <div class="sv-ar-capa-wrap">
              <${Capa} item=${a} tipo="artista" classe="sv-ar-capa" />
            </div>
            <${Cabe} tag="h2" classe="sv-ar-nome" texto=${a.nome} />
          </div>
        </header>

        <div class="sv-ar-grade" aria-hidden="true">
          ${casas.map((dele, k) => html`<i
            class=${`sv-ar-casa${dele ? ' sv-ar-dele' : ''}`}
            style=${{ '--sv-ar-atraso': seg(c.gradeIni + (k / (TOTAL_CASAS - 1)) * spanGrade) }}
          ></i>`)}
          <span class="sv-ar-cursor"></span>
        </div>

        <p class="sv-ar-frase">${frase}</p>

        <dl class="sv-ar-fatos">
          <div class="sv-ar-fato"><dt>horas</dt><dd>${horas}</dd></div>
          <div class="sv-ar-fato"><dt>${a.plays === 1 ? 'play' : 'plays'}</dt><dd>${fmtNum(a.plays)}</dd></div>
          <div class="sv-ar-fato"><dt>dos plays</dt><dd>${pctTexto}</dd></div>
          <div class="sv-ar-fato"><dt>desde</dt><dd>${desde}</dd></div>
        </dl>
      </div>

      ${d.aproximado && html`<p class="sv-nota" aria-hidden="true">${NOTA_APROX}</p>`}
    </div>
  <//>`;
}
