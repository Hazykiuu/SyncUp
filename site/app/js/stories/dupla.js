// Stories da Dupla, desenhados a partir de `dupla` (JSON da ponte), na moldura do Wrapped.
// Cor com significado fixo: verde = pessoa A, violeta = pessoa B, rosa = os dois juntos (sintonia).
import { html, useEffect, useLayoutEffect, useRef, useState } from 'preact-htm';
import { aprox, dataBr, faixaEmComum, fmtNum, fraseEmComum, frasePosicao, fraseRelogios, mesAno, NOTA_APROX, textoCents } from './logica.js';
import { Capa, Contador, doSpotify, Entra, Slide, useCaber, useCapa } from './slides.js';

const Nomes = ({ d }) => html`<span class="st-a">${d.a.nome}</span> + <span class="st-b">${d.b.nome}</span>`;
const plural = (n, um, varios) => `${fmtNum(n)} ${n === 1 ? um : varios}`;

// V2.0 ("mundo novo"): as 4 barras da logo em 3D. Cada barra é uma pílula com espessura (camadas em Z).
const LOGO = [[55, 'var(--logo-1)'], [100, 'var(--logo-2)'], [40, 'var(--logo-3)'], [75, 'var(--logo-4)']];
const CAMADAS = 12;
function Barras3D({ alturas }) {
  return html`<div class="mn-palco" aria-hidden="true"><div class="mn-grupo">${LOGO.map(([, cor], k) => html`
    <div class="mn-barra" style=${{ '--x': (k - 1.5) * 17, '--h': alturas[k], '--c': cor }}>
      ${Array.from({ length: CAMADAS }, (_, z) => html`<b style=${{ '--z': ((z - (CAMADAS - 1) / 2) * 0.8).toFixed(2) }}></b>`)}
    </div>`)}</div></div>`;
}

