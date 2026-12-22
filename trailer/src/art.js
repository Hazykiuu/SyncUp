// Everything flat is drawn here on canvases: the story, labels, letters.
import { BRAND } from './brand.js'; import figtree from '../assets/Figtree.ttf'; import { THREE, PAL, W, H, col } from './core.js';
export const loadFonts = async () => { const f = new FontFace('Fig', `url(${figtree})`, { weight: '300 900' }); await f.load(); document.fonts.add(f); };
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext('2d')]; };
export const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
export const font = (g, px, w = 800, tr = -.045) => { g.font = `${w} ${px}px Fig`; g.letterSpacing = (tr * px).toFixed(3) + 'px'; g.fontKerning = 'normal'; g.textBaseline = 'alphabetic'; };
export const imgTex = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const [c, g] = cv(i.width, i.height); g.drawImage(i, 0, 0); ok(tex(c)); }; i.onerror = no; i.src = src; });
// the unrevealed "Dupla" story; bars, people and button are separate live pieces on top (src/story.js)
export function storyArt(w, h) {
  const K = 4, [c, g] = cv(w * K, h * K); g.scale(K, K); g.fillStyle = PAL.violet; g.fillRect(0, 0, w, h);
  const n = 7, m = 16, gap = 4, sw = (w - m * 2 - gap * (n - 1)) / n; for (let i = 0; i < n; i++) { g.fillStyle = i ? 'rgb(255 255 255/.32)' : '#fff'; g.beginPath(); g.roundRect(m + i * (sw + gap), 16, sw, 3.4, 2); g.fill(); }
  g.textAlign = 'center'; g.fillStyle = '#fff'; font(g, 36, 900, -.035); g.fillText('Qual é a nossa', w / 2, 240); g.fillText('sintonia?', w / 2, 277);
  g.fillStyle = 'rgb(255 255 255/.72)'; font(g, 14, 600, 0); g.fillText('Exemplo · Dupla', w / 2, h - 24); return tex(c);
}
// the centre label of the record on the landing page (site/assets/disco.svg)
export function label(bg, fg) {
  const [c, g] = cv(720, 720); g.fillStyle = bg; g.fillRect(0, 0, 720, 720); g.translate(360, 360); g.scale(4.44, 4.44); g.strokeStyle = fg; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 73, 0, 7); g.stroke();
  g.lineCap = 'round'; g.lineWidth = 7; for (const [x, h] of [[-18, 13], [-6, 26], [6, 9], [18, 19]]) { g.beginPath(); g.moveTo(x, -29); g.lineTo(x, -29 - h); g.stroke(); }
  g.lineCap = 'butt'; g.lineWidth = 3; for (const [y, w] of [[29, 47], [36, 39], [43, 22]]) { g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); } return tex(c);
}
// ---------- sprites: a quad with a colour and an alpha picture ----------
const vs = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export const inkMat = (map, c) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: map }, c: { value: col(c) }, o: { value: 1 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D m;uniform vec3 c;uniform float o;varying vec2 v;void main(){float a=texture2D(m,v).a*o;if(a<.002)discard;gl_FragColor=vec4(c,a);}' });
export const picMat = map => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: map }, o: { value: 1 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D m;uniform float o;varying vec2 v;void main(){vec4 t=texture2D(m,v);if(t.a<.002)discard;gl_FragColor=vec4(t.rgb,t.a*o);}' });
const plane = new THREE.PlaneGeometry(1, 1); let order = 10;
export function sprite(w, h, draw, o = {}) { const k = o.k || 2, [c, g] = cv(w * k, h * k); g.scale(k, k); draw(g, w, h); const m = new THREE.Mesh(plane, o.c ? inkMat(tex(c, false), o.c) : picMat(tex(c))); m.scale.set(w, h, 1); m.renderOrder = o.order ?? order++; const n = new THREE.Group(); n.add(m); n.userData = { m, w, h, o: v => { m.material.uniforms.o.value = v; n.visible = v > .002; } }; return n; }
// a line of type as separate letters; origin = left end of the baseline
export function word(str, px, c, o = {}) {
  const wgt = o.w || 800, tr = o.tr ?? -.05, [, g] = cv(8, 8); font(g, px, wgt, tr); const out = new THREE.Group(), pad = px * .3; let L = []; const total = g.measureText(str).width - tr * px;
  [...str].forEach((ch, i) => { const x1 = g.measureText(str.slice(0, i + 1)).width, cw = g.measureText(ch).width, x = x1 - cw; if (ch === ' ') return; const w = cw - tr * px + pad * 2, h = px * 1.5; const s = sprite(w, h, q => { font(q, px, wgt, tr); q.fillStyle = '#000'; q.fillText(ch, pad, px * 1.05); }, { c, k: o.k || 2, order: o.order }); s.userData.m.position.set(w / 2 - pad - (cw - tr * px) / 2, px * 1.05 - h / 2, 0); s.userData.x = x + (cw - tr * px) / 2; s.position.x = s.userData.x; s.userData.ch = ch; L.push(s); out.add(s); });
  out.userData = { L, width: total }; return out;
}
// a stroke that can draw itself: points -> ribbon with a length coordinate
export function stroke(pts, width, c, order = 9) {
  const cur = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal'), n = 360, P = cur.getSpacedPoints(n), pos = [], uv = [], id = [], ctr = [];
  P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, w = width * (typeof pts.w === 'function' ? pts.w(i / n) : 1) / 2 + 2; for (const s of [-1, 1]) { pos.push(p.x - dy / l * w * s, p.y + dx / l * w * s, 0); uv.push(i / n, s); ctr.push(p.y); } if (i < n) { const k = i * 2; id.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('cy', new THREE.Float32BufferAttribute(ctr, 1)); g.setIndex(id);
  const len = cur.getLength(), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, k0: { value: 0 }, c: { value: col(c) }, r: { value: width / 2 / len }, o: { value: 1 }, amp: { value: 1 } }, vertexShader: 'attribute float cy;uniform float amp;varying vec2 v;void main(){v=uv;vec3 p=position;p.y+=cy*(amp-1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float k,k0,r,o;uniform vec3 c;varying vec2 v;void main(){float e=max((v.x-k+r)/r,(k0+r-v.x)/r);float d=length(vec2(max(e,0.),v.y));float a=1.-smoothstep(1.-fwidth(d),1.,d);if(k<=k0||a<.003)discard;gl_FragColor=vec4(c,a*o);}' }));
  m.renderOrder = order; m.frustumCulled = false; return m;
}
// soft shadow of a rounded box
export function shadow(w, h, r, blur, c = '#1a2a1e', order = 5) { const p = blur * 3, m = new THREE.Mesh(plane, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: new THREE.Vector2(w, h) }, f: { value: new THREE.Vector2(w + p * 2, h + p * 2) }, r: { value: r }, b: { value: blur }, o: { value: .3 }, c: { value: col(c) } }, vertexShader: vs, fragmentShader: 'uniform vec2 s,f;uniform float r,b,o;uniform vec3 c;varying vec2 v;void main(){vec2 p=(v-.5)*f;float R=r+b*.9;vec2 q=abs(p)-(s*.5-r)+0.;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;float a=1./(1.+exp(d/b*2.6));gl_FragColor=vec4(c,a*o);}' })); m.scale.set(w + p * 2, h + p * 2, 1); m.renderOrder = order; return m; }
// one bar of the logo: a flat capsule whose size can change every frame
export function bar(c, order, depthTest = true) {
  const m = new THREE.Mesh(plane, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest, uniforms: { c: { value: col(c) }, s: { value: new THREE.Vector2(1, 1) }, o: { value: 1 } }, vertexShader: vs, fragmentShader: 'uniform vec3 c;uniform vec2 s;uniform float o;varying vec2 v;void main(){vec2 p=(v-.5)*(s+4.);float r=min(s.x,s.y)*.5;vec2 q=abs(p)-(s*.5-r);float d=length(max(q,0.))-r,f=fwidth(p.x)*.7;float a=(1.-smoothstep(-f,f,d))*o;if(a<.004)discard;gl_FragColor=vec4(c,a);}' }));
  m.renderOrder = order; m.userData.set = (x, y, w, h, z = m.position.z) => { m.position.set(x, y, z); m.scale.set(w + 4, h + 4, 1); m.material.uniforms.s.value.set(w, h); }; return m;
}
