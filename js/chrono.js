// Les chronographes : une boîte ronde dont les cornes prolongent la courbe, deux poussoirs, trois compteurs creusés dans le cadran, et ce qui les fait courir.
// Toutes les mesures viennent de la fiche de la montre. La boîte nue vient de ronde.js.
import * as THREE from 'three';
import { Kit, biseau, tour, plaque, extrude, creased, lathe, mat, repere, rounded, pol, lerp, clamp, ecrit, rectangle, TAU } from './outils.js';
import { cercle, carcasse, epouse, faces, quantieme, barre } from './ronde.js';
import { embleme, filets, cintre } from './logos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), DEG = Math.PI / 180, X = V(1, 0, 0), fin = n => r => cercle(r, n);
// la carte d'un cadran se lit vue de face : ses anneaux prennent le même dessin que son centre
const aplat = g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getY(i)); return g; };
// un anneau très fin : calculé douze fois plus grand, sinon ses arêtes se confondent et le reflet se tord comme une corde
const menu = (profil, n = 200, lisse = .5) => tour(fin(n), profil.map(p => p.map(v => v * 12)), { lisse }).scale(1 / 12, 1 / 12, 1 / 12);
// les sillons des compteurs, un tous les dixièmes de millimètre : une carte partagée, qui s'efface d'elle-même de loin
let SILLONS = null; const sillons = () => { if (SILLONS) return SILLONS; const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), k = n / 1.1; x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.lineWidth = .0044 * k; x.strokeStyle = 'rgba(0,0,0,.62)'; for (let r = .03; r < .54; r += .0104) { x.beginPath(); x.arc(n / 2, n / 2, r * k, 0, TAU); x.stroke(); } const t = SILLONS = new THREE.CanvasTexture(c); t.repeat.set(1 / 1.1, 1 / 1.1); t.offset.set(.5, .5); t.anisotropy = 8; return t; };
// un trait posé sur une pente, du rayon a au rayon b ; za, zb : ses hauteurs ; w : sa demi-largeur ; il monte un peu au-dessus d'elle
function trait([a, za], [b, zb], w, d, e = .0014) { const l = Math.hypot(b - a, zb - za), n = [-(zb - za) / l * e, (b - a) / l * e], g = new THREE.BufferGeometry(), P = [[a, -w, za], [b, -w, zb], [b, w, zb], [a, w, za]].map(([r, t, z]) => { const [c, s] = pol(1, d), q = r + n[0]; return [c * q - s * t, s * q + c * t, z + n[1]]; }); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => P[i]), 3)); g.computeVertexNormals(); return g; }

/* ---------- lunette : un cône poli comme un miroir ; dessous, le rehaut brossé et ses soixante repères ---------- */
export function lunette(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), { dedans: a, levre: l, dehors: b, bas, bord, haut: h, rehaut: [R0, R1] } = f.lunette;
  K.add(metal, menu(biseau([[a, bas], [a, h - .010], [a + .008, h], [l - .004, h]], .003), 256)); K.add(m.fente, menu([[l - .004, h], [l, h - .008], [l + .004, h - .004]], 256)); // le filet sombre qui cerne la glace
  K.add(metal, menu(biseau([[l + .004, h - .004], [l + .020, h - .014], [lerp(l, b, .55), lerp(h, bord, .50) + .012], [b - .004, bord], [b, bord - .014], [b, bas], [a, bas]], .006), 256, .45));
  K.add(m.fente, tour(cercle, [[b - .022, bas], [b - .022, f.boitier.haut - .012]])); // l'ombre du joint, entre la lunette et la boîte
  K.add(m.plaquette, tour(fin(200), [R0, R1], { lisse: .3 })); K.add(metal, menu([R1, [a + .004, R1[1] + .004], [a + .004, h - .02]])); const pente = k => [lerp(R0[0], R1[0], k), lerp(R0[1], R1[1], k)]; for (let i = 0; i < 60; i++) K.add(metal, trait(pente(.02), pente(.98), .0150, 90 - i * 6));
  G.add(K.build()); G.userData.pierres = [15, 62, 118, 165, 205, 248, 292, 340].map(d => { const [x, y] = pol(b - .03, d); return repere(V(-y, x, 0).normalize(), V(x, y, 0).normalize().multiplyScalar(-.6).add(V(0, 0, .8)), V(x, y, 0).normalize().multiplyScalar(.6).add(V(0, 0, .8)).normalize(), V(x, y, bord + .03)); }); return G;
}
export const vitre = f => () => cercle(f.lunette.verre.a);
// une glace plate, qui dépasse un peu de la lunette : [ce qu'on voit, sa tranche]
export function glace(f) { const { a, z } = f.lunette.verre; return [[plaque(fin(200)(a - .026), z), tour(fin(200), [[a - .026, z], [a, z - .024]], { lisse: .2 })], lathe([[a - .060, z], [a - .026, z], [a, z - .024], [a, z - .10], [a - .060, z - .10]], 160)]; }

