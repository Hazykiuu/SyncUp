// Primitivas compartilhadas pelos stories.
import { createContext, html, useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact-htm';
import { ajustarCor, CORES_PADRAO, coresVivas, corReserva, fmtNum, hashNome } from './logica.js';

// Capas que já chegaram (Map chave → { url, link }), ou null com as capas desligadas.
// Vêm do Spotify: pelas regras dele, a capa aparece nítida e inteira, sem blur nem texto por cima.
export const CapasCtx = createContext(null);
// Gêneros dos artistas pela IA (Map nome → gênero | null), ou null enquanto não chegam ou com a IA desligada.
export const GenerosCtx = createContext(null);
// Frase da IA para o fim da Dupla e do Match (texto já com os nomes), ou null: fica só a frase fixa.
export const FraseCtx = createContext(null);
// Valor que chega depois (da IA) sem trocar o story que está na tela: só atualiza quando ele não está ativo.
export function useFixo(valor, ativo) {
  const foto = useRef(valor);
  if (!ativo) foto.current = valor;
  return foto.current;
}
export const chaveCapa = (item, tipo) => (tipo === 'faixa' ? item?.uri && `t:${item.uri}` : item?.nome && `a:${item.nome}`);
// Capas de teste locais (?capas=teste), para treinar o layout sem rede.
const CAPAS_TESTE = new URLSearchParams(location.search).get('capas') === 'teste';

// Capa local estável por nome: a de teste e a do "Ver um exemplo" (artistas inventados não vão à rede).
export const capaLocal = (item) => (item?.nome ? `fixtures/capas/capa-${(hashNome(item.nome) % 8) + 1}.jpg` : null);
export const capaTeste = (item) => (CAPAS_TESTE ? capaLocal(item) : null);

export function useCapa(item, tipo) {
  const capas = useContext(CapasCtx);
  if (capaTeste(item)) return { url: capaTeste(item) };
  return capas?.get(chaveCapa(item, tipo)) || null;
}

// Regras do Spotify: com capa dele na tela, o logo oficial (kit de marca, fora da licença MIT) e,
// quando o slide é de um item só, o link de volta. data-interativo: o toque não troca de story.
export const doSpotify = (url) => /^https:\/\/[^/]*(scdn\.co|spotifycdn\.com)\//.test(url || '');

// Cor média de uma imagem (16×16), já ajustada para fundo de story; null se a imagem não tiver CORS.
// Usada aqui (fundo do slide) e no pôster.
function pixels(img) {
  try {
    const c = Object.assign(document.createElement('canvas'), { width: 16, height: 16 }).getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0, 16, 16);
    return c.getImageData(0, 0, 16, 16).data;
  } catch { return null; } // imagem sem CORS: o canvas fica "sujo" e não deixa ler
}
export function corMedia(img) {
  const px = pixels(img);
  if (!px) return null;
  const soma = [0, 0, 0];
  for (let k = 0; k < px.length; k += 4) { soma[0] += px[k]; soma[1] += px[k + 1]; soma[2] += px[k + 2]; }
  return ajustarCor(...soma.map((s) => s / 256));
}
// Luz ambiente: as duas cores vivas da capa ativa iluminam o fundo atrás do vidro (app.css). A cor vai para a
// camada escondida e o data-luz troca qual aparece: só a opacidade anima. Sem CORS ou sem cor: as do SyncUp.
// Só a cor sai da capa; a capa em si continua nítida.
export function luzAmbiente(img) {
  const px = pixels(img);
  const [a, b] = px ? coresVivas(px) : CORES_PADRAO;
  const raiz = document.documentElement;
  const lado = raiz.dataset.luz === 'b' ? 'a' : 'b';
  raiz.style.setProperty(`--luz-${lado}1`, `rgb(${a.join(' ')})`);
  raiz.style.setProperty(`--luz-${lado}2`, `rgb(${b.join(' ')})`);
  raiz.dataset.luz = lado;
}
export const Marca = ({ link }) => html`<div class="st-marca">
  <img src="marcas/spotify-logo-branco.svg" alt="Spotify" width="80" height="22" />
  ${link && html`<a class="st-spotify st-vidro" href=${link} target="_blank" rel="noopener" data-interativo>ABRIR NO SPOTIFY</a>`}
</div>`;

