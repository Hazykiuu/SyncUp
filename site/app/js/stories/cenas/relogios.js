// Cena "Relógios" (Stories vivos · Barras e palavras): os dois nomes dormem e levantam conforme a hora; cada um tem uma
// pílula vertical que acende com os plays da hora. O estado base do CSS (stories-vivos.css) é o quadro final: os dois
// de pé, as pílulas cheias, os picos e a frase na tela; o visor das horas só existe durante o movimento.
import { html, useLayoutEffect, useMemo, useRef } from 'preact-htm';
import { fraseRelogios } from '../logica.js';
import { Cabe, novaInstancia, Slide } from '../base.js';

// Segundos: o story, o início do dia e cada hora. As 24 horas acabam em 6,02 s e os nomes assentam em ~6,87 s (≤ 70%).
const DIA = 10, COMECA = 0.5, HORA = 0.23;
const FIM = COMECA + 24 * HORA; // o dia termina
const ASSENTA = FIM + 0.85; // os dois terminam de levantar
const BALANCA = FIM + 0.93; // e começam a balançar
const DORMINDO = 0.08; // abaixo disso (fração do pico) o nome está deitado: é aí que aparecem os "z"
// Letreiro em pé (cqw): teto e piso do corpo, e o que a pílula toma da altura do quarto (pé 9 + topo 3 + curva 6).
const TETO_F = 36, PISO_F = 4.5, MAX_EM_PE = 58, FOLGA_EM_PE = 18;

const seg = (s) => `${s.toFixed(2)}s`;
const pct = (s) => `${((s / DIA) * 100).toFixed(2)}%`;

