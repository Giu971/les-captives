// Lit la fiche d'une montre et la construit. Chaque ensemble est un groupe à part : la vue éclatée en aura besoin.
import * as THREE from 'three';
import { Kit, polygone, decale, biseau, tour, plaque, lame, extrude, lathe, mat, repere, rounded, pol, lerp, clamp, ease, rng, TAU } from './outils.js';
import { palette, tailles, serties, pierre, verre, eclats, teinteDe, METAUX, GEMMES, LAQUES, CADRANS } from './matieres.js';
import { Serti } from './serti.js';
import * as carree from './carree.js';
import * as ronde from './ronde.js';
import * as bicolore from './bicolore.js';
import * as joyau from './joyau.js';
import * as semis from './semis.js';
import * as chrono from './chrono.js';
import { mouvement } from './mouvement.js';
import { quartz } from './quartz.js';
import { vague, ondule } from './vague.js';
import { lume } from './nuit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), DEG = Math.PI / 180;

/* ---------- lunette : gradins de baguettes, pierres d'angle taillées en biseau ---------- */
function lunette(f, m, metal) {
  const G = new THREE.Group(), { cotes, coin } = f.forme, forme = polygone(cotes, coin, 4), K = new Kit(), L = f.lunette, t = Math.tan(Math.PI / cotes);
  K.add(m[L.matiereRehaut], tour(forme, L.rehaut)); K.add(metal, tour(forme, biseau(L.profil, .006))); K.add(m.satineDouce, tour(forme, [[2.075, .02], [1.50, .02], [1.50, .12], [1.46, .125]]));
  // minuterie gravée sur le rehaut
  const [[a0, z0], [a1, z1]] = L.rehaut, bord = (a, d) => a / Math.cos(((((d % (360 / cotes)) + 360 / cotes) % (360 / cotes)) - 180 / cotes) * DEG);
  for (let i = 0; i < 60; i++) {
    const d = 90 - i * 6, gros = i % 5 === 0, k0 = gros ? .12 : .34, k1 = gros ? .88 : .72, p = k => V(...pol(bord(lerp(a0, a1, k), d), d), lerp(z0, z1, k));
    const A = p(k0), B = p(k1), Y = B.clone().sub(A), lg = Y.length(), X = V(...pol(1, d - 90), 0); Y.normalize(); X.addScaledVector(Y, -X.dot(Y)).normalize();
    K.add(m.lume, new THREE.BoxGeometry(gros ? .022 : .010, lg, .010), repere(X, Y, X.clone().cross(Y), A.lerp(B, .5)));
  }
  G.add(K.build());
  for (const g of L.gradins) {
    const [ai, zi] = g.de, [ae, ze] = g.a, S = Math.hypot(ae - ai, ze - zi), w = 2 * ai * t / g.n, d = (ae - ai) * t, hw = w / 2, jeu = .0035;
    const droites = [], gauches = [], bag = [], am = (ai + ae) / 2, zm = (zi + ze) / 2;
    for (let k = 0; k < cotes; k++) {
      const phi = (k + .5) * TAU / cotes, c = Math.cos(phi), s = Math.sin(phi), h = (ae - ai) / S, v = (ze - zi) / S;
      const X = V(s, -c, 0), Y = V(c * h, s * h, v), Z = X.clone().cross(Y), O = V(c * am, s * am, zm);
      for (let i = 0; i < g.n; i++) { const P = O.clone().addScaledVector(X, (i - (g.n - 1) / 2) * w); (i === 0 ? gauches : i === g.n - 1 ? droites : bag).push(repere(X, Y, Z, P, hw - jeu)); }
    }
    const e = hw - jeu, l = (S / 2 - jeu) / e, D = d / e;
    const taille = (plans, ou) => G.add(serties(plans, ou, { mat: m.gemme(plans) })); taille(tailles.baguette(1, l), bag); G.userData.pierres = [...(G.userData.pierres || []), ...bag];
    taille(tailles.calibre([[-1, -l], [1, -l], [1 + D, l], [-1, l]]), droites); taille(tailles.calibre([[-1, -l], [1, -l], [1, l], [-1 - D, l]]), gauches);
  }
  return G;
}

