// Slides novos do Wrapped ("Capa Viva" + "Liquid Glass"), desenhados a partir de `dados`.
import { createContext, html, useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact-htm';
import { ErasPiloto } from './piloto.js'; // piloto descartável
import { AVISO_ARQUETIPOS } from '../calculo.js';
import {
  ajustarCor, CORES_PADRAO, coresVivas, corReserva, dataBr, descobertasCurta, fmtNum, fmtPct, fraseConstancia, fraseRecorde,
  fraseRepeticao, fraseSequencia, habitoDestaque, hashNome, mesAno, NOTA_APROX, aprox, eras, VEREDITO_ERAS, duelo, assinaturaEras, cemiterio,
} from './logica.js';

// Capas que já chegaram (Map chave → { url, link }), ou null com as capas desligadas.
// Vêm do Spotify: pelas regras dele, a capa aparece nítida e inteira, sem blur nem texto por cima.
export const CapasCtx = createContext(null);
// Gêneros dos artistas pela IA (Map nome → gênero | null), ou null enquanto não chegam ou com a IA desligada.
export const GenerosCtx = createContext(null);
// Títulos das eras pela IA ({ assinatura, titulos }), ou null: sem eles, as eras ficam com o rótulo de sempre.
export const TitulosErasCtx = createContext(null);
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
      el.style.setProperty('--e', '1');
      for (let e = 0.95; (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && e >= 0.4; e -= 0.05) el.style.setProperty('--e', e.toFixed(2));
    };
    ajustar();
    document.fonts?.ready.then(ajustar);
    const obs = new ResizeObserver(ajustar); obs.observe(el);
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

// V2.0: abertura do Wrapped em dois tempos, sempre no preto de respiro: "<nome>, quantas horas de música tem a sua vida?"
// e, na revelação, as barras assentam e vêm o período, as horas gigantes e os dias.
export function Intro({ d, ativo, i }) {
  const dias = d.horas / 24, bloco = useRef(null);
  useCaberCaixa(bloco, [d]);
  return html`<${Revelacao} tipo="intro" classe="mn-intro" i=${i} ativo=${ativo} deps=${[d]}
    pergunta=${`${d.nome}, quantas horas de música tem a sua vida?`}
    revela=${(revelado) => html`<div ref=${bloco} class="mn-intro-bloco">
      <span class="mn-kicker">SyncUp Wrapped · vida toda no ${d.aproximado ? 'Last.fm' : 'Spotify'}</span>
      <p class="mn-intro-periodo">${mesAno(d.inicio)} → ${mesAno(d.fim)}</p>
      <p class="mn-intro-horas"><b>${aprox(d.aproximado)}<${Contador} valor=${d.horas} ativo=${ativo && revelado} /></b><span>horas de música</span></p>
      <p class="mn-intro-desc">Isso dá <strong>${fmtNum(dias, 1)} dias inteiros</strong> só de música, em ${fmtNum(d.dias_com_musica)} ${d.dias_com_musica === 1 ? 'dia' : 'dias'} com música.</p>
      ${d.aproximado && html`<p class="mn-nota">${NOTA_APROX}</p>`}
    </div>`} />`;
}

// V2.0: o artista da vida em dois tempos: "Quem mais tocou na sua vida?" no preto e, na revelação, o violeta sobe
// com a capa nítida, o nome, as horas em dourado e os fatos. (Substitui o suspense separado de antes.)
export function Artista({ d, ativo, i }) {
  const a = d.artista_vida, capa = useCapa(a, 'artista'), nome = useRef(null);
  useCaberCaixa(nome, [d]);
  return html`<${Revelacao} tipo="artista" classe="mn-artista" faixa="alta" i=${i} ativo=${ativo} capa=${capa?.url} link=${capa?.link}
    deps=${[]} pergunta="Quem mais tocou na sua vida?"
    revela=${(revelado) => html`<div class="mn-artista-bloco">
      <span class="mn-kicker">O artista da sua vida</span>
      <div class="mn-artista-linha"><${Capa} item=${a} tipo="artista" classe="mn-artista-capa" /><h3 ref=${nome} class="mn-artista-nome">${a.nome}</h3></div>
      <p class="mn-artista-horas"><b>${aprox(d.aproximado)}<${Contador} valor=${a.horas} ativo=${ativo && revelado} /></b><span>horas juntos</span></p>
      <dl class="mn-artista-fatos">
        <div><dt>plays</dt><dd>${fmtNum(a.plays)}</dd></div>
        <div><dt>de tudo</dt><dd>${fmtPct(d.participacao_artista_vida)}</dd></div>
        <div><dt>desde</dt><dd>${mesAno(d.descoberta_artista_vida)}</dd></div>
      </dl>
    </div>`} />`;
}

export const Kicker = ({ i = 0, children }) => html`<${Entra} i=${i} tag="span" classe="st-kicker">${children}<//>`;
const hora = (iso) => iso.slice(11, 16);

// V2.0: a primeira música do histórico, capa grande nítida e a data num fio de encarte.
export function Primeira({ d, i }) {
  const m = d.primeira_musica, capa = useCapa(m, 'faixa'), nome = useRef(null);
  useCaberCaixa(nome, [d]);
  return html`<${Slide} tipo="primeira" classe="st-mundo" i=${i} capa=${capa?.url} link=${capa?.link}>
    <span class="mn-kicker">Lá no começo</span>
    <h3 class="mn-titulo">Tudo começou com</h3>
    <${Capa} item=${m} tipo="faixa" classe="mn-primeira-capa" />
    <h2 ref=${nome} class="mn-primeira-nome">${m.nome}</h2>
    <p class="mn-primeira-artista">${m.artista}</p>
    <p class="mn-fio">em ${dataBr(d.primeira_data)}, às ${hora(d.primeira_data)}</p>
  <//>`;
}

// V2.4 (ideia do Smoothie Slider): o top 5 de artistas passa um por um, do 5º ao 1º, com o nome gigante atrás da foto
// e o campo trocando de cor; o 1º fica. A lista de texto embaixo continua (é o que o leitor de tela lê).
export function TopArtistas({ d, i }) {
  const top = d.top_artistas.slice(0, 5), capa = top.map((a) => useCapa(a, 'artista')?.url).find(doSpotify);
  const ordem = [...top].reverse(); // do 5º ao 1º: o 1º chega por último e fica
  return html`<${Slide} tipo="top_artistas" classe="st-mundo mn-desfile-top" i=${i} capa=${capa}>
    <span class="mn-kicker">Seu top 5 de todos os tempos</span>
    <h3 class="mn-titulo-xl">Artistas</h3>
    <div class="mn-desfile" aria-hidden="true">${ordem.map((a, k) => html`
      <div class=${`mn-desfile-item${k === ordem.length - 1 ? ' fica' : ''}`} style=${{ '--k': k, '--c': `var(--logo-${((top.length - 1 - k) % 4) + 1})` }}>
        <span class="mn-desfile-nome">${a.nome}</span>
        <${Capa} item=${a} tipo="artista" classe="mn-desfile-foto" />
        <span class="mn-desfile-pos">${top.length - k}º</span>
      </div>`)}</div>
    <ol class="mn-desfile-lista">${top.map((a, k) => html`<li style=${{ '--k': k }}><span class="mn-rank-num">0${k + 1}</span><b>${a.nome}</b><em>${aprox(d.aproximado)}${fmtNum(a.horas)} h</em></li>`)}</ol>
  <//>`;
}

// V2.4 (ideia do Record Wall, no estilo do SyncUp): as capas chegam correndo, a nº 1 fica grande e o vinil sai de trás
// dela e gira enquanto o story toca; embaixo, a estante com as lombadas nas cores da logo e as outras quatro capas.
const LOMBADAS = [62, 80, 70, 88, 58, 76, 92, 66];
export function TopMusicas({ d, i }) {
  const top = d.top_musicas.slice(0, 5), capa = top.map((m) => useCapa(m, 'faixa')?.url).find(doSpotify);
  const [um, ...resto] = top, rotulo = useCapa(um, 'faixa')?.url;
  return html`<${Slide} tipo="top_musicas" classe="st-mundo mn-discos" i=${i} capa=${capa}>
    <span class="mn-kicker">As que mais tocaram</span>
    <h3 class="mn-titulo-xl">Músicas</h3>
    <div class="mn-disco-um" aria-hidden="true">
      <span class="mn-vinil" style=${rotulo ? { '--rotulo': `url("${rotulo}")` } : undefined}></span>
      <${Capa} item=${um} tipo="faixa" classe="mn-disco-capa" />
    </div>
    <ol class="mn-discos-lista">${top.map((m, k) => html`
      <li style=${{ '--k': k }}><span class="mn-rank-num">0${k + 1}</span><span class="mn-disco-meta"><b>${m.nome}</b><small>${m.artista}</small></span><em>${fmtNum(m.plays)}×</em></li>`)}</ol>
    <div class="mn-estante" aria-hidden="true">
      ${LOMBADAS.map((h, k) => html`<i class="mn-lombada" style=${{ '--h': h, '--k': k, '--c': `var(--logo-${(k % 4) + 1})` }}></i>`)}
      ${resto.map((m, k) => html`<span class="mn-estante-capa" style=${{ '--k': k }}><${Capa} item=${m} tipo="faixa" /></span>`)}
    </div>
  <//>`;
}

// V2.0: ano a ano em pílulas 3D na cor das barras da logo; o ano de pico aceso, os outros mais apagados.
export function Anos({ d, i }) {
  const maior = Math.max(...d.anos.map((a) => a.horas)) || 1;
  const topo = d.anos.reduce((a, b) => (b.horas > a.horas ? b : a));
  return html`<${Slide} tipo="anos" classe="st-mundo" i=${i}>
    <span class="mn-kicker">Ano a ano</span>
    <h3 class="mn-titulo"><span class="mn-num">${topo.ano}</span> foi o seu ano mais musical</h3>
    <ol class="mn-anos">${d.anos.map((a, k) => html`
      <li class=${`mn-ano${a.ano === topo.ano ? ' mn-pico' : ''}`} style=${{ '--k': k, '--c': `var(--logo-${(k % 4) + 1})` }}>
        <span class="mn-ano-num">${a.ano}</span>
        <span class="mn-rank-meta"><small>${a.top_artistas[0]?.nome || '—'}</small>
          <span class="mn-rank-trilho"><i style=${{ '--valor': (a.horas / maior).toFixed(4) }}></i></span></span>
        <em>${aprox(d.aproximado)}${fmtNum(a.horas)} h</em>
      </li>`)}</ol>
    <p class="mn-nota">Barra: horas no ano · nome: artista nº 1 daquele ano.</p>
  <//>`;
}


// Duelo: o último ano completo contra o anterior, quesito a quesito (vence: 1 o ano novo, -1 o antigo, 0 empate).
const QUESITOS = { horas: 'Horas ouvindo', novos: 'Artistas novos' };
export function Duelo({ d, i }) {
  const { antes, agora, rodadas, variacao, placar: [novo, velho] } = duelo(d);
  const veredito = novo === velho ? `Empate: ${novo} a ${velho}` : `Você de ${novo > velho ? agora.ano : antes.ano} venceu por ${Math.max(novo, velho)} a ${Math.min(novo, velho)}`;
  const celula = (v, ganhou) => html`<b class=${ganhou ? 'mn-duelo-vence' : ''}>${fmtNum(v)}</b>`;
  return html`<${Slide} tipo="duelo" classe="st-mundo" i=${i}>
    <span class="mn-kicker">Duelo</span>
    <h3 class="mn-titulo">Você de <span class="mn-num">${agora.ano}</span> contra você de <span class="mn-num">${antes.ano}</span></h3>
    <div class="mn-duelo">
      <span></span><small>${antes.ano}</small><small>${agora.ano}</small>
      ${rodadas.map((r) => html`<span>${QUESITOS[r.quesito]}</span>${celula(r.antes, r.vence < 0)}${celula(r.agora, r.vence > 0)}`)}
      <span>Música nº 1</span><em>${antes.top_musica?.nome || '—'}</em><em>${agora.top_musica?.nome || '—'}</em>
    </div>
    ${variacao !== null && html`<p class="mn-texto">${variacao >= 0 ? `+${variacao}%` : `${variacao}%`} de horas de um ano para o outro.</p>`}
    <p class="mn-frase-forte">${veredito}</p>
  <//>`;
}

// Cemitério de obsessões: até 3 lápides, cada uma com o pico e desde quando o artista está fora do top 10.
export function Cemiterio({ d, i }) {
  const mortos = cemiterio(d), um = mortos.length === 1;
  return html`<${Slide} tipo="cemiterio" classe="st-mundo" i=${i}>
    <span class="mn-kicker">Cemitério de obsessões</span>
    <h3 class="mn-titulo">${um ? 'Já tocou sem parar.' : 'Já tocaram sem parar.'} <span class="mn-num">${um ? 'Hoje descansa em paz.' : 'Hoje descansam em paz.'}</span></h3>
    <ol class="mn-lapides">${mortos.map((m) => html`
      <li class="mn-lapide">
        <${Capa} item=${m} tipo="artista" classe="mn-lapide-capa" />
        <span class="mn-lapide-texto"><b>${m.nome}</b>
          <small>Pico em ${m.pico.ano} · ${fmtNum(m.pico.plays)} plays</small>
          <small>Fora do top 10 desde ${m.desde}</small></span>
      </li>`)}</ol>
  <//>`;
}
// V2.0: o total de artistas em número gigante e as descobertas por ano em colunas-pílula 3D.
export function Descobertas({ d, ativo, i }) {
  const varios = d.anos.length > 1;
  const curioso = d.anos.reduce((a, b) => (b.novos_artistas > a.novos_artistas ? b : a));
  const maior = Math.max(...d.anos.map((a) => a.novos_artistas)) || 1;
  const curta = descobertasCurta(d.medidas.descobertas || 0);
  return html`<${Slide} tipo="descobertas" classe="st-mundo" i=${i}>
    <span class="mn-kicker">Descobertas</span>
    <p class="mn-mega-bloco"><b class="mn-mega"><${Contador} valor=${d.quantidade_artistas} ativo=${ativo} /></b><span>artistas diferentes</span></p>
    ${varios ? html`
      <p class="mn-texto">Seu ano mais curioso foi <strong>${curioso.ano}</strong>, com ${fmtNum(curioso.novos_artistas)} artistas novos.</p>
      <div class="mn-desc-colunas">${d.anos.map((a, k) => html`<div class=${a.ano === curioso.ano ? 'mn-pico' : ''} style=${{ '--k': k, '--c': `var(--logo-${(k % 4) + 1})` }}>
        <em>${fmtNum(a.novos_artistas)}</em><span class="mn-coluna"><i class="mn-pilula" style=${{ '--valor': (a.novos_artistas / maior).toFixed(4) }}><${Camadas} n=${6} /></i></span><small>${String(a.ano).slice(2)}</small></div>`)}</div>` : html`
      <p class="mn-texto">1 artista novo a cada <strong>${fmtNum(curta.n)} plays</strong>.</p>
      <p class="mn-frase-forte">${curta.frase}</p>`}
  <//>`;
}

// V2.0: o dia recorde em dois tempos: "Qual foi o seu dia mais musical?" no preto e, na revelação, o vinho sobe
// com a data, as horas em rosa e a música repetida num fio de encarte.
export function Recorde({ d, ativo, i }) {
  const r = d.repeticao_dia, capa = useCapa(r, 'faixa'), bloco = useRef(null);
  useCaberCaixa(bloco, [d]);
  return html`<${Revelacao} tipo="recorde" classe="mn-recorde" faixa="boa" i=${i} ativo=${ativo} capa=${capa?.url} link=${capa?.link}
    deps=${[]} pergunta="Qual foi o seu dia mais musical?"
    revela=${(revelado) => html`<div ref=${bloco} class="mn-recorde-bloco">
      <span class="mn-kicker">O dia mais musical</span>
      <h3 class="mn-titulo">${dataBr(d.dia_recorde)}</h3>
      <p class="mn-mega-bloco"><b class="mn-mega">${aprox(d.aproximado)}<${Contador} valor=${d.horas_dia_recorde} casas=${1} ativo=${ativo && revelado} /></b><span>horas em um único dia</span></p>
      <p class="mn-frase-forte">${fraseRecorde(d.horas_dia_recorde)}</p>
      ${d.artista_dia_recorde && html`<p class="mn-texto">Quem mais tocou: <strong>${d.artista_dia_recorde}</strong>.</p>`}
      <div class="mn-fio mn-repeticao">
        <${Capa} item=${r} tipo="faixa" classe="mn-repeticao-capa" />
        <p>Em ${dataBr(d.data_repeticao_dia)}, <strong>${r.nome}</strong> (${r.artista}) tocou <strong>${fmtNum(r.plays)} vezes</strong>. ${fraseRepeticao(r.plays)}</p>
      </div>
    </div>`} />`;
}

// Relógio de 24 h: uma barra radial por hora, o pico em destaque.
function Relogio({ plays, pico }) {
  const maior = Math.max(...plays) || 1;
  const ponto = (h, r) => { const a = (h / 24) * 2 * Math.PI - Math.PI / 2; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; };
  return html`<svg class="st-relogio" viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="34" class="st-relogio-centro" />
    ${plays.map((v, h) => {
      const [x1, y1] = ponto(h, 40), [x2, y2] = ponto(h, 40 + 50 * (v / maior));
      return html`<line class=${h === pico ? 'pico' : ''} style=${{ '--i': h }} x1=${x1} y1=${y1} x2=${x2} y2=${y2} />`;
    })}
    ${[0, 6, 12, 18].map((h) => { const [x, y] = ponto(h, 98); return html`<text x=${x} y=${y + 3}>${h}h</text>`; })}
    <text x="100" y="105" class="st-relogio-pico">${pico}h</text>
  </svg>`;
}

// V2.0: o relógio de 24 h no preto de respiro; os períodos do dia viram fatos de encarte.
export function RelogioSlide({ d, i }) {
  return html`<${Slide} tipo="relogio" classe="st-mundo" i=${i}>
    <span class="mn-kicker">Seu relógio musical</span>
    <h3 class="mn-titulo">Seu horário de pico: <span class="mn-num">${d.pico_hora}h</span></h3>
    <div class="st-relogio-caixa"><${Relogio} plays=${d.plays_por_hora} pico=${d.pico_hora} /></div>
    <dl class="mn-periodos">${Object.entries(d.periodos).map(([k, v]) => html`<div><dt>${k}</dt><dd>${fmtPct(v)}</dd></div>`)}</dl>
    <p class="mn-nota">Dia favorito: ${d.dia_semana_favorito} · fuso ${d.fuso_horario}</p>
  <//>`;
}

export const Icone = ({ id, classe = '' }) => html`<svg class=${`st-icone ${classe}`} viewBox="0 0 64 64" aria-hidden="true"><use href=${`icones/arquetipos.svg#${id}`} /></svg>`;

// V2.0: a maior sequência em número gigante e a constância numa pílula 3D que enche.
export function Maratona({ d, ativo, i }) {
  const fracao = d.dias_com_musica / Math.max(d.dias_periodo, 1);
  return html`<${Slide} tipo="maratona" classe="st-mundo" i=${i}>
    <span class="mn-kicker">Constância</span>
    <p class="mn-mega-bloco"><b class="mn-mega"><${Contador} valor=${d.sequencia} ativo=${ativo} /></b><span>dias seguidos ouvindo música</span></p>
    <p class="mn-frase-forte">${fraseSequencia(d.sequencia)}</p>
    <p class="mn-fio">De ${dataBr(d.inicio_sequencia)} a ${dataBr(d.fim_sequencia)}</p>
    <div class="mn-constancia">
      <span class="mn-rank-trilho"><i style=${{ '--valor': fracao.toFixed(4), '--c': 'var(--verde)' }}></i></span>
      <p class="mn-texto">Música em <strong>${fmtNum(d.dias_com_musica)}</strong> dos ${fmtNum(d.dias_periodo)} dias (${fmtPct(fracao)}). ${fraseConstancia(fracao)}</p>
    </div>
  <//>`;
}

// V2.0 (pele nova) · Story 11: anos clicáveis. A faixa é data-interativo (o player não trata como navegação);
// abrir um ano pausa o story (motivo "interacao") até "continuar", Esc ou trocar de slide.
export function Fiel({ d, ativo, i, controle }) {
  const [aberto, setAberto] = useState(null);
  const chips = useRef([]);
  const fechar = () => { setAberto(null); controle.retomar('interacao'); };
  const abrir = (ano) => { setAberto(ano); controle.pausar('interacao'); };
  useEffect(() => { if (!ativo && aberto !== null) fechar(); }, [ativo]);
  const tecla = (e, k) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (passo) { e.preventDefault(); chips.current[(k + passo + d.anos.length) % d.anos.length]?.focus(); }
    if (e.key === 'Escape' && aberto !== null) { e.preventDefault(); fechar(); }
  };
  const ano = d.anos.find((a) => a.ano === aberto);
  const capa = useCapa(d.fiel, 'artista'), nome = useRef(null);
  useCaberCaixa(nome, [d]);
  return html`<${Slide} tipo="fiel" classe="st-mundo" i=${i} capa=${capa?.url} link=${capa?.link}>
    <span class="mn-kicker">Fidelidade</span>
    <h3 class="mn-titulo">Presença mais constante no seu top 5</h3>
    <div class="mn-fiel-cabeca">
      <${Capa} item=${d.fiel} tipo="artista" classe="mn-fiel-capa" />
      <h2 ref=${nome} class="mn-fiel-nome">${d.fiel.nome}</h2>
    </div>
    <p class="mn-texto">Esteve no seu top 5 anual em <strong>${d.anos_fiel} de ${d.anos.length} ano${d.anos.length === 1 ? '' : 's'}</strong>.</p>
    <div class="st-anos-chips mn-chips">
      <div data-interativo role="group" aria-label="Anos: toque para ver o top daquele ano">
        ${d.anos.map((a, k) => html`<button type="button" ref=${(el) => (chips.current[k] = el)}
          class=${`mn-chip${d.fiel_anos.includes(a.ano) ? ' on' : ''}`} aria-pressed=${aberto === a.ano}
          onClick=${() => (aberto === a.ano ? fechar() : abrir(a.ano))} onKeyDown=${(e) => tecla(e, k)}>${a.ano}${d.fiel_anos.includes(a.ano)
            && html`<span aria-hidden="true"> ★</span><span class="sr-only">, no top 5</span>`}</button>`)}
      </div>
    </div>
    <div class="st-painel-ano" aria-live="polite">${ano && html`
      <div class="mn-painel" data-interativo>
        <b>${ano.ano}</b> · ${aprox(d.aproximado)}${fmtNum(ano.horas)} h
        <ol>${ano.top_artistas.map((a) => html`<li>${a.nome}</li>`)}</ol>
        <button type="button" class="st-continuar" onClick=${fechar}>Continuar ▸</button>
      </div>`}</div>
  <//>`;
}

