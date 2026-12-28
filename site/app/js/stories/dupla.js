// Stories da Dupla, desenhados a partir de `dupla` (JSON da ponte), na moldura do Wrapped.
// Cor com significado fixo: verde = pessoa A, violeta = pessoa B, rosa = os dois juntos (sintonia).
import { html, useContext, useRef } from 'preact-htm';
import { aprox, faixaEmComum, fmtNum, fraseEmComum, periodoTexto } from './logica.js';
import { Barras3D, Contador, Entra, FraseCtx, LOGO, Slide, useCaber, useFixo } from './base.js';
import { Abertura } from './cenas/abertura.js';
import { EmComum } from './cenas/em-comum.js';
import { Frente } from './cenas/frente.js';
import { Apresentar } from './cenas/apresentar.js';
import { Relogios } from './cenas/relogios.js';
import { Sintonia } from './cenas/sintonia.js';
import { SintoniaMusica } from './cenas/sintonia-musica.js';

const Nomes = ({ d }) => html`<span class="st-a">${d.a.nome}</span> + <span class="st-b">${d.b.nome}</span>`;
const plural = (n, um, varios) => `${fmtNum(n)} ${n === 1 ? um : varios}`;

// Último story = o pôster "capa do disco" para o print: barras 3D, % da faixa, encarte e convite.
function Poster({ d, ativo, i }) {
  const s = d.sintonia, pct = Math.round(d.match * 100);
  const temSintonia = s?.momentos > 0, temComuns = d.em_comum.length > 0;
  const medida = useRef(null), frase = useFixo(useContext(FraseCtx), ativo);
  useCaber(medida, [d, frase]);
  return html`<${Slide} tipo="poster" classe="st-duo st-mundo" faixa=${faixaEmComum(d.match)} i=${i}>
    <span ref=${medida} hidden></span>
    <${Entra} i=${0} tag="p" classe="mn-poster-topo"><b>SyncUp</b> · ${periodoTexto(d.inicio, d.fim)}<//>
    <${Entra} i=${1} classe="mn-poster-capa">
      <${Barras3D} alturas=${LOGO.map(([h]) => h)} />
      <p class="mn-poster-pct" data-digitos=${String(pct).length}><${Contador} valor=${pct} ativo=${ativo} /><small>%</small></p>
      <h2 class="mn-poster-nomes"><${Nomes} d=${d} /></h2>
      <p class="mn-poster-frase"><mark>${fraseEmComum(d.match)}</mark> <span>${plural(d.total_comuns, 'artista', 'artistas')} em comum</span></p>
      ${frase && html`<p class="mn-poster-ia">${frase}</p>`}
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
  abertura: Abertura, em_comum: EmComum, frente: Frente, apresentar: Apresentar,
  relogios: Relogios, sintonia: Sintonia, sintonia_musica: SintoniaMusica, poster: Poster,
};
