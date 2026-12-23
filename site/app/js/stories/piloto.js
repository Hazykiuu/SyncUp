// PILOTO DESCARTÁVEL (23/12): três stories na direção "Barras e palavras". Sai quando o plano for aprovado.
// O estado base do CSS (piloto.css) é o quadro final; o movimento só entra com o story ativo e sem "menos movimento".
import { html, useContext, useLayoutEffect, useRef } from 'preact-htm';
import { eras, fmtNum, fraseRelogios, VEREDITO_ERAS } from './logica.js';
import { Capa, doSpotify, GenerosCtx, Slide, useCaberCaixa, useCapa, useFixo } from './slides.js';

const seg = (s) => `${s.toFixed(2)}s`;

// Texto que encolhe até caber na própria caixa (pode quebrar a linha).
function Cabe({ classe, tag = 'div', style, texto }) {
  const caixa = useRef(null);
  useCaberCaixa(caixa, [texto]);
  return html`<${tag} ref=${caixa} class=${`pl-cabe ${classe}`} style=${style}>${texto}<//>`;
}

/* ---------- 1. Em comum: empurra-empurra. A barra de cada um empurra a capa; quem ouviu mais ganha terreno. ---------- */
// Quem leva mais pistas: a frase que fecha a cena.
function placar(itens, a, b) {
  const [va, vb] = [1, -1].map((s) => itens.filter((c) => Math.sign(c.plays_a - c.plays_b) === s).length);
  if (va === vb) return ['', 'Deu empate.'];
  const [lado, nome, v] = va > vb ? ['a', a, va] : ['b', b, vb];
  return [lado, itens.length === 1 ? `${nome} ouviu mais.` : `${nome} leva ${v === itens.length ? 'os' : `${v} de`} ${itens.length}.`];
}

export function EmComumPiloto({ d, i }) {
  const itens = d.em_comum, [lado, frase] = placar(itens, d.a.nome, d.b.nome);
  const capaSpotify = itens.map((c) => useCapa(c, 'artista')?.url).find(doSpotify);
  const total = fmtNum(d.total_comuns), corpo = Math.min(25, 90 / total.length); // cqw: "1.284" ainda deixa lugar para o rótulo
  return html`<${Slide} tipo="em_comum" classe="st-duo st-mundo pl" capa=${capaSpotify} i=${i}>
    <div class="pl-cena pl-empurra" style=${{ '--n': Math.max(1, itens.length), '--corpo': corpo.toFixed(1), '--grande': (88 / (total.length * 0.58 * corpo)).toFixed(2) }}>
      <h3 class="pl-total"><b>${total}</b><span>${d.total_comuns === 1 ? 'artista em comum' : 'artistas em comum'}</span></h3>
      <ol class="pl-pistas">${itens.map((c, k) => {
        const p = c.plays_a / (c.plays_a + c.plays_b || 1), lado = Math.sign(c.plays_a - c.plays_b);
        // O número encolhe até caber na própria barra; se nem pequeno cabe, vai para a linha do nome.
        const corpoNum = (parte, plays) => Math.min(9, (63 * parte - 6) / (fmtNum(plays).length * 0.52));
        const [cA, cB] = [corpoNum(p, c.plays_a), corpoNum(1 - p, c.plays_b)], dentroA = cA >= 5, dentroB = cB >= 5;
        const barra = (l, nome, plays, dentro) => html`<span class=${`pl-barra ${l}${lado ? ((l === 'a') === (lado > 0) ? ' ganhou' : ' perdeu') : ''}`}
          style=${{ '--q': (l === 'a' ? p : 1 - p).toFixed(4), '--num': (l === 'a' ? cA : cB).toFixed(2) }}>${dentro && html`<small>${nome}</small><b>${fmtNum(plays)}</b>`}</span>`;
        const fora = (l, nome, plays) => html`<span class=${`pl-fora ${l}`}><small>${nome}</small> ${fmtNum(plays)}</span>`;
        return html`<li class="pl-pista" style=${{ '--k': k, '--p': p.toFixed(4), '--lado': lado }}>
          <div class=${`pl-pista-topo${dentroA ? '' : ' direita'}`}>${!dentroA && fora('a', d.a.nome, c.plays_a)}<${Cabe} classe="pl-pista-nome" texto=${c.nome} />${!dentroB && fora('b', d.b.nome, c.plays_b)}</div>
          <div class="pl-teima"><div class="pl-cordao">
            ${barra('a', d.a.nome, c.plays_a, dentroA)}
            <${Capa} item=${c} tipo="artista" classe="pl-pista-capa" />
            ${barra('b', d.b.nome, c.plays_b, dentroB)}
          </div></div>
        </li>`;
      })}</ol>
      <${Cabe} tag="p" classe=${`pl-placar ${lado}`} texto=${frase} />
      <p class="pl-nota">${itens.length === 1 ? 'Em plays, no período comparado.' : `Os ${itens.length} mais fortes na soma dos dois, em plays.`}</p>
    </div>
  <//>`;
}

