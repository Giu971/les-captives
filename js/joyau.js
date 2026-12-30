// Les montres joaillières : boîtier et bracelet d'un seul tenant, couverts de grandes pierres taillées chacune pour sa place, et un cadran de pierres sous un cadre poli.
// Tout est symétrique : la fiche ne donne qu'un quart de la montre, de trois heures vers midi. Les pierres du boîtier et du bracelet sont des diamants ; celles du cadran suivent l'Atelier.
import * as THREE from 'three';
import { Kit, decale, biseau, tour, plaque, lame, extrude, lathe, mat, repere, rounded, creased, pol, lerp, clamp, rng, ecrit } from './outils.js';
import { tailles, serties, pierre, geoTaille, reglagePierres } from './matieres.js';
import { bord } from './serti.js';
import { embleme, filets } from './logos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), QUARTS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const miroir = (s, t) => new THREE.Matrix4().makeScale(s, t, 1);

/* ---------- contours ---------- */
// un quart de contour, de l'axe droit jusqu'en haut, reflété sur les trois autres
const entier = q => { const r = [...q].reverse(), nu = p => p.filter(([x, y], i, l) => !i || Math.hypot(x - l[i - 1][0], y - l[i - 1][1]) > 1e-6); const t = nu([...q, ...r.map(([x, y]) => [-x, y]), ...q.map(([x, y]) => [-x, -y]), ...r.map(([x, y]) => [x, -y])]); if (Math.hypot(t[0][0] - t.at(-1)[0], t[0][1] - t.at(-1)[1]) < 1e-6) t.pop(); return t; };
// le même, agrandi de d, chaque angle arrondi par une petite courbe : toujours autant de points, pour y faire glisser un profil
const adouci = (pts, coin, m = 4) => { const D = decale(pts); return d => { const P = D(d), n = P.length; return P.flatMap((p, i) => { const a = P[(i - 1 + n) % n], b = P[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), c = Math.min(coin, la * .45, lb * .45), u = [p[0] + (a[0] - p[0]) / la * c, p[1] + (a[1] - p[1]) / la * c], v = [p[0] + (b[0] - p[0]) / lb * c, p[1] + (b[1] - p[1]) / lb * c]; return Array.from({ length: m + 1 }, (_, k) => { const t = k / m, w = 1 - t; return [u[0] * w * w + 2 * p[0] * w * t + v[0] * t * t, u[1] * w * w + 2 * p[1] * w * t + v[1] * t * t]; }); }); }; };
const ouverture = f => adouci(entier(f.forme.joyau.ouverture), .05), dehors = f => adouci(entier(f.forme.joyau.contour), .03);
const cercle = (r, n = 96) => Array.from({ length: n }, (_, i) => pol(r, i * 360 / n));
const direct = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? p : [...p].reverse();
// la surface du boîtier descend du cadre vers le bord : z = pente(x, y)
function pente(f) { const { haut, bas, creux = 1.2 } = f.boitier.dessus, o = bord(ouverture(f)(.10)), e = bord(dehors(f)(0)); return (x, y) => { const i = Math.max(0, -o(x, y)), j = Math.max(0, e(x, y)); return lerp(haut, bas, Math.pow(i / (i + j || 1), creux)); }; }

