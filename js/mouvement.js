// Le mouvement : du barillet au balancier, avec de vrais engrènements. Tout l'angle vient de l'échappement, qui avance de 9° par alternance.
// Étages, d'arrière en avant, dans l'ordre où passe l'énergie : barillet, centre, moyenne, secondes, échappement et ancre, balancier.
import * as THREE from 'three';
import { Kit, extrude, disc, lathe, mat, pol, rounded, arcPts, ruban, lame, clamp, smooth, TAU } from './outils.js';

export const POS = { barillet: [.3905, .4654], centre: [0, 0], moyenne: [-.4287, .2475], secondes: [-.6102, -.1602], echappement: [-.3492, -.45], ancre: [-.1879, -.6209], balancier: [0, -.82], minuterie: [.15, .2598] };
const DEG = Math.PI / 180;

/* ---------- dentures : flancs radiaux et pointes en ogive, comme en horlogerie ---------- */
export function denture(N, m, pignon = false) {
  const R = N * m / 2, pas = TAU / N, w = pas * (pignon ? .165 : .235), ha = m * (pignon ? .85 : 1.25), hf = m * (pignon ? 1.5 : 1.45), pts = [];
  const D = [[-w, R - hf], [-w, R], [-w * .82, R + ha * .42], [-w * .45, R + ha * .84], [0, R + ha], [w * .45, R + ha * .84], [w * .82, R + ha * .42], [w, R], [w, R - hf]];
  for (let i = 0; i < N; i++) for (const [a, r] of D) pts.push(new THREE.Vector2(r * Math.cos(i * pas + a), r * Math.sin(i * pas + a)));
  return pts;
}
// ajours entre les bras d'une roue
export const ajours = (bras, r0, r1, l) => Array.from({ length: bras }, (_, i) => {
  const a = i * 360 / bras, b = a + 360 / bras, e1 = Math.asin(l / r1) / DEG, e0 = Math.asin(l / r0) / DEG, ext = arcPts(0, 0, r1, a + e1, b - e1, 20), int = arcPts(0, 0, r0, b - e0, a + e0, 8);
  for (const p of [ext[0], ext.at(-1), int[0], int.at(-1)]) p[2] = .014; return rounded([...ext, ...int], 0, THREE.Path);
});
export function roue(N, m, z, ep, { bras = 5, moyeu = .07, jante = .032, l = .017 } = {}) {
  const s = new THREE.Shape(denture(N, m)), r1 = N * m / 2 - m * 1.45 - jante; if (bras) s.holes.push(...ajours(bras, moyeu, r1, l)); return extrude(s, z, ep, .0022, { smoothAngle: .45 });
}
export const pignon = (N, m, z0, z1) => extrude(new THREE.Shape(denture(N, m, true)), z0, z1 - z0, .003, { smoothAngle: .45 });
// angle à donner à la roue 2 pour qu'un creux reçoive la dent de la roue 1
export const accorde = (a, Na, ra, b, Nb) => { const al = Math.atan2(b[1] - a[1], b[0] - a[0]), f = (al - ra) * Na / TAU; return al + Math.PI - (.5 - f) * TAU / Nb; };