/* ---------- 2. Horários: os dois nomes dormem e levantam conforme a hora. ---------- */
const DIA = 10, COMECA = 0.6, HORA = 0.27; // segundos: o story, o início do dia e cada hora
const pct = (s) => `${((s / DIA) * 100).toFixed(2)}%`;

// Os keyframes saem dos dados: 24 horas, um ângulo e uma luz por hora; no fim, os dois ficam de pé.
function quadrosDoSono(id, plays, giro) {
  const maior = Math.max(...plays) || 1, v = plays.map((x) => x / maior), fim = COMECA + 24 * HORA;
  const passo = (f) => v.map((_, h) => `${pct(COMECA + (h + 0.7) * HORA)} { ${f(h)} }`).join(' ');
  return `@keyframes pl-zz-${id} { 0% { opacity: 0; } ${passo((h) => `opacity: ${v[h] < 0.12 ? 1 : 0};`)} ${pct(fim)}, 100% { opacity: 0; } }
    @keyframes pl-sono-${id} { 0%, ${pct(COMECA)} { rotate: 0deg; } ${passo((h) => `rotate: ${(giro * 90 * v[h]).toFixed(1)}deg;`)}
      ${pct(fim + 0.35)} { rotate: ${giro * 96}deg; } ${pct(fim + 0.6)} { rotate: ${giro * 87}deg; } ${pct(fim + 0.85)}, 100% { rotate: ${giro * 90}deg; } }
    ${[['nivel', 1], ['fundo', -1]].map(([nome, s]) => `@keyframes pl-${nome}-${id} { 0%, ${pct(COMECA)} { translate: 0 ${s * 100}%; }
      ${passo((h) => `translate: 0 ${(s * 100 * (1 - v[h])).toFixed(1)}%;`)} ${pct(fim + 0.35)}, 100% { translate: 0 0%; } }`).join('\n')}`;
}

// Nome numa linha só, no maior tamanho que ainda cabe em pé no quarto.
function useEncherQuarto(ref, deps) {
  useLayoutEffect(() => {
    const quarto = ref.current, cena = quarto?.closest('.pl-cena');
    if (!cena) return undefined;
    const ajustar = () => {
      const u = cena.clientWidth / 100;
      if (!u) return;
      quarto.style.setProperty('--f', '10');
      const largura = quarto.querySelector('.pl-dorme').scrollWidth / u, sobra = Math.min(58, quarto.clientHeight / u - 10.5);
      quarto.style.setProperty('--f', Math.min(36, (10 * sobra) / largura).toFixed(2));
    };
    ajustar();
    document.fonts?.ready.then(ajustar);
    const obs = new ResizeObserver(ajustar); obs.observe(cena);
    return () => obs.disconnect();
  }, deps);
}

function Quarto({ pessoa, lado }) {
  const caixa = useRef(null);
  useEncherQuarto(caixa, [pessoa.nome]);
  const camada = (acesa) => html`<div class=${`pl-camada${acesa ? ' acesa' : ''}`} aria-hidden=${acesa ? 'true' : undefined}><div class="pl-fundo">
    <p class="pl-pico"><b>${pessoa.pico_hora}h</b><small>pico de ${pessoa.nome}</small></p>
    <span class="pl-cai" aria-hidden="true"><span class="pl-dorme">${pessoa.nome}</span>${!acesa && html`<span class="pl-zz"><i>z</i><i>z</i><i>z</i></span>`}</span>
  </div></div>`;
  const pico = COMECA + (pessoa.pico_hora + 0.5) * HORA, vao = COMECA + 24 * HORA + 0.35 - pico - 0.8;
  return html`<div ref=${caixa} class=${`pl-quarto ${lado}${vao > 0.4 ? ' volta' : ''}`} style=${{ '--pico': seg(pico), '--vao': seg(vao) }}>${camada(false)}${camada(true)}</div>`;
}

