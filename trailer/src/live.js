// The page plays itself: silent at first, "Sound on" starts the score from the same moment, a click pauses.
import music from '../assets/score.m4a'; import { DUR } from './core.js';
export function play(draw) {
  const au = new Audio(music), pad = document.getElementById('pad'), sb = document.getElementById('sound'); let base = performance.now(), held = 0, on = true, snd = false, n = 6, last = base, avg = 16;
  const now = () => on ? ((performance.now() - base) / 1000) % DUR : held; window.playing = now; window.samples = () => n;
  const sync = () => { if (snd && on) { au.currentTime = now(); au.play().catch(() => { snd = false; sb.textContent = 'Ligar som'; }); } else au.pause(); };
  sb.onclick = () => { snd = !snd; sb.textContent = snd ? 'Desligar som' : 'Ligar som'; if (snd && on) { base = performance.now(); } sync(); };
  pad.onclick = () => { if (on) { held = now(); on = false; } else { base = performance.now() - held * 1000; on = true; } pad.setAttribute('aria-label', on ? 'Pausar' : 'Tocar'); sync(); if (!on) draw(held, 48); };
  let prev = 0; const loop = () => { requestAnimationFrame(loop); if (!on) return; const p = performance.now(); avg += (Math.min(100, p - last) - avg) * .06; last = p; if (avg > 21 && n > 2) { n--; avg = 17; } else if (avg < 17.4 && n < 12 && Math.random() < .03) n++; const t = now(); if (snd) { if (t < prev) { au.currentTime = t; au.play().catch(() => 0); } else if (Math.abs(au.currentTime - t) > .08 && au.currentTime > 0 && au.currentTime < DUR - .2) base = performance.now() - au.currentTime * 1000; } prev = t; draw(t, n); }; loop();
}