// Anel de proporção (SVG): 0–1 → traço.
const Anel = ({ valor, rotulo, destaque }) => html`<div class=${`st-anel${destaque ? ' destaque' : ''}`}>
  <svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" pathLength="1" class="fundo" /><circle cx="22" cy="22" r="18" pathLength="1" style=${{ '--valor': valor }} class="valor" /></svg>
  <b>${fmtPct(valor)}</b><span>${rotulo}</span></div>`;

// V2.0: a frase do hábito mais marcante em verde e os anéis de proporção sem vidro.
export function Habitos({ d, i }) {
  const h = d.habitos, destaque = habitoDestaque(h);
  const aneis = [['aleatorio', 'no aleatório'], ['pulos', 'faixas puladas'], ['fim_natural', 'ouvidas até o fim'], ['offline', 'offline']].filter(([k]) => h[k] != null);
  const palco = d.plataformas[0];
  return html`<${Slide} tipo="habitos" classe="st-mundo" i=${i}>
    <span class="mn-kicker">Seus hábitos</span>
    <h3 class="mn-titulo">Como você ouve</h3>
    <p class="mn-frase-forte">${destaque.frase}</p>
    <div class="st-aneis mn-aneis">${aneis.map(([k, rotulo], n) => html`<div style=${{ '--k': n }}><${Anel} valor=${h[k]} rotulo=${rotulo} destaque=${k === destaque.chave} /></div>`)}</div>
    ${palco && html`<p class="mn-fio">Seu palco principal: <strong>${palco[0]}</strong> (${fmtPct(palco[1])})</p>`}
  <//>`;
}

