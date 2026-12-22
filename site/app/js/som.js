// Trilha dos stories do Wrapped e da Dupla: trechos de 30 s do iTunes tocando enquanto os slides passam.
// Um único <audio>, desbloqueado pelo toque em "Começar com som" (validado no iPhone),
// troca de src sozinho. Volume por Web Audio: no iOS o audio.volume é ignorado.
import { html, useEffect, useRef, useState } from 'preact-htm';
import { HOSTS_AUDIO, urlSegura, limitador } from './capas.js';
import { chegarPouco, rolarAte } from './chegada.js';
import { normalizar } from './stories/logica.js';

const VOLUME = 0.2;
const ENTRA = 1.2; // segundos de fade in
const SAI = 0.5; // fade out antes de trocar de música (e no fim do trecho)
// Trechos de músicas conhecidas: para quando o iTunes não acha nada e para o "Ver um exemplo".
const EXEMPLO = [{ artista: 'Mac DeMarco', faixa: 'My Kind of Woman' }, { artista: 'Slowdive', faixa: 'When the Sun Hits' }, { artista: 'Current Joys', faixa: 'Kids' }, { artista: 'TV Girl', faixa: 'It Almost Worked' }, { artista: "Her's", faixa: 'Harvey' }];
// O exemplo usa só estes trechos: os artistas das demos são inventados e uma busca por eles poderia achar outra pessoa.
export const TRILHA_EXEMPLO = { slides: {}, fila: EXEMPLO };
const cache = new Map();

const chave = (m) => `${normalizar(m.artista)}|${normalizar(m.faixa)}`;

// O iTunes limita por IP: no máximo 3 buscas no ar (o prazo de 8 s conta só depois que a busca sai da fila).
const esperarMs = (ms) => new Promise((ok) => setTimeout(ok, ms));
const vezItunes = limitador(3, 0, esperarMs);
// Um resultado novo cancela as buscas que ainda esperam na fila (elas não gastam o limite do iTunes à toa).
// shortcut: cancela as de todos os modos; se dois resultados buscarem som ao mesmo tempo, passar um sinal por resultado.
let geracao = 0;
export const cancelarBuscas = () => { geracao++; };
async function itunes(params) {
  const minha = geracao;
  const url = `https://itunes.apple.com/search?${new URLSearchParams({ entity: 'song', country: 'BR', ...params })}`;
  // 429/503: uma nova tentativa depois de 2 s. O Retry-After não é lido: o iTunes não o expõe ao navegador (CORS).
  for (let tentativa = 0; ; tentativa++) {
    const r = await vezItunes(() => {
      if (minha !== geracao) throw new Error('busca cancelada');
      return fetch(url, { signal: AbortSignal.timeout?.(8000) });
    });
    if (r.ok) return (await r.json()).results || [];
    if (tentativa > 0 || (r.status !== 429 && r.status !== 503)) throw new Error(`iTunes ${r.status}`);
    await esperarMs(2000);
    if (minha !== geracao) throw new Error('busca cancelada');
  }
}
// Trecho = { url, id, faixa, artista, capa }; o id (artista|faixa do iTunes) evita tocar a mesma música duas vezes.
// A capa é a arte do próprio iTunes (100 px), só para a miniatura do dock, nítida.
const trecho = (x) => ({ url: urlSegura(x.previewUrl, HOSTS_AUDIO), id: `${normalizar(x.artistName)}|${normalizar(x.trackName)}`,
  faixa: x.trackName, artista: x.artistName, capa: urlSegura(x.artworkUrl100, HOSTS_AUDIO) });
const doArtista = (x, nome) => urlSegura(x.previewUrl, HOSTS_AUDIO) && normalizar(x.artistName).includes(normalizar(nome));

// O cache guarda a promessa, não o resultado: a mesma música pedida por vários slides ao mesmo tempo
// vira uma busca só (o iTunes limita por IP). Falhou: sai do cache para tentar de novo depois.
const umaVez = (k, buscar) => {
  if (!cache.has(k)) cache.set(k, buscar().catch((e) => { cache.delete(k); throw e; }));
  return cache.get(k);
};

