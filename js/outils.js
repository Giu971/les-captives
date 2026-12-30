// Petites fonctions partagées par tout le site.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const ease = {
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  out: t => 1 - Math.pow(1 - t, 3),
  out5: t => 1 - Math.pow(1 - t, 5),
  in: t => t * t * t,
  back: t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2),
};
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const pol = (r, deg) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)];

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
export const mat = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), typeof s === 'number' ? S.set(s, s, s) : S.set(...s));

// Un Kit empile des géométries par matériau, puis les fond en un seul maillage par matériau.
export class Kit {
  constructor() { this.bins = new Map(); this.extras = []; }
  add(material, geo, matrix) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.morphAttributes = {}; g.clearGroups();
    if (matrix) g.applyMatrix4(matrix);
    if (!this.bins.has(material)) this.bins.set(material, []);
    this.bins.get(material).push(g);
    return this;
  }
  // forme extrudée : dessus et chants peuvent avoir deux finitions différentes
  plate(top, side, geo, matrix) { const [a, b] = splitCaps(geo); this.add(top, a, matrix); this.add(side || top, b, matrix); return this; }
  obj(o) { this.extras.push(o); return this; }
  build(name = '') {
    const G = new THREE.Group(); G.name = name;
    for (const [m, list] of this.bins) {
      const me = new THREE.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], m);
      me.castShadow = !m.transparent; me.receiveShadow = !m.transparent; G.add(me);
    }
    for (const o of this.extras) G.add(o);
    this.bins.clear();
    return G;
  }
}

export function splitCaps(geo) {
  const out = [];
  for (const id of [0, 1]) {
    const g = new THREE.BufferGeometry(), gr = geo.groups.filter(x => x.materialIndex === id);
    for (const k of ['position', 'normal', 'uv']) {
      const a = geo.attributes[k], n = a.itemSize, tot = gr.reduce((s, x) => s + x.count, 0), arr = new Float32Array(tot * n);
      let o = 0; for (const x of gr) { arr.set(a.array.subarray(x.start * n, (x.start + x.count) * n), o); o += x.count * n; }
      g.setAttribute(k, new THREE.BufferAttribute(arr, n));
    }
    out.push(g);
  }
  return out;
}

// extrusion posée entre z0 et z0+ep, chanfrein compris
export function extrude(shape, z0, ep, bevel = .008, { seg = 1, smoothAngle = .5, curve = 24 } = {}) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-4, ep - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: curve });
  g.translate(0, 0, z0 + bevel);
  if (!smoothAngle) return g;
  const groups = g.groups.map(x => ({ ...x })), s = creased(g, smoothAngle); s.groups = groups; return s;
}
// arrête vive ou arrondi : deux facettes voisines partagent leur normale si leur angle est plus petit que a. Même résultat que toCreasedNormals de three, en cinq fois plus vite : les sommets se rangent par nombres, pas par textes
export function creased(geo, a = .5) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = p.length / 3, seuil = Math.cos(a), M = (1 + 1e-10) * 1e2, F = new Float64Array(n), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) { const o = i * 3, x = p[o + 6] - p[o + 3], y = p[o + 7] - p[o + 4], z = p[o + 8] - p[o + 5], u = p[o] - p[o + 3], v = p[o + 1] - p[o + 4], w = p[o + 2] - p[o + 5], X = y * w - z * v, Y = z * u - x * w, Z = x * v - y * u, l = Math.sqrt(X * X + Y * Y + Z * Z) || 1; F[i] = X / l; F[i + 1] = Y / l; F[i + 2] = Z / l; }
  let T = 16; while (T < n * 2) T *= 2; const tete = new Int32Array(T).fill(-1), suite = new Int32Array(n), case_ = new Int32Array(n), K = new Int32Array(n * 3);
  for (let i = 0; i < n; i++) { const o = i * 3, x = K[o] = p[o] * M, y = K[o + 1] = p[o + 1] * M, z = K[o + 2] = p[o + 2] * M; let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ h >>> 15) & T - 1; case_[i] = h; suite[i] = tete[h]; tete[h] = i; }
  for (let i = 0; i < n; i++) { const o = i * 3, f = i - i % 3, x = F[f], y = F[f + 1], z = F[f + 2]; let X = 0, Y = 0, Z = 0;
    for (let j = tete[case_[i]]; j >= 0; j = suite[j]) { const q = j * 3; if (K[q] !== K[o] || K[q + 1] !== K[o + 1] || K[q + 2] !== K[o + 2]) continue; const e = j - j % 3, r = F[e], s = F[e + 1], t = F[e + 2]; if (x * r + y * s + z * t > seuil) { X += r; Y += s; Z += t; } }
    const l = Math.sqrt(X * X + Y * Y + Z * Z) || 1; N[o] = X / l; N[o + 1] = Y / l; N[o + 2] = Z / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}