/* ---------- échappement à ancre ---------- */
const AE = Math.hypot(POS.ancre[0] - POS.echappement[0], POS.ancre[1] - POS.echappement[1]), AB = Math.hypot(POS.balancier[0] - POS.ancre[0], POS.balancier[1] - POS.ancre[1]);
const AXE = Math.atan2(POS.balancier[1] - POS.ancre[1], POS.balancier[0] - POS.ancre[0]); // roue d'échappement, ancre et balancier sont alignés
const R_ECH = .17, LEVEE = 26 * DEG, R_CHEVILLE = .055, BASCULE = Math.atan2(R_CHEVILLE * Math.sin(LEVEE), AB - R_CHEVILLE * Math.cos(LEVEE));
const PALETTE = 40.5; // les deux palettes embrassent 4,5 dents : quand l'une retient, l'autre est libre
const E0 = AXE / DEG - PALETTE; // position d'une dent au repos contre la palette d'entrée
export function dentsEchappement() {
  const pts = []; for (let i = 0; i < 20; i++) for (const [a, r] of [[-12, .124], [-7.6, .148], [-2.7, .1706], [-2.2, .1712], [0, .1688], [-3, .146], [-5.5, .124]]) pts.push(new THREE.Vector2(...pol(r, i * 18 + a))); return pts;
}
// point repéré depuis une palette : r depuis le centre de la roue d'échappement, t le long de sa circonférence
const pal = (s, r, t) => { const a = s * PALETTE * DEG; return [-AE + r * Math.cos(a) - t * Math.sin(a), r * Math.sin(a) + t * Math.cos(a)]; };
// dent, rubis et jeu doivent tenir dans un demi-pas de 9° : la dent en prend 2,7, le rubis 5,5
export const palettes = [-1, 1].map(s => [pal(s, R_ECH + .004, 0), pal(s, R_ECH + .062, 0), pal(s, R_ECH + .062, .016), pal(s, R_ECH - .007, .016)]);
export const contourAncre = () => [[.236, .036], [.200, .031], [.17, .013], [.055, .018], [.032, .036], pal(1, .241, -.012), pal(1, .241, .033), pal(1, .194, .033), pal(1, .194, -.012), [-.036, .028], [-.043, 0], [-.036, -.028],
  pal(-1, .194, .033), pal(-1, .194, -.012), pal(-1, .241, -.012), pal(-1, .241, .033), [.032, -.036], [.055, -.018], [.17, -.013], [.200, -.031], [.236, -.036], [.216, -.0088], [.203, -.0088], [.203, .0088], [.216, .0088]];
const angleAncre = b => -Math.atan2(R_CHEVILLE * Math.sin(b), AB - R_CHEVILLE * Math.cos(b));
// de combien deux contours s'enfoncent l'un dans l'autre
const place = (pts, a, [x, y]) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(p => { const u = p.x ?? p[0], v = p.y ?? p[1]; return [x + u * c - v * s, y + u * s + v * c]; }); };
function enfonce(q, P) {
  let dedans = false, d = 1e9;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[j], [bx, by] = P[i], dx = bx - ax, dy = by - ay; if ((by > q[1]) !== (ay > q[1]) && q[0] < dx * (q[1] - ay) / dy + ax) dedans = !dedans;
    const t = clamp(((q[0] - ax) * dx + (q[1] - ay) * dy) / (dx * dx + dy * dy || 1)); d = Math.min(d, Math.hypot(q[0] - ax - t * dx, q[1] - ay - t * dy));
  }
  return dedans ? d : 0;
}
// Avance de la roue d'échappement pendant une impulsion : à chaque position de l'ancre, la dent va aussi loin que les rubis la laissent passer. Une course par palette.
const PAS = 100, COURSES = [1, -1].map(s => {
  const dents = dentsEchappement(), base = E0 + (s > 0 ? -9 : 0), course = [];
  const touche = (av, an) => { const roue = place(dents, (base + av) * DEG, POS.echappement); return palettes.some(p => { const q = place(p, AXE + an, POS.ancre), [cx, cy] = q[0]; return q.some(v => enfonce(v, roue) > .0004) || roue.some(v => Math.hypot(v[0] - cx, v[1] - cy) < .08 && enfonce(v, q) > .0004); }); };
  let av = 0; for (let i = 0; i <= PAS; i++) { const u = i / PAS * 2 - 1, an = angleAncre(s * u * LEVEE); if (u > -.4) for (let k = 0; k < 7 && av < 8.99 && !touche(av + .05, an); k++) av += .05; course.push(Math.min(9, av)); }
  return course;
});
// état complet à l'instant t : balancier, ancre, et rotation de la roue d'échappement, en radians
export function echappement(t, AMPLITUDE = 280 * DEG, cadence = 8) {
  const f = t * cadence, n = Math.round(f), s = n % 2 ? -1 : 1, b = AMPLITUDE * Math.sin(Math.PI * f), u = clamp(s * b / LEVEE, -1, 1), x = (u + 1) / 2 * PAS, i = Math.min(PAS - 1, Math.floor(x)), C = COURSES[s > 0 ? 0 : 1];
  const ancre = Math.abs(b) < LEVEE ? angleAncre(b) : -Math.sign(b) * BASCULE;
  return { balancier: b, ancre, roue: DEG * (9 * (n - 1) + C[i] + (C[i + 1] - C[i]) * (x - i)) };
}

