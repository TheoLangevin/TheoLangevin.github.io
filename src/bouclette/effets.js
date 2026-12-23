// Particules : cœurs, bulles, gouttes, notes, neige et pluie.
import * as THREE from 'three';
const N = 420; export const SORTES = ['coeur', 'etoile', 'goutte', 'bulle', 'zzz', 'note', 'poussiere', 'laine', 'feuille', 'colere', 'vapeur', 'eclat'];
function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); const d = (i, f) => { x.save(); x.translate((i % 4) * 128 + 64, Math.floor(i / 4) * 128 + 64); f(); x.restore(); };
  const rond = (r, a) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
  x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
  d(0, () => { x.beginPath(); x.moveTo(0, 40); x.bezierCurveTo(-62, -2, -42, -50, 0, -22); x.bezierCurveTo(42, -50, 62, -2, 0, 40); x.fill(); });
  d(1, () => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 22 : 50; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.lineWidth = 8; x.stroke(); x.fill(); });
  d(2, () => { x.beginPath(); x.moveTo(0, -46); x.bezierCurveTo(8, -20, 28, 0, 28, 18); x.arc(0, 18, 28, 0, Math.PI); x.bezierCurveTo(-28, 0, -8, -20, 0, -46); x.fill(); });
  d(3, () => { const g = x.createRadialGradient(0, 0, 20, 0, 0, 46); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.85, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,.95)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 46, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-16, -20, 11, 7, -0.7, 0, 7); x.fill(); });
  d(4, () => { x.lineWidth = 13; x.beginPath(); x.moveTo(-26, -28); x.lineTo(26, -28); x.lineTo(-26, 28); x.lineTo(26, 28); x.stroke(); });
  d(5, () => { x.beginPath(); x.ellipse(-14, 28, 18, 13, -0.35, 0, 7); x.fill(); x.lineWidth = 8; x.beginPath(); x.moveTo(1, 26); x.lineTo(1, -38); x.quadraticCurveTo(26, -28, 24, -6); x.stroke(); });
  d(6, () => rond(56, 0.55)); d(7, () => { for (let i = 0; i < 6; i++) { x.save(); x.translate(Math.cos(i) * 17, Math.sin(i) * 17); rond(32, 0.9); x.restore(); } });
  d(8, () => { x.rotate(0.6); x.beginPath(); x.ellipse(0, 0, 22, 44, 0, 0, 7); x.fill(); }); d(9, () => { x.lineWidth = 11; for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2); x.beginPath(); x.arc(-34, -34, 22, 0.1, 1.5); x.stroke(); x.restore(); } });
  d(10, () => { rond(60, 0.35); rond(30, 0.2); }); d(11, () => { rond(24, 1); x.lineWidth = 5; x.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; x.moveTo(Math.cos(a) * -46, Math.sin(a) * -46); x.lineTo(Math.cos(a) * 46, Math.sin(a) * 46); } x.stroke(); });
  const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
}
export class Effets {
  constructor(scene) {
    this.i = 0; this.v = new Float32Array(N * 3); this.o = Array.from({ length: N }, () => ({ v: 0 })); const g = this.g = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['aC', 3], ['aP', 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * n), n).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: atlas() }, h: { value: 800 } },
      vertexShader: 'attribute vec3 aC;attribute vec4 aP;varying vec3 c;varying vec4 p;uniform float h;void main(){c=aC;p=aP;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=aP.x*h/-m.z*projectionMatrix[1][1];}',
      fragmentShader: 'uniform sampler2D t;varying vec3 c;varying vec4 p;void main(){vec2 u=gl_PointCoord-.5;float s=sin(p.w),k=cos(p.w);u=mat2(k,-s,s,k)*u+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)discard;vec4 q=texture2D(t,(vec2(mod(p.z,4.),floor(p.z/4.))+u)/4.);gl_FragColor=vec4(c,q.a*p.y);\n#include <colorspace_fragment>\n}' });
    const o = new THREE.Points(g, this.m); o.frustumCulled = false; o.renderOrder = 20; scene.add(o); this.c = new THREE.Color();
  }
  // o : { n, taille, couleur, vit, monte, grav, vie, etale }
  jet(sorte, p, o = {}) {
    const { n = 1, taille = 0.16, couleur = '#ff5f86', vit = 0.3, monte = 0.5, grav = 0, vie = 1.4, etale = 0.12, tourne = 0 } = o, P = this.g.attributes.position, A = this.g.attributes.aP, C = this.g.attributes.aC;
    for (let k = 0; k < n; k++) {
      const i = this.i = (this.i + 1) % N, r = () => Math.random() * 2 - 1; P.setXYZ(i, p.x + r() * etale, p.y + r() * etale, p.z + r() * etale);
      this.v.set([r() * vit, monte * (0.7 + Math.random() * 0.6) + r() * vit * 0.4, r() * vit], i * 3); this.o[i] = { v: vie * (0.75 + Math.random() * 0.5), d: vie, t: taille * (0.75 + Math.random() * 0.5), g: grav, r: tourne * r() };
      A.setXYZW(i, 0, 0, SORTES.indexOf(sorte), tourne ? r() * 3 : r() * 0.25); this.c.set(Array.isArray(couleur) ? couleur[k % couleur.length] : couleur); C.setXYZ(i, this.c.r, this.c.g, this.c.b); C.needsUpdate = true;
    }
  }
  update(dt) {
    const P = this.g.attributes.position, A = this.g.attributes.aP; for (let i = 0; i < N; i++) { const o = this.o[i]; if (o.v <= 0) { if (A.getY(i)) A.setY(i, 0); continue; } o.v -= dt; const k = 1 - o.v / o.d; this.v[i * 3 + 1] -= o.g * dt;
      P.setXYZ(i, P.getX(i) + this.v[i * 3] * dt, Math.max(0.02, P.getY(i) + this.v[i * 3 + 1] * dt), P.getZ(i) + this.v[i * 3 + 2] * dt); A.setXYZW(i, o.t * Math.min(1, k * 7 + 0.2), Math.max(0, Math.min(1, o.v / o.d * 3)), A.getZ(i), A.getW(i) + o.r * dt); }
    P.needsUpdate = A.needsUpdate = true;
  }
}
// Neige et pluie : entièrement calculées par la carte graphique.
export class Precipitations {
  constructor(scene) {
    const n = 900, g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.u = { t: { value: 0 }, h: { value: 800 }, pluie: { value: 0 }, c: { value: new THREE.Vector3() }, vent: { value: 0.2 }, a: { value: 1 } };
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'uniform float t,h,pluie,vent;uniform vec3 c;varying float s;void main(){vec3 B=vec3(14.,9.,14.);vec3 q=position;s=fract(q.x*37.);float v=mix(.11+.07*s,1.15+.3*s,pluie);q.y=fract(q.y-t*v);q.x=fract(q.x+t*vent*.05+(1.-pluie)*sin(t*.7+s*40.)*.012);vec3 p=(q-vec3(.5,0.,.5))*B+c;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=mix(.035+.04*s,.24,pluie)*h/-m.z*projectionMatrix[1][1];}',
      fragmentShader: 'uniform float pluie,a;varying float s;void main(){vec2 u=gl_PointCoord-.5;float k=pluie>.5?smoothstep(.035,.0,abs(u.x))*smoothstep(.5,.2,abs(u.y))*.5:smoothstep(.5,.25,length(u))*.95;gl_FragColor=vec4(mix(vec3(1.),vec3(.78,.88,1.),pluie),k*a);\n#include <colorspace_fragment>\n}' }));
    this.o.frustumCulled = false; this.o.renderOrder = 15; scene.add(this.o);
  }
  regler(type, vent) { this.o.visible = type === 'pluie' || type === 'orage' || type === 'neige'; this.u.pluie.value = type === 'neige' ? 0 : 1; this.u.vent.value = vent; }
}
