// Les montres en semis : un bracelet entier de pierres toutes différentes, chacune avec sa taille, sa couleur et sa place, et une montre minuscule au milieu.
// La fiche donne le bracelet à plat, comme une carte : js/semis.js l'enroule autour du poignet, creuse un chaton sous chaque pierre et la tient par ses griffes. Les pierres du milieu partent avec la lunette ; les autres, avec le bracelet.
import * as THREE from 'three';
import { Kit, decale, biseau, tour, plaque, lame, extrude, lathe, mat, repere, rounded, pol, lerp, clamp, rng, ecrit } from './outils.js';
import { tailles, serties, teintes, pierre, reglagePierres } from './matieres.js';
import { embleme, filets } from './logos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), DEG = Math.PI / 180;
const cercle = (r, n = 96) => Array.from({ length: n }, (_, i) => pol(r, i * 360 / n));

/* ---------- les tailles : un contour tenu dans un carré de demi-côté 1, et les directions de ses facettes ---------- */
const tournee = (n, a = 0) => Array.from({ length: n }, (_, i) => a + i * 360 / n);
const CONTOURS = {
  R: n => cercle(1, n),
  C: n => tournee(n).map(a => { const c = Math.cos(a * DEG), s = Math.sin(a * DEG), r = Math.pow(Math.abs(c) ** 3.6 + Math.abs(s) ** 3.6, -1 / 3.6); return [c * r, s * r]; }),
  E: () => [[1, .68], [.68, 1], [-.68, 1], [-1, .68], [-1, -.68], [-.68, -1], [.68, -1], [1, -.68]],
  // une poire, la pointe en haut ; une marquise, deux pointes ; un triangle aux côtés bombés
  P: n => { const r = [], y = -.25, k = Math.round(n / 2), q = Math.round(n / 4); for (let i = 0; i <= k; i++) { const [a, b] = pol(1, 180 + i / k * 180); r.push([a, y + .75 * b]); } for (let i = 1; i <= q; i++) { const t = i / q; r.push([1 - t ** 1.75, y + 1.25 * t]); } for (let i = q - 1; i > 0; i--) { const t = i / q; r.push([t ** 1.75 - 1, y + 1.25 * t]); } return r; },
  M: n => { const q = Math.round(n / 4), r = []; for (let i = -q; i <= q; i++) r.push([1 - (i / q) ** 2, i / q]); for (let i = q - 1; i > -q; i--) r.push([(i / q) ** 2 - 1, i / q]); return r; },
  T: n => { const S = [90, 210, 330].map(a => pol(1, a)), k = Math.round(n / 3) - 1, r = S.flatMap((a, i) => { const b = S[(i + 1) % 3]; return Array.from({ length: k + 1 }, (_, j) => { const t = .07 + .86 * j / k, q = 1.2 * t * (1 - t); return [0, 1].map(c => lerp(a[c], b[c], t) + (a[c] + b[c]) * q); }); }), [x0, x1, y0, y1] = [0, 1].flatMap(c => [Math.min(...r.map(p => p[c])), Math.max(...r.map(p => p[c]))]); return r.map(([x, y]) => [(2 * x - x0 - x1) / (x1 - x0), (2 * y - y0 - y1) / (y1 - y0)]); },
};
// grandes et petites facettes, puis où les griffes la tiennent ; les deux dernières ne servent qu'aux grosses pierres
const FACETTES = {
  R: [tournee(8), tournee(8, 22.5), [50, 140, 230, 320]], C: [tournee(8), tournee(8, 22.5), [45, 135, 225, 315]], E: [null, null, [45, 135, 225, 315]],
  P: [[-90, -45, -135, 0, 180, 28, 152, 52, 128], [-67.5, -112.5, -22.5, -157.5, 14, 166, 41, 139], [90, 215, 325, 160, 20]],
  M: [[22, 58, -22, -58, 158, 122, 202, 238], [0, 180, 41, -41, 139, 221], [90, 270, 30, 210]], T: [[-90, 30, 150, 90, 210, 330], [-65, -115, 55, 5, 125, 175], [90, 215, 325]],
};
const faconne = new Map(), plansDe = t => { if (!faconne.has(t)) faconne.set(t, t === 'E' ? tailles.gradins(CONTOURS.E(), reglagePierres.rebonds > 3 ? {} : { dessus: [[42, .22]], dessous: [[45, 1]] }) : tailles.brillante(CONTOURS[t](60), FACETTES[t][0], FACETTES[t][1])); return faconne.get(t); };
// la couleur relevée sur la photo, traduite en lumière retenue : une pierre claire ne garde presque rien, une pierre sombre un peu de tout
const linaire = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const FONCE = .66, retient = hex => { const c = [0, 2, 4].map(i => linaire(parseInt(hex.slice(i, i + 2), 16) / 255)), M = Math.max(...c), n = -Math.log(M) * .05; return [...c.map(v => -Math.log(Math.max(.012, v / M)) * FONCE + n), 1.40]; };