/* ---------- pierres calibrées ---------- */
// sur téléphone, une marche de moins de chaque côté : à cette taille, l'œil ne la voit pas
const marches = () => reglagePierres.rebonds > 3 ? {} : { dessus: [[42, .22]], dessous: [[45, 1]] };
// quatre angles coupés ; le premier côté de la liste est un angle, comme le veut tailles.gradins
const coupe = (pts, c) => pts.flatMap((p, i) => { const n = pts.length, a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n]; return [a, b].map(q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(c, l * .42) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }); });
// une pierre dans le plan de ses quatre coins : son repère, et son contour ramené à une demi-largeur de 1. jeu : la fente entre deux pierres
function place(coins, z, { jeu, coin, monte = 0, bascule = [0, 0] }) {
  const p = direct(coins), n = p.length, cx = p.reduce((s, q) => s + q[0], 0) / n, cy = p.reduce((s, q) => s + q[1], 0) / n; let xx = 0, xy = 0, yy = 0, xz = 0, yz = 0, zm = 0; const h = p.map(q => z(...q)); for (const q of h) zm += q / n;
  p.forEach(([x, y], i) => { const a = x - cx, b = y - cy, c = h[i] - zm; xx += a * a; xy += a * b; yy += b * b; xz += a * c; yz += b * c; }); const d = xx * yy - xy * xy, a = (xz * yy - yz * xy) / d + bascule[0], b = (yz * xx - xz * xy) / d + bascule[1];
  const Z = V(-a, -b, 1).normalize(), U = V(1, 0, a).normalize(), W = Z.clone().cross(U), O = V(cx, cy, zm), plat = p.map(([x, y]) => { const q = V(x - cx, y - cy, a * (x - cx) + b * (y - cy)); return [q.dot(U), q.dot(W)]; }), c = coupe(decale(plat)(-jeu), coin), l = bord(c)(0, 0) * 1.12;
  return { M: repere(U, W, Z, O.addScaledVector(Z, monte), l), pts: c.map(([x, y]) => [x / l, y / l]) };
}
// la même pierre dans les quatre quarts : un miroir retourne ses faces, d'où les deux côtés dessinés
const partout = (M, sauf = 4) => QUARTS.filter((_, i) => sauf === 4 || i === 0 || i === 3).map(([s, t]) => miroir(s, t).multiply(M));
const griffes = (liste, m) => { const g = new THREE.InstancedMesh(griffe(), m, liste.length); liste.forEach((q, i) => g.setMatrixAt(i, q)); g.frustumCulled = false; g.userData.grain = true; return g; };
// un grain de métal taillé en pyramide, le dessus à peine bombé
let GRIFFE = null;
function griffe() { if (GRIFFE) return GRIFFE; const a = [[1, 1], [-1, 1], [-1, -1], [1, -1]], P = [], T = (...q) => q.forEach(p => P.push(...p)), R = [[1, -1.6], [1, -.1], [.60, .62]].map(([r, z]) => a.map(([x, y]) => [x * r, y * r, z])), S = [0, 0, .86]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; for (let k = 0; k < 2; k++) T(R[k][i], R[k][j], R[k + 1][j], R[k][i], R[k + 1][j], R[k + 1][i]); T(R[2][i], R[2][j], S); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return GRIFFE = creased(g, .45); }
// une griffe en chevron, qui mord sur le bord de la pierre
const chevron = (large, long) => extrude(rounded([[-large, -.012], [large, -.012], [large * .82, .010], [0, long], [-large * .82, .010]], .008), 0, .046, .012, { smoothAngle: .4 });
const diamant = (plans, m) => { const q = pierre(plans, { lum: m.lum, rebonds: 3, monture: .24 }); q.side = THREE.DoubleSide; return q; };

/* ---------- le cadre : un mur mince, une face satinée, une marche polie ; ses griffes tiennent les pierres des deux côtés ---------- */
export function lunette(f, m, metal) {
  const K = new Kit(), O = ouverture(f), { haut, bas } = f.lunette, h = haut;
  K.add(metal, tour(O, biseau([[0, bas], [0, h], [.018, h]], .006))); K.add(m.satineVif, plaque(O(.076), h, false, [O(.014)])); K.add(metal, tour(O, biseau([[.074, h], [.084, h], [.084, h - .030], [.116, h - .030], [.116, bas]], .006))); K.add(m.satineDouce, plaque(O(.112), bas, true, [O(.002)]));
  return new THREE.Group().add(K.build());
}
export const vitre = f => { const O = ouverture(f); return u => O(u - 1); };
// la signature est imprimée sous la glace : elle flotte au-dessus des pierres
export function marque(f, m) { const K = new Kit(), S = f.lunette.signature; ecrit(K, m.encre, embleme(S.logo, S.large), mat(S.x ?? 0, S.y, f.lunette.verre.z - .006), .004, .0006); return K.build(); }

