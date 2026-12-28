// Cena "Primeira" (Stories vivos · Barras e palavras): o relógio marca um minuto antes do primeiro play,
// vira para a hora exata e a capa quadrada sobe com leve quique empurrando o horário para o alto.
// O estado base do CSS é o quadro final completo; o movimento roda só no story ativo, sem "menos movimento" e fora da foto.
import { html } from 'preact-htm';
import { dataBr } from '../logica.js';
import { Cabe, Capa, doSpotify, Rolo, Slide, useCapa } from '../base.js';

const DUR = 11;
const seg = (s) => `${s.toFixed(2)}s`;
const pad2 = (n) => String(n).padStart(2, '0');

// Retorna o minuto anterior e a hora exata de um ISO local ("2019-12-31T00:00:12" → 23:59 / 00:00).
export function minutoAnterior(iso) {
  const m = /T(\d{2}):(\d{2})/.exec(String(iso || ''));
  const hh = m ? Number(m[1]) % 24 : 0;
  const mm = m ? Number(m[2]) % 60 : 0;
  const antesTotal = (hh * 60 + mm + 1439) % 1440;
  return {
    antes: { h: pad2(Math.floor(antesTotal / 60)), m: pad2(antesTotal % 60) },
    exata: { h: pad2(hh), m: pad2(mm) },
  };
}

// Cronograma da cena (em segundos): quadro final completo em 5,30 s (48,2% de 11 s; <= 6,0 s e <= 70%).
export function cronogramaPrimeira() {
  return {
    dur: DUR,
    viraIni: 1.5,
    viraFim: 2.1,
    capaIni: 2.1,
    capaFim: 3.1,
    tituloIni: 3.3,
    artistaIni: 4.3,
    fioIni: 4.65,
    fim: 5.3,
    laco: 6.0,
    lacoDur: 5.0,
  };
}

export function Primeira({ d, i }) {
  const m = d.primeira_musica;
  const capa = useCapa(m, 'faixa');
  if (!m) return null;

  const temMarca = doSpotify(capa?.url);
  const { antes, exata } = minutoAnterior(d.primeira_data);
  const virouHora = antes.h !== exata.h;
  const passosHora = virouHora ? [antes.h, exata.h] : [exata.h];
  const passosMin = [antes.m, exata.m];
  const horaExata = `${exata.h}:${exata.m}`;
  const dataFmt = d.primeira_data ? dataBr(d.primeira_data) : '';
  const c = cronogramaPrimeira();

  const resumoSr = `Lá no começo. Tudo começou com ${m.nome}, de ${m.artista}${dataFmt ? `, em ${dataFmt}, às ${horaExata}` : ''}.`;

  return html`<${Slide} tipo="primeira" classe="st-mundo sv" faixa="baixa" capa=${capa?.url} link=${capa?.link} i=${i}>
    <div class=${`sv-cena sv-primeira${temMarca ? ' sv-pr-com-marca' : ''}${virouHora ? ' sv-pr-virou-h' : ''}`} style=${{
      '--sv-pr-vira': seg(c.viraIni),
      '--sv-pr-vira-d': seg(c.viraFim - c.viraIni),
      '--sv-pr-capa': seg(c.capaIni),
      '--sv-pr-capa-d': seg(c.capaFim - c.capaIni),
      '--sv-pr-titulo': seg(c.tituloIni),
      '--sv-pr-artista': seg(c.artistaIni),
      '--sv-pr-fio': seg(c.fioIni),
      '--sv-pr-laco': seg(c.laco),
      '--sv-pr-laco-d': seg(c.lacoDur),
    }}>
      <p class="sr-only">${resumoSr}</p>

      <div class="sv-pr-giga" aria-hidden="true">
        <${Rolo} itens=${passosHora} classe="sv-pr-rolo sv-pr-rolo-h" style=${{ '--sv-pr-n': passosHora.length }} />
        <${Rolo} itens=${passosMin} classe="sv-pr-rolo sv-pr-rolo-m" style=${{ '--sv-pr-n': passosMin.length }} />
      </div>

      <div class="sv-pr-corpo" aria-hidden="true">
        <header class="sv-pr-topo">
          <div class="sv-pr-chamada">
            <span class="sv-pr-kicker">Lá no começo</span>
            <p class="sv-pr-sub">Tudo começou com</p>
          </div>
          <p class="sv-pr-hora-topo" aria-hidden="true">${horaExata}</p>
        </header>

        <div class="sv-pr-capa-palco">
          <${Capa} item=${m} tipo="faixa" classe="sv-pr-capa" />
        </div>

        <div class="sv-pr-faixa">
          <div class="sv-pr-trilho" aria-hidden="true"><i class="sv-pr-progresso"></i></div>
          <${Cabe} tag="h2" classe="sv-pr-titulo" texto=${m.nome} />
          <${Cabe} tag="p" classe="sv-pr-artista" texto=${m.artista} />
        </div>

        ${dataFmt && html`<p class="sv-pr-fio">em <strong>${dataFmt}</strong>, às <strong>${horaExata}</strong></p>`}
      </div>
    </div>
  <//>`;
}
