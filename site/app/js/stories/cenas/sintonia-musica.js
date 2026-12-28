// Cena "Sintonia música" (Stories vivos · Barras e palavras): "De novo!" — carimbos alternados em verde e lilás
// até fechar em rosa com a capa grande, minutos, vezes e a primeira vez juntos (sem Videokê).
// O estado base do CSS é o quadro final completo; o movimento roda só no story ativo, sem "menos movimento" e fora da foto.
import { html } from 'preact-htm';
import { aprox, dataBr, fmtNum, NOTA_APROX } from '../logica.js';
import { Cabe, Capa, doSpotify, Rolo, Slide, useCapa } from '../base.js';

const DUR = 10;
const MAX_BATIDAS = 7;
const seg = (s) => `${s.toFixed(2)}s`;

// Passos crescentes do contador até `vezes` (máximo 7 batidas → < 3 trocas/s em 3 s, WCAG 2.3.1).
export function batidasSintonia(vezes) {
  const n = Math.max(1, Math.round(Number(vezes) || 1));
  if (n <= MAX_BATIDAS) return Array.from({ length: n }, (_, k) => k + 1);
  return Array.from({ length: MAX_BATIDAS }, (_, k) => Math.round(1 + ((n - 1) * k) / (MAX_BATIDAS - 1)));
}

// Formata minutos juntos tratando valores abaixo de 0,5 como "menos de 1 min".
export function formatarMinutosMusica(minutos) {
  const m = Number(minutos) || 0;
  if (m < 0.5) return { valor: 'menos de 1', rotulo: 'min', texto: 'menos de 1 min' };
  const valor = fmtNum(Math.max(1, m));
  return { valor, rotulo: 'min juntos', texto: `${valor} min juntos` };
}

// Formata a contagem de vezes juntos no singular/plural.
export function formatarVezesMusica(vezes) {
  const n = Math.max(1, Math.round(Number(vezes) || 1));
  return n === 1 ? '1 vez juntos' : `${fmtNum(n)} vezes juntos`;
}

// Tempos da cena (s): quadro final completo até 6,00 s (≤ 70% de 10 s); batidas sempre < 2 Hz (WCAG 2.3.1).
export function cronogramaSintoniaMusica(qtdBatidas) {
  const k = Math.max(1, Math.min(MAX_BATIDAS, Math.round(Number(qtdBatidas) || 1)));
  if (k === 1) {
    return {
      dur: DUR, tIni: 0.35, tFinal: 0.35, passo: 0, roloDur: 0, preTempos: [],
      tCapa: 1.2, tIdent: 2.25, tFatos: 2.65, tPrimeira: 3.05, tNota: 3.35, fim: 3.75,
      tLaco: 4.4, lacoDur: 3.6,
    };
  }
  const tIni = 0.2;
  const tFinal = k >= 6 ? 3.3 : Number((0.4 + (k - 1) * 0.56).toFixed(2));
  const passo = (tFinal - tIni) / (k - 1);
  const roloDur = passo * k;
  const preTempos = Array.from({ length: k - 1 }, (_, j) => tIni + j * passo);
  const tCapa = tFinal + 0.25;
  const tIdent = tFinal + 1.2;
  const tFatos = tFinal + 1.6;
  const tPrimeira = tFinal + 2.0;
  const tNota = tFinal + 2.3;
  const fim = tNota + 0.4;
  return {
    dur: DUR, tIni, tFinal, passo, roloDur, preTempos,
    tCapa, tIdent, tFatos, tPrimeira, tNota, fim,
    tLaco: fim + 0.25, lacoDur: 3.6,
  };
}