export function RelogiosPiloto({ d, i }) {
  return html`<${Slide} tipo="relogios" classe="st-duo st-mundo pl" i=${i}>
    <style>${quadrosDoSono('a', d.a.plays_por_hora, -1)}${quadrosDoSono('b', d.b.plays_por_hora, 1)}</style>
    <div class="pl-cena pl-noite" style=${{ '--comeca': seg(COMECA), '--dia': seg(24 * HORA) }}>
      <div class="pl-relogio">
        <${Cabe} tag="h3" classe="pl-frase" texto=${fraseRelogios(d.a.pico_hora, d.b.pico_hora)} />
        <div class="pl-visor" aria-hidden="true">
          <div class="pl-hora"><div>${Array.from({ length: 24 }, (_, h) => html`<b>${h}h</b>`)}</div></div>
          <div class="pl-lado"><small>Quem está ouvindo?</small><div class="pl-turno"><div>${['madrugada', 'manhã', 'tarde', 'noite'].map((t) => html`<b>${t}</b>`)}</div></div></div>
        </div>
      </div>
      <${Quarto} pessoa=${d.a} lado="a" /><${Quarto} pessoa=${d.b} lado="b" />
    </div>
  <//>`;
}

/* ---------- 3. Eras: "era Fulano, era Beltrano"... até a barra apagar o "ra" e virar o acento de "é". ---------- */
const FAIXA = { fiel: 'baixa', mudou: 'alta', camaleao: 'alta' };
const anos = (e) => (e.de === e.ate ? String(e.de) : `${e.de}–${String(e.ate).slice(2)}`);

export function ErasPiloto({ d, i, ativo }) {
  const generos = useFixo(useContext(GenerosCtx), ativo);
  const { lista, veredito } = eras(d.anos, generos || undefined);
  const antigas = lista.slice(0, -1), atual = lista.at(-1);
  // Cada era fica o tempo proporcional aos anos dela, dentro de um total fixo.
  const total = antigas.reduce((s, e) => s + e.ate - e.de + 1, 0) || 1, orcamento = Math.min(4.4, 1.6 * antigas.length);
  const folga = Math.min(0.2, 1 / (antigas.length || 1)); // o nome novo espera a placa do anterior pousar
  let t = 0.55;
  const tempos = antigas.map((e) => { const ini = t, dur = Math.max(0.5, (orcamento * (e.ate - e.de + 1)) / total); t += dur + folga; return { ini, dur }; });
  const v = VEREDITO_ERAS[veredito];
  return html`<${Slide} tipo="eras" classe="st-mundo pl pl-violeta" faixa=${FAIXA[veredito]} i=${i}>
    <div class="pl-cena pl-eras" style=${{ '--vira': seg(t + 0.95), '--m': Math.max(1, antigas.length),
      '--tremores': [...tempos.map((x) => x.ini), t].map((s) => `pl-tremor .34s ${seg(s + 0.16)}`).join(', ') }}>
      <p class="sr-only">${antigas.map((e) => `Era ${e.rotulo}, ${anos(e)}. `).join('')}Agora é ${atual.rotulo}, desde ${atual.de}.</p>
      <div class="pl-era" aria-hidden="true"><b class="pl-e">e</b><span class="pl-ra"><span><b class="pl-r">r</b><b class="pl-a">a</b></span></span><i class="pl-acento"></i></div>
      <p class="pl-desde" aria-hidden="true"><small>desde</small><b>${atual.de}</b></p>
      <div class="pl-corpo"><div class="pl-nomes" aria-hidden="true">
        ${antigas.map((e, k) => html`<${Cabe} classe="pl-nome passa" style=${{ '--ini': seg(tempos[k].ini), '--sai-em': seg(tempos[k].ini + tempos[k].dur - 0.2) }} texto=${html`${e.rotulo}<small>${anos(e)}</small>`} />`)}
        <${Cabe} classe="pl-nome fica" style=${{ '--ini': seg(t) }} texto=${atual.rotulo} />
      </div>
      <p class="pl-veredito"><b>${v.titulo}.</b> ${antigas.length ? `${lista.length} eras em ${atual.ate - lista[0].de + 1} anos.` : v.frase(lista)}</p>
      <ol class=${`pl-pilha${antigas.length > 4 ? ' densa' : ''}`} aria-hidden="true">${antigas.map((e, k) => html`<li style=${{ '--k': k, '--l': anos(e).length + e.rotulo.length + 1, '--c': `var(--logo-${(k % 4) + 1})`, '--ini': seg(tempos[k].ini + tempos[k].dur - 0.03) }}><span><em>${anos(e)}</em> ${e.rotulo}</span></li>`)}</ol></div>
      <p class="pl-nota">${lista.some((e) => e.tipo === 'genero') ? 'Gêneros estimados por IA a partir dos seus artistas mais ouvidos.' : 'Cada era é o seu artista nº 1, ano a ano.'}</p>
    </div>
  <//>`;
}