/* ---------- boîtier : dessus et flancs brossés, un filet poli entre les deux, la couronne et ses deux poussoirs ---------- */
export function boitier(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), B = f.boitier, { eclats } = carcasse(K, f, m, metal, { libre: true, brosse: m.satineLong, arete: B.arete }), poussoirs = [];
  // la couronne : des dents rondes, un plateau, et le T de la maison en relief
  { const c = B.couronne, r = c.r, k = new Kit(), q = []; for (let i = 0; i < c.dents * 8; i++) q.push(pol(r * (.955 + .045 * Math.pow(Math.abs(Math.cos(i / 8 * Math.PI)), .6)), i * 45 / c.dents)); const C = new THREE.Group();
    k.add(m.satineDouce, lathe([[r * .72, .06], [r * .72, -.10]], 48)); k.add(metal, extrude(rounded(q, 0), .010, c.long - .010, .016, { smoothAngle: .5, seg: 2 })); k.add(metal, lathe([[r * .90, c.long - .004], [r * .915, c.long + .026], [r * .895, c.long + .036]], 96)); k.add(m.satineTour, tour(fin(96), [[.004, c.long + .036], [r * .895, c.long + .036]]));
    ecrit(k, metal, embleme(c.logo, r * .84), mat(0, 0, c.long + .034), .030, .006); C.add(k.build()); C.applyMatrix4(new THREE.Matrix4().makeRotationZ(c.angle * DEG).multiply(mat(c.x, 0, c.z, 0, Math.PI / 2, 0)).multiply(mat(0, 0, 0, 0, 0, Math.PI / 2))); G.add(C); } // la barre du T regarde le cadran
  // les poussoirs : ils s'enfoncent pour de vrai
  for (const d of B.poussoirs.angles) { const P = B.poussoirs, k = new Kit(), o = new THREE.Group(), r = P.r, t = new THREE.Group(); k.add(metal, lathe([[0, P.long], [r - .030, P.long], [r - .008, P.long - .008], [r, P.long - .028], [r, .055], [r - .016, .040], [r - .06, .034]], 96)); k.add(m.satineDouce, lathe([[r * .62, .05], [r * .62, -.16]], 48)); t.add(k.build()); o.add(t); o.applyMatrix4(new THREE.Matrix4().makeRotationZ(d * DEG).multiply(mat(P.x, 0, P.z, 0, Math.PI / 2, 0))); G.add(o); poussoirs.push(t); }
  G.add(K.build()); Object.assign(G.userData, { pierres: eclats, poussoirs }); return G;
}

