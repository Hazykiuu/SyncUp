// Cena "Abertura" (Stories vivos · Barras e palavras): porta de elevador em 4 colunas (ritmo das 4 barras da logo).
// A % cresce no meio e empurra os dois nomes para cima e para baixo; o estado base do CSS é o quadro final completo.
import { html } from 'preact-htm';
import { faixaEmComum, fraseEmComum, periodoTexto } from '../logica.js';
import { Cabe, Rolo, Slide } from '../base.js';

// Proporções e ritmo das 4 barras da logo ([55, 100, 40, 75]) na cortina de abertura.
export const CORTINA_ABERTURA = [
  { altura: 55, cor: 'var(--logo-1)', atraso: 0.54, dur: 0.88 },
  { altura: 100, cor: 'var(--logo-2)', atraso: 0.44, dur: 0.96 },
  { altura: 40, cor: 'var(--logo-3)', atraso: 0.62, dur: 0.88 },
  { altura: 75, cor: 'var(--logo-4)', atraso: 0.50, dur: 0.94 },
];

// Cronograma da cena (em segundos): quadro final completo em 5,00 s (55,6% de 9 s; <= 70%).
export function cronogramaAbertura() {
  return { dur: 9, cortinaFim: 1.5, pctFim: 3.15, fim: 5.0, laco: 5.2 };
}

// Porcentagem inteira de 0 a 100, sem extrapolar nem NaN.
export function porcentagemAbertura(match) {
  const n = Number(match);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n * 100)));
}

// Até 8 passos para o Rolo CSS da porcentagem (0% fica fixo em um item só, sem rolagem vazia).
export function passosPorcentagem(pct) {
  const alvo = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  if (alvo === 0) return [0];
  return Array.from({ length: 8 }, (_, k) => Math.round((k / 7) * alvo));
}

export function Abertura({ d, i }) {
  const pct = porcentagemAbertura(d.match);
  const digitos = String(pct).length;
  const passos = passosPorcentagem(pct);
  const faixa = faixaEmComum(d.match);
  const frase = fraseEmComum(d.match);
  const periodo = periodoTexto(d.inicio, d.fim);
  const nota = 'Conta só o que vocês ouviram neste período.';
  const resumoSr = `${d.a.nome} e ${d.b.nome}: ${pct}% de escuta em comum. ${frase} Período: ${periodo}. ${nota}`;

  return html`<${Slide} tipo="abertura" classe="st-duo st-mundo sv sv-abertura-slide" faixa=${faixa} i=${i}>
    <div class=${`sv-cena sv-abertura${pct === 0 ? ' sv-ab-zero' : ''}`}>
      <p class="sr-only">${resumoSr}</p>

      <div class="sv-ab-cortina" aria-hidden="true">
        ${CORTINA_ABERTURA.map((c) => html`<div class="sv-ab-col" style=${{
          '--sv-ab-cor': c.cor,
          '--sv-ab-barra': `${c.altura}%`,
          '--sv-ab-atraso': `${c.atraso.toFixed(2)}s`,
          '--sv-ab-dur': `${c.dur.toFixed(2)}s`,
        }}>
          <span class="sv-ab-folha sv-ab-cima"><i></i></span>
          <span class="sv-ab-folha sv-ab-baixo"><i></i></span>
        </div>`)}
      </div>

      <div class="sv-ab-faixa sv-ab-faixa-a" aria-hidden="true">
        <div class="sv-ab-laco-a">
          <${Cabe} tag="p" classe="sv-ab-nome sv-ab-a" texto=${d.a.nome} />
        </div>
      </div>

      <div class="sv-ab-pct-palco" data-digitos=${digitos} aria-hidden="true">
        <div class="sv-ab-pct-pulso">
          <${Rolo} itens=${passos} classe="sv-ab-rolo" style=${{ '--sv-ab-n': passos.length }} />
          <small class="sv-ab-sinal">%</small>
        </div>
      </div>

      <div class="sv-ab-faixa sv-ab-faixa-b" aria-hidden="true">
        <div class="sv-ab-laco-b">
          <${Cabe} tag="p" classe="sv-ab-nome sv-ab-b" texto=${d.b.nome} />
        </div>
      </div>

      <div class="sv-ab-base" aria-hidden="true">
        <p class="sv-ab-rotulo">de escuta em comum</p>
        <p class="sv-ab-frase"><mark>${frase}</mark></p>
        <p class="sv-ab-periodo">${periodo}</p>
      </div>

      <p class="sv-nota" aria-hidden="true">${nota}</p>
    </div>
  <//>`;
}