export const primeiroNome = (nome) => String(nome ?? '').trim().split(/\s+/)[0] || String(nome ?? '');
const iguais = (x, y) => x.toLocaleLowerCase('pt-BR') === y.toLocaleLowerCase('pt-BR');
const primeiroEUltimo = (nome) => { const p = String(nome ?? '').trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p.at(-1)}` : p[0] || ''; };
// O letreiro gigante usa o primeiro nome; com primeiros nomes iguais, primeiro + último; se ainda empatar, o nome todo.
export function letreirosRelogios(a, b) {
  const [pa, pb] = [primeiroNome(a), primeiroNome(b)];
  if (!iguais(pa, pb)) return [pa, pb];
  const [ca, cb] = [primeiroEUltimo(a), primeiroEUltimo(b)];
  return iguais(ca, cb) ? [String(a ?? '').trim(), String(b ?? '').trim()] : [ca, cb];
}

// Os keyframes saem dos dados: 24 horas, um ângulo e uma luz por hora; no fim, os dois ficam de pé.
// `id` é único por instância: dois resultados na página (ou a cópia da foto) nunca disputam o mesmo nome.
export function quadrosDoSono(id, plays, giro) {
  const maior = Math.max(...plays) || 1, v = plays.map((x) => x / maior);
  const passo = (f) => v.map((_, h) => `${pct(COMECA + (h + 0.7) * HORA)} { ${f(h)} }`).join(' ');
  // "z" em degrau (step-start): cada trecho já mostra o valor da hora seguinte, então somem assim que o nome começa a subir.
  const zz = (h) => `opacity: ${v[h] < DORMINDO ? 1 : 0}; animation-timing-function: step-start;`;
  return `@keyframes sv-zz-${id} { 0%, ${pct(COMECA)} { opacity: 0; animation-timing-function: step-start; } ${passo(zz)} ${pct(FIM)}, 100% { opacity: 0; } }
    @keyframes sv-sono-${id} { 0%, ${pct(COMECA)} { rotate: 0deg; } ${passo((h) => `rotate: ${(giro * 90 * v[h]).toFixed(1)}deg;`)}
      ${pct(FIM + 0.35)} { rotate: ${giro * 96}deg; } ${pct(FIM + 0.6)} { rotate: ${giro * 87}deg; } ${pct(ASSENTA)}, 100% { rotate: ${giro * 90}deg; } }
    ${[['nivel', 1], ['fundo', -1]].map(([nome, s]) => `@keyframes sv-${nome}-${id} { 0%, ${pct(COMECA)} { translate: 0 ${s * 100}%; }
      ${passo((h) => `translate: 0 ${(s * 100 * (1 - v[h])).toFixed(1)}%;`)} ${pct(FIM + 0.35)}, 100% { translate: 0 0%; } }`).join('\n')}`;
}

// Nome numa linha só, no maior tamanho que ainda cabe em pé dentro da pílula (nunca menor que PISO_F cqw).
function useEncherQuarto(ref, deps) {
  useLayoutEffect(() => {
    const quarto = ref.current, cena = quarto?.closest('.sv-cena');
    if (!cena) return undefined;
    const ajustar = () => {
      const u = cena.clientWidth / 100;
      if (!u) return; // slot escondido: o ResizeObserver chama de novo quando aparecer
      quarto.style.setProperty('--sv-max-em-pe', 'none');
      quarto.style.setProperty('--sv-f', '10');
      const largura = quarto.querySelector('.sv-dorme').scrollWidth / u;
      const sobra = Math.min(MAX_EM_PE, quarto.clientHeight / u - FOLGA_EM_PE);
      quarto.style.setProperty('--sv-max-em-pe', `${sobra.toFixed(2)}cqw`);
      quarto.style.setProperty('--sv-f', Math.max(PISO_F, Math.min(TETO_F, (10 * sobra) / (largura || 1))).toFixed(2));
    };
    ajustar();
    document.fonts?.ready.then(ajustar);
    const obs = new ResizeObserver(ajustar); obs.observe(cena);
    return () => obs.disconnect();
  }, deps);
}

function Quarto({ pessoa, lado, letreiro, id }) {
  const caixa = useRef(null);
  useEncherQuarto(caixa, [letreiro]);
  // A hora do pico carimba quando o dia passa por ela; se o nome ainda vai deitar depois, ela sai do caminho e volta no fim.
  const pico = COMECA + (pessoa.pico_hora + 0.5) * HORA, vao = FIM + 0.35 - pico - 0.8;
  const nome = () => html`<span class="sv-dorme">${letreiro}</span>`;
  return html`<div ref=${caixa} class=${`sv-quarto sv-lado-${lado}${vao > 0.4 ? ' sv-volta' : ''}`} style=${{
    '--sv-pico': seg(pico), '--sv-vao': seg(Math.max(0, vao)),
    '--sv-k-zz': `sv-zz-${id}-${lado}`, '--sv-k-sono': `sv-sono-${id}-${lado}`, '--sv-k-nivel': `sv-nivel-${id}-${lado}`, '--sv-k-fundo': `sv-fundo-${id}-${lado}`,
  }}>
    <div class="sv-pilula-luz" aria-hidden="true"></div>
    <div class="sv-camada" aria-hidden="true"><span class="sv-cai">${nome()}<span class="sv-zz"><i>z</i><i>z</i><i>z</i></span></span></div>
    <div class="sv-pilula-luz sv-acesa" aria-hidden="true"><div class="sv-nivel"><div class="sv-fundo"><span class="sv-cai">${nome()}</span></div></div></div>
    <p class="sv-pico"><b>${pessoa.pico_hora}h</b><small>pico de ${pessoa.nome}</small></p>
  </div>`;
}

export function Relogios({ d, i }) {
  const id = useMemo(() => novaInstancia('rel'), []);
  const [la, lb] = letreirosRelogios(d.a.nome, d.b.nome);
  const mesmoPico = d.a.pico_hora === d.b.pico_hora;
  return html`<${Slide} tipo="relogios" classe="st-duo st-mundo sv" i=${i}>
    <style>${quadrosDoSono(`${id}-a`, d.a.plays_por_hora, -1)}${quadrosDoSono(`${id}-b`, d.b.plays_por_hora, 1)}</style>
    <div class=${`sv-cena sv-noite${mesmoPico ? ' sv-mesmo-pico' : ''}`} style=${{
      '--sv-story': seg(DIA), '--sv-comeca': seg(COMECA), '--sv-dia': seg(24 * HORA), '--sv-fim': seg(FIM), '--sv-balanca-em': seg(BALANCA),
    }}>
      <div class="sv-relogio">
        <${Cabe} tag="h3" classe="sv-frase" texto=${fraseRelogios(d.a.pico_hora, d.b.pico_hora)} />
        <div class="sv-visor" aria-hidden="true">
          <div class="sv-hora"><div>${Array.from({ length: 24 }, (_, h) => html`<b>${h}h</b>`)}</div></div>
          <div class="sv-quem"><small>Quem está ouvindo?</small><div class="sv-turno"><div>${['madrugada', 'manhã', 'tarde', 'noite'].map((t) => html`<b>${t}</b>`)}</div></div></div>
        </div>
      </div>
      <${Quarto} pessoa=${d.a} lado="a" letreiro=${la} id=${id} /><${Quarto} pessoa=${d.b} lado="b" letreiro=${lb} id=${id} />
    </div>
  <//>`;
}