/* ---------- boîtier ---------- */
export function boitier(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), J = f.forme.joyau, B = f.boitier, O = ouverture(f), E = dehors(f), z = pente(f), { haut, bas: zb } = B.dessus, { bas, dessous, puits } = B, R = rng(12), G1 = [];
  // le fond du serti, puis les pierres
  { const g = plaque(E(-.012), 0, false, [O(.10)]), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, z(P.getX(i), P.getY(i)) - .034); g.computeVertexNormals(); K.add(m.lit, g); }
  const brillants = []; for (const { coins, deux } of B.pierres) { const { M, pts } = place(coins, z, { jeu: .0075, coin: .055, monte: -.010 }), plans = tailles.gradins(pts, marches()), ou = partout(M, deux ? 2 : 4); G.add(serties(plans, ou, { mat: diamant(plans, m) })); brillants.push(...ou); }
  // les griffes, posées à plat sur la pente
  const pose = (x, y, r, angle = 0, dz = .034) => { const e = .01, a = (z(x + e, y) - z(x - e, y)) / (2 * e), b = (z(x, y + e) - z(x, y - e)) / (2 * e), Z = V(-a, -b, 1).normalize(), U = V(1, 0, a).normalize(); return repere(U, Z.clone().cross(U), Z, V(x, y, z(x, y)).addScaledVector(Z, dz)).multiply(mat(0, 0, 0, 0, 0, angle, r)); };
  for (const [x, y, r, angle = 0] of B.griffes) for (const [s, t] of QUARTS) { if ((x === 0 && s < 0) || (y === 0 && t < 0)) continue; G1.push(pose(x * s, y * t, r, angle * s * t)); }
  // le bord, et le mur en retrait que les fenêtres laissent voir
  K.add(metal, tour(E, biseau([[-.030, zb - .012], [-.012, zb + .006], [0, zb - .010], [0, zb - .050], [-.022, zb - .054]], .004))); K.add(m.lit, tour(E, [[-.022, zb - .05], [-.022, bas + .05]])); K.add(metal, tour(E, biseau([[-.022, bas + .054], [0, bas + .050], [0, bas], [-.055, dessous]], .005))); K.add(m.satineDouce, plaque(E(-.054), dessous, true, [cercle(puits)])); K.add(m.satineDouce, tour(u => cercle(u), [[puits + .014, dessous - .001], [puits, dessous + .012], [puits, -.012]])); K.add(m.satineDouce, plaque(E(-.03), -.012, false, [cercle(puits)]));
  K.add(metal, tour(O, [[.10, haut - .03], [.10, -.012]]));
  // flancs : entre deux colonnes cannelées, un cadre biseauté et sa baguette de diamant
  const q = J.contour, baguettes = [], C = B.couronne, zm = (zb + bas) / 2, hz = (zb - .056 - bas - .056) / 2, col = B.colonne, larg = 2 * col;
  for (const [s, t] of QUARTS) for (let i = 0; i + 1 < q.length; i++) {
    if (i + 1 === q.length - 1 && q[i + 1][0] === 0) continue; let a = V(q[i][0] * s, q[i][1] * t, 0), b = V(q[i + 1][0] * s, q[i + 1][1] * t, 0); if (s * t < 0) [a, b] = [b, a]; const T = b.clone().sub(a), l = T.length(); T.normalize(); const N = V(T.y, -T.x, 0);
    // la couronne prend la place de la colonne de trois heures, et rogne ses deux voisines
    const pres = s > 0 && i === 0 && C, d0 = pres && t > 0 ? C.r + .03 : col, d1 = pres && t < 0 ? C.r + .03 : col, w = l - d0 - d1, M = repere(T, V(0, 0, 1), N, a.clone().addScaledVector(T, d0 + w / 2).setZ(zm).addScaledVector(N, 0)), r = decale([[w / 2, -hz], [w / 2, hz], [-w / 2, hz], [-w / 2, -hz]]);
    K.add(metal, tour(r, biseau([[-.052, -.020], [-.030, .010], [-.006, .012], [.004, -.01]], .004), { lisse: .2 }), M); const bw = w / 2 - .055, bh = hz - .055; if (bw > .02) baguettes.push(M.clone().multiply(mat(0, 0, -.012, 0, 0, 0, [bw, bh, Math.min(bw, bh)])));
  }
  if (baguettes.length) { const p = tailles.gradins(coupe([[1, 1], [-1, 1], [-1, -1], [1, -1]], .16), marches()); G.add(serties(p, baguettes, { mat: diamant(p, m) })); brillants.push(...baguettes); }
  // les colonnes : trois cannelures bombées, coiffées d'un chevron
  const lobes = [[-larg / 2, -.05]]; for (let k = 0; k < 3; k++) for (let i = 0; i <= 6; i++) { const u = (k + i / 6) / 3; lobes.push([(u - .5) * larg, .004 + .026 * Math.sin(i / 6 * Math.PI)]); } lobes.push([larg / 2, -.05]); const colonne = extrude(rounded([...lobes].reverse(), 0), bas + .006, zb - bas - .004, .010, { smoothAngle: .7 });
  const angles = QUARTS.flatMap(([s, t]) => q.map(([x, y], i) => ({ i, x: x * s, y: y * t, s, t }))).filter(({ i, y, x, t, s }) => x !== 0 && !(y === 0 && (t < 0 || (C && s > 0)))), nq = q.filter(p => p[0] > 0).length;
  for (const { i, x, y, s, t } of angles) {
    const n = (a, b) => { const u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v); return [v / l, -u / l]; }, p0 = i ? n(q[i - 1], q[i]) : null, p1 = i + 1 < nq ? n(q[i], q[i + 1]) : null, a = p0 && p1 ? [p0[0] + p1[0], p0[1] + p1[1]] : i ? p0 : [1, 0], g = Math.atan2(a[1] * t, a[0] * s); // la bissectrice des deux flancs
    K.add(metal, colonne, mat(x, y, 0, 0, 0, g - Math.PI / 2)); const c = pose(x - Math.cos(g) * .012, y - Math.sin(g) * .012, 1, 0, .006); K.add(metal, chevron(.088, .105), c.multiply(mat(0, 0, 0, 0, 0, g + Math.PI / 2)));
  }
  // couronne à cannelures bombées ; au bout, le P de la maison
  if (C) {
    const c = new THREE.Group(), k = new Kit(), n = C.dents, pts = []; for (let i = 0; i < n * 6; i++) pts.push(pol(C.r - .018 + .018 * Math.abs(Math.sin(i / 6 * Math.PI)), i * 60 / n));
    k.add(metal, extrude(rounded(pts, 0), 0, C.long, .012, { smoothAngle: .7 })); k.add(metal, lathe([[0, C.long + .034], [C.r * .40, C.long + .029], [C.r * .72, C.long + .014], [C.r * .86, C.long - .006]], 64)); k.add(m.acierSombre, lathe([[0, .02], [C.r * .7, .02], [C.r * .7, -.10]], 40));
    const e = new Kit(); ecrit(e, m.creux, embleme(C.logo, C.large), mat(0, 0, C.long + .0275), .004, .0008); const lettre = e.build(); c.add(k.build(), lettre); lettre.rotation.z = Math.PI / 2; c.applyMatrix4(mat(C.x, 0, C.z, 0, Math.PI / 2, 0)); G.add(c);
  }
  G.add(K.build(), griffes(G1, m.satineMat)); G.userData.pierres = brillants; return G;
}
export function fond(f, m, metal) {
  const K = new Kit(), E = dehors(f), { dessous, fond: F } = f.boitier, z = F.z, a = -.075;
  K.add(m.satineFond, plaque(E(a - .035), z, true)); K.add(metal, tour(E, biseau([[a, dessous], [a, z + .030], [a - .035, z]], .004))); K.add(m.satineDouce, plaque(E(a), dessous - .004, false));
  const dos = mat(0, 0, z + .0035, 0, Math.PI, 0); for (const { mot, logo, x = 0, y, haut, large, gras } of F.ecrits) ecrit(K, m.creux, logo ? embleme(logo, large) : filets(mot, haut, { gras, large }), dos.clone().multiply(mat(x, y, 0)), .006, .0015);
  return new THREE.Group().add(K.build());
}

