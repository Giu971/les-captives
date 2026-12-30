// Le sertissage : les pierres, les petits grains de métal qui les retiennent, et la façon de couvrir une surface sans laisser de vide.
import * as THREE from 'three';
import { mat, rng, TAU } from './outils.js';
import { tailles, serties, geoTaille } from './matieres.js';

let commun = null;
function outilsSerti() { return commun ??= { plans: tailles.brillant(), geo: geoTaille(tailles.brillant()), grain: new THREE.OctahedronGeometry(1, 1), bille: bille() }; }
// pour les grands pavages : huit faces, mais un arrondi dans la lumière
function bille() { const g = new THREE.OctahedronGeometry(1, 0); g.setAttribute('normal', g.attributes.position.clone()); return g; }
export class Serti {
  // fin : des milliers de grains, chacun plus simple
  constructor(graine = 1, { fin = false } = {}) { this.pierres = []; this.grains = []; this.R = rng(graine); this.fin = fin; }
  // repère local M ; chaque pierre est tournée et inclinée d'un rien, sinon elles s'allument toutes ensemble
  pierre(M, x, y, r, z = 0) { const R = this.R; this.pierres.push(M.clone().multiply(mat(x, y, z, (R() - .5) * .11, (R() - .5) * .11, R() * TAU, r))); }
  grain(M, x, y, r, z = 0) { this.grains.push(M.clone().multiply(mat(x, y, z, 0, 0, 0, r))); }
  // rangs serrés en nid d'abeille ; lim(y) donne la demi-largeur disponible à la hauteur y
  rangs(M, n, r, lim) {
    const g = r * 2.05, dy = g * .866, h = g / 1.732;
    for (let j = 0; j < n; j++) {
      const y = (j - (n - 1) / 2) * dy, L = lim(y) - r, k = Math.ceil(L / g);
      for (let i = -k; i <= k; i++) { const x = (i + (j & 1) * .5) * g; if (Math.abs(x) > L) continue; this.pierre(M, x, y, r); if (j < n - 1 && Math.abs(x) < L - r * .3) this.grain(M, x, y + h, r * .27, r * .16); if (j && Math.abs(x) < L - r * .3) this.grain(M, x, y - h, r * .27, r * .16); }
    }
  }
  // un pavage calculé par pave() ; pose(x, y) donne le repère de la surface à cet endroit
  pavage({ pierres, grains }, pose) { for (const [x, y, r] of pierres) this.pierre(pose(x, y), 0, 0, r); for (const [x, y, r] of grains) this.grain(pose(x, y), 0, 0, r, r * .55); }
  build(m) {
    const o = outilsSerti(), G = new THREE.Group(); G.add(serties(o.plans, this.pierres, { geo: o.geo, mat: m.brillants ??= m.gemme(o.plans) }));
    if (this.grains.length) { const g = new THREE.InstancedMesh(this.fin ? o.bille : o.grain, m.metal, this.grains.length); this.grains.forEach((m, i) => g.setMatrixAt(i, m)); g.frustumCulled = false; g.userData.grain = true; G.add(g); }
    return G;
  }
}