/* ---------- boîtier : flancs pavés, gradins polis, couronne ---------- */
function boitier(f, m, metal) {
  const G = new THREE.Group(), { cotes, coin } = f.forme, B = f.boitier, K = new Kit(), S = new Serti(5), t = Math.tan(Math.PI / cotes);
  const forme = polygone(cotes, coin, 4), [ab, zb] = B.profil.at(-1); K.add(metal, tour(forme, biseau(B.profil, .012)));
  K.add(m.satineDouce, tour(forme, [[ab, zb], [1.475, zb], [1.475, 0], [1.62, 0], [1.63, .03], [2.02, .03]])); // dessous et logement du mouvement
  if (B.flanc) for (let k = 0; k < cotes; k++) {
    const phi = (k + .5) * TAU / cotes, c = Math.cos(phi), s = Math.sin(phi); if (Math.abs(c) < .1) continue; // les plats du bracelet restent polis
    const zm = (B.flanc.haut + B.flanc.bas) / 2, L = B.flanc.a * t - .03;
    S.rangs(repere(V(-s, c, 0), V(0, 0, 1), V(c, s, 0), V(c * B.flanc.a, s * B.flanc.a, zm)), B.flanc.rangs, B.flanc.r, () => L);
  }
  if (B.couronne) {
    const R = B.flanc.a / Math.cos(Math.PI / cotes), C = new THREE.Group(), k = new Kit(), dents = 30, pts = [];
    for (let i = 0; i < dents * 4; i++) { const r = [.222, .236, .236, .222][i % 4]; pts.push(pol(r, (i + .5) * 90 / dents)); }
    k.add(metal, extrude(rounded(pts, .003), .06, .20, .012, { smoothAngle: .3 })); k.add(m.acierSombre, lathe([[0, .07], [.13, .07], [.13, -.06], [0, -.06]], 40));
    k.add(metal, lathe([[.150, .262], [.165, .285], [.185, .285], [.212, .258], [.212, .24]], 64)); k.add(metal, lathe([[0, .258], [.16, .258]], 40));
    C.add(k.build()); if (B.couronne.pierre) { const t = tailles.grand(); C.add(serties(t, [mat(0, 0, .266, 0, 0, 0, .158)], { mat: m.gemme(t) })); }
    C.applyMatrix4(new THREE.Matrix4().makeRotationZ(B.couronne.cote * DEG).multiply(mat(R - .03, 0, B.couronne.z, 0, Math.PI / 2, 0))); G.add(C);
  }
  G.add(K.build()); G.add(S.build(m)); G.userData.pierres = S.pierres; return G;
}
// fond plat, percé d'une glace ronde
function fond(f, m, metal) {
  const G = new THREE.Group(), { cotes, coin } = f.forme, B = f.boitier, forme = polygone(cotes, coin, 4), a = B.profil.at(-1)[0] - .02, z = B.profil.at(-1)[1], rf = B.glace, K = new Kit(), cercle = Array.from({ length: 96 }, (_, i) => pol(rf + .05, i * 3.75));
  K.add(m.satineDouce, plaque(forme(a - .008), z - .02, true, [cercle])); K.add(m.satineDouce, plaque(forme(a), z + .002, false, [cercle])); K.add(metal, tour(forme, [[a, z + .002], [a, z - .012], [a - .008, z - .02]]));
  K.add(metal, lathe([[rf, -.12], [rf, .005], [rf + .015, .022], [rf + .04, .022], [rf + .055, .0]], 128), mat(0, 0, z - .02, Math.PI, 0, 0));
  const v = verre({ force: .4, lum: m.lum, dose: m.lum.verre }); v.side = THREE.FrontSide; const g = new THREE.Mesh(new THREE.CircleGeometry(rf, 96).rotateX(Math.PI).translate(0, 0, z - .026), v); g.renderOrder = 3; G.add(K.build(), g); return G;
}