// Contador que sobe até o valor (menos movimento: valor final direto).
export function Contador({ valor, casas = 0, ativo }) {
  const [v, setV] = useState(ativo ? 0 : valor);
  useEffect(() => {
    if (!ativo || matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(valor); return undefined; }
    let quadro, inicio;
    const passo = (t) => { inicio ??= t; const p = Math.min(1, (t - inicio) / 1200); setV(valor * (1 - (1 - p) ** 3)); if (p < 1) quadro = requestAnimationFrame(passo); };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [ativo, valor]);
  return html`<data value=${fmtNum(valor, casas)}>${fmtNum(v, casas)}</data>`; // a foto do story usa o valor final (<data>: nenhum CSS pega)
}

// Moldura comum: fundo em gradiente com a cor média da capa (--capa), lida de uma cópia escondida.
// `cor` fixa a cor de partida (a Dupla usa rosa na sintonia) e `classe` acrescenta um tema (st-duo).
export function Slide({ tipo, i, capa, link, cor: corInicial, classe = '', faixa, children }) {
  const raiz = useRef(null);
  const [cor, setCor] = useState(corInicial || corReserva(i));
  const lerCor = (e) => {
    const c = corMedia(e.target); if (c) setCor(c); // sem CORS: fica a cor de reserva
    if (raiz.current?.closest('.st-slot.ativo')) luzAmbiente(e.target); // a capa do story na tela acende o fundo
  };
  return html`
    <section ref=${raiz} class=${`su-story ativo st s-${tipo} ${classe}`} data-faixa=${faixa || undefined} style=${{ '--capa': cor.join(' ') }}>
      <div class="st-fundo" aria-hidden="true">${capa && html`<img src=${capa} alt="" crossorigin="anonymous" onLoad=${lerCor} />`}</div>
      <div class="st-veu" aria-hidden="true"></div>
      <div class="st-conteudo">${children}${doSpotify(capa) && html`<${Marca} link=${link} />`}</div>
    </section>`;
}

// Capa nítida, ou a "capa tipográfica" (inicial num quadrado de matiz estável) quando não há.
export function Capa({ item, tipo, classe = '' }) {
  const capa = useCapa(item, tipo), nome = item?.nome || '?';
  return capa
    ? html`<img class=${`st-capa ${classe}`} src=${capa.url} alt="" crossorigin="anonymous" />`
    : html`<span class=${`st-capa st-capa-tipo ${classe}`} style=${{ '--hue': hashNome(nome) % 360 }} aria-hidden="true">${nome.slice(0, 1).toUpperCase()}</span>`;
}

export const Entra = ({ i, tag = 'div', classe = '', children }) => html`<${tag} class=${`entra ${classe}`} style=${{ '--i': i }}>${children}<//>`;

// V2.0 ("mundo novo"): as 4 barras da logo em 3D. Cada barra é uma pílula com espessura (camadas em Z).
export const LOGO = [[55, 'var(--logo-1)'], [100, 'var(--logo-2)'], [40, 'var(--logo-3)'], [75, 'var(--logo-4)']];
const CAMADAS = 12;
export function Barras3D({ alturas }) {
  return html`<div class="mn-palco" aria-hidden="true"><div class="mn-grupo">${LOGO.map(([, cor], k) => html`
    <div class="mn-barra" style=${{ '--x': (k - 1.5) * 17, '--h': alturas[k], '--c': cor }}>
      ${Array.from({ length: CAMADAS }, (_, z) => html`<b style=${{ '--z': ((z - (CAMADAS - 1) / 2) * 0.8).toFixed(2) }}></b>`)}
    </div>`)}</div></div>`;
}

// Pílula 3D parada (degraus do pódio, colunas do Wrapped): a mesma pilha de camadas das Barras3D, dentro de um elemento
// .mn-pilula, que pinta a cor por --pc. Menos camadas que a logo, porque são várias na tela.
export function Camadas({ n = 8 }) {
  return html`<span class="mn-p3d" aria-hidden="true">${Array.from({ length: n }, (_, z) => html`<b style=${{ '--z': (z - (n - 1) / 2).toFixed(1) }}></b>`)}</span>`;
}

// Encolhe o texto (--e) até caber na própria caixa: nomes longos na pergunta e na revelação.
export function useCaberCaixa(ref, deps) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ajustar = () => {
      el.style.overflowWrap = 'normal';
      el.style.setProperty('--e', '1');
      let e = 100;
      while ((el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && e > 30) {
        e -= 5;
        el.style.setProperty('--e', (e / 100).toFixed(2));
      }
      if (el.scrollWidth > el.clientWidth + 1) {
        el.style.overflowWrap = 'anywhere';
        while (el.scrollHeight > el.clientHeight + 1 && e > 30) {
          e -= 5;
          el.style.setProperty('--e', (e / 100).toFixed(2));
        }
      }
    };
    ajustar();
    document.fonts?.ready.then(ajustar);
    const obs = new ResizeObserver(ajustar); obs.observe(el);
    return () => obs.disconnect();
  }, deps);
}