/* ---------- la carte des pierres, enroulée autour du poignet ---------- */
const cartes = new WeakMap();
function carte(f) {
  if (cartes.has(f)) return cartes.get(f);
  const B = f.bracelet, S = f.forme.semis, z0 = B.trace[0][1], brut = k => { const d = B.trace.map(([y, z]) => V(0, y * k, z0 + (z - z0) * k)), c = new THREE.CatmullRomCurve3([...d, ...d.slice(1, -1).reverse().map(p => V(0, -p.y, p.z))], true, 'centripetal'); c.arcLengthDivisions = 900; return c; };
  const boucle = brut(B.tour / brut(1).getLength()), L = boucle.getLength(), R = rng(S.graine);
  // s : le chemin le long du bracelet, depuis le centre du cadran, vers midi
  const ici = s => { const u = ((s / L) % 1 + 1) % 1, Y = boucle.getTangentAt(u); return repere(X, Y, X.clone().cross(Y), boucle.getPointAt(u)); }, large = s => lerp(B.large[1], B.large[0], Math.exp(-((Math.abs(s) / 2.9) ** 1.6)));
  const pierres = S.pierres.split('|').map(l => {
    const [t, x, s, w, h, a, c] = l.split(' '), q = { t, x: x / 100, s: s / 100, w: w / 100, h: h / 100, c }; q.r = Math.sqrt(q.w * q.h); q.haut = .72 * Math.min(q.w, q.h) + .28 * Math.max(q.w, q.h); const b = q.x / large(q.s);
    // vers le bord, elles penchent un peu en dehors ; aucune n'est posée tout à fait comme sa voisine, sinon elles s'allumeraient ensemble
    q.F = ici(q.s).multiply(mat(q.x, 0, (.30 - q.r) * .16 - .055 * b * b + (R() - .5) * .030)).multiply(mat(0, 0, 0, (R() - .5) * .11, b * Math.abs(b) * .15 + (R() - .5) * .11, 0)).multiply(mat(0, 0, 0, 0, 0, a * DEG));
    q.M = q.F.clone().scale(V(q.w, q.h, q.haut)); q.ou = Math.abs(q.s) < S.centre ? 0 : q.s > 0 ? 1 : 2; return q;
  });
  const C = { pierres, ici, large }; cartes.set(f, C); return C;
}
// une griffe : elle monte le long du chaton, se couche sur le bord de la pierre et finit en boule
const GRIFFES = new Map();
function griffe() {
  const n = reglagePierres.rebonds > 3 ? 8 : 6; if (GRIFFES.has(n)) return GRIFFES.get(n);
  const T = [[-.055, -.165, .018, -.3], [.010, -.066, .025, -.2], [.026, .008, .031, .4], [.006, .050, .037, 1.0], [-.020, .060, .036, 1.35], [-.041, .056, .024, 1.55], [-.049, .052, 0, 1.6]], P = [], I = []; // x, z, rayon, penché de
  T.forEach(([x, z, r, a]) => { for (let i = 0; i < n; i++) { const [u, v] = pol(r, i * 360 / n); P.push(x + u * Math.cos(a), v, z + u * Math.sin(a)); } }); for (let k = 0; k + 1 < T.length; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; I.push(a, b, b + n, a, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); GRIFFES.set(n, g); return g;
}
const semees = (geo, liste, m) => { const g = new THREE.InstancedMesh(geo, m, liste.length); liste.forEach((q, i) => g.setMatrixAt(i, q)); g.frustumCulled = false; g.userData.grain = true; return g; };
// la nuit, chaque pierre rend un peu de sa propre couleur
const lueurs = m => m.lueurs ??= { value: new THREE.Color(0, 0, 0) };

// ce que porte une partie du bracelet : ses pierres, leurs chatons, leurs griffes, et les ponts qui relient chaque chaton à ses voisins
function pose(f, m, metal, ou, G, K) {
  const { pierres } = carte(f), P = pierres.filter(q => q.ou === ou), g = [], par = new Map(), Q = V(0, 0, 0), A = V(0, 0, 0), B = V(0, 0, 0);
  for (const q of P) {
    par.set(q.t, [...(par.get(q.t) ?? []), q]); const c = CONTOURS[q.t](q.r > .24 ? 24 : 16).map(([x, y]) => [x * q.w, y * q.h]), D = decale(c), creux = -.34 * Math.min(q.w, q.h), z = -.050 - .36 * q.haut;
    K.add(metal, tour(D, biseau([[-.020, -.010], [.013, -.010], [.013, -.050], [creux, z]], .004), { lisse: .6 }), q.F); K.add(m.satineSombre, plaque(D(creux), z, true), q.F);
    const k = clamp(.62 + 1.05 * q.r, .70, 1.12), liste = FACETTES[q.t][2]; for (const a of q.t === 'P' && q.r < .30 ? liste.slice(0, 3) : q.t === 'M' && q.r < .24 ? liste.slice(0, 2) : q.t === 'R' && q.r < .15 ? [80, 200, 320] : liste) { const [ux, uy] = pol(1, a); let b = c[0]; for (const p of c) if (p[0] * ux + p[1] * uy > b[0] * ux + b[1] * uy) b = p; g.push(q.F.clone().multiply(mat(b[0], b[1], .02 * q.haut, 0, 0, Math.atan2(b[1] / q.h, b[0] / q.w), k))); }
  }
  for (const [t, L] of par) { const s = serties(plansDe(t), L.map(q => q.M), { propre: true, lum: m.lum, rebonds: 3, monture: .50, table: .050, eclat: 1.6, clarte: .13, braise: lueurs(m) }); G.add(teintes(s, L.map(q => retient(q.c)))); }
  const barre = new THREE.BoxGeometry(1, .050, .055); P.forEach((p, i) => { for (const q of P.slice(i + 1)) { const d = Math.hypot(p.x - q.x, p.s - q.s); if (d > p.r + q.r + .16) continue; A.set(0, 0, -.115).applyMatrix4(p.F); B.set(0, 0, -.115).applyMatrix4(q.F); const u = B.clone().sub(A), l = u.length(), Z = Q.set(p.F.elements[8], p.F.elements[9], p.F.elements[10]).clone(); u.divideScalar(l); const W = Z.cross(u).normalize(), N = u.clone().cross(W); K.add(m.satineDouce, barre, repere(u, W, N, A.clone().add(B).multiplyScalar(.5)).scale(V(l, 1, 1))); } });
  G.add(K.build(), semees(griffe(), g, metal)); G.userData.pierres = P.filter(q => q.r > .13).map(q => q.M); return G;
}

/* ---------- la lunette : dix-huit diamants roses, et tout le champ de pierres qui l'entoure ---------- */
export function lunette(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), { dedans: a, dehors: b, haut: h, serti } = f.lunette, q = 96, ou = [], g = [];
  K.add(metal, tour(r => cercle(r, q), biseau([[a, .09], [a, h], [a + .042, h + .004], [a + .052, h - .012], [b - .055, h - .020], [b - .012, h - .034], [b, h - .056], [b, .02]], .005)));
  for (let i = 0; i < serti.n; i++) { const d = 90 + (i + .12) * 360 / serti.n, M = mat(0, 0, 0, 0, 0, d * DEG); ou.push(M.clone().multiply(mat(serti.r, 0, h - .024, 0, .07, 0, serti.d))); for (const s of [1, -1]) g.push(mat(0, 0, 0, 0, 0, (d + 180 / serti.n) * DEG).multiply(mat(serti.r + s * serti.d * .72, 0, h - .014, 0, 0, 0, .0125))); }
  const plans = tailles.grand(); G.add(serties(plans, ou, { mat: m.gemme(plans, { rebonds: 3, monture: .50, eclat: 2, clarte: .17, braise: lueurs(m) }) }), semees(new THREE.IcosahedronGeometry(1, 1), g, metal));
  // sous les chatons du milieu, une platine : entre deux pierres, on ne voit jamais l'intérieur de la boîte
  const p = f.boitier.r - .02, trou = [cercle(b - .02, 64)]; K.add(m.satineDouce, plaque(cercle(p), .012, false, trou)); K.add(m.satineDouce, plaque(cercle(p), .002, true, trou)); K.add(metal, tour(cercle, [[p, .012], [p, .002]]));
  return pose(f, m, metal, 0, G, K);
}
export const vitre = f => u => cercle(u);

