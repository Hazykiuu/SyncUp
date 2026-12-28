// Cena "Eras" (Stories vivos · Barras e palavras): "era X, era Y..." até a barra apagar o "ra" e virar o acento de "é".
import { html, useContext } from 'preact-htm';
import { eras, VEREDITO_ERAS } from '../logica.js';
import { Cabe, GenerosCtx, Slide, useFixo } from '../base.js';

const FAIXA = { fiel: 'baixa', mudou: 'alta', camaleao: 'alta' };
const INICIO = 0.55;
const TETO_ANTIGAS = 3.95; // t <= 4.50s -> --sv-vira <= 5.45s -> veredito pousa <= 7.50s (<= 70% de 11s)
const MAX_PLACAS = 6;

const seg = (s) => `${s.toFixed(2)}s`;
const anos = (e) => (e.de === e.ate ? String(e.de) : `${e.de}–${String(e.ate).slice(2)}`);

// Orçamento de tempo das eras antigas: proporcional aos anos de cada era, sempre dentro de TETO_ANTIGAS.
export function cronogramaEras(antigas) {
  const n = antigas.length;
  if (!n) return { tempos: [], t: INICIO, vira: 1.05 };
  const orcamentoTotal = Math.min(TETO_ANTIGAS, 1.5 * n);
  const folga = Math.min(0.18, (orcamentoTotal * 0.16) / n);
  const orcamentoDurs = orcamentoTotal - n * folga;
  const piso = Math.min(0.5, (orcamentoDurs / n) * 0.65);
  const sobra = orcamentoDurs - n * piso;
  const totalAnos = antigas.reduce((s, e) => s + (e.ate - e.de + 1), 0) || 1;
  let t = INICIO;
  const tempos = antigas.map((e) => {
    const ini = t;
    const dur = piso + sobra * ((e.ate - e.de + 1) / totalAnos);
    const entra = Math.min(0.24, dur * 0.4);
    const saiDur = Math.min(0.22, dur * 0.42);
    const saiEm = ini + dur - saiDur;
    const pilhaIni = ini + dur + 0.03; // só entra na pilha depois que o nome terminou de sair
    t += dur + folga;
    return { ini, dur, entra, saiDur, saiEm, pilhaIni };
  });
  return { tempos, t, vira: t + 0.95 };
}

export function Eras({ d, i, ativo }) {
  const generos = useFixo(useContext(GenerosCtx), ativo);
  const { lista, veredito } = eras(d.anos, generos || undefined);
  const atual = lista.at(-1);
  if (!atual) return null;

  const antigas = lista.slice(0, -1);
  const span = atual.ate - lista[0].de + 1;
  const { tempos, t, vira } = cronogramaEras(antigas);
  const v = VEREDITO_ERAS[veredito];

  const compacta = antigas.length > 5;
  const densa = antigas.length === 4 || antigas.length === 5;
  const escondidas = compacta ? Math.max(0, antigas.length - MAX_PLACAS) : 0;
  const visiveis = antigas.slice(escondidas).map((e, j) => ({ e, k: escondidas + j }));
  const itensPilha = [];
  if (compacta) {
    // 2 colunas construídas de baixo para cima: os pares mais recentes ocupam as linhas de cima.
    for (let j = 0; j < visiveis.length; j += 2) itensPilha.unshift(...visiveis.slice(j, j + 2));
  } else {
    itensPilha.push(...visiveis);
  }

  const tremores = [
    ...tempos.map((x) => x.ini + Math.min(0.14, x.entra * 0.6)),
    t + 0.16,
  ].map((s) => `sv-eras-tremor .3s ${seg(s)}`).join(', ');

  const textoFiel = atual.artistas?.length
    ? atual.artistas.join(' · ')
    : `${span} ${span === 1 ? 'ano' : 'anos'} no topo`;
  const textoMais = `+${escondidas} ${escondidas === 1 ? 'anterior' : 'anteriores'}`;

  const resumoSr = antigas.length
    ? `${v.titulo}. ${lista.length} eras em ${span} anos. ${antigas.map((e) => `Era ${e.rotulo}, ${anos(e)}.`).join(' ')}${escondidas ? ` (${escondidas} ${escondidas === 1 ? 'anterior agrupada' : 'anteriores agrupadas'} na base da pilha.)` : ''} Agora é ${atual.rotulo}, desde ${atual.de}.`
    : `${v.titulo}. ${span} ${span === 1 ? 'ano' : 'anos'} sem trocar. Era ${atual.rotulo} e ainda é ${atual.rotulo}, desde ${atual.de}.`;

  const nota = lista.some((e) => e.tipo === 'genero')
    ? 'Gêneros estimados por IA a partir dos seus artistas mais ouvidos.'
    : 'Cada era é o seu artista nº 1, ano a ano.';

  const classePilha = `sv-pilha${compacta ? ' compacta' : densa ? ' densa' : ''}`;

  return html`<${Slide} tipo="eras" classe="st-mundo sv sv-eras-slide" faixa=${FAIXA[veredito]} i=${i}>
    <div class="sv-cena sv-eras" style=${{ '--sv-vira': seg(vira), '--sv-m': Math.max(1, antigas.length), '--sv-tremores': tremores }}>
      <p class="sr-only">${resumoSr}</p>
      <div class="sv-era" aria-hidden="true">
        <b class="sv-e">e</b><span class="sv-ra"><span><b class="sv-r">r</b><b class="sv-a">a</b></span></span><i class="sv-acento"></i>
      </div>
      <p class="sv-desde"><small>desde</small><b>${atual.de}</b></p>
      <div class="sv-corpo">
        <div class="sv-nomes">
          ${antigas.map((e, k) => html`<${Cabe} classe="sv-nome passa" style=${{
            '--sv-ini': seg(tempos[k].ini),
            '--sv-entra-d': seg(tempos[k].entra),
            '--sv-sai-em': seg(tempos[k].saiEm),
            '--sv-sai-d': seg(tempos[k].saiDur),
          }}><span aria-hidden="true">${e.rotulo}<small>${anos(e)}</small></span><//>`)}
          <${Cabe} classe="sv-nome sv-fica" style=${{ '--sv-ini': seg(t) }}>
            <span class="sv-fica-cor">${atual.rotulo}</span>
            <span class="sv-fica-branco" aria-hidden="true">${atual.rotulo}</span>
          <//>
        </div>
        <p class="sv-veredito"><b>${v.titulo}.</b> ${antigas.length ? `${lista.length} eras em ${span} anos.` : `${span} ${span === 1 ? 'ano' : 'anos'} sem trocar.`}</p>
        ${antigas.length
          ? html`<ol class=${classePilha}>
              ${itensPilha.map(({ e, k }) => html`<li style=${{
                '--sv-k': k - escondidas,
                '--sv-l': anos(e).length + e.rotulo.length + 1,
                '--sv-c': `var(--logo-${(k % 4) + 1})`,
                '--sv-ini': seg(tempos[k].pilhaIni),
              }}><span><em>${anos(e)}</em> ${e.rotulo}</span></li>`)}
              ${escondidas > 0 && html`<li class="sv-pilha-mais" style=${{
                '--sv-l': textoMais.length,
                '--sv-ini': seg(tempos[0].pilhaIni),
              }}><span>${textoMais}</span></li>`}
            </ol>`
          : html`<p class="sv-fiel-pilula" style=${{ '--sv-l': anos(atual).length + textoFiel.length + 1 }}>
              <span><em>${anos(atual)}</em> ${textoFiel}</span>
            </p>`}
      </div>
      <p class="sv-nota">${nota}</p>
    </div>
  <//>`;
}