// la minuterie, la même pour toutes les montres : 12 tours de minutes pour 1 tour d'heures
export function minuterie(m, p, tourne) {
  const M1 = .0125, M2 = .012, a = accorde(POS.centre, 12, 0, POS.minuterie, 36), b = accorde(POS.minuterie, 10, 0, POS.centre, 40);
    const c = new THREE.Group(), w = new THREE.Group(), h = new THREE.Group(); w.position.set(...POS.minuterie, 0); p.add(c, w, h); tourne.chaussee = c; tourne.renvoi = w; tourne.heures = h;
    c.add(new Kit().add(m.acier, pignon(12, M1, .008, .046)).add(m.acier, lathe([[0, .20], [.034, .20], [.036, .196], [.036, .046], [0, .046]], 32)).build());
    w.add(new Kit().plate(m.laiton, m.dore, roue(36, M1, .012, .016, { bras: 0 }), mat(0, 0, 0, 0, 0, a)).add(m.acier, pignon(10, M2, .028, .074)).build());
    h.add(new Kit().plate(m.laiton, m.dore, roue(40, M2, .056, .016, { bras: 0 }), mat(0, 0, 0, 0, 0, b)).add(m.laitonPoli, lathe([[.040, .17], [.056, .17], [.058, .166], [.058, .07], [.040, .07]], 40)).build());
}

