// Bouclette : le modèle 3D, sa toison mèche par mèche et ses animations.
import * as THREE from 'three';

const { PI, sin, cos, sqrt, abs, max, min, exp } = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = (i) => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const TEINTES = [
  { id: 'nature', nom: 'Écrue', hex: '#fffaf2' },
  { id: 'rose', nom: 'Rose betterave', hex: '#f08fb0' },
  { id: 'jaune', nom: 'Jaune oignon', hex: '#f3c04b' },
  { id: 'bleu', nom: 'Bleu pastel', hex: '#7fa8e6' },
  { id: 'violet', nom: 'Violet myrtille', hex: '#a68be0' },
  { id: 'vert', nom: 'Vert prairie', hex: '#93c572' },
  { id: 'corail', nom: 'Corail', hex: '#f58a6c' },
  { id: 'nuit', nom: 'Bleu nuit', hex: '#4a5288' },
];
export const idxTeinte = (id) => max(0, TEINTES.findIndex((t) => t.id === id));

/* ---------- Toison ---------- */
const uni = {
  uTime: { value: 0 }, uRim: { value: new THREE.Color('#ffffff') }, uRimK: { value: 0.5 },
};

function woolMaterial(own, mousse) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni, own);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aS; // longueur, saleté, humidité, mousse
attribute vec3 aC; attribute vec3 aR; // couleur ; taille, hasard, compression
uniform float uTime,uLong,uGarment; uniform vec4 uTouch; uniform vec3 uJig,uWind;
varying vec3 vP,vC; varying vec4 vS; varying float vR;`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normalize(mix(normal, vec3(0.,0.,1.), ${mousse ? '.1' : '.38'}));`)
      .replace('#include <begin_vertex>', `
float L=aS.x*mix(1.,.16,uGarment*aR.z);
float sc=${mousse ? 'aS.w*(1.35+.3*sin(uTime*2.+aR.y*40.))*(.7+.6*aR.y)' : '(mix(.22,.72,smoothstep(.02,.2,L))+.28*smoothstep(.15,1.,L))*aR.x'};
${mousse ? '' : 'sc*=smoothstep(.0,.05,L);'}
vec3 transformed=position*vec3(sc,sc,sc*.92);
transformed.z+=(L*uLong+${mousse ? '.55' : '0.'})*1.;
transformed.xy*=1.-.10*aS.z;
transformed.z*=1.-.22*aS.z;
vP=position; vC=aC; vS=aS; vR=aR.y;
transformed=(instanceMatrix*vec4(transformed,1.)).xyz;
{ // la laine s'enfonce sous le doigt et suit les mouvements avec retard
  vec3 d=transformed-uTouch.xyz; float k=exp(-dot(d,d)*14.)*uTouch.w;
  vec3 nrm=normalize((instanceMatrix*vec4(0.,0.,1.,0.)).xyz);
  transformed-=nrm*k*.13*min(L+.25,1.); transformed+=normalize(d+vec3(.0001))*k*.045;
  float mv=.25+.75*L; float ph=aR.y*6.28;
  transformed+=uJig*mv*(.7+.6*aR.y);
  transformed+=uWind*mv*(.5+.5*sin(uTime*2.6+ph*.35+transformed.x*3.));
}`)
      .replace('#include <project_vertex>', `vec4 mvPosition=modelViewMatrix*vec4(transformed,1.); gl_Position=projectionMatrix*mvPosition;`)
      .replace('#include <worldpos_vertex>', `#if defined(USE_ENVMAP)||defined(DISTANCE)||defined(USE_SHADOWMAP)
vec4 worldPosition=modelMatrix*vec4(transformed,1.);
#endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uRim; uniform float uRimK; varying vec3 vP,vC; varying vec4 vS; varying float vR;`)
      .replace('#include <color_fragment>', mousse ? `
diffuseColor.rgb=mix(vec3(.86,.93,1.),vec3(1.),smoothstep(-.4,.6,vP.z));` : `
float r=length(vP.xy); float a=atan(vP.y,vP.x); float dir=vR>.5?1.:-1.;
float g=smoothstep(.25,.98,sin(a*dir+r*(12./max(.55,min(1.,vS.x+.35)))+vR*40.))*smoothstep(.06,.2,r)*smoothstep(-.35,.1,vP.z);
vec3 col=vC;
col*=mix(vec3(.55,.50,.57),vec3(1.),smoothstep(-.85,.42,vP.z));
col*=1.-g*vec3(.20,.24,.24);
float n=sin(vP.x*7.+vR*50.)*sin(vP.y*8.+vR*31.)*.5+.5;
col=mix(col,vec3(.40,.27,.17)*(.75+.5*n),clamp(vS.y*(.55+.75*n),0.,.88));
col*=mix(vec3(1.),vec3(.70,.72,.78),vS.z);
diffuseColor.rgb=col;`)
      .replace('#include <opaque_fragment>', `
{ float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.4);
  outgoingLight+=uRim*uRimK*f*(.35+.65*diffuseColor.rgb)*${mousse ? '1.3' : '(1.-.5*vS.y)'}; }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (mousse ? 'mousse3' : 'laine3');
  return m;
}

// Points répartis en spirale de Fibonacci sur un ellipsoïde.
function points(n, rad, keep, size) {
  const out = []; const ga = PI * (3 - sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) * 2 / n, r = sqrt(1 - y * y), t = i * ga;
    const d = new THREE.Vector3(cos(t) * r, y, sin(t) * r);
    if (!keep(d)) continue;
    const p = d.clone().multiply(rad);
    const nn = new THREE.Vector3(d.x / rad.x, d.y / rad.y, d.z / rad.z).normalize();
    out.push({ p, n: nn, s: size * (0.88 + 0.26 * rnd(i + n)), d });
  }
  return out;
}

class Toison {
  constructor(parent, pts, geo, geoM, opts = {}) {
    const n = pts.length; this.n = n; this.pts = pts;
    this.own = {
      uTouch: { value: new THREE.Vector4(0, 9, 0, 0) }, uJig: { value: new THREE.Vector3() },
      uWind: { value: new THREE.Vector3() }, uLong: { value: opts.long ?? 1 }, uGarment: { value: 0 },
    };
    this.S = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.C = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    const R = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    for (const a of [this.S, this.C]) a.setUsage(THREE.DynamicDrawUsage);
    const mk = (g, mat) => {
      const gg = g.clone(); gg.setAttribute('aS', this.S); gg.setAttribute('aC', this.C); gg.setAttribute('aR', R);
      const me = new THREE.InstancedMesh(gg, mat, n); me.frustumCulled = false; parent.add(me); return me;
    };
    this.mesh = mk(geo, woolMaterial(this.own, false)); this.mesh.receiveShadow = true;
    this.mousse = mk(geoM, woolMaterial(this.own, true)); this.mousse.visible = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1);
    pts.forEach((p, i) => {
      q.setFromUnitVectors(z, p.n); q2.setFromAxisAngle(z, rnd(i * 3.1) * 6.28);
      m.compose(p.p, q.multiply(q2), new THREE.Vector3(p.s, p.s, p.s));
      this.mesh.setMatrixAt(i, m); this.mousse.setMatrixAt(i, m);
      R.setXYZ(i, 0.9 + 0.22 * rnd(i * 7.7), rnd(i * 1.3 + n), opts.garment ? opts.garment(p) : 0);
      this.S.setXYZW(i, 0.6, 0, 0, 0); this.C.setXYZ(i, 1, 1, 1);
    });
  }
}

/* ---------- Petits outils de modélisation ---------- */
const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
function mesh(g, m, p, parent, cast = true) {
  const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); o.castShadow = cast; parent?.add(o); return o;
}
// membre fuselé aux bouts ronds
function jambe(r1, r2, h) {
  const p = []; for (let i = 0; i <= 6; i++) { const a = -PI / 2 + i / 6 * PI / 2; p.push(new THREE.Vector2(cos(a) * r2 + 1e-4, -h / 2 + sin(a) * r2)); }
  for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2; p.push(new THREE.Vector2(cos(a) * r1 + 1e-4, h / 2 + sin(a) * r1)); }
  return new THREE.LatheGeometry(p, 18);
}
function texYeux() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#fffaf4'; x.fillRect(0, 0, 256, 256);
  let g = x.createRadialGradient(128, 150, 10, 128, 128, 108);
  g.addColorStop(0, '#c98a3c'); g.addColorStop(0.55, '#8a4f22'); g.addColorStop(0.9, '#41210f'); g.addColorStop(1, '#2a140a');
  x.fillStyle = g; x.beginPath(); x.arc(128, 128, 106, 0, 7); x.fill();
  x.strokeStyle = 'rgba(255,205,130,.28)'; x.lineWidth = 2;
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283; x.beginPath(); x.moveTo(128 + cos(a) * 52, 128 + sin(a) * 40); x.lineTo(128 + cos(a) * 92, 128 + sin(a) * 92); x.stroke(); }
  // la pupille horizontale des moutons, arrondie pour rester tendre
  x.fillStyle = '#120806'; x.beginPath(); x.roundRect(54, 82, 148, 88, 44); x.fill();
  g = x.createLinearGradient(0, 20, 0, 140); g.addColorStop(0, 'rgba(10,4,4,.75)'); g.addColorStop(1, 'rgba(10,4,4,0)');
  x.fillStyle = g; x.beginPath(); x.arc(128, 128, 106, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const POSE0 = {
  y: 0, pitch: 0, roll: 0, yaw: 0, hop: 0, sq: 0, nP: 0, hP: 0, hY: 0, hR: 0, earL: 0, earR: 0,
  lidL: 0, lidR: 0, squint: 0, brow: 0, jaw: 0, smile: 0.35, tail: 0, lie: 0, sit: 0, tongue: 0, blush: 0.4,
  h0: 0, h1: 0, h2: 0, h3: 0, k0: 0, k1: 0, k2: 0, k3: 0,
};
const VITE = new Set(['hop', 'lidL', 'lidR', 'jaw', 'h0', 'h1', 'h2', 'h3', 'k0', 'k1', 'k2', 'k3', 'tail', 'earL', 'earR']);

const bosse = (p) => sin(clamp(p) * PI);
// Chaque action modifie la pose cible T selon son avancement p (0 à 1) et le temps t en secondes.
const ACTIONS = {
  hop: { d: 0.55, f(T, p) { T.hop += bosse(p) * 0.34; T.sq += (p < 0.12 || p > 0.88) ? 0.14 : -0.08; T.squint = 0.5; T.h0 = T.h1 = -0.5 * bosse(p); T.h2 = T.h3 = 0.5 * bosse(p); T.k0 = T.k1 = bosse(p); T.earL = T.earR = -0.7 * bosse(p); } },
  joie: { d: 1.5, f(T, p) { const q = (p * 3) % 1; T.hop += bosse(q) * 0.26; T.roll += sin(p * PI * 3) * 0.12; T.squint = 0.75; T.smile = 1; T.tail = sin(p * 40) * 0.9; T.k0 = T.k1 = bosse(q); T.earL = T.earR = -0.8 * bosse(q); T.hR += sin(p * PI * 3) * 0.2; T.blush = 1; } },
  tourne: { d: 1.25, f(T, p, o) { o.spin = sm(0, 1, p) * PI * 2; T.hop += abs(sin(p * PI * 4)) * 0.09; T.smile = 0.9; T.h0 = sin(p * 25) * 0.4; T.h1 = -T.h0; T.h2 = -T.h0; T.h3 = T.h0; } },
  secoue: { d: 1.15, f(T, p) { const a = bosse(p) * sin(p * 60); T.roll += a * 0.2; T.hR += a * 0.45; T.earL = a * 1.3; T.earR = -a * 1.3; T.squint = 1; T.lidL = T.lidR = 0.8; T.tail = a * 1.2; } },
  eternue: { d: 1.0, f(T, p) { const a = sm(0, 0.55, p) * (1 - sm(0.55, 0.62, p)), b = sm(0.55, 0.62, p) * (1 - sm(0.65, 1, p)); T.hP += -a * 0.45 + b * 0.7; T.nP += b * 0.4; T.lidL = T.lidR = max(a, b); T.jaw = a * 0.6 + b; T.hop += b * 0.05; T.earL = T.earR = b * 0.8; } },
  oui: { d: 0.8, f(T, p) { T.hP += sin(p * PI * 4) * 0.22; T.squint = 0.4; } },
  non: { d: 0.9, f(T, p) { T.hY += sin(p * PI * 5) * 0.45 * bosse(p); T.brow = -0.6; T.lidL = T.lidR = 0.35; T.smile = -0.6; T.earL = T.earR = 0.5; } },
  mange: { d: 1.9, f(T, p) { const o = 1 - sm(0.06, 0.16, p); T.jaw = o + (1 - o) * (0.35 + 0.35 * sin(p * 44)); T.hR += (1 - o) * sin(p * 22) * 0.05; T.hP += o * 0.14; T.squint = (1 - o) * 0.6; T.smile = 0.7; T.blush = 0.9; } },
  boit: { d: 3.2, f(T, p) { const a = sm(0, 0.18, p) * (1 - sm(0.86, 1, p)); T.nP += a * 1.05; T.hP += a * 0.02; T.pitch += a * 0.12; T.y -= a * 0.05; T.jaw = a * (0.2 + 0.2 * sin(p * 60)); T.lidL = T.lidR = a * 0.4; T.tail = a * sin(p * 50) * 0.5; } },
  broute: { d: 3.4, f(T, p) { const a = sm(0, 0.15, p) * (1 - sm(0.88, 1, p)); T.nP += a * 1.25; T.hP += -a * 0.12 + a * sin(p * 38) * 0.07; T.pitch += a * 0.2; T.y -= a * 0.09; T.k0 = T.k1 = a * 0.25; T.jaw = a * (0.3 + 0.3 * sin(p * 50)); T.h0 += a * 0.18; T.h1 -= a * 0.12; T.hY += a * sin(p * 9) * 0.2; } },
  tete: { d: 0.7, f(T, p) { const a = sm(0, 0.35, p) * (1 - sm(0.35, 0.5, p)), b = sm(0.38, 0.52, p) * (1 - sm(0.6, 1, p)); T.nP += -a * 0.4 + b * 0.75; T.hP += a * 0.2 + b * 0.35; T.pitch += -a * 0.16 + b * 0.14; T.hop += b * 0.05; T.brow = -0.5; T.squint = 0.4; } },
  baille: { d: 2.4, f(T, p) { const a = bosse(p); T.jaw = a * 1.35; T.hP -= a * 0.35; T.lidL = T.lidR = a * 0.95; T.earL = T.earR = a * 0.6; T.tongue = a; } },
  etire: { d: 2.0, f(T, p) { const a = bosse(p); T.pitch += a * 0.3; T.y -= a * 0.1; T.h0 = T.h1 = -a * 0.75; T.nP -= a * 0.45; T.lidL = T.lidR = a; T.smile = 0.8; } },
  assis: { d: 2.6, f(T, p) { T.sit = sm(0, 0.15, p) * (1 - sm(0.9, 1, p)); T.smile = 0.8; } },
  couche: { d: 2.8, f(T, p) { T.lie = sm(0, 0.15, p) * (1 - sm(0.9, 1, p)); T.smile = 0.8; } },
  patte: { d: 2.0, f(T, p) { const a = sm(0, 0.2, p) * (1 - sm(0.85, 1, p)); T.h1 = -1.15 * a + a * sin(p * 26) * 0.14; T.k1 = 0.9 * a; T.roll += 0.07 * a; T.hR += 0.16 * a; T.smile = 0.9; } },
  salut: { d: 1.9, f(T, p) { const a = sm(0, 0.25, p) * (1 - sm(0.8, 1, p)); T.pitch += a * 0.36; T.y -= a * 0.12; T.h0 = -a * 0.9; T.k1 = a * 1.8; T.h1 = -a * 0.6; T.nP += a * 0.5; T.lidL = T.lidR = a * 0.9; } },
  danse: { d: 3.0, f(T, p) { const s = sin(p * PI * 8); T.roll += s * 0.15; T.hop += abs(s) * 0.1; T.hR -= s * 0.32; T.hY += sin(p * PI * 4) * 0.4; T.squint = 0.6; T.smile = 1; T.tail = s; T.h0 = s * 0.4; T.h1 = -s * 0.4; T.k0 = max(0, s); T.k1 = max(0, -s); T.earL = s * 0.7; T.earR = -s * 0.7; } },
  bele: { d: 1.0, f(T, p) { const a = sm(0, 0.12, p) * (1 - sm(0.75, 1, p)); T.jaw = a * (0.75 + 0.18 * sin(p * 55)); T.hP -= a * 0.22; T.tongue = a * 0.6; T.earL = T.earR = a * 0.35; } },
  frotte: { d: 1.4, f(T, p) { const a = bosse(p); T.hP += a * 0.5; T.hR += sin(p * 16) * 0.3 * a; T.squint = 1; T.lidL = T.lidR = 0.6 * a; T.smile = 1; T.blush = 1; } },
  grelotte: { d: 1.4, f(T, p) { const a = bosse(p) * sin(p * 90); T.roll += a * 0.035; T.hR += a * 0.06; T.jaw = 0.12 + 0.12 * sin(p * 110); T.earL = T.earR = 0.7; T.brow = 0.8; } },
};
export const DUREE = Object.fromEntries(Object.entries(ACTIONS).map(([k, v]) => [k, v.d]));

export class Bouclette {
  constructor({ detail = 1 } = {}) {
    this.root = new THREE.Group();
    this.pose = { ...POSE0 }; this.T = { ...POSE0 };
    this.t = 0; this.anims = []; this.vel = new THREE.Vector3(); this.jig = new THREE.Vector3(); this.jigV = new THREE.Vector3();
    this.prev = new THREE.Vector3(); this.yaw = 0; this.dest = null; this.phase = 0; this.vit = 0;
    this.etat = { dort: false, rumine: false, humeur: 0.6, malade: null, froid: 0, fatigue: 0, boite: false, seche: 1 };
    this.regard = null; this.reg = new THREE.Vector2(); this.blink = 2; this.blinkT = 0; this.touch = null; this.touchK = 0;
    this.croissance = 1; this.vent = 0; this.plaisir = 0; this.spin = 0; this.trainee = 0; this.manuel = null;
    this._build(detail); this.setCroissance(1);
  }

  _build(detail) {
    const skin = this.mPeau = mat('#f0c6a8'), rose = mat('#f2a0a0'), sabot = mat('#4a3630'), creme = mat('#f6d6bd');
    this.fur = [];
    const seg = detail >= 1 ? [14, 10] : [9, 7];
    const gB = new THREE.SphereGeometry(1, ...seg).rotateX(PI / 2);
    const gM = new THREE.SphereGeometry(0.62, 10, 8);
    const corps = this.corps = new THREE.Group(); this.root.add(corps);
    const tronc = this.tronc = new THREE.Group(); corps.add(tronc);
    const R = this.R = new THREE.Vector3(0.44, 0.41, 0.60);
    this.mVentre = mat('#f0c6a8'); this.cPeau = new THREE.Color('#f0c6a8'); this.cLaine = new THREE.Color('#e9d8c4');
    this.ventre = mesh(new THREE.SphereGeometry(1, 32, 24), this.mVentre, null, tronc, false); this.ventre.scale.copy(R); this.ventre.receiveShadow = true;
    // une ombre simple et douce, moins coûteuse que celle de chaque mèche
    const mo = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.ombre = mesh(new THREE.SphereGeometry(1, 20, 14), mo, null, tronc); this.ombre.renderOrder = -1;
    const nB = detail >= 1 ? 470 : 380;
    const ptsB = points(nB, R, (d) => d.y > -0.93 && !(d.z > 0.8 && d.y > 0.15), 0.092);
    this.fCorps = new Toison(tronc, ptsB, gB, gM, { long: 1.05, garment: (p) => sm(-0.95, -0.7, p.d.z) * (1 - sm(0.82, 0.93, p.d.z)) });
    // queue
    this.queue = new THREE.Group(); this.queue.position.set(0, 0.12, -0.58); tronc.add(this.queue);
    this.fQueue = new Toison(this.queue, points(26, new THREE.Vector3(0.05, 0.12, 0.05), () => true, 0.062).map((p) => { p.p.y -= 0.1; p.p.z -= 0.05; return p; }), gB, gM, { long: 0.5 });

    // cou et tête
    const cou = this.cou = new THREE.Group(); cou.position.set(0, 0.17, 0.42); corps.add(cou);
    const gc = mesh(new THREE.CapsuleGeometry(0.165, 0.3, 6, 16), this.mVentre, [0, 0.16, 0.05], cou, false); gc.rotation.x = 0.35;
    this.fCou = new Toison(cou, points(120, new THREE.Vector3(0.215, 0.29, 0.215), (d) => d.y < 0.72 && d.y > -0.9, 0.082).map((p) => {
      p.p.applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.35); p.n.applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.35); p.p.y += 0.13; p.p.z += 0.05; return p;
    }), gB, gM, { long: 0.8 });
    const tete = this.tete = new THREE.Group(); tete.position.set(0, 0.46, 0.2); cou.add(tete);

    const gT = new THREE.SphereGeometry(1, 56, 42), P = gT.attributes.position, col = new Float32Array(P.count * 3);
    const cFace = new THREE.Color('#f3cbb0'), cMus = new THREE.Color('#fbe3d3'), cJoue = new THREE.Color('#ef9a94'), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const m = sm(0.35, 1, z) * sm(0.75, -0.25, y);
      let px = x * 0.285, py = y * 0.30, pz = z * 0.275;
      pz += m * 0.155; py -= m * 0.055; px *= 1 - m * 0.16;
      px *= 1 + 0.07 * sm(0.5, 0, abs(y + 0.25)); // joues
      P.setXYZ(i, px, py, pz);
      c.copy(cFace).lerp(cMus, sm(0.25, 0.85, m));
      const jx = abs(px) - 0.205, jy = py + 0.075, jz = pz - 0.2;
      c.lerp(cJoue, 0.75 * exp(-(jx * jx + jy * jy + jz * jz) * 190));
      col.set([c.r, c.g, c.b], i * 3);
    }
    gT.setAttribute('color', new THREE.BufferAttribute(col, 3)); gT.computeVertexNormals();
    this.mFace = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.crane = mesh(gT, this.mFace, null, tete); this.crane.receiveShadow = true;
    // nez en Y et bouche
    const nez = new THREE.Group(); nez.position.set(0, -0.045, 0.425); nez.rotation.x = 0.2; tete.add(nez);
    const gn = new THREE.SphereGeometry(1, 20, 14), pn = gn.attributes.position;
    for (let i = 0; i < pn.count; i++) { const y = pn.getY(i); pn.setX(i, pn.getX(i) * (0.62 + 0.38 * sm(-0.9, 0.5, y))); } gn.computeVertexNormals();
    this.nez = mesh(gn, mat('#e88a93'), null, nez, false); this.nez.scale.set(0.066, 0.043, 0.03);
    for (const s of [-1, 1]) { const n = mesh(new THREE.SphereGeometry(1, 10, 8), mat('#9c4a58'), [s * 0.03, 0.002, 0.024], nez, false); n.scale.set(0.012, 0.009, 0.008); n.rotation.z = s * 0.6; }
    const brille = mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe9ea' }), [-0.012, 0.023, 0.021], nez, false); brille.scale.set(0.017, 0.006, 0.006);
    this.bouche = this._bouche(); tete.add(this.bouche); this._projBouche();
    this.gueule = mesh(new THREE.SphereGeometry(1, 20, 14), mat('#7d2f3c'), [0, -0.135, 0.355], tete, false);
    this.langue = mesh(new THREE.SphereGeometry(1, 14, 10), mat('#f08a94'), [0, -0.15, 0.385], tete, false);

    // yeux
    const tex = texYeux(); this.yeux = [];
    for (const s of [-1, 1]) {
      const o = new THREE.Group(); o.position.set(s * 0.168, 0.055, 0.215); o.rotation.set(-0.02, s * 0.5, 0); o.scale.set(1, 1.12, 1); tete.add(o);
      const r = 0.083, ge = new THREE.SphereGeometry(r, 28, 20), pe = ge.attributes.position, uv = ge.attributes.uv;
      for (let i = 0; i < pe.count; i++) uv.setXY(i, pe.getX(i) / r * 0.5 + 0.5, pe.getY(i) / r * 0.5 + 0.5);
      const oeil = mesh(ge, new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.18 }), null, o, false);
      const hl = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      const h1 = mesh(new THREE.SphereGeometry(1, 12, 10), hl, [-s * 0.012 - 0.018, 0.034, r * 0.88], o, false); h1.scale.set(0.02, 0.023, 0.008);
      const h2 = mesh(new THREE.SphereGeometry(1, 8, 6), hl, [0.026, -0.028, r * 0.9], o, false); h2.scale.set(0.0095, 0.0095, 0.005);
      const gl = new THREE.SphereGeometry(r * 1.07, 28, 12, 0, PI * 2, 0, PI / 2);
      const ml = mat('#eebfa3', { side: THREE.DoubleSide });
      const haut = mesh(gl, ml, null, o, false), bas = mesh(gl, mat('#f3cbb0', { side: THREE.DoubleSide }), null, o, false);
      haut.rotation.order = bas.rotation.order = 'ZXY';
      const cil = new THREE.Group(); haut.add(cil);
      for (let k = 0; k < 4; k++) {
        const a = s * (0.25 + k * 0.27), g = new THREE.ConeGeometry(0.0062, 0.05, 5); g.translate(0, 0.025, 0); g.rotateX(PI / 2 - 0.35);
        const l = mesh(g, mat('#5b3427'), [sin(a) * r * 1.06, 0.002, cos(a) * r * 1.06], cil, false); l.rotation.y = a * 1.35;
      }
      this.yeux.push({ o, oeil, haut, bas, s, h1, h2 });
      const b = mesh(new THREE.CapsuleGeometry(0.009, 0.045, 4, 8), mat('#b87a58'), [s * 0.135, 0.172, 0.262], tete, false); b.rotation.z = PI / 2; b.rotation.y = s * 0.45; this.yeux.at(-1).sourcil = b;
    }
    // oreilles
    this.oreilles = [];
    for (const s of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(s * 0.235, 0.115, 0.02); tete.add(piv);
      const g = new THREE.SphereGeometry(1, 22, 16), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = (x + 1) / 2; p.setXYZ(i, u * 0.27, y * 0.078 * (0.45 + 1.1 * sin(min(1, u * 1.05) * PI * 0.86)) - u * u * 0.05, z * 0.022 - (1 - y * y) * 0.022 * (z > 0 ? 1 : 0)); }
      g.computeVertexNormals();
      const a = mesh(g, skin, null, piv), b = mesh(g, rose, [0.012, 0, 0.011], piv, false); b.scale.set(0.86, 0.68, 0.7);
      piv.scale.x = s; piv.userData.s = s; if (s < 0) { a.material = skin.clone(); a.material.side = THREE.DoubleSide; b.material = rose.clone(); b.material.side = THREE.DoubleSide; }
      this.oreilles.push(piv);
    }
    // toupet
    const ptsT = points(150, new THREE.Vector3(0.29, 0.295, 0.27), (d) => d.y > 0.3 && !(d.z > 0.42 && d.y < 0.74) || (d.z < -0.2 && d.y > -0.75), 0.083);
    this.fTete = new Toison(tete, ptsT, gB, gM, { long: 0.75, garment: (p) => (p.d.y > 0.25 ? 1 : 0) });

    // pattes
    this.pattes = [];
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
      const h = new THREE.Group(); h.position.set(sx * 0.235, -0.2, sz * 0.31); corps.add(h);
      const cu = mesh(jambe(0.098, 0.071, 0.3), skin, [0, -0.14, 0], h);
      const g = new THREE.Group(); g.position.y = -0.29; h.add(g);
      mesh(jambe(0.071, 0.058, 0.24), skin, [0, -0.12, 0], g);
      for (const e of [-1, 1]) { const s = mesh(new THREE.SphereGeometry(1, 12, 10), sabot, [e * 0.031, -0.255, 0.018], g); s.scale.set(0.04, 0.05, 0.078); }
      this.pattes.push({ h, g, sx, sz, cu });
    });
    this.fur = [this.fCorps, this.fCou, this.fTete, this.fQueue];
    this.total = this.fur.reduce((a, f) => a + f.n, 0);

    // collier et grelot
    this.collier = new THREE.Group(); this.collier.position.set(0, 0.255, 0.1); this.collier.rotation.x = 0.35; cou.add(this.collier);
    this.mCollier = mat('#c8324f');
    const cr = mesh(new THREE.TorusGeometry(0.262, 0.024, 10, 40), this.mCollier, null, this.collier, false); cr.rotation.x = PI / 2;
    this.grelot = new THREE.Group(); this.grelot.position.set(0, -0.02, 0.285); this.collier.add(this.grelot);
    const or = new THREE.MeshPhongMaterial({ color: '#f2b632', specular: '#fff3c4', shininess: 60 });
    mesh(new THREE.SphereGeometry(0.052, 18, 14), or, [0, -0.045, 0], this.grelot);
    const f = mesh(new THREE.TorusGeometry(0.052, 0.0065, 6, 24), or, [0, -0.045, 0], this.grelot, false); f.rotation.x = PI / 2;
    mesh(new THREE.BoxGeometry(0.008, 0.03, 0.06), mat('#5c3a10'), [0, -0.085, 0.02], this.grelot, false);

    // zones sensibles, invisibles
    this.zones = []; const mz = new THREE.MeshBasicMaterial();
    const zone = (nom, r, p, par) => { const o = mesh(new THREE.SphereGeometry(1, 14, 10), mz, p, par, false); o.scale.set(...r); o.visible = false; o.userData.zone = nom; this.zones.push(o); return o; };
    this.zCorps = zone('dos', [1, 1, 1], [0, 0, 0], tronc);
    zone('cou', [0.31, 0.32, 0.31], [0, 0.12, 0.07], cou);
    zone('tete', [0.33, 0.35, 0.36], [0, 0.03, 0.06], tete);
    this.oreilles.forEach((o) => { zone('oreilles', [0.17, 0.12, 0.08], [0.17, 0, 0], o); });
    this.pattes.forEach((p, i) => { const z = zone('pattes', [0.13, 0.3, 0.15], [0, -0.28, 0], p.h); z.userData.patte = i; });
    this.habits = {}; this.accroches = { tete, cou: this.collier, tronc, pattes: this.pattes };
  }

  _bouche() {
    this.gBouche = new THREE.BufferGeometry(); const N = 14, M = 6; this.NB = [N, M];
    this.gBouche.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * M * 3), 3));
    const id = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; id.push(a, b, a + M, b, b + M, a + M); }
    this.gBouche.setIndex(id); const m = new THREE.Mesh(this.gBouche, new THREE.MeshBasicMaterial({ color: '#8a3f45' })); m.frustumCulled = false; return m;
  }
  _projBouche() {
    const N = this.NB[0], rc = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(0, 0, -1), m = new THREE.Mesh(this.crane.geometry, new THREE.MeshBasicMaterial());
    this.zs = (y) => { rc.set(o.set(0, y, 2), d); return rc.intersectObject(m)[0]?.point.z ?? 0.36; }; this.zG = [this.zs(-0.13), this.zs(-0.15), this.zs(-0.175)];
    this.zB = [-1, -0.5, 0, 0.5, 1].map((s) => Array.from({ length: N }, (_, i) => { const u = i / (N - 1) * 2 - 1; rc.set(o.set(u * 0.092, this._yB(u, s), 2), d); return rc.intersectObject(m)[0]?.point.z ?? 0.3; }));
  }
  _yB(u, s) { return -0.112 - 0.013 * (1 - abs(abs(u) - 0.5) * 2) + s * 0.04 * u * u; }
  _majBouche(s) {
    if (abs(s - (this._s ?? 9)) < 0.01) return; this._s = s;
    const [N, M] = this.NB, p = this.gBouche.attributes.position;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1) * 2 - 1, r = 0.0098 * (1 - 0.45 * u * u), q = clamp((s + 1) * 2, 0, 3.999), a0 = Math.floor(q);
      const x = u * 0.092, y = this._yB(u, s), z = lerp(this.zB[a0][i], this.zB[a0 + 1][i], q - a0) + 0.005;
      for (let j = 0; j < M; j++) { const a = j / M * PI * 2; p.setXYZ(i * M + j, x, y + sin(a) * r, z + cos(a) * r); }
    }
    p.needsUpdate = true;
  }

  /* ----- toison ----- */
  chaque(fn) { let k = 0; for (const f of this.fur) for (let i = 0; i < f.n; i++) fn(f, i, k++); }
  charger({ len, dirt, dye }) {
    const c = new THREE.Color(); this.teinte = new Uint8Array(this.total);
    const pal = TEINTES.map((t) => new THREE.Color(t.hex));
    this.chaque((f, i, k) => {
      f.S.setXYZW(i, len[k] / 200, dirt[k] / 255, 0, 0); this.teinte[k] = dye[k];
      c.copy(pal[dye[k]] ?? pal[0]); const v = 0.965 + 0.07 * rnd(k); f.C.setXYZ(i, c.r * v, c.g * v, c.b * v);
    });
    this.majToison();
  }
  extraire() {
    const len = new Uint8Array(this.total), dirt = new Uint8Array(this.total);
    this.chaque((f, i, k) => { len[k] = clamp(f.S.getX(i) * 200, 0, 255); dirt[k] = clamp(f.S.getY(i) * 255, 0, 255); });
    return { len, dirt, dye: this.teinte.slice() };
  }
  majToison() { for (const f of this.fur) { f.S.needsUpdate = true; f.C.needsUpdate = true; } this._stats = null; }
  stats() {
    if (this._stats) return this._stats; let l = 0, d = 0, w = 0, m = 0;
    this.chaque((f, i) => { l += f.S.getX(i); d += f.S.getY(i); w += f.S.getZ(i); m += f.S.getW(i); });
    const n = this.total; return (this._stats = { len: l / n, sale: d / n, eau: w / n, mousse: m / n });
  }
  // Applique fn(S, index, proximité) aux mèches proches d'un point du monde.
  pinceau(point, rayon, fn) {
    const v = new THREE.Vector3(); let k0 = 0, n = 0;
    for (const f of this.fur) {
      v.copy(point); f.mesh.worldToLocal(v); const r = rayon; let ch = false;
      for (let i = 0; i < f.n; i++) { const q = f.pts[i].p, y = q.y - v.y, bas = f === this.fCorps && v.y < 0.02 && y < 0 ? 0.35 : 1, d = Math.hypot((q.x - v.x) * (bas < 1 ? 0.6 : 1), y * bas, q.z - v.z); if (d < r) { fn(f, i, 1 - d / r, k0 + i); ch = true; n++; } }
      if (ch) { f.S.needsUpdate = true; f.C.needsUpdate = true; } k0 += f.n;
    }
    this._stats = null; return n;
  }
  teindre(f, i, k, idx) { const c = new THREE.Color(TEINTES[idx].hex), v = 0.965 + 0.07 * rnd(k); this.teinte[k] = idx; f.C.setXYZ(i, c.r * v, c.g * v, c.b * v); }
  posMeche(f, i, out = new THREE.Vector3()) { return f.mesh.localToWorld(out.copy(f.pts[i].p).addScaledVector(f.pts[i].n, f.S.getX(i) * f.pts[i].s)); }

  setCroissance(g) {
    this.croissance = g; const e = this.ech = lerp(0.60, 1, g);
    this.root.scale.setScalar(e); this.tete.scale.setScalar(lerp(1.3, 1.02, g));
    const b = lerp(0.84, 1, g); this.tronc.scale.set(b, b, lerp(0.8, 1, g)); this.pat = lerp(1.06, 1, g);
    for (const p of this.pattes) p.h.scale.setScalar(this.pat);
    this.base = 0.2 + (0.29 + 0.305) * this.pat;
  }

  /* ----- comportement ----- */
  jouer(nom, cb) { const a = ACTIONS[nom]; if (!a) return; if (this.anims.length > 2) this.anims.shift(); this.anims.push({ nom, t: 0, d: a.d, f: a.f, cb }); }
  occupe(nom) { return nom ? this.anims.some((a) => a.nom === nom) : this.anims.length > 0; }
  stop() { this.anims.length = 0; }
  allerA(x, z, cb, v = 0.95) { this.dest = { x, z, cb, v }; }
  arret() { this.dest = null; }

  toucher(p) { this.touch = p ? (this.touch ?? new THREE.Vector3()).copy(p) : null; }

  update(dt) {
    dt = min(dt, 0.05); this.t += dt; const t = this.t, T = this.T, e = this.etat;
    Object.assign(T, POSE0); uni.uTime.value = t;
    // humeur de fond
    const h = e.humeur; T.smile = lerp(-0.9, 0.95, h); T.brow = h < 0.35 ? (0.35 - h) * 2.4 : 0; T.blush = 0.3 + 0.4 * h;
    T.earL = T.earR = lerp(0.75, 0, sm(0.1, 0.5, h)) + sin(t * 0.7) * 0.04; T.tail = sin(t * 1.3) * 0.1 + (h > 0.75 ? sin(t * 14) * 0.22 * (sin(t * 0.8) > 0.2 ? 1 : 0) : 0);
    T.lidL = T.lidR = clamp(0.06 + e.fatigue * 0.4 + (e.malade ? 0.25 : 0));
    T.hP = 0.02 + sin(t * 0.9) * 0.015 + (h < 0.3 ? 0.14 : 0); T.nP = (1 - h) * 0.16 + sin(t * 1.1) * 0.012; T.hR = sin(t * 0.43) * 0.045;
    // oreilles qui frémissent
    const fr = sin(t * 0.61) * sin(t * 1.7); if (fr > 0.86) T.earL += sin(t * 38) * 0.35; if (fr < -0.86) T.earR += sin(t * 38) * 0.35;
    // regard
    let ry = sin(t * 0.31) * 0.25 + sin(t * 0.83) * 0.1, rp = sin(t * 0.5) * 0.05;
    if (this.regard && !e.dort) {
      const v = this._v1 ??= new THREE.Vector3(), w = this._v2 ??= new THREE.Vector3();
      this.tete.getWorldPosition(w); v.copy(this.regard).sub(w); const a = this.root.rotation.y;
      const lx = v.x * cos(a) - v.z * sin(a), lz = v.x * sin(a) + v.z * cos(a);
      ry = clamp(Math.atan2(lx, lz), -1.05, 1.05); rp = clamp(-Math.atan2(v.y, Math.hypot(lx, lz)), -0.55, 0.75);
    }
    this.reg.x += (ry - this.reg.x) * (1 - exp(-dt * 7)); this.reg.y += (rp - this.reg.y) * (1 - exp(-dt * 7));
    T.hY += this.reg.x * 0.72; T.hP += this.reg.y * 0.55; T.nP += this.reg.y * 0.25;
    // clignements
    this.blink -= dt; if (this.blink < 0) { this.blink = 1.6 + Math.random() * 3.6; this.blinkT = 0.16; }
    if (this.blinkT > 0) { this.blinkT -= dt; T.lidL = T.lidR = 1; }
    // caresse : elle ferme les yeux et se penche vers la main
    this.touchK += ((this.touch ? 1 : 0) - this.touchK) * (1 - exp(-dt * 9));
    if (this.plaisir > 0.05) { const p = clamp(this.plaisir); T.squint = max(T.squint, p); T.lidL = max(T.lidL, p * 0.55); T.lidR = max(T.lidR, p * 0.55); T.smile = lerp(T.smile, 1, p); T.blush = max(T.blush, p); T.earL += p * 0.35; T.earR += p * 0.35; T.tail += sin(t * 18) * 0.3 * p; T.hR += sin(t * 2.2) * 0.12 * p; }
    if (e.malade === 'ballonnement') T.brow = 0.8;
    if (e.malade === 'coupdechaud') { T.jaw = 0.35 + 0.2 * sin(t * 13); T.tongue = 0.8; }
    // déplacement
    let v = 0;
    if (this.dest && !e.dort) {
      const d = this.dest, r = this.root.position, dx = d.x - r.x, dz = d.z - r.z, D = Math.hypot(dx, dz);
      if (D < 0.09) { const cb = d.cb; this.dest = null; cb?.(); }
      else {
        const but = Math.atan2(dx, dz); let da = ((but - this.yaw + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
        this.yaw += clamp(da, -4.5 * dt, 4.5 * dt); v = d.v * clamp(1.15 - abs(da)) * min(1, D * 3 + 0.25);
        r.x += sin(this.yaw) * v * dt; r.z += cos(this.yaw) * v * dt;
      }
    } else if (this.cap != null) { const da = ((this.cap - this.yaw + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; this.yaw += da * (1 - exp(-dt * 4)); if (abs(da) > 0.25) v = 0.3; }
    if (this.manuel != null) v = this.manuel;
    this.vit += (v - this.vit) * (1 - exp(-dt * 10));
    if (this.vit > 0.03) {
      this.phase += dt * (4.2 + this.vit * 5.2) / this.ech; const a = clamp(this.vit * 0.75, 0, 0.85), f = this.phase;
      const pas = (o) => [sin(f + o) * a, max(0, cos(f + o)) * a * 1.5];
      const course = this.vit > 1.8;
      [[0, 0], [1, PI], [2, course ? PI * 0.8 : PI], [3, course ? PI * 1.7 : 0]].forEach(([i, o]) => { const [x, k] = pas(o); T['h' + i] += x; T['k' + i] += k; });
      T.hop += abs(sin(f)) * 0.035 * min(2.4, this.vit); T.roll += sin(f) * 0.03; T.nP += sin(f * 2) * 0.03; T.pitch += course ? sin(f) * 0.07 : 0;
      if (e.boite) { T.hop += max(0, sin(f)) * 0.07; T.h0 *= 0.2; T.k0 = 0.9; T.roll += 0.06; }
    } else if (e.boite) { T.k0 = 0.7; T.h0 = -0.35; }
    // sommeil et rumination
    if (e.dort) { T.lie = 1; T.lidL = T.lidR = 1; T.nP = 0.62; T.hP = 0.12 + sin(t * 1.3) * 0.02; T.hY = 0.3; T.hR = 0.16; T.earL = T.earR = 0.55; T.smile = 0.5; T.squint = 0; T.jaw = 0; T.brow = 0; T.tail = 0; }
    else if (e.rumine) { T.lie = 1; T.jaw = 0.16 + 0.16 * sin(t * 6.5); T.hR += sin(t * 6.5) * 0.035; T.lidL = max(T.lidL, 0.4); T.lidR = max(T.lidR, 0.4); }
    // actions
    this.spin = 0; const o = this;
    for (const a of [...this.anims]) { a.t += dt; const p = a.t / a.d; if (p >= 1) { this.anims.splice(this.anims.indexOf(a), 1); a.cb?.(); continue; } a.f(T, p, o); }
    if (this.surPose) this.surPose(T, t);

    // lissage
    const P = this.pose, k1 = 1 - exp(-dt * 9), k2 = 1 - exp(-dt * 26), k3 = 1 - exp(-dt * 4.5);
    for (const k in P) P[k] += (T[k] - P[k]) * (k === 'lie' || k === 'sit' ? k3 : VITE.has(k) ? k2 : k1);
    this._appliquer(P, dt, t);
  }

  _appliquer(P, dt, t) {
    const lie = P.lie, sit = P.sit, corps = this.corps;
    this.root.rotation.y = this.yaw + this.spin; this.root.position.y = (this.sol ?? 0);
    corps.position.y = (this.base + P.y) * (1 - lie) + 0.40 * lie - sit * 0.17 + P.hop + (1 - lie) * 0;
    corps.rotation.set(P.pitch - sit * 0.62, P.yaw, P.roll);
    const res = sin(t * (this.etat.dort ? 1.5 : 2.1)) * 0.013, g = this.etat.malade === 'ballonnement' ? 0.16 : 0;
    const b = this.tronc, s0 = lerp(0.84, 1, this.croissance), sz = lerp(0.8, 1, this.croissance);
    b.scale.set(s0 * (1 + res + g + P.sq * 0.5), s0 * (1 + res * 1.3 + g * 0.5 - P.sq), sz * (1 + res * 0.4));
    this.cou.rotation.x = P.nP + sit * 0.5 - lie * 0.05; this.cou.rotation.y = P.hY * 0.35;
    this.tete.rotation.set(P.hP + sit * 0.12 + 0.02, P.hY * 0.75, P.hR);
    this.queue.rotation.set(0.35, 0, P.tail); 
    this.oreilles.forEach((o, i) => { const v = i ? P.earR : P.earL, s = o.userData.s; o.rotation.set(0, -s * (0.25 + v * 0.12), s * (-0.2 - v * 0.75)); });
    // pattes repliées quand elle se couche
    this.pattes.forEach((p, i) => {
      const av = p.sz > 0; let h = -P['h' + i], k = P['k' + i];
      if (lie > 0.01) { h = lerp(h, av ? -1.35 : -1.2, lie); k = lerp(k, av ? 2.5 : 2.35, lie); }
      if (sit > 0.01) { h = lerp(h, av ? 0.55 : -0.95, sit); k = lerp(k, av ? 0 : 0.25, sit); }
      p.h.rotation.x = h; p.g.rotation.x = k; p.h.position.y = -0.2 + lie * 0.06; p.h.rotation.z = -p.sx * sit * 0.12 * (av ? 0 : 1) + lie * p.sx * 0.18;
    });
    // visage
    this._majBouche(clamp(P.smile * (1 - clamp(P.jaw) * 0.5), -1, 1)); const j = max(0, P.jaw);
    const jm = min(1.3, j);
    this.gueule.scale.set(0.046 + jm * 0.012, 0.004 + jm * 0.036, 0.05); this.gueule.position.set(0, -0.13 - jm * 0.018, this.zG[1] - 0.027); this.gueule.rotation.x = 0.45; this.gueule.visible = j > 0.06;
    this.langue.scale.set(0.032, 0.013 + jm * 0.006, 0.04 + P.tongue * 0.025); this.langue.position.set(0, -0.14 - jm * 0.032, this.zG[2] - 0.004 + P.tongue * 0.018); this.langue.rotation.x = 0.35; this.langue.visible = j > 0.14; this.bouche.visible = j < 0.22;
    this.bouche.position.y = 0; 
    this.yeux.forEach(({ o, oeil, haut, bas, s, h1, h2, sourcil }, i) => {
      const l = clamp(i ? P.lidR : P.lidL), q = clamp(P.squint);
      const eU = lerp(lerp(0.95, 0.62, q), q > 0.5 ? 0.25 : -0.3, l), eL = lerp(-1.05, q > 0.5 ? 0.2 : -0.3, max(q * 0.75, l));
      haut.rotation.set(-eU, 0, -s * P.brow * 0.3); bas.rotation.set(PI - eL, 0, 0);
      oeil.rotation.set(clamp(this.reg.y, -0.3, 0.3) * 0.5, clamp(this.reg.x, -0.6, 0.6) * 0.35, 0);
      h1.visible = eU > 0.42; h2.visible = eL < -0.35 && eU > -0.2;
      sourcil.position.y = 0.17 + (P.brow > 0 ? 0.012 : -0.006) * abs(P.brow) + q * 0.012 - l * 0.008; sourcil.rotation.z = PI / 2 + s * P.brow * -0.42;
    });
    // inertie de la laine et du grelot
    const w = this._w ??= new THREE.Vector3(); corps.getWorldPosition(w); const acc = this._a ??= new THREE.Vector3();
    if (dt > 0) {
      acc.copy(w).sub(this.prev).divideScalar(dt); if (acc.length() > 12) acc.set(0, 0, 0); this.prev.copy(w);
      const a = this.root.rotation.y, lx = acc.x * cos(a) - acc.z * sin(a), lz = acc.x * sin(a) + acc.z * cos(a);
      const roulis = (P.roll - (this._r0 ?? 0)) / dt; this._r0 = P.roll;
      this.jigV.x += (-(lx + roulis * 0.35) * 0.9 - this.jig.x * 190 - this.jigV.x * 13) * dt * 1;
      this.jigV.y += (-acc.y * 2.6 - this.jig.y * 190 - this.jigV.y * 11) * dt;
      this.jigV.z += (-lz * 0.9 - this.jig.z * 190 - this.jigV.z * 13) * dt;
      this.jig.addScaledVector(this.jigV, dt); this.jig.clampLength(0, 0.075);
    }
    this.grelot.rotation.set(clamp(this.jigV.z * 0.5, -0.7, 0.7) - 0.2, 0, clamp(this.jigV.x * 0.7, -0.8, 0.8));
    const st = this.stats(), Lc = st.len, L2 = this._v3 ??= new THREE.Vector3();
    for (const f of this.fur) {
      f.own.uJig.value.copy(this.jig); f.own.uWind.value.set(this.vent * 0.028, 0, this.vent * 0.012);
      f.mousse.visible = st.mousse > 0.003; f.own.uGarment.value = f === this.fCorps ? (this.habits.corps ? 1 : 0) : f === this.fTete ? (this.habits.tete?.couvre ? 1 : 0) : 0;
      if (this.touch) { L2.copy(this.touch); f.mesh.worldToLocal(L2); f.own.uTouch.value.set(L2.x, L2.y, L2.z, this.touchK); } else f.own.uTouch.value.w = this.touchK;
    }
    this.mVentre.color.copy(this.cPeau).lerp(this.cLaine, sm(0.06, 0.25, Lc)); const e = 0.05 + Lc * 0.1; this.zCorps.scale.set(this.R.x + e, this.R.y + e, this.R.z + e); this.ombre.scale.copy(this.zCorps.scale).multiplyScalar(0.94);
    this.collier.scale.setScalar(lerp(0.88, 1.32, clamp(this.fCou.S.getX(30))));
    this.nez.material.color.set(this.etat.froid > 0.6 || this.etat.malade === 'rhume' ? '#e8566c' : '#e88a93');
  }
  bouchePos(out = new THREE.Vector3()) { return this.tete.localToWorld(out.set(0, -0.1, 0.43)); }
  tetePos(out = new THREE.Vector3()) { return this.tete.localToWorld(out.set(0, 0.1, 0)); }
}
export { uni as uniLaine, ACTIONS };
