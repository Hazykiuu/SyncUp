// Cena "Recorde" (Stories vivos · Barras e palavras): primeiro o dia com mais horas de música, depois a música
// mais repetida em um único dia contada em palitinhos (os 5 primeiros um a um, depois grupos carimbados até 24).
// O estado base do CSS é o quadro final completo; o movimento roda só no story ativo, sem "menos movimento" e fora da foto.
import { html } from 'preact-htm';
import { aprox, dataBr, fmtNum, fraseRecorde, fraseRepeticao, NOTA_APROX } from '../logica.js';
import { Cabe, Capa, doSpotify, Rolo, Slide, useCapa } from '../base.js';

const DUR = 12;
const MAX_GRUPOS_EXTRAS = 23; // 1º grupo (5 individuais) + até 23 grupos extras = teto de 24 grupos (120 plays)
const seg = (s) => `${s.toFixed(2)}s`;

// Distribuição dos palitinhos com teto de 24 grupos no total (120 plays desenhados).
export function planoPalitos(plays) {
  const n = Math.max(0, Math.floor(Number(plays) || 0));
  if (n <= 5) {
    return { individuais: n, gruposExtras: 0, restoFinal: 0, excedente: 0, totalPassos: n };
  }
  const gruposExtras = Math.min(MAX_GRUPOS_EXTRAS, Math.floor((n - 5) / 5));
  const comCap = 5 + gruposExtras * 5;
  const restoFinal = gruposExtras === MAX_GRUPOS_EXTRAS ? 0 : n - comCap;
  const excedente = gruposExtras === MAX_GRUPOS_EXTRAS ? n - comCap : 0;
  const totalPassos = 5 + gruposExtras + (restoFinal > 0 ? 1 : 0) + (excedente > 0 ? 1 : 0);
  return { individuais: 5, gruposExtras, restoFinal, excedente, totalPassos };
}

// Singular/plural para o total de repetições no dia.
export function formatarVezesRecorde(plays) {
  const n = Math.max(0, Math.round(Number(plays) || 0));
  return n === 1 ? '1 vez' : `${fmtNum(n)} vezes`;
}

// Cronograma da cena (em segundos): palitos terminam <= 6,80 s e quadro final completo <= 7,50 s (<= 70% de 12 s).
export function cronogramaRecorde(qtdPassos) {
  const n = Math.max(0, Math.round(Number(qtdPassos) || 0));
  const palitosIni = 3.4;
  let tempos = [];
  let passoDur = 0.24;

  if (n === 1) {
    tempos = [palitosIni];
    passoDur = 0.3;
  } else if (n > 1) {
    const indCount = Math.min(5, n);
    const extraCount = n - indCount;
    const indGap = extraCount === 0
      ? Math.min(0.32, 2.2 / (indCount - 1))
      : Math.min(0.26, 1.15 / Math.max(1, indCount - 1));
    for (let k = 0; k < indCount; k++) tempos.push(Number((palitosIni + k * indGap).toFixed(3)));
    if (extraCount > 0) {
      const inicioExtras = tempos[indCount - 1] + Math.min(0.32, indGap + 0.06);
      const tetoInicio = 6.36;
      const spanExtras = Math.max(0.2, tetoInicio - inicioExtras);
      const extraGap = extraCount === 1 ? 0 : Math.min(0.32, spanExtras / (extraCount - 1));
      for (let k = 0; k < extraCount; k++) tempos.push(Number((inicioExtras + k * extraGap).toFixed(3)));
    }
    passoDur = extraCount > 10 ? 0.2 : 0.25;
  }

  const palitosFim = tempos.length ? Number((tempos.at(-1) + passoDur).toFixed(2)) : palitosIni;
  const totalIni = Number(Math.min(6.8, Math.max(4.4, palitosFim + 0.25)).toFixed(2));
  const notaIni = Number((totalIni + 0.25).toFixed(2));
  const fim = Number((notaIni + 0.4).toFixed(2));
  return {
    dur: DUR,
    assentaIni: 1.9,
    assentaFim: 2.6,
    faixaIni: 2.7,
    palitosIni,
    palitosFim,
    passoDur,
    tempos,
    totalIni,
    notaIni,
    fim,
    laco: 7.8,
    lacoDur: 4.2,
  };
}