// Couvre une surface plane. libre(x, y) : la place jusqu'au bord ou à l'obstacle le plus proche, négative dehors.
// D'abord les rangs demandés, puis des pierres de plus en plus petites dans les creux, comme le ferait un sertisseur ; enfin un grain de métal partout où trois pierres se touchent.
export function pave({ rangs = [], libre, zone: [x0, x1, y0, y1], petites = [], graine = 1, pas = .012, jeu = .0025 }) {
  const R = rng(graine), P = [], C = .13, nx = Math.ceil((x1 - x0) / C) + 1, cases = new Map(), pierres = [], cle = (x, y) => Math.floor((y - y0) / C) * nx + Math.floor((x - x0) / C);
  const voisines = (x, y, f) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const q of cases.get(cle(x + i * C, y + j * C)) ?? []) f(q); };
  const vide = (x, y) => { let d = 9; voisines(x, y, q => { d = Math.min(d, Math.hypot(q[0] - x, q[1] - y) - q[2]); }); return d; };
  const pose = (x, y, r) => { const q = [x, y, r], k = cle(x, y); pierres.push(q); cases.has(k) ? cases.get(k).push(q) : cases.set(k, [q]); };
  for (const [x, y, r] of rangs) if (libre(x, y) >= r && vide(x, y) >= r - .001) pose(x, y, r);
  if (petites.length) {
    const min = petites.at(-1); for (let y = y0; y < y1; y += pas) for (let x = x0; x < x1; x += pas) { const a = x + R() * pas, b = y + R() * pas, d = libre(a, b); if (d < min) continue; const e = Math.min(d, vide(a, b)); if (e >= min) P.push([a, b, e]); }
    for (const r of petites) { // au plus près de ce qui est déjà posé, sinon il reste des trous
      const reste = P.filter(p => p[2] >= r).sort((a, b) => a[2] - b[2]); for (const p of reste) { p[2] = Math.min(p[2], vide(p[0], p[1])); if (p[2] >= r) { pose(p[0], p[1], r); p[2] = 0; } }
    }
  }
  const grains = [], pris = new Map(); for (const [x, y, r] of pierres) for (let k = 0; k < 6; k++) {
    const a = (k + .5) * TAU / 6 + (R() - .5) * .3; let b = null, m = .0; for (let i = 0; i < 5; i++) { const A = a + (i - 2) * .13, l = r * 1.16, u = x + Math.cos(A) * l, v = y + Math.sin(A) * l, e = Math.min(vide(u, v), libre(u, v)); if (e > m) { m = e; b = [u, v]; } } if (!b || m < .0035) continue;
    const q = Math.round(b[0] / .03) + ',' + Math.round(b[1] / .03); if (pris.has(q)) continue; pris.set(q, 1); grains.push([...b, Math.min(.0125, m * 1.5)]);
  }
  const s = 1 - jeu / .045; return { pierres: pierres.map(([x, y, r]) => [x, y, r * s * 1.03]), grains };
}
// rangs en nid d'abeille sur un rectangle
export function nid(x0, x1, y0, y1, r, serre = 2.04) { const g = r * serre, dy = g * .866, out = [], ny = Math.floor((y1 - y0) / 2 / dy), nx = Math.ceil((x1 - x0) / 2 / g), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) out.push([cx + (i + (j & 1) * .5) * g, cy + j * dy, r]); return out; }
// pierres espacées régulièrement le long d'un contour fermé
export function file(pts, r, phase = 0, serre = 2.06) {
  const n = pts.length, l = [0]; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; l.push(l[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = l[n], k = Math.round(L / (r * serre)), out = []; let i = 0; for (let j = 0; j < k; j++) { const s = (j + phase) / k * L; while (l[i + 1] < s) i++; const a = pts[i], b = pts[(i + 1) % n], f = (s - l[i]) / (l[i + 1] - l[i] || 1), t = Math.atan2(b[1] - a[1], b[0] - a[0]); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, r, t]); } return out;
}
// distance au bord d'un polygone fermé, positive dedans
export const bord = pts => { const n = pts.length; return (x, y) => { let d = 1e9, dedans = false; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = pts[j][0], ay = pts[j][1], bx = pts[i][0], by = pts[i][1], dx = bx - ax, dy = by - ay, ex = x - ax, ey = y - ay; if ((by > y) !== (ay > y) && x < dx * (y - ay) / dy + ax) dedans = !dedans; const t = Math.max(0, Math.min(1, (ex * dx + ey * dy) / (dx * dx + dy * dy || 1))), u = ex - dx * t, v = ey - dy * t, q = u * u + v * v; if (q < d) d = q; } d = Math.sqrt(d); return dedans ? d : -d; }; };
// carré à coins ronds : demi-côté a, coin c ; positive dedans
export const carre = (x, y, a, c) => { const u = Math.abs(x) - a + c, v = Math.abs(y) - a + c; return c - Math.hypot(Math.max(u, 0), Math.max(v, 0)) - Math.min(0, Math.max(u, v)); };