// Nomes muito longos: se o conteúdo não couber na altura do story, encolhe tudo por igual (--e) até caber.
export function useCaber(ref, deps) {
  useLayoutEffect(() => {
    const c = ref.current?.closest('.st-conteudo');
    if (!c) return undefined;
    const ajustar = () => {
      c.style.setProperty('--e', '1');
      for (let e = 0.95; c.scrollHeight > c.clientHeight + 1 && e >= 0.5; e -= 0.05) c.style.setProperty('--e', e.toFixed(2));
    };
    ajustar();
    const obs = new ResizeObserver(ajustar); obs.observe(c); for (const filho of c.children) obs.observe(filho); // filhos: o texto mudou de tamanho
    document.fonts?.ready.then(ajustar);
    return () => obs.disconnect();
  }, deps);
}

// V2.0: revelação em dois tempos, num story só (nasceu na abertura da Dupla).
// Suspense: preto, a pergunta gigante e as barras 3D girando. Revela sozinho depois de SUSPENSE_MS ou antes, com um toque
// (sem pausar o player, que segue o relógio dele). Revelação: o campo de cor sobe de baixo para cima, a pergunta sai por
// cima, as barras saltam como equalizador e assentam no desenho da logo; `revela(revelado)` desenha o que aparece depois.
export const SUSPENSE_MS = 2400;
export function Revelacao({ tipo, classe = '', faixa, i, ativo, capa, link, pergunta, deps, revela }) {
  const [revelado, setRevelado] = useState(false);
  const [alturas, setAlturas] = useState(LOGO.map(([h]) => h));
  useEffect(() => {
    if (!ativo || revelado) return undefined;
    const t = setTimeout(() => setRevelado(true), SUSPENSE_MS);
    return () => clearTimeout(t);
  }, [ativo, revelado]);
  useEffect(() => {
    if (!revelado || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let n = 0;
    const eq = setInterval(() => {
      if (++n > 4) { clearInterval(eq); setAlturas(LOGO.map(([h]) => h)); return; }
      setAlturas(LOGO.map(() => 20 + Math.random() * 80));
    }, 140);
    return () => clearInterval(eq);
  }, [revelado]);
  const titulo = useRef(null);
  useCaberCaixa(titulo, deps);
  return html`<${Slide} tipo=${tipo} classe=${`st-mundo mn-dois-tempos ${classe}${revelado ? ' mn-revelado' : ''}`} faixa=${faixa} i=${i} capa=${capa} link=${link}>
    <div class="mn-campo" aria-hidden="true"></div>
    <h2 ref=${titulo} class="mn-pergunta">${pergunta}</h2>
    <${Barras3D} alturas=${alturas} />
    <button type="button" class="mn-toque" onClick=${() => setRevelado(true)}><span>Toque para revelar</span></button>
    <div class="mn-revela" aria-live="polite">${revela(revelado)}</div>
  <//>`;
}

// Suspense curto entre stories (~3,6 s): pergunta gigante, barras 3D girando e toque para avançar.
export function Suspense({ tipo, pergunta, alturas, classe = '', i, deps }) {
  const titulo = useRef(null);
  useCaberCaixa(titulo, deps);
  return html`<${Slide} tipo=${tipo} classe=${`st-mundo mn-suspense ${classe}`} i=${i}>
    <h2 ref=${titulo} class="mn-suspense-pergunta">${pergunta}</h2>
    <${Barras3D} alturas=${alturas} />
    <p class="mn-suspense-dica" aria-hidden="true">Toque para ver</p>
  <//>`;
}

export const Icone = ({ id, classe = '' }) => html`<svg class=${`st-icone ${classe}`} viewBox="0 0 64 64" aria-hidden="true"><use href=${`icones/arquetipos.svg#${id}`} /></svg>`;

// Barras e palavras
export function Cabe({ classe = '', tag = 'div', style, texto, children }) {
  const caixa = useRef(null);
  const conteudo = texto ?? children;
  useCaberCaixa(caixa, [conteudo, classe, tag]);
  return html`<${tag} ref=${caixa} class=${`sv-cabe ${classe}`} style=${style}>${conteudo}<//>`;
}

export function Campo({ cor, classe = '', style, children }) {
  const fundo = cor ? { '--st-borda': cor, background: cor, ...style } : style;
  return html`<div class=${`sv-campo ${classe}`} style=${fundo} aria-hidden="true">${children}</div>`;
}

export function Rolo({ itens, classe = '', style }) {
  return html`<div class=${`sv-rolo ${classe}`} style=${style}><div>${itens.map((item) => html`<b>${item}</b>`)}</div></div>`;
}

let seq = 0;
export const novaInstancia = (prefixo = 'sv') => `${prefixo}-${++seq}`;
