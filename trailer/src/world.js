// Scenes 1 and 2 share one world: the record, the story in front of it and two more, the headline.
import { BRAND } from './brand.js'; import { THREE, B, D, PAL, W, H, E, seg, lerp, clamp, spring, view, mixView, applyView, camera, gl, smp, col } from './core.js';
import { makeRecord } from './chrome.js'; import { storyArt, label, word, stroke } from './art.js'; import { buildStory } from './story.js';
export const SL = 560, SW = 315;                   // a 9:16 story, in px
export const envTex = () => { // studio for the painted objects
  const s = new THREE.Scene(), add = (x, y, z, w, h, k, c = '#fff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = col('#dfe3e6').multiplyScalar(.62); add(-4, 7, 5, 9, 4, 4.2); add(8, 1, 4, 2.2, 9, 3.2); add(-8, 0, 2, 2, 8, 2.4); add(0, -6, 6, 9, 1.4, 1.8); add(2, 3, 9, 1.2, 5, 2.4);
  const p = new THREE.PMREMGenerator(gl), r = p.fromScene(s, .02).texture; return r;
};
export const shape = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
export function slab(w, h, d, r, bev = 1.2) { const g = new THREE.ExtrudeGeometry(shape(w - bev * 2, h - bev * 2, r), { depth: d - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -d / 2 + bev); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); g.computeVertexNormals(); return g; }
export function makeCard(map, bg) {
  const g = new THREE.Group(), face = new THREE.MeshPhysicalMaterial({ map, roughness: .62, specularIntensity: .3, envMapIntensity: .85 }), edge = new THREE.MeshPhysicalMaterial({ color: col(bg), roughness: .6, specularIntensity: .4, envMapIntensity: .9 });
  const f = new THREE.Mesh(slab(SW, SL, 7, 24), [face, edge]); f.castShadow = f.receiveShadow = true; g.add(f); return g;
}
export function buildWorld(env, shots) {
  const s = new THREE.Scene(); s.environment = env; s.background = col(PAL.paper);
  const sun = new THREE.DirectionalLight('#fff', .9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1500, right: 1500, top: 1100, bottom: -1100, near: 100, far: 5200 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = 1.2; sun.shadow.radius = 3; s.add(sun, sun.target);
  const hero = new THREE.Group(), near = makeCard(shots.wrapped, PAL.violet), far = makeCard(shots.match, PAL.wine); s.add(near, far, hero);
  const rec = makeRecord({ R: 266, ridges: 20, per: 18, ridge: .95, label: label('#faafc9', PAL.wine) }); hero.add(makeCard(storyArt(SW, SL), PAL.violet), rec);
  const head = word(BRAND.headline, 300, PAL.text, { w: 900, tr: -.05, k: 2, order: 30 }); s.add(head); head.userData.L.at(-1).userData.m.material.uniforms.c.value = col(PAL.pink);
  const wid = head.userData.width, pts = []; for (let i = 0; i <= 90; i++) { const x = i / 90, env = Math.exp(-(((x - .56) / .13) ** 2)); pts.push([x * wid * .985 + 8, 7 * Math.sin(x * 5) - 5 * x + env * 30 * Math.sin((x - .3) * 92)]); } pts.w = x => .75 + .35 * Math.sin(x * 3.1 + .2);
  const line = stroke(pts, 17, PAL.pink, 29); s.add(line);
  const story = buildStory(hero), HX = -wid / 2 - 40, HY = -330, m = new THREE.Vector3();
  function draw(t) {
    const b = t / B; // beats
    sun.position.set(-620 + smp.lx * 230, 1500 + smp.ly * 230, 2100);
    // camera: right on the grooves, then a fast pull back that never quite stops
    const pull = E.io(seg(b, 1.25, 3.3)), drift = seg(b, 0, 8), mk = seg(b, 0, 2.2), mq = E.sm(mk), macro = view([lerp(730, 1010, mq), lerp(-215, -110, mq), lerp(265, 520, mq)], [lerp(842, 868, mq), lerp(84, 196, mq), lerp(20, 40, mq)], { roll: lerp(.55, .30, mq), ap: lerp(9, 7, mq), focus: lerp(385, 590, mq) });
    applyView(story.camera(b, mixView(macro, view([-110 + drift * 190, 30, D - drift * 170], [0, 0, 0], { ap: 6, focus: 2400 }), pull)));
    // the record slides in behind the story and keeps turning
    const slide = lerp(600, 176, E.io(seg(b, 1.35, 3.0))) - 14 * Math.sin(seg(b, 3.0, 4.2) * Math.PI) * (1 - seg(b, 3, 4.2)) + story.slide(b), sway = Math.sin(t * 1.25) * .05, inA = E.out5(seg(b, 1.6, 4)), sc = lerp(1, .92, inA);
    hero.position.set(306, 196 + Math.sin(t * 1.9) * 7, 60); hero.rotation.set(-.10 + .045 * Math.sin(t * 1.5 + .4), lerp(.10, -.22, inA) + sway, lerp(.05, -.04, inA)); hero.scale.setScalar(sc);
    const fan = i => spring(t - (1.95 + i * .22) * B, 1.25, .52);
    near.scale.setScalar(sc); near.position.set(306 - 310 * fan(0), 196 + 6 * Math.sin(t * 1.6 + 1), -14 - 80 * inA); near.rotation.set(-.06, .12 + sway * .7, .05 + .02 * fan(0));
    far.scale.setScalar(sc); far.position.set(306 - 612 * fan(1), 196 - 14 * fan(1) + 6 * Math.sin(t * 1.4 + 2), -54 - 110 * inA); far.rotation.set(-.04, .16 + sway * .5, .05 + .08 * fan(1));
    story.place(b, t, [near, far]);
    rec.position.set(slide, 0, -36); const u = rec.userData.u; u.uT.value = t; rec.userData.spin(-(t * 1.5) - story.spin(b)); u.uMouth.value = (SW / 2 - slide) / 266; u.uWarp.value = story.warp(b);
    hero.updateMatrixWorld(true); m.set(SW / 2, 0, 0).applyMatrix4(hero.matrixWorld); u.uCover.value.set(m.x, 60, .55, 1);
    // headline
    const out = E.in(seg(b, 6.35, 7.35)); head.userData.L.forEach((l, i) => { const t0 = (1.95 + i * .155) * B, k = spring(t - t0, 2.3, .52), a = seg(t - t0, 0, .12); l.position.set(HX + l.userData.x - out * (900 + i * 60), HY - 190 * (1 - k), 70); l.rotation.z = -.28 * (1 - k) + out * .05; l.userData.o(a * (1 - seg(b, 7, 7.35))); });
    line.position.set(HX - out * 1300, HY - 92, 68); line.material.uniforms.k.value = E.io(seg(b, 3.55, 5.0)); line.material.uniforms.k0.value = E.in(seg(b, 6.3, 7.2)); { const f = b % 1, e = E.sm(seg(f, 0, .12)) * Math.exp(-f * 3.2) * Math.cos((f - .12) * 13) * (1 - seg(f, .8, 1)); line.material.uniforms.amp.value = lerp(1, .72 + 1.0 * e, seg(b, 4.6, 5.1)); } line.visible = b > 3.5 && b < 7.3;
    gl.setClearColor(0, 1); gl.clear(); gl.render(s, camera);
  }
  return { draw, screenBars: story.screenBars };
}