/* ---------- boîtier : une cuve ronde, cachée sous les pierres ---------- */
export function boitier(f, m, metal) {
  const K = new Kit(), { r, haut: h, bas, dessous, puits } = f.boitier;
  K.add(metal, tour(cercle, biseau([[r - .045, h - .06], [r - .045, h], [r, h], [r, bas], [r - .06, dessous]], .010))); K.add(m.satineCercle, tour(cercle, [[r + .002, h - .10], [r + .002, bas + .10]])); K.add(m.satineDouce, tour(cercle, [[puits, dessous + .02], [puits, h - .06], [r - .045, h - .06]])); K.add(m.satineDouce, plaque(cercle(r - .06), dessous, true, [cercle(puits)]));
  return new THREE.Group().add(K.build());
}
export function fond(f, m, metal) {
  const K = new Kit(), { r, dessous, fond: F } = f.boitier, z = F.z, a = r - .075;
  K.add(m.satineFond, plaque(cercle(a - .035), z, true)); K.add(metal, tour(cercle, biseau([[a, dessous], [a, z + .030], [a - .035, z]], .004))); K.add(m.satineDouce, plaque(cercle(a), dessous - .004, false));
  const dos = mat(0, 0, z + .0035, 0, Math.PI, 0); for (const { mot, logo, y, haut, large, gras } of F.ecrits) ecrit(K, m.creux, logo ? embleme(logo, large) : filets(mot, haut, { gras, large }), dos.clone().multiply(mat(0, y, 0)), .006, .0015);
  return new THREE.Group().add(K.build());
}

