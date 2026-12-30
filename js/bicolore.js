// Les montres rondes en deux métaux : boîte et rangs larges en acier, lunette, couronne, index, aiguilles et cœur du bracelet dorés.
// Le cadran est embossé de grandes lettres, les index sont des clous en pyramide, la date se lit sous une loupe. La boîte nue vient de ronde.js.
import * as THREE from 'three';
import { Kit, decale, biseau, tour, plaque, extrude, creased, lathe, mat, repere, rounded, pol, lerp, clamp, smooth, ecrit, rectangle, rng } from './outils.js';
import { cercle, carcasse, epouse, faces, quantieme } from './ronde.js';
import { embleme, filets, cintre, PLUMES } from './logos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), DEG = Math.PI / 180, X = V(1, 0, 0);
// une surface faite de facettes planes : chaque face est une suite de points, dans le sens direct
const facettes = faces => { const pos = []; for (const q of faces) for (let i = 1; i + 1 < q.length; i++) pos.push(...q[0], ...q[i], ...q[i + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };

/* ---------- lunette : un anneau doré, lisse et poli ---------- */
export function lunette(f, m) {
  const G = new THREE.Group(), K = new Kit(), { dedans: a, dehors: b, bas, haut: h } = f.lunette;
  K.add(m.or, tour(r => cercle(r, 256), biseau([[a, bas], [a, h - .012], [a + .010, h], [a + .050, h + .002], [b - .050, h - .022], [b - .012, h - .046], [b, h - .072], [b, bas], [a, bas]], .008), { lisse: .5 }));
  K.add(m.orSatine, tour(cercle, biseau(f.lunette.rehaut, .003), { lisse: .25 })); // la paroi brossée sous la glace
  G.add(K.build()); G.userData.pierres = [15, 62, 118, 165, 205, 248, 292, 340].map(d => { const [x, y] = pol(b - .03, d); return repere(V(-y, x, 0).normalize(), V(x, y, 0).normalize().multiplyScalar(-.6).add(V(0, 0, .8)), V(x, y, 0).normalize().multiplyScalar(.6).add(V(0, 0, .8)).normalize(), V(x, y, h - .02)); }); return G;
}
export const vitre = f => () => cercle(f.lunette.verre.a);
// une glace plate, et la loupe posée au-dessus de la date
const contourLoupe = ({ x, y, w, h, r }) => { const n = 72, q = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), p = 6, k = 1 / Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(s), p), 1 / p), e = 1 / Math.pow(Math.pow(Math.abs(c) / 1, 2) + Math.pow(Math.abs(s) / 1.16, 2), .5), u = Math.min(k, e); q.push([x + w * u * c, y + h * u * s * r]); } return q; };
export function glace(f) {
  const { a, z, loupe: L } = f.lunette.verre, t = z + .018, c = contourLoupe(L), n = c.length, N = 9, dome = [], P = (i, k) => { const u = k / N, [px, py] = c[i % n]; return [lerp(L.x, px, u), lerp(L.y, py, u), t + L.bord + L.haut * (1 - u * u)]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < N; k++) { const q = [P(i, k), P(i, k + 1), P(i + 1, k + 1), P(i + 1, k)]; dome.push(k ? q : [q[0], q[1], q[2]]); }
  const bulle = creased(facettes(dome), 1.2), bord = tour(decale(c), [[0, t + L.bord], [.012, t + L.bord - .012], [.012, t]], { lisse: .6 });
  return [[plaque(cercle(a - .030), t), tour(cercle, [[a - .030, t], [a, z]], { lisse: .2 }), bulle, bord], lathe([[a - .05, t], [a - .030, t], [a, z], [a, z - .05], [a - .05, z - .05]], 128)];
}