// shortcut: casa só pelo artista; o casamento completo (faixa, remaster, feat.) vem na Fase 3.
const buscar = (m) => umaVez(`m:${chave(m)}`, async () => {
  const item = (await itunes({ term: `${m.artista} ${m.faixa}`, limit: '5' })).find((x) => doArtista(x, m.artista));
  return item ? [trecho(item)] : [];
});

// As mais famosas do artista, na ordem de relevância do iTunes, sem repetir a mesma faixa.
const famosas = (nome) => umaVez(`a:${normalizar(nome)}`, async () => {
  const vistos = new Set();
  return (await itunes({ term: nome, attribute: 'artistTerm', limit: '15' }))
    .filter((x) => doArtista(x, nome)).map(trecho).filter((t) => !vistos.has(t.id) && vistos.add(t.id));
});
const resolver = (c) => (c.faixa ? buscar(c) : famosas(c.artista)).catch(() => []);

// 0,2 s de silêncio em WAV: o play() dentro do toque desbloqueia o elemento. Criado uma vez só.
let urlSilencio = null;
function silencio() {
  if (urlSilencio) return urlSilencio;
  const n = 1600, b = new DataView(new ArrayBuffer(44 + n));
  const txt = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  txt(0, 'RIFF'); b.setUint32(4, 36 + n, true); txt(8, 'WAVEfmt '); b.setUint32(16, 16, true);
  b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true);
  b.setUint16(32, 1, true); b.setUint16(34, 8, true); txt(36, 'data'); b.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
  return (urlSilencio = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
}

