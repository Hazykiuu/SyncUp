// Palco dos stories: no computador (≥ 1240 px, ver app.css), três colunas como no Spotify:
// a fila dos stories à esquerda, o player no meio e "Tocando agora" à direita. Abaixo disso, uma coluna só:
// o player e, embaixo, o que vai em `lado` (som e botões de cada tela), como antes.
// `lado` fica sempre montado nos dois tamanhos: redimensionar a janela não reinicia a música nem a trilha.
import { html, useContext, useEffect, useRef, useState } from 'preact-htm';
import { definirMudo, ICONE, useSom } from '../som.js';
import { Dock } from './dock.js';
import { SalvarStory } from './foto.js';
import { TelaAtiva } from './player.js';
import { usePalco } from './tela-cheia.js';

// Títulos curtos da fila. Os slides da Batalha e do Match trazem `titulo` próprio (a rodada, o par).
const TITULOS = {
  abertura: 'Abertura', em_comum: 'O que une vocês', suspense_frente: 'Favorito de cada um…', frente: 'Frente a frente', apresentar: 'Quem apresentou o quê',
  relogios: 'Quando cada um ouve', suspense_sintonia: 'Ao mesmo tempo…', sintonia: 'Em sintonia', suspense_musica: 'A música juntos…', sintonia_musica: 'A música em sintonia', poster: 'Pôster',
  intro: 'Sua vida em música', primeira: 'A primeira música', artista: 'Artista do coração', top_artistas: 'Top artistas',
  top_musicas: 'Top músicas', trilha: 'Sua trilha', anos: 'Ano a ano', eras: 'Suas eras', duelo: 'Duelo', cemiterio: 'Cemitério', descobertas: 'Descobertas', recorde: 'O dia recorde',
  relogio: 'Seu relógio', maratona: 'Maratona', fiel: 'Fiel', habitos: 'Hábitos', arquetipo: 'Seu arquétipo', resumo: 'Resumo',
  afinada: 'A dupla mais afinada', medalhas: 'Quadro de medalhas', podio: 'Pódio',
};
export const tituloStory = (s) => s.titulo || TITULOS[s.tipo] || s.tipo;

// Índice do story na tela, lido das classes do player (o mesmo sinal que o som.js usa).
function useAtual(alvo) {
  const [i, setI] = useState(0);
  // Sem lista de dependências: ligar as capas remonta o player dentro do mesmo alvo.
  useEffect(() => {
    const el = alvo.current?.querySelector('.st-player');
    if (!el) return undefined;
    const ler = () => setI(Math.max(0, [...el.querySelectorAll('.st-slot')].findIndex((s) => s.classList.contains('ativo'))));
    const obs = new MutationObserver(ler);
    obs.observe(el, { attributes: true, attributeFilter: ['class'], subtree: true });
    ler();
    return () => obs.disconnect();
  });
  return i;
}

// A capa de 100 px do iTunes vem em tamanho maior trocando o sufixo (mesmo host, já conferido por urlSegura).
const capaGrande = (url) => url?.replace(/\/\d+x\d+bb\./, '/600x600bb.');

function Agora({ alvo, titulo, comSom }) {
  const { trecho, tocando, mudo, semSom } = useSom();
  const t = comSom ? trecho : null;
  return html`<div class="palco-agora superficie">
    <p class="palco-rotulo">${t ? 'Tocando agora' : 'Story atual'}</p>
    ${t ? html`<img class="palco-capa" src=${capaGrande(t.capa)} alt="" width="600" height="600" crossorigin="anonymous" />`
      : html`<div class="palco-disco" aria-hidden="true"></div>`}
    <div class="palco-faixa">
      <b>${t ? t.faixa : titulo}</b>
      <small>${t ? `${t.artista} · trecho de 30 s` : comSom ? semSom.get(alvo) ?? 'Preparando o som…' : 'Stories sem som'}</small>
    </div>
    ${t && html`<span key=${t.url} class=${`dock-progresso palco-progresso${tocando ? '' : ' parado'}`} aria-hidden="true"><i></i></span>`}
    ${t && html`<button type="button" class="palco-mudo btn btn-borda superficie" aria-pressed=${mudo} onClick=${() => definirMudo(!mudo)}>
      ${mudo ? ICONE.mudo : ICONE.som}${mudo ? 'Ligar o som' : 'Silenciar'}</button>`}
  </div>`;
}

