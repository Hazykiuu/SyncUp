// The hero: a liquid chrome record. Real ridges, wobble and rim in the vertex stage, exact normals per pixel, oil film on top.
import { THREE, col, PAL } from './core.js';
export const STUDIO = `
float box(vec3 d,vec3 n,vec3 u,vec2 s,float b){float f=dot(d,n);if(f<=0.)return 0.;vec3 v=normalize(cross(n,u));vec2 p=vec2(dot(d,v),dot(d,cross(v,n)))/f;vec2 q=abs(p)-s;return smoothstep(b,-b,max(q.x,q.y))*f;}
vec3 studio(vec3 d,float b){
  float y=d.y*.5+.5; vec3 c=mix(vec3(.018,.02,.032),vec3(.10,.12,.17),smoothstep(.1,1.,y));
  c+=vec3(1.)*2.5*box(d,normalize(vec3(-.45,.75,.62)),vec3(.3,1,0),vec2(.62,.20),.03+b);
  c+=vec3(1.,.97,.92)*1.9*box(d,normalize(vec3(.95,.15,.40)),vec3(0,1,0),vec2(.13,.95),.03+b);
  c+=vec3(.86,.93,1.)*1.5*box(d,normalize(vec3(-.95,-.05,.35)),vec3(0,1,.1),vec2(.20,.8),.05+b);
  c+=vec3(1.)*1.15*box(d,normalize(vec3(.12,-.62,.78)),vec3(0,1,0),vec2(.75,.09),.03+b);
  c+=vec3(1.)*1.7*box(d,normalize(vec3(.30,.32,.92)),vec3(.25,1,0),vec2(.07,.42),.02+b);
  c+=vec3(.55,.62,.8)*.5*smoothstep(.2,1.,dot(d,normalize(vec3(.1,.2,1.))));
  return c;}
vec3 film(float x){return .5+.5*cos(6.28318*(x+vec3(0.,.33,.62)));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=vec4(0.,57.,113.,170.)+dot(i,vec3(1.,57.,113.));
  #define hh(n) fract(sin(n)*43758.5453)
  return mix(mix(mix(hh(a.x),hh(a.x+1.),f.x),mix(hh(a.y),hh(a.y+1.),f.x),f.y),mix(mix(hh(a.z),hh(a.z+1.),f.x),mix(hh(a.w),hh(a.w+1.),f.x),f.y),f.z);}
`;
// record space: disc in xy, faces +z, radius 1. a = angle in record space (turns with the spin)
const SHAPE = `
uniform float uT,uSpin,uWarp,uRidge,uMouth,uN;
const float R0=.385; const float R1=.985;
float ridgeU(float r,float a){ return (r-R0)/(R1-R0)*uN + .0; }
vec3 shape(vec2 q){ // q = radius, angle
  float r=q.x,a=q.y; float k=smoothstep(R0-.03,1.,r);
  float lx=r*cos(a+uSpin);                                  // sideways place on the sleeve: calm where the cover holds it
  float free=mix(1.,smoothstep(uMouth-.02,uMouth+.45,lx),step(-1.5,uMouth));
  float w=uWarp*k*free; 
  float wob=.018*sin(3.*a+uT*1.7+r*5.)+.013*sin(5.*a-uT*1.3-r*9.);
  float rr=r+w*wob*2.2*sin(3.14159*clamp((r-R0)/(R1-R0),0.,1.));
  float z=w*(.075*sin(2.*a+uT*1.9)+.045*sin(3.*a-uT*1.4+r*4.)+.02*sin(7.*a+uT*2.2-r*8.));
  if(r>R0&&r<R1){float u=fract(ridgeU(r,a))*2.-1.;z+=uRidge*(R1-R0)/uN*sqrt(max(0.,1.-u*u*.985));}
  return vec3(rr*cos(a),rr*sin(a),z);}
`;
const vert = `${SHAPE} attribute vec2 q; attribute float side; varying vec2 vq; varying vec3 vw; varying float vs; varying vec3 vax,vay,vaz;
void main(){vq=q;vs=side;vec3 p; 
 if(side<.5)p=shape(q); else {vec3 e=shape(vec2(min(q.x,1.),q.y)); p=e; p.z-=side<1.5?0.:.045*(side-1.5)*2.; if(side<1.5){} }
 mat3 m=mat3(modelMatrix); vax=m[0];vay=m[1];vaz=m[2]; vec4 w=modelMatrix*vec4(p,1.);vw=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const frag = `${SHAPE}${STUDIO} varying vec2 vq; varying vec3 vw; varying float vs; varying vec3 vax,vay,vaz; uniform sampler2D uLabel; uniform float uLabelOn,uOil,uSat,uShade; uniform vec3 uTint; uniform float uTintK; uniform vec4 uCover;
