// Scene 3: the 4 bars of the logo -> 128 bars -> a ring of 486 pillars that plays the score and fills up to 93%.
import { BRAND } from './brand.js'; import { THREE, B, D, PAL, W, H, E, seg, lerp, clamp, spring, view, mixView, applyView, camera, gl, col, hash, post } from './core.js';
import { sprite, font, cv, tex, inkMat, bar } from './art.js'; import SPEC from '../assets/spectrum.json';
export const DROP = 20, OPEN = 21.62, COVER = 22.0, TOTAL = BRAND.total;
const raw = Uint8Array.from(atob(SPEC.data), c => c.charCodeAt(0)), NB = SPEC.bands;
const spec = (t, x) => { const f = clamp(t * SPEC.fps, 0, SPEC.frames - 1.001), i = f | 0, k = f - i, u = clamp(x, 0, 1) * (NB - 1.001), j = u | 0, m = u - j, g = (a, b) => raw[Math.min(a, SPEC.frames - 1) * NB + b] / 255; return lerp(lerp(g(i, j), g(i, j + 1), m), lerp(g(i + 1, j), g(i + 1, j + 1), m), k); };
const R0 = 640, GAP = 78, CNT = [128, 112, 97, 81, 66], N = CNT.reduce((a, b) => a + b);
const gn = col(BRAND.colors.violet), UN0 = new THREE.Color(.10, .08, .24);
const LG = BRAND.logo.colors.map(col), rowCol = Array.from({ length: 128 }, (_, i) => { const x = clamp(((i + .5) / 128 - .125) / .75) * 3, j = Math.min(2, x | 0); return LG[j].clone().lerp(LG[j + 1], x - j); }); // the logo gradient, bar by bar
const COLS = BRAND.ring.map(col);
export function buildRing() {
  const s = new THREE.Scene(), bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { k: { value: 0 }, a: { value: col(BRAND.flood) }, n: { value: col(PAL.night) }, h: { value: col(BRAND.halo) }, p: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'uniform float k,p;uniform vec3 a,n,h;varying vec2 v;void main(){float d=length(v*vec2(1.,.62));vec3 night=mix(h*(1.+p),n,smoothstep(0.,.95,d));float e=smoothstep(0.,1.,clamp(k*2.1-1.1+d*1.0,0.,1.));gl_FragColor=vec4(mix(a,night,e),1.);}' })); bg.frustumCulled = false; bg.renderOrder = 0; s.add(bg);
  // pillars
  const pg = new THREE.CapsuleGeometry(.5, 1, 8, 14), mk = mir => { const g = pg.clone(), A = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; const at = { p: A('ip', 4), c: A('ic', 4), q: A('iq', 4) };
    const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: mir, depthWrite: !mir, uniforms: { mir: { value: mir ? 1 : 0 }, flat_: { value: 1 }, o: { value: 1 }, ctr: { value: new THREE.Vector3() }, fl: { value: 0 }, un0: { value: UN0 } }, vertexShader: `attribute vec4 ip,ic,iq;uniform float mir;varying vec4 c;varying vec3 n,w;varying float hy;vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
      void main(){ // ip = centre + width, ic = colour + glow, iq = turn; height rides in instanceMatrix[0][0]
      float H=instanceMatrix[0][0],w0=ip.w;vec3 p=position*w0;p.y=sign(position.y)*max(0.,H*.5-w0*.5)+(position.y-sign(position.y)*.5)*w0;hy=p.y/max(H,1.)+.5;p=rot(iq,p);n=rot(iq,normal);w=p+ip.xyz;if(mir>.5){w.y=-w.y;n.y=-n.y;}c=ic;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `uniform vec3 un0;uniform float mir,flat_,o,fl;varying vec4 c;varying vec3 n,w;varying float hy;void main(){if(mir>.5&&w.y>0.)discard;vec3 N=normalize(n),V=normalize(cameraPosition-w);float nv=clamp(dot(N,V),0.,1.);
      float d=.55+.45*clamp(dot(N,normalize(vec3(-.35,.85,.45))),0.,1.);vec3 k=c.rgb;float g=c.a;vec3 un=k*d+pow(1.-nv,2.5)*un0*.8+un0*pow(clamp(dot(reflect(-V,N),normalize(vec3(-.3,.8,.5))),0.,1.),24.);
      vec3 li=k*(.62+.62*hy)*(.80+.35*nv)+pow(1.-nv,3.)*k*.5+vec3(1.)*.50*pow(clamp(dot(reflect(-V,N),normalize(vec3(-.3,.8,.5))),0.,1.),30.);
      vec3 x=mix(un,li*(1.+fl),g);x=mix(x,k,flat_);float a=1.;if(mir>.5){a=.34*exp(w.y/70.)*o;}gl_FragColor=vec4(x,a);}` }), N); m.frustumCulled = false; m.renderOrder = mir ? 3 : 5; return { m, at }; };
  const A = mk(false), Mi = mk(true); s.add(A.m, Mi.m); Mi.m.geometry.dispose(); Mi.m.geometry = A.m.geometry; Mi.m.instanceMatrix = A.m.instanceMatrix;
  // floor: grooves like a record, light pools under the lit pillars, later the white opening
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: 0 }, pr: { value: 0 }, os: { value: 1 }, beat: { value: 0 }, wv: { value: 0 }, gc: { value: col(BRAND.idle) }, wc: { value: gn }, cs: { value: COLS.map(c => new THREE.Vector3(c.r, c.g, c.b)) } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=position;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `uniform float o,pr,os,beat,wv;uniform vec3 gc,wc,cs[5];varying vec3 w;void main(){float r=length(w.xz),a=fract(atan(w.x,w.z)/6.28318+.5);vec3 c=vec3(0.);float f=fwidth(r);
      float gr=.5+.5*cos(r*6.28318/13.);gr=mix(gr,.5,smoothstep(3.,8.,f));float ed=smoothstep(${R0 + 150}.,${R0 + 60}.,r)*smoothstep(150.,260.,r);c+=(gc*.88+.008)*gr*ed;
      for(int i=0;i<5;i++){float R=${R0}.-float(i)*${GAP}.;float l=smoothstep(0.,.03,pr-a-float(i)*.035*os);c+=cs[i]*exp(-pow((r-R)/34.,2.))*l*(.15+.16*beat);}
      c+=(wc*.75+.05)*exp(-pow((r-wv)/40.,2.))*step(1.,wv)*.7;gl_FragColor=vec4(c*o,0.);}`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); floor.renderOrder = 2; floor.frustumCulled = false;
  const iris = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { r: { value: 0 }, c: { value: col(PAL.paper) }, cs: { value: [PAL.lilac, PAL.pink, PAL.green].map(col) } }, vertexShader: 'varying vec2 w;void main(){w=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float r;uniform vec3 c,cs[3];varying vec2 w;void main(){float l=length(w),f=fwidth(l);vec3 k=c;float R=r;for(int i=0;i<3;i++){float r2=r*(1.+.09*float(i+1));k=mix(k,cs[i],smoothstep(R-f,R+f,l));R=r2;}float a=1.-smoothstep(R-f,R+f,l);if(a<.004)discard;gl_FragColor=vec4(k,a);}' })); iris.renderOrder = 4; iris.frustumCulled = false;
  const hub = new THREE.Group(); hub.add(floor, iris); s.add(hub);
  // counter
  const digits = [...'0123456789%'].map(ch => { const [c, g] = cv(560, 560); font(g, 480, 900, 0); g.textAlign = 'center'; g.fillText(ch, 280, 440); return tex(c, false); }), slots = Array.from({ length: 3 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), inkMat(digits[0], PAL.sun)); m.renderOrder = 20 + i; m.material.depthTest = false; return m; }), cnt = new THREE.Group(); cnt.add(...slots);
  const cap = sprite(620, 66, (q, w) => { font(q, 48, 700, -.015); q.textAlign = 'center'; q.fillText(BRAND.unit, w / 2, 44); }, { c: BRAND.caption, k: 3, order: 27 }); cap.userData.m.material.depthTest = false; cap.position.y = -160; cnt.add(cap); s.add(cnt);
  { const [, g] = cv(8, 8); font(g, 480, 900, 0); cnt.userData.w = [...'0123456789%'].map(ch => g.measureText(ch).width / 480); }
  // the four bars of the logo, handed over from the story
  const ov = new THREE.Scene(), OB = BRAND.logo.colors.map((c, i) => { const m = bar(c, 5 + i, false); ov.add(m); return m; }), ROW = 112, BW = 66, H0 = 240;
  const q = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3(), dv = new THREE.Vector3(), M = new THREE.Matrix4();
  const flat = view([0, 0, D], [0, 0, 0]);
  function lineX(i, b) { // where bar i of 128 stands in the row; the 4 bars split in two, five times, every quarter beat
    const G = 5, t0 = 13.55, st = .235; let g = 0; for (let k = 1; k <= G; k++) if (b > t0 + (k - 1) * st) g = k; const at = (j, k) => { const c = 2 ** (k + 2), rowW = lerp(4 * ROW, 1790, E.sm(k / G)); return [(j - (c - 1) / 2) * rowW / c, lerp(BW, 9.2, E.out(k / G))]; };
    const a = at(i >> (G - g), g); if (!g) return a; const p = at(i >> (G - g + 1), g - 1), k = E.out(seg(b, t0 + (g - 1) * st, t0 + g * st)); return [lerp(p[0], a[0], k), lerp(p[1], a[1], k)]; }
  function overlay(b, from) { // from the story to the middle as the logo, then all to one height
    const k = E.io(seg(b, 12.2, 13.0)), m = E.io(seg(b, 13.12, 13.5)), hop = 1 + .10 * Math.sin(Math.PI * seg(b, 12.95, 13.3));
    OB.forEach((o, i) => { const h1 = BRAND.logo.h[i] * 17 * hop, h = lerp(h1, H0, m), y = lerp(-170 + h1 / 2, 0, m), T = [(i - 1.5) * ROW, y, BW, h], F = from ? from[i] : T; o.userData.set(lerp(F[0], T[0], k), lerp(F[1], T[1], k), lerp(F[2], T[2], k), lerp(F[3], T[3], k), 0); });
    applyView(flat); gl.render(ov, camera);
  }
  function draw(t, o = {}) {
    const b = t / B, bend = E.io(seg(b, 14.6, 16.35)), P = A.at.p.array, C = A.at.c.array, Q = A.at.q.array, I = A.m.instanceMatrix.array, ph = seg(b, 15.5, DROP), prog = TOTAL / 100 * (.30 * ph + .70 * E.ioq(ph)), off = 1 - ph, burst = Math.max(0, b - OPEN) * B, Rr = R0;
    const kick = spec(t, .06), wave = b > DROP ? (b - DROP) * B * 1150 : 0, spinA = -.10 * seg(b, 15, 24) * 6.28 * .55 + .0; let idx = 0; const cz = -Rr * bend, unl = col(BRAND.idle);
    const e = lerp(0, 44, E.io(seg(b, 14.9, 17))) + 7 * E.io(seg(b, 17, DROP)) + 10 * E.io(seg(b, 20.8, OPEN)) , az = -.30 * E.io(seg(b, 14.9, 17.2)) + .16 * seg(b, 17, 22), el = e * Math.PI / 180, dist = lerp(D, 2400, E.io(seg(b, 15, 17))) - 90 * E.sm(seg(b, 17, DROP)) - 210 * (b > DROP ? spring((b - DROP) * B, 2.1, .42) : 0) - 60 * seg(b, 20.4, 21.8);
    const dive = E.io(seg(b, OPEN - .15, OPEN + 1.1)), cy = lerp(0, 24, bend); let v = view([Math.sin(az) * Math.cos(el) * dist, cy + Math.sin(el) * dist, cz + Math.cos(az) * Math.cos(el) * dist], [0, cy - 58 * bend, cz], { roll: .03 * Math.sin(b * .8) * bend, ap: 9 * bend, focus: dist });
    if (dive > 0) v = mixView(v, view([0, 1750, cz + 420], [0, 0, cz], { ap: 14 }), dive); applyView(v);
    let filled = 0;
    for (let r = 0; r < 5; r++) { const n = CNT[r], R = Rr - r * GAP, rise = r ? spring((b - 15.5 - r * .14) * B, 1.5, .6) : 1;
      for (let i = 0; i < n; i++, idx++) {
        const u = (i + .5) / n; let x, z, w, h, th;
        const band = Math.abs(((u * 4 + r * .13) % 2) - 1), sp = spec(t - r * .018, band * .92 + .02); // four mirrored spectra round the ring
        if (r === 0) { const L = lineX(i, b), full = 1790; // arc of a growing curl
          if (bend < .0005) { x = L[0]; z = 0; th = 0; } else { const ang = 2 * Math.PI * bend * (L[0] / full), RR = lerp(full, 2 * Math.PI * R, bend) / (2 * Math.PI * bend); x = RR * Math.sin(ang); z = -RR * (1 - Math.cos(ang)); th = ang; } w = lerp(L[1], 15.5, bend); }
        else { th = (u - .5) * 2 * Math.PI; x = R * Math.sin(th); z = cz + R * Math.cos(th); w = 15.5 * Math.min(1, rise); }
        // turning of the whole ring
        if (bend > 0 && spinA) { const dx = x, dz = z - cz, c = Math.cos(spinA * bend), s_ = Math.sin(spinA * bend); x = dx * c + dz * s_; z = cz - dx * s_ + dz * c; }
        const a01 = ((th / (2 * Math.PI)) + 1.5) % 1, fr = prog - a01 - r * .035 * off, lit = clamp(fr / .012), age = fr > 0 ? fr / .16 : 0, over = fr > 0 ? Math.exp(-age * 2.6) * Math.sin(Math.min(age * 5, Math.PI)) : 0; filled += lit;
        const row = (1 - bend), linePop = E.out(seg(b, 14.2, 14.9)), hl = lerp(H0, 26 + 560 * Math.pow(sp, 1.15) * (1 - .55 * Math.abs(u - .5) * 2), linePop), slam = b > DROP ? Math.exp(-Math.pow((R0 - (r * GAP) - (R0 - wave * .9 + 330)) / 90, 2)) : 0;
        const dance = 24 + 170 * Math.pow(sp, 1.2) * lerp(.74, .98, b > DROP ? 1 : 0), hr = lerp(20, dance, lit) + 95 * over + 55 * slam * seg(b, DROP, DROP + .1); h = Math.max(w, r === 0 ? lerp(hl, hr, E.io(seg(bend, .25, 1))) : hr * Math.max(.02, rise));
        let y = lerp(0, h / 2, r === 0 ? E.io(seg(bend, .05, .9)) : 1) - (r ? (1 - Math.min(1, rise)) * 30 : 0); q.identity();
        if (burst > 0) { const d = hash(idx), dl = Math.max(0, burst - d * .05 - (4 - r) * .018), sp2 = 320 + 900 * hash(idx + 9), nx = (x) / R, nz = (z - cz) / R; x += nx * sp2 * dl * (1 + dl * 1.5); z += nz * sp2 * dl * (1 + dl * 1.5); y += (1300 + 2900 * hash(idx + 3)) * dl - 500 * dl * dl; ax.set(nz, hash(idx + 5) - .5, -nx).normalize(); q.setFromAxisAngle(ax, dl * (5 + 9 * hash(idx + 7))); }
        const o4 = idx * 4, cc = COLS[r], ink = r ? unl : rowCol[i], g = lit * seg(b, 15, 15.6), base = seg(b, 14.9, 16.2); P[o4] = x; P[o4 + 1] = y; P[o4 + 2] = z; P[o4 + 3] = r && rise < .02 ? 0 : w; const hot = .30 * over; C[o4] = lerp(lerp(ink.r, unl.r, base), cc.r + hot, g); C[o4 + 1] = lerp(lerp(ink.g, unl.g, base), cc.g + hot, g); C[o4 + 2] = lerp(lerp(ink.b, unl.b, base), cc.b + hot, g); C[o4 + 3] = g; Q[o4] = q.x; Q[o4 + 1] = q.y; Q[o4 + 2] = q.z; Q[o4 + 3] = q.w; I[idx * 16] = h;
      } }
    for (const k of ['p', 'c', 'q']) A.at[k].needsUpdate = true; A.m.instanceMatrix.needsUpdate = true;
    const fk = 1 - E.sm(seg(b, 15, 16.4)), fl = b > DROP ? Math.exp(-(b - DROP) * 2.2) : 0; for (const m of [A.m, Mi.m]) { m.material.uniforms.flat_.value = fk; m.material.uniforms.fl.value = .22 * fl + .25 * kick * (b > 16 ? 1 : 0); } Mi.m.material.uniforms.o.value = seg(b, 16, 17) * (1 - seg(b, OPEN, OPEN + .2)); Mi.m.visible = b > 16 && b < OPEN + .2;
    bg.material.uniforms.k.value = E.io(seg(b, 14.8, 16.1)); bg.material.uniforms.p.value = .5 * kick + 1.6 * fl; hub.position.set(0, 0, cz); hub.rotation.y = spinA * bend; Object.assign(floor.material.uniforms, {}); floor.material.uniforms.o.value = seg(b, 16, 17); floor.material.uniforms.pr.value = prog; floor.material.uniforms.os.value = off; floor.material.uniforms.beat.value = kick + fl; floor.material.uniforms.wv.value = b > DROP && wave < 640 ? 250 + wave * .8 : 0;
    iris.visible = b > OPEN; iris.position.y = 2; iris.material.uniforms.r.value = 420 * E.out(seg(b, OPEN, OPEN + .2)) + 2600 * E.in(seg(b, OPEN + .06, COVER));
    // the number
    const pf = seg((o.t0 ?? t) / B, 15.5, DROP), val = Math.min(TOTAL, Math.round(TOTAL * (E.ioq(pf) * .7 + .3 * pf))), str = val + '%', S = 300 * (1 + .16 * (b > DROP ? Math.exp(-(b - DROP) * 3) * Math.cos((b - DROP) * 6) : 0)), ix = [...str].map(c => '0123456789%'.indexOf(c)), sz = ix.map(k => S * (k > 9 ? .5 : 1)), ws = ix.map((k, i) => cnt.userData.w[k > 9 ? k : 0] * sz[i]), tr = S * .04, tot = ws.reduce((a, c) => a + c, 0) - tr * (str.length - 1); let cx = -tot / 2;
    slots.forEach((m, i) => { m.visible = i < str.length; if (!m.visible) return; m.material.uniforms.m.value = digits[ix[i]]; m.scale.set(sz[i] * 560 / 480, sz[i] * 560 / 480, 1); m.position.set(cx + ws[i] / 2, (sz[i] - S) * .333, 0); cx += ws[i] - tr; }); // baseline sits 160/480 below the middle
    const ca = seg(b, 15.6, 16.2), go = E.in(seg(b, OPEN - .15, OPEN + .25)); cnt.visible = ca > 0 && go < 1; cnt.position.set(0, 100, cz); cnt.quaternion.copy(camera.quaternion); cnt.scale.setScalar((.8 + .2 * E.out(ca)) * (1 + go * 1.6)); slots.forEach(m => m.material.uniforms.o.value = ca * (1 - go)); cap.userData.o(ca * (1 - go));
    if (!o.over) { gl.setClearColor(0, 1); gl.clear(); bg.visible = true; A.m.visible = b >= 13.55; floor.visible = b > 15.9; gl.render(s, camera); } else { A.m.visible = true; iris.visible = bg.visible = floor.visible = cnt.visible = Mi.m.visible = false; gl.clearDepth(); gl.render(s, camera); }
  }
  return { draw, overlay, bloom: b => .42 * seg(b, 15.4, 17) * (1 - seg(b, OPEN - .3, OPEN + .02)) + (b > DROP ? .20 * Math.exp(-(b - DROP) * 2.5) : 0) * (b < OPEN ? 1 : 0), center: b => new THREE.Vector3(0, 0, -R0) };
}
