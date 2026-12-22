import { accumulate, post, DUR, B, PAL } from './core.js'; import { loadFonts, label, imgTex } from './art.js'; import { buildWorld, envTex } from './world.js'; import { buildRing, OPEN, COVER } from './ring.js'; import { buildFinale } from './finale.js'; import { play } from './live.js';
import wrapped from '../assets/wrapped.jpg'; import match from '../assets/match.jpg'; import batalha from '../assets/batalha.jpg';
(async () => { try {
  await loadFonts(); const shots = { wrapped: await imgTex(wrapped), match: await imgTex(match), batalha: await imgTex(batalha) };
  const env = envTex(), w = buildWorld(env, shots), ring = buildRing(), fin = buildFinale(env, [label('#faafc9', PAL.wine), label(PAL.lilac, PAL.violet), label('#ffb98a', PAL.copper)], shots);
  let now = 0; const draw = t => { const b = t / B;
    if (b < 13.0) { w.draw(t); if (b > 12.02) ring.overlay(b, w.screenBars(t)); }
    else if (b < 13.55) { ring.draw(t); ring.overlay(b, null); }
    else if (b < COVER) ring.draw(t, { t0: now });
    else { fin.draw(t); if (b < OPEN + 1.7) ring.draw(t, { over: true }); if (fin.over(b)) fin.end(t); } };
  window.renderAt = (t, n = 32) => { const b = t / B; now = t; post.bloom = b > 13 ? ring.bloom(b) : 0; accumulate(t, n, draw); }; window.DUR = DUR; window.renderAt(0, 1); window.ready = true; if (!location.search.includes('render')) play(window.renderAt);
} catch (e) { console.error(e.stack || e); } })();
