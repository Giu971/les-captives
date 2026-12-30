// Le mouvement à quartz : une pile, un circuit, un diapason de quartz, un moteur minuscule, puis des roues. Tout part du moteur, qui tourne d'un demi-tour par seconde.
// Il porte les mêmes noms de pièces que le mouvement mécanique (voyage.js) : la pile tient la place du barillet, le quartz celle de l'échappement, le moteur celle du balancier.
// D'avant en arrière : platine, roue des minutes, renvois, roue des secondes, ponts. Unité : 1 = 10 mm.
import * as THREE from 'three';
import { Kit, extrude, disc, lathe, mat, pol, rounded, arcPts, creased, clamp, ecrit, TAU } from './outils.js';
import { roue, pignon, accorde, minuterie } from './mouvement.js';
import { filets, cintre } from './logos.js';

const DEG = Math.PI / 180;
const PILE = [.545, .560], QUARTZ = pol(.985, -58), PUCE = pol(.93, 222), INTER = pol(.285, 140), TIERS = pol(.40, 215), BOBINE = pol(1.015, 125);
const ROTOR = [INTER[0] + .2975 * Math.cos(100 * DEG), INTER[1] + .2975 * Math.sin(100 * DEG)];
export const PLACES = { pile: PILE, quartz: QUARTZ, puce: PUCE, rotor: ROTOR, bobine: BOBINE, inter: INTER, tiers: TIERS };

