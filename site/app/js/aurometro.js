// Easter egg do Wrapped: digitar "jhoncafe" abre o Aurômetro, tela cheia de phonk com caveiras e trechos
// de montagem. É só brincadeira: o número é sorteado e não usa o histórico. Quem não digita o código não vê
// nada e não baixa nada (o <dialog> fechado não aparece; a música só é pedida ao Spotify quando ele abre).
import { html, useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact-htm';
import { pausarSom } from './som.js';
import { TelaAtiva } from './stories/player.js';

export const CODIGO = 'jhoncafe';

// Guarda só as últimas letras digitadas; tecla que não é letra (Shift, setas) não muda nada.
export const proximo = (feito, tecla) => (tecla.length === 1 ? (feito + tecla.toLowerCase()).slice(-CODIGO.length) : feito);

const VEREDITOS = [
  [0.1, 'Perdeu aura só de abrir isso.'],
  [0.3, 'Aura de quem pula o refrão.'],
  [0.5, 'Aura de NPC. Mas um NPC simpático.'],
  [0.7, 'Aura de protagonista de edit.'],
  [0.9, 'Aura farming nível profissional.'],
  [1.01, 'Aura infinita, sem explicação.'],
];
export const SIX_SEVEN = 67067;

// r entre 0 e 1 (Math.random): vira os pontos, a barra e o veredito. De vez em quando (ou digitando 67) sai o six seven.
export function sortearAura(r = Math.random(), seis = Math.random() < 0.12) {
  if (seis) return { r: 0.67, pontos: SIX_SEVEN, veredito: 'Nível: six seven. Não tem o que fazer.', seis: true };
  return { r, pontos: Math.round(r * 99999), veredito: VEREDITOS.find(([teto]) => r < teto)[1] };
}

const VOANDO = ['+1.000 aura', '-500 aura', 'aura farming', '67', '+67 aura', 'six seven', '-1 aura', '+∞ aura', 'aura + ego', '67'];
// Botão "Farmar aura": soma ou tira um pouco; uma vez em dez sai o -67.000 de zoeira.
export const farmar = (r = Math.random()) => (r < 0.1 ? -67000 : Math.round((r - 0.35) * 8000));

// Trechos de 30 s do Spotify da playlist "+100000000000000000000000 de aura" do Carlos
// (open.spotify.com/playlist/3eAx10wTSitmvdaDg6H6Fs), lidos do embed público em 2026-12-09.
// shortcut: lista fixa; se a playlist mudar ou um trecho sair do ar (a faixa é pulada), gerar de novo pelo embed.
const FAIXAS = [
  ['ANDROMEDA, elysian.', 'MONTAGEM COMA', '45d27c8f1cf29a62ee43d6f5f69b782b142e7698'],
  ['h6itam', 'FUNK SIGILO - SLOWED', '7dedf0661a76240dc59171f52ee032a2d8b27310'],
  ['DJ FKU, farofinat beats, Dj Samir', 'MONTAGEM DIREÇÃO', '7d3559c637c33318dd3c4bd403d2a4ce3fb405bf'],
  ['DJ FKU, farofinat beats, Dj Samir', 'MONTAGEM DIREÇÃO - Slowed', 'a7c0987819f7c67dd3458582c196b7a4a3741ea3'],
  ['Flame Runner', 'Contigo Siempre - Slowed', 'd2509006ceb7790de8bcbae79e6a8142f4dc41f1'],
  ['ANDROMEDA, elysian.', 'MONTAGEM COMA - Mega Slowed', 'c423c7e284c3f1925ed6f6d684ecf3e309eaaee7'],
  ['cape, JXNDRO, Sayfalse', 'MONTAGEM RUGADA', 'f58fcb99ded07e899a80e882a91aadbee090a129'],
  ['Dj Samir, DJ Zarek, DJ DUDA, LUNxdiE', 'LUA NA PRAÇA', '3a7e1e2fd6a4d25be1c6897aefa3a80f05703997'],
  ['qaraqshy, !Nxght, ZNVUTY', 'Dia De Fiesta - Super Slowed', '3dd20d39622e24c135a3bc8bc2ad75aedc2e1513'],
  ['qaraqshy, !Nxght, ZNVUTY', 'Dia De Fiesta', '7f7e8718ab903ebd7ee0e371da533a00402147ce'],
  ['ZXKAI, slxughter', 'NO BATIDÃO - Ultra Slowed', 'ad95e7673f2edf62db4ba563e12931dca2d8a02d'],
  ['Dj Samir, DJ Zarek, DJ DUDA, LUNxdiE', 'LUA NA PRAÇA - Slowed', '9202e33009bcb61a39052083c5bb3449f4a8bc5a'],
  ['ZXKAI, slxughter', 'NO BATIDÃO - Super Slowed', '196aeb6dc8fb433f27641cd07c5eb0e981d55256'],
  ['Nakama, Mc Staff', 'SEM SAÍDA', 'fd6993f0c78084b22f1120abdd815eaf9a4121a1'],
  ['DJ FKU, farofinat beats, Dj Samir', 'MONTAGEM DIREÇÃO - Super Slowed', '7bec99ff7b9f717786a0e9a1db8107adb8bdde38'],
  ['ZXKAI, slxughter', 'NO BATIDÃO', '5d7f5f86f118f2798a3c76845458cd89ff6dbfda'],
  ['DJ FKU, farofinat beats, Dj Samir', 'MONTAGEM DIREÇÃO - Ultra Slowed', '59d2eb4fd5d2f2f32e9673274d35cc436e92fba5'],
  ['cape, JXNDRO, Sayfalse', 'MONTAGEM BATIDA', 'da251010511f0150cb455bfad8fec20763372826'],
  ['Nakama, KETSU, Mc Staff', 'FENOMENAL', '37f24075126765293f36213375b61fdf5fe32b0a'],
  ['Dj Samir, Fyex, DJ David MM', 'MONTAGEM PERDIDO - Super Slowed', '682d575f98dcb41481134e21719ff1db868c0eef'],
  ['sma$her, MXZI', 'ACELERADA - Slowed', 'e871d2b319f987faec512a535bab5fd3f66b105b'],
  ['ATLXS, DJ FKU', 'MONTAGEM REBOLA', '66f3890bc35d2a60fab0a5fb3ef9cd0ae6456d17'],
  ['MXZI, DJ Javi26, Dj Samir', 'MONTAGEM CORAÇÃO', '724da4cc59d443ec2aab771e4b15f7c8f9eeb744'],
  ['slxughter', 'envy', '803e1ff12d7e3d7465701c6a0ebae3bbfad4b539'],
  ['KVRXD, SEKIMANE, Dj Samir', 'MONTAGEM PERIGOSA', '30fe8271921ea98700216310e9deea2ba2001cb1'],
  ['DJ FKU, Dj Samir', 'MONTAGEM DIREÇÃO - Tiktok Version', '8cf9b2e509c67a476498fcbdfc1607f8b17d8e65'],
  ['cape, JXNDRO, Sayfalse', 'MONTAGEM BATIDA - Super Slowed', '16c3ef8b7b2ca8ceeb729ea5b533d50a4250d4bb'],
  ['Ariis', 'GOZALO - Sped Up', '59edfd6a2415bdad30157be5b0595d3af96dc2a8'],
  ['MC WM, MC Lan, DJ Will o Cria', 'Yara Yara Ya Phonk - Sua Amiga Eu Vou Pegar - Super Slowed', 'a02fc00d5cac043ed91ca1fdc46b3986d126bff0'],
  ['MC WM, MC Lan, DJ Will o Cria', 'Yara Yara Ya Phonk - Sua Amiga Eu Vou Pegar - Slowed', 'fb4143ba67023ed5c79cef134d199b2419ee3ec0'],
  ['ZXVREN', 'MONTAGEM DELÍRIO - Super Slowed', '45a1e2ee71b053997cf0071f6bd7bb27530fb520'],
].map(([artista, faixa, id]) => ({ artista, faixa, url: `https://p.scdn.co/mp3-preview/${id}` }));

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
  const [bonus, setBonus] = useState(0); // o que o "Farmar aura" somou desde o último sorteio
  const [voando, setVoando] = useState([]); // textos que sobem pela tela: { id, texto, x }
  const proxId = useRef(0);
  const voar = (texto, x = 10 + Math.random() * 80) => setVoando((v) => [...v.slice(-9), { id: proxId.current++, texto, x }]);
  const medir = (seis) => { setBonus(0); setAura({ ...sortearAura(undefined, seis), id: proxId.current++ }); }; // id: o six seven reaparece a cada sorteio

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
      medir();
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

  // Com a tela aberta, digitar 67 chama o six seven na hora.
  useEffect(() => {
    if (!aura) return;
    let feito = '';
    const tecla = (ev) => { feito = (feito + ev.key).slice(-2); if (feito === '67') { feito = ''; medir(true); } };
    addEventListener('keydown', tecla);
    return () => removeEventListener('keydown', tecla);
  }, [!!aura]);

  // "+aura" e "-aura" voando no ritmo (uma por batida); com "menos movimento", não voa nada.
  useEffect(() => {
    if (!revelado || semMovimento()) return;
    const t = setInterval(() => voar(VOANDO[Math.floor(Math.random() * VOANDO.length)]), 460);
    return () => clearInterval(t);
  }, [revelado]);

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
    setAura(null); setFaixa(undefined); setVoando([]);
  };
  const pausar = () => {
    const el = tocador.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {}); else el.pause();
    setPausado(!el.paused);
  };
  const fmt = (n) => (n < 0 ? '' : '+') + n.toLocaleString('pt-BR');
  const farmarAura = () => { const d = farmar(); setBonus((b) => b + d); voar(`${fmt(d)} aura`, 50); };
  const total = aura ? aura.pontos + bonus : 0;

  return html`<dialog ref=${dialogo} class=${`aurometro${etapa < 0 ? ' avisando' : ''}${aura?.seis && revelado ? ' seis' : ''}`} style=${`--pisca:${RAMPA[Math.max(etapa, 0)]}s`} aria-labelledby="aurometro-titulo" onClose=${fechar}>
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
      <div class="aurometro-voando" aria-hidden="true">${voando.map((v) => html`<span key=${v.id} style=${`left:${v.x}%`} onAnimationEnd=${() => setVoando((l) => l.filter((x) => x.id !== v.id))}>${v.texto}</span>`)}</div>
      ${aura.seis && revelado && html`<div key=${aura.id} class="aurometro-67" aria-hidden="true"><span class="mao">✋</span><b>SIX SEVEN</b><span class="mao">✋</span></div>`}
      <div class="aurometro-centro">
        <h2 id="aurometro-titulo"><span class="logo" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Aurômetro</h2>
        <${Caveira} classe="grande" />
        <p class="aurometro-pontos"><b aria-hidden="true">${fmt(mostrado + bonus)}</b><span class="sr-only">${fmt(total)}</span> de aura</p>
        <div class="aurometro-barra" aria-hidden="true">${Array.from({ length: 12 }, (_, n) => html`<i class=${n < Math.ceil(aura.r * 12) ? 'on' : ''}></i>`)}</div>
        <p class="aurometro-veredito">${aura.veredito}</p>
        <p class="aurometro-aviso">Pura brincadeira: o número é sorteado e não usa o seu histórico.</p>
        <div class="aurometro-acoes">
          <button type="button" class="btn" onClick=${() => medir()}>Medir de novo</button>
          <button type="button" class="btn btn-borda" onClick=${farmarAura} disabled=${!revelado}>Farmar aura</button>
          <button type="button" class="btn btn-borda" onClick=${pausar} disabled=${!faixa || !revelado}>${pausado ? 'Tocar' : 'Pausar'}</button>
          <button type="button" class="btn btn-borda" onClick=${() => dialogo.current.close()}>Fechar</button>
        </div>
        <p class="aurometro-faixa">${faixa === null ? 'Sem som: não deu para carregar os trechos.'
          : faixa ? html`♪ ${faixa.artista} – ${faixa.faixa} <small>· trecho de 30 s do Spotify</small>` : 'Carregando o som…'}</p>
      </div>`}
  </dialog>`;
}