// polygone à coins arrondis -> THREE.Shape ou Path
export function rounded(points, r = .05, Cls = THREE.Shape) {
  const s = new Cls(), n = points.length;
  points.forEach((p, i) => {
    const a = points[(i - 1 + n) % n], b = points[(i + 1) % n], rad = p[2] ?? r;
    const v1 = [a[0] - p[0], a[1] - p[1]], v2 = [b[0] - p[0], b[1] - p[1]], l1 = Math.hypot(...v1), l2 = Math.hypot(...v2);
    const d = Math.min(rad, l1 * .49, l2 * .49), s1 = [p[0] + v1[0] / l1 * d, p[1] + v1[1] / l1 * d], s2 = [p[0] + v2[0] / l2 * d, p[1] + v2[1] / l2 * d];
    i ? s.lineTo(...s1) : s.moveTo(...s1);
    if (d > 1e-4) s.quadraticCurveTo(p[0], p[1], ...s2);
  });
  s.closePath(); return s;
}
// cercles décrits par points uniques : absarc double le premier point et crée une pointe dans le chanfrein
const rond = (x, y, r, sens = 1, n = 96) => Array.from({ length: n }, (_, i) => new THREE.Vector2(x + r * Math.cos(i / n * TAU * sens), y + r * Math.sin(i / n * TAU * sens)));
export const hole = (x, y, r, n = 48) => new THREE.Path(rond(x, y, r, -1, n));
export const disc = (r, holes = [], n = 96) => { const s = new THREE.Shape(rond(0, 0, r, 1, n)); for (const [x, y, q] of holes) s.holes.push(hole(x, y, q)); return s; };
// arc de cercle en points, pour composer des contours
export const arcPts = (cx, cy, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a), .0]; });
// profil [rayon, z] donné du haut vers le bas ; LatheGeometry attend l'inverse, sinon les faces regardent vers l'intérieur
export const lathe = (pts, seg = 64) => { const g = new THREE.LatheGeometry([...pts].reverse().map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateX(Math.PI / 2); return creased(g, .6); };

/* ---------- formes tournées sur un contour : boîtiers, lunettes, maillons ---------- */
// polygone régulier à coins adoucis, décrit par son apothème (distance du centre au plat)
export const polygone = (cotes, coin = .04, m = 4, phase = 0) => a => {
  const h = 180 / cotes, c = Math.min(coin, a * .8), cd = (a - c) / Math.cos(h * Math.PI / 180), out = [];
  for (let k = 0; k < cotes; k++) { const t = phase + k * 2 * h, [cx, cy] = pol(cd, t); for (let i = 0; i <= m; i++) { const [x, y] = pol(c, t - h + 2 * h * i / m); out.push([cx + x, cy + y]); } }
  return out;
};
// polygone convexe quelconque (sens direct), agrandi ou rétréci de d
export const decale = pts => d => pts.map((p, i) => {
  const n = pts.length, a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], N = (u, v) => { const x = v[1] - u[1], y = u[0] - v[0], l = Math.hypot(x, y); return [x / l, y / l]; };
  const n1 = N(a, p), n2 = N(p, b), k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
});
// casse chaque arête du profil par un petit biseau : c'est lui qui accroche la lumière
export const biseau = (profil, b = .01) => profil.flatMap((p, i) => {
  const a = profil[i - 1], c = profil[i + 1]; if (!a || !c) return [p];
  const v = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(p[2] ?? b, l * .45) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
  return [v(a), v(c)];
});
// fait glisser un profil [taille, z] le long du contour ; le profil va de l'intérieur vers l'extérieur, puis vers le bas
export function tour(contour, profil, { lisse = .5, x = 0, y = 0 } = {}) {
  const A = profil.map(p => contour(p[0])), n = A[0].length, pos = [], uv = [], lu = [0], lv = [0];
  const ref = A[profil.reduce((m, p, i) => p[0] > profil[m][0] ? i : m, 0)];
  for (let j = 1; j <= n; j++) lu.push(lu[j - 1] + Math.hypot(ref[j % n][0] - ref[j - 1][0], ref[j % n][1] - ref[j - 1][1]));
  for (let i = 1; i < profil.length; i++) lv.push(lv[i - 1] + Math.hypot(profil[i][0] - profil[i - 1][0], profil[i][1] - profil[i - 1][1]));
  const S = (i, j) => { const p = A[i][j % n]; pos.push(p[0] + x, p[1] + y, profil[i][1]); uv.push(lu[j], lv[i]); };
  for (let i = 0; i + 1 < profil.length; i++) for (let j = 0; j < n; j++) { S(i, j); S(i + 1, j); S(i + 1, j + 1); S(i, j); S(i + 1, j + 1); S(i, j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return lisse ? creased(g, lisse) : g;
}
// surface plane fermée par un contour
export function plaque(pts, z = 0, dessous = false, trous = []) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); for (const t of trous) s.holes.push(new THREE.Path([...t].reverse().map(p => new THREE.Vector2(...p))));
  const g = new THREE.ShapeGeometry(s); if (dessous) g.rotateX(Math.PI).scale(1, -1, 1), g.index.array.reverse(), g.computeVertexNormals(); g.translate(0, 0, z); return g;
}
// un mot posé à plat, en relief très fin ; formes : ce que rend logos.js
const chemin = (pts, C) => new C(pts.map(p => new THREE.Vector2(...p)));
export function ecrit(K, m, formes, M, ep = .006, b = .0012) { for (const { pts, trous } of formes) { const s = chemin(pts, THREE.Shape); for (const t of trous) s.holes.push(chemin(t, THREE.Path)); K.add(m, extrude(s, 0, ep, b, { smoothAngle: .3, curve: 1 }), M); } }
// rectangle à coins ronds ; w et h : ses demi-côtés
export const rectangle = (x, y, w, h, c) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([s, t], q) => Array.from({ length: 5 }, (_, i) => { const a = (q + i / 4) * Math.PI / 2; return [x + s * (w - c) + c * Math.cos(a), y + t * (h - c) + c * Math.sin(a)]; }));
// lame à arête centrale : profil = [y, demi-largeur], de la queue à la pointe
export function lame(profil, haut, ep, z = 0) {
  const pos = [], T = (...p) => p.forEach(q => pos.push(...q));
  for (let i = 0; i + 1 < profil.length; i++) {
    const [y0, w0] = profil[i], [y1, w1] = profil[i + 1], h0 = z + ep + haut * Math.min(1, w0 / .04), h1 = z + ep + haut * Math.min(1, w1 / .04);
    for (const s of [1, -1]) {
      const a = [s * w0, y0, z + ep], b = [s * w1, y1, z + ep], c = [0, y1, h1], d = [0, y0, h0], e = [s * w0, y0, z], f = [s * w1, y1, z], g = [0, y1, z], h = [0, y0, z];
      const q = (A, B, C, D) => s > 0 ? T(A, B, C, A, C, D) : T(A, C, B, A, D, C);
      q(a, b, c, d); q(e, f, b, a); q(h, g, f, e);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
// matrice posée sur un repère : X et Y dans le plan, Z vers l'extérieur
export const repere = (X, Y, Z, P, s = 1) => new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(P).scale(new THREE.Vector3(s, s, s));
// ruban à section rectangulaire le long d'une spirale : f(k) donne [rayon, angle] ; sert au ressort moteur
export function ruban(f, n, ep, z0, z1) {
  const pos = [], P = (i, c) => { const [r, a] = f(i / n), q = r + (c === 1 || c === 2 ? ep / 2 : -ep / 2); pos.push(q * Math.cos(a), q * Math.sin(a), c < 2 ? z0 : z1); };
  for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { const d = (c + 1) % 4; P(i, c); P(i + 1, c); P(i + 1, d); P(i, c); P(i + 1, d); P(i, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return creased(g, .5);
}