// Encolhe o texto (--e) até caber na própria caixa: nomes longos na pergunta e na revelação.
function useCaberCaixa(ref, deps) {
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

// Abertura em dois tempos: suspense (pergunta e barras girando) e revelação (campo violeta, número dourado).
// O suspense se revela sozinho depois de SUSPENSE_MS ou antes, com um toque: sem pausar o player, que segue o relógio dele.
const SUSPENSE_MS = 2400;
function Abertura({ d, ativo, i }) {
  const [revelado, setRevelado] = useState(false);
  const [alturas, setAlturas] = useState(LOGO.map(([h]) => h));
  useEffect(() => {
    if (!ativo || revelado) return undefined;
    const t = setTimeout(() => setRevelado(true), SUSPENSE_MS);
    return () => clearTimeout(t);
  }, [ativo, revelado]);
  // Na revelação, as barras saltam como equalizador e assentam no desenho da logo.
  useEffect(() => {
    if (!revelado || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let n = 0;
    const eq = setInterval(() => {
      if (++n > 4) { clearInterval(eq); setAlturas(LOGO.map(([h]) => h)); return; }
      setAlturas(LOGO.map(() => 20 + Math.random() * 80));
    }, 140);
    return () => clearInterval(eq);
  }, [revelado]);
  const pergunta = useRef(null), nomes = useRef(null);
  useCaberCaixa(pergunta, [d]);
  useCaberCaixa(nomes, [d]);
  const pct = Math.round(d.match * 100);
  return html`<${Slide} tipo="abertura" classe=${`st-duo st-mundo${revelado ? ' mn-revelado' : ''}`} faixa=${faixaEmComum(d.match)} i=${i}>
    <div class="mn-campo" aria-hidden="true"></div>
    <h2 ref=${pergunta} class="mn-pergunta">Quanto <span class="st-a">${d.a.nome}</span> e <span class="st-b">${d.b.nome}</span> combinam?</h2>
    <${Barras3D} alturas=${alturas} />
    <button type="button" class="mn-toque" onClick=${() => setRevelado(true)}><span>Toque para revelar</span></button>
    <div class="mn-revela" aria-live="polite">
      <p class="mn-numero" data-digitos=${String(pct).length}>${revelado ? html`<${Contador} valor=${pct} ativo=${ativo} />` : pct}<small>%</small></p>
      <p class="mn-rotulo">de escuta em comum · ${textoCents(d.match)}</p>
      <h3 ref=${nomes} class="mn-nomes"><${Nomes} d=${d} /></h3>
      <p class="mn-frase"><mark>${fraseEmComum(d.match)}</mark> ${plural(d.total_comuns, 'artista', 'artistas')} em comum · ${mesAno(d.inicio)} → ${mesAno(d.fim)}</p>
      <p class="mn-nota">Conta só o que vocês ouviram neste período.</p>
    </div>
  <//>`;
}

// Barras-pílula 3D lado a lado na mesma escala, com capa nítida e fios de encarte.
function EmComum({ d, ativo, i }) {
  const maximo = Math.max(1, ...d.em_comum.flatMap((c) => [c.plays_a, c.plays_b]));
  const capaSpotify = d.em_comum.map((c) => useCapa(c, 'artista')?.url).find(doSpotify);
  const medida = useRef(null);
  useCaber(medida, [d, capaSpotify]);
  const linha = (nome, plays, lado, k) => html`<div class=${`mn-par ${lado}`}>
    <span class="mn-trilho">${plays > 0 && html`<i style=${{ '--valor': (plays / maximo).toFixed(4), '--k': k }}></i>`}</span>
    <span class="mn-par-meta"><small>${nome}</small> <em>${fmtNum(plays)}</em></span></div>`;
  return html`<${Slide} tipo="em_comum" classe="st-duo st-mundo st-cabe" capa=${capaSpotify} i=${i}>
    <span ref=${medida} hidden></span>
    <h3 class="mn-comum-titulo">
      <b><${Contador} valor=${d.total_comuns} ativo=${ativo} /></b>
      <span>${d.total_comuns === 1 ? 'artista em comum' : 'artistas em comum'}</span>
    </h3>
    <ol class="mn-comuns">${d.em_comum.map((c, k) => html`
      <li class="mn-comum-item" style=${{ '--k': k }}>
        <div class="mn-comum-cabeca">
          <${Capa} item=${c} tipo="artista" classe="mn-comum-capa" />
          <div class="mn-comum-nome">
            <span class="mn-faixa-num">0${k + 1}</span>
            <b>${c.nome}</b>
          </div>
        </div>
        <div class="mn-comum-barras">
          ${linha(d.a.nome, c.plays_a, 'a', k)}${linha(d.b.nome, c.plays_b, 'b', k)}
        </div>
      </li>`)}</ol>
    <p class="mn-nota mn-fade">Plays de cada um, no período comparado.</p>
  <//>`;
}

// Suspense curto entre stories (~3,6 s): pergunta gigante, barras 3D girando e toque para avançar.
function Suspense({ tipo, pergunta, alturas, classe = '', i, deps }) {
  const titulo = useRef(null);
  useCaberCaixa(titulo, deps);
  return html`<${Slide} tipo=${tipo} classe=${`st-duo st-mundo mn-suspense ${classe}`} i=${i}>
    <h2 ref=${titulo} class="mn-suspense-pergunta">${pergunta}</h2>
    <${Barras3D} alturas=${alturas} />
    <p class="mn-suspense-dica" aria-hidden="true">Toque para ver</p>
  <//>`;
}
const SuspenseFrente = ({ d, i }) => html`<${Suspense} tipo="suspense_frente"
  pergunta=${html`Quem não sai do fone de <span class="st-a">${d.a.nome}</span> e <span class="st-b">${d.b.nome}</span>?`}
  alturas=${[92, 34, 34, 92]} deps=${[d]} i=${i} />`;
const SuspenseSintonia = ({ i }) => html`<${Suspense} tipo="suspense_sintonia"
  pergunta="Vocês já ouviram a mesma música ao mesmo tempo?"
  alturas=${LOGO.map(([h]) => h)} deps=${[]} i=${i} />`;
const SuspenseMusica = ({ i }) => html`<${Suspense} tipo="suspense_musica"
  pergunta="Qual música mais tocou para os dois juntos?"
  alturas=${[48, 76, 96, 62]} classe="mn-suspense-ameixa" deps=${[]} i=${i} />`;

// Frente a frente: capas nítidas dos dois favoritos chegando de lados opostos, com barra vertical 3D.
function Frente({ d, i }) {
  const capaSpotify = d.favoritos.map((f) => useCapa(f, 'artista')?.url).find(doSpotify);
  const medida = useRef(null);
  useCaber(medida, [d, capaSpotify]);
  const ladoBloco = (pessoa, outra, favorito, lado) => html`<div class=${`mn-frente-lado ${lado}`}>
    <span class="mn-barra-v" aria-hidden="true"></span>
    <${Capa} item=${favorito} tipo="artista" classe="mn-frente-capa" />
    <div class="mn-frente-info">
      <small class=${`st-${lado}`}>O nº 1 de ${pessoa.nome}</small>
      <b>${favorito.nome}</b>
      <small class="mn-frente-sub">${fmtNum(favorito.plays)} plays · ${frasePosicao(favorito.posicao_no_outro, outra.nome)}</small>
    </div>
  </div>`;
  return html`<${Slide} tipo="frente" classe="st-duo st-mundo st-cabe" capa=${capaSpotify} i=${i}>
    <span ref=${medida} hidden></span>
    <h3 class="mn-s-titulo">O favorito de cada um</h3>
    <div class="mn-frente">${ladoBloco(d.a, d.b, d.favoritos[0], 'a')}${ladoBloco(d.b, d.a, d.favoritos[1], 'b')}</div>
    <div class="mn-frente-horas mn-fade">
      <div><span class="st-a">${d.a.nome}</span><b>${aprox(d.a.aproximado)}${fmtNum(d.a.horas)} h</b><small>de música</small></div>
      <div><span class="st-b">${d.b.nome}</span><b>${aprox(d.b.aproximado)}${fmtNum(d.b.horas)} h</b><small>de música</small></div>
    </div>
  <//>`;
}

// Os links não trocam de story (data-interativo) e abrem a busca do Spotify em outra aba.
function Apresentar({ d, i }) {
  const itens = d.apresentar.map((p) => ({ ...p, item: { nome: p.artista, uri: p.uri, faixa: p.faixa } }));
  const capaSpotify = itens.map((p) => useCapa(p.item, 'artista')?.url).find(doSpotify);
  const medida = useRef(null);
  useCaber(medida, [d, capaSpotify]);
  return html`<${Slide} tipo="apresentar" classe="st-duo st-mundo st-cabe" capa=${capaSpotify} i=${i}>
    <span ref=${medida} hidden></span>
    <h3 class="mn-s-titulo">Um som de cada um para o outro</h3>
    <ol class="mn-pontes">${itens.map((p, k) => {
      const lado = p.de === d.a.nome ? 'a' : 'b';
      return html`<li class=${`mn-ponte-item ${lado}`} style=${{ '--k': k }}>
        <${Capa} item=${p.item} tipo="artista" classe="mn-ponte-capa" />
        <div class="mn-ponte-corpo">
          <small class="mn-ponte-dir"><span class=${`st-${lado}`}>${p.de}</span> <span class="mn-seta" aria-hidden="true">→</span> ${p.para}</small>
          <a href=${p.link} target="_blank" rel="noopener" data-interativo>${p.artista}</a>
          <small class="mn-ponte-plays">${fmtNum(p.plays)} plays de ${p.de}</small>
        </div>
      </li>`;
    })}</ol>
    <p class="mn-nota mn-fade">Sugestões de artistas que não aparecem no período do outro.</p>
  <//>`;
}

// Um relógio de 24 h com as duas pessoas: por hora, a barra de A e a de B lado a lado.
function RelogioDuplo({ a, b }) {
  const ponto = (h, r) => { const ang = (h / 24) * 2 * Math.PI - Math.PI / 2; return [100 + r * Math.cos(ang), 100 + r * Math.sin(ang)]; };
  const barras = (pessoa, lado, desvio) => {
    const maior = Math.max(...pessoa.plays_por_hora) || 1;
    return pessoa.plays_por_hora.map((v, h) => {
      const [x1, y1] = ponto(h + desvio, 40), [x2, y2] = ponto(h + desvio, 40 + 50 * (v / maior));
      return html`<line class=${`${lado}${h === pessoa.pico_hora ? ' pico' : ''}`} style=${{ '--i': h }} x1=${x1} y1=${y1} x2=${x2} y2=${y2} />`;
    });
  };
  return html`<svg class="st-relogio st-relogio-duplo" viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="34" class="st-relogio-centro" />
    ${barras(a, 'a', -0.2)}${barras(b, 'b', 0.2)}
    ${[0, 6, 12, 18].map((h) => { const [x, y] = ponto(h, 98); return html`<text x=${x} y=${y + 3}>${h}h</text>`; })}
  </svg>`;
}

function Relogios({ d, i }) {
  const medida = useRef(null);
  useCaber(medida, [d]);
  const pico = (pessoa, lado) => html`<div class=${`mn-relogio-pico ${lado}`}>
    <span class=${`mn-pilula-mini ${lado}`} aria-hidden="true"></span>
    <small class=${`st-${lado}`}>${pessoa.nome}</small>
    <b class="mn-pico-hora">${pessoa.pico_hora}h</b>
    <span class="mn-pico-rotulo">pico de escuta</span>
  </div>`;
  return html`<${Slide} tipo="relogios" classe="st-duo st-mundo st-cabe" i=${i}>
    <span ref=${medida} hidden></span>
    <h3 class="mn-s-titulo">${fraseRelogios(d.a.pico_hora, d.b.pico_hora)}</h3>
    <div class="mn-relogio-palco"><${RelogioDuplo} a=${d.a} b=${d.b} /></div>
    <div class="mn-relogio-picos mn-fade">${pico(d.a, 'a')}${pico(d.b, 'b')}</div>
  <//>`;
}

// Em sintonia: campo ameixa escuro (#24101c) e as 4 barras 3D da logo pulsando em uníssono.
function Sintonia({ d, ativo, i }) {
  const s = d.sintonia;
  const [alturas, setAlturas] = useState(LOGO.map(([h]) => h));
  useEffect(() => {
    if (!ativo || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setAlturas(LOGO.map(([h]) => h));
      return undefined;
    }
    const t1 = setTimeout(() => setAlturas([88, 88, 88, 88]), 140);
    const t2 = setTimeout(() => setAlturas([42, 42, 42, 42]), 320);
    const t3 = setTimeout(() => setAlturas(LOGO.map(([h]) => h)), 500);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [ativo]);
  const medida = useRef(null);
  useCaber(medida, [d]);
  if (!s.momentos) {
    return html`<${Slide} tipo="sintonia" classe="st-mundo st-cabe" i=${i}>
      <span ref=${medida} hidden></span>
      <div class="mn-sintonia-logo"><${Barras3D} alturas=${alturas} /></div>
      <h3 class="mn-s-titulo">Ainda não ouviram a mesma música ao mesmo tempo neste período.</h3>
      <div class="mn-sintonia-num">
        <div class="mn-sintonia-mega"><${Contador} valor=${s.quase} ativo=${ativo} /></div>
        <span class="mn-sintonia-rotulo">vezes quase juntos (até 1 h de diferença)</span>
      </div>
    <//>`;
  }
  return html`<${Slide} tipo="sintonia" classe="st-mundo st-cabe" i=${i}>
    <span ref=${medida} hidden></span>
    <div class="mn-sintonia-logo"><${Barras3D} alturas=${alturas} /></div>
    <h3 class="mn-s-titulo">Vocês ouviram juntos</h3>
    <div class="mn-sintonia-num">
      <div class="mn-sintonia-mega">${aprox(d.aproximado)}<${Contador} valor=${s.minutos} ativo=${ativo} /></div>
      <span class="mn-sintonia-rotulo">minutos ao mesmo tempo</span>
    </div>
    <p class="mn-sintonia-desc">Foram <strong>${plural(s.momentos, 'momento', 'momentos')}</strong> com a mesma música tocando para os dois, no mesmo instante.</p>
    <div class="mn-sintonia-fatos mn-fade">
      ${s.hora_favorita != null && html`<div><b>${s.hora_favorita}h</b><span>hora favorita</span></div>`}
      ${s.dia_favorito && html`<div><b>${s.dia_favorito}</b><span>dia favorito</span></div>`}
      <div><b>${fmtNum(s.quase)}</b><span>quase juntos</span></div>
    </div>
  <//>`;
}

// A música em sintonia: campo ameixa escuro (#24101c), capa nítida (oEmbed), link do Spotify e mini-pílulas 3D rosa.
function SintoniaMusica({ d, i }) {
  const s = d.sintonia, m = s.musica, p = s.primeira;
  const capa = useCapa(m, 'faixa') || useCapa({ nome: m.artista }, 'artista');
  const medida = useRef(null);
  useCaber(medida, [d, capa?.url]);
  const maior = Math.max(...s.por_mes.map(([, v]) => v)) || 1;
  const rotulo = (mes, k) => (k === 0 || mes.endsWith('-01') ? `${mes.slice(5)}/${mes.slice(2, 4)}` : '');
  return html`<${Slide} tipo="sintonia_musica" classe="st-mundo st-cabe" capa=${capa?.url} link=${capa?.link} i=${i}>
    <span ref=${medida} hidden></span>
    <div class="mn-musica-topo">
      <${Capa} item=${m.uri ? m : { nome: m.artista }} tipo=${m.uri ? 'faixa' : 'artista'} classe="mn-musica-capa" />
      <div class="mn-musica-cabeca">
        <h2 class="mn-musica-titulo">${m.nome}</h2>
        <p class="mn-musica-artista">${m.artista}</p>
      </div>
    </div>
    <div class="mn-musica-fatos">
      <div><b>${fmtNum(m.vezes)}</b><span>${m.vezes === 1 ? 'vez juntos' : 'vezes juntos'}</span></div>
      <div><b>${aprox(d.aproximado)}${fmtNum(m.minutos)}</b><span>min juntos</span></div>
    </div>
    ${p && html`<p class="mn-musica-primeira">A primeira vez foi com <strong>${p.musica}</strong>, em ${dataBr(p.data)}, às ${p.data.slice(11, 16)}.</p>`}
    ${s.por_mes.length > 1 && html`<div class="mn-meses">
      <small>Quando a sintonia aconteceu</small>
      <div class="mn-colunas">${s.por_mes.map(([mes, v], k) => html`<div><span class="mn-col-trilho"><i style=${{ '--valor': v / maior, '--k': k }}></i></span><em>${rotulo(mes, k)}</em></div>`)}</div>
    </div>`}
    <p class="mn-nota mn-fade">Ao mesmo tempo = a mesma faixa tocando para os dois, com pelo menos 30 s em comum.${d.aproximado ? ` ${NOTA_APROX}` : ''}</p>
  <//>`;
}

// Último story = o pôster "capa do disco" para o print: barras 3D, % da faixa, encarte e convite.
function Poster({ d, ativo, i }) {
  const s = d.sintonia, pct = Math.round(d.match * 100);
  const temSintonia = s?.momentos > 0, temComuns = d.em_comum.length > 0;
  const medida = useRef(null);
  useCaber(medida, [d]);
  return html`<${Slide} tipo="poster" classe="st-duo st-mundo" faixa=${faixaEmComum(d.match)} i=${i}>
    <span ref=${medida} hidden></span>
    <${Entra} i=${0} tag="p" classe="mn-poster-topo"><b>SyncUp</b> · ${mesAno(d.inicio)} → ${mesAno(d.fim)}<//>
    <${Entra} i=${1} classe="mn-poster-capa">
      <${Barras3D} alturas=${LOGO.map(([h]) => h)} />
      <p class="mn-poster-pct" data-digitos=${String(pct).length}><${Contador} valor=${pct} ativo=${ativo} /><small>%</small></p>
      <h2 class="mn-poster-nomes"><${Nomes} d=${d} /></h2>
      <p class="mn-poster-frase"><mark>${fraseEmComum(d.match)}</mark> <span>${plural(d.total_comuns, 'artista', 'artistas')} em comum</span></p>
    <//>
    ${(temSintonia || temComuns) && html`<${Entra} i=${2} classe="mn-poster-encarte">
      ${temSintonia && html`<div class="mn-poster-sintonia">
        <span class="mn-poster-kicker">Em sintonia</span>
        <b>${aprox(d.aproximado)}${fmtNum(s.minutos)} min ouvindo juntos</b>
        ${s.musica && html`<small>${s.musica.nome}</small>`}
      </div>`}
      ${temComuns && html`<ol class="mn-poster-faixas">${d.em_comum.map((c, k) => html`<li>
        <span class="mn-faixa-num">0${k + 1}</span>
        <b>${c.nome}</b>
        <em aria-label=${`${fmtNum(c.plays_a)} plays de ${d.a.nome}, ${fmtNum(c.plays_b)} de ${d.b.nome}`}><span class="st-a">${fmtNum(c.plays_a)}</span> · <span class="st-b">${fmtNum(c.plays_b)}</span></em>
      </li>`)}</ol>`}
    <//>`}
    <${Entra} i=${3} tag="p" classe="mn-poster-pe">Compare a sua sintonia comigo · <b>hazykiuu.github.io/SyncUp</b><//>
  <//>`;
}

export const SLIDES_DUPLA = {
  abertura: Abertura, em_comum: EmComum, suspense_frente: SuspenseFrente, frente: Frente, apresentar: Apresentar, relogios: Relogios,
  suspense_sintonia: SuspenseSintonia, sintonia: Sintonia, suspense_musica: SuspenseMusica, sintonia_musica: SintoniaMusica, poster: Poster,
};