// coeur : ce qui tient l'axe du balancier côté cadran, un flocon ou un simple pont ; automatique : une masse oscillante derrière les ponts
// cadence : alternances par seconde, 8 pour 28 800 par heure, 6 pour 21 600 ; la roue de secondes change de denture pour garder un tour par minute
// construit pièce par pièce : à chaque « yield », la page peut afficher une image
export function* mouvement(m, { ouvert = false, automatique = false, cadence = 8 } = {}) {
  const pieces = {}, tourne = {}, engrenages = [], arme = { value: .4 }; // arme : le ressort moteur, de 0 (détendu contre le tambour) à 1 (serré autour de l'axe)
  // une pièce de la vue éclatée : un groupe qui glisse, et dedans un axe qui tourne
  const piece = nom => pieces[nom] = Object.assign(new THREE.Group(), { name: nom });
  const mobile = nom => { const p = piece(nom), a = new THREE.Group(); a.position.set(...POS[nom], 0); p.add(a); tourne[nom] = a; return a; };
  const arbre = (k, z0, z1, r = .015) => k.add(m.acier, lathe([[0, z1], [r * .5, z1], [r * .5, z1 - .02], [r, z1 - .024], [r, z0 + .024], [r * .5, z0 + .02], [r * .5, z0], [0, z0]], 20));
  const portee = (k, r, z0, z1) => k.add(m.acier, lathe([[0, z1], [r - .004, z1], [r, z1 - .004], [r, z0 + .004], [r - .004, z0], [0, z0]], 32));

  /* ----- le rouage ----- */
  const MB = .0135, MC = .011, MM = .0105, NS = cadence * 12, MS = .78 / (NS + 8); // les deux axes ne bougent pas : le module compense
  const pc = accorde(POS.barillet, 80, 0, POS.centre, 10), pm = accorde(POS.centre, 80, 0, POS.moyenne, 10), ps = accorde(POS.moyenne, 75, 0, POS.secondes, 10), pe = accorde(POS.secondes, NS, 0, POS.echappement, 8);
  const lien = (a, Na, ma, ra, b, Nb, mb, rb) => engrenages.push({ a, Na, ma, ra, b, Nb, mb, rb });
  lien('barillet', 80, MB, 0, 'centre', 10, MB, pc); lien('centre', 80, MC, 0, 'moyenne', 10, MC, pm); lien('moyenne', 75, MM, 0, 'secondes', 10, MM, ps); lien('secondes', NS, MS, 0, 'echappement', 8, MS, pe);

  // barillet : le tambour denté, ouvert vers l'avant, et son ressort
  { const a = mobile('barillet'), k = new Kit(), couronne = new THREE.Shape(denture(80, MB)); couronne.holes.push(new THREE.Path(disc(.485).getPoints().reverse()));
    k.plate(m.laiton, m.dore, extrude(couronne, -.364, .029, .0025, { smoothAngle: .45 }));
    k.add(m.laitonPoli, lathe([[.05, -.470], [.468, -.470], [.472, -.466], [.472, -.341], [.476, -.337], [.494, -.337], [.498, -.341], [.498, -.486], [.494, -.490], [.05, -.490]], 128));
    k.add(m.acier, lathe([[0, -.325], [.034, -.325], [.036, -.330], [.036, -.372], [.082, -.374], [.085, -.378], [.085, -.468], [0, -.468]], 48));
    a.add(k.build());
    const N = 13, mr = m.ressortMoteur.clone(), re = new THREE.Mesh(ruban(q => { const e = q < .5 ? .55 * q : .275 + 1.45 * (q - .5); return [.095 + .365 * Math.pow(e, .92), q * N * TAU]; }, N * 56, .0085, -.462, -.356), mr);
    // l'axe tourne et tire les spires vers lui : au repos elles se serrent contre le tambour, remontées elles s'enroulent autour de l'axe
    mr.onBeforeCompile = s => { s.uniforms.uA = arme; s.vertexShader = 'uniform float uA;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float r=length(position.xy), e=pow(clamp((r-.095)/.365,0.,1.),1./.92), q=e<.275?e/.55:.5+(e-.275)/1.45, n=mix(pow(q,.42),pow(q,2.1),uA), k=.095+.365*mix(q,n,.92), a=(uA-.4)*(1.-q)*31.4; mat2 T=mat2(cos(a),sin(a),-sin(a),cos(a)); objectNormal.xy=T*objectNormal.xy;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.xy=T*(position.xy/r)*k;'); };
    re.frustumCulled = false; a.add(re); }
  // couvercle du barillet
  { const p = piece('couvercle'), k = new Kit(), [x, y] = POS.barillet; k.plate(m.colim, m.acier, extrude(disc(.466, [[0, 0, .05], [.30, 0, .035]]), -.352, .012, .003, { curve: 96 }), mat(x, y, 0)); p.add(k.build()); tourne.couvercle = null; }

  yield;
  { const a = mobile('centre'), k = new Kit(); k.plate(m.laiton, m.dore, roue(80, MC, -.318, .020, { bras: 5, moyeu: .085, jante: .036, l: .020 })); k.add(m.acier, pignon(10, MB, -.385, -.322), mat(0, 0, 0, 0, 0, pc)); portee(k, .05, -.325, -.290); arbre(k, -.60, .10, .026); a.add(k.build()); }
  { const a = mobile('moyenne'), k = new Kit(); k.plate(m.laiton, m.dore, roue(75, MM, -.280, .019, { bras: 5, moyeu: .072 })); k.add(m.acier, pignon(10, MC, -.345, -.284), mat(0, 0, 0, 0, 0, pm)); portee(k, .042, -.286, -.254); arbre(k, -.60, -.10); a.add(k.build()); }
  { const a = mobile('secondes'), k = new Kit(); k.plate(m.laiton, m.dore, roue(NS, MS, -.242, .018, { bras: 5, moyeu: .062, jante: .026, l: .014 })); k.add(m.acier, pignon(10, MM, -.305, -.246), mat(0, 0, 0, 0, 0, ps)); portee(k, .036, -.248, -.218); arbre(k, -.60, -.10, .013); a.add(k.build()); }
  yield;
  // roue d'échappement, en acier
  { const a = mobile('echappement'), k = new Kit(), s = new THREE.Shape(dentsEchappement()); s.holes.push(...ajours(4, .040, .106, .010));
    k.plate(m.colim, m.acier, extrude(s, -.200, .020, .0018, { smoothAngle: .45 }), mat(0, 0, 0, 0, 0, E0 * DEG)); k.add(m.acier, pignon(8, MS, -.262, -.204), mat(0, 0, 0, 0, 0, pe)); portee(k, .024, -.206, -.172); arbre(k, -.60, -.10, .010); a.add(k.build()); }

  // ancre : corps d'acier, deux palettes de rubis, et le petit pont qui la tient
  { const a = mobile('ancre'), k = new Kit(), p = pieces.ancre, [x, y] = POS.ancre, [fx, fy] = [-.625, -.865], d = Math.atan2(fy - y, fx - x), c = Math.cos(d + Math.PI / 2), s = Math.sin(d + Math.PI / 2);
    k.plate(m.colim, m.acier, extrude(rounded(contourAncre(), .006), -.204, .028, .0028, { smoothAngle: .45 }));
    for (const q of palettes) k.add(m.rubis, extrude(rounded(q, .0015), -.209, .038, .0022, { smoothAngle: .3 }));
    portee(k, .026, -.210, -.170); arbre(k, -.285, -.10, .009); a.add(k.build());
    const q = new Kit(); q.plate(m.cotes, m.acier, extrude(rounded([[x + c * .05, y + s * .05, .045], [fx + c * .085, fy + s * .085, .05], [fx - c * .085 + Math.cos(d) * .02, fy - s * .085 + Math.sin(d) * .02, .05], [x - c * .05, y - s * .05, .045]], .04), -.292, .034, .007));
    q.add(m.acier, lathe([[0, -.142], [.055, -.142], [.055, -.27], [0, -.27]], 32), mat(fx + .02, fy + .02, 0)); joyau(q, x, y, -.291, .036); vis(q, fx + .012, fy + .012, -.292, .030, .7); p.add(q.build()); }

  yield;
  /* ----- balancier et spiral ----- */
  { const a = mobile('balancier'), k = new Kit(), p = pieces.balancier;
    k.add(m.dore, lathe([[.318, -.105], [.325, -.098], [.362, -.098], [.370, -.106], [.370, -.152], [.362, -.160], [.325, -.160], [.318, -.152], [.318, -.105]], 128));
    for (let i = 0; i < 3; i++) k.add(m.dore, extrude(rounded([[-.022, .03], [.022, .03], [.014, .325], [-.014, .325]], .005), -.147, .034, .006), mat(0, 0, 0, 0, 0, i * TAU / 3));
    for (let i = 0; i < 12; i++) { const [x, y] = pol(.385, i * 30 + 15); k.add(m.laitonPoli, new THREE.CylinderGeometry(.017, .017, .03, 14), mat(x, y, -.129, 0, 0, (i * 30 - 75) * DEG)); }
    k.add(m.dore, lathe([[0, -.085], [.045, -.085], [.05, -.092], [.05, -.160], [0, -.160]], 40));
    k.add(m.acier, lathe([[0, -.160], [.066, -.160], [.069, -.163], [.069, -.171], [.066, -.174], [0, -.174]], 48)); k.add(m.acier, lathe([[0, -.206], [.026, -.206], [.026, -.222], [0, -.222]], 32));
    k.add(m.acier, lathe([[0, -.03], [.012, -.035], [.016, -.05], [.020, -.08], [.020, -.16], [.014, -.17], [.014, -.36], [.007, -.37], [.007, -.41], [0, -.41]], 24));
    const [cx, cy] = pol(R_CHEVILLE, AXE / DEG + 180); k.add(m.rubis, new THREE.CylinderGeometry(.0072, .0072, .036, 16).rotateX(Math.PI / 2), mat(cx, cy, -.190)); a.add(k.build());
    // spiral : chaque spire tourne d'autant moins qu'elle est loin du centre, il respire donc pour de vrai
    const tours = 11, r0 = .048, r1 = .235, pts = []; for (let i = 0; i <= tours * 40; i++) { const q = i / (tours * 40), w = q * tours * TAU; pts.push(new THREE.Vector3((r0 + (r1 - r0) * q) * Math.cos(w), (r0 + (r1 - r0) * q) * Math.sin(w), 0)); }
    const ms = m.ressort.clone(); tourne.spiral = { value: 0 };
    ms.onBeforeCompile = s => { s.uniforms.uA = tourne.spiral; s.vertexShader = 'uniform float uA;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float k=clamp((length(position.xy)-${r0})/${(r1 - r0).toFixed(4)},0.,1.), a=uA*(1.-k), c=cos(a), s=sin(a); transformed.xy=mat2(c,s,-s,c)*transformed.xy; }`); };
    const spi = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), tours * 64, .0042, 5).scale(1, 1, 3), ms); spi.position.set(...POS.balancier, -.066); p.add(spi); }

  yield;
  /* ----- platine et pont du cœur ----- */
  const [bx, by] = POS.balancier;
  { const p = piece('platine'), k = new Kit(); k.plate(m.platine, m.acier, extrude(disc(1.45, [[bx, by, .50], [0, 0, .045]]), -.14, .14, .014, { curve: 96 }));
    for (const n of ['barillet', 'moyenne', 'secondes', 'echappement']) joyau(k, ...POS[n], .002, n === 'barillet' ? .075 : .048, 1);
    for (const a of [25, 118, 168, 205, 335]) vis(k, ...pol(1.28, a), 0, .042, a, 1);
    for (const [x, y] of PILIERS) k.add(m.acier, lathe([[0, -.14], [.062, -.14], [.062, -.494], [.056, -.50], [0, -.50]], 28), mat(x, y, 0)); p.add(k.build()); }
  // un flocon à six branches tient l'axe du balancier côté cadran, le rubis au centre
  if (!ouvert) { const p = piece('flocon'), k = new Kit(), pz = -.040; k.plate(m.cotes, m.acier, extrude(rounded([[-.60, -.085, .04], [-.12, -.07, .05], [0, -.105, .08], [.12, -.07, .05], [.60, -.085, .04], [.60, .085, .04], [.12, .07, .05], [0, .105, .08], [-.12, .07, .05], [-.60, .085, .04]], .04), pz, .034, .008), mat(bx, by, 0)); joyau(k, bx, by, pz + .035, .055, 1); for (const s of [1, -1]) vis(k, bx + s * .545, by, pz + .034, .032, 40 * s, 1); p.add(k.build()); }
  else { const p = piece('flocon'), k = new Kit(), pz = -.038, br = [[.05, .020], [.10, .0125], [.40, .0105], [.52, .017]];
    for (let i = 0; i < 6; i++) { const A = mat(bx, by, pz, 0, 0, i * TAU / 6 + Math.PI / 6); k.add(m.flocon, lame(br, .012, .020, 0), A);
      for (const [d, l] of [[.205, .070], [.285, .052]]) for (const s of [1, -1]) k.add(m.flocon, lame([[0, .0085], [l * .8, .0085], [l, 0]], .008, .018, 0), A.clone().multiply(mat(0, d, 0, 0, 0, s * -Math.PI / 3))); }
    k.add(m.flocon, lathe([[.032, .044], [.056, .044], [.066, .034], [.066, 0]], 48), mat(bx, by, pz));
    k.add(m.rubis, lathe([[0, .036], [.010, .037], [.014, .046], [.030, .044], [.034, .036], [.034, 0]], 40), mat(bx, by, pz)); p.add(k.build()); }

  yield;
  /* ----- minuterie, sous le cadran ----- */
  minuterie(m, piece('minuterie'), tourne);

  yield;
  /* ----- les ponts : celui du barillet, celui du rouage à trois doigts effilés comme des glaçons, et le coq du balancier ----- */
  { const p = piece('ponts'), k = new Kit(), z = -.60, ep = .09, bis = .020;
    const barillet = [...arcPts(0, 0, 1.42, -38, 124, 44), [-.50, .93, .07], [-.13, .60, .08], ...arcPts(0, 0, .088, 172, 292, 12), [.34, -.17, .09], [.82, -.52, .10]];
    const doigts = [...arcPts(0, 0, 1.42, 140, 243, 34), [...pol(1.17, 242), .05]];
    for (const [n, a, w] of [['echappement', 230, .070], ['secondes', 196, .078], ['moyenne', 153, .082]]) { const [x, y] = POS[n], q = pol(1.17, a), d = Math.atan2(q[1] - y, q[0] - x) / DEG; doigts.push([...pol(1.17, a + 8), .06], ...arcPts(x, y, w, d + 90, d + 270, 12), [...pol(1.17, a - 8), .06]); }
    doigts.push([...pol(1.17, 141), .05]);
    k.plate(m.cotes, m.acier, extrude(rounded(barillet, 0), z, ep, bis, { smoothAngle: .4 })); k.plate(m.cotes, m.acier, extrude(rounded(doigts, 0), z, ep, bis, { smoothAngle: .4 }));
    const coq = [[-.088, -.70, .08], [.088, -.70, .08], [.15, -1.04, .1], [.30, -1.385, .05], [-.30, -1.385, .05], [-.15, -1.04, .1]].reverse();
    k.plate(m.cotesNoires, m.acierSombre, extrude(rounded(coq, 0), -.45, .07, .016, { smoothAngle: .4 })); k.add(m.acierSombre, extrude(rounded([[-.24, -1.375], [.24, -1.375], [.20, -1.345 + .02], [-.20, -1.345 + .02]].map(v => [...v, .01]), .01), -.385, .245, .004));
    for (const n of ['centre', 'moyenne', 'secondes', 'echappement']) joyau(k, ...POS[n], z + .001, n === 'centre' ? .062 : .050); joyau(k, bx, by, -.449, .058);
    for (const [x, y] of PILIERS) vis(k, x, y, z, .052, x * 90); for (const s of [-1, 1]) vis(k, s * .16, -1.27, -.45, .040, 40 * s);
    // rochet et cliquet : ils retiennent le ressort une fois remonté
    const [x, y] = POS.barillet, loups = []; for (let i = 0; i < 48; i++) for (const [a, r] of [[0, .296], [1.2, .326], [2.4, .328], [7.0, .298]]) loups.push(new THREE.Vector2(...pol(r, i * 7.5 + a)));
    k.plate(m.colim, m.acier, extrude(new THREE.Shape(loups), z - .036, .030, .004, { smoothAngle: .45 }), mat(x, y, 0)); vis(k, x, y, z - .034, .115, 20);
    k.plate(m.colim, m.acier, extrude(rounded([[.0, .045, .04], [-.05, 0, .04], [0, -.045, .04], [.17, -.028, .01], [.205, .012, .004], [.16, .022, .01]], .02), z - .034, .026, .005), mat(x + .24, y - .46, 0, 0, 0, 1.72)); vis(k, x + .24, y - .46, z - .032, .032, 70);
    p.add(k.build()); }

  yield;
  /* ----- la masse oscillante : un demi-disque lourd au bord, sur un roulement à billes ----- */
  if (automatique) { const p = piece('rotor'), a = new THREE.Group(), k = new Kit(), z = -.770, R = 1.40, r1 = 1.13; p.add(a); tourne.rotor = a; // la masse pend vers +x de son propre repère
    const plein = [...arcPts(0, 0, R, -88, 88, 60), ...arcPts(0, 0, .30, 78, -78, 16)], jour = s => rounded([...arcPts(0, 0, r1 - .09, s > 0 ? 14 : -74, s > 0 ? 74 : -14, 24), ...arcPts(0, 0, .46, s > 0 ? 66 : -22, s > 0 ? 22 : -66, 10)].map((q, i, t) => [q[0], q[1], i === 0 || i === 24 || i === 25 || i === t.length - 1 ? .05 : 0]), 0, THREE.Path);
    const voile = rounded(plein.map((q, i) => [q[0], q[1], i === 0 || i === 60 ? .05 : 0]), 0); voile.holes.push(jour(1), jour(-1)); k.plate(m.cotes, m.acier, extrude(voile, z + .018, .044, .008, { smoothAngle: .4 }));
    k.plate(m.colim, m.metal, extrude(rounded([...arcPts(0, 0, R + .01, -87, 87, 60), ...arcPts(0, 0, r1, 86, -86, 60)].map((q, i) => [q[0], q[1], [0, 60, 61, 121].includes(i) ? .03 : 0]), 0), z - .010, .095, .012, { smoothAngle: .4 }));
    k.add(m.acier, lathe([[.0, .034], [.17, .034], [.18, .026], [.18, -.05]], 64), mat(0, 0, z + .010, Math.PI, 0, 0)); k.add(m.acier, lathe([[.32, .012], [.335, .004], [.335, -.05]], 64), mat(0, 0, z + .010, Math.PI, 0, 0)); k.add(m.creux, lathe([[.175, .002], [.325, .002]], 64), mat(0, 0, z + .010, Math.PI, 0, 0));
    for (let i = 0; i < 11; i++) { const [x, y] = pol(.25, i * 360 / 11); k.add(m.acier, new THREE.SphereGeometry(.042, 14, 10), mat(x, y, z + .016)); } vis(k, 0, 0, z - .024, .085, 25); a.add(k.build()); }

  const rap = [8 / NS, 10 / 75, 10 / 80, 10 / 80];
  // plus : tours ajoutés au rouage quand on le montre en accéléré, sans affoler le balancier
  const M = { pieces, engrenages, tourne, arme, etat: null, anime(t, minutes = 0, plus = 0) {
    const e = M.etat = echappement(t, (225 + 75 * arme.value) * DEG, cadence); e.roue += plus; const s = -e.roue * rap[0], y = -s * rap[1], c = -y * rap[2], b = -c * rap[3];
    tourne.balancier.rotation.z = tourne.spiral.value = e.balancier; tourne.ancre.rotation.z = AXE + e.ancre; tourne.echappement.rotation.z = e.roue; tourne.secondes.rotation.z = s; tourne.moyenne.rotation.z = y; tourne.centre.rotation.z = c; tourne.barillet.rotation.z = b;
    tourne.chaussee.rotation.z = -minutes; tourne.renvoi.rotation.z = minutes / 3; tourne.heures.rotation.z = -minutes / 12;
  } };
  return M;

  // rubis dans son chaton doré ; sens -1 : visible du dos, 1 : visible côté cadran
  function joyau(k, x, y, z, r, sens = -1) { const Q = mat(x, y, z, sens < 0 ? Math.PI : 0, 0, 0); k.add(m.laitonPoli, lathe([[r * .55, .006], [r * .95, .010], [r, .006], [r, -.004]], 36), Q); k.add(m.rubis, lathe([[0, .001], [r * .15, .003], [r * .3, .010], [r * .52, .012], [r * .57, 0]], 28), Q); }
  function vis(k, x, y, z, r, a = 0, sens = -1) { const Q = mat(x, y, z, sens < 0 ? Math.PI : 0, 0, a * DEG); k.add(m.bleui, lathe([[0, .016], [r * .84, .016], [r, .009], [r, 0]], 32), Q); k.add(m.fente, new THREE.BoxGeometry(r * 1.7, r * .22, .004), Q.clone().multiply(mat(0, 0, .0152))); }
}
const PILIERS = [pol(1.27, -27), pol(1.27, 48), pol(1.27, 112), pol(1.29, 150), pol(1.29, 192), pol(1.29, 234)];