/* ---------- fond : un disque brossé en rond, et les textes gravés sur la pente qui l'entoure ---------- */
export function fond(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), B = f.boitier, { a, plateau: p, z, bord, ecrits } = B.fond, k0 = (bord - z) / (a - p), dos = mat(0, 0, z, 0, Math.PI, 0), selon = [];
  K.add(metal, tour(fin(200), biseau([[a - .045, B.dessous + .02], [a - .040, bord + .012], [a - .004, bord + .010], [a, bord]], .003), { lisse: .3 })); K.add(m.satineTour, tour(fin(200), [[a, bord], [p + .004, z + .003]], { lisse: .3 })); K.add(metal, tour(fin(200), [[p + .004, z + .003], [p - .010, z]])); K.add(m.satineTour, tour(fin(200), [[p - .010, z], [.004, z]])); /* brossé en rond : les rayures suivent la forme, sans carte */ K.add(m.satineDouce, plaque(cercle(a - .05), z + .12, false)); K.add(m.satineDouce, tour(cercle, [[a - .05, z + .12], [a - .05, B.dessous + .02], [a - .045, B.dessous + .02]]));
  const pente = (x, y) => -k0 * Math.max(0, Math.hypot(x, y) - p) + .0022;
  for (const { mot, logo, haut, large, gras, arc, rayon, dehors, metal: ids } of ecrits) {
    const k = ids ? new Kit() : K, F = cintre(logo ? embleme(logo, large) : filets(mot, haut, { gras, large }), rayon, arc, dehors), v = q => q.map(c => new THREE.Vector2(...c));
    for (const { pts, trous } of F) { const s = new THREE.Shape(v(pts)); for (const t of trous) s.holes.push(new THREE.Path(v(t))); k.add(m.creux, epouse(extrude(s, 0, .005, .001, { smoothAngle: .3, curve: 1 }), pente), dos); } if (ids) { const o = k.build(); G.add(o); selon.push([ids, o]); }
  }
  G.add(K.build()); if (selon.length) G.userData.metal = selon; return G;
}

