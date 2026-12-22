// Clock, easing, renderer with accumulated samples (motion blur + lens blur + soft shadows), pixel-space camera.
import * as THREE from 'three'; import { BRAND } from './brand.js';
export { THREE };
export const W = 1920, H = 1080, BPM = 125, B = 60 / BPM, BEATS = 29, DUR = B * BEATS, D = 2400;
export const PAL = BRAND.colors;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const E = { io: x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, out: x => 1 - (1 - x) ** 3, out5: x => 1 - (1 - x) ** 5, in: x => x ** 3, ioq: x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2, sm: x => x * x * (3 - 2 * x), expo: x => x >= 1 ? 1 : 1 - 2 ** (-10 * x), io5: x => x < .5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2 };
// damped spring 0 -> 1. f = swings per second, z = damping
export const spring = (t, f = 2.2, z = .55) => { if (t <= 0) return 0; const w = 2 * Math.PI * f, d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); };
export const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const col = c => new THREE.Color(c);
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export const canvas = document.getElementById('film');
export const gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
gl.setPixelRatio(1); gl.setSize(W, H, false); gl.autoClear = false; gl.toneMapping = THREE.NoToneMapping;
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
export const camera = new THREE.PerspectiveCamera(2 * Math.atan(H / 2 / D) * 180 / Math.PI, W / H, 40, 9000);
// a view = where the lens is, what it looks at, roll, focal zoom, aperture (px) and focus distance
export const view = (pos, look, o = {}) => ({ pos: new THREE.Vector3(...pos), look: new THREE.Vector3(...look), roll: o.roll || 0, fov: o.fov || 2 * Math.atan(H / 2 / D) * 180 / Math.PI, ap: o.ap || 0, focus: o.focus || 0 });
export const mixView = (a, b, k) => ({ pos: a.pos.clone().lerp(b.pos, k), look: a.look.clone().lerp(b.look, k), roll: lerp(a.roll, b.roll, k), fov: lerp(a.fov, b.fov, k), ap: lerp(a.ap, b.ap, k), focus: lerp(a.focus || a.pos.distanceTo(a.look), b.focus || b.pos.distanceTo(b.look), k) });
export const smp = { x: 0, y: 0, lx: 0, ly: 0, i: 0, n: 1, ap: 1 };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
export function applyView(v, cam = camera) {
  cam.fov = v.fov; cam.up.set(Math.sin(v.roll), Math.cos(v.roll), 0); cam.position.copy(v.pos); cam.lookAt(v.look); cam.updateMatrixWorld();
  const f = v.focus || v.pos.distanceTo(v.look), h = Math.tan(v.fov * Math.PI / 360) * f, w = h * W / H;
  // lens sample: move the eye sideways, shear the frustum so that the focus plane stays put
  const ax = smp.lx * v.ap * smp.ap, ay = smp.ly * v.ap * smp.ap; cam.matrixWorld.extractBasis(v1, v2, v3); cam.position.addScaledVector(v1, ax).addScaledVector(v2, ay); cam.updateMatrixWorld();
  const n = cam.near, k = n / f, jx = smp.x * 2 * w / W, jy = smp.y * 2 * h / H;
  cam.projectionMatrix.makePerspective((-w - ax + jx) * k, (w - ax + jx) * k, (h - ay + jy) * k, (-h - ay + jy) * k, n, cam.far, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  return cam;
}
// ---------- accumulation ----------
const opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
export const rt = new THREE.WebGLRenderTarget(W, H, { ...opt, samples: 4 });
const acc = new THREE.WebGLRenderTarget(W, H, { ...opt, type: THREE.FloatType, depthBuffer: false });
const bl = [0, 1, 2, 3].flatMap(i => [0, 1].map(() => new THREE.WebGLRenderTarget(W >> (i + 1), H >> (i + 1), { ...opt, depthBuffer: false })));
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(); quad.frustumCulled = false; qs.add(quad);
const fs = (frag, u, o = {}) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + frag, ...o });
const add = fs('uniform sampler2D a;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(a,v).rgb,vec3(12.))*k,k);}', { a: { value: null }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
const down = fs('uniform sampler2D a;uniform vec2 d;uniform float th;void main(){vec4 s=vec4(0.);for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);vec3 c=texture2D(a,v+d*float(i)).rgb;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.6,l);}s+=vec4(c,1.)*g;}gl_FragColor=vec4(s.rgb/s.a,1.);}', { a: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } });
const fin = fs(`uniform sampler2D a,b0,b1,b2,b3;uniform float bloom,seed,vig;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=texture2D(a,v).rgb;c+=bloom*(texture2D(b0,v).rgb*.35+texture2D(b1,v).rgb*.3+texture2D(b2,v).rgb*.25+texture2D(b3,v).rgb*.3);
vec2 q=v-.5;c*=1.-vig*dot(q,q);c=mix(c,1.-(1.-.9)*exp(-(c-.9)/.1),step(.9,c));c=clamp(c,0.,1.);
c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+seed)+h(gl_FragCoord.xy*1.7+seed+9.)-1.)/255.*.9;gl_FragColor=vec4(c,1.);}`, { a: { value: acc.texture }, b0: { value: bl[0].texture }, b1: { value: bl[2].texture }, b2: { value: bl[4].texture }, b3: { value: bl[6].texture }, bloom: { value: 0 }, seed: { value: 0 }, vig: { value: 0 } });
const pass = (m, target) => { quad.material = m; gl.setRenderTarget(target); gl.render(qs, quadCam); };
export const post = { bloom: 0, vig: 0 };
export const SHUTTER = 1 / 60;
// draw(t) must render the whole film at time t into the bound target
export function accumulate(t, n, draw, shutter = SHUTTER) {
  const r0 = (t * 977.13) % 1; smp.n = n; smp.ap = Math.min(1, n / 14); gl.setRenderTarget(acc); gl.setClearColor(0, 0); gl.clear();
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * (halton(i + 1, 3) + r0), r = Math.sqrt((i + .5) / n); smp.i = i;
    smp.x = n > 1 ? halton(i + 1, 2) - .5 : 0; smp.y = n > 1 ? halton(i + 1, 5) - .5 : 0; smp.lx = n > 1 ? Math.cos(a) * r : 0; smp.ly = n > 1 ? Math.sin(a) * r : 0;
    const k = n > 1 ? ((halton(i + 1, 7) * 1.0 + i / n) % 1) - .5 : 0;
    gl.setRenderTarget(rt); draw(clamp(t + ((i + .5) / n - .5) * (n > 1 ? shutter : 0), 0, DUR - 1e-4));
    add.uniforms.a.value = rt.texture; add.uniforms.k.value = 1 / n; pass(add, acc);
  }
  if (post.bloom > .001) for (let i = 0; i < 4; i++) {
    const w = W >> (i + 1), h = H >> (i + 1); down.uniforms.th.value = i ? 0 : .55; down.uniforms.a.value = i ? bl[(i - 1) * 2].texture : acc.texture; down.uniforms.d.value.set(1 / w, 0); pass(down, bl[i * 2 + 1]);
    down.uniforms.th.value = 0; down.uniforms.a.value = bl[i * 2 + 1].texture; down.uniforms.d.value.set(0, 1 / h); pass(down, bl[i * 2]);
  }
  fin.uniforms.bloom.value = post.bloom; fin.uniforms.vig.value = post.vig; fin.uniforms.seed.value = (t * 60 | 0) % 97; pass(fin, null);
}
