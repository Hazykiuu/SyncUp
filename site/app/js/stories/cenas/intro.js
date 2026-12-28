// Cena "Intro" (Stories vivos · Barras e palavras): o botão de pause (duas pílulas verticais da logo) abre para
// as bordas descobrindo as horas gigantes da sua vida; no laço, as duas pílulas pulsam como equalizador.
// O estado base do CSS é o quadro final completo; o movimento roda só no story ativo, sem "menos movimento" e fora da foto.
import { html } from 'preact-htm';
import { aprox, fmtNum, NOTA_APROX, periodoTexto } from '../logica.js';
import { Cabe, Rolo, Slide } from '../base.js';

const DUR = 10;
const MAX_PASSOS = 8;
const seg = (s) => `${s.toFixed(2)}s`;
const pad2 = (n) => String(n).padStart(2, '0');

// Diferença em dias civis locais (ignora troca de horário de verão usando meio-dia civil).
function diasCivisEntre(a, b) {
  const diaA = new Date(a.getFullYear(), a.getMonth(), a.getDate(), 12);
  const diaB = new Date(b.getFullYear(), b.getMonth(), b.getDate(), 12);
  return Math.round((diaB - diaA) / 86400000);
}

// Quando terminaria ouvindo sem parar a partir de `agora` (fuso local).
export function previsaoFim(horas, agora = new Date()) {
  const h = Math.max(0, Number(horas) || 0);
  const base = agora instanceof Date && !Number.isNaN(agora.getTime()) ? agora : new Date();
  const fim = new Date(base.getTime() + h * 3600000);
  const diffDias = diasCivisEntre(base, fim);
  if (diffDias === 0) return `hoje às ${pad2(fim.getHours())}h`;
  if (diffDias === 1) return `amanhã às ${pad2(fim.getHours())}h`;
  const dd = pad2(fim.getDate());
  const mm = pad2(fim.getMonth() + 1);
  if (fim.getFullYear() === base.getFullYear()) return `em ${dd}/${mm}`;
  return `em ${dd}/${mm}/${fim.getFullYear()}`;
}

// Passos crescentes para o Rolo CSS das horas (sem timer em JS; nunca arredonda < 0,5 para 0 enganoso).
export function passosHorasIntro(horas) {
  const h = Math.max(0, Number(horas) || 0);
  if (h === 0) return ['0'];
  if (h < 0.5) return ['< 1'];
  const alvo = Math.max(1, Math.round(h));
  if (alvo === 1) return ['1'];
  if (alvo < MAX_PASSOS) return Array.from({ length: alvo }, (_, k) => fmtNum(k + 1));
  return Array.from({ length: MAX_PASSOS }, (_, k) => {
    const v = k === MAX_PASSOS - 1 ? alvo : Math.round((k / (MAX_PASSOS - 1)) * alvo);
    return fmtNum(v);
  });
}

// Cronograma da cena (em segundos): quadro final completo em 5,20 s (52% de 10 s; <= 5,8 s e <= 70%).
export function cronogramaIntro() {
  return {
    dur: DUR,
    pauseFim: 0.9,
    abreIni: 0.9,
    abreFim: 1.7,
    roloIni: 1.0,
    roloFim: 1.95,
    rotuloIni: 2.2,
    previsaoIni: 3.0,
    diasIni: 4.0,
    notaIni: 4.7,
    fim: 5.2,
    laco: 6.0,
    lacoDur: 2.0,
  };
}