// Mesmo texto de arquetipos.AVISO_ARQUETIPOS.

// V2.0: o arquétipo em dois tempos: "Que tipo de ouvinte você é?" no preto e, na revelação, o cobre sobe com o ícone
// desenhado em creme, o nome gigante, a explicação e os chips. (Substitui o suspense separado de antes.)
export function Arquetipo({ d, ativo, i }) {
  const a = d.arquetipos, p = a.principal, bloco = useRef(null), linha = useFixo(useContext(FraseCtx), ativo);
  const quase = a.quase.filter((q) => q.chave !== 'explorador');
  useCaberCaixa(bloco, [d, linha]);
  return html`<${Revelacao} tipo="arquetipo" classe="mn-arquetipo" faixa="media" i=${i} ativo=${ativo}
    deps=${[linha]} pergunta="Que tipo de ouvinte você é?"
    revela=${() => html`<div ref=${bloco} class="mn-arquetipo-bloco">
      <span class="mn-kicker">Seu arquétipo de escuta</span>
      <div class="mn-arquetipo-linha">
        <div class="mn-arquetipo-icone"><${Icone} id=${p.chave} classe="desenha grande" /><span class="sr-only">${p.icone}</span></div>
        <h3 class="mn-arquetipo-nome">${p.nome}</h3>
      </div>
      <p class="mn-texto">${p.explicacao}</p>
      ${linha && html`<p class="mn-arquetipo-ia">${linha}</p>`}
      <div class="mn-chips-linha">
        ${a.secundarios.map((s) => html`<span class="mn-chip on"><${Icone} id=${s.chave} classe="mini" /> ${s.nome}</span>`)}
        ${quase.map((q) => html`<span class="mn-chip">quase ${q.nome} · ${q.limiar < 1 ? fmtPct(q.valor) : fmtNum(q.valor)}</span>`)}
      </div>
      <p class="mn-nota">${AVISO_ARQUETIPOS}</p>
    </div>`} />`;
}

