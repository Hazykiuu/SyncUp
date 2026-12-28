// Cena "Em comum" (Stories vivos · Barras e palavras): empurra-empurra. A barra de cada um empurra a capa do artista;
// quem ouviu mais ganha terreno. O estado base do CSS (stories-vivos.css) é o quadro final; o movimento só roda no story
// ativo, sem "menos movimento" e fora da foto (.quieto).
import { html } from 'preact-htm';
import { fmtNum } from '../logica.js';
import { Cabe, Capa, doSpotify, Slide, useCapa } from '../base.js';

const seg = (s) => `${s.toFixed(2)}s`;
const ALTURA = 177.78; // 100cqh em cqw, no quadro 9:16
const ENTRA = 1.05; // s: a primeira pista entra quando o total já subiu para o canto
const PASSO = 1.25; // s: teto entre uma pista e a próxima
const ASSENTA = 1.96; // s: da entrada de uma pista até a barra vencedora assentar (briga .42 + 1.5, vence .45)
const PLACAR = 1.6; // s: da entrada da última pista até o placar carimbar (+ .36 s de carimbo)
const CAPA_UM = 44; // cqw: a capa quando há um artista só

// Lado da capa (cqw): o mesmo cálculo de --sv-s no CSS, para o número dentro da barra saber quanto espaço tem.
export const ladoDaCapa = (n) => (n <= 1 ? CAPA_UM : Math.min(35, (ALTURA - 65) / n - 15));

// Tempos da cena: o quadro final fica completo até 70% do story (9 s; 7 s com um artista só).
export function cronogramaEmComum(n) {
  const dur = n <= 1 ? 7 : 9;
  const passo = n > 1 ? Math.min(PASSO, (0.7 * dur - 0.2 - ENTRA - ASSENTA) / (n - 1)) : PASSO;
  const placar = ENTRA + (n - 1) * passo + PLACAR;
  return { dur, passo, placar, fim: Math.max(ENTRA + (n - 1) * passo + ASSENTA, placar + 0.36) };
}

// Quem leva mais pistas: a frase que fecha a cena.
export function placarEmComum(itens, a, b) {
  const [va, vb] = [1, -1].map((s) => itens.filter((c) => Math.sign(c.plays_a - c.plays_b) === s).length);
  if (va === vb) return ['', 'Deu empate.'];
  const [lado, nome, v] = va > vb ? ['a', a, va] : ['b', b, vb];
  return [lado, itens.length === 1 ? `${nome} ouviu mais.` : `${nome} leva ${v === itens.length ? 'os' : `${v} de`} ${itens.length}.`];
}

export function EmComum({ d, i }) {
  const itens = d.em_comum || [];
  const capaSpotify = itens.map((c) => useCapa(c, 'artista')?.url).find(doSpotify);
  if (!itens.length) return null;

  const n = itens.length, um = n === 1;
  const [lado, frase] = placarEmComum(itens, d.a.nome, d.b.nome);
  const { passo, placar } = cronogramaEmComum(n);
  const total = fmtNum(d.total_comuns), corpo = Math.min(25, 90 / total.length); // cqw: "1.284" ainda deixa lugar para o rótulo
  // O número cabe na parte visível da própria barra: a largura que as duas barras dividem depende do lado da capa.
  const util = 96 - ladoDaCapa(n), teto = um ? 13 : 9;
  const corpoNum = (parte, plays) => Math.min(teto, (util * parte - 6) / (fmtNum(plays).length * 0.52));

  return html`<${Slide} tipo="em_comum" classe=${`st-duo st-mundo sv${um ? ' sv-empurra-um' : ''}`} capa=${capaSpotify} i=${i}>
    <div class=${`sv-cena sv-empurra${um ? ' sv-um' : ''}`} style=${{
      '--sv-n': Math.max(1, n), '--sv-corpo': corpo.toFixed(1), '--sv-grande': (88 / (total.length * 0.58 * corpo)).toFixed(2),
      '--sv-entra': seg(ENTRA), '--sv-passo': seg(passo), '--sv-placar-em': seg(placar),
    }}>
      <h3 class="sv-total"><b>${total}</b><span>${d.total_comuns === 1 ? 'artista em comum' : 'artistas em comum'}</span></h3>
      <ol class="sv-pistas">${itens.map((c, k) => {
        const soma = c.plays_a + c.plays_b, p = soma ? c.plays_a / soma : 0.5, ladoPista = Math.sign(c.plays_a - c.plays_b);
        // O número encolhe até caber na própria barra; se nem pequeno cabe, vai para a linha do nome.
        const [cA, cB] = [corpoNum(p, c.plays_a), corpoNum(1 - p, c.plays_b)], dentroA = cA >= 5, dentroB = cB >= 5;
        const estado = (l) => (!ladoPista ? '' : (l === 'a') === (ladoPista > 0) ? ' sv-ganhou' : ' sv-perdeu');
        const barra = (l, nome, plays, dentro) => html`<span class=${`sv-barra sv-lado-${l}${estado(l)}`}
          style=${{ '--sv-q': (l === 'a' ? p : 1 - p).toFixed(4), '--sv-num': (l === 'a' ? cA : cB).toFixed(2) }}>${dentro && html`<small>${nome}</small><b>${fmtNum(plays)}</b>`}</span>`;
        const fora = (l, nome, plays) => html`<span class=${`sv-fora sv-lado-${l}`}><small>${nome}</small> <b>${fmtNum(plays)}</b></span>`;
        return html`<li class=${`sv-pista${ladoPista ? '' : ' sv-empate'}`} style=${{ '--sv-k': k, '--sv-p': p.toFixed(4), '--sv-lado': ladoPista }}>
          <div class=${`sv-pista-topo${dentroA ? '' : ' sv-direita'}`}>${!dentroA && fora('a', d.a.nome, c.plays_a)}<${Cabe} classe="sv-pista-nome" texto=${c.nome} />${!dentroB && fora('b', d.b.nome, c.plays_b)}</div>
          <div class="sv-teima"><div class="sv-cordao">
            ${barra('a', d.a.nome, c.plays_a, dentroA)}
            <${Capa} item=${c} tipo="artista" classe="sv-pista-capa" />
            ${barra('b', d.b.nome, c.plays_b, dentroB)}
          </div></div>
        </li>`;
      })}</ol>
      <${Cabe} tag="p" classe=${`sv-placar${lado ? ` sv-lado-${lado}` : ''}`} texto=${frase} />
      <p class="sv-nota">${um ? 'Em plays, no período comparado.' : `Os ${n} mais fortes na soma dos dois, em plays.`}</p>
    </div>
  <//>`;
}