/* ---------- cadran : seize diamants roses bord à bord, un diamant blanc à midi, un filet noir ---------- */
const VOILE = { // ombres douces : celle de la lunette, celle des aiguilles
  vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float A,ah,am,oa,ol; uniform vec2 lh,lm; varying vec2 p;
    float sg(vec2 q,float a,vec2 l){ vec2 u=vec2(sin(a),cos(a)); float k=clamp(dot(q,u),0.,l.x); return length(q-u*k)-l.y*(1.-.8*k/l.x); }
    void main(){ float o=ol*(.50*exp(-max(0.,A-length(p+vec2(.012,.035)))/.030)+.25*exp(-max(0.,A-length(p))/.02));
      o=max(o,oa*.58*(1.-smoothstep(-.012,.022,sg(p-vec2(-.010,-.022),ah,lh)))); o=max(o,oa*.48*(1.-smoothstep(-.012,.026,sg(p-vec2(-.014,-.032),am,lm)))); o=max(o,oa*.5*smoothstep(.125,.07,length(p-vec2(-.010,-.024))));
      gl_FragColor=vec4(0.,0.,0.,clamp(o,0.,.85)); }`,
};
export function cadran(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), C = f.cadran, [z0, z1] = C.z, R = rng(C.graine), axe = cercle(.024, 24), ou = [], g = [];
  K.add(m.sertissure, plaque(cercle(C.r + .02), z1, false, [axe])); K.add(m.satineDouce, plaque(cercle(C.bord), z0, true, [axe]));
  // le filet noir, puis le rebord que la lunette recouvre
  K.add(m.ceramique, tour(cercle, biseau([[C.r, z1], [C.r, z1 + .046], [C.r + .034, z1 + .050]], .003))); K.add(metal, tour(cercle, biseau([[C.r + .034, z1 + .050], [C.bord, z1 + .050], [C.bord, z0]], .004)));
  for (let i = 0; i + 1 < C.rangs.length; i++) for (let j = 0; j + 1 < C.colonnes.length; j++) { const [y1, y0] = [C.rangs[i], C.rangs[i + 1]], [x0, x1] = [C.colonnes[j], C.colonnes[j + 1]], w = (x1 - x0) / 2 - C.jeu, h = (y1 - y0) / 2 - C.jeu; ou.push(mat((x0 + x1) / 2, (y0 + y1) / 2, z1 + .010, (R() - .5) * .12, (R() - .5) * .12, 0).scale(V(w, h, .115))); if (i && j) g.push(mat(x0, y1, z1 + .036, 0, 0, 0, .0105)); }
  const carre = [[1, 1], [-1, 1], [-1, -1], [1, -1]], plans = tailles.brillante(carre, tournee(4), tournee(4, 45), { table: .60, haut: .22 }), roses = m.gemme(plans, { rebonds: 3, monture: .50, eclat: 1.1, clarte: .17, braise: lueurs(m) }); roses.side = THREE.DoubleSide; G.add(serties(plans, ou, { mat: roses }));
  // à midi, le diamant blanc dans son nid de métal
  { const { nid, blanc } = C.midi, cx = blanc.reduce((s, p) => s + p[0], 0) / blanc.length, cy = blanc.reduce((s, p) => s + p[1], 0) / blanc.length, l = .085, p = tailles.calibre(blanc.map(([x, y]) => [(x - cx) / l, (y - cy) / l])); K.add(metal, extrude(rounded(nid, .006), z1 + .02, .036, .008)); const M = [mat(cx, cy, z1 + .058, 0, 0, 0, l)]; G.add(serties(p, M, { lum: m.lum, rebonds: 4, monture: .50, eclat: 3, clarte: .16 })); ou.push(...M); }
  G.add(K.build(), semees(new THREE.IcosahedronGeometry(1, 1), g, metal));
  const l = p => new THREE.Vector2(p.at(-1)[0], Math.max(...p.map(q => q[1]))), voile = new THREE.Mesh(new THREE.CircleGeometry(C.r + .001, 64), new THREE.ShaderMaterial({ ...VOILE, transparent: true, depthWrite: false, uniforms: { A: { value: C.r }, ah: { value: 0 }, am: { value: 0 }, oa: { value: 1 }, ol: { value: 1 }, lueur: lueurs(m), lh: { value: l(f.aiguilles.heures.profil) }, lm: { value: l(f.aiguilles.minutes.profil) } } }));
  voile.position.z = z1 + .066; voile.renderOrder = 1; G.add(voile); Object.assign(G.userData, { voile: voile.material.uniforms, compte: carte(f).pierres.length, pierres: ou }); return G;
}

/* ---------- aiguilles : deux pointes fines sur un gros moyeu, percé d'un point noir ---------- */
export function aiguilles(f, m) {
  const A = f.aiguilles, { r, axe } = A.moyeu, un = p => new Kit().add(m.aiguille, lame(p.profil, p.haut, .004, p.z)), h = un(A.heures), mn = un(A.minutes), H = new THREE.Group(), N = new THREE.Group(), z = A.minutes.z;
  h.add(m.aiguille, lathe([[0, A.heures.z + .012], [r * .94, A.heures.z + .012], [r, A.heures.z + .006], [r, A.heures.z - .008]], 40));
  mn.add(m.aiguille, lathe([[0, z + .020], [r * .50, z + .020], [r * .56, z + .015], [r * .80, z + .015], [r * .86, z + .010], [r * .86, z - .004]], 48)); mn.add(m.fente, lathe([[0, z + .0212], [axe, z + .0212], [axe, z + .019]], 24));
  const a = h.build(), b = mn.build(); H.add(a); N.add(b); return { H, N, h: a, mn: b };
}

/* ---------- bracelet : les deux moitiés du semis ---------- */
export const bracelet = (f, m, metal) => [1, 2].map(i => pose(f, m, metal, i, new THREE.Group(), new Kit()));
