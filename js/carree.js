// Les montres carrées à cornes : boîtier au contour libre, lunette vissée, chiffres romains tournés vers le centre, bracelet à vis.
// Toutes les mesures viennent de la fiche de la montre. Le pavage est calculé ici : des rangs qui suivent les formes, puis de petites pierres dans les creux.
import * as THREE from 'three';
import { Kit, polygone, decale, biseau, tour, plaque, lame, extrude, lathe, mat, repere, rounded, pol, lerp, rng, ecrit, rectangle } from './outils.js';
import { tailles, serties, pierre } from './matieres.js';
import { Serti, pave, nid, file, bord, carre } from './serti.js';
import { embleme, capitales, filets } from './logos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), DEG = Math.PI / 180, X = V(1, 0, 0);
const SIGNES = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

/* ---------- contours et surfaces ---------- */
// un quart de contour, du milieu du flanc droit jusqu'en haut, lissé puis reflété ; fin : les points anguleux qui suivent la courbe
const lisse = pts => new THREE.CatmullRomCurve3(pts.map(p => V(...p, 0)), false, 'centripetal').getSpacedPoints(Math.max(8, pts.length * 3)).map(p => [p.x, p.y]);
export function contour({ courbe, fin = [] }) { const q = [...lisse(courbe), ...fin], r = [...q].reverse(); return [...q, ...r.map(([x, y]) => [-x, y]), ...q.map(([x, y]) => [-x, -y]), ...r.map(([x, y]) => [x, -y])]; }
const coins = (coin, m = 8) => d => polygone(4, Math.max(.004, coin + d), m, 45); // carré à coins ronds, posé à plat
const ouverture = f => { const { a, coin } = f.forme.ouverture; return d => coins(coin)(d)(a + d); };
// la boîte se courbe vers le poignet au-delà de l'ouverture du cadran
const courbure = ({ de, k, p }) => y => -k * Math.pow(Math.max(0, Math.abs(y) - de), p);
const plie = (g, pli) => { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const y = P.getY(i), s = (pli(y + .001) - pli(y - .001)) / .002, n = V(N.getX(i), N.getY(i) - s * N.getZ(i), N.getZ(i)).normalize(); P.setZ(i, P.getZ(i) + pli(y)); N.setXYZ(i, n.x, n.y, n.z); } return g; };
// pose chaque sommet d'une plaque sur une surface z(x, y)
const epouse = (g, z) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, z(P.getX(i), P.getY(i))); g.computeVertexNormals(); return g; };
const surface = (z, dz = 0) => (x, y) => { const e = .004, a = (z(x + e, y) - z(x - e, y)) / (2 * e), b = (z(x, y + e) - z(x, y - e)) / (2 * e), Z = V(-a, -b, 1).normalize(), U = V(1, 0, a).normalize(); return repere(U, Z.clone().cross(U), Z, V(x, y, z(x, y) + dz)); };
const cercle = (r, n = 96) => Array.from({ length: n }, (_, i) => pol(r, i * 360 / n));

// une vis à tête fendue, au ras de la surface ; un fin sillon sombre la détache des pierres
function vis(K, m, metal, M, r, angle) { const Q = M.clone().multiply(mat(0, 0, 0, 0, 0, angle)); K.add(m.fente, lathe([[r - .004, .004], [r + .013, .004]], 36), Q); K.add(metal, lathe([[0, .021], [r * .84, .019], [r, .010], [r, -.03]], 36), Q); K.add(m.fente, new THREE.BoxGeometry(r * 1.96, r * .19, .010), Q.clone().multiply(mat(0, 0, .0165))); }

