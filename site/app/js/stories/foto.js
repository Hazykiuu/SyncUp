// "Salvar este story": o story da tela vira PNG 1080×1920 (modern-screenshot, em vendor/, só baixada no clique).
import { html, useEffect, useState } from 'preact-htm';
import { compartilhar } from '../poster.js';

const LARGURA = 1080;
const quadro = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));

// Nome do arquivo pelo tipo do story (classe s-<tipo>): syncup-story-podio.png.
export function nomeDoArquivo(story) {
  const tipo = [...story.classList].find((c) => c.startsWith('s-'))?.slice(2) || 'story';
  return `syncup-story-${tipo.replace(/[^a-z0-9_-]/gi, '')}.png`;
}

// Estado final: revela a pergunta em dois tempos e termina as animações CSS (as infinitas seguem como estão).
// O Contador (JS) sobe sozinho; na cópia da foto ele leva o valor final (<data value>).
async function estadoFinal(story) {
  const toque = story.querySelector('.mn-toque');
  if (toque && !story.classList.contains('mn-revelado')) toque.click();
  await quadro();
  for (const a of story.getAnimations({ subtree: true })) {
    if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
  }
  await quadro();
}

export async function fotoDoStory(story) {
  await estadoFinal(story);
  const { domToBlob } = await import('../../vendor/modern-screenshot.mjs');
  return domToBlob(story, {
    scale: LARGURA / story.getBoundingClientRect().width,
    type: 'image/png',
    onCloneNode: (copia) => { for (const c of copia.querySelectorAll?.('data[value]') ?? []) c.textContent = c.value; },
    // Na foto não entram botões nem links (não funcionam numa imagem).
    filter: (n) => !(n instanceof Element && (n.matches('button, a, [data-interativo]'))),
  });
}

// `compacto` (faixa do palco): só o ícone, com nome acessível; o aviso cobre o story, então some em 5 s ou ao trocar de `story`.
export function SalvarStory({ alvo, story: atual, compacto = false }) {
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    if (!compacto || !aviso) return undefined;
    const t = setTimeout(() => setAviso(''), 5000);
    return () => clearTimeout(t);
  }, [aviso]);
  useEffect(() => { setAviso(''); }, [atual]);
  const salvar = async () => {
    const story = alvo.current?.querySelector('.st-slot.ativo section');
    if (!story) return;
    setOcupado(true); setAviso('');
    try {
      const como = await compartilhar(await fotoDoStory(story), nomeDoArquivo(story), 'Meu story no SyncUp');
      if (como === 'baixado') setAviso('Story salvo nos downloads.');
    } catch (e) { setAviso(`Não deu certo: ${e.message}`); } finally { setOcupado(false); }
  };
  const icone = html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="3" /><path d="m9 13 3 3 3-3" /><path d="M12 7v9" /></svg>`;
  const texto = ocupado ? 'Salvando…' : 'Salvar este story';
  if (compacto) return html`<button type="button" class="dock-mudo dock-story" aria-label=${texto} title=${texto} onClick=${salvar} disabled=${ocupado}>${icone}</button>${aviso && html`<p class="pc-aviso" role="status">${aviso}</p>`}`;
  return html`<button type="button" class="btn btn-borda superficie do-story" onClick=${salvar} disabled=${ocupado}>${icone}${texto}</button>${aviso && html`<p class="nota do-story" role="status">${aviso}</p>`}`;
}
