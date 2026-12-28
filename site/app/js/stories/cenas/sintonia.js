// Cena "Sintonia" (Stories vivos · Barras e palavras): "Agora? Agora? Agora!" sobre campo ameixa (#24101c).
// As pílulas de A e B cruzam duas vezes sem se encontrar e batem de frente na terceira revelando a pílula rosa.
import { html } from 'preact-htm';
import { aprox, fmtNum, NOTA_APROX } from '../logica.js';
import { Cabe, Slide } from '../base.js';

// Formatação dos minutos em sintonia: abaixo de 0,5 min vira "menos de 1" + "minuto" (nunca exibe "0").
export function formatarMinutosSintonia(minutos) {
  const m = Number(minutos) || 0;
  if (m < 0.5) {
    return { texto: 'menos de 1', unidade: 'minuto', curto: 'menos de 1 minuto' };
  }
  const inteiro = Math.round(m);
  const texto = fmtNum(inteiro);
  const unidade = inteiro === 1 ? 'minuto ao mesmo tempo' : 'minutos ao mesmo tempo';
  return { texto, unidade, curto: `${texto} ${unidade}` };
}

// Texto de "quase juntos" usado APENAS quando momentos === 0 (singular para 1, vazio para 0).
export function textoQuaseSemMomentos(quase) {
  const n = Math.max(0, Math.round(Number(quase) || 0));
  if (!n) return '';
  return `${fmtNum(n)} ${n === 1 ? 'vez' : 'vezes'} a mesma música com até 1 h de diferença.`;
}

// Cronograma da cena (em segundos): quadro final completo em 5,85 s (58,5% de 10 s; <= 70%).
export function cronogramaSintonia() {
  return { dur: 10, impacto: 3.25, rosaFim: 3.8, fim: 5.85, laco: 6.2 };
}

export function Sintonia({ d, i }) {
  const s = d.sintonia;
  if (!s) return null;

  const temMomentos = s.momentos > 0;
  const min = formatarMinutosSintonia(s.minutos);
  const pre = aprox(d.aproximado);
  const numExibido = `${pre}${min.texto}`;
  const menosDeUm = min.texto === 'menos de 1';
  const momentosTxt = `${fmtNum(s.momentos)} ${s.momentos === 1 ? 'momento' : 'momentos'}`;
  const temHora = s.hora_favorita != null;
  const temDia = Boolean(s.dia_favorito);
  const quaseTxt = temMomentos ? '' : textoQuaseSemMomentos(s.quase);
  const nota = `Ao mesmo tempo = a mesma faixa tocando para os dois, com pelo menos 30 s em comum.${d.aproximado ? ` ${NOTA_APROX}` : ''}`;

  const resumoSr = temMomentos
    ? `Play ao mesmo tempo? ${d.a.nome} e ${d.b.nome}: ${pre}${min.curto}. ${momentosTxt} com a mesma música.${temHora ? ` Hora favorita: ${s.hora_favorita}h.` : ''}${temDia ? ` Dia favorito: ${s.dia_favorito}.` : ''} ${nota}`
    : `Play ao mesmo tempo? ${d.a.nome} e ${d.b.nome}: Nunca ao mesmo tempo.${quaseTxt ? ` ${quaseTxt}` : ''} ${nota}`;

  return html`<${Slide} tipo="sintonia" classe="st-duo st-mundo sv" i=${i}>
    <div class=${`sv-cena sv-sintonia${temMomentos ? ' sv-si-bate' : ' sv-si-vazio'}`}>
      <p class="sr-only">${resumoSr}</p>

      <header class="sv-si-topo" aria-hidden="true">
        <h3 class="sv-si-titulo">Play ao mesmo tempo?</h3>
        <div class="sv-si-cues">
          <span class="sv-si-cue sv-si-cue-1">Agora?</span>
          <span class="sv-si-cue sv-si-cue-2">Agora?</span>
          <span class="sv-si-cue sv-si-cue-3">${temMomentos ? 'Agora!' : 'Agora?'}</span>
        </div>
      </header>

      <div class="sv-si-palco" aria-hidden="true">
        <div class="sv-si-trilho sv-si-trilho-a">
          <div class="sv-si-espia-a">
            <span class="sv-si-pilula sv-si-a"><b>${d.a.nome}</b></span>
          </div>
        </div>

        <div class="sv-si-trilho sv-si-trilho-b">
          <div class="sv-si-espia-b">
            <span class="sv-si-pilula sv-si-b"><b>${d.b.nome}</b></span>
          </div>
        </div>

        ${temMomentos
          ? html`<div class="sv-si-rosa">
              <div class="sv-si-rosa-pulso">
                <${Cabe} tag="p" classe=${`sv-si-mega${menosDeUm ? ' sv-si-menos' : ''}`} texto=${numExibido} />
                <p class="sv-si-unidade">${min.unidade}</p>
              </div>
            </div>`
          : html`<div class="sv-si-nunca">
              <${Cabe} tag="p" classe="sv-si-nunca-titulo" texto="Nunca ao mesmo tempo." />
              ${quaseTxt && html`<p class="sv-si-quase">${quaseTxt}</p>`}
            </div>`}
      </div>

      ${temMomentos && html`<div class="sv-si-dados" aria-hidden="true">
        <p class="sv-si-momentos"><strong>${momentosTxt}</strong> com a mesma música</p>
        ${(temHora || temDia) && html`<div class="sv-si-fatos">
          ${temHora && html`<div><b>${s.hora_favorita}h</b><span>hora favorita</span></div>`}
          ${temDia && html`<div><b>${s.dia_favorito}</b><span>dia favorito</span></div>`}
        </div>`}
      </div>`}

      <p class="sv-nota" aria-hidden="true">${nota}</p>
    </div>
  <//>`;
}