/* ---------- cadran : un soleil brossé, un anneau pour les minutes, trois compteurs creusés ---------- */
const VOILE = { // ombres douces : le bord, les index, les compteurs, la date, les aiguilles ; et la nuit, la lueur des aiguilles sur le cadran
  vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float A,ah,am,as,oa,ol; uniform vec2 lh,lm,W; uniform vec3 C[3],ac; uniform vec4 I,D,F; uniform vec3 lueur; varying vec2 p;
    float bloc(vec2 q,vec2 h){ q=abs(q)-h; return length(max(q,0.))+min(max(q.x,q.y),0.); }
    float sg(vec2 q,float a,float t,float l){ vec2 u=vec2(sin(a),cos(a)); float k=clamp(dot(q,u),-t,l); return length(q-u*k); }
    void main(){ float o=ol*(.56*exp(-max(0.,A-length(p+vec2(.025,.085)))/.075)+.26*exp(-max(0.,A-length(p))/.045));
      vec2 q=p-vec2(-.012,-.026); float a=atan(q.x,q.y), k=floor(a/.5235988+.5), t=a-k*.5235988, L=length(q), n=abs(k), i=n>5.5?I.z:abs(n-2.)<.5?I.y:I.x;
      o=max(o,.52*(1.-smoothstep(0.,.036,bloc(vec2(L*sin(t),L*cos(t)-(i+I.w)*.5),vec2(n<.5?W.y:W.x,(I.w-i)*.5)))));
      vec2 d=p-D.xy; float b=bloc(vec2(d.x-d.y,d.x+d.y)*.7071068,D.zw); if(b<.004) o=.55*exp(-pow((b+.022)/.018,2.))+.10;
      for(int j=0;j<3;j++){ vec2 c=p-C[j].xy; float r=C[j].z, l=length(c); if(l<r){ o=max(o*.6,.62*exp(-max(0.,r-length(c+vec2(.010,.030)))/.030)+.22*exp(-(r-l)/.016)); } o=max(o,oa*.55*(1.-smoothstep(.006,.034,sg(c-vec2(-.010,-.020),ac[j],.03,.40)))); }
      o=max(o,oa*.62*(1.-smoothstep(lh.y*.5,lh.y*2.1,sg(p-vec2(-.020,-.042),ah,.24,lh.x)))); o=max(o,oa*.56*(1.-smoothstep(lm.y*.4,lm.y*2.3,sg(p-vec2(-.030,-.062),am,.24,lm.x)))); o=max(o,oa*.34*(1.-smoothstep(.004,.032,sg(p-vec2(-.040,-.080),as,.46,1.52)))); o=max(o,oa*.6*smoothstep(.17,.09,length(p-vec2(-.022,-.045))));
      o=clamp(o,0.,.9); float v=max(lueur.r,max(lueur.g,lueur.b)); if(v<.002){ gl_FragColor=vec4(0.,0.,0.,o); return; }
      float g=oa*(.34*exp(-sg(p,ah,-F.x,F.y)/.095)+.30*exp(-sg(p,am,-F.z,F.w)/.085)); vec3 c=lueur*g; o=max(o,min(1.,g*v)); gl_FragColor=vec4(c/max(o,.001),o); }`,
};
export function cadran(f, m, metal) {
  const G = new THREE.Group(), C = f.cadran, K = new Kit(), [z0, z1] = C.z, R = C.r, D = C.date, I = C.index, P = C.piste, axe = cercle(.064, 40), biais = Math.atan2(D.y, D.x), eclats = [], tourne = q => q.map(([x, y]) => [D.x + x * Math.cos(biais) - y * Math.sin(biais), D.y + x * Math.sin(biais) + y * Math.cos(biais)]), [bl, bh] = D.biseau, guichet = u => tourne(rectangle(0, 0, D.large - u * bl, D.haut - u * bh, .012 - u * .006)); m.compteur.aoMap = sillons(); // guichet : 0, au bord du biseau ; 1, en bas
  const trous = C.compteurs.map(({ x, y, r }) => cercle(r - .010, 128).map(([u, v]) => [u + x, v + y]));
  K.add(m.soleil, plaque(fin(200)(P[0]), z1, false, [guichet(0), axe, ...trous])); K.add(m.piste, aplat(tour(fin(200), [[P[0], z1 - .006], [P[1], z1 - .0015], [R, z1 - .0015]], { lisse: .2 }))); K.add(m.soleil, tour(fin(200), [[P[0], z1], [P[0], z1 - .006]])); K.add(m.satineDouce, plaque(cercle(R), z0, true, [axe])); K.add(m.satineDouce, tour(cercle, [[R, z1 - .0015], [R, z0]]));
  // la minuterie, imprimée ; elle s'interrompt en bas pour SWISS MADE
  for (let i = 0; i < 60; i++) if (i % 5 && !C.minutes.sauf.includes(i)) K.add(m.encre, plaque([[.011, C.minutes.a], [.011, C.minutes.b], [-.011, C.minutes.b], [-.011, C.minutes.a]], z1 + .0004), mat(0, 0, 0, 0, 0, -i * 6 * DEG));
  // les index : des barres d'acier facettées, deux à midi, trois plus courtes au-dessus et au-dessous des compteurs
  for (let h = 1; h <= 12; h++) { const a = h === 6 ? I.six : h === 2 || h === 10 ? I.court : I.a, l = (I.b - a) / 2, rc = (I.b + a) / 2, d = 90 - h * 30, [ux, uy] = pol(1, d); for (const s of h === 12 ? [-I.jumelles, I.jumelles] : [0]) { const M = mat(ux * rc + uy * s, uy * rc - ux * s, 0, 0, 0, (d - 90) * DEG), w = I.large; barre(K, m.facette, metal, [[w, -l], [w, l], [-w, l], [-w, -l]], z1 - .004, I.haut, w * .62, M); for (const [k, i] of [[-.6, .5], [.7, -.5]]) eclats.push(M.clone().multiply(mat(0, l * k, z1 + I.haut, 0, i, 0))); } }
  // les compteurs : un fond brossé en rond, plus bas que le cadran, cerné d'un anneau poli
  for (const { x, y, r, anneau: e, traits, nombres } of C.compteurs) {
    const M = mat(x, y, 0), zf = z1 - C.creux; K.add(m.compteur, plaque(cercle(r - e + .002, 128), zf), M); K.add(m.filet, menu([[r - e, zf], [r - e, z1 + .003], [r - e * .82, z1 + .0072], [r - e * .5, z1 + .009], [r - e * .18, z1 + .0072], [r, z1 + .003], [r, z1 - .002]], 160, .9), M);
    for (const [n, a, b, w, saut] of traits) for (let i = 0; i < n; i++) if (!saut || i % saut) K.add(m.encreFine, plaque([[w, a], [w, b], [-w, b], [-w, a]], zf + .0012), M.clone().multiply(mat(0, 0, 0, 0, 0, -i * TAU / n)));
    for (const [mot, part, q] of nombres) { const [u, v] = pol(q, 90 - part * 360); ecrit(K, m.encreFine, filets(mot, C.chiffres, { gras: 12, jeu: 20 }), mat(x + u, y + v, zf + .0006), .0016, 0); }
  }
  for (const { mot, logo, x = 0, y = 0, haut, large, gras = 14, serre, arc, rayon } of C.ecrits) { const F = logo ? embleme(logo, large) : filets(mot, haut, { gras, large, serre }); ecrit(K, m.encre, arc ? cintre(F, rayon, arc) : F, mat(x, y, z1 + .0002), .0022, 0); }
  // la date, tournée vers le centre : un biseau couleur du cadran descend vers le disque blanc
  K.add(m.soleil, aplat(tour(guichet, [[1, z1 - .018], [0, z1]], { lisse: .3 }))); G.add(K.build());
  const [disque, date] = quantieme((D.haut - bh) * 3.06, (D.haut - bh) * 2.04); disque.position.set(D.x, D.y, z1 - .019); disque.rotation.z = biais; G.add(disque);
  const A = f.aiguilles, u = (x, y) => ({ value: new THREE.Vector2(x, y) }), voile = new THREE.Mesh(new THREE.CircleGeometry(R - .005, 96), new THREE.ShaderMaterial({ ...VOILE, transparent: true, depthWrite: false, uniforms: {
    A: { value: f.lunette.rehaut[0][0] }, W: u(I.large, I.jumelles + I.large), I: { value: new THREE.Vector4(I.a, I.court, I.six, I.b) }, D: { value: new THREE.Vector4(D.x, D.y, D.large, D.haut) }, C: { value: C.compteurs.map(c => V(c.x, c.y, c.r - c.anneau)) }, ac: { value: V(0, 0, 0) }, ah: { value: 0 }, am: { value: 0 }, as: { value: 0 }, oa: { value: 1 }, ol: { value: 1 },
    lh: u(A.heures.profil.at(-1)[0] * .97, .062), lm: u(A.minutes.profil.at(-1)[0] * .97, .058), F: { value: new THREE.Vector4(...A.heures.lume.slice(0, 2), ...A.minutes.lume.slice(0, 2)) }, lueur: { value: new THREE.Color(0) } } }));
  voile.position.z = z1 + .0012; voile.renderOrder = 1; G.add(voile); Object.assign(G.userData, { voile: voile.material.uniforms, date, pierres: eclats }); return G;
}

/* ---------- aiguilles : deux glaives fendus de noir, garnis de lume ; la grande aiguille du chronographe ; une petite par compteur ---------- */
export function aiguilles(f, m) {
  const A = f.aiguilles, H = new THREE.Group(), N = new THREE.Group(), rang = (w, a, b) => [[w, a], [w, b], [-w, b], [-w, a]];
  const un = ({ profil, z, haut: h, lume: [a, b, w], fente: [c, e] }, r) => { const k = new Kit(), q = [...profil.map(([y, l]) => [l, y]), ...[...profil].reverse().map(([y, l]) => [-l, y])]; barre(k, m.aiguilleMate, m.aiguille, q, z, h, .012); k.add(m.gorge, plaque(rounded(rang(e, c, b + .012), .006).getPoints(3).map(p => [p.x, p.y]), z + h + .0008)); k.add(m.lume, extrude(rounded(rang(w, a, b), .004), z + h - .004, .0085, .002)); k.add(m.aiguille, lathe([[0, z + h + .008], [r - .008, z + h + .008], [r, z + h], [r, z]], 48)); return k.build(); };
  const h = un(A.heures, .088), mn = un(A.minutes, .078), T = A.centrale, z = T.z;
  // deux versions de la même : elle bleuit sur le cadran blanc, comme sur la vraie
  const s = new THREE.Group(), versions = [m.aiguille, m.bleui].map(M => { const k = new Kit(), [w0, w1] = T.large; k.add(M, extrude(rounded([[w0, 0], [w1, T.long], [-w1, T.long], [-w0, 0]], .0005), z, .010, .002)); k.add(M, extrude(rounded(rang(T.masse[1], -T.masse[0], 0), .006), z, .012, .003)); k.add(M, lathe([[.016, z + .022], [T.moyeu - .008, z + .022], [T.moyeu, z + .014], [T.moyeu, z - .014]], 56)); k.add(m.acierFin, lathe([[0, z + .024], [.010, z + .024], [.016, z + .018]], 32)); const o = k.build(); s.add(o); return o; });
  H.add(h); N.add(mn, s);
  const petites = f.cadran.compteurs.map(({ x, y }) => { const k = new Kit(), P = A.petites, z = P.z; k.add(m.aiguille, extrude(rounded([[P.large[0], -.02], [P.large[1], P.long - .03], [0, P.long], [-P.large[1], P.long - .03], [-P.large[0], -.02]], .001), z, .009, .002)); k.add(m.aiguille, lathe([[.018, z + .016], [P.moyeu - .006, z + .016], [P.moyeu, z + .010], [P.moyeu, z - .010]], 48)); k.add(m.fente, lathe([[0, z + .013], [.018, z + .013]], 24)); const o = k.build(); o.position.set(x, y, 0); H.add(o); return o; });
  return { H, N, h, mn, centrale: s, versions, petites };
}

/* ---------- ce qui les fait courir ---------- */
// un pas franc par battement, avec un petit rebond ; x : où l'on en est dans ce battement, de 0 à 1
const saute = (x, vite = 11) => { const k = x * vite; return k < 1 ? k * k * (3 - 2 * k) : 1 + .09 * Math.sin((k - 1) * 3.2) * Math.exp(-(k - 1) * 1.5); };
const LANCE = 'lance', ARRET = 'arret', ZERO = 'zero', CYCLE = [38.6, 64.3, 23.4, 51.7]; // ce que mesure le chronographe quand personne n'y touche, en secondes
// Tout suit le temps de la scène : figé, le chronographe s'arrête au milieu d'un pas. voile : les ombres du cadran ; couleur() : le cadran du moment
export function vie({ aiguilles: A, boitier, voile: U, couleur, plan }) {
  const E = { etat: LANCE, t: 12.3, depuis: 0, tour: 0, seul: true, coups: 0, presse: [0, 0], vol: 1, de: [0, 0, 0], vers: [0, 0, 0] }, ici = [0, 0, 0], P = boitier.userData.poussoirs, COURSE = .052;
  // où doivent être les trois aiguilles, en tours : la grande, les minutes, les dixièmes
  const but = () => { const t = E.t, court = E.etat === LANCE, s = Math.floor(t + 1e-6), d = Math.floor(t * 10 + 1e-6), M = Math.floor(t / 60); return [((s - 1) + (court ? saute(t - s) : 1)) / 60 * (s ? 1 : 0), ((M - 1) + (court ? saute((t % 60) / 1.2) : 1)) / 30 * (M ? 1 : 0), court && t >= 60 ? 0 : ((d - 1) + (court ? saute(t * 10 - d, 2.2) : 1)) / 10 * (d ? 1 : 0)]; }; // les dixièmes ne tournent que pendant la première minute ; à l'arrêt, l'aiguille se pose sur le bon
  const vole = () => { E.de = ici.map(v => v - Math.round(v)); E.vol = 0; }; // elles rentrent par le plus court
  function presse(i) {
    E.coups++; E.presse[i] = 1; if (i === 0) { if (E.etat === LANCE) { E.etat = ARRET; if (E.t >= 60) vole(); } else E.etat = LANCE; } else { if (E.etat === LANCE) return; E.etat = ZERO; E.t = 0; vole(); } E.depuis = 0;
  }
  // ce que le récit propose à cette étape
  const jeu = { plan, get lance() { return E.etat === LANCE; }, get nul() { return E.etat === ZERO; }, get temps() { return E.t; }, get coups() { return E.coups; }, depart() { E.seul = false; presse(0); }, zero() { E.seul = false; presse(1); }, rends() { if (!E.seul) { E.seul = true; E.depuis = 0; } } };
  function anime(t) {
    const ds = t.ds; E.depuis += ds; if (E.etat === LANCE) E.t += ds; if (E.t >= 1800) E.t -= 1800;
    if (E.seul) { if (E.etat === LANCE && E.t > CYCLE[E.tour % CYCLE.length]) { E.tour++; presse(0); } else if (E.etat === ARRET && E.depuis > 5) presse(1); else if (E.etat === ZERO && E.depuis > 2.6) presse(0); }
    for (const i of [0, 1]) { E.presse[i] = Math.max(0, E.presse[i] - ds / .32); const k = E.presse[i]; P[i].position.z = -COURSE * (k > .75 ? (1 - k) * 4 : k > .45 ? 1 : (k / .45) ** 2 * (3 - 2 * k / .45)); }
    const b = but(); if (E.vol < 1) { E.vol = Math.min(1, E.vol + ds / .42); const k = 1 - (1 - E.vol) ** 3; for (let i = 0; i < 3; i++) { const v = b[i] - Math.round(b[i] - E.de[i]); ici[i] = lerp(E.de[i], v, k); } } else for (let i = 0; i < 3; i++) ici[i] = b[i];
    const j = t.jour, s = (Math.floor(j) - 1 + saute(j % 1)) / 60, [g, mn, dix] = ici.map(v => v * TAU), pet = (s % 1) * TAU; A.centrale.rotation.z = -g; A.petites[0].rotation.z = -mn; A.petites[1].rotation.z = -dix; A.petites[2].rotation.z = -pet; U.as.value = g; U.ac.value.set(mn, dix, pet);
    const bleue = couleur() === 'ivoire'; A.versions[0].visible = !bleue; A.versions[1].visible = bleue;
  }
  return { jeu, anime };
}

/* ---------- bracelet d'acier : deux rangs brossés, un cœur poli fait d'une barre large et d'une étroite ---------- */
export function bracelet(f, m, metal) {
  const B = f.bracelet, kits = [new Kit(), new Kit()], { dessus } = faces(f.boitier), J = f.forme.ronde.gorge + .006, c = B.coeur / 2, corne = f.forme.ronde.corne - .010, bout = B.about.fin, pente = (x, y) => dessus(B.about.suit, y) - B.about.sous - .7 * Math.max(0, y - bout + .06) ** 1.6;
  const arrondi = (x0, x1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n); return [x, Math.sqrt(J * J - x * x), 0]; });
  for (const [i, K] of kits.entries()) {
    // la pièce d'about : deux joues brossées, une plaque polie entre elles
    const M = i ? mat(0, 0, 0, 0, 0, Math.PI) : null, bouts = (x, y1, n = 12) => Array.from({ length: n }, (_, j) => lerp(Math.sqrt(J * J - x * x), y1, (j + 1) / (n + 1))), joue = [...bouts(corne, bout).map(y => [corne, y, 0]), [corne, bout, .02], [c + .008, bout, .02], ...bouts(c + .008, bout).reverse().map(y => [c + .008, y, 0]), ...arrondi(c + .008, corne)];
    for (const s of [1, -1]) K.plate(m.satineLong, metal, epouse(extrude(rounded(s > 0 ? joue : joue.map(([x, y, r]) => [-x, y, r]).reverse(), 0), -.17, .17, .010, { smoothAngle: .4 }), pente), M);
    const plaqueC = [...bouts(c, bout - .01).map(y => [c, y, 0]), [c, bout - .01, .02], [-c, bout - .01, .02], ...bouts(c, bout - .01).reverse().map(y => [-c, y, 0]), ...arrondi(-c, c, 24)]; K.add(metal, epouse(extrude(rounded(plaqueC, 0), -.17, .176, .014, { smoothAngle: .5, seg: 3 }), pente), M);
  }
  // un maillon vu de côté : un dessus à peine bombé, des bouts arrondis
  const barreau = (h, haut, bas, w, b, bombe = .006, n = 10) => { const r = Math.min(.034, h * .5), q = [[-h, bas + .02], [-h + .02, bas], [h - .02, bas], [h, bas + .02]]; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; q.push([h - r + r * Math.cos(a), haut - r - bombe + r * Math.sin(a)]); } for (let i = 1; i < n; i++) { const t = 1 - 2 * i / n; q.push([(h - r) * t, haut - bombe * t * t]); } for (let i = 5; i >= 0; i--) { const a = i / 5 * Math.PI / 2; q.push([-h + r - r * Math.cos(a), haut - r - bombe + r * Math.sin(a)]); } return extrude(new THREE.Shape(q.map(p => new THREE.Vector2(...p))), -w / 2, w, b, { smoothAngle: .55, seg: 2 }); };
  const demi = B.trace.map(([y, z]) => V(0, y, z)), boucle = new THREE.CatmullRomCurve3([...demi, ...demi.slice(0, -1).reverse().map(p => V(0, -p.y, p.z))], false, 'centripetal'); boucle.arcLengthDivisions = 600;
  const L = boucle.getLength(), n = 2 * Math.round(L / B.pas / 2), h = L / n / 2, larges = new Map(), geo = w => { const id = w.toFixed(3); if (!larges.has(id)) larges.set(id, barreau(h - .006, .112, -.105, w, .012)); return larges.get(id); }, [b0, b1] = B.barres, grande = barreau(b0, .120, -.08, 2 * c, .014, .012), petite = barreau(b1, .112, -.08, 2 * c, .012, .010);
  const pose = (u, x = 0, z = 0) => { const t = clamp(u), Y = boucle.getTangentAt(t), N = X.clone().cross(Y); return repere(Y, N, X, boucle.getPointAt(t).addScaledVector(X, x).addScaledVector(N, z)); }, jeu = (2 * h - 2 * b0 - 2 * b1) / 2;
  for (let i = 0; i < n; i++) {
    const K = kits[i < n / 2 ? 0 : 1], u = (i + .5) / n, rang = Math.min(i, n - 1 - i), W = lerp(...B.large, Math.pow(rang / (n / 2 - 1), .85)), w = W - c - .008, s = i < n / 2 ? 1 : -1; for (const t of [1, -1]) K.plate(metal, m.satineLarge, geo(w), pose(u, t * (W - w / 2)));
    // du boîtier vers le fermoir : la barre étroite, puis la large
    K.add(metal, petite, pose(u + s * (-h + jeu / 2 + b1) / L)); K.add(metal, grande, pose(u + s * (h - jeu / 2 - b0) / L)); K.add(m.acierSombre, new THREE.BoxGeometry(2 * h, .09, 2 * c), pose(u, 0, -.02));
  }
  return kits.map(K => { const G = new THREE.Group(); G.add(K.build()); return G; });
}