export function Intro({ d, i }) {
  const nome = String(d.nome || '').trim() || 'Você';
  const origem = d.aproximado ? 'Last.fm' : 'Spotify';
  const periodo = periodoTexto(d.inicio, d.fim);
  const h = Math.max(0, Number(d.horas) || 0);
  const menosDeUma = h > 0 && h < 0.5;
  const horasInt = menosDeUma ? 0 : Math.round(h);
  const passos = passosHorasIntro(h);
  const rotuloHoras = menosDeUma || horasInt === 1 ? 'hora de música' : 'horas de música';
  const previsao = previsaoFim(h);
  const diasMusica = Math.max(0, Math.round(Number(d.dias_com_musica) || 0));
  const diasMusicaTxt = `${fmtNum(diasMusica)} ${diasMusica === 1 ? 'dia' : 'dias'} com música`;
  const mostraDiasInteiros = h >= 24;
  const diasInteiros = Math.floor(h / 24);
  const diasInteirosTxt = diasInteiros === 1 ? '1 dia inteiro' : `${fmtNum(diasInteiros)} dias inteiros`;
  const fraseDias = mostraDiasInteiros
    ? `Isso dá ${diasInteirosTxt} só de música, em ${diasMusicaTxt}.`
    : `Em ${diasMusicaTxt}.`;

  const c = cronogramaIntro();
  const horasFinal = `${aprox(d.aproximado)}${passos.at(-1)}`;
  const resumoSr = [
    `SyncUp Wrapped · vida toda no ${origem}. ${nome}, ${periodo}.`,
    `${horasFinal} ${rotuloHoras}.`,
    `Dando play agora, sem parar, só acaba ${previsao}.`,
    fraseDias,
    d.aproximado ? NOTA_APROX : '',
  ].filter(Boolean).join(' ');

  return html`<${Slide} tipo="intro" classe="st-mundo sv" i=${i}>
    <div class=${`sv-cena sv-intro${d.aproximado ? ' sv-in-com-nota' : ''}${passos.length <= 1 ? ' sv-in-fixo' : ''}`} style=${{
      '--sv-in-n': passos.length,
      '--sv-in-curva': passos.length > 1 ? `steps(${passos.length}, jump-none)` : 'linear',
      '--sv-in-abre': seg(c.abreIni),
      '--sv-in-rolo': seg(c.roloIni),
      '--sv-in-rolo-d': seg(c.roloFim - c.roloIni),
      '--sv-in-rotulo': seg(c.rotuloIni),
      '--sv-in-prev': seg(c.previsaoIni),
      '--sv-in-dias': seg(c.diasIni),
      '--sv-in-nota': seg(c.notaIni),
      '--sv-in-laco': seg(c.laco),
      '--sv-in-laco-d': seg(c.lacoDur),
    }}>
      <p class="sr-only">${resumoSr}</p>

      <div class="sv-in-pilulas" aria-hidden="true">
        <span class="sv-in-pilula sv-in-pilula-a"><i class="sv-in-barra"></i></span>
        <span class="sv-in-pilula sv-in-pilula-b"><i class="sv-in-barra"></i></span>
      </div>

      <div class="sv-in-corpo" aria-hidden="true">
        <header class="sv-in-topo">
          <p class="sv-in-kicker">SyncUp Wrapped · vida toda no ${origem}</p>
          <${Cabe} tag="h2" classe="sv-in-nome" texto=${nome} />
          <p class="sv-in-periodo">${periodo}</p>
        </header>

        <div class="sv-in-hero">
          <${Cabe} classe="sv-in-horas">
            <div class="sv-in-horas-linha">
              ${d.aproximado && html`<span class="sv-in-aprox">${aprox(true)}</span>`}
              <${Rolo} itens=${passos} classe="sv-in-rolo" />
            </div>
          <//>
          <p class="sv-in-rotulo">${rotuloHoras}</p>
        </div>

        <div class="sv-in-rodape">
          <p class="sv-in-previsao">Dando play agora, sem parar, só acaba <strong>${previsao}</strong>.</p>
          <p class="sv-in-dias">
            ${mostraDiasInteiros
              ? html`Isso dá <strong>${diasInteirosTxt}</strong> só de música, em ${diasMusicaTxt}.`
              : html`Em <strong>${fmtNum(diasMusica)} ${diasMusica === 1 ? 'dia' : 'dias'}</strong> com música.`}
          </p>
        </div>
      </div>

      ${d.aproximado && html`<p class="sv-nota" aria-hidden="true">${NOTA_APROX}</p>`}
    </div>
  <//>`;
}
