// node stills.mjs <html> <outdir> <times: a,b,c or a:b:step, "b" suffix = beats> [samples] [quality]
import fs from 'fs'; import path from 'path'; import { open } from './chrome.mjs';
const [html, out, list, n = '16', q = '.9'] = process.argv.slice(2), num = s => s.endsWith('b') ? parseFloat(s) * .48 : +s;
const times = list.split(',').flatMap(s => { if (!s.includes(':')) return [num(s)]; const [a, b, d] = s.split(':').map(num), o = []; for (let t = a; t <= b + 1e-6; t += d) o.push(t); return o; });
fs.mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open(path.resolve(html), '?render=1'); const t0 = Date.now();
if (!errors.some(e => /PAGEERROR|NOT READY/.test(e))) for (const t of times) { const d = await page.evaluate((t, n, q) => { window.renderAt(t, n); return document.getElementById('film').toDataURL('image/jpeg', q); }, t, +n, +q); fs.writeFileSync(path.join(out, 't' + t.toFixed(3).padStart(6, '0') + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); }
console.log(times.length + ' stills in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); if (errors.length) console.log([...new Set(errors)].slice(0, 4).join('\n---\n')); await browser.close();
