// Resultado da Dupla: os stories no topo (dados de `r.dupla`) e os detalhes em abas embaixo.
// Nas abas, o HTML ainda vem pronto do núcleo (textos externos já escapados lá).
import { html, useEffect, useMemo, useRef, useState } from 'preact-htm';
import { criarBuscador } from './capas.js';
import { chegar, chegarPouco } from './chegada.js';
import { ligarCorrida } from './corrida.js';
import { pedidosCapasDupla } from './dupla.js';
import { GraficosDupla } from './graficos.js';
import { avisoPoster, compartilhar, desenharPosterDupla } from './poster.js';
import { ICONE, SomStories } from './som.js';
import { SLIDES_DUPLA } from './stories/dupla.js';
import { tiposDaDupla } from './stories/logica.js';
import { Player } from './stories/player.js';
import { Dock } from './stories/dock.js';
import { SalvarStory } from './stories/foto.js';
import { Palco } from './stories/palco.js';
import { capaLocal, CapasCtx, chaveCapa, FraseCtx } from './stories/slides.js';
import { iaDoApp } from './ia.js';
import { fatosDupla } from './stories/logica.js';

// Capas e som da Dupla respeitam o checkbox "Capas e som"; o "Ver um exemplo" usa capas locais sem rede.
const NOTA_DUPLA = 'Para as capas e o som, o SyncUp envia códigos das músicas para o Spotify, nomes dos artistas dos stories para o MusicBrainz e para a Apple (iTunes) e nomes das músicas para a Apple, além do seu endereço IP. Para a frase final, o nível, a %, quantos artistas em comum (até 3 nomes) e os minutos ouvindo juntos vão para a IA do Google (Gemini), por um servidor do SyncUp que não guarda nada, sem os nomes de vocês. Os históricos e os nomes de vocês não saem do aparelho. Capas e fotos: Spotify · Trechos: iTunes.';
const LASTFM = 'lastfm:';
let buscador = null;

// `liga(el)` roda depois de montar e devolve a limpeza (a corrida para ao sair da aba ou trocar de resultado).
function Html({ conteudo, classe = '', liga }) {
  const el = useRef(null);
  useEffect(() => liga?.(el.current), [conteudo]);
  return html`<div ref=${el} class=${`nucleo ${classe}`} dangerouslySetInnerHTML=${{ __html: conteudo }} />`;
}