function passosHorasRecorde(horas) {
  const h = Math.max(0, Number(horas) || 0);
  if (h > 0 && h <= 0.05) return ['< 0,1'];
  if (h < 0.1) return [fmtNum(h, 1)];
  return Array.from({ length: 7 }, (_, k) => fmtNum(k === 6 ? h : (k / 6) * h, 1));
}

// Desenho de um grupo de até 5 palitinhos em <rect> (animado só em transform/opacity).
function GrupoPalito({ qtd, primeiro = false, tempos, passoDur, indiceGrupo, atrasoOnda }) {
  const verticais = Math.min(4, qtd);
  const temDiagonal = qtd >= 5;
  return html`<svg class=${`sv-rc-grupo${primeiro ? ' sv-rc-primeiro' : ' sv-rc-extra'}`} viewBox="0 0 44 40" style=${{
    '--sv-rc-g': indiceGrupo,
    '--sv-rc-onda': seg(atrasoOnda),
    '--sv-rc-t': primeiro ? undefined : seg(tempos),
    '--sv-rc-pd': seg(passoDur),
  }} aria-hidden="true">
    ${Array.from({ length: verticais }, (_, k) => html`<rect
      class=${primeiro ? 'sv-rc-traco' : undefined}
      style=${primeiro ? { '--sv-rc-t': seg(tempos[k] ?? 3.4), '--sv-rc-pd': seg(passoDur) } : undefined}
      x=${4 + k * 9.5}
      y="4"
      width="4.6"
      height="32"
      rx="2.3"
      fill="#faafc9"
    />`)}
    ${temDiagonal && html`<g transform="rotate(-34 22 20)">
      <rect
        class=${primeiro ? 'sv-rc-traco sv-rc-diag' : undefined}
        style=${primeiro ? { '--sv-rc-t': seg(tempos[4] ?? 4.4), '--sv-rc-pd': seg(passoDur) } : undefined}
        x="1"
        y="17.7"
        width="42"
        height="4.6"
        rx="2.3"
        fill="#ffffff"
      />
    </g>`}
  </svg>`;
}

