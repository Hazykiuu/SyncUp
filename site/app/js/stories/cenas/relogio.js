// Cena "Relógio" (Stories vivos · Barras e palavras): as 24 horas correm em Rolo CSS sobre 4 colunas-pílula
// (Madrugada, Manhã, Tarde, Noite) sobre tinta escura (#0c0b10 — nunca fundo verde), cravando no pico.
// O estado base do CSS é o quadro final completo.
import { html } from 'preact-htm';
import { fmtPct, NOTA_APROX } from '../logica.js';
import { Rolo, Slide } from '../base.js';

const DUR = 11;
const seg = (s) => `${s.toFixed(2)}s`;

export const PERIODOS_ORDEM = ['Madrugada', 'Manhã', 'Tarde', 'Noite'];
const CORES_PERIODOS = ['var(--logo-4)', '#ffd23f', 'var(--logo-2)', 'var(--logo-3)'];
const HORAS_DIA = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}h`);

// Mapeia uma hora (0–23) para o seu período do dia.
export function periodoDaHora(h) {
  const hora = ((Math.floor(Number(h) || 0) % 24) + 24) % 24;
  if (hora < 6) return 'Madrugada';
  if (hora < 12) return 'Manhã';
  if (hora < 18) return 'Tarde';
  return 'Noite';
}

// Calcula os máximos, a escala relativa (0..1) e o sinalizador `zero` das 4 colunas, além do período do pico.
export function escalaRelogio(playsPorHora = [], periodos = {}) {
  const horas = Array.from({ length: 24 }, (_, h) => Math.max(0, Number(playsPorHora?.[h]) || 0));
  const maxHora = Math.max(...horas, 0);
  const picoHora = maxHora > 0 ? horas.indexOf(maxHora) : 0;
  const picoPeriodo = periodoDaHora(picoHora);
  const fracoes = PERIODOS_ORDEM.map((nome) => Math.max(0, Math.min(1, Number(periodos?.[nome]) || 0)));
  const maxPeriodo = Math.max(...fracoes, 0);
  const colunas = PERIODOS_ORDEM.map((nome, idx) => {
    const fracao = fracoes[idx];
    const valor = maxPeriodo > 0 ? fracao / maxPeriodo : 0;
    return { nome, fracao, valor, zero: valor <= 0, pico: nome === picoPeriodo };
  });
  return { horas, maxHora, maxPeriodo, picoHora, picoPeriodo, colunas };
}

// Cronograma da cena (s): quadro final completo em 7,15 s (65,0% de 11 s; <= 70%).
export function cronogramaRelogio() {
  return {
    dur: DUR,
    roloIni: 0.4,
    roloFim: 5.0,
    picoIni: 5.1,
    picoFim: 5.8,
    textoIni: 5.9,
    pctIni: 6.5,
    fim: 7.15,
    laco: 7.4,
  };
}

export function Relogio({ d, i }) {
  const picoHora = ((Math.floor(Number(d.pico_hora) || 0) % 24) + 24) % 24;
  const picoPeriodo = periodoDaHora(picoHora);
  const { colunas } = escalaRelogio(d.plays_por_hora, d.periodos);
  const c = cronogramaRelogio();
  const passoTurno = (c.roloFim - c.roloIni) / 4; // 1,15 s por turno

  const nota = `Fuso ${d.fuso_horario}${d.aproximado ? ` · ${NOTA_APROX}` : ''}`;
  const resumoSr = [
    `Seu relógio musical. Horário de pico: ${picoHora}h (${picoPeriodo}).`,
    `Dia favorito: ${d.dia_semana_favorito}.`,
    ...colunas.map((col) => `${col.nome}: ${fmtPct(col.fracao)}.`),
    nota,
  ].join(' ');

  return html`<${Slide} tipo="relogio" classe="st-mundo sv" i=${i}>
    <div class="sv-cena sv-rl-cena" style=${{
      '--sv-rl-rolo-ini': seg(c.roloIni),
      '--sv-rl-rolo-dur': seg(c.roloFim - c.roloIni),
      '--sv-rl-passo-turno': seg(passoTurno),
      '--sv-rl-pico-ini': seg(c.picoIni),
      '--sv-rl-texto-ini': seg(c.textoIni),
      '--sv-rl-pct-ini': seg(c.pctIni),
      '--sv-rl-nota-ini': seg(c.pctIni + 0.25),
    }}>
      <p class="sr-only">${resumoSr}</p>

      <div class="sv-rl-corpo" aria-hidden="true">
        <span class="sv-rl-kicker">Seu relógio musical</span>

        <div class="sv-rl-hero">
          <div class="sv-rl-visor" aria-hidden="true">
            <${Rolo} itens=${HORAS_DIA} classe="sv-rl-rolo-hora" />
            <${Rolo} itens=${PERIODOS_ORDEM} classe="sv-rl-rolo-turno" />
          </div>

          <div class="sv-rl-pico-bloco">
            <p class="sv-rl-pico-hora">${picoHora}h</p>
            <div class="sv-rl-pico-meta">
              <p class="sv-rl-pico-titulo">Seu pico.</p>
              <p class="sv-rl-dia">Dia favorito: <strong>${d.dia_semana_favorito}</strong></p>
            </div>
          </div>
        </div>

        <div class="sv-rl-grafico">
          ${colunas.map((col, idx) => {
            const ehPico = col.nome === picoPeriodo;
            const pulso = (1 + col.valor * 0.045).toFixed(4);
            const atrasoTurno = c.roloIni + idx * passoTurno;
            return html`<div
              class=${`sv-rl-col${col.zero ? ' sv-rl-zero' : ''}${ehPico ? ' sv-rl-pico' : ''}`}
              style=${{
                '--sv-rl-k': idx,
                '--sv-rl-v': col.valor.toFixed(4),
                '--sv-rl-c': CORES_PERIODOS[idx],
                '--sv-rl-turno-ini': seg(atrasoTurno),
                '--sv-rl-pulso': pulso,
                '--sv-rl-laco-atraso': seg(c.laco + idx * 0.35),
              }}
            >
              <span class="sv-rl-trilho" aria-hidden="true">
                ${ehPico && html`<span class="sv-rl-tag">pico</span>`}
                <i class="sv-rl-barra"></i>
              </span>
              <b class="sv-rl-pct">${fmtPct(col.fracao)}</b>
              <span class="sv-rl-nome">${col.nome}</span>
            </div>`;
          })}
        </div>
      </div>

      <p class="sv-nota" aria-hidden="true">${nota}</p>
    </div>
  <//>`;
}
