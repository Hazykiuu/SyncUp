// "Salvar este story": o story da tela vira PNG 1080×1920 (modern-screenshot, em vendor/, só baixada no clique).
import { html, useEffect, useState } from 'preact-htm';
import { compartilhar } from '../poster.js';

const quadro = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));

// Nome do arquivo pelo tipo do story (classe s-<tipo>): syncup-story-podio.png.
export function nomeDoArquivo(story) {
  const tipo = [...story.classList].find((c) => c.startsWith('s-'))?.slice(2) || 'story';
  return `syncup-story-${tipo.replace(/[^a-z0-9_-]/gi, '')}.png`;
}

// A foto usa sua própria moldura 9:16, fora do palco (.pc). O player continua como estava.
async function esperarImagens(copia) {
  const imagens = [...copia.querySelectorAll('img')].map((img) => {
    img.loading = 'eager';
    if (img.decode) return img.decode().catch(() => {});
    if (img.complete) return;
    return new Promise((ok) => { img.onload = img.onerror = ok; });
  });
  let limite;
  try {
    await Promise.race([Promise.all(imagens), new Promise((ok) => { limite = setTimeout(ok, 2500); })]);
  } finally {
    clearTimeout(limite);
  }
}

export async function fotoDoStory(story) {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;left:-9999px;top:0;width:360px;height:640px;overflow:hidden;pointer-events:none;z-index:-1';
  host.innerHTML = `<div class="su-stories su-js st-player sv-foto"><div class="su-stories-frame"><div class="st-slot ativo quieto"></div></div></div>`;
  const copia = story.cloneNode(true);
  Object.assign(copia.style, { width: '360px', height: '640px', margin: '0', overflow: 'hidden', borderRadius: '0' });
  if (copia.matches('.mn-dois-tempos')) copia.classList.add('mn-revelado');
  for (const cena of copia.querySelectorAll('.mn-dois-tempos')) cena.classList.add('mn-revelado');
  for (const c of copia.querySelectorAll('data[value]')) c.textContent = c.value;
  const interativos = 'button, a, [data-interativo]';
  for (const el of copia.querySelectorAll(interativos)) el.remove();
  host.querySelector('.st-slot').append(copia);
  document.body.append(host);
  try {
    const { domToBlob } = await import('../../vendor/modern-screenshot.mjs');
    await Promise.all([document.fonts?.ready, esperarImagens(copia)]);
    await quadro();
    for (const a of copia.getAnimations?.({ subtree: true }) ?? []) {
      if (a.effect?.getComputedTiming().endTime === Infinity || !a.playbackRate) a.pause();
      else a.finish();
    }
    return await domToBlob(copia, {
      width: 360, height: 640, scale: 3, type: 'image/png',
      filter: (n) => !(n instanceof Element && n.matches(interativos)),
    });
  } finally {
    host.remove();
  }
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
