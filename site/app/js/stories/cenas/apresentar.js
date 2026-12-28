// Cena "Apresentar" (Stories vivos · Barras e palavras): "Toma, Bruno." — palavras gigantes em verde e lilás e
// figurinhas inclinadas de artistas que um ouve e o outro ainda não ouviu no período.
// O estado base do CSS é o quadro final completo; o movimento roda só no story ativo, sem "menos movimento" e fora da foto.
import { html } from 'preact-htm';
import { fmtNum } from '../logica.js';
import { Cabe, Capa, doSpotify, Slide, useCapa } from '../base.js';

const DUR = 10;
const seg = (s) => `${s.toFixed(2)}s`;

// Separa os itens por lado preservando até 2 por pessoa; usa `lado` antes do nome para suportar homônimos.
export function agruparApresentar(itens, nomeA) {
  const a = [], b = [];
  for (const p of itens || []) {
    if (!p) continue;
    const lado = p.lado === 'a' || p.lado === 'b' ? p.lado : (p.de === nomeA ? 'a' : 'b');
    (lado === 'a' ? a : b).push(p);
  }
  return { a: a.slice(0, 2), b: b.slice(0, 2) };
}

// Tempos da cena (s): quadro final completo até 5,80 s (≤ 70% de 10 s), seguido de laço suave até 10 s.
export function cronogramaApresentar(qtdA, qtdB) {
  const temA = qtdA > 0, temB = qtdB > 0;
  const total = Math.max(1, qtdA + qtdB);
  if (temA && temB) {
    return {
      dur: DUR,
      tituloA: 0, figsA: [1.4, 1.85], figDurA: 0.55,
      tituloB: 2.8, figsB: [4.0, 4.3], figDurB: 0.5,
      metaA: 5.0, metaB: 5.2, nota: 5.4, fim: 5.8,
      laco: 6.2, lacoDur: 3.8, lacoPasso: 3.8 / total,
    };
  }
  return {
    dur: DUR,
    tituloA: 0, figsA: [1.4, 1.85], figDurA: 0.55,
    tituloB: 0, figsB: [1.4, 1.85], figDurB: 0.55,
    metaA: 2.75, metaB: 2.75, nota: 3.05, fim: 3.45,
    laco: 4.2, lacoDur: 3.4, lacoPasso: 3.4 / total,
  };
}

export function Apresentar({ d, i }) {
  const { a, b } = agruparApresentar(d.apresentar, d.a?.nome);
  const slots = [a[0], a[1], b[0], b[1]];
  const capas = slots.map((p) => useCapa(p ? { nome: p.artista, uri: p.uri, faixa: p.faixa } : null, 'artista'));
  const capaSpotify = capas.map((c) => c?.url).find(doSpotify);
  if (!a.length && !b.length) return null;

  const doisLados = a.length > 0 && b.length > 0;
  const c = cronogramaApresentar(a.length, b.length);
  const paraA = a[0]?.para || d.b?.nome || '';
  const paraB = b[0]?.para || d.a?.nome || '';

  const descreverLado = (lista) => (lista.length
    ? `Para ${lista[0].para}, de ${lista[0].de}: ${lista.map((p) => `${p.artista} (${fmtNum(p.plays)} ${p.plays === 1 ? 'play' : 'plays'})`).join(' e ')}.`
    : '');
  const resumoSr = ['Sugestões de artistas de cada um para o outro.', descreverLado(a), descreverLado(b)].filter(Boolean).join(' ');

  let ordemSlot = 0;
  const bloco = (lado, lista, para, tTitulo, figsT, figDur, tMeta) => {
    if (!lista.length) return null;
    const uma = lista.length === 1;
    return html`<div class=${`sv-ap-bloco sv-ap-lado-${lado}${uma ? ' sv-ap-so-uma' : ''}`} style=${{
      '--sv-ap-t-tit': seg(tTitulo),
      '--sv-ap-t-meta': seg(tMeta),
    }}>
      <${Cabe} tag="h3" classe="sv-ap-titulo" texto=${`Toma, ${para}.`} />
      <ol class="sv-ap-grade">${lista.map((p, k) => {
        const slot = ordemSlot++;
        const item = { nome: p.artista, uri: p.uri, faixa: p.faixa };
        // Lado A inclina (-2.5°, +2.5°); lado B espelha na diagonal (+2.5°, -2.5°).
        const sinal = (lado === 'a' ? -1 : 1) * (k % 2 === 0 ? 1 : -1);
        const ang = uma ? (lado === 'a' ? -2.2 : 2.2) : sinal * 2.5;
        const puxa = sinal * -1.4;
        const y = uma ? 0 : (sinal < 0 ? -0.6 : 1.4);
        return html`<li class="sv-ap-fig" style=${{
          '--sv-ap-ang': `${ang}deg`,
          '--sv-ap-puxa': `${puxa}deg`,
          '--sv-ap-y': `${y}cqw`,
          '--sv-ap-t-fig': seg(figsT[k] ?? figsT[0]),
          '--sv-ap-d-fig': seg(figDur),
          '--sv-ap-slot': slot,
        }}>
          <div class="sv-ap-peca">
            <div class="sv-ap-moldura">
              <${Capa} item=${item} tipo="artista" classe="sv-ap-capa" />
            </div>
            <div class="sv-ap-meta">
              <${Cabe} tag="span" classe="sv-ap-artista" texto=${p.artista} />
              <small class="sv-ap-plays">${fmtNum(p.plays)} ${p.plays === 1 ? 'play' : 'plays'} de ${p.de}</small>
            </div>
            ${p.link && html`<a
              class="sv-ap-link"
              href=${p.link}
              target="_blank"
              rel="noopener"
              data-interativo
              aria-label=${`Abrir ${p.artista} no Spotify (${fmtNum(p.plays)} ${p.plays === 1 ? 'play' : 'plays'} de ${p.de})`}
            ></a>`}
          </div>
        </li>`;
      })}</ol>
    </div>`;
  };

  return html`<${Slide} tipo="apresentar" classe="st-duo st-mundo sv" capa=${capaSpotify} i=${i}>
    <div class=${`sv-cena sv-ap-cena${doisLados ? ' sv-ap-dois' : ' sv-ap-um-lado'}`} style=${{
      '--sv-ap-t-nota': seg(c.nota),
      '--sv-ap-laco': seg(c.laco),
      '--sv-ap-laco-dur': seg(c.lacoDur),
      '--sv-ap-laco-passo': seg(c.lacoPasso),
    }}>
      <p class="sr-only">${resumoSr}</p>
      <div class="sv-ap-palco">
        ${bloco('a', a, paraA, c.tituloA, c.figsA, c.figDurA, c.metaA)}
        ${bloco('b', b, paraB, c.tituloB, c.figsB, c.figDurB, c.metaB)}
      </div>
      <p class="sv-nota">Sugestões de artistas que não aparecem no período do outro.</p>
    </div>
  <//>`;
}