export function Recorde({ d, i }) {
  const r = d.repeticao_dia;
  const capa = useCapa(r, 'faixa');
  if (!r) return null;

  const temMarca = doSpotify(capa?.url);
  const temLink = temMarca && Boolean(capa?.link);
  const plays = Math.max(0, Math.round(Number(r.plays) || 0));
  const plano = planoPalitos(plays);
  const c = cronogramaRecorde(plano.totalPassos);
  const horasPassos = passosHorasRecorde(d.horas_dia_recorde);
  const horasFinal = `${aprox(d.aproximado)}${horasPassos.at(-1)} h`;
  const vezesTexto = formatarVezesRecorde(plays);
  const fraseDia = fraseRecorde(d.horas_dia_recorde);
  const fraseRep = fraseRepeticao(plays);
  const dataDia = d.dia_recorde ? dataBr(d.dia_recorde) : '';
  const dataRep = d.data_repeticao_dia ? dataBr(d.data_repeticao_dia) : '';

  const totalGruposVisiveis = (plano.individuais > 0 ? 1 : 0) + plano.gruposExtras + (plano.restoFinal > 0 ? 1 : 0);
  const densidade = totalGruposVisiveis <= 4
    ? 'sv-rc-g-poucos'
    : totalGruposVisiveis <= 10
      ? 'sv-rc-g-medios'
      : totalGruposVisiveis <= 18
        ? 'sv-rc-g-muitos'
        : 'sv-rc-g-teto';
  const atrasoOnda = totalGruposVisiveis > 1 ? Math.min(0.14, 1.8 / totalGruposVisiveis) : 0;

  const temposInd = c.tempos.slice(0, plano.individuais);
  const idxResto = plano.individuais + plano.gruposExtras;
  const idxExc = idxResto + (plano.restoFinal > 0 ? 1 : 0);

  const resumoSr = [
    `O dia mais musical: ${dataDia}, com ${horasFinal} em um único dia. ${fraseDia}`,
    d.artista_dia_recorde ? `Quem mais tocou: ${d.artista_dia_recorde}.` : '',
    `Em ${dataRep}, você ${plays === 1 ? 'ouviu' : 'repetiu'} ${r.nome}, de ${r.artista}, ${vezesTexto}. ${fraseRep}`,
    d.aproximado ? NOTA_APROX : '',
  ].filter(Boolean).join(' ');

  return html`<${Slide} tipo="recorde" classe="st-mundo sv" faixa="boa" capa=${capa?.url} link=${capa?.link} i=${i}>
    <div class=${`sv-cena sv-recorde${temMarca ? ' sv-rc-com-marca' : ''}${temLink ? ' sv-rc-com-link' : ''}${d.aproximado ? ' sv-rc-com-nota' : ''}${horasPassos.length <= 1 ? ' sv-rc-h-fixo' : ''}`} style=${{
      '--sv-rc-hn': horasPassos.length,
      '--sv-rc-curva': horasPassos.length > 1 ? `steps(${horasPassos.length}, jump-none)` : 'linear',
      '--sv-rc-assenta-d': seg(c.assentaFim),
      '--sv-rc-faixa': seg(c.faixaIni),
      '--sv-rc-total': seg(c.totalIni),
      '--sv-rc-nota': seg(c.notaIni),
      '--sv-rc-laco': seg(c.laco),
      '--sv-rc-laco-d': seg(c.lacoDur),
    }}>
      <p class="sr-only">${resumoSr}</p>

      <div class="sv-rc-corpo" aria-hidden="true">
        <header class="sv-rc-topo">
          <div class="sv-rc-cabeca">
            <span class="sv-rc-kicker">O dia mais musical</span>
            ${dataDia && html`<span class="sv-rc-data">${dataDia}</span>`}
          </div>
          <div class="sv-rc-horas">
            ${d.aproximado && html`<span class="sv-rc-aprox">${aprox(true)}</span>`}
            <${Rolo} itens=${horasPassos} classe="sv-rc-rolo" />
            <span class="sv-rc-h">h</span>
          </div>
          <p class="sv-rc-frase-dia">${fraseDia}</p>
          ${d.artista_dia_recorde && html`<p class="sv-rc-quem">Quem mais tocou: <strong>${d.artista_dia_recorde}</strong>.</p>`}
        </header>

        <div class="sv-rc-faixa">
          <p class="sv-rc-em">Em <strong>${dataRep}</strong>, você ${plays === 1 ? 'ouviu' : 'repetiu'}</p>
          <div class="sv-rc-musica">
            <${Capa} item=${r} tipo="faixa" classe="sv-rc-capa" />
            <div class="sv-rc-meta">
              <${Cabe} tag="h2" classe="sv-rc-titulo" texto=${r.nome} />
              <p class="sv-rc-artista">${r.artista}</p>
            </div>
          </div>
        </div>

        <div class=${`sv-rc-palitos ${densidade}`} aria-hidden="true">
          ${plano.individuais > 0 && html`<${GrupoPalito}
            qtd=${plano.individuais}
            primeiro=${true}
            tempos=${temposInd}
            passoDur=${c.passoDur}
            indiceGrupo=${0}
            atrasoOnda=${atrasoOnda}
          />`}
          ${Array.from({ length: plano.gruposExtras }, (_, k) => html`<${GrupoPalito}
            qtd=${5}
            tempos=${c.tempos[plano.individuais + k] ?? 5.0}
            passoDur=${c.passoDur}
            indiceGrupo=${k + 1}
            atrasoOnda=${atrasoOnda}
          />`)}
          ${plano.restoFinal > 0 && html`<${GrupoPalito}
            qtd=${plano.restoFinal}
            tempos=${c.tempos[idxResto] ?? 6.2}
            passoDur=${c.passoDur}
            indiceGrupo=${plano.gruposExtras + 1}
            atrasoOnda=${atrasoOnda}
          />`}
          ${plano.excedente > 0 && html`<span class="sv-rc-excedente" style=${{
            '--sv-rc-t': seg(c.tempos[idxExc] ?? 6.35),
            '--sv-rc-pd': seg(c.passoDur),
            '--sv-rc-g': totalGruposVisiveis,
            '--sv-rc-onda': seg(atrasoOnda),
          }}>+${fmtNum(plano.excedente)}</span>`}
        </div>

        <footer class="sv-rc-total">
          <p class="sv-rc-vezes">${vezesTexto}</p>
          <p class="sv-rc-frase-rep">${fraseRep}</p>
        </footer>
      </div>

      ${d.aproximado && html`<p class="sv-nota" aria-hidden="true">${NOTA_APROX}</p>`}
    </div>
  <//>`;
}