/* ---------- cadran en serti neige : des pierres de toutes tailles, serrées les unes contre les autres ---------- */
function neige(dedans, etendue, tailles, R, borne) {
  const pas = .0100, n = Math.ceil(2 * etendue / pas), P = [], out = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -etendue + (i + R()) * pas, y = -etendue + (j + R()) * pas, d = dedans(x, y); if (d > .012) P.push([x, y, d, borne(x, y)]); }
  for (const [r, max] of tailles) {
    let c = 0;
    while (c < max) {
      let b = null, s = 1e9; for (const p of P) if (p[2] >= r && p[3] >= r) { const k = p[2] - r + R() * .003 + (c % 9 === 0 && max < 1e6 ? R() * .3 : 0); if (k < s) { s = k; b = p; } }
      if (!b) break; const [bx, by] = b; out.push([bx, by, r]); c++;
      for (const p of P) { const e = Math.hypot(p[0] - bx, p[1] - by) - r; if (e < p[2]) p[2] = e; }
    }
    for (let i = P.length - 1; i >= 0; i--) if (P[i][2] < .012) { P[i] = P[P.length - 1]; P.pop(); }
  }
  return { pierres: out, reste: P };
}
const VOILE = { // ombres douces posées sur le pavage : bord de lunette, fenêtre, aiguilles
  vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float A,ah,am,oa,ol; uniform vec2 lh,lm; varying vec2 p;
    float hx(vec2 q,float a){ q=abs(q); return a-max(q.y,q.x*.8660254+q.y*.5); }
    float sg(vec2 q,float a,float l){ vec2 u=vec2(sin(a),cos(a)); float k=clamp(dot(q,u),-.2,l); return length(q-u*k); }
    void main(){ float o=ol*(.62*exp(-max(0.,hx(p+vec2(.02,.10),A))/.085)*.9+.25*exp(-max(0.,hx(p,A))/.05));
      o=max(o,oa*.72*(1.-smoothstep(lh.y*.4,lh.y*2.1,sg(p-vec2(-.022,-.045),ah,lh.x)))); o=max(o,oa*.6*(1.-smoothstep(lm.y*.3,lm.y*2.6,sg(p-vec2(-.035,-.07),am,lm.x))));
      gl_FragColor=vec4(0.,0.,0.,clamp(o,0.,.9)); }`,
};
function cadran(f, m, metal) {
  const G = new THREE.Group(), C = f.cadran, { cotes, coin } = f.forme, K = new Kit(), S = new Serti(C.graine), R = rng(C.graine), [z0, z1] = C.z, A = C.apotheme;
  const F = C.fenetre, hexF = polygone(cotes, .03, 3), dehors = polygone(cotes, coin, 4)(A + .02), trou = hexF(F.a).map(([x, y]) => [x + F.x, y + F.y]), axe = Array.from({ length: 40 }, (_, i) => pol(.064, i * 9));
  K.add(m.sertissure, plaque(dehors, z1, false, [trou, axe])); K.add(m.satineDouce, plaque(dehors, z0, true, [trou, axe])); K.add(metal, tour(polygone(cotes, coin, 4), [[A + .02, z1], [A + .02, z0]]));
  K.add(metal, tour(hexF, biseau([[F.a, z0 - .09], [F.a, z1 - .02], [F.a + .034, z1 + .036], [F.a + .058, z1 + .036], [F.a + .064, z1 - .01]], .006), { x: F.x, y: F.y }));
  // index : baguettes de laque noire dans un chaton poli
  const hx = (x, y, a) => a - Math.max(Math.abs(y), Math.abs(x) * .8660254 + Math.abs(y) * .5), I = [];
  for (let h = 1; h <= 12; h++) {
    if (C.index.sauf?.includes(h)) continue; const d = 90 - h * 30, b = A / Math.cos((((d % 60) + 60) % 60 - 30) * DEG) - .085, pointe = h % 2 === 1, l = C.index.long + (pointe ? .05 : 0), w = C.index.large;
    for (const dx of h === 12 ? [-.052, .052] : [0]) {
      const [ux, uy] = pol(1, d), cx = ux * (b - l / 2) + uy * dx, cy = uy * (b - l / 2) - ux * dx, M = mat(cx, cy, z1, 0, 0, (d - 90) * DEG);
      I.push([cx, cy, ux, uy, l / 2 + .014, w / 2 + .014]);
      const q = (a, e) => [[a, -e], [a, e], [-a, e], [-a, -e]];
      K.add(metal, tour(decale(q(w / 2, l / 2)), [[-.003, .026], [.001, .034], [.005, .034], [.009, .026], [.009, -.01]]), M);
      K.add(m.aiguille, tour(decale(q(w / 2, l / 2)), [[-w / 2 + .001, .064], [-w / 2 + .010, .064], [-.003, .026]], { lisse: .1 }), M);
      if (C.index.lume) K.add(m.lume, extrude(rounded(q(C.index.lume[0] / 2, l * C.index.lume[1] / 2), .008), .058, .010, .002), M);
    }
  }
  G.add(K.build());
  const libre = (x, y) => { let d = Math.min(hx(x, y, A - .004), -hx(x - F.x, y - F.y, F.a + .066)); for (const [cx, cy, ux, uy, l, w] of I) { const a = Math.abs((x - cx) * ux + (y - cy) * uy) - l, b = Math.abs((x - cx) * uy - (y - cy) * ux) - w; d = Math.min(d, Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b))); } return Math.min(d, Math.hypot(x, y) - .07); };
  const N = neige(libre, A * 1.16, C.pierres, R, (x, y) => { // le givre pousse du bord vers le centre : gros cristaux au bord, neige fine au milieu
    const k = Math.min(hx(x, y, A), Math.abs(-hx(x - F.x, y - F.y, F.a)) * 1.6 + .25); return lerp(.128, .046, Math.pow(Math.min(1, Math.max(0, k - .05) / .95), .75)) + (R() - .5) * .014; }), base = mat(0, 0, z1 + .001);
  for (const [x, y, r] of N.pierres) S.pierre(base, x, y, r * 1.035, (.05 - r) * .25);
  const pris = []; for (const [x, y, d] of N.reste) { if (d < .0118 || pris.some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < .0006)) continue; pris.push([x, y]); S.grain(base, x, y, .012, .006); }
  G.add(S.build(m));
  const l = p => [p[p.length - 1][0] * .86, Math.max(...p.map(q => q[1]))], voile = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(dehors.map(p => new THREE.Vector2(...p)))), new THREE.ShaderMaterial({ ...VOILE, transparent: true, depthWrite: false, uniforms: { A: { value: A }, ah: { value: 0 }, am: { value: 0 }, oa: { value: 1 }, ol: { value: 1 }, lh: { value: new THREE.Vector2(...l(f.aiguilles.heures.profil)) }, lm: { value: new THREE.Vector2(...l(f.aiguilles.minutes.profil)) } } }));
  voile.position.z = z1 + .034; voile.renderOrder = 1; G.add(voile); G.userData.voile = voile.material.uniforms; G.userData.compte = N.pierres.length; G.userData.pierres = S.pierres.slice(0, 420); return G;
}

/* ---------- aiguilles ---------- */
function aiguilles(f, m, metal) {
  const A = f.aiguilles, un = (p, r) => { const k = new Kit(); k.add(metal, lame(p.profil.map(([y, w], i, t) => [y + (i ? i === t.length - 1 ? .022 : 0 : -.008), w + (i && i < t.length - 1 ? .0085 : w ? .006 : 0)]), 0, .013, p.z)); k.add(m.aiguille, lame(p.profil, p.haut, .003, p.z + .013)); // laque cernée d'un filet de métal
    if (p.lume) k.add(m.lume, lame(p.lume, .003, .013, p.z + .016 + p.haut - .012)); // une goutte de lume le long de l'arête
    k.add(m.aiguille, lathe([[0, p.z + .034], [r * .8, p.z + .034], [r, p.z + .022], [r, p.z]], 48)); return k.build(); };
  const h = un(A.heures, .078), mn = un(A.minutes, .066), H = new THREE.Group(), N = new THREE.Group(), axe = new Kit().add(metal, lathe([[0, .325], [.022, .322], [.034, .310], [.036, .20], [0, .20]], 40)).build();
  H.add(h); N.add(mn, axe); return { H, N, h, mn };
}

/* ---------- bracelet refermé, comme porté par un poignet invisible ---------- */
// en deux moitiés, 12 h et 6 h : elles se détachent quand on démonte la montre
function bracelet(f, m, metal) {
  const B = f.bracelet, cotes = [new Kit(), new Kit()], pavages = [new Serti(23), new Serti(24)], h = B.demi, T = Math.tan(30 * DEG);
  const demi = B.trace.map(([y, z]) => V(0, y, z)), boucle = new THREE.CatmullRomCurve3([...demi, ...demi.slice(0, -1).reverse().map(p => V(0, -p.y, p.z))], false, 'centripetal'); boucle.arcLengthDivisions = 600;
  const n = Math.round(boucle.getLength() / B.pas), X = V(1, 0, 0);
  for (let i = 0; i < n; i++) {
    const moitie = i < n / 2 ? 0 : 1, K = cotes[moitie], S = pavages[moitie], u = (i + .5) / n, s = 1 - Math.abs(2 * u - 1), W = lerp(...B.large, Math.pow(Math.min(1, s * 1.15), .8)), P = boucle.getPointAt(u), Y = boucle.getTangentAt(u), M = repere(X, Y, X.clone().cross(Y), P);
    const pts = [[W, 0], [W - h * T, h], [-W + h * T, h], [-W, 0], [-W + h * T, -h], [W - h * T, -h]], c = decale(pts);
    K.add(metal, tour(c, biseau([[-.040, .122], [-.040, .142], [-.024, .142], [0, .105], [0, -.075], [-.03, -.10]], .005), { lisse: .2 }), M);
    K.add(m.sertissure, plaque(c(-.040), .122), M); K.add(m.satineSombre, plaque(c(-.03), -.10, true), M);
    S.rangs(M.clone().multiply(mat(0, 0, .124)), B.rangs, B.r, y => W - .048 - Math.abs(y) * T);
    if (i) { const v = i / n, Q = boucle.getPointAt(v), Z = boucle.getTangentAt(v); const J = repere(X, Z, X.clone().cross(Z), Q); K.add(m.acierSombre, new THREE.BoxGeometry(2 * W - .34, .10, .10), J); K.add(metal, new THREE.CylinderGeometry(.052, .052, 2 * (W - h * T) - .02, 20).rotateZ(Math.PI / 2), J.clone().multiply(mat(0, 0, .046))); }
  }
  return cotes.map((K, i) => { const G = new THREE.Group(), S = pavages[i]; G.add(K.build(), S.build(m)); G.userData.pierres = S.pierres.filter((_, j) => j % 3 === 0); return G; });
}

// sept familles d'habillage : le polygone à gradins, la montre carrée à cornes (carree.js), la montre ronde (ronde.js), la ronde en deux métaux (bicolore.js), la montre joaillière (joyau.js), le semis de pierres (semis.js) et le chronographe (chrono.js)
const facettee = { lunette, boitier, fond, cadran, aiguilles, bracelet, vitre: f => polygone(f.forme.cotes, f.forme.coin, 4) };

/* ---------- la montre entière ---------- */
// Vue éclatée : de combien chaque pièce avance (ou recule), de la glace jusqu'au fond. L'ordre d'origine est gardé, aucune pièce n'en traverse une autre.
export const ECLATE = { verre: 9.2, lunette: 8.45, minutes: 7.8, heures: 7.6, cadran: 7.15, minuterie: 6.3, flocon: 6.15, platine: 5.85, balancier: 4.8, ancre: 4.38, echappement: 4.12, secondes: 3.72, moyenne: 3.28, centre: 2.84, couvercle: 2.42, barillet: 2.12, ponts: 1.5, rotor: .95, fond: -1.5 };
export const MILIEU = 4.05; // centre de la vue éclatée le long de l'axe
// nom, pièce, centre [x, y, z], rayon où s'accroche le trait, distance du nom à l'axe
const NOMS = [['Glace saphir', 'verre', [0, 0, .47], 1.56], ['Lunette sertie', 'lunette', [0, 0, .2], 2.1], ['Aiguilles', 'minutes', [0, 0, .25], .1], ['Cadran en serti neige', 'cadran', [0, 0, .12], 1.5], ['Minuterie', 'minuterie', [0, 0, .06], .25], ['Pont du cœur', 'flocon', [0, -.82, -.03], .5], ['Platine', 'platine', [0, 0, -.05], 1.45],
  ['Balancier et spiral', 'balancier', [0, -.82, -.13], .4], ['Ancre', 'ancre', [-.19, -.62, -.19], .12], ['Roue d’échappement', 'echappement', [-.35, -.45, -.19], .17], ['Roue de secondes', 'secondes', [-.61, -.16, -.23], .36], ['Roue moyenne', 'moyenne', [-.43, .25, -.27], .4], ['Roue de centre', 'centre', [0, 0, -.31], .45], ['Barillet et ressort', 'barillet', [.39, .465, -.4], .55], ['Ponts', 'ponts', [0, 0, -.55], 1.42], ['Masse oscillante', 'rotor', [0, 0, -.52], 1.4], ['Boîtier', 'boitier', [0, 0, -.2], 2.12], ['Fond', 'fond', [0, 0, -.8], 1.68]];

// Les matières d'une montre lui appartiennent : son habit et sa lumière changent sans toucher à ses voisines.
const CLAIR = new THREE.Color(METAUX.orBlanc.col), NET = new THREE.Color(1, 1, 1);
// ce qui porte un texte doit rester lisible : la plaquette garde son argent, le cadran reste clair sous des chiffres noirs, et l'acier noirci laisse voir le métal nu au creux de la gravure
const ECRIT = { plaquette: (id, t) => ({ teinte: id === 'noir' ? NET : t.lerp(NET, .4) }), lit: id => id === 'noir' ? { teinte: new THREE.Color(.62, .62, .66) } : null, creux: id => id === 'noir' ? { col: '#c4c4cb', env: 1.2, teinte: NET } : null };
function vestiaire(f) {
  const m = palette(), vers = { value: new THREE.Matrix4() }, W = { metal: vague(vers, 3.9, 1.9), pierres: vague(vers, 3.9, 2.1), aiguilles: vague(vers, 1.95, 1.1), cadran: vague(vers, 1.95, 1.3) }; m.vers = vers; m.vagues = W;
  const teinte = id => { const c = new THREE.Color(METAUX[id].col); return c.setRGB(Math.max(.05, c.r / CLAIR.r), Math.max(.05, c.g / CLAIR.g), Math.max(.05, c.b / CLAIR.b)); };
  if (f.forme.chrono) { m.flanc = m.satineTour.clone(); m.flanc.userData.sombre = .82; } // des flancs droits : la nuit, ils s'allumeraient tout entiers d'un seul coup
  m.metal = ondule(m.orBlanc, W.metal, id => METAUX[id]); for (const k of [...(m.flanc ? ['flanc'] : []), 'satineDouce', 'satineSombre', 'sertissure', 'lit', 'satineFond', 'plaquette', 'creux', 'satineLong', 'satineRond', 'satineTour', 'satineLarge', 'satineVif', 'facette', 'satineCercle', 'satineMat', 'givre']) { const o = m[k], d = { col: `#${o.color.getHexString()}`, rough: o.roughness, metal: o.metalness, env: o.envMapIntensity }; ondule(o, W.metal, id => ({ ...d, teinte: teinte(id), ...ECRIT[k]?.(id, teinte(id)) })); }
  m.aiguille = ondule(m.laque.clone(), W.aiguilles, id => LAQUES[id]); m.aiguilleMate = ondule(m.satineVif.clone(), W.aiguilles, id => ({ ...LAQUES[id], rough: LAQUES[id].rough + .16, env: (LAQUES[id].env ?? 1) * (LAQUES[id].metal === 0 ? 1 : 1.7) }));
  if (f.cadran.compteurs) { // un chronographe : son cadran en a plusieurs
    m.piste = m.soleil.clone(); ondule(m.piste, W.cadran, id => ({ ...CADRANS[id], ...CADRANS[id].piste })); ondule(m.compteur, W.cadran, id => ({ ...CADRANS[id], ...CADRANS[id].compteur, rough: .34, metal: 1 }));
    ondule(m.filet, W.cadran, id => ({ col: '#e3e5ea', rough: .16, env: 1.1, ...CADRANS[id].filet })); m.gorge = m.satineLong.clone(); ondule(m.gorge, W.cadran, id => ({ col: '#8d9096', rough: .3, env: .9, ...CADRANS[id].gorge })); ondule(m.encreFine, W.cadran, id => { const c = CADRANS[id].compteur ?? CADRANS[id]; return { col: c.encre, rough: .5, metal: 0, env: c.mat ?? 1 }; });
  }
  if (f.cadran.teinte) { ondule(m.soleil, W.cadran, id => CADRANS[id]); ondule(m.encre, W.cadran, id => ({ col: CADRANS[id].encre, rough: .5, metal: 0, env: CADRANS[id].mat ?? 1 })); }
  m.lum = { ciel: { value: null }, force: { value: 1 }, fond: { value: 1 }, verre: { value: 1 }, eclats: { value: 1 } };
  const E = { gA: { value: new THREE.Vector4() }, gB: { value: new THREE.Vector4() }, sA: { value: 0 }, sB: { value: 0 } }, eA = new THREE.Color(), eB = new THREE.Color(); m.eclat = { value: new THREE.Color(1, 1, 1) };
  W.pierres.suit({ ecrit(id) { const [g, s] = teinteDe(id); E.gB.value.copy(g); E.sB.value = s; }, recule() { E.gA.value.copy(E.gB.value); E.sA.value = E.sB.value; } });
  // la lumière qu'elle jette autour d'elle vient de ses pierres ; sans pierres, de son cadran
  const [O, source] = f.cadran.teinte ? [W.cadran, CADRANS] : [W.pierres, GEMMES]; O.suit({ ecrit(id) { eB.set(source[id].eclat); if (O.k >= 1) m.eclat.value.copy(eB); }, recule() { eA.copy(eB); } }); m.vire = () => m.eclat.value.lerpColors(eA, eB, O.part);
  m.gemme = (plans, plus) => pierre(plans, { lum: m.lum, onde: W.pierres.uniforms, etats: E, ...plus });
  const l = new THREE.Color(f.lume?.couleur ?? '#9ff0c8'); m.lume.emissive.copy(l); m.flocon.emissive.copy(l); m.lueur = l; return m;
}
export const ORIGINE = f => ({ metal: f.metal, pierres: f.pierres ?? 'blanc', aiguilles: f.aiguilles.matiere, cadran: f.cadran.teinte ?? null });