/* ---------- boîtier : dessus brossé en rond, flancs polis, couronne dorée signée de l'orbe ---------- */
export function boitier(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), { eclats } = carcasse(K, f, m, metal, { libre: true, brosse: m.satineCercle }), c = f.boitier.couronne, k = new Kit(), r = c.r, dents = 26, q = [];
  for (let i = 0; i < dents * 6; i++) { const u = i % 6 / 6 * 2 * Math.PI; q.push(pol(r * (.965 + .035 * Math.sqrt(Math.abs(Math.cos(u / 2)))) - (i % 6 === 3 ? r * .012 : 0), i * 360 / dents / 6)); }
  k.add(m.or, extrude(rounded(q, 0), .012, c.long - .012, .020, { smoothAngle: .5, seg: 3 })); k.add(m.or, lathe([[0, c.long + .012], [r * .55, c.long + .010], [r * .80, c.long + .003], [r * .90, c.long - .006]], 64)); k.add(m.orSatine, lathe([[r * .80, .02], [r * .80, -.12]], 40));
  for (const [logo, z, ep] of [['OrbePlein', .004, .010], ['Vivienne Westwood', .012, .007]]) ecrit(k, m.or, embleme(logo, r * 1.22, 6), mat(0, 0, c.long + z), ep, .0016); // l'orbe en relief, au bout
  const C = k.build(); C.applyMatrix4(new THREE.Matrix4().makeRotationZ(c.angle * DEG).multiply(mat(c.x, 0, c.z, 0, Math.PI / 2, 0)).multiply(mat(0, 0, 0, 0, 0, Math.PI / 2))); G.add(C, K.build()); G.userData.pierres = eclats; return G;
}

/* ---------- fond clipsé : l'orbe au milieu d'un anneau givré, les textes autour ---------- */
export function fond(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), B = f.boitier, { a, plateau: p, z, anneau: [r0, r1], ecrits, languette: L } = B.fond, selon = [], dos = mat(0, 0, z + .0035, 0, Math.PI, 0);
  K.add(metal, tour(r => cercle(r, 200), biseau([[a, B.dessous + .01], [a, z + .075], [p + .02, z + .006], [p - .012, z]], .006), { lisse: .35 })); K.add(m.satineMat, plaque(cercle(p - .012, 200), z, true)); K.add(m.satineDouce, plaque(cercle(a - .03), z + .09, false)); K.add(m.satineDouce, tour(cercle, [[a - .03, z + .09], [a - .03, B.dessous + .01], [a, B.dessous + .01]]));
  // l'encoche où l'on glisse une lame pour ouvrir
  { const [u, v] = pol(a - .012, L); K.add(m.acierSombre, new THREE.BoxGeometry(.05, .30, .035), mat(u, v, B.dessous - .012, 0, 0, L * DEG)); }
  K.add(m.givre, plaque(cercle(r1, 200), z - .0008, true, [cercle(r0, 200)]));
  for (const { mot, logo, x = 0, y = 0, haut, large, gras, arc, rayon, dehors, metal: ids } of ecrits) { const k = ids ? new Kit() : K, e = logo ? embleme(logo, large) : filets(mot, haut, { gras, large }); ecrit(k, logo ? m.givre : m.creux, arc !== undefined ? cintre(e, rayon, arc, dehors) : e, dos.clone().multiply(mat(x, y, 0)), .006, .0010); if (ids) { const o = k.build(); G.add(o); selon.push([ids, o]); } }
  G.add(K.build()); if (selon.length) G.userData.metal = selon; return G;
}

