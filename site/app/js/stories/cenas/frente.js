// Cena "Frente" (Stories vivos · Barras e palavras): queda livre no ranking. Cada favorito começa em 1º e despenca
// na barra vertical até a posição no ranking do outro (escala logarítmica única). Estado base do CSS = quadro final.
import { html } from 'preact-htm';
import { aprox, fmtNum, frasePosicao, NOTA_APROX } from '../logica.js';
import { Cabe, Capa, doSpotify, Rolo, Slide, useCapa } from '../base.js';

// Profundidade normalizada (0 = topo/1º, 1 = chão/fora do ranking) na mesma escala logarítmica para os dois lados.
export function profundidadeFrente(pos, maxArtistas) {
  if (pos == null) return 1;
  if (pos <= 1) return 0;
  const base = Math.max(2, Number(maxArtistas) || 2);
  return Math.min(1, Math.max(0, Math.log(pos) / Math.log(base)));
}

// Até 8 passos para o Rolo CSS de posição durante a queda (sem timer em JS).
export function passosRanking(pos, maxArtistas = 100) {
  if (pos === 1) return ['1º'];
  if (pos == null) {
    const topo = Math.max(10, Math.round(Number(maxArtistas) || 100));
    const escala = Array.from({ length: 7 }, (_, k) => {
      const v = Math.max(1, Math.round(Math.exp((k / 6) * Math.log(topo))));
      return `${fmtNum(v)}º`;
    });
    return [...escala, '—'];
  }
  const alvo = Math.max(2, Math.round(pos));
  return Array.from({ length: 8 }, (_, k) => {
    if (k === 0) return '1º';
    if (k === 7) return `${fmtNum(alvo)}º`;
    const v = Math.max(1, Math.round(Math.exp((k / 7) * Math.log(alvo))));
    return `${fmtNum(v)}º`;
  });
}

// Horas do rodapé: abaixo de 0,5 h vira "menos de 1 h", preservando o prefixo de estimativa quando aplicável.
export function formatarHorasFrente(horas, aproximado = false) {
  const h = Number(horas) || 0;
  const pre = aprox(aproximado);
  if (h < 0.5) return `${pre}menos de 1 h`;
  return `${pre}${fmtNum(Math.max(1, h))} h`;
}

// Cronograma da cena (em segundos): quadro final completo em 6,15 s (61,5% de 10 s; <= 70%).
export function cronogramaFrente() {
  return { dur: 10, quedaA: 1.0, quedaB: 1.35, quedaFim: 4.2, fim: 6.15, laco: 6.4 };
}

export function Frente({ d, i }) {
  const favs = d.favoritos || [];
  const capaA = useCapa(favs[0], 'artista')?.url;
  const capaB = useCapa(favs[1], 'artista')?.url;
  const capaSpotify = [capaA, capaB].find(doSpotify);
  if (!favs[0] || !favs[1]) return null;

  const maxArtistas = Math.max(2, d.a.artistas || 0, d.b.artistas || 0);
  const lados = [
    { chave: 'a', pessoa: d.a, outra: d.b, fav: favs[0] },
    { chave: 'b', pessoa: d.b, outra: d.a, fav: favs[1] },
  ].map((l) => {
    const pos = l.fav.posicao_no_outro;
    const prof = profundidadeFrente(pos, maxArtistas);
    const solto = pos == null;
    const topo = pos === 1;
    const passos = passosRanking(pos, maxArtistas);
    const frase = frasePosicao(pos, l.outra.nome);
    const horas = formatarHorasFrente(l.pessoa.horas, l.pessoa.aproximado);
    return { ...l, pos, prof, solto, topo, passos, frase, horas };
  });

  const temAprox = Boolean(d.a.aproximado || d.b.aproximado);
  const nota = temAprox ? NOTA_APROX : 'Posição de cada favorito no ranking do outro.';
  const resumoSr = `O favorito de cada um. ${lados.map((l) =>
    `Número 1 de ${l.pessoa.nome}: ${l.fav.nome}, ${fmtNum(l.fav.plays)} ${l.fav.plays === 1 ? 'play' : 'plays'}. ${l.frase} Total de ${l.pessoa.nome}: ${l.horas} de música.`
  ).join(' ')}`;

  return html`<${Slide} tipo="frente" classe="st-duo st-mundo sv" capa=${capaSpotify} i=${i}>
    <div class=${`sv-cena sv-frente${capaSpotify ? ' sv-fr-com-marca' : ''}`}>
      <p class="sr-only">${resumoSr}</p>

      <header class="sv-fr-topo" aria-hidden="true">
        <h3 class="sv-fr-titulo">O favorito de cada um</h3>
        <div class="sv-fr-quem-linha">
          <span class="sv-fr-quem sv-fr-a">Nº 1 de ${d.a.nome}</span>
          <span class="sv-fr-quem sv-fr-b">Nº 1 de ${d.b.nome}</span>
        </div>
      </header>

      <div class="sv-fr-arena" aria-hidden="true">
        ${lados.map((l) => {
          const estado = l.solto ? ' sv-fr-solto' : l.topo ? ' sv-fr-topo-fica' : '';
          return html`<div class=${`sv-fr-pista sv-fr-lado-${l.chave}${estado}`} style=${{ '--sv-fr-d': l.prof.toFixed(4) }}>
            <span class="sv-fr-marca-um">1º</span>
            <span class="sv-fr-barra"></span>
            <div class="sv-fr-queda">
              <div class="sv-fr-pendulo">
                <${Capa} item=${l.fav} tipo="artista" classe="sv-fr-capa" />
                <div class="sv-fr-pos">
                  <${Rolo} itens=${l.passos} classe="sv-fr-rolo" style=${{ '--sv-fr-n': l.passos.length }} />
                </div>
              </div>
            </div>
          </div>`;
        })}
      </div>

      <div class="sv-fr-info" aria-hidden="true">
        ${lados.map((l) => html`<div class=${`sv-fr-col sv-fr-lado-${l.chave}`}>
          <${Cabe} tag="p" classe="sv-fr-artista" texto=${l.fav.nome} />
          <p class="sv-fr-plays">${fmtNum(l.fav.plays)} ${l.fav.plays === 1 ? 'play' : 'plays'}</p>
          <p class="sv-fr-frase">${l.frase}</p>
        </div>`)}
      </div>

      <div class="sv-fr-horas" aria-hidden="true">
        ${lados.map((l) => html`<div class=${`sv-fr-hora-item sv-fr-lado-${l.chave}`}>
          <span>${l.pessoa.nome}</span>
          <b>${l.horas}</b>
        </div>`)}
      </div>

      <p class="sv-nota" aria-hidden="true">${nota}</p>
    </div>
  <//>`;
}