/* ---------- lunette : une plaque sertie, bordée de deux filets polis, tenue par ses vis ---------- */
export function lunette(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), S = new Serti(31, { fin: true }), L = f.lunette, C = contour(f.forme.lunette), B = decale(C), O = ouverture(f), pli = courbure(f.forme.pli), { a, coin } = f.forme.ouverture, { r, dedans: zi, dehors: ze, bas } = L;
  const dB = bord(C), z = (x, y) => { const i = Math.max(0, -carre(x, y, a, coin)), e = Math.max(0, dB(x, y)); return lerp(zi, ze, i / (i + e || 1)) + pli(y); };
  K.add(m.lit, tour(O, [[0, bas], [0, zi - .03]])); K.add(metal, tour(O, biseau([[0, zi - .03], [0, zi + .008], [.010, zi + .017], [.030, zi + .017], [.037, zi - .006]], .003))); K.add(metal, plie(tour(B, biseau([[-.046, ze - .004], [-.040, ze + .014], [-.012, ze + .014], [0, ze], [0, bas]], .004)), pli));
  K.add(m.lit, epouse(plaque(B(-.044), 0, false, [O(.036)]), z)); K.add(m.satineDouce, plie(plaque(C, bas, true, [O(0)]), pli));
  const tetes = L.vis.at.flatMap(([x, y]) => SIGNES.map(([s, t]) => [x * s, y * t])), R = rng(17), ou = surface(z, .002), bB = bord(B(-.046));
  for (const [x, y] of tetes) vis(K, m, metal, ou(x, y), L.vis.r, R() * Math.PI);
  const libre = (x, y) => { let d = -carre(x, y, a + .038, coin + .038); if (d < .01) return d; d = Math.min(d, bB(x, y)); for (const [u, v] of tetes) d = Math.min(d, Math.hypot(x - u, y - v) - L.vis.r - .014); return d; };
  const rangs = []; for (let k = 0; k < 7; k++) { const d = .040 + r + k * r * 1.80; rangs.push(...file(O(d), r, (k & 1) / 2)); }
  const demi = Math.max(...C.map(p => p[0])), haut = Math.max(...C.map(p => p[1])); S.pavage(pave({ rangs, libre, zone: [-demi, demi, -haut, haut], petites: [r * .90, r * .76, r * .62, r * .50, r * .40, r * .31], graine: 5 }), ou);
  G.add(K.build(), S.build(m)); G.userData.pierres = S.pierres.filter((_, i) => i % 3 === 0); return G;
}
export const vitre = f => { const O = ouverture(f), { a } = f.forme.ouverture; return u => O(u - a); };