/* ---------- le cadran embossé ---------- */
// Les grandes lettres de la signature, l'une sur l'autre, à leur vraie place ; le motif revient tous les 1,46. [lettre, x, y] : là où tombe l'origine de la signature
const SEMIS = [['s', -1.904, 3.302], ['t', -1.927, 2.909], ['e', -1.584, 1.997], ['d', -2.836, 2.789], ['v', -1.682, 2.172], ['w', -2.473, 2.443], ['i', -1.664, 1.813], ['W', -.367, 2.123], ['e', -2.540, 1.347], ['V', -.904, 1.119], ['o', -3.317, 1.709], ['e', -1.585, .950], ['i', -1.082, .629], ['n', -3.037, .912], ['o', -3.543, 1.339], ['s', -1.257, 1.227], ['n', -3.061, .493], ['d', -3.733, 1.016], ['w', -2.300, .863], ['t', -1.548, .693], ['e', -1.300, .080], ['i', -.998, -.288], ['W', .405, .396]];
const PAS_SEMIS = 1.46, ECH = .0212;
// le relief devient trois cartes, dessinées une fois et partagées : les pentes (une rainure autour de chaque lettre, un grain de poudre métallique par-dessus), la lumière (un filet clair sur l'arête, une ombre à son pied), et ce qui luit la nuit (les arêtes seules)
let RELIEF = null;
export const relief = rayon => { for (const _ of grave(rayon)); return RELIEF; };
export const prepare = f => grave(f.cadran.r); // la plus longue étape d'une montre : elle se fait en plusieurs fois
function* grave(rayon, n = 1536) {
  if (RELIEF) return; const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }), c2 = document.createElement('canvas'), x2 = c2.getContext('2d'), c3 = document.createElement('canvas'), x3 = c3.getContext('2d'), k = n / (2 * rayon), R = rng(5), traces = Object.fromEntries(Object.entries(PLUMES).map(([q, d]) => [q, new Path2D(d.join('').replaceAll('|', ''))]));
  c3.width = c3.height = n / 1.5; x3.fillStyle = '#0a0a0a'; x3.fillRect(0, 0, n, n); x3.lineJoin = 'round'; c2.width = c2.height = n; x2.fillStyle = '#c4c4c4'; x2.fillRect(0, 0, n, n); x.fillStyle = '#808080'; x.fillRect(0, 0, n, n); x.lineJoin = x2.lineJoin = 'round';
  for (const [q, tx, ty] of SEMIS) for (const i of [-1, 0, 1, 2]) { x.setTransform(ECH * k, 0, 0, ECH * k, (tx + i * PAS_SEMIS + rayon) * k, (rayon - ty) * k); x.strokeStyle = '#1c1c1c'; x.lineWidth = .52; x.stroke(traces[q]); x.fillStyle = '#a4a4a4'; x.fill(traces[q], 'evenodd');
    x2.setTransform(x.getTransform()); x2.strokeStyle = 'rgba(60,60,60,.55)'; x2.lineWidth = 1.5; x2.stroke(traces[q]); x2.fillStyle = '#cfcfcf'; x2.fill(traces[q], 'evenodd'); x2.strokeStyle = '#ffffff'; x2.lineWidth = .30; x2.stroke(traces[q]);
    x3.setTransform(new DOMMatrix().scale(1 / 1.5).multiply(x.getTransform())); for (const [w, a] of [[1.7, .07], [.34, .95]]) { x3.strokeStyle = `rgba(255,255,255,${a})`; x3.lineWidth = w; x3.stroke(traces[q]); } }
  yield; const d = x.getImageData(0, 0, n, n).data; let h = new Float32Array(n * n), t = new Float32Array(n * n); for (let i = 0; i < h.length; i++) h[i] = d[i * 4] / 255;
  const flou = (a, b, pas) => { for (let i = 0, l = a.length; i < l; i++) { const v = a[i]; b[i] = (v * 2 + (i >= pas ? a[i - pas] : v) + (i + pas < l ? a[i + pas] : v)) / 4; } }; for (let i = 0; i < 2; i++) { flou(h, t, 1); flou(t, h, n); }
  yield;
  const o = x.createImageData(n, n), F = 3.1; const N = n * n, D = o.data; for (let j = 0; j < n; j++) { if (j === n >> 1) yield; for (let i = 0; i < n; i++) { const p = j * n + i, v = h[p], gx = ((p + 1 < N ? h[p + 1] : v) - (p ? h[p - 1] : v)) * F + (R() - .5) * .19, gy = ((p + n < N ? h[p + n] : v) - (p >= n ? h[p - n] : v)) * F + (R() - .5) * .19, l = 1 / Math.hypot(gx, gy, 1); D[p * 4] = (-gx * l * .5 + .5) * 255; D[p * 4 + 1] = (gy * l * .5 + .5) * 255; D[p * 4 + 2] = (l * .5 + .5) * 255; D[p * 4 + 3] = 255; } }
  x.setTransform(1, 0, 0, 1, 0, 0); x.putImageData(o, 0, 0);
  yield; const g = x2.getImageData(0, 0, n, n); for (let i = 0; i < g.data.length; i += 4) { const v = g.data[i] * (.94 + .30 * (R() - .5)); g.data[i] = g.data[i + 1] = g.data[i + 2] = v; } x2.putImageData(g, 0, 0);
  RELIEF = [c, c2, c3].map(q => { const t = new THREE.CanvasTexture(q); t.repeat.set(1 / (2 * rayon), 1 / (2 * rayon)); t.offset.set(.5, .5); t.anisotropy = 8; return t; });
}
const VOILE = { // ombres douces : le bord, les clous, les deux coins, l'orbe, la loupe, les aiguilles
  vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float A,ah,am,as,oa,ol; uniform vec2 lh,lm,S; uniform vec3 C; uniform vec4 D; varying vec2 p;
    float bloc(vec2 q,vec2 h){ q=abs(q)-h; return length(max(q,0.))+min(max(q.x,q.y),0.); }
    float sg(vec2 q,float a,float t,float l){ vec2 u=vec2(sin(a),cos(a)); float k=clamp(dot(q,u),-t,l); return length(q-u*k); }
    void main(){ float o=ol*(.60*exp(-max(0.,A-length(p+vec2(.03,.085)))/.085)+.30*exp(-max(0.,A-length(p))/.05));
      vec2 q=p-vec2(-.014,-.030); float a=atan(q.x,q.y), k=floor(a/.5235988+.5), t=a-k*.5235988, L=length(q), n=abs(k);
      if(n>.5&&n<5.5&&abs(n-3.)>.5) o=max(o,.55*(1.-smoothstep(0.,.045,bloc(vec2(L*sin(t),L*cos(t)-S.x),vec2(S.y)))));
      if(n>5.5||abs(k+3.)<.5) o=max(o,.55*(1.-smoothstep(0.,.045,bloc(vec2(L*sin(t),L*cos(t)-C.x),vec2(C.z,C.y)))));
      o=max(o,.55*(1.-smoothstep(.86,1.16,length((q-vec2(0.,1.055))/vec2(.29,.092))))); o=max(o,.50*(1.-smoothstep(0.,.05,bloc(q-vec2(0.,1.17),vec2(.055,.09)))));
      o=max(o,.42*(1.-smoothstep(-.02,.055,bloc(q-D.xy,D.zw))));
      o=max(o,oa*.66*(1.-smoothstep(lh.y*.5,lh.y*2.1,sg(p-vec2(-.022,-.044),ah,.0,lh.x)))); o=max(o,oa*.58*(1.-smoothstep(lm.y*.4,lm.y*2.4,sg(p-vec2(-.032,-.064),am,.0,lm.x)))); o=max(o,oa*.36*(1.-smoothstep(.004,.030,sg(p-vec2(-.040,-.078),as,.28,1.36)))); o=max(o,oa*.6*smoothstep(.17,.09,length(p-vec2(-.024,-.048))));
      gl_FragColor=vec4(0.,0.,0.,clamp(o,0.,.9)); }`,
};
// un clou : une pyramide à quatre faces, posée sur une petite marche
const clou = (c, h) => { const s = c / 2, z = .012, B = [[s, -s], [s, s], [-s, s], [-s, -s]], F = []; B.forEach((a, i) => { const b = B[(i + 1) % 4]; F.push([[...a, 0], [...b, 0], [...b, z], [...a, z]], [[...a, z], [...b, z], [0, 0, h]]); }); return facettes(F); };
// un coin : une facette plate au milieu, deux pentes qui s'ouvrent vers le bord ; y court du centre vers l'extérieur
const coin = ({ a, b, bout, talon, plat, haut: h }) => { const A = [[bout, a], [talon, b], [-talon, b], [-bout, a]], T = [[plat, a + .010], [plat, b - .008], [-plat, b - .008], [-plat, a + .010]].map(q => [...q, h]), F = [T]; A.forEach((p, i) => { const j = (i + 1) % 4; F.push([[...p, 0], [...A[j], 0], [...A[j], .012], [...p, .012]], [[...p, .012], [...A[j], .012], T[j], T[i]]); }); return facettes(F); };
// les pentes du cadran prennent leurs cartes au même endroit que lui, vues de face
const aplat = g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getY(i)); return g; };
export function cadran(f, m, metal) {
  const G = new THREE.Group(), C = f.cadran, K = new Kit(), [z0, z1] = C.z, R = C.r, D = C.date, axe = cercle(.064, 40), guichet = u => rectangle(D.x, D.y, D.large + u, D.haut + u, Math.max(.008, .014 + u * .4)), eclats = [], pose = (r, h) => mat(...pol(r, 90 - h * 30), z1, 0, 0, -h * 30 * DEG);
  const [pentes, lumiere, aretes] = relief(R), lueur = new THREE.Color(0); /* montre.js règle cette couleur selon la nuit ; toutes ces matières la partagent */ m.soleil.normalMap = m.soleil.clearcoatNormalMap = pentes; m.soleil.aoMap = lumiere; m.soleil.emissiveMap = aretes; for (const [q, k] of [['soleil', .40], ['aiguille', .85], ['aiguilleMate', .85], ['encre', .34], ['orFacette', .26]]) { m[q].emissive = lueur; m[q].emissiveIntensity = k; } m.soleil.clearcoatNormalScale.setScalar(.8);
  // le bord plonge sous la lunette, la minuterie est imprimée juste avant
  const bord = C.minutes[2]; K.add(m.soleil, plaque(cercle(bord, 200), z1, false, [guichet(0), axe])); K.add(m.soleil, aplat(tour(r => cercle(r, 200), [[bord, z1], [lerp(bord, R, .55), z1 - .008], [R, z1 - .030]], { lisse: .6 }))); K.add(m.satineDouce, plaque(cercle(R), z0, true, [axe])); K.add(m.satineDouce, tour(cercle, [[R, z1 - .030], [R, z0]]));
  for (let i = 0; i < 60; i++) { const g = i % 5 === 0, w = g ? .0265 : .0062; K.add(m.encre, plaque(rounded([[w, C.minutes[0]], [w, g ? C.minutes[1] : C.minutes[1] - .014], [-w, g ? C.minutes[1] : C.minutes[1] - .014], [-w, C.minutes[0]]], .004).getPoints(3).map(p => [p.x, p.y]), z1 + .0018), mat(0, 0, 0, 0, 0, -i * 6 * DEG)); }
  // les clous, les deux coins, et l'orbe à midi
  for (let h = 1; h <= 12; h++) if (h === 6 || h === 9) { const M = mat(0, 0, z1 - .001, 0, 0, -h * 30 * DEG); K.add(m.orFacette, coin(C.coins), M); eclats.push(M.clone().multiply(mat(0, (C.coins.a + C.coins.b) / 2, C.coins.haut))); } else if (h !== 12 && h !== D.heure) { const M = pose(C.clous.r, h); K.add(m.orFacette, clou(C.clous.cote, C.clous.haut), M); for (const [a, b] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) eclats.push(M.clone().multiply(mat(0, 0, C.clous.haut * .6, a, b, 0))); }
  ecrit(K, m.orMat, embleme('OrbePlein', C.orbe.large, 14), mat(0, C.orbe.y, z1 - .001), .026, .004); ecrit(K, m.or, embleme('Vivienne Westwood', C.orbe.large, 14), mat(0, C.orbe.y, z1 + .024), .012, .0024);
  for (const { mot, logo, x = 0, y = 0, haut, large, gras = 9, serre, relief: r } of C.ecrits) ecrit(K, r ? m.or : m.encre, logo ? embleme(logo, large, 12) : filets(mot, haut, { gras, large, serre }), mat(x, y, z1 + (r ? -.001 : .0004)), r ?? .0024, r ? .0028 : 0);
  // la date : un biseau couleur du cadran descend vers le disque blanc ; elle est dessinée à la taille que lui donne la loupe
  K.add(m.soleil, aplat(tour(guichet, [[-D.biseau, z1 - .020], [0, z1]], { lisse: .3 }))); G.add(K.build());
  const [disque, date] = quantieme(2 * (D.large - D.biseau) + .02, 2 * (D.haut - D.biseau) + .02); disque.position.set(D.x, D.y, z1 - .019); G.add(disque);
  const A = f.aiguilles, L = f.lunette.verre.loupe, u = (x, y) => ({ value: new THREE.Vector2(x, y) }), voile = new THREE.Mesh(new THREE.CircleGeometry(bord, 96), new THREE.ShaderMaterial({ ...VOILE, transparent: true, depthWrite: false, uniforms: { A: { value: f.lunette.rehaut[0][0] }, S: u(C.clous.r, C.clous.cote / 2), C: { value: V((C.coins.a + C.coins.b) / 2, (C.coins.b - C.coins.a) / 2, (C.coins.bout + C.coins.talon) / 2) }, D: { value: new THREE.Vector4(L.x, L.y, L.w * .86, L.h * .86) }, lueur: { value: lueur }, ah: { value: 0 }, am: { value: 0 }, as: { value: 0 }, oa: { value: 1 }, ol: { value: 1 }, lh: u(A.heures.long * .98, A.heures.large[1]), lm: u(A.minutes.long * .98, A.minutes.large[1]) } }));
  voile.position.z = z1 + .0010; voile.renderOrder = 1; G.add(voile); Object.assign(G.userData, { voile: voile.material.uniforms, date, pierres: eclats }); return G;
}

/* ---------- aiguilles ajourées, et une trotteuse d'acier qui porte l'orbe en contrepoids ---------- */
export function aiguilles(f, m) {
  const A = f.aiguilles;
  const un = ({ z, haut: h, long: l, large: [w0, w1, w2], jour: [a, b], rail: e, moyeu: r }) => {
    const k = new Kit(), w = y => y < a ? lerp(w0, w1, y / a) : lerp(w1, w2, (y - a) / (l - a)), s = rounded([[w0, 0], [w1, a], [w2, l], [-w2, l], [-w1, a], [-w0, 0]], .002); s.holes.push(rounded([[w(a) - e, a], [-w(a) + e, a], [-w(b) + e * .82, b], [w(b) - e * .82, b]], .003, THREE.Path));
    k.plate(m.aiguilleMate, m.aiguille, extrude(s, z, h, .0075, { smoothAngle: .2 })); k.add(m.aiguille, tour(q => cercle(q, 64), biseau([[.030, z + h + .006], [r - .010, z + h + .006], [r, z + h - .006], [r, z]], .003))); return k.build();
  };
  const h = un(A.heures), mn = un(A.minutes), T = A.secondes, z = T.z, k = new Kit(), H = new THREE.Group(), N = new THREE.Group();
  k.add(m.acierFin, extrude(rounded([[T.large[1], 0], [T.large[0], T.long], [-T.large[0], T.long], [-T.large[1], 0]], .001), z, .010, .002)); k.add(m.acierFin, extrude(rounded([[T.large[1], 0], [-T.large[1], 0], [-.017, -T.queue + .03], [.017, -T.queue + .03]], .001), z, .010, .002));
  ecrit(k, m.acierFin, embleme('OrbeAjoure', T.orbe, 8), mat(0, -T.queue - .012, z, 0, 0, Math.PI), .011, .0018); k.add(m.acierFin, lathe([[.018, z + .020], [.050, z + .020], [.056, z + .013], [.056, z - .012]], 48)); k.add(m.acierFin, lathe([[0, z + .018], [.010, z + .018], [.014, z + .012], [.022, z + .010]], 32)); k.add(m.fente, lathe([[.010, z + .0165], [.020, z + .0165]], 32)); const s = k.build();
  H.add(h); N.add(mn, s); return { H, N, h, mn, s };
}

/* ---------- bracelet : deux rangs larges en acier brossé, bombés, et trois rangs de grains dorés et polis ---------- */
export function bracelet(f, m, metal) {
  const B = f.bracelet, kits = [new Kit(), new Kit()], { dessus } = faces(f.boitier), J = f.forme.ronde.gorge + .006, c = B.rang, coeur = 1.5 * c + 2 * B.jeu, corne = f.forme.ronde.corne - .010, fin = B.about.fin;
  // la pièce d'about : deux joues brossées, trois rangs dorés qui coulent dans le bracelet
  const arrondi = (x0, x1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n); return [x, Math.sqrt(J * J - x * x), 0]; }), pente = (x, y) => dessus(0, y) - B.about.sous - 1.6 * Math.max(0, y - fin + .10) ** 2, dore = (x, y) => pente(x, y) + .012 - .30 * Math.max(0, y - fin) ** 1.4;
  for (const [i, K] of kits.entries()) {
    const M = i ? mat(0, 0, 0, 0, 0, Math.PI) : null, bouts = (x, n = 8) => Array.from({ length: n }, (_, j) => lerp(Math.sqrt(J * J - x * x), fin, (j + 1) / (n + 1)));
    const joue = [...bouts(corne).map(y => [corne, y, 0]), [corne, fin, .02], [coeur + .006, fin, .02], ...bouts(coeur + .006).reverse().map(y => [coeur + .006, y, 0]), ...arrondi(coeur + .006, corne)];
    for (const s of [1, -1]) K.plate(m.satineLong, metal, epouse(extrude(rounded(s > 0 ? joue : joue.map(([x, y, r]) => [-x, y, r]).reverse(), 0), -.16, .16, .010, { smoothAngle: .4 }), pente), M);
    for (const j of [-1, 0, 1]) { const x0 = j * (c + B.jeu) - c / 2, x1 = x0 + c, y1 = fin + (j ? .10 : .02), n = 10, cote = Array.from({ length: n }, (_, k) => lerp(Math.sqrt(J * J - Math.max(Math.abs(x0), Math.abs(x1)) ** 2) + .02, y1, (k + 1) / n)); K.add(m.or, epouse(extrude(rounded([...cote.map((y, k) => [x1, y, k === n - 1 ? .015 : 0]), ...[...cote].reverse().map((y, k) => [x0, y, k ? 0 : .015]), ...arrondi(x0, x1, 6)], 0), -.15, .15, .014, { smoothAngle: .5, seg: 3 }), dore), M); }
  }
  // un maillon vu de côté : un demi-cylindre posé sur un dos plat
  const bombe = (h, haut, bas, w, b, n = 14) => { const p = [[-h, bas + .02], [-h + .02, bas], [h - .02, bas], [h, bas + .02]]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; p.push([h * Math.cos(a), haut * Math.pow(Math.sin(a), .80) + .004]); } return extrude(new THREE.Shape(p.map(q => new THREE.Vector2(...q))), -w / 2, w, b, { smoothAngle: .6, seg: 2 }); };
  const demi = B.trace.map(([y, z]) => V(0, y, z)), boucle = new THREE.CatmullRomCurve3([...demi, ...demi.slice(0, -1).reverse().map(p => V(0, -p.y, p.z))], false, 'centripetal'); boucle.arcLengthDivisions = 600;
  const L = boucle.getLength(), n = 2 * Math.round(L / B.pas / 2), h = L / n / 2, u4 = .25 / n, grain = bombe(h / 2 - .004, .100, -.07, c, .012), creux = bombe(h / 2 + .010, .042, -.07, c - .004, .006), larges = new Map(), geo = w => { const id = w.toFixed(3); if (!larges.has(id)) larges.set(id, bombe(h - .003, .116, -.085, w, .012, 20)); return larges.get(id); };
  const pose = (u, x) => { const t = clamp(u), Y = boucle.getTangentAt(t); return repere(Y, X.clone().cross(Y), X, boucle.getPointAt(t).addScaledVector(X, x)); };
  for (let i = 0; i < n; i++) {
    const K = kits[i < n / 2 ? 0 : 1], u = (i + .5) / n, rang = Math.min(i, n - 1 - i), W = lerp(...B.large, Math.pow(rang / (n / 2 - 1), .85)), w = W - coeur - .008, s = i < n / 2 ? 1 : -1;
    for (const t of [1, -1]) K.plate(metal, m.satineLarge, geo(w), pose(u, t * (W - w / 2)));
    // les grains : celui du milieu dans une moitié du maillon, ses deux voisins dans l'autre ; au fond des creux, les pièces qui les relient
    for (const j of [-1, 0, 1]) { const d = (j ? 1 : -1) * s * u4; K.add(m.or, grain, pose(u + d, j * (c + B.jeu))); K.add(m.orMat, creux, pose(u - d, j * (c + B.jeu))); }
  }
  return kits.map(K => { const G = new THREE.Group(); G.add(K.build()); return G; });
}