/* ---------- cadran : trois couronnes de pierres, des grains entre elles ---------- */
const VOILE = { // ombres douces : celle du cadre sur les pierres, celle des aiguilles
  vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float ah,am,oa,ol; uniform vec2 lh,lm; uniform vec3 b[4]; varying vec2 p;
    float ca(vec2 q){ q=abs(q); float d=9.; for(int i=0;i<4;i++) d=min(d,b[i].z-dot(b[i].xy,q)); return max(0.,d); }
    float sg(vec2 q,float a,vec2 l){ vec2 u=vec2(sin(a),cos(a)); float k=dot(q,u), t=clamp(k/l.x,-.32,1.), w=l.y*(t<0.?1.+t/.32:min(1.,(1.-t)*1.15)); return length(q-u*clamp(k,-.2,l.x))-w; }
    void main(){ float o=ol*(.55*exp(-ca(p+vec2(.03,.09))/.07)+.30*exp(-ca(p)/.05));
      o=max(o,oa*.62*(1.-smoothstep(-.03,.055,sg(p-vec2(-.020,-.045),ah,lh)))); o=max(o,oa*.52*(1.-smoothstep(-.03,.065,sg(p-vec2(-.030,-.070),am,lm)))); o=max(o,oa*.55*smoothstep(.25,.12,length(p-vec2(-.02,-.05))));
      gl_FragColor=vec4(0.,0.,0.,clamp(o,0.,.88)); }`,
};
export function cadran(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), C = f.cadran, O = ouverture(f), R = rng(C.graine), [z0, z1] = C.z, axe = cercle(.05, 32), plat = O(.094), lueur = { value: new THREE.Color(0, 0, 0) }, tout = [], g = [];
  K.add(m.sertissure, plaque(plat, z1, false, [axe])); K.add(m.satineDouce, plaque(plat, z0, true, [axe])); K.add(metal, tour(() => plat, [[0, z1], [0, z0]]));
  // chaque pierre bascule d'un rien, sinon elles s'allument toutes ensemble
  for (const coins of C.pierres) { const { M, pts } = place(coins, () => z1, { jeu: C.jeu, coin: C.coin, monte: .016 }), plans = tailles.gradins(pts, marches()), ou = partout(M).map(q => q.multiply(mat(0, 0, 0, (R() - .5) * .15, (R() - .5) * .15, 0))), q = m.gemme(plans, { braise: lueur, rebonds: 3, monture: .15, eclat: 1.3 }); q.side = THREE.DoubleSide; G.add(serties(plans, ou, { mat: q })); tout.push(...ou); }
  for (const [x, y, r] of C.griffes) for (const [s, t] of QUARTS) if (!((x === 0 && s < 0) || (y === 0 && t < 0))) g.push(mat(x * s, y * t, z1 + .052, 0, 0, x && y ? Math.atan2(y * t, x * s) : 0, r));
  G.add(K.build(), griffes(g, m.satineMat));
  const q = f.forme.joyau.ouverture, plans = Array.from({ length: 4 }, (_, i) => { const a = q[i], b = q[i + 1] ?? [0, a[1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / l, y = (a[0] - b[0]) / l; return V(x, y, x * a[0] + y * a[1]); }), l = p => new THREE.Vector2(p.at(-1)[0], Math.max(...p.map(q => q[1])));
  const voile = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(O(-.002).map(p => new THREE.Vector2(...p)))), new THREE.ShaderMaterial({ ...VOILE, transparent: true, depthWrite: false, uniforms: { b: { value: plans }, ah: { value: 0 }, am: { value: 0 }, oa: { value: 1 }, ol: { value: 1 }, lueur, lh: { value: l(f.aiguilles.heures.profil) }, lm: { value: l(f.aiguilles.minutes.profil) } } }));
  voile.position.z = z1 + .098; voile.renderOrder = 1; G.add(voile); Object.assign(G.userData, { voile: voile.material.uniforms, compte: tout.length, pierres: tout }); return G;
}

/* ---------- aiguilles : deux losanges à arête, une face claire, une face grise ---------- */
export function aiguilles(f, m, metal) {
  const A = f.aiguilles, un = p => { const k = new Kit(); k.add(m.aiguille, lame(p.profil, p.haut, .006, p.z)); return k; }, h = un(A.heures), mn = un(A.minutes), H = new THREE.Group(), N = new THREE.Group(), { r, axe } = A.moyeu, z = A.minutes.z;
  h.add(m.aiguille, lathe([[0, A.heures.z + .018], [r * .96, A.heures.z + .018], [r, A.heures.z + .010], [r, A.heures.z - .012]], 48));
  mn.add(m.aiguille, lathe([[0, z + .030], [r * .90, z + .028], [r, z + .016], [r, z - .006]], 64)); mn.add(m.satineVif, lathe([[0, z + .040], [axe * .82, z + .040], [axe, z + .034], [axe, z]], 32));
  const a = h.build(), b = mn.build(); H.add(a); N.add(b); return { H, N, h: a, mn: b };
}

/* ---------- bracelet : cinq diamants par rang, une baguette sur chaque tranche ---------- */
export function bracelet(f, m, metal) {
  const B = f.bracelet, kits = [new Kit(), new Kit()], P = [[], []], T = [[], []], g = [[], []], R = rng(41), n5 = B.colonnes, e = B.epais;
  const demi = B.trace.map(([y, z]) => V(0, y, z)), boucle = new THREE.CatmullRomCurve3([...demi, ...demi.slice(0, -1).reverse().map(p => V(0, -p.y, p.z))], false, 'centripetal'); boucle.arcLengthDivisions = 600;
  const L = boucle.getLength(), n = 2 * Math.round(L / B.pas / 2), pas = L / n, large = u => lerp(...B.large, Math.pow(1 - Math.abs(2 * u - 1), .85)), ici = u => { const Y = boucle.getTangentAt(u); return repere(X, Y, X.clone().cross(Y), boucle.getPointAt(u)); };
  for (let i = 0; i < n; i++) {
    const c = i < n / 2 ? 0 : 1, K = kits[c], u = (i + .5) / n, M = ici(u), W = large(u), h = pas / 2, w = 2 * W / n5, q = decale([[W, -h + .012], [W, h - .012], [-W, h - .012], [-W, -h + .012]]);
    K.add(m.lit, plaque(q(-.004), -.036), M); K.add(metal, tour(q, biseau([[-.004, -.036], [0, -.050], [0, -e], [-.03, -e - .028]], .005), { lisse: .2 }), M); K.add(m.satineSombre, plaque(q(-.03), -e - .028, true), M);
    for (let k = 0; k < n5; k++) { const x = (k - (n5 - 1) / 2) * w, bord = k === 0 ? -1 : k === n5 - 1 ? 1 : 0; P[c].push(M.clone().multiply(mat(x, 0, -.008 - Math.abs(bord) * .006, (R() - .5) * .05, bord * .10 + (R() - .5) * .05, 0, [w / 2 - .0075, h - .0085, (w + pas) / 4]))); }
    for (const s of [1, -1]) { const F = M.clone().multiply(repere(V(0, s, 0), V(0, 0, 1), X.clone().multiplyScalar(s), V(W * s, 0, -.04 - e / 2 + .008))), hw = h - .016, hh = e / 2 - .012, r = decale([[hw, -hh], [hw, hh], [-hw, hh], [-hw, -hh]]); K.add(metal, tour(r, biseau([[-.042, -.004], [-.024, .016], [-.006, .016], [0, -.002]], .004), { lisse: .2 }), F); T[c].push(F.multiply(mat(0, 0, .002, 0, 0, 0, [hw - .040, hh - .040, hh - .04]))); }
    // les grains entre les rangs, et un chevron à chaque bord
    { const v = i / n, J = ici(v), w0 = large(v), d = 2 * w0 / n5; if (i) K.add(m.acierSombre, new THREE.BoxGeometry(2 * w0 - .12, .08, .10), J.clone().multiply(mat(0, 0, -.13))); for (let k = 1; k < n5; k++) g[c].push(J.clone().multiply(mat(k * d - w0, 0, .032, 0, 0, 0, i ? B.griffe : B.griffe * 1.08))); if (i) for (const s of [1, -1]) K.add(metal, chevron(.062, .080), J.clone().multiply(mat(s * (w0 + .003), 0, -.004, 0, s * .10, s * Math.PI / 2))); }
  }
  const taille = tailles.gradins(coupe([[1, 1], [-1, 1], [-1, -1], [1, -1]], .27), marches()), tranche = tailles.gradins(coupe([[1, 1], [-1, 1], [-1, -1], [1, -1]], .16), marches()), D = diamant(taille, m), E = diamant(tranche, m), dg = geoTaille(taille), eg = geoTaille(tranche);
  return kits.map((K, i) => { const G = new THREE.Group(); G.add(K.build(), serties(taille, P[i], { geo: dg, mat: D }), serties(tranche, T[i], { geo: eg, mat: E }), griffes(g[i], m.satineMat)); G.userData.pierres = P[i]; return G; });
}