// Palco no celular: a linha de baixo. No último story, a música dá lugar ao pôster e à segunda tela.
function Faixa({ palco, alvo, comSom, atual, fim }) {
  const { mandar, ocupado, aviso, limpar } = palco.poster;
  // O aviso fica por cima do pôster: some sozinho e não passa para o próximo resultado.
  useEffect(() => {
    if (!aviso || palco.tela !== 1) return undefined;
    const t = setTimeout(limpar, 5000);
    return () => clearTimeout(t);
  }, [aviso, palco.tela]);
  useEffect(() => limpar, []);
  return html`<div class=${`pc-faixa${fim ? ' fim' : ''}`} inert=${palco.lista}>
    <${Dock} alvo=${alvo} comSom=${comSom} faixa />
    ${fim ? html`<button type="button" class="btn btn-borda" onClick=${() => palco.ir(2)}>${palco.rotuloVerso}</button>
      <button type="button" class="btn btn-verde" onClick=${mandar} disabled=${ocupado}>${ocupado ? 'Gerando…' : 'Mandar o pôster'}</button>
      ${aviso && html`<p class="pc-aviso" role="status">${aviso}</p>`}`
      : html`<${SalvarStory} alvo=${alvo} story=${atual} compacto />`}
  </div>`;
}

// A lista de stories, aberta pelo contador.
function Lista({ palco, slides, atual, comSom, ir }) {
  const aqui = useRef(null);
  useEffect(() => { aqui.current?.focus(); }, []);
  return html`<div class="pc-lista" onClick=${(e) => e.target === e.currentTarget && palco.abrirLista(false)}>
    <nav aria-label="Lista dos stories">
      <header><b>${palco.rotulo}</b><button type="button" class="pc-fechar-lista" aria-label="Fechar a lista" onClick=${() => palco.abrirLista(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button></header>
      <ol>${slides.map((s, k) => html`<li><button type="button" ref=${k === atual ? aqui : null} aria-current=${k === atual ? 'step' : null}
        onClick=${() => { ir(k); palco.abrirLista(false); }}><span class="num">${k + 1}</span><span>${tituloStory(s)}</span></button></li>`)}</ol>
      <button type="button" onClick=${() => palco.ir(2)}>${palco.rotuloVerso}</button>
      ${comSom && html`<button type="button" onClick=${palco.verPrivacidade}>Privacidade e créditos</button>`}
    </nav></div>`;
}

export function Palco({ alvo, slides, comSom = false, lado = null, children }) {
  const atual = useAtual(alvo);
  const ativa = useContext(TelaAtiva), palco = usePalco();
  const ir = (k) => alvo.current?.querySelector('.st-player')?.dispatchEvent(new CustomEvent('st-ir', { detail: k }));
  return html`<div class="st-palco" inert=${!!palco?.lista}>
    <nav class="palco-fila" aria-label="Fila dos stories">
      <p class="palco-rotulo">Stories <span class="num">${atual + 1} / ${slides.length}</span></p>
      <ol>${slides.map((s, k) => html`<li><button type="button" class=${k === atual ? 'atual' : ''} aria-current=${k === atual ? 'step' : null} onClick=${() => ir(k)} tabindex=${ativa ? 0 : -1}>
        <span class="palco-n">${k === atual ? html`<span class="eq tocando" aria-hidden="true"><i></i><i></i><i></i><i></i></span>` : k + 1}</span>
        <span class="palco-titulo">${tituloStory(s)}</span></button></li>`)}</ol>
    </nav>
    <div ref=${alvo} class="nucleo">
      <label class="palco-escolha">
        <span>Stories</span>
        <select value=${atual} tabindex=${ativa ? 0 : -1} onChange=${(e) => ir(Number(e.target.value))}>
          ${slides.map((s, k) => html`<option value=${k}>${k + 1} · ${tituloStory(s)}</option>`)}
        </select>
      </label>
      ${children}
    </div>
    <aside class="palco-lado" aria-label="Som e ações dos stories">
      <${Agora} alvo=${alvo} titulo=${tituloStory(slides[atual] || slides[0])} comSom=${comSom} />
      ${lado}
    </aside>
  </div>
  ${palco && html`<${Faixa} palco=${palco} alvo=${alvo} comSom=${comSom} atual=${atual} fim=${atual === slides.length - 1} />`}
  ${palco?.lista && html`<${Lista} palco=${palco} slides=${slides} atual=${atual} comSom=${comSom} ir=${ir} />`}`;
}