export function SintoniaMusica({ d, i }) {
  const s = d.sintonia;
  const m = s?.musica;
  const p = s?.primeira;
  const capaFaixa = useCapa(m?.uri ? m : null, 'faixa');
  const capaArtista = useCapa(m ? { nome: m.artista } : null, 'artista');
  if (!m) return null;

  const capa = capaFaixa || capaArtista;
  const temMarca = doSpotify(capa?.url);
  const vezes = Math.max(1, Math.round(Number(m.vezes) || 1));
  const varias = vezes > 1;
  const batidas = batidasSintonia(vezes);
  const min = formatarMinutosMusica(m.minutos);
  const vezesTexto = formatarVezesMusica(vezes);
  const c = cronogramaSintoniaMusica(batidas.length);
  const horaPrimeira = p?.data?.slice(11, 16) || '';
  const frasePrimeira = p?.musica && p?.data
    ? `A primeira vez juntos foi com ${p.musica}, em ${dataBr(p.data)}${horaPrimeira ? `, às ${horaPrimeira}` : ''}.`
    : '';

  const minPrefixo = m.minutos >= 0.5 ? aprox(d.aproximado) : '';
  const resumoSr = [
    `A música que mais juntou vocês: ${m.nome}, de ${m.artista}.`,
    `${vezesTexto}, ${minPrefixo}${min.texto}.`,
    frasePrimeira,
  ].filter(Boolean).join(' ');

  const rotacoes = [-2.4, 2.2, -1.8, 2.0, -2.1, 1.8];
  const nota = `Ao mesmo tempo = a mesma faixa tocando para os dois, com pelo menos 30 s em comum.${d.aproximado ? ` ${NOTA_APROX}` : ''}`;

  return html`<${Slide} tipo="sintonia_musica" classe="st-mundo sv" capa=${capa?.url} link=${capa?.link} i=${i}>
    <div class=${`sv-cena sv-sm-cena${varias ? '' : ' sv-sm-um'}${temMarca ? ' sv-sm-com-marca' : ''}`} style=${{
      '--sv-sm-t-ini': seg(c.tIni),
      '--sv-sm-t-final': seg(c.tFinal),
      '--sv-sm-t-capa': seg(c.tCapa),
      '--sv-sm-t-ident': seg(c.tIdent),
      '--sv-sm-t-fatos': seg(c.tFatos),
      '--sv-sm-t-primeira': seg(c.tPrimeira),
      '--sv-sm-t-nota': seg(c.tNota),
      '--sv-sm-t-laco': seg(c.tLaco),
      '--sv-sm-laco-dur': seg(c.lacoDur),
      '--sv-sm-passos': batidas.length,
      '--sv-sm-rolo-dur': seg(c.roloDur),
      '--sv-sm-curva': `steps(${batidas.length}, jump-none)`,
    }}>
      <p class="sr-only">${resumoSr}</p>
      <div class="sv-sm-corpo">
        <div class="sv-sm-topo">
          ${varias && html`<span class="sv-sm-selo">De novo!</span>`}
          <div class="sv-sm-titulo-box">
            ${c.preTempos.map((t, j) => html`<${Cabe}
              tag="span"
              classe=${`sv-sm-titulo sv-sm-batida ${j % 2 === 0 ? 'sv-sm-cor-a' : 'sv-sm-cor-b'}`}
              style=${{ '--sv-sm-b': seg(t), '--sv-sm-bd': seg(c.passo), '--sv-sm-rot': `${rotacoes[j % rotacoes.length]}deg` }}
            ><span aria-hidden="true">${m.nome}</span><//>`)}
            <${Cabe} tag="h2" classe="sv-sm-titulo sv-sm-titulo-fica" texto=${m.nome} />
          </div>
        </div>

        <div class="sv-sm-centro">
          ${varias && html`<div class="sv-sm-palco-cont" aria-hidden="true">
            <${Rolo} itens=${batidas.map((v) => `${fmtNum(v)}×`)} classe="sv-sm-rolo" />
          </div>`}
          <div class="sv-sm-capa-wrap">
            <${Capa}
              item=${capaFaixa ? m : { nome: m.artista }}
              tipo=${capaFaixa ? 'faixa' : 'artista'}
              classe="sv-sm-capa"
            />
          </div>
        </div>

        <div class="sv-sm-ident">
          <p class="sv-sm-artista">${m.artista}</p>
          <p class="sv-sm-frase">A música que mais juntou vocês</p>
        </div>

        <div class="sv-sm-fatos">
          <div class="sv-sm-fato">
            <b>${fmtNum(vezes)}</b>
            <span>${vezes === 1 ? 'vez juntos' : 'vezes juntos'}</span>
          </div>
          <div class="sv-sm-fato">
            <b class=${min.valor.length > 5 ? 'sv-sm-val-longo' : ''}>${minPrefixo}${min.valor}</b>
            <span>${min.rotulo}</span>
          </div>
        </div>

        ${p?.musica && p?.data && html`<p class="sv-sm-primeira">
          A primeira vez juntos foi com <strong>${p.musica}</strong>, em ${dataBr(p.data)}${horaPrimeira ? `, às ${horaPrimeira}` : ''}.
        </p>`}
      </div>
      <p class="sv-nota">${nota}</p>
    </div>
  <//>`;
}
