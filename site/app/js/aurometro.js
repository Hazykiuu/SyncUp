// Easter egg do Wrapped: digitar "jhoncafe" abre o Aurômetro, tela cheia de phonk com caveiras e trechos
// de montagem. É só brincadeira: o número é sorteado e não usa o histórico. Quem não digita o código não vê
// nada e não baixa nada (o <dialog> fechado não aparece; a música só é pedida ao iTunes quando ele abre).
import { html, useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact-htm';
import { pausarSom } from './som.js';
import { TelaAtiva } from './stories/player.js';

export const CODIGO = 'jhoncafe';

// Guarda só as últimas letras digitadas; tecla que não é letra (Shift, setas) não muda nada.
export const proximo = (feito, tecla) => (tecla.length === 1 ? (feito + tecla.toLowerCase()).slice(-CODIGO.length) : feito);

const VEREDITOS = [
  [0.1, 'Aura em manutenção. Volte mais tarde.'],
  [0.35, 'Aura de quem pula o refrão.'],
  [0.6, 'Aura respeitável. Dá para sair de casa.'],
  [0.85, 'Aura de quem sabe a letra inteira.'],
  [1.01, 'Aura de jhoncafe. Não tem como medir mais.'],
];

// r entre 0 e 1 (Math.random): vira os pontos, a barra e o veredito.
export function sortearAura(r = Math.random()) {
  return { r, pontos: Math.round(r * 99999), veredito: VEREDITOS.find(([teto]) => r < teto)[1] };
}

// Trechos de 30 s do iTunes, escolhidos pelo Carlos (conferidos pelo código da faixa em 2026-12-08).
// shortcut: endereço fixo do trecho; se a Apple trocar, a faixa é pulada. Trocar por busca no lookup se acontecer muito.
const FAIXAS = [
  ['ATLXS', 'PASSO BEM SOLTO (Slowed)', 'AudioPreview211/v4/88/25/fa/8825fa66-c1a9-1822-8a38-7f133137c778/mzaf_16086706143762165618'],
  ['Andromeda & elysian.', 'MONTAGEM COMA', 'AudioPreview211/v4/ea/ce/bd/eacebd56-8438-8c52-df74-0756e7d5ebbe/mzaf_18362416880954537277'],
  ['Soulflvr', 'NO BATIDÃO', 'AudioPreview211/v4/6a/b5/a6/6ab5a624-7cfd-4682-e33e-01e33bad1313/mzaf_17016211529634713206'],
  ['Ariis', 'GOZALO (Slowed)', 'AudioPreview211/v4/2f/41/96/2f419670-786c-97bd-4139-726bc55281f7/mzaf_17632411227853143772'],
  ['Beckham Music', 'MONTAGEM RUGADA', 'AudioPreview221/v4/08/7c/87/087c8727-54d7-fed7-4ed1-c1a3983a5541/mzaf_2927247893920585639'],
  ['MBEAT MUSIC & Mc Bockaum', 'Montagem Bailao', 'AudioPreview221/v4/f9/4c/ac/f94cacc2-8028-9ef8-4be9-aa0a935ee050/mzaf_16496025025983486344'],
].map(([artista, faixa, caminho]) => ({ artista, faixa, url: `https://audio-ssl.itunes.apple.com/itunes-assets/${caminho}.plus.aac.p.m4a` }));

// Toca as faixas embaralhadas, uma atrás da outra. Criado dentro do keydown (o navegador deixa tocar) e mudo:
// o som entra só na revelação, depois da introdução.
function tocarFila(aoTrocar) {
  const fila = [...FAIXAS].sort(() => Math.random() - 0.5);
  const el = new Audio();
  el.volume = 0.6;
  el.muted = true;
  let i = 0, erros = 0;
  const tocar = () => { el.src = fila[i].url; aoTrocar(fila[i]); el.play().catch(() => {}); };
  el.onended = () => { i = (i + 1) % fila.length; tocar(); };
  el.onerror = () => { if (++erros >= fila.length) return aoTrocar(null); i = (i + 1) % fila.length; tocar(); }; // sem internet: para em vez de girar
  el.onplaying = () => { erros = 0; };
  tocar();
  return el;
}

const emCampo = (el) => el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const Caveira = ({ classe }) => html`<svg class=${`aurometro-caveira ${classe}`} viewBox="0 0 100 112" aria-hidden="true">
  <path d="M50 4C25 4 8 21 8 45c0 15 7 26 18 32v15c0 4 3 7 7 7h34c4 0 7-3 7-7V77c11-6 18-17 18-32C92 21 75 4 50 4Z" />
  <g class="furo"><ellipse cx="33" cy="50" rx="12" ry="13" /><ellipse cx="67" cy="50" rx="12" ry="13" /><path d="M50 63l-7 13h14Z" />
  <rect x="35" y="84" width="5" height="12" rx="2" /><rect x="47.5" y="84" width="5" height="12" rx="2" /><rect x="60" y="84" width="5" height="12" rx="2" /></g>
</svg>`;

// Pisca-pisca que acelera: segundos por piscada completa (ida e volta), um degrau a cada 2,5 s. O último
// (.56 s) dá 1,8 piscada por segundo: fica abaixo de 2 de propósito (fotossensibilidade, WCAG 2.3.1 pede menos de 3).
export const RAMPA = [1.6, 1.1, .8, .56];
// Introdução lenta de "segredo" (com o aviso de fotossensibilidade) antes da revelação; tempos casam com app.css.
const INTRO_MS = 5400;

const LETREIRO = '+AURA ✦ AURA + EGO ✦ SIX SEVEN ✦ JHONCAFE ✦ ';

export function Aurometro() {
  const ativo = useContext(TelaAtiva);
  const dialogo = useRef(null);
  const tocador = useRef(null);
  const [aura, setAura] = useState(null);
  const [mostrado, setMostrado] = useState(0);
  const [faixa, setFaixa] = useState(undefined); // undefined: carregando; null: sem som
  const [pausado, setPausado] = useState(false);
  const [aberto, setAberto] = useState(0); // conta as aberturas: o aviso e a rampa recomeçam a cada uma
  const [etapa, setEtapa] = useState(-1); // -1: introdução na tela, sem piscar; depois o índice da RAMPA
  const revelado = etapa >= 0;

  useLayoutEffect(() => {
    if (!ativo) return;
    let feito = '';
    const tecla = (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || emCampo(ev.target) || dialogo.current?.open) return;
      feito = proximo(feito, ev.key);
      if (feito !== CODIGO) return;
      feito = '';
      pausarSom(); // a trilha dos stories para enquanto o phonk toca
      tocador.current = tocarFila(setFaixa);
      setPausado(false);
      setAura(sortearAura());
      setAberto((n) => n + 1);
      dialogo.current.showModal();
    };
    addEventListener('keydown', tecla);
    return () => removeEventListener('keydown', tecla);
  }, [ativo]);

  // Introdução; na revelação o som entra do começo e o pisca-pisca começa devagar e acelera (com "menos
  // movimento" o CSS não pisca, só os tempos seguem iguais).
  useEffect(() => {
    if (!aberto) return;
    setEtapa(-1);
    const timers = RAMPA.map((_, i) => setTimeout(() => setEtapa(i), INTRO_MS + 2500 * i));
    timers.push(setTimeout(() => { const el = tocador.current; if (el) { el.currentTime = 0; el.muted = false; } }, INTRO_MS));
    return () => timers.forEach(clearTimeout);
  }, [aberto]);

  // O número sobe rápido até os pontos sorteados; com "menos movimento", aparece direto.
  useEffect(() => {
    if (!aura || !revelado) return setMostrado(0);
    if (semMovimento()) { setMostrado(aura.pontos); return; }
    const inicio = performance.now();
    let quadro;
    const passo = (t) => {
      const p = Math.min(1, (t - inicio) / 1400);
      setMostrado(Math.round(aura.pontos * (1 - (1 - p) ** 3)));
      if (p < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [aura, revelado]);

  const fechar = () => {
    tocador.current?.pause();
    tocador.current?.removeAttribute('src');
    tocador.current = null;
    setAura(null); setFaixa(undefined);
  };
  const pausar = () => {
    const el = tocador.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {}); else el.pause();
    setPausado(!el.paused);
  };
  const fmt = (n) => n.toLocaleString('pt-BR');

  return html`<dialog ref=${dialogo} class=${`aurometro${etapa < 0 ? ' avisando' : ''}`} style=${`--pisca:${RAMPA[Math.max(etapa, 0)]}s`} aria-labelledby="aurometro-titulo" onClose=${fechar}>
    ${aura && html`
      ${!revelado && html`<div class="aurometro-intro" role="alert">
        <p class="l1">Acesso secreto liberado</p>
        <p class="l2">Pouca gente chega até aqui.</p>
        <p class="l3">Medindo uma coisa muito rara…</p>
        <div class="aurometro-intro-barra" aria-hidden="true"><i></i></div>
        <p class="aurometro-intro-aviso">Aviso: a seguir, luzes piscando. Se você tem fotossensibilidade, aperte Esc.</p>
      </div>`}
      <div class="aurometro-letreiro" aria-hidden="true"><span>${LETREIRO.repeat(6)}</span></div>
      <div class="aurometro-letreiro volta" aria-hidden="true"><span>${LETREIRO.repeat(6)}</span></div>
      <${Caveira} classe="canto c1" /><${Caveira} classe="canto c2" /><${Caveira} classe="canto c3" /><${Caveira} classe="canto c4" />
      <div class="aurometro-centro">
        <h2 id="aurometro-titulo"><span class="logo" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Aurômetro</h2>
        <${Caveira} classe="grande" />
        <p class="aurometro-pontos"><b aria-hidden="true">+${fmt(mostrado)}</b><span class="sr-only">+${fmt(aura.pontos)}</span> de aura</p>
        <div class="aurometro-barra" aria-hidden="true">${Array.from({ length: 12 }, (_, n) => html`<i class=${n < Math.ceil(aura.r * 12) ? 'on' : ''}></i>`)}</div>
        <p class="aurometro-veredito">${aura.veredito}</p>
        <p class="aurometro-aviso">Pura brincadeira: o número é sorteado e não usa o seu histórico.</p>
        <div class="aurometro-acoes">
          <button type="button" class="btn" onClick=${() => setAura(sortearAura())}>Medir de novo</button>
          <button type="button" class="btn btn-borda" onClick=${pausar} disabled=${!faixa || !revelado}>${pausado ? 'Tocar' : 'Pausar'}</button>
          <button type="button" class="btn btn-borda" onClick=${() => dialogo.current.close()}>Fechar</button>
        </div>
        <p class="aurometro-faixa">${faixa === null ? 'Sem som: não deu para carregar os trechos.'
          : faixa ? html`♪ ${faixa.artista} – ${faixa.faixa} <small>· trecho de 30 s do iTunes</small>` : 'Carregando o som…'}</p>
      </div>`}
  </dialog>`;
}
