// node scripts/build.mjs [out.html]   bundles src/ and assets/ into one offline HTML file, licences included
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.resolve(process.argv[2] || path.join(root, 'film.html'));
const r = await build({ entryPoints: [path.join(root, 'src/main.js')], bundle: true, minify: true, format: 'iife', write: false, loader: { '.ttf': 'dataurl', '.jpg': 'dataurl', '.m4a': 'dataurl' }, legalComments: 'none' });
const lic = ['three', 'figtree'].map(n => n + '\n' + fs.readFileSync(path.join(root, `assets/LICENSE-${n}.txt`), 'utf8')).join('\n\n').replace(/--/g, '- -');
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
fs.writeFileSync(out, fs.readFileSync(path.join(root, 'scripts/page.html'), 'utf8').replace('/*BUNDLE*/', () => js).replace('</html>', () => `</html>\n<!-- Third-party licences\n${lic}\n-->`));
console.log(out, (fs.statSync(out).size / 1e6).toFixed(2) + ' MB');
