// Scene 2: the "Dupla" story. Two people meet, a pointer taps "Revelar", the field of the story floods the screen.
import { BRAND } from './brand.js'; import { THREE, B, D, PAL, W, H, E, seg, lerp, spring, view, mixView, hash, col, camera } from './core.js';
import { sprite, font, bar } from './art.js';
const FLY = 6.55, MEET = 10, PRESS = 12, L = BRAND.logo, BTN = { x: 0, y: -196, w: 190, h: 54 }, MID = -76;
const barAt = (i, t) => { const h = Math.max(34, L.h[i] * 6 * (1 + .13 * Math.sin(t * 6.5 + i * 1.9))); return [(i - 1.5) * 47, 88 + h / 2, 34, h]; };
export function buildStory(hero) {
  const S = (s, x, y, z = 6) => { s.position.set(x, y, z); hero.add(s); return s; };
  const bars = L.colors.map(c => { const m = bar(c, 11); m.position.z = 6; hero.add(m); return m; });
  const who = (n, c) => { const g = new THREE.Group(); g.add(sprite(76, 76, q => { q.beginPath(); q.arc(38, 38, 36, 0, 7); q.fillStyle = c; q.fill(); q.fillStyle = PAL.ink; q.textAlign = 'center'; font(q, 40, 900, -.03); q.fillText(n[0], 38, 52); }, { order: 12, k: 4 })); const t = sprite(110, 34, q => { q.textAlign = 'center'; font(q, 24, 900, -.03); q.fillText(n, 55, 25); }, { c, order: 12, k: 4 }); t.position.y = -56; g.add(t); return g; };
  const a = S(who('Rafa', PAL.green), 0, MID), b_ = S(who('Lu', PAL.lilac), 0, MID), plus = S(sprite(40, 40, q => { q.lineWidth = 5; q.lineCap = 'round'; q.beginPath(); q.moveTo(20, 9); q.lineTo(20, 31); q.moveTo(9, 20); q.lineTo(31, 20); q.stroke(); }, { c: '#ffffff', order: 12, k: 4 }), 0, MID);
  const btn = S(sprite(BTN.w, BTN.h, (q, w, h) => { q.fillStyle = PAL.green; q.beginPath(); q.roundRect(1, 1, w - 2, h - 2, h / 2); q.fill(); q.fillStyle = '#000'; q.textAlign = 'center'; font(q, 24, 800, -.02); q.fillText('Revelar', w / 2, h / 2 + 8.5); }, { order: 12, k: 4 }), BTN.x, BTN.y);
  const dots = Array.from({ length: 14 }, (_, i) => { const m = bar([PAL.green, PAL.pink, PAL.lilac][i % 3], 11); hero.add(m); return m; });
  const cur = S(sprite(64, 72, q => { q.scale(.7, .7); q.translate(14, 10); q.lineJoin = 'round'; const p = new Path2D('M0 0 L0 62 Q1 69 7 64 L22 50 Q25 47 30 47 L52 46 Q60 45 54 39 L8 -2 Q1 -7 0 0Z'); q.strokeStyle = PAL.ink; q.lineWidth = 11; q.stroke(p); q.fillStyle = '#fff'; q.fill(p); }, { order: 60, k: 4 }), 0, 0, 20); cur.userData.m.position.set(22, -29, 0);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { r: { value: 0 }, c: { value: col(BRAND.flood) }, d: { value: col(BRAND.floodRing) }, g: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=(uv-.5)*6000.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float r,g;uniform vec3 c,d;varying vec2 v;void main(){float l=length(v),a=1.-smoothstep(-1.,1.,l-r),body=a;
   for(int i=1;i<=6;i++){float f=float(i),rr=r*(1.+f*.115)+f*7.,w=max(0.,(r*.052+3.)*(1.-f/6.6));a=max(a,(1.-smoothstep(w-1.,w+1.,abs(l-rr)))*step(.5,r));}
   if(a<.004)discard;float gr=.5+.5*cos((l-r*1.3)*.21);gl_FragColor=vec4(mix(c,d,max(gr*g*body*.55,(1.-body)*g)),a);}` })); fl.renderOrder = 50; S(fl, BTN.x, BTN.y, 8); fl.frustumCulled = false;
  const pop = (b, t0, f = 1.7, z = .6) => spring((b - t0) * B, f, z), press = b => 1 + .07 * E.sm(seg(b, 11.2, 11.6)) - .16 * Math.sin(Math.PI * seg(b, 11.86, 12.3)), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  const px = (x, y, out) => { out.set(x, y, 6).applyMatrix4(hero.matrixWorld).project(camera); out.x *= W / 2; out.y *= H / 2; return out; };
  return {
    camera(b, v) { const land = view([60, 6, 2260], [0, 8, 0], { ap: 16, focus: 2260 }), close = view([-30, -36, 1930], [14, -26, 0], { ap: 15, focus: 1900, roll: -.012 }), k = E.ioq(seg(b, 6.5, 8.6)), kk = E.io(seg(b, 8.1, 12.6)) * .82 + seg(b, 8, 12.6) * .18; return mixView(v, mixView(land, close, kk), k); },
    slide: b => 12 * E.io(seg(b, 7, 8.4)), warp: b => 1 - .35 * seg(b, 7, 8.4) + .5 * E.out(seg(b, 12, 12.6)), spin: b => 10 * E.in(seg(b, 11.95, 13)) + .5 * seg(b, 10, 12),
    // where the four bars stand on screen, for the hand-over to scene 3
    screenBars: t => L.colors.map((_, i) => { const [x, y, w, h] = barAt(i, t); px(x, y, v3); px(x, y + h / 2, v4); const hh = 2 * Math.hypot(v4.x - v3.x, v4.y - v3.y); return [v3.x, v3.y, hh * w / h, hh]; }),
    place(b, t, others) {
      const k = E.io(seg(b, FLY, 8.05)), up = Math.sin(Math.PI * seg(b, FLY, 8.05));
      hero.position.lerp(v3.set(-66, 0, 40), k); hero.position.z += up * 260; hero.position.y += up * 40;
      hero.rotation.set(lerp(hero.rotation.x, -.03 + .012 * Math.sin(t * 1.2), k) - up * .2, lerp(hero.rotation.y, .055 * Math.sin(t * .9 + 1.2), k) + up * .45, lerp(hero.rotation.z, 0, k) - up * .16); hero.scale.setScalar(lerp(hero.scale.x, 1.3, k));
      const q = E.io(seg(b, 6.4, 8.2)), dr = (b - 8) * 9; if (q > 0) { others[0].position.lerp(v3.set(850 + dr, 250, -260), q); others[0].rotation.z = lerp(others[0].rotation.z, -.16, q); others[1].position.lerp(v3.set(-740 - dr * 2, -250 - dr, 560), q); others[1].rotation.z = lerp(others[1].rotation.z, .24, q); others[1].rotation.y = lerp(others[1].rotation.y, .35, q); }
      bars.forEach((m, i) => { m.userData.set(...barAt(i, t)); m.visible = b < 12.02; });
      // Lu arrives on beat 10
      const j = pop(b, MEET - .3, 2.0, .62), on = seg(b, MEET - .3, MEET - .05); a.position.x = -58 * j; b_.position.x = 58 + 150 * (1 - j); b_.visible = on > 0; b_.children.forEach(c => c.userData.o(on)); plus.userData.o(seg(b, MEET, MEET + .15)); plus.scale.setScalar(.3 + .7 * pop(b, MEET, 2.4, .5));
      const e = E.out(seg(b, MEET + .02, MEET + 1.1)), fa = seg(b, MEET + .45, MEET + 1.1); dots.forEach((d, i) => { const an = i / 14 * 6.283 + .2, r = 50 + (62 + 34 * hash(i)) * e; d.visible = b > MEET + .02 && fa < 1; d.userData.set(Math.cos(an) * r * 1.25, MID + Math.sin(an) * r * .46, 7 * (1 - fa) + .1, (12 + 12 * hash(i + 5)) * (1 - fa) + .1, 7); });
      // pointer
      const P0 = [430, -420], P1 = [BTN.x + 40, BTN.y - 8], m = E.io(seg(b, 10.35, 11.55)); cur.position.set(lerp(P0[0], P1[0], m) + 2 * Math.sin(t * 5), lerp(P0[1], P1[1], m) + Math.sin(m * Math.PI) * 60 + 2 * Math.cos(t * 4), 20); cur.scale.setScalar(1 - .17 * Math.sin(Math.PI * seg(b, PRESS - .16, PRESS + .22))); cur.userData.o(seg(b, 10.35, 10.5) * (1 - seg(b, 12.2, 12.4)));
      btn.scale.setScalar(press(b)); fl.visible = b > 12.02; fl.material.uniforms.r.value = 40 + 1500 * E.in(seg(b, 12.02, 13)); fl.material.uniforms.g.value = 1 - seg(b, 12.7, 13);
    },
  };
}