void main(){
  vec3 V=normalize(cameraPosition-vw); mat3 M=mat3(vax,vay,vaz);
  if(vq.x<.022)discard;
  vec3 N,Nm; float ao=1.; vec2 q=vq; float r=q.x;
  if(vs>.5){ vec3 o=vec3(cos(q.y),sin(q.y),.15); N=Nm=normalize(M*o); ao=.75; }
  else { float e=.0009; vec3 p=shape(q),pr=shape(q+vec2(e,0.))-shape(q-vec2(e,0.)),pa=shape(q+vec2(0.,e/r))-shape(q-vec2(0.,e/r)); N=normalize(M*cross(pr,pa));
    float u=fract(ridgeU(r,q.y))*2.-1.; float fw=fwidth(ridgeU(r,q.y)); 
    Nm=normalize(M*vec3(0.,0.,1.)); float in_=step(R0,r)*step(r,R1);
    N=normalize(mix(N,Nm,in_*clamp((fw-.35)/.5,0.,.85)));
    ao=mix(1.,mix(1.,.20,smoothstep(.62,1.,abs(u))),in_); }
  if(dot(N,V)<0.)N=normalize(N-1.02*dot(N,V)*V);
  float lab=step(r,.36)*step(vs,.5)*uLabelOn;
  vec3 R=reflect(-V,N); float into=smoothstep(.30,-.12,dot(R,Nm)); vec3 R2=reflect(R,Nm); 
  float nv=clamp(dot(N,V),0.,1.);
  vec3 c=studio(R,.0)*(1.-into)+studio(normalize(R2+N*.35),.12)*into*.42;
  vec2 xy=r*vec2(cos(q.y),sin(q.y)); float th=1.15*n3(vec3(xy*1.7,uT*.16))+.55*n3(vec3(xy*4.1+7.,uT*.2))+.35*r;
  float ph=th*1.35+1.05*(1.-nv)+.35*dot(N,normalize(vec3(.6,.5,.2)));
  vec3 oil=film(ph)*mix(vec3(1.),vec3(1.05,.95,1.12),.5); oil=pow(oil,vec3(1.25)); vec3 lum=vec3(dot(oil,vec3(.3,.5,.2))); oil=mix(lum,oil,uSat);
  float L=dot(c,vec3(.33)); vec3 tint=mix(vec3(1.),oil*1.55+.08,uOil*(1.-.62*smoothstep(1.1,2.4,L)));
  c=c*tint+oil*uOil*.085*(1.-nv*.5); c+=pow(1.-nv,4.)*vec3(.35,.42,.5)*studio(R,.2).g; 
  c=mix(c,(uTint*(.16+.9*pow(max(dot(N,normalize(vec3(-.4,.7,.7))),0.),1.5))+c*.42*mix(vec3(1.),uTint*2.,.4)),uTintK);
  c*=ao;
  if(r>.36&&r<R0&&vs<.5)c=mix(c,studio(reflect(-V,Nm),.05)*.35+.01,.75);
  if(lab>.5){ vec4 t=texture2D(uLabel,vec2(.5)+xy/.72); vec3 g=studio(reflect(-V,N),.25); c=t.rgb*(.80+.25*g.g)+pow(1.-nv,4.)*.5*g; c*=smoothstep(.0225,.03,r)*.9+.1; }
  // shade from the cover: uCover = x of the mouth in world, softness, dark, on
  c*=1.-uCover.w*uCover.z*smoothstep(uCover.y,0.,vw.x-uCover.x);
  gl_FragColor=vec4(min(c,vec3(1.9))*uShade,1.);}`;
let geo = {};
export function recordGeo(seg = 720, ridges = 26, per = 14) {
  const key = seg + '.' + ridges + '.' + per; if (geo[key]) return geo[key];
  const rs = [.022, .1, .2, .3, .36, .372, .3849]; const R0 = .385, R1 = .985; for (let i = 0; i < ridges; i++) for (let j = 0; j < per; j++) { const u = (j + .001) / per, s = .5 - .5 * Math.cos(Math.PI * u); rs.push(R0 + (R1 - R0) * (i + s) / ridges); } rs.push(.9849, .9851, 1.);
  const q = [], sd = [], id = [], n = seg + 1; const row = (r, s) => { for (let i = 0; i <= seg; i++) { q.push(r, i / seg * Math.PI * 2); sd.push(s); } };
  rs.forEach(r => row(r, 0)); const a = rs.length; row(1, 1); row(1, 2); row(.022, 2);
  for (let j = 0; j < a - 1; j++) for (let i = 0; i < seg; i++) { const k = j * n + i; id.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
  for (let j = a; j < a + 2; j++) for (let i = 0; i < seg; i++) { const k = j * n + i; id.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sd.length * 3), 3)); g.setAttribute('q', new THREE.BufferAttribute(new Float32Array(q), 2)); g.setAttribute('side', new THREE.BufferAttribute(new Float32Array(sd), 1)); g.setIndex(id); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.3); return geo[key] = g;
}
export function makeRecord({ R = 270, label, seg = 720, ridges = 26, per = 14, oil = 1, sat = .84, tint = '#000', tintK = 0, warp = 1, ridge = .62 } = {}) {
  const u = { uT: { value: 0 }, uSpin: { value: 0 }, uWarp: { value: warp }, uRidge: { value: ridge }, uMouth: { value: -9 }, uN: { value: ridges }, uLabel: { value: label }, uLabelOn: { value: label ? 1 : 0 }, uOil: { value: oil }, uSat: { value: sat }, uShade: { value: 1 }, uTint: { value: col(tint) }, uTintK: { value: tintK }, uCover: { value: new THREE.Vector4(0, 1, 0, 0) } };
  const m = new THREE.Mesh(recordGeo(seg, ridges, per), new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide }));
  const g = new THREE.Group(); g.add(m); m.scale.setScalar(R);
  const cast = new THREE.Mesh(new THREE.CylinderGeometry(R, R, R * .05, 96).rotateX(Math.PI / 2).translate(0, 0, -R * .02), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); cast.castShadow = true; g.add(cast);
  g.userData = { u, mesh: m, spin: a => { m.rotation.z = a; u.uSpin.value = a; } }; return g;
}
