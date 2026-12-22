// Em telas menores, a faixa de áudio acompanha as ações sem cobrir o story.
import { html, useContext } from 'preact-htm';
import { definirMudo, ICONE, useSom } from '../som.js';
import { luzAmbiente } from './slides.js';
import { TelaAtiva } from './player.js';
import { usePalco } from './tela-cheia.js';

// `faixa`: o dock da faixa de baixo do palco no celular. Lá, o dock das ações não aparece (seriam dois).
export function Dock({ alvo, comSom = false, faixa = false }) {
  const ativo = useContext(TelaAtiva);
  const { trecho, tocando, mudo, semSom, falhou } = useSom();
  const ligar = falhou.get(alvo) ? 'Sem som agora. Tentar de novo' : 'Ligar capas e som';
  const palco = usePalco();
  if (!ativo || !comSom || (palco && !faixa)) return null;
  // Sem som no palco: o botão "Ligar capas e som" das ações está na outra tela, então a faixa tem o dela.
  // O evento chega ao SomStories dentro do toque, que é o que destrava o áudio.
  if (faixa && semSom.get(alvo)) return html`<div class="dock visivel dock-estado" role="status">
    <button type="button" class="dock-ligar" aria-label=${ligar} onClick=${() => alvo.current.dispatchEvent(new Event('som-ligar'))}>${ICONE.nota}<span>${ligar}</span></button>
  </div>`;
  if (!trecho) return html`<div class="dock visivel dock-estado">
    ${ICONE.nota}<span>${semSom.get(alvo) ?? 'Preparando o som…'}</span>
  </div>`;
  const t = trecho;
  return html`
    <div class="dock visivel" role="region" aria-label="Controles dos stories">
      <img class="dock-capa" src=${t.capa} alt="" width="100" height="100" crossorigin="anonymous" onLoad=${(e) => luzAmbiente(e.target)} />
      <span class="dock-faixa"><b>${t.faixa}</b><small>${t.artista} · trecho de 30 s</small></span>
      <span class=${`eq${tocando && !mudo ? ' tocando' : ''}`} aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      <span key=${t.url} class=${`dock-progresso${tocando ? '' : ' parado'}`} aria-hidden="true"><i></i></span>
      <button type="button" class="dock-mudo" aria-pressed=${mudo} aria-label=${mudo ? 'Ligar o som' : 'Silenciar'}
        onClick=${() => definirMudo(!mudo)}>${mudo ? ICONE.mudo : ICONE.som}</button>
    </div>`;
}