// signe : ce qui est gravé sur la pile, quand on le sait ; sinon, son seul pôle
export function* quartz(m, { pile: signe = null } = {}) {
  const pieces = {}, tourne = {}, arme = { value: 0 }, piece = nom => pieces[nom] = Object.assign(new THREE.Group(), { name: nom });
  const axe = (p, nom, [x, y]) => { const a = new THREE.Group(); a.position.set(x, y, 0); p.add(a); tourne[nom] = a; return a; };
  const arbre = (k, z0, z1, r = .011) => k.add(m.acier, lathe([[0, z1], [r * .5, z1], [r, z1 - .014], [r, z0 + .014], [r * .5, z0], [0, z0]], 20));
  const vis = (k, x, y, z, r, a = 0, sens = -1) => { const Q = mat(x, y, z, sens < 0 ? Math.PI : 0, 0, a * DEG); k.add(m.acier, lathe([[0, .014], [r * .84, .014], [r, .008], [r, 0]], 32), Q); k.add(m.fente, new THREE.BoxGeometry(r * 1.6, r * .20, .004), Q.clone().multiply(mat(0, 0, .0132))); k.add(m.fente, new THREE.BoxGeometry(r * .20, r * 1.6, .004), Q.clone().multiply(mat(0, 0, .0132))); };

  /* ----- le moteur : une bobine de cuivre, deux bras de fer, un aimant qui bascule d'un demi-tour ----- */
  { const p = piece('balancier'), k = new Kit(), z = -.222, dir = [Math.cos(35 * DEG), Math.sin(35 * DEG)], bout = s => [BOBINE[0] + dir[0] * .455 * s, BOBINE[1] + dir[1] * .455 * s];
    // le noyau et les bras : un seul circuit de fer, coupé par le logement de l'aimant
    const R = .155, bras = s => { const [bx, by] = bout(s), d = s > 0 ? [62, 118] : [150, 206], A = arcPts(...ROTOR, R + .075, d[0] - 56 * (s > 0), d[1] + 40 * (s < 0), 18), t = s > 0 ? [[bx + .075, by - .10], [bx + .085, by + .035], [bx - .085, by - .085]] : [[bx + .085, by + .085], [bx - .085, by - .035], [bx - .055, by - .15]]; return s > 0 ? [...A.slice(0, 13), ...[t[2], t[1], t[0]].reverse().map(q => [...q, .03])] : [...A.slice(5), ...[t[2], t[1], t[0]].map(q => [...q, .03])]; };
    const anneau = disc(R + .085, [[0, 0, R]], 72); k.plate(m.colim, m.acier, extrude(anneau, z - .016, .032, .003, { smoothAngle: .4 }), mat(...ROTOR, 0));
    for (const s of [1, -1]) k.plate(m.fer, m.acier, extrude(rounded(bras(s), .01), z - .016, .032, .003, { smoothAngle: .4 }));
    for (const a of [68, 248]) k.add(m.fente, new THREE.BoxGeometry(.11, .022, .036), mat(ROTOR[0] + (R + .042) * Math.cos(a * DEG), ROTOR[1] + (R + .042) * Math.sin(a * DEG), z, 0, 0, a * DEG)); // deux isthmes : ils obligent le flux à passer par l'aimant
    // le fil : des spires vraies, serrées, sur trois couches qui s'arrondissent aux joues
    const N = 74, L = .72, r0 = .098, prof = []; for (let i = 0; i <= N; i++) { const x = -L / 2 + L * i / N, b = 1 - .16 * Math.pow(Math.abs(2 * i / N - 1), 9); prof.push([r0 * b - .0036, x], [r0 * b, x + L / N * .5]); } const fil = new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(...q)), 36), B = new THREE.Group(), kb = new Kit();
    kb.add(m.cuivre, creased(fil, .9)); for (const s of [1, -1]) { kb.add(m.joue, new THREE.CylinderGeometry(.118, .118, .022, 40), mat(0, s * (L / 2 + .012), 0)); kb.add(m.acier, new THREE.BoxGeometry(.10, .15, .03), mat(0, s * (L / 2 + .07), 0)); } const bb = kb.build(); B.add(bb); B.position.set(...BOBINE, z - .035); B.rotation.z = (35 - 90) * DEG; p.add(B); tourne.fil = bb.children[0];
    for (const s of [1, -1]) vis(k, ...bout(s), z + .014, .044, 30 * s, 1); p.add(k.build());
    const a = axe(p, 'balancier', ROTOR), q = new Kit(), demi = s => extrude(new THREE.Shape([...arcPts(0, 0, .122, s > 0 ? -90 : 90, s > 0 ? 90 : 270, 40)].map(v => new THREE.Vector2(v[0], v[1]))), z - .024, .048, .004, { smoothAngle: .4 });
    q.plate(m.colim, m.acier, demi(1)); q.plate(m.aimant, m.aimant, demi(-1)); q.add(m.laitonPoli, lathe([[0, z + .034], [.030, z + .034], [.036, z + .028], [.036, z - .034], [0, z - .034]], 32)); q.add(m.laitonPoli, pignon(10, .0085, -.318, -.262), mat(0, 0, 0, 0, 0, accorde(INTER, 60, 0, ROTOR, 10))); arbre(q, -.41, -.13); a.add(q.build()); }

  yield;
  /* ----- le circuit : une plaque noire à pistes dorées, et sa puce ----- */
  { const p = piece('ancre'), k = new Kit(), z = -.208, A = 176, B = 334, C = [...arcPts(0, 0, 1.265, A, B, 56), ...arcPts(0, 0, .790, B, A, 48)].map((q, i, t) => [q[0], q[1], [0, 56, 57, t.length - 1].includes(i) ? .06 : 0]), forme = rounded(C, 0);
    k.plate(m.vernis, m.vernisBord, extrude(forme, z - .012, .024, .002, { smoothAngle: .4 }));
    const piste = (r, a, b, w = .012) => k.add(m.or, extrude(rounded([...arcPts(0, 0, r + w / 2, a, b, 40), ...arcPts(0, 0, r - w / 2, b, a, 40)], 0), z + .0115, .0032, 0, { smoothAngle: 0 })), rayon = (a, r0, r1, w = .012) => k.add(m.or, new THREE.BoxGeometry(r1 - r0, w, .0032), mat(...pol((r0 + r1) / 2, a), z + .0131, 0, 0, a * DEG)), pastille = (r, a, d = .028) => k.add(m.or, lathe([[0, z + .017], [d - .004, z + .017], [d, z + .013], [d, z]], 28), mat(...pol(r, a), 0));
    const px = pol(.93, 222);
    // de la pile à la puce, de la puce au quartz, de la puce à la bobine
    for (const [r, a, b] of [[1.20, 184, 212], [1.165, 184, 209], [1.20, 232, 326], [.865, 235, 280], [.830, 235, 274], [1.13, 233, 268], [.865, 186, 209], [1.095, 233, 262]]) piste(r, a, b);
    for (const [a, r0, r1] of [[212, 1.02, 1.20], [209, 1.02, 1.165], [232, 1.02, 1.20], [235, .83, .86], [326, 1.10, 1.20], [280, .865, .93], [274, .83, .93], [268, .99, 1.13], [262, 1.0, 1.095], [209, .80, .865]]) rayon(a, r0, r1); for (const [r, a] of [[1.20, 184], [1.165, 190], [1.09, 326], [.865, 186], [.95, 280], [.95, 274], [.98, 268], [.98, 262]]) pastille(r, a);
    // la puce : un carré de résine, ses seize pattes, un repère
    const Q = mat(...px, z + .012, 0, 0, 42 * DEG); k.plate(m.resine, m.resine, extrude(rounded([[.105, .105], [-.105, .105], [-.105, -.105], [.105, -.105]], .008), 0, .040, .006, { smoothAngle: .3 }), Q); k.add(m.creux, lathe([[0, .0412], [.012, .0412], [.013, .040]], 20), Q.clone().multiply(mat(-.075, .075, 0)));
    for (let c = 0; c < 4; c++) for (let i = 0; i < 6; i++) { const M = Q.clone().multiply(mat(0, 0, 0, 0, 0, c * Math.PI / 2)).multiply(mat(-.075 + i * .030, .118, 0)); k.add(m.etain, new THREE.BoxGeometry(.012, .028, .006), M.clone().multiply(mat(0, .008, .004))); k.add(m.etain, new THREE.BoxGeometry(.012, .010, .022), M.clone().multiply(mat(0, -.008, .012))); }
    for (const [r, a, t] of [[1.03, 250, .7], [1.03, 256, .7], [.92, 196, 1], [1.07, 312, 1]]) { const M = mat(...pol(r, a), z + .012, 0, 0, (a + 90) * DEG); k.add(m.resine, new THREE.BoxGeometry(.05 * t, .034, .024), M.clone().multiply(mat(0, 0, .012))); for (const s of [1, -1]) k.add(m.etain, new THREE.BoxGeometry(.016, .036, .026), M.clone().multiply(mat(s * .030 * t, 0, .013))); }
    for (const a of [181, 330]) vis(k, ...pol(1.03, a), z + .012, .045, a, 1); p.add(k.build()); }

  yield;
  /* ----- le quartz : un diapason dans son tube, ouvert pour qu'on le voie vibrer ----- */
  { const p = piece('echappement'), G = new THREE.Group(), k = new Kit(), r = .098, L = .60; G.position.set(...QUARTZ, -.262); G.rotation.z = -58 * DEG + Math.PI / 2; p.add(G); // le long du bord ; y court vers la gauche du diapason
    const coque = new THREE.LatheGeometry([[r, -L / 2], [r, L / 2 - .03], [r - .010, L / 2 - .006], [r - .030, L / 2], [0, L / 2], [0, L / 2 - .010], [r - .032, L / 2 - .010], [r - .012, L / 2 - .030], [r - .010, -L / 2], [r, -L / 2]].map(q => new THREE.Vector2(...q)), 40, 78 * DEG, 204 * DEG); k.add(m.tube, creased(coque, .5), mat(0, 0, 0, 0, 0, -Math.PI / 2));
    k.add(m.acier, new THREE.CylinderGeometry(r + .004, r + .004, .035, 40), mat(-L / 2 - .004, 0, 0, 0, 0, Math.PI / 2)); for (const s of [1, -1]) { k.add(m.etain, new THREE.CylinderGeometry(.009, .009, .10, 12), mat(-L / 2 - .05, s * .032, 0, 0, 0, Math.PI / 2)); k.add(m.etain, new THREE.CylinderGeometry(.009, .009, .07, 12), mat(-L / 2 + .035, s * .032, 0, 0, 0, Math.PI / 2)); }
    // le talon du diapason ; les deux branches tournent autour de leur racine
    const base = extrude(rounded([[-.225, -.052], [-.105, -.052], [-.092, -.012], [-.082, 0], [-.092, .012], [-.105, .052], [-.225, .052]], .004), -.012, .024, .003, { smoothAngle: .3 }); k.add(m.cristal, base); G.add(k.build());
    tourne.branches = [1, -1].map(s => { const g = new THREE.Group(), q = new Kit(); g.position.set(-.106, s * .032, 0); q.add(m.cristal, extrude(rounded([[-.004, -.0195], [.360, -.0195], [.360, .0195], [-.004, .0195]], .003), -.012, .024, .003, { smoothAngle: .3 })); q.add(m.or, new THREE.BoxGeometry(.235, .016, .0265), mat(.150, 0, 0)); q.add(m.or, new THREE.BoxGeometry(.040, .034, .0265), mat(.325, 0, 0)); g.add(q.build()); G.add(g); return g; });
    const kk = new Kit(); for (const s of [1, -1]) kk.add(m.or, new THREE.BoxGeometry(.105, .016, .0265), mat(-.160, s * .030, 0)); G.add(kk.build()); }

  yield;
  /* ----- les roues ; chacune porte le nom qui respecte l'ordre du démontage ----- */
  const M3 = .4 / 42.5, M4 = .4 / 45, C = [0, 0];
  { const p = piece('secondes'), a = axe(p, 'minutes', C), k = new Kit(); k.plate(m.laiton, m.dore, roue(80, M4, -.176, .015, { bras: 5, moyeu: .070, jante: .030, l: .015 })); k.add(m.acier, lathe([[.020, .10], [.032, .10], [.034, .096], [.034, -.150], [.052, -.154], [.052, -.182], [.020, -.182]], 40)); a.add(k.build()); }
  { const p = piece('moyenne'), a = axe(p, 'tiers', TIERS), b = axe(p, 'inter', INTER), k = new Kit(), q = new Kit();
    k.plate(m.laiton, m.dore, roue(75, M3, -.258, .014, { bras: 5, moyeu: .062, jante: .028, l: .014 })); k.add(m.acier, pignon(10, M4, -.248, -.150), mat(0, 0, 0, 0, 0, accorde(C, 80, 0, TIERS, 10))); arbre(k, -.41, -.11); a.add(k.build());
    q.plate(m.laiton, m.dore, roue(60, .0085, -.305, .014, { bras: 4, moyeu: .055, jante: .024, l: .013 })); q.add(m.acier, pignon(10, .0095, -.352, -.300), mat(0, 0, 0, 0, 0, accorde(C, 50, 0, INTER, 10))); arbre(q, -.41, -.205); b.add(q.build()); }
  { const p = piece('centre'), a = axe(p, 'secondes', C), k = new Kit(); k.plate(m.laiton, m.dore, roue(50, .0095, -.350, .014, { bras: 4, moyeu: .058, jante: .024, l: .013 })); k.add(m.acier, pignon(10, M3, -.336, -.232), mat(0, 0, 0, 0, 0, accorde(TIERS, 75, 0, C, 10))); arbre(k, -.41, .22, .014); a.add(k.build()); }

  yield;
  /* ----- la pile et la bride qui la tient ----- */
  { const p = piece('barillet'), k = new Kit(), [x, y] = PILE, M = mat(x, y, 0), r = .475;
    // face avant : le pôle moins, bordé de son joint ; face arrière : le pôle plus, gravé
    k.add(m.acierFin, lathe([[0, -.168], [.352, -.168], [.372, -.174], [.392, -.196], [.392, -.204]], 96), M); k.add(m.resine, lathe([[.388, -.200], [.420, -.198], [.436, -.204], [.436, -.212]], 96), M); k.add(m.acierFin, lathe([[.432, -.206], [.448, -.198], [.462, -.200], [r, -.216], [r, -.362], [r - .012, -.374], [r - .030, -.374]], 120), M); k.add(m.satineFin, lathe([[r - .030, -.374], [0, -.374]], 120), M);
    const numero = signe && [...signe[1]].reduce((s, c) => s + (c === '1' ? .030 : .085), 0), /* la largeur du numéro : un 1 prend moins de place */ av = mat(x, y, -.1675), ar = mat(x, y, -.3738, 0, Math.PI, 0); if (signe) { ecrit(k, m.creux, filets(signe[0], .060, { gras: 14, large: .30 }), av.clone().multiply(mat(0, .055, 0)), .0012, 0); ecrit(k, m.creux, filets(signe[1], .105, { gras: 15, large: numero }), av.clone().multiply(mat(0, -.075, 0)), .0012, 0); } k.add(m.creux, new THREE.BoxGeometry(signe ? .075 : .17, signe ? .014 : .026, .0024), av.clone().multiply(mat(0, signe ? -.235 : 0, 0)));
    if (signe) { ecrit(k, m.creux, cintre(filets(signe[0], .058, { gras: 13, large: .40 }), .330, 90, true), ar, .0012, 0); ecrit(k, m.creux, filets(signe[1], .120, { gras: 14, large: numero * 1.15 }), ar.clone().multiply(mat(0, -.02, 0)), .0012, 0); } for (const q of [0, 1]) k.add(m.creux, new THREE.BoxGeometry(.11, .018, .0024), ar.clone().multiply(mat(0, -.25, 0, 0, 0, q * Math.PI / 2)));
    p.add(k.build()); }
  { const p = piece('couvercle'), k = new Kit(), [x, y] = PILE; // un ressort plat à deux lames, posé contre le pôle moins
    const lamelle = [...arcPts(0, 0, .30, -150, 60, 40), ...arcPts(0, 0, .235, 60, -150, 36)].map((q, i, t) => [q[0], q[1], [0, 40, 41, t.length - 1].includes(i) ? .03 : 0]); k.plate(m.satineFin, m.or, extrude(rounded(lamelle, 0), -.166, .011, .002, { smoothAngle: .4 }), mat(x, y, 0)); k.plate(m.satineFin, m.or, extrude(rounded([[.09, .20], [.13, .60], [.02, .62], [-.03, .24]], .02), -.166, .011, .002, { smoothAngle: .4 }), mat(x, y, 0)); p.add(k.build()); }

  yield;
  /* ----- platine et ponts ----- */
  { const p = piece('platine'), k = new Kit(); k.plate(m.platine, m.acier, extrude(disc(1.31, [[0, 0, .045], [...ROTOR, .035]]), -.14, .14, .014, { curve: 96 })); k.plate(m.satineCercle, m.acier, extrude(disc(1.465, [[0, 0, 1.325]]), -.125, .105, .008, { curve: 96 })); // la platine est plus petite que la boîte : une bague la centre
    for (const a of [15, 100, 170, 262, 338]) vis(k, ...pol(1.20, a), 0, .040, a, 1); for (const q of PIEDS) k.add(m.laitonPoli, lathe([[0, -.14], [.050, -.14], [.050, -.362], [.044, -.368], [0, -.368]], 28), mat(...q, 0)); p.add(k.build()); minuterie(m, piece('minuterie'), tourne); }
  { const p = piece('ponts'), k = new Kit(), z = -.425, ep = .050;
    // un pont ajouré sur les roues et le moteur, une bride sur le circuit ; la pile et le quartz restent à découvert
    const rouage = [...arcPts(0, 0, 1.27, 112, 196, 40), ...arcPts(0, 0, .60, 214, 300, 24), [.30, -.20, .12], [.20, .06, .10], ...arcPts(...PILE, .535, 226, 150, 20), [-.10, 1.02, .08]].map(q => [q[0], q[1], q[2] || 0]); rouage[0][2] = rouage[40][2] = .08;
    const s = rounded(rouage, .01); for (const [q, r] of [[ROTOR, .095], [TIERS, .11]]) s.holes.push(new THREE.Path(disc(r).getPoints(1).map(v => new THREE.Vector2(v.x + q[0], v.y + q[1])).reverse()));
    s.holes.push(rounded([[-.42, .80], [-.86, .49], [-.94, .60], [-.50, .91]].reverse(), .035, THREE.Path)); k.plate(m.cotes, m.acier, extrude(s, z, ep, .010, { smoothAngle: .4 }));
    for (const [q, r] of [[ROTOR, .095], [TIERS, .11]]) { k.plate(m.satineFin, m.acier, extrude(rounded([[r + .02, -.020], [r + .02, .020], [-r - .02, .020], [-r - .02, -.020]], .004), z + .012, .022, .004), mat(...q, 0, 0, 0, .5)); k.add(m.rubis, lathe([[0, z + .004], [.022, z + .005], [.026, z + .013]].reverse(), 24), mat(...q, 0)); }
    for (const q of [C, INTER]) { k.add(m.laitonPoli, lathe([[.030, .005], [.050, .008], [.054, .004], [.054, -.004]], 32), mat(...q, z, Math.PI, 0, 0)); k.add(m.rubis, lathe([[0, .001], [.012, .008], [.028, .010], [.032, 0]], 24), mat(...q, z, Math.PI, 0, 0)); }
    const bride = [...arcPts(0, 0, 1.27, 201, 283, 40), ...arcPts(0, 0, 1.09, 283, 201, 36)].map((q, i, t) => [q[0], q[1], [0, 40, 41, t.length - 1].includes(i) ? .06 : 0]); k.plate(m.satineCercle, m.acier, extrude(rounded(bride, 0), z + .020, .030, .006, { smoothAngle: .4 }));
    for (const [x, y] of PIEDS) vis(k, x, y, Math.hypot(x, y) > 1.1 && y < -.6 ? z + .020 : z, .050, x * 90); p.add(k.build()); }

  // le chemin du courant, puis de la force : pile, puce, quartz, puce, bobine, aimant, roues
  const chemin = [PILE, pol(1.0, -20), pol(1.0, -45), QUARTZ, pol(1.02, 262), PUCE, pol(1.0, 180), BOBINE, ROTOR, INTER, C, TIERS];
  const VIBRE = 3.2768, vueFil = m.cuivre.emissiveIntensity; // le diapason vibre ici dix mille fois moins vite qu'en vrai
  return { pieces, tourne, arme, chemin, engrenages: [], etat: null,
    // ce que le voyage affiche : un geste à tenir, une mesure, et de combien chaque scène est déjà ralentie
    geste: { mot: 'Envoyer le courant', mesure: a => `${(Math.round(a / .16 * 32768 / 1000) * 1000).toLocaleString('fr-FR')} vibrations` }, ralenti: .5, cran: TAU / 5, echelle: { echappement: 1e4 },
    noms: { balancier: ['Moteur et bobine', .34, [-.36, .70, -.22]], ancre: ['Circuit', .22, [...PUCE, -.2]], echappement: ['Quartz', .30, [...QUARTZ, -.26]], secondes: ['Roue des minutes', .36, [0, 0, -.17]], moyenne: ['Renvois', .36, [...TIERS, -.25]], centre: ['Roue des secondes', .24, [0, 0, -.34]], couvercle: null, barillet: ['Pile', .475, [...PILE, -.27]], ponts: ['Ponts', 1.27, [0, 0, -.42]] },
    anime(t, minutes = 0, plus = 0) {
      const n = Math.floor(t), x = t - n, pas = 1 - Math.exp(-x * 11) * Math.cos(x * 26), g = -Math.PI * (n + pas) - plus * 2.5, i = -g / 6, s = -i / 5, w = -s * 10 / 75, h = -w * 10 / 80; // un demi-tour, un léger rebond, puis l'aimant attend la seconde suivante
      tourne.balancier.rotation.z = g; tourne.inter.rotation.z = i; tourne.secondes.rotation.z = s; tourne.tiers.rotation.z = w; tourne.minutes.rotation.z = h; const v = Math.sin(t * VIBRE * TAU) * .042; tourne.branches[0].rotation.z = v; tourne.branches[1].rotation.z = -v;
      m.cuivre.emissiveIntensity = vueFil + .9 * Math.exp(-x * 9) * clamp(x * 60); // la bobine s'échauffe d'un éclat à chaque impulsion
      tourne.chaussee.rotation.z = -minutes; tourne.renvoi.rotation.z = minutes / 3; tourne.heures.rotation.z = -minutes / 12;
    } };
}
const PIEDS = [pol(1.17, 120), pol(1.17, 158), pol(1.18, 188), pol(1.18, 209), pol(1.18, 276), [-.02, -.52]];