/* ---------- boîtier : carrure à cornes, sertie dessus et sur les flancs ---------- */
export function boitier(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), S = new Serti(37, { fin: true }), B = f.boitier, pts = contour(f.forme.carrure), C = decale(pts), L = decale(contour(f.forme.lunette)), pli = courbure(f.forme.pli), { r, haut, bas, dessous } = B, puits = 1.49;
  K.add(metal, plie(tour(C, biseau([[-.062, haut - .006], [-.056, haut + .010], [-.022, haut + .010], [0, haut - .016], [0, bas], [-.03, bas - .03], [-.16, dessous]], .005)), pli));
  K.add(m.lit, plie(plaque(C(-.058), haut - .002, false, [L(.012)]), pli)); K.add(metal, plie(tour(L, [[.012, 0], [.012, haut - .002]]), pli));
  K.add(m.satineDouce, plie(plaque(L(.012), 0, false, [cercle(puits)]), pli)); K.add(m.satineDouce, tour(u => cercle(u), [[puits + .014, dessous - .001], [puits, dessous + .012], [puits, 0]])); K.add(m.satineDouce, plie(plaque(C(-.16), dessous, true, [cercle(puits)]), pli));
  // dessus
  const z = (x, y) => haut + pli(y), bC = bord(C(-.062)), bL = bord(L(.014)), ou = surface(z, .002), coeur = Math.min(...contour(f.forme.lunette).filter(([x, y]) => x > 0 && y > 0).map(p => Math.max(...p))), libre = (x, y) => { if (Math.max(Math.abs(x), Math.abs(y)) < coeur) return -1; const d = bC(x, y); return d < .01 ? d : Math.min(d, -bL(x, y)); }, rangs = []; for (let k = 0; k < 6; k++) rangs.push(...file(C(-.064 - r - k * r * 1.80), r, (k & 1) / 2));
  const demi = Math.max(...pts.map(p => p[0])), sommet = Math.max(...pts.map(p => p[1])); S.pavage(pave({ rangs, libre, zone: [-demi, demi, -sommet, sommet], petites: [r * .90, r * .76, r * .62, r * .50, r * .40, r * .31], graine: 8 }), ou);
  // flancs : des rangs superposés, sauf entre les cornes et derrière la couronne
  const cr = B.couronne, h0 = bas + .012 + r, h1 = haut - .026 - r, n = Math.round((h1 - h0) / (r * 1.78)); for (let k = 0; k <= n; k++) for (const [x, y, , t] of file(pts, r, (k & 1) / 2)) {
    if (Math.abs(y) > 1.9 && Math.abs(x) < f.forme.carrure.fin[0][0] + .04 || x > 1.7 && Math.abs(y) < cr.gardes[0][1] + .02) continue; const N = V(Math.sin(t), -Math.cos(t), 0), T = V(0, 0, 1).cross(N), M = repere(T, V(0, 0, 1), N, V(x, y, lerp(h0, h1, k / n) + pli(y)).addScaledVector(N, .002)); S.pierre(M, 0, 0, r * .975); if (k < n) S.grain(M, 0, r * 1.19, r * .25, r * .14);
  }
  // les épaules qui protègent la couronne
  for (const s of [1, -1]) {
    const g = cr.gardes.map(([x, y]) => [x, y * s]); if (s < 0) g.reverse(); K.add(metal, extrude(rounded(g.map(p => [...p, .03]), .03), bas + .02, haut - .045 - bas - .02, .016, { smoothAngle: .6 }));
    const dg = bord(g), zg = haut - .044, q = r * .82; S.pavage(pave({ rangs: nid(1.86, 2.14, Math.min(s * .3, s * .95), Math.max(s * .3, s * .95), q), libre: (x, y) => Math.min(dg(x, y) - .022, x - 1.925), zone: [1.86, 2.16, Math.min(s * .3, s * .95), Math.max(s * .3, s * .95)], petites: [q * .8, q * .6, q * .45, q * .34], graine: 3 }), (x, y) => mat(x, y, zg));
  }
  // couronne à sept pans, coiffée d'une pierre bleue à facettes
  { const c = new THREE.Group(), k = new Kit(), R = cr.r, sept = Array.from({ length: 7 }, (_, i) => pol(R, 90 + (i + .5) * 360 / 7)), taille = tailles.grand();
    k.add(metal, lathe([[0, .06], [R * .66, .06], [R * .66, -.06]], 48)); k.add(metal, extrude(rounded(sept, .05), .045, .215, .035, { smoothAngle: .35, seg: 3 })); k.add(metal, lathe([[R * .52, .330], [R * .56, .336], [R * .62, .330], [R * .80, .252], [R * .80, .22]], 64)); k.add(m.acierSombre, lathe([[0, .318], [R * .55, .318]], 40));
    c.add(k.build(), serties(taille, [mat(0, 0, .322, 0, 0, .2, R * .56)], { mat: pierre(taille, { lum: m.lum, gemme: cr.pierre }) })); c.applyMatrix4(mat(cr.x, 0, cr.z, 0, Math.PI / 2, 0)); G.add(c); }
  G.add(K.build(), S.build(m)); G.userData.pierres = S.pierres.filter((_, i) => i % 4 === 0); return G;
}
// fond plein, vissé
export function fond(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), B = f.boitier, F = B.fond, Q = u => coins(F.coin)(u - F.a)(u), z = F.z;
  K.add(m.satineFond, plaque(Q(F.a - .03), z, true)); K.add(metal, tour(Q, biseau([[F.a, B.dessous], [F.a, z + .022], [F.a - .03, z]], .004))); K.add(m.satineDouce, plaque(Q(F.a), B.dessous - .004, false));
  F.vis.forEach(([x, y], i) => SIGNES.forEach(([s, t], j) => vis(K, m, metal, mat(x * s, y * t, z + .008, Math.PI, 0, 0), .05, i * 2.1 + j * 1.3)));
  // un panneau à peine saillant, et ses gravures ; une ligne qui nomme le métal est à part, pour s'effacer quand l'Atelier en change
  if (F.panneau) { const { a, coin, e } = F.panneau, P = u => coins(coin)(u - a)(u); K.add(metal, tour(P, [[a, z + .002], [a, z - e * .5], [a - e * .5, z - e]], { lisse: .3 })); K.add(m.satineFond, plaque(P(a - e * .5), z - e, true)); }
  const dos = mat(0, 0, z - (F.panneau?.e ?? 0) + .0035, 0, Math.PI, 0), selon = []; for (const { mot, logo, x = 0, y, haut, large, gras, ancre, metal: ids } of F.ecrits ?? []) { const k = ids ? new Kit() : K; ecrit(k, m.creux, logo ? embleme(logo, large) : filets(mot, haut, { gras, large, ancre }), dos.clone().multiply(mat(x, y, 0)), .006, .0015); if (ids) { const o = k.build(); G.add(o); selon.push([ids, o]); } }
  G.add(K.build()); if (selon.length) G.userData.metal = selon; return G;
}