// Eras do gosto em dois tempos: "Seu gosto mudou?" no preto e, na revelação, o veredito e a linha do tempo das eras.
// Os gêneros chegam da IA depois: enquanto o story está na tela ele não troca (fica com o que tinha ao abrir).
const FAIXA_VEREDITO = { fiel: 'baixa', mudou: 'alta', camaleao: 'alta' };
const periodo = (e) => (e.de === e.ate ? String(e.de) : `${e.de}–${String(e.ate).slice(2)}`);
export function Eras({ d, ativo, i }) {
  const generos = useFixo(useContext(GenerosCtx), ativo);
  const { lista, veredito } = eras(d.anos, generos || undefined);
  const t = useFixo(useContext(TitulosErasCtx), ativo);
  const titulos = t && t.assinatura === assinaturaEras(lista) ? t.titulos : [];
  const v = VEREDITO_ERAS[veredito], bloco = useRef(null);
  useCaberCaixa(bloco, [d, lista.length, titulos]);
  return html`<${Revelacao} tipo="eras" classe="mn-eras-slide" faixa=${FAIXA_VEREDITO[veredito]} i=${i} ativo=${ativo}
    deps=${[]} pergunta="Seu gosto mudou?"
    revela=${() => html`<div ref=${bloco} class="mn-eras-bloco">
      <span class="mn-kicker">Suas eras</span>
      <h3 class="mn-titulo">${v.titulo}</h3>
      <p class="mn-frase-forte">${v.frase(lista)}</p>
      ${lista.length > 1 && html`<ol class="mn-eras">${lista.map((e, k) => html`
        <li class="mn-era" style=${{ '--k': k, '--c': `var(--logo-${(k % 4) + 1})` }}>
          <span class="mn-era-anos">${periodo(e)}</span>
          ${titulos[k] ? html`<span class="mn-era-nome"><b>${titulos[k]}</b><small class="mn-era-linha">${[e.rotulo, e.artistas[0]].filter(Boolean).join(' · ')}</small></span>` : html`
            <span class="mn-era-nome"><b>${e.tipo === 'genero' ? e.rotulo : `a era ${e.rotulo}`}</b>${e.artistas.length ? html`<small>${e.artistas.join(' · ')}</small>` : ''}</span>`}
        </li>`)}</ol>`}
      ${lista.some((e) => e.tipo === 'genero') && html`<p class="mn-nota">${titulos.some(Boolean) ? "Gêneros e títulos" : "Gêneros"} estimados por IA a partir dos seus artistas mais ouvidos.</p>`}
    </div>`} />`;
}

