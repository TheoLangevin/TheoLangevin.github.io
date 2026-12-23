// Petit atelier de formes : assemble des primitives colorées en un seul maillage léger.
import * as THREE from 'three';
export const G = {
  boule: (r = 1, d = 16) => new THREE.SphereGeometry(r, d, Math.round(d * 0.7)), boite: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  cyl: (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), cone: (r, h, n = 12) => new THREE.ConeGeometry(r, h, n),
  tore: (r, t, a = Math.PI * 2, n = 28) => new THREE.TorusGeometry(r, t, 8, n, a), caps: (r, h) => new THREE.CapsuleGeometry(r, h, 5, 12), ico: (r, d = 1) => new THREE.IcosahedronGeometry(r, d),
};
const hz = (i) => { const x = Math.sin(i * 78.233) * 43758.5453; return x - Math.floor(x); };
export class Forme {
  constructor() { this.P = []; this.N = []; this.C = []; }
  // o : { p: position, r: rotation, s: échelle, j: irrégularité }
  add(g, couleur, o = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...(o.p ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r ?? [0, 0, 0]))), typeof o.s === 'number' ? new THREE.Vector3(o.s, o.s, o.s) : new THREE.Vector3(...(o.s ?? [1, 1, 1])));
    g = g.clone();
    if (o.j) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + o.j * (hz(Math.round(x * 91) + Math.round(y * 57) * 3 + Math.round(z * 73) * 7) - 0.5); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); }
    g.applyMatrix4(m); if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, c = new THREE.Color(couleur), c2 = o.c2 && new THREE.Color(o.c2);
    const p = g.attributes.position.array, q = g.attributes.normal.array; let a = 1e9, b = -1e9; if (c2) for (let i = 1; i < p.length; i += 3) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); }
    for (let i = 0; i < p.length; i++) { this.P.push(p[i]); this.N.push(q[i]); }
    for (let i = 0; i < n; i++) { const t = c2 ? (p[i * 3 + 1] - a) / (b - a || 1) : 0; this.C.push(c2 ? c.r + (c2.r - c.r) * t : c.r, c2 ? c.g + (c2.g - c.g) * t : c.g, c2 ? c.b + (c2.b - c.b) * t : c.b); }
    return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); return g; }
  mesh(m = matC) { const o = new THREE.Mesh(this.geo(), m); o.castShadow = o.receiveShadow = true; return o; }
}
export const matC = new THREE.MeshLambertMaterial({ vertexColors: true });
export const matBrille = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#8a8a8a' });

export function toile(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
// mailles en jersey : des V empilés
export function maille(c1, c2 = c1, bandes = 0, rep = [10, 8]) {
  const W = 128, H = 128, n = 4; return toile(W, H, (x) => {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = bandes && Math.floor(j / 2) % 2 ? c2 : c1, a = W / n, b = H / n, X = i * a, Y = j * b; x.fillStyle = c; x.fillRect(X, Y, a, b); x.fillStyle = 'rgba(40,10,30,.28)'; x.fillRect(X, Y, a, b);
      for (const s of [0, 1]) { x.save(); x.translate(X + a * (s ? 0.73 : 0.27), Y + b / 2); x.rotate(s ? 0.42 : -0.42); x.fillStyle = c; x.beginPath(); x.ellipse(0, 0, a * 0.21, b * 0.62, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.ellipse(-a * 0.04, -b * 0.1, a * 0.07, b * 0.38, 0, 0, 7); x.fill(); x.restore(); }
    }
  }, rep);
}
