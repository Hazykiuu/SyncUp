// Cenas do Wrapped, desenhadas a partir dos dados do histórico.
import { html, useContext, useEffect, useRef, useState } from 'preact-htm';
import { Intro } from './cenas/intro.js';
import { Primeira } from './cenas/primeira.js';
import { TopArtistas } from './cenas/top-artistas.js';
import { Artista } from './cenas/artista.js';
import { Relogio } from './cenas/relogio.js';
import { TopMusicas } from './cenas/top-musicas.js';
import { Recorde } from './cenas/recorde.js';
import { Eras } from './cenas/eras.js';
import { AVISO_ARQUETIPOS } from '../calculo.js';
import {
  dataBr, descobertasCurta, fmtNum, fmtPct, fraseConstancia,
  fraseSequencia, habitoDestaque, periodoTexto, aprox, duelo, cemiterio,
} from './logica.js';
import {
  Barras3D, Camadas, Capa, Contador, Entra, FraseCtx, Icone, LOGO, Revelacao,
  Slide, doSpotify, useCaber, useCaberCaixa, useCapa, useFixo,
} from './base.js';
export * from './base.js';
export { Intro, Primeira, TopArtistas, Artista, Relogio as RelogioSlide, TopMusicas, Recorde };

export const Kicker = ({ i = 0, children }) => html`<${Entra} i=${i} tag="span" classe="st-kicker">${children}<//>`;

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

// Tamanho da fonte (cqw) pelo comprimento do texto: até `folga` caracteres usa o máximo; depois encolhe até o mínimo.
// O texto ainda quebra a linha se precisar (nunca é cortado).
const tamanho = (texto, max, min, folga) => `${Math.max(min, Math.min(max, (max * folga) / Math.max(folga, [...texto].length)))}cqw`;

// V2.0: o último story é a "Capa do disco" do Wrapped (as peças do pôster da Dupla, campo violeta com dourado):
// nome, horas gigantes e, no encarte, o artista da vida e as 5 mais tocadas.
export function Resumo({ d, ativo, i }) {
  const p = d.arquetipos.principal, a = d.artista_vida, top = d.top_musicas.slice(0, 5), capa = useCapa(a, 'artista');
  const medida = useRef(null);
  useCaber(medida, [d]);
  return html`<${Slide} tipo="resumo" classe="st-mundo s-poster" faixa="alta" i=${i} capa=${capa?.url} link=${capa?.link}>
    <span ref=${medida} hidden></span>
    <${Entra} i=${0} tag="p" classe="mn-poster-topo"><b>SyncUp</b> · ${periodoTexto(d.inicio, d.fim)}<//>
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
  intro: Intro, primeira: Primeira, top_artistas: TopArtistas, artista: Artista, relogio: Relogio,
  top_musicas: TopMusicas, recorde: Recorde, anos: Anos, eras: Eras, duelo: Duelo, maratona: Maratona,
  cemiterio: Cemiterio, fiel: Fiel, descobertas: Descobertas, habitos: Habitos, trilha: Trilha,
  arquetipo: Arquetipo, resumo: Resumo,
};