// Tamanho da fonte (cqw) pelo comprimento do texto: até `folga` caracteres usa o máximo; depois encolhe até o mínimo.
// O texto ainda quebra a linha se precisar (nunca é cortado).
const tamanho = (texto, max, min, folga) => `${Math.max(min, Math.min(max, (max * folga) / Math.max(folga, [...texto].length)))}cqw`;

// Último story = o pôster que vai para o Instagram: termina com o convite para comparar no SyncUp.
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

// V2.0: o último story é a "Capa do disco" do Wrapped (as peças do pôster da Dupla, campo violeta com dourado):
// nome, horas gigantes e, no encarte, o artista da vida e as 5 mais tocadas.
export function Resumo({ d, ativo, i }) {
  const p = d.arquetipos.principal, a = d.artista_vida, top = d.top_musicas.slice(0, 5), capa = useCapa(a, 'artista');
  const medida = useRef(null);
  useCaber(medida, [d]);
  return html`<${Slide} tipo="resumo" classe="st-mundo s-poster" faixa="alta" i=${i} capa=${capa?.url} link=${capa?.link}>
    <span ref=${medida} hidden></span>
    <${Entra} i=${0} tag="p" classe="mn-poster-topo"><b>SyncUp</b> · ${mesAno(d.inicio)} → ${mesAno(d.fim)}<//>
    <${Entra} i=${1} classe="mn-poster-capa">
      <${Barras3D} alturas=${LOGO.map(([h]) => h)} />
      <h2 class="mn-poster-nomes">${d.nome}</h2>
      <p class="mn-poster-pct mn-resumo-horas">${aprox(d.aproximado)}<${Contador} valor=${d.horas} ativo=${ativo} /></p>
      <p class="mn-poster-frase"><mark>horas de música</mark> <span>${fmtNum(d.horas / 24)} dias inteiros só de música</span></p>
    <//>
    <${Entra} i=${2} classe="mn-poster-encarte">
      <div class="mn-resumo-artista">
        <${Capa} item=${a} tipo="artista" classe="mn-resumo-capa" />
        <div><span class="mn-poster-kicker">Artista da vida</span><b>${a.nome}</b><small>${fmtNum(a.plays)} plays</small></div>
      </div>
      <ol class="mn-poster-faixas">${top.map((m, k) => html`<li><span class="mn-faixa-num">0${k + 1}</span><b>${m.nome}</b><em>${m.artista}</em></li>`)}</ol>
      <p class="mn-resumo-fatos"><${Icone} id=${p.chave} classe="mini" /> ${p.nome} · pico às <b>${d.pico_hora}h</b></p>
    <//>
    <${Entra} i=${3} tag="p" classe="mn-poster-pe">Compare a sua sintonia comigo · <b>hazykiuu.github.io/SyncUp</b><//>
  <//>`;
}