// tout ce qui a déjà été vu est derrière nous, le reste attend dans la brume, comme dans voyage.js
const DEVANT = { verre: 9, lunette: 8, minutes: 7.5, heures: 7.3, cadran: 7, minuterie: 6, platine: 6, ponts: -3, boitier: -5, fond: -6.6 };
/* ---------- son voyage : les plans et les textes que voyage.js reprend pour toutes les montres à quartz ---------- */
export const VOYAGE = {
  ordre: ['entiere', 'eclatee', 'boitier', 'pierres', 'cadran', 'energie', 'echappement', 'balancier', 'rouage', 'dos', 'fin'], mene: { secondes: 'rouage' },
  plans: {
    energie: { vise: [PILE[0] - .08, PILE[1] - .10, -.24], cap: -.42, site: -.56, demi: .86 },
    // le circuit s'écarte d'un pas vers nous : le cristal est juste derrière lui
    echappement: { vise: [QUARTZ[0] - .02, QUARTZ[1] + .02, -.16], cap: -.50, site: -.42, demi: .52, angle: 34, dx: .22, z: { ...DEVANT, balancier: 4.8, ancre: .62 } },
    balancier: { vise: [-.44, .62, -.22], cap: .36, site: -.62, demi: .66, angle: 34 },
    rouage: { vise: [-.12, -.02, -.26], cap: .50, site: -1.02, demi: .60, angle: 38, brume: .5 },
  },
  textes: {
    energie: ['La pile', 'Pas de ressort ici : une pile grande comme un bouton de chemise. Son courant ne va pas aux aiguilles, il va d’abord réveiller un cristal.'],
    echappement: ['Le quartz', 'Un diapason taillé dans un cristal. Sous le courant, il vibre 32 768 fois par seconde, toujours pareil. C’est lui qui compte le temps.'],
    balancier: ['Le moteur', 'Le circuit compte les vibrations. À 32 768, il envoie une impulsion dans la bobine de cuivre : l’aimant bascule d’un demi-tour, et une seconde est passée.'],
    rouage: ['Le rouage', 'Ici tout va à l’envers d’une montre mécanique : c’est le moteur qui pousse, et chaque roue tourne moins vite que la précédente.'],
    seconde: null,
    dos: ['Le dos', 'Presque rien ne bouge, presque rien ne s’use : la pile, le circuit et la bobine se partagent la place, et quelques roues suffisent.'],
  },
};