// La construction avance par étapes : à chaque « yield », la page peut afficher une image. montre(f) la fait d'une traite.
export const finis = g => { let q; do q = g.next(); while (!q.done); return q.value; };
export const montre = f => finis(batir(f));
export function* batir(f) {
  const m = vestiaire(f), metal = m.metal, G = new THREE.Group(), L = f.lunette, A = f.forme.chrono ? chrono : f.forme.semis ? semis : f.forme.joyau ? joyau : f.forme.bicolore ? bicolore : f.forme.ronde ? ronde : f.forme.carrure ? carree : facettee; G.name = f.nom;
  const [haut, bas] = A.bracelet(f, m, metal); yield; const mvt = yield* (f.mouvement.quartz ? quartz(m, f.mouvement) : mouvement(m, f.mouvement)); yield; const ai = A.aiguilles(f, m, metal), forme = A.vitre(f), v = L.verre; for (const p of Object.values(mvt.pieces)) p.scale.z = f.mouvement.epaisseur ?? 1;
  const boite = A.boitier(f, m, metal); yield; const dos = A.fond(f, m, metal); yield; if (A.prepare) yield* A.prepare(f); const face = A.cadran(f, m, metal); yield; const tour_ = A.lunette(f, m, metal); yield;
  const pieces = { braceletHaut: haut, braceletBas: bas, boitier: boite, fond: dos, ...mvt.pieces, cadran: face, heures: ai.H, minutes: ai.N, lunette: tour_, verre: new THREE.Group() };
  const V1 = verre({ force: .24, flou: 4.5, lum: m.lum, dose: m.lum.verre }); V1.side = THREE.FrontSide;
  const [vue, tranche] = A.glace?.(f) ?? [[plaque(forme(v.a - .035), v.z + .022), tour(forme, [[v.a - .035, v.z + .022], [v.a, v.z]])], tour(forme, [[v.a - .06, v.z + .022], [v.a, v.z], [v.a, v.z - .05], [v.a - .06, v.z - .05]])];
  for (const g of vue) { const o = new THREE.Mesh(g, V1); o.renderOrder = 3; pieces.verre.add(o); }
  // hors de la montre, la glace a une tranche : sans elle on ne la verrait pas
  const V3 = verre({ force: 0, flou: 3, lum: m.lum, dose: m.lum.verre }), tr = new THREE.Mesh(tranche, V3); tr.renderOrder = 3; pieces.verre.add(tr); if (A.marque) pieces.verre.add(A.marque(f, m)); // une signature imprimée sous la glace part avec elle
  for (const [k, g] of Object.entries(pieces)) { g.name = k; if (g.userData.pierres) g.add(eclats(g.userData.pierres, { graine: k.length, dose: m.lum.eclats, couleur: m.eclat })); G.add(g); }
  const W0 = m.vagues.cadran, vie = A.vie?.({ aiguilles: ai, boitier: boite, voile: pieces.cadran.userData.voile, couleur: () => W0.part < .5 ? W0.avant : W0.id, plan: 'pierres' }); // un chronographe court tout seul, et obéit au visiteur devant ses compteurs
  const U = pieces.cadran.userData.voile, date = pieces.cadran.userData.date, rang = Object.entries(ECLATE).filter(([k]) => pieces[k]), part = {}; let ouverte = 0, close = false; const toutes = Object.values(pieces), dedans = Object.values(mvt.pieces);
  // chaque pièce part à son tour ; etale : le retard de la dernière sur la première
  const ecarte = (e, etale, ech) => { rang.forEach(([k, z], i) => { const d = i / (rang.length - 1) * etale; part[k] = ease.io(clamp((e - d) / (1 - etale))); pieces[k].position.z = z * ech * part[k]; }); U.oa.value = 1 - Math.min(1, part.heures * 6); U.ol.value = 1 - .75 * Math.min(1, part.lunette * 5); V3.uniforms.force.value = .55 * Math.min(1, part.verre * 3); };
  const regle = { retard: 0, avance: 0, plus: 0 }; // ce que le voyage ajoute : mouvement ralenti, aiguilles en avance, rouage accéléré
  // la masse oscillante : un pendule. La pesanteur l'attire vers le bas de l'écran, la montre qui tourne et la souris la lancent
  const rot = { a: .6, v: 0, q: new THREE.Quaternion(), p: new THREE.Quaternion(), pret: false, elan: 0 }, dir = V(0, 0, 0), axe = V(0, 0, 0); let minute = -1;
  function balance(ds) {
    if (ds <= 0) return; // roule, vire : ce que la montre vient de tourner, dans son propre repère
    pieces.rotor.updateWorldMatrix(true, false); pieces.rotor.matrixWorld.decompose(dir, rot.q, axe); if (!rot.pret) { rot.p.copy(rot.q); rot.pret = true; }
    const d = rot.p.invert().multiply(rot.q), s = 2 * Math.sign(d.w || 1), roule = clamp(d.z * s, -.6, .6), vire = clamp(d.y * s, -.3, .3); rot.p.copy(rot.q); dir.set(0, -1, 0).applyQuaternion(rot.q.clone().invert()); const g = Math.hypot(dir.x, dir.y), bas = Math.atan2(dir.y, dir.x); // où est le bas, vu de la montre
    rot.a -= roule * .9; rot.v = clamp(rot.v + vire * 7 + rot.elan, -14, 14); rot.elan = 0; const n = Math.max(1, Math.ceil(ds / .008)), h = ds / n; for (let i = 0; i < n; i++) { rot.v += -26 * g * Math.sin(rot.a - bas) * h; rot.v *= Math.exp(-.85 * h); rot.a += rot.v * h; } mvt.tourne.rotor.rotation.z = rot.a;
  }
  const peints = new Set(); G.traverse(o => { const q = o.material; if (q?.isMeshStandardMaterial && !peints.has(q)) { peints.add(q); q.userData.dose = q.envMapIntensity; } }); const phos = lume(), W = m.vagues, origine = ORIGINE(f); for (const k in W) W[k].pose(origine[k]); let ciel = null;
  return { groupe: G, pieces, mouvement: mvt, fiche: f, regle, pousse(k) { rot.elan += k; }, lume: phos, lueur: m.lueur, gemme: m.eclat.value, origine, jeu: vie?.jeu,
    get tenue() { return { metal: W.metal.voulu, pierres: W.pierres.voulu, aiguilles: W.aiguilles.voulu, cadran: W.cadran.voulu }; }, get change() { return Object.values(W).some(q => q.k < 1); },
    // un nouvel habit ; direct : sans la vague
    habille(quoi, id, direct = false) { if (direct) { W[quoi].pose(id); m.vire(); } else W[quoi].lance(id); },
    // sa lumière : le ciel que reflètent ses métaux et ses pierres, son dosage, le sens où il est tourné ; noir : de 0, plein jour, à 1, nuit noire
    eclaire({ env, ciel: c, force, fond }, k, tour, noir) {
      if (ciel !== env) { ciel = env; for (const q of peints) q.envMap = env; m.lum.ciel.value = c; }
      for (const q of peints) { q.envMapIntensity = q.userData.dose * k * (1 - (q.userData.sombre ?? 0) * noir); q.envMapRotation.y = tour; } m.lum.force.value = force * k; m.lum.fond.value = fond; m.lum.verre.value = k * (1 - .75 * noir); m.lum.eclats.value = k;
      const n = noir * noir * phos.charge; m.lume.emissiveIntensity = .03 + 1.25 * n; U.lueur?.value.copy(f.lume?.pierres ? m.eclat.value : m.lueur).multiplyScalar(n); if (f.lume?.pierres) U.lueur?.value.multiply(m.eclat.value); // des pierres qui rougeoient gardent leur propre couleur
      m.flocon.emissiveIntensity = .62 * n; m.rubis.emissiveIntensity = .8 - .55 * noir;
    },
    // la fiche peut renommer une pièce, un mouvement aussi : [nom, rayon, centre] ; null : on ne la nomme pas
    noms: NOMS.map(q => [q, f.noms?.[q[1]] ?? mvt.noms?.[q[1]]]).filter(([[, k], n]) => pieces[k] && n !== null).map(([[nom, k, c, r], n]) => [n?.[0] ?? nom, k, n?.[2] ?? c, n?.[1] ?? r]).map(([nom, k, [x, y, z], r]) => ({ nom, cle: k, piece: pieces[k], x, y, z, r, loin: Math.max(2.75, r + .5) })),
    // chaque pièce à sa place le long de l'axe ; ote : de 0 à 1, le bracelet s'en va ; tire : le couvercle du barillet glisse de côté pour laisser voir le ressort
    dispose(noms, z, ote, tire) {
      noms.forEach((k, i) => { if (pieces[k]) pieces[k].position.z = z(i); }); if (!f.boitier.glace) pieces.fond.position.y = -2.4 * Math.max(0, -pieces.fond.position.z - 2.5); /* un fond plein s'écarte vers le bas : il ne doit pas cacher le dos du mouvement */ const q = k => pieces[k].position.z, g = tire * tire * (3 - 2 * tire); pieces.couvercle.position.set(g * 1.75, g * 2.1, q('couvercle') + .012 * Math.min(1, tire * 12)); pieces.couvercle.visible = tire < .98;
      U.oa.value = 1 - Math.min(1, (q('heures') - q('cadran')) * 2.6); U.ol.value = 1 - .75 * Math.min(1, (q('lunette') - q('cadran')) * 1.4); V3.uniforms.force.value = .55 * Math.min(1, (q('verre') - q('lunette')) * 1.5); ouverte = 0;
      const b = Math.pow(clamp(ote / .62), 2.2) * 14; haut.position.y = b; bas.position.y = -b; haut.visible = bas.visible = ote < .62;
    },
    // la montre s'entrouvre sans quitter son bracelet : mêmes pièces, même ordre, plus serrées
    ouvre(o) { if (o !== ouverte) { ecarte(o, .22, .37); ouverte = o; } },
    // fermée sur un fond plein, elle cache son mécanisme : inutile de le dessiner
    cache: k => close && k in mvt.pieces,
    anime(t) {
      const clos = !f.boitier.glace && toutes.every(p => Math.abs(p.position.z) < 1e-4); if (clos) for (const p of dedans) p.visible = false; else if (close) for (const p of dedans) p.visible = true; close = clos;
      const M = (t.jour + regle.avance) / 3600 * TAU, H = M / 12; ai.mn.rotation.z = -M; ai.h.rotation.z = -H; U.am.value = M % TAU; U.ah.value = H % TAU; mvt.anime(t.scene - regle.retard, M, regle.plus);
      if (ai.s) { const n = f.mouvement.cadence ?? 8, b = t.jour * n, S = (Math.floor(b) + Math.min(1, (b % 1) * (n > 1 ? 3.5 : 9))) / (60 * n) * TAU; ai.s.rotation.z = -S; U.as.value = S % TAU; } // la trotteuse avance d'un petit pas par alternance
      vie?.anime(t);
      if (date && Math.floor(t.jour / 60) !== minute) { minute = Math.floor(t.jour / 60); date(new Date().getDate()); }
      if (pieces.rotor) balance(t.ds);
      if (pieces.fond.userData.metal) for (const [ids, o] of pieces.fond.userData.metal) o.visible = ids.includes(W.metal.voulu); // une gravure qui nomme le métal ne reste que s'il est vrai
      if (Object.values(W).some(q => q.k < 1)) { G.updateWorldMatrix(true, false); m.vers.value.copy(G.matrixWorld).invert(); for (const k in W) W[k].anime(t.ds); m.vire(); }
    } };
}