// Só com as capas ligadas: as 9 mais tocadas como uma capa de playlist.
// V2.0: mosaico das 9 mais tocadas, capas nítidas sem moldura de vidro.
// V2.4 (ideia do Card Story): as capas entram girando num anel 3D e pousam no mosaico de sempre.
// --dx/--dy: de cada célula do mosaico (4 colunas, a 1ª ocupando 2×2) até o centro dele, em células.
const CELULAS = [[-1, -0.5], [0.5, -1], [1.5, -1], [0.5, 0], [1.5, 0], [-1.5, 1], [-0.5, 1], [0.5, 1], [1.5, 1]];
export function Trilha({ d, i }) {
  const musicas = d.top_musicas.slice(0, 9), capa = musicas.map((m) => useCapa(m, 'faixa')?.url).find(doSpotify);
  const passo = 360 / musicas.length;
  return html`<${Slide} tipo="trilha" classe="st-mundo mn-trilha" i=${i} capa=${capa}>
    <span class="mn-kicker">Sua trilha</span>
    <h3 class="mn-titulo">As 9 que mais tocaram na sua vida</h3>
    <div class="st-mosaico mn-mosaico">${musicas.map((m, k) => html`<span class=${`mn-anel-capa${k ? '' : ' n1'}`}
      style=${{ '--a': `${k * passo}deg`, '--dx': CELULAS[k][0], '--dy': CELULAS[k][1], '--k': k }}><${Capa} item=${m} tipo="faixa" classe=${k ? '' : 'n1'} /></span>`)}</div>
    <p class="mn-fio">A mais ouvida: <strong>${musicas[0].nome}</strong> · ${musicas[0].artista} · ${fmtNum(musicas[0].plays)} plays</p>
    <ol class="st-trilha-lista">${musicas.slice(1).map((m, k) => html`<li><span>${k + 2}</span><b>${m.nome}</b><small>${m.artista}</small></li>`)}</ol>
  <//>`;
}

export const NOVOS = {
  intro: Intro, primeira: Primeira, artista: Artista, top_artistas: TopArtistas, top_musicas: TopMusicas, trilha: Trilha,
  anos: Anos, eras: ErasPiloto, duelo: Duelo, cemiterio: Cemiterio, descobertas: Descobertas, recorde: Recorde, relogio: RelogioSlide, maratona: Maratona,
  fiel: Fiel, habitos: Habitos, arquetipo: Arquetipo, resumo: Resumo,
};