const TYPES = { capitales, filets };

/* ---------- cadran : chiffres romains, chemin de fer carré, date, et des pierres partout ailleurs ---------- */
// un trait va de a à b dans un repère (u, v) : v de 0, côté centre, à 1, côté lunette ; wa et wb : sa largeur à chaque bout
const LETTRES = { I: [.066, [[.033, 0, .033, 1, .066, .066]]], X: [.212, [[.037, 1, .175, 0, .074, .074], [.186, 1, .026, 0, .017, .017]]], V: [.202, [[.038, 1, .117, 0, .076, .020], [.192, 1, .126, 0, .017, .017]]] };
const tournee = (s, u, v) => [[u, v], [v, -u], [-u, -v], [-v, u]][s]; // les quatre côtés du cadran, dans le sens des aiguilles
const visee = d => { const s = Math.round(d / 90) % 4, e = d - Math.round(d / 90) * 90; return [s, Math.tan(e * DEG)]; };
// secrete : le trait fin du V s'interrompt, et laisse la place à une signature minuscule
function romain(mot, heure, [v0, v1], secrete) {
  const H = v1 - v0, traits = []; let l = 0; for (const c of mot) { const [w, t] = LETTRES[c]; for (const q of t) traits.push([l + q[0], q[1], l + q[2], q[3], q[4], q[5]]); l += w + (c === 'I' ? .056 : .030); } l -= mot.at(-1) === 'I' ? .056 : .030;
  const [s, tan] = visee(heure * 30), P = (u, v) => { const y = v0 + H * v; return tournee(s, u - l / 2 + y * tan, y); }, out = [];
  for (const [a, va, b, vb, wa, wb] of traits) {
    const bout = (v, w) => { const u = a + (b - a) * (1 - v); return [P(u - w / 2, v), P(u + w / 2, v)]; }, trait = (h, k) => { const [p, q] = bout(h, wa), [r, s] = bout(k, wb); out.push([p, q, s, r]); };
    if (secrete && wa === .017) { const { de, a: A, haut } = secrete, [p, q] = [bout(A, 0)[0], bout(de, 0)[0]]; trait(1, A); trait(de, 0); out.secrete = { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, angle: Math.atan2(q[1] - p[1], q[0] - p[0]), large: Math.hypot(q[0] - p[0], q[1] - p[1]) - .008, haut }; }
    else out.push([P(a - wa / 2, va), P(a + wa / 2, va), P(b + wb / 2, vb), P(b - wb / 2, vb)]);
    for (const [c, v, w] of [[a, va, wa], [b, vb, wb]]) if (w !== .020) { const e = w / 2 + .024, h = .034; out.push([P(c - e, v ? 1 - h : 0), P(c + e, v ? 1 - h : 0), P(c + e, v ? 1 : h), P(c - e, v ? 1 : h)]); } }
  return out;
}
const VOILE = { // ombres douces posées sur le pavage : bord de lunette et aiguilles
  vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float A,ah,am,as,oa,ol; uniform vec2 lh,lm; varying vec2 p;
    float ca(vec2 q,float a,float c){ q=abs(q)-a+c; return c-length(max(q,0.))-min(0.,max(q.x,q.y)); }
    float sg(vec2 q,float a,float t,float l){ vec2 u=vec2(sin(a),cos(a)); float k=clamp(dot(q,u),-t,l); return length(q-u*k); }
    void main(){ float o=ol*(.60*exp(-max(0.,ca(p+vec2(.02,.09),A,.33))/.075)+.25*exp(-max(0.,ca(p,A,.33))/.05));
      o=max(o,oa*.70*(1.-smoothstep(lh.y*.4,lh.y*2.4,sg(p-vec2(-.018,-.035),ah,0.,lh.x)))); o=max(o,oa*.6*(1.-smoothstep(lm.y*.3,lm.y*2.8,sg(p-vec2(-.028,-.055),am,0.,lm.x)))); o=max(o,oa*.34*(1.-smoothstep(.004,.034,sg(p-vec2(-.036,-.07),as,.42,1.1)))); o=max(o,oa*.6*smoothstep(.17,.10,length(p-vec2(-.02,-.04))));
      gl_FragColor=vec4(0.,0.,0.,clamp(o,0.,.9)); }`,
};
export function cadran(f, m, metal) {
  const G = new THREE.Group(), C = f.cadran, K = new Kit(), S = new Serti(C.graine, { fin: true }), [z0, z1] = C.z, A = C.demi, co = f.forme.ouverture.coin + .04, D = C.date, r = C.pierres.r, [f0, f1] = C.chemin, carreau = (a, c = .05) => polygone(4, c, 6, 45)(a), cadre = (a, c = .02) => carreau(a, c).map(([x, y]) => [x + D.x, y + D.y]);
  const dehors = carreau(A, co), axe = cercle(.064, 40), trou = cadre(D.demi - .036, .012);
  K.add(m.lit, plaque(dehors, z1, false, [trou, axe])); K.add(m.satineDouce, plaque(dehors, z0, true, [axe])); K.add(metal, tour(() => dehors, [[A, z1], [A, z0]]));
  // chiffres : laque noire, posée en léger relief
  const nombres = C.chiffres.map(([mot, h]) => romain(mot, h, C.hauteur, C.secrete?.heure === h ? C.secrete : null)), traits = nombres.flat(), caches = []; for (const t of traits) K.add(m.laque, extrude(rounded(t, 0), z1 - .002, .036, .0035, { smoothAngle: .3 }));
  // les signatures : laque noire sur de petites plaques satinées, où le pavage s'arrête ; puis la signature secrète, dans le trait fin d'un chiffre
  for (const { mot, type, y, haut, large, x = 0, plaque: P } of C.ecrits ?? []) {
    const F = TYPES[type](mot, haut, { large }); if (P) { const [w, h] = P, bloc = u => rectangle(x, y, w + u, h + u, .018 + u); K.add(m.plaquette, plaque(bloc(-.006), z1 + .016)); K.add(metal, tour(bloc, [[-.006, z1 + .016], [0, z1 + .010], [.001, z1 - .004]], { lisse: .3 })); caches.push((u, v) => Math.max(Math.abs(u - x) - w, Math.abs(v - y) - h) - .004); }
    ecrit(K, m.laque, F, mat(x, y, z1 + (P ? .015 : .001)));
  }
  for (const { secrete: s } of nombres) if (s) { ecrit(K, m.laque, capitales('CARTIER', s.haut, { large: s.large }), mat(s.x, s.y, z1 + .012, 0, 0, s.angle), .012, .0006); const c = Math.cos(s.angle), n = Math.sin(s.angle); caches.push((u, v) => { const X = (u - s.x) * c + (v - s.y) * n, Y = (v - s.y) * c - (u - s.x) * n; return Math.max(Math.abs(X) - s.large / 2, Math.abs(Y) - s.haut / 2) - .004; }); }
  // chemin de fer : une piste claire qui luit la nuit, barrée d'un trait par minute
  const zf = z1 + .018, piste = (a, c) => u => carreau(u, Math.max(.01, c + u - a)); K.add(m.lume, plaque(carreau(f1, .06), zf, false, [carreau(f0, .03)]));
  K.add(metal, tour(piste(f1, .06), [[f1 - .006, zf], [f1 - .003, zf + .007], [f1 + .006, zf + .007], [f1 + .011, zf], [f1 + .011, z1 - .004]])); K.add(metal, tour(piste(f0, .03), [[f0 - .011, z1 - .004], [f0 - .011, zf], [f0 - .006, zf + .007], [f0 + .003, zf + .007], [f0 + .006, zf]]));
  for (let i = 0; i < 60; i++) { const [s, tan] = visee(i * 6), w = i % 5 ? .0045 : .027, a = f0 + .005, b = f1 - .005, q = [[a * tan - w, a], [a * tan + w, a], [b * tan + w, b], [b * tan - w, b]].map(([u, v]) => tournee(s, u, v)); K.add(m.laque, plaque(q[0][0] * q[1][1] - q[1][0] * q[0][1] + q[1][0] * q[2][1] - q[2][0] * q[1][1] > 0 ? q : q.reverse(), zf + .0025)); }
  // date : un guichet encadré, et le disque dessous
  const guichet = u => cadre(u, .02); K.add(metal, tour(guichet, biseau([[D.demi - .038, z1 - .03], [D.demi - .038, z1 + .010], [D.demi - .026, z1 + .026], [D.demi - .008, z1 + .026], [D.demi, z1 + .012], [D.demi, z1 - .004]], .003)));
  G.add(K.build());
  const toile = document.createElement('canvas'); toile.width = toile.height = 128; const x2 = toile.getContext('2d'), carte = new THREE.CanvasTexture(toile); carte.colorSpace = THREE.SRGBColorSpace; carte.anisotropy = 8; let jour = 0;
  const date = n => { if (n === jour) return; jour = n; x2.fillStyle = '#e9e8ec'; x2.fillRect(0, 0, 128, 128); x2.fillStyle = '#0a0a0c'; x2.font = '600 104px "Familjen Grotesk", sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'alphabetic'; x2.save(); x2.translate(64, 101); x2.scale(n > 9 ? .92 : 1, 1); x2.fillText(n, 0, 0); x2.restore(); carte.needsUpdate = true; };
  document.fonts?.load('600 104px "Familjen Grotesk"').then(() => { const n = jour; jour = 0; if (n) date(n); }, () => {}); date(new Date().getDate());
  const disque = new THREE.Mesh(new THREE.PlaneGeometry(2 * D.demi - .06, 2 * D.demi - .06), new THREE.MeshStandardMaterial({ map: carte, roughness: .55, metalness: 0, envMapIntensity: 1.1 })); disque.position.set(D.x, D.y, z1 - .022); G.add(disque); G.userData.date = date;
  // le pavage, coupé net au bord de chaque trait
  const bords = traits.map(t => { const xs = t.map(p => p[0]), ys = t.map(p => p[1]); return { b: bord(t), x: [Math.min(...xs) - .1, Math.max(...xs) + .1], y: [Math.min(...ys) - .1, Math.max(...ys) + .1] }; }), bA = f.forme.ouverture;
  const libre = (x, y) => { let d = Math.min(carre(x, y, bA.a - .012, bA.coin), Math.max(carre(x, y, f0 - .012, .03), -carre(x, y, f1 + .012, .06)), -carre(x - D.x, y - D.y, D.demi + .002, .02), Math.hypot(x, y) - .07); for (const c of caches) d = Math.min(d, c(x, y)); if (d > 0) for (const t of bords) if (x > t.x[0] && x < t.x[1] && y > t.y[0] && y < t.y[1]) d = Math.min(d, -t.b(x, y) - .006); return d; };
  S.pavage(pave({ rangs: nid(-A, A, -A, A, r), libre, zone: [-A, A, -A, A], petites: C.pierres.petites, graine: C.graine, pas: .011 }), (x, y) => mat(x, y, z1 + .001)); G.add(S.build(m));
  const l = p => [p[p.length - 1][0] * .9, Math.max(...p.map(q => q[1]))], voile = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(dehors.map(p => new THREE.Vector2(...p)))), new THREE.ShaderMaterial({ ...VOILE, transparent: true, depthWrite: false, uniforms: { A: { value: bA.a }, ah: { value: 0 }, am: { value: 0 }, as: { value: 0 }, oa: { value: 1 }, ol: { value: 1 }, lh: { value: new THREE.Vector2(...l(f.aiguilles.heures.profil)) }, lm: { value: new THREE.Vector2(...l(f.aiguilles.minutes.profil)) } } }));
  voile.position.z = z1 + .037; voile.renderOrder = 1; G.add(voile); Object.assign(G.userData, { voile: voile.material.uniforms, compte: S.pierres.length, pierres: S.pierres.filter((_, i) => i % 2 === 0) }); return G;
}

/* ---------- aiguilles en glaive, et la trotteuse ---------- */
export function aiguilles(f, m, metal) {
  const A = f.aiguilles, un = (p, r) => { const k = new Kit(); k.add(m.aiguille, lame(p.profil, p.haut, .010, p.z)); if (p.lume) k.add(m.lume, extrude(rounded([...p.lume.map(([y, w]) => [w, y]), ...[...p.lume].reverse().map(([y, w]) => [-w, y])], .001), p.z + .012, p.haut, .001)); k.add(m.aiguille, lathe([[0, p.z + .026], [r * .86, p.z + .026], [r, p.z + .015], [r, p.z]], 48)); return k.build(); };
  const h = un(A.heures, .114), mn = un(A.minutes, .092), T = A.secondes, z = T.z, k = new Kit(), H = new THREE.Group(), N = new THREE.Group();
  k.add(m.aiguille, extrude(rounded(T.profil.map(([y, w]) => [w, y]).concat([...T.profil].reverse().map(([y, w]) => [-w, y])), .002), z, .012, .003)); k.add(m.aiguille, lathe([[0, z + .020], [.050, z + .020], [.060, z + .012], [.060, z - .012]], 40)); k.add(metal, lathe([[0, z + .034], [.018, z + .032], [.026, z + .022], [.026, z]], 32)); const s = k.build();
  H.add(h); N.add(mn, s); return { H, N, h, mn, s };
}

/* ---------- bracelet : des maillons plats sertis, deux vis chacun ---------- */
export function bracelet(f, m, metal) {
  const B = f.bracelet, kits = [new Kit(), new Kit()], pavages = [new Serti(23, { fin: true }), new Serti(24, { fin: true })], h = B.demi, r = B.r, R = rng(29);
  const demi = B.trace.map(([y, z]) => V(0, y, z)), boucle = new THREE.CatmullRomCurve3([...demi, ...demi.slice(0, -1).reverse().map(p => V(0, -p.y, p.z))], false, 'centripetal'); boucle.arcLengthDivisions = 600;
  const n = 2 * Math.round(boucle.getLength() / B.pas / 2), faits = new Map();
  for (let i = 0; i < n; i++) {
    const c = i < n / 2 ? 0 : 1, K = kits[c], S = pavages[c], u = (i + .5) / n, rang = Math.min(i, n - 1 - i), W = lerp(...B.large, Math.pow(rang / (n / 2 - 1), .8)), Y = boucle.getTangentAt(u), M = repere(X, Y, X.clone().cross(Y), boucle.getPointAt(u)), q = decale([[W, -h], [W, h], [-W, h], [-W, -h]]), xv = W - B.vis.bord;
    K.add(metal, tour(q, biseau([[-.040, .096], [-.036, .112], [-.020, .112], [0, .086], [0, -.062], [-.03, -.088]], .004), { lisse: .2 }), M); K.add(m.lit, plaque(q(-.038), .097), M); K.add(m.satineSombre, plaque(q(-.03), -.088, true), M);
    for (const s of [1, -1]) vis(K, m, metal, M.clone().multiply(mat(xv * s, 0, .099)), B.vis.r, R() * Math.PI);
    if (!faits.has(rang)) { const lx = W - .044, ly = h - .044; faits.set(rang, pave({ rangs: nid(-lx, lx, -ly, ly, r, (2 * ly - 2 * r) / (B.rangs - 1) / r / .866), libre: (x, y) => Math.min(lx - Math.abs(x), ly - Math.abs(y), Math.hypot(Math.abs(x) - xv, y) - B.vis.r - .012), zone: [-lx, lx, -ly, ly], petites: [r * .8, r * .62, r * .46, r * .34], graine: 40 + rang })); }
    S.pavage(faits.get(rang), (x, y) => M.clone().multiply(mat(x, y, .099)));
    if (i) { const v = i / n, Z = boucle.getTangentAt(v), J = repere(X, Z, X.clone().cross(Z), boucle.getPointAt(v)); K.add(m.acierSombre, new THREE.BoxGeometry(2 * W - .10, .10, .11), J.clone().multiply(mat(0, 0, -.012))); }
  }
  return kits.map((K, i) => { const G = new THREE.Group(), S = pavages[i]; G.add(K.build(), S.build(m)); G.userData.pierres = S.pierres.filter((_, j) => j % 5 === 0); return G; });
}