// Um só AudioContext para a página toda (o iOS limita os contextos): o dos stories e o do clique
// do fader na troca de modo (main.js) são o mesmo. Sem Web Audio no navegador: null, e tudo segue mudo.
let contexto = null;
export function audioCtx() {
  try { contexto ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  return contexto;
}
// "Silenciar" nos stories vale também para o clique do fader, e fica guardado neste aparelho.
const CHAVE_MUDO = 'syncup-mudo';
const lerMudo = () => { try { return localStorage.getItem(CHAVE_MUDO) === '1'; } catch { return false; } }; // sem armazenamento: começa com som
export let silenciado = lerMudo();

// Estado do som que o dock dos stories mostra (stories/dock.js): o trecho atual, se toca e o mudo.
// Um só para a página: só o modo na tela toca (a troca de modo pausa o <audio>).
const estadoSom = { trecho: null, tocando: false, mudo: silenciado, semSom: new Map(), falhou: new Map() }; // por player (alvo): o que o painel diz sem som, e se foi falha (não escolha)
const ouvintes = new Set();
const avisar = (mudanca) => { Object.assign(estadoSom, mudanca); ouvintes.forEach((f) => f({ ...estadoSom })); };
// Os quatro modos ficam montados: o "sem som" de um não pode aparecer no painel de outro.
const marcarSemSom = (alvo, texto, falhou = false) => avisar({ semSom: new Map(estadoSom.semSom).set(alvo, texto), falhou: new Map(estadoSom.falhou).set(alvo, falhou) });
export function useSom() {
  const [s, setS] = useState(() => ({ ...estadoSom }));
  // O que mudou entre desenhar e se inscrever entra aqui (ex.: o "sem som" avisado ao montar).
  useEffect(() => { ouvintes.add(setS); setS({ ...estadoSom }); return () => ouvintes.delete(setS); }, []);
  return s;
}
export function definirMudo(mudo) {
  silenciado = mudo;
  try { localStorage.setItem(CHAVE_MUDO, mudo ? '1' : '0'); } catch { /* sem armazenamento: vale só nesta visita */ }
  avisar({ mudo });
}

// "Capas e som": escolhida antes de calcular, vale nos 4 modos e fica neste aparelho. Ligada por padrão.
const CHAVE_CAPAS = 'syncup-capas-e-som';
let comCapasESom = (() => { try { return localStorage.getItem(CHAVE_CAPAS) !== '0'; } catch { return true; } })();
export const capasESom = () => comCapasESom;
export function definirCapasESom(ligado) {
  comCapasESom = ligado;
  try { localStorage.setItem(CHAVE_CAPAS, ligado ? '1' : '0'); } catch { /* sem armazenamento: vale só nesta visita */ }
}

// Um só <audio>: um elemento novo precisaria de outro toque no iPhone. Criado no primeiro toque em
// "Montar", "Comparar" ou "Batalhar" (destravarSom).
let som = null;
function prepararSom() {
  if (!som) {
    const ctx = audioCtx();
    if (!ctx) throw new Error('Este navegador não toca som pela página.');
    const el = new Audio();
    el.crossOrigin = 'anonymous'; // o iTunes manda CORS *: o Web Audio pode ler o trecho
    const ganho = ctx.createGain(); ganho.gain.value = 0;
    ctx.createMediaElementSource(el).connect(ganho).connect(ctx.destination);
    som = { el, ctx, ganho };
  }
  return som;
}

const NOTA_WRAPPED = 'Para as capas e o som, o SyncUp envia os códigos das suas músicas mais ouvidas para o Spotify, o nome dos seus artistas para o MusicBrainz e para a Apple (iTunes) e os nomes das músicas para a Apple, além do seu endereço IP. Para as eras do gosto e a linha do arquétipo, os nomes dos seus artistas mais ouvidos e o seu arquétipo vão para o Google (Gemini), por um servidor do SyncUp que não guarda nada. O histórico e o seu nome não saem do aparelho. Capas e fotos: Spotify · Trechos: iTunes · Gêneros: IA do Google.';

// Chamado dentro do toque em "Montar meu Wrapped" (antes de qualquer await): o iPhone só deixa tocar
// som que foi destravado por um toque. Depois, os stories começam com capas e som sem pedir outro toque.
// O som é opcional: se o navegador não tiver Web Audio, o Wrapped monta igual (sem som).
export function destravarSom() {
  try {
    const { el, ctx, ganho } = prepararSom();
    ganho.gain.cancelScheduledValues(ctx.currentTime); ganho.gain.value = 0;
    el.src = silencio(); el.play().catch(() => { /* bloqueado: a busca segue e o botão "Ligar" aparece se falhar */ });
    ctx.resume();
  } catch { /* sem áudio: segue sem som */ }
}

// Os modos ficam montados (escondidos) quando a pessoa troca de modo: a música para junto.
// Ao voltar, o player retoma no próximo movimento do story.
export function pausarSom() { som?.el.pause(); }

// Ícones dos botões de som: o mesmo traço (2 px, pontas redondas) dos ícones da barra de modos.
const svg = (corpo) => html`<svg class="ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${corpo}</svg>`;
export const ICONE = {
  nota: svg(html`<path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" />`),
  som: svg(html`<path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" />`),
  repetir: svg(html`<path d="M3 12a9 9 0 1 0 2.6-6.4" /><path d="M3 4v5h5" />`),
  mudo: svg(html`<path d="M11 5 6 9H3v6h3l5 4z" /><path d="m22 9-6 6" /><path d="m16 9 6 6" />`),
};

// `nota`: o que sai do aparelho para o som. O Wrapped usa o texto padrão (capas e trechos); a Dupla, o dela.
export function SomStories({ trilha, alvo, aoLigar, nota = NOTA_WRAPPED }) {
  const trilhaPronta = useRef(null);
  const [status, setStatus] = useState('');
  const [estado, setEstado] = useState('carregando'); // carregando | tocando | sem (começa sozinho com "Capas e som" ligado)
  const { mudo } = useSom(); // o botão de mudo fica no dock (stories/dock.js)
  const mudoAgora = useRef(false); // lido pelos ouvintes do player, que não re-renderizam
  mudoAgora.current = mudo;
  const raiz = () => alvo.current?.querySelector('.st-player');
  const [aviso, setAviso] = useState('');
  // "Sem som" muda o aviso (aqui) e o painel do palco juntos: um não pode dizer "Preparando" e o outro "sem som".
  const ficarSem = (texto, painel = 'Stories sem som') => { setEstado('sem'); setAviso(texto); marcarSemSom(alvo, painel, !!texto); };

  const rampa = (valor, segundos = ENTRA) => {
    const m = som; if (!m) return;
    const t = m.ctx.currentTime;
    m.ganho.gain.cancelScheduledValues(t); m.ganho.gain.setValueAtTime(m.ganho.gain.value, t);
    m.ganho.gain.linearRampToValueAtTime(valor, t + segundos);
  };
  // play() rejeita com AbortError quando o slide troca rápido: não é falha de som.
  // Bloqueado: volta para "sem", cujo botão "Ligar capas e som" destrava de novo dentro de um toque.
  const tocar = (el) => el.play().catch((e) => { if (e.name !== 'AbortError') { ficarSem('O navegador bloqueou o som. Toque em “Ligar capas e som” para tentar de novo.', 'Som bloqueado: toque em “Ligar capas e som”'); } });

  // Qualquer erro na busca vira "sem som", nunca um "Buscando…" eterno.
  // Começa sozinho (o áudio foi destravado no toque em "Montar"); o botão "Ligar" repete isto num toque.
  const comecar = () => { aoLigar?.(); return iniciarSom().catch(() => { ficarSem('Não deu para preparar o som. Os stories seguem sem som.'); }); };
  // Começa sozinho: o áudio já foi destravado no toque em "Montar". `vivo`: um resultado novo desmonta este;
  // a busca antiga, se terminar depois, não pode reiniciar nem rolar até o player do resultado novo.
  const vivo = useRef(true);
  // Com "Capas e som" desligado nada é pedido para fora; o botão "Ligar capas e som" continua valendo neste resultado.
  useEffect(() => { if (capasESom()) comecar(); else ficarSem(''); return () => { vivo.current = false; cancelarBuscas(); }; }, []);
  // "Ligar capas e som" da faixa do palco (stories/dock.js).
  const ligar = useRef(null); ligar.current = comecar;
  useEffect(() => {
    const el = alvo.current, aoLigarSom = () => ligar.current();
    el?.addEventListener('som-ligar', aoLigarSom);
    return () => el?.removeEventListener('som-ligar', aoLigarSom);
  }, []);
  const iniciarSom = async () => {
    destravarSom(); // no botão "Ligar", dentro do toque e antes de qualquer await
    if (!som) throw new Error('sem Web Audio'); // vira "sem som" no catch de comecar
    setEstado('carregando'); setAviso(''); marcarSemSom(alvo, null);
    const porSlide = Object.fromEntries(await Promise.all(Object.entries(trilha.slides).map(
      async ([tipo, candidatas]) => [tipo, (await Promise.all(candidatas.map(resolver))).flat()])));
    // Intercala: a 1ª de cada candidata, depois a 2ª… (não esgota um artista antes do próximo).
    const listas = await Promise.all(trilha.fila.map(resolver));
    let fila = Array.from({ length: Math.max(0, ...listas.map((l) => l.length)) }, (_, i) => listas.map((l) => l[i])).flat().filter(Boolean);
    if (!fila.length && !Object.values(porSlide).some((l) => l.length)) {
      fila = (await Promise.all(EXEMPLO.map(resolver))).flat();
      if (fila.length) setAviso('Não achamos estas músicas no iTunes. Tocando trechos de exemplo.');
    }
    if (!vivo.current) return;
    if (!fila.length && !Object.values(porSlide).some((l) => l.length)) { ficarSem('Não deu para buscar os trechos (sem internet?). Os stories seguem sem som.'); return; }
    trilhaPronta.current = { fila, porSlide };
    setEstado('tocando');
    raiz()?.dispatchEvent(new Event('st-replay')); // recomeça do primeiro slide, já com som
    // A chegada já enquadrou o resultado. A rede pode terminar depois que a pessoa rolou.
  };

  // Uma música por story: cada slide tem a sua (a própria do slide ou a próxima das mais ouvidas).
  // Troca com fade out → novo trecho do início → fade in. Pausar os stories pausa o som.
  useEffect(() => {
    const stories = raiz();
    if (estado !== 'tocando' || !stories) return undefined;
    const { el } = som;
    const { fila, porSlide } = trilhaPronta.current;
    const slides = [...stories.querySelectorAll('.st-slot .su-story')];
    const slots = [...stories.querySelectorAll('.st-slot')];
    // Cada story: a 1ª candidata do seu dado que ainda não tocou; senão, a próxima das mais ouvidas.
    const tocadas = new Set();
    const livre = (lista) => lista.find((t) => !tocadas.has(t.id));
    const musicas = slides.map((slide) => {
      const tipo = [...slide.classList].find((c) => c.startsWith('s-'))?.slice(2);
      const t = livre(porSlide[tipo] || []) || livre(fila) || fila[tocadas.size % (fila.length || 1)];
      if (!t) return null; // sem trecho: este story fica em silêncio
      tocadas.add(t.id);
      slide.dataset.trecho = t.id; // qual música tocou neste story (conferível no DOM)
      return t;
    });
    const volume = () => (mudoAgora.current ? 0 : VOLUME);
    let atual = -1, troca = 0, tentou = false;
    const trocar = (t) => {
      const minha = ++troca; // um toque rápido em vários slides cancela as trocas antigas
      avisar({ trecho: t || null });
      const comecarNova = () => { if (minha !== troca) return; tentou = false; el.src = t.url; tocar(el); rampa(volume()); };
      if (!t) { rampa(0, SAI); return; }
      if (el.paused || el.src.startsWith('blob:')) comecarNova();
      else { rampa(0, SAI); setTimeout(comecarNova, SAI * 1000); }
    };
    const escondido = () => stories.closest('[hidden]'); // os ouvintes do <audio> também valem só para o modo na tela
    const aoMudar = () => {
      // Dupla e Wrapped ficam montados e dividem o mesmo <audio>: o player do modo escondido não mexe no som
      // (a troca de modo já pausou). Sem isto, ele pausava a música do modo que está na tela.
      if (escondido()) return;
      if (stories.classList.contains('pausado')) { el.pause(); return; }
      const i = slots.findIndex((sl) => sl.classList.contains('ativo'));
      if (i < 0) return;
      if (i !== atual) { atual = i; trocar(musicas[i]); }
      // Voltou para este modo no mesmo story: o <audio> pode estar com a música do outro modo.
      else if (el.paused && el.src !== musicas[i]?.url) trocar(musicas[i]);
      else if (el.paused && !el.src.startsWith('blob:')) { tocar(el); rampa(volume()); }
    };
    // Fade out no fim do trecho de 30 s, em vez de cortar seco.
    const fim = () => { if (escondido()) return; if (el.duration && el.duration - el.currentTime < SAI + 0.3) rampa(0, SAI); };
    // Linha de status (diagnóstico no celular) e uma nova tentativa se o trecho falhar ao carregar.
    const tocando = () => { avisar({ tocando: true }); setStatus(`♪ Story ${atual + 1} de ${slides.length}: tocando`); };
    const parou = () => avisar({ tocando: false });
    const erro = () => {
      if (escondido()) return; // o trecho que falhou é do outro modo: não tenta de novo com a música deste
      if (!tentou && musicas[atual]) { tentou = true; el.src = musicas[atual].url; tocar(el); setStatus(`Story ${atual + 1}: tentando de novo…`); }
      else setStatus(`Story ${atual + 1}: este trecho não carregou`);
    };
    const obs = new MutationObserver(aoMudar);
    obs.observe(stories, { attributes: true, attributeFilter: ['class'], subtree: true });
    el.addEventListener('timeupdate', fim);
    el.addEventListener('playing', tocando);
    el.addEventListener('pause', parou);
    el.addEventListener('error', erro);
    aoMudar();
    return () => {
      troca++; obs.disconnect(); el.pause();
      el.removeEventListener('timeupdate', fim); el.removeEventListener('playing', tocando); el.removeEventListener('pause', parou); el.removeEventListener('error', erro);
      avisar({ tocando: false, trecho: null });
    };
  }, [estado]);

  useEffect(() => { if (estado === 'tocando') rampa(mudo ? 0 : VOLUME); }, [mudo]);

  return html`
    <div class="som-stories superficie">
      <div class="acoes">${estado === 'sem'
        ? html`<button type="button" class="btn btn-verde" onClick=${() => { comecar(); rolarAte(raiz()?.closest('.st-palco')); }}>${ICONE.nota}Ligar capas e som</button>`
        : estado === 'carregando' && html`<p class="nota" role="status">Buscando capas e trechos…</p>`}
      </div>
      <details class="som-dados">
        <summary>Privacidade e créditos</summary>
        <p class="nota">${nota}</p>
      </details>
      ${aviso && html`<p ref=${chegarPouco} class="nota" role="status">${aviso}</p>`}
      ${estado === 'tocando' && status && html`<p class="nota">${status}</p>`}
    </div>`;
}