// Link vira "Abrir" (a URL inteira alargava a tabela); `transposta` põe uma pessoa por coluna (Diagnóstico).
const celula = (v) => (typeof v === 'string' && /^https:\/\//.test(v) ? html`<a href=${v} target="_blank" rel="noopener">Abrir</a>` : v);
function Tabela({ titulo, tabela, transposta = false }) {
  if (!tabela || !tabela.linhas.length) return null;
  if (transposta) tabela = { colunas: [tabela.colunas[0], ...tabela.linhas.map((l) => l[0])], linhas: tabela.colunas.slice(1).map((c, k) => [c, ...tabela.linhas.map((l) => l[k + 1])]) };
  return html`
    <div class=${`tabela-rolagem superficie${transposta ? ' transposta' : ''}`} role="region" aria-label=${titulo} tabindex="0">
      <table><caption>${titulo}</caption>
        <thead><tr>${tabela.colunas.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
        <tbody>${tabela.linhas.map((l) => html`<tr>${l.map((v) => html`<td>${celula(v)}</td>`)}</tr>`)}</tbody>
      </table>
    </div>`;
}

// Nomes como etiquetas: as 12 primeiras à vista, o resto atrás de "ver mais".
const VISIVEIS = 12;
function Lista({ titulo, itens, vazio }) {
  const etiquetas = (nomes) => html`<ul class="dp-etiquetas">${nomes.map((n) => html`<li>${n}</li>`)}</ul>`;
  return html`<div class="conexao superficie"><h3>${titulo}</h3>
    ${itens.length ? etiquetas(itens.slice(0, VISIVEIS)) : html`<p class="nota">${vazio}</p>`}
    ${itens.length > VISIVEIS && html`<details class="dp-mais"><summary>Ver mais ${itens.length - VISIVEIS}</summary>${etiquetas(itens.slice(VISIVEIS))}</details>`}
  </div>`;
}

// Rankings: no celular, uma pessoa por vez (eram 4 listas empilhadas); no computador, lado a lado.
function Rankings({ nomes, listas }) {
  const [quem, setQuem] = useState(0);
  return html`<div class="dp-ranks" data-quem=${quem}>
    <div class="dp-alternador" role="group" aria-label="De quem são os rankings">
      ${nomes.map((n, i) => html`<button type="button" class=${i ? 'b' : 'a'} aria-pressed=${quem === i} onClick=${() => setQuem(i)}>${n}</button>`)}
    </div>
    <div class="grade-2">${listas.map((l, i) => html`<${Html} conteudo=${l.replace('class="su-tracklist-card"', 'class="su-tracklist-card superficie"')} classe=${`dp-lado-${i % 2}`} />`)}</div>
  </div>`;
}

// As 4 medidas da comparação, cada uma com o que mede em uma frase (o jargão fica aqui, não nos stories).
const MEDIDAS = [
  ['cosseno', 'Escuta em comum', 'Cosseno', 'Compara quanto cada um ouviu de cada artista, com a ponderação das opções. É o número da abertura dos stories.'],
  ['jaccard', 'Artistas em comum', 'Jaccard', 'Dos artistas com plays de 30 s ou mais no período comparado, quantos os dois ouviram.'],
  ['rbo_top50', 'Favoritos em comum', 'RBO do top 50', 'Compara os rankings dos 50 artistas mais ouvidos de cada um: pesa mais o topo do ranking.'],
  ['ruzicka', 'Contagens em comum', 'Ruzicka', 'Como o de artistas em comum, mas pesando pelos plays, com a ponderação das opções. Quem tem muito mais volume de escuta puxa o número para baixo.'],
];
function Medidas({ metricas }) {
  return html`<dl class="dp-medidas">${MEDIDAS.map(([chave, titulo, tecnico, frase]) => html`
    <div class="superficie"><dt>${titulo} <small>${tecnico}</small></dt>
      <dd><b>${(metricas[chave] * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</b><span>${frase}</span></dd></div>`)}</dl>`;
}

// Ações embaixo dos stories: pôster em PNG (Canvas, no aparelho), playlist em CSV e "ver de novo".
function Acoes({ d, csv, lista, aoRepetir, alvo }) {
  const [ocupado, setOcupado] = useState('');
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');
  const fazer = async (qual, tarefa) => {
    setOcupado(qual); setAviso(''); setErro('');
    try { await tarefa(); } catch (e) { setErro(e.message); } finally { setOcupado(''); }
  };
  const poster = () => fazer('poster', async () => {
    const inicio = performance.now();
    const blob = await desenharPosterDupla(d);
    const ms = performance.now() - inicio;
    const como = await compartilhar(blob, 'syncup-dupla.png', 'Nossa sintonia no SyncUp');
    setAviso(avisoPoster(como, ms, 'syncup-dupla.png'));
  });
  // A playlist comum inteira vem pronta do Worker (dupla.csvPlaylist): só vira arquivo para baixar.
  const playlist = () => fazer('playlist', async () => {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: 'SyncUp_playlist.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const copiar = () => fazer('copiar', async () => {
    try { await navigator.clipboard.writeText(lista); setAviso('Playlist copiada. É só colar na conversa.'); }
    catch { setErro('o navegador não deixou copiar. Use a playlist em CSV.'); }
  });
  return html`
    <div class="compartilhar"><div class="acoes">
      <button type="button" class="btn btn-verde" onClick=${poster} disabled=${!!ocupado}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11" /><path d="m7 10 5 5 5-5" /><path d="M5 20h14" /></svg>${ocupado === 'poster' ? 'Gerando…' : 'Baixar pôster'}</button>
      <button type="button" class="btn btn-borda superficie" onClick=${playlist} disabled=${!!ocupado}>${ocupado === 'playlist' ? 'Gerando…' : 'Playlist comum · CSV'}</button>
      ${lista && html`<button type="button" class="btn btn-borda superficie" onClick=${copiar} disabled=${!!ocupado}>Copiar playlist</button>`}
      <button type="button" class="btn btn-borda superficie" onClick=${aoRepetir}>${ICONE.repetir}Ver de novo</button><${SalvarStory} alvo=${alvo} />
    </div>
    ${aviso && html`<p ref=${chegarPouco} class="nota" role="status">${aviso}</p>`}
    ${erro && html`<p ref=${chegarPouco} class="erro superficie" role="alert">Não deu certo: ${erro}</p>`}
    <${Dock} alvo=${alvo} aoPoster=${poster} ocupado=${ocupado === 'poster'} comSom=${!!d.trilha} /></div>`;
}

const ABAS = ['Rankings', 'Gráficos', 'Detalhes técnicos'];

export function Resultado({ r, exemplo = false }) {
  const [aba, setAba] = useState(0);
  const [estadoCapas, setEstadoCapas] = useState(null);
  const capas = estadoCapas?.r === r ? estadoCapas.mapa : null;
  const [estadoFrase, setEstadoFrase] = useState(null);
  const frase = estadoFrase?.r === r ? estadoFrase.frase : null;
  const atual = useRef(r);
  atual.current = r;
  const ligarCapas = (d, ehExemplo) => {
    if (estadoCapas?.r === r) return;
    if (ehExemplo) {
      setEstadoCapas({ r, mapa: new Map(pedidosCapasDupla(d).map(({ item, tipo }) => [chaveCapa(item, tipo), { url: capaLocal(item) }])) });
      return;
    }
    const meu = r;
    buscador ??= criarBuscador();
    setEstadoCapas({ r: meu, mapa: new Map() });
    iaDoApp().frase(fatosDupla(d), [d.a.nome, d.b.nome]).then((f) => { if (f && meu === atual.current) setEstadoFrase({ r: meu, frase: f }); });
    for (const { item, tipo } of pedidosCapasDupla(d)) {
      (async () => {
        const daFaixa = (uri) => (uri.startsWith(LASTFM) ? { url: d.capasLastfm?.get(uri.slice(LASTFM.length)) } : buscador.faixa(uri));
        let capa = await (tipo === 'faixa' ? daFaixa(item.uri) : buscador.artista(item.nome));
        if (tipo === 'artista' && !capa && item.uri) capa = await daFaixa(item.uri);
        if (capa && meu === atual.current) {
          setEstadoCapas((s) => ({ r: meu, mapa: new Map(s?.r === meu ? s.mapa : undefined).set(chaveCapa(item, tipo), capa) }));
        }
      })();
    }
  };
  const botoes = useRef([]);
  // A barra não mostra rolagem: a aba escolhida vem para a vista sozinha (sem mexer na página).
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    botoes.current[aba]?.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
  }, [aba]);
  // Esmaecido das bordas das abas sem animação por rolagem (Safari antigo): marca o lado que tem mais abas.
  const lista = useRef(null);
  useEffect(() => {
    const el = lista.current;
    if (!el || CSS.supports('animation-timeline', 'scroll()')) return undefined;
    const [primeira, ultima] = [el.firstElementChild, el.lastElementChild];
    const obs = new IntersectionObserver((itens) => {
      for (const { target, intersectionRatio } of itens) el.classList.toggle(target === primeira ? 'mais-inicio' : 'mais-fim', intersectionRatio < 1);
    }, { root: el, threshold: 1, rootMargin: '1px' });
    obs.observe(primeira); obs.observe(ultima);
    return () => obs.disconnect();
  }, []);
  const teclar = (e) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (passo) { const n = (aba + passo + ABAS.length) % ABAS.length; setAba(n); botoes.current[n]?.focus(); e.preventDefault(); }
  };
  const [a, b] = r.nomes;
  const g = r.graficos, t = r.tabelas, h = r.html;
  const stories = useRef(null);
  const slides = useMemo(() => tiposDaDupla(r.dupla).map((tipo) => {
    const Slide = SLIDES_DUPLA[tipo];
    return { tipo, render: (p) => html`<${Slide} d=${r.dupla} ...${p} />` };
  }), [r]);
  const paineis = [
    () => html`<${Rankings} nomes=${r.nomes} listas=${h.listas} />
      <div class="grade-3"><${Lista} titulo="Artistas em comum" itens=${r.conexoes.comuns} vazio="Nenhum artista aparece nos dois históricos neste período." />
        ${r.conexoes.so_a.length > 0 && html`<${Lista} titulo=${`Só ${a}`} itens=${r.conexoes.so_a} />`}
        ${r.conexoes.so_b.length > 0 && html`<${Lista} titulo=${`Só ${b}`} itens=${r.conexoes.so_b} />`}</div>
      ${!r.conexoes.so_a.length && html`<p class="nota">Todos os artistas de ${a} também aparecem para ${b}.</p>`}
      ${!r.conexoes.so_b.length && html`<p class="nota">Todos os artistas de ${b} também aparecem para ${a}.</p>`}
      ${r.ponte.length > 0 && html`<div class="superficie conexao"><h3>Ponte musical</h3><p class="nota">Sugestões de artistas ausentes no recorte do outro. Não são descobertas comprovadas.</p>
        <ul class="ponte">${r.ponte.map((p) => html`<li>${p.de} → ${p.para}: <a href=${p.link} target="_blank" rel="noopener">${p.artista}</a> · ${p.plays.toLocaleString('pt-BR')} plays</li>`)}</ul></div>`}`,
    () => html`<${GraficosDupla} g=${g} nomes=${r.nomes} /><${Html} conteudo=${h.corrida} liga=${ligarCorrida} />`,
    () => html`<${Medidas} metricas=${r.metricas} />
      <p class="nota">${r.aviso}</p>
      <p class="nota">Quase juntos (até 1 h de distância): <b>${r.quase.artistas.toLocaleString('pt-BR')}</b> pares com o mesmo artista e <b>${r.quase.musicas.toLocaleString('pt-BR')}</b> com a mesma música.</p>
      <details class="superficie detalhe"><summary>Exemplos de quase juntos</summary><${Tabela} titulo="Mesmo artista" tabela=${t.quase_artistas} /><${Tabela} titulo="Mesma música" tabela=${t.quase_musicas} /></details>
      <${Tabela} titulo="Contribuição de cada artista ao cosseno" tabela=${t.contribuicoes} /><${Tabela} titulo="Diversidade" tabela=${t.diversidade} />
      <${Tabela} titulo="Minutos por execução" tabela=${t.estatisticas} /><${Tabela} titulo="Diagnóstico dos arquivos" tabela=${t.diagnostico} transposta /><${Tabela} titulo="Playlist comum" tabela=${t.playlist} />
      <p class="nota">As tabelas mostram as 20 primeiras linhas. A playlist inteira está no botão “Playlist comum · CSV”, logo abaixo dos stories.</p>`,
  ];
  return html`
    <section ref=${chegar} class="resultado" aria-labelledby="titulo-resultado">
      <h2 id="titulo-resultado" class="sr-only">Resultado de ${a} e ${b}</h2>
      <p class="periodo">${r.periodo}</p>
      <${Palco} alvo=${stories} slides=${slides} comSom=${!!r.dupla.trilha} lado=${html`
        ${r.dupla.trilha && html`<${SomStories} key=${r} trilha=${r.dupla.trilha} alvo=${stories} aoLigar=${() => ligarCapas(r.dupla, exemplo)} nota=${NOTA_DUPLA} />`}
        <${Acoes} d=${r.dupla} csv=${r.csv} lista=${r.lista} alvo=${stories} aoRepetir=${() => stories.current?.querySelector('.st-player')?.dispatchEvent(new Event('st-replay'))} />`}>
        <${CapasCtx.Provider} value=${capas}><${FraseCtx.Provider} value=${frase}>
          <${Player} key=${r} slides=${slides} rotulo=${`Dupla de ${a} e ${b}`} />
        <//><//>
      <//>
      <div ref=${lista} class="sub-abas" role="tablist" aria-label="Partes do resultado" onKeyDown=${teclar}>
        ${ABAS.map((rotulo, i) => html`<button ref=${(el) => (botoes.current[i] = el)} role="tab" id=${`aba-${i}`} aria-selected=${aba === i} tabindex=${aba === i ? 0 : -1} onClick=${() => setAba(i)}>${rotulo}</button>`)}
      </div>
      <div class="painel-aba" role="tabpanel" id=${`painel-${aba}`} aria-labelledby=${`aba-${aba}`} tabindex="0">${paineis[aba]()}</div>
    </section>`;
}
