// Les montres rondes à cornes fondues dans la boîte : lunette lisse, glace bombée, index en relief, couronne enfoncée, fond vissé à six encoches.
// Toutes les mesures viennent de la fiche de la montre. Pas de pierres ici : tout se joue entre le poli et le brossé.
import * as THREE from 'three';
import { Kit, decale, biseau, tour, plaque, extrude, creased, lathe, mat, repere, rounded, pol, lerp, clamp, ecrit, rectangle } from './outils.js';
import { embleme, filets, cintre } from './logos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), DEG = Math.PI / 180, X = V(1, 0, 0), Z = V(0, 0, 1);
export const cercle = (r, n = 144) => Array.from({ length: n }, (_, i) => pol(r, i * 360 / n));

/* ---------- la boîte : son contour, et ses deux faces courbes ---------- */
// une ligne brisée redécoupée en n pas égaux
export function pas(pts, n) { const l = [0]; for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); let k = 1; return Array.from({ length: n + 1 }, (_, i) => { const s = l.at(-1) * i / n; while (k < l.length - 1 && l[k] < s) k++; const t = (s - l[k - 1]) / (l[k] - l[k - 1] || 1); return [lerp(pts[k - 1][0], pts[k][0], t), lerp(pts[k - 1][1], pts[k][1], t)]; }); }
// flanc : du milieu de la carrure au bout de la corne ; corne : sa demi-largeur intérieure ; gorge : rayon de la boîte entre les cornes
function contour({ flanc, bout, corne, gorge }) {
  const [a, b] = flanc, q0 = new THREE.CatmullRomCurve3([[b[0], -b[1]], a, ...flanc.slice(1)].map(p => V(...p, 0)), false, 'centripetal').getSpacedPoints(90).map(p => [p.x, p.y]).filter(p => p[1] > .012), flancs = [a, ...q0, ...bout], n = flancs.length;
  const y0 = Math.sqrt(gorge * gorge - corne * corne), a0 = Math.atan2(y0, corne) / DEG, dedans = [[corne, bout.at(-1)[1]], ...Array.from({ length: 10 }, (_, i) => [corne, lerp(bout.at(-1)[1], y0, (i + 1) / 10)]), ...Array.from({ length: 12 }, (_, i) => pol(gorge, lerp(a0, 90, (i + 1) / 12)))], q = [...flancs, ...dedans], r = [...q].reverse();
  const tout = [...q, ...r.map(([x, y]) => [-x, y]), ...q.map(([x, y]) => [-x, -y]), ...r.map(([x, y]) => [x, -y])], loin = (p, o) => Math.hypot(p[0] - o[0], p[1] - o[1]) > 1e-5, net = tout.filter((p, i) => !i || loin(p, tout[i - 1]) && loin(p, tout[0])); return { pts: net, n };
}
// dessus et dessous de la boîte : les cornes plongent, et le dessus tombe un peu vers l'extérieur ; sous la lunette, la boîte reste droite
// rond : le dessus tombe tout autour, comme s'il était tourné, et les cornes en sont la suite ; plat : ce que le dessous remonte au plus
export const faces = ({ haut, bas, chute: c }, gorge = 0) => ({ dessus: (x, y) => Math.hypot(x, y) < gorge ? haut : haut - c.k * Math.max(0, (c.rond ? Math.hypot(x, y) : Math.abs(y)) - c.de) ** 2 - c.pente * Math.max(0, Math.hypot(x, y) - (c.rond ? c.de : 1.7)), dessous: (x, y) => bas - Math.min(c.plat ?? 9, c.sous * Math.max(0, Math.abs(y) - .9) ** 1.5) });
// pose une géométrie plate sur une surface z(x, y), en gardant ses arêtes
export function epouse(g, z) { const P = g.attributes.position, N = g.attributes.normal, e = .002; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), a = (z(x + e, y) - z(x - e, y)) / (2 * e), b = (z(x, y + e) - z(x, y - e)) / (2 * e), k = N.getZ(i), n = V(N.getX(i) - a * k, N.getY(i) - b * k, k).normalize(); P.setZ(i, P.getZ(i) + z(x, y)); N.setXYZ(i, n.x, n.y, n.z); } return g; }
// une bande tendue entre deux lignes, dans un quart de la boîte, puis répétée en miroir
export function bande(A, B, z, dessous = false) {
  const n = A.length - 1, m = 10, pos = [], P = (i, j) => [lerp(A[i][0], B[i][0], j / m), lerp(A[i][1], B[i][1], j / m)];
  for (const [s, t] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const T of [[P(i, j), P(i + 1, j), P(i + 1, j + 1)], [P(i, j), P(i + 1, j + 1), P(i, j + 1)]]) { const q = T.map(([x, y]) => [x * s, y * t]), a = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); if (Math.abs(a) < 1e-10) continue; if (a > 0 === dessous) q.reverse(); for (const [x, y] of q) pos.push(x, y, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 2 ? dessous ? -1 : 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 < 2), 2)); return epouse(g, z);
}
// un profil [rayon, z] balayé sur une part de cercle
function part(profil, a0, a1, n) { const pos = [], uv = [], S = (i, j) => { const a = lerp(a0, a1, j / n), [r, z] = profil[i]; pos.push(...pol(r, a), z); uv.push(a * DEG * r, i * .05); }; for (let i = 0; i + 1 < profil.length; i++) for (let j = 0; j < n; j++) for (const [k, l] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) S(k, l); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return creased(g, .4); }

/* ---------- lunette : un anneau brossé en rond, bordé de deux filets polis ---------- */
export function lunette(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), { dedans: a, dehors: b, bas, haut } = f.lunette, h = haut;
  K.add(metal, tour(cercle, biseau([[a, bas], [a, h - .020], [a + .016, h - .002], [a + .046, h]], .004))); K.add(m.satineTour, tour(r => cercle(r, 360), [[a + .046, h], [(a + b) / 2, h - .007], [b - .036, h - .026]], { lisse: .3 })); K.add(metal, tour(cercle, biseau([[b - .036, h - .026], [b - .008, h - .048], [b, h - .082], [b, bas], [a, bas]], .004)));
  K.add(metal, tour(cercle, biseau(f.lunette.rehaut, .004), { lisse: .25 })); // le rehaut, en marches : ses reflets font des cercles sous la glace
  G.add(K.build()); G.userData.pierres = [15, 62, 118, 165, 205, 248, 292, 340].map(d => { const [x, y] = pol(b - .012, d); return repere(V(-y, x, 0).normalize(), V(x, y, 0).normalize().multiplyScalar(-.6).add(V(0, 0, .8)), V(x, y, 0).normalize().multiplyScalar(.6).add(V(0, 0, .8)).normalize(), V(x, y, h - .04)); }); return G;
}
export const vitre = f => () => cercle(f.lunette.verre.a);
// la glace bombée : [ce qu'on voit, sa tranche]
export function glace(f) { const { a, z, sommet: s } = f.lunette.verre, H = s - z, q = [[0, 1], [.26, .985], [.52, .93], [.74, .84], [.90, .70], [.965, .56], [.992, .36], [1, 0]].map(([r, k]) => [r * a, z + H * k]); return [[lathe(q, 128)], lathe([[a * .955, z + H * .60], [a * .985, z + H * .44], [a, z + H * .2], [a, z - .05], [a * .955, z - .05]], 128)]; }

/* ---------- boîtier : dessus brossé, flancs polis en bombé ---------- */
// la boîte nue, sans sa couronne ; libre : la carrure se voit aussi entre les cornes, la lunette ne la couvre pas ; brosse : la finition du dessus ; arete : des flancs droits et brossés, séparés du dessus par un filet poli de cette largeur
export function carcasse(K, f, m, metal, { libre = false, brosse = m.satineLong, arete = 0 } = {}) {
  const B = f.boitier, F = f.forme.ronde, { pts, n } = contour(F), C = decale(pts), { dessus, dessous } = faces(B, libre ? 0 : F.gorge + .002), R = f.lunette.dehors - .05, puits = B.puits, z = (x, y, t) => lerp(dessous(x, y), dessus(x, y), t);
  // flancs : une arête vive en haut, un ventre poli, puis ils rentrent sous la boîte
  { const paroi = d => C(d).map((p, i) => { const [x, y] = pts[i]; return Math.abs(x) > F.corne + 1e-4 ? p : Math.abs(x) > F.corne - 1e-4 ? [Math.sign(x) * (F.corne - clamp(d, -.01, .004)), y] : [x, y]; }); // le ventre est au dehors ; entre les cornes, la paroi reste droite
    for (const [mur, profil] of arete ? [[metal, [[-arete, 1], [0, .945]]], [m.flanc ?? m.satineTour, [[0, .945], [.004, .55], [0, .10]]], [metal, [[0, .10], [-.022, 0]]]] : [[metal, [[-.010, 1], [0, .965], [.022, .84], [.038, .64], [.042, .46], [.034, .27], [.014, .10], [-.022, 0]]]]) { const g = tour(paroi, profil, { lisse: 0 }), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, z(P.getX(i), P.getY(i), P.getZ(i))); if (arete) for (let i = 0, u = g.attributes.uv; i < P.count; i++) u.setY(i, P.getZ(i)); /* le brossage file droit, même là où la corne s'amincit */ g.computeVertexNormals(); K.add(mur, creased(g, .42)); } }
  const bord = (d, r) => { const q = C(d), xc = F.corne - d, y = Math.sqrt(r * r - xc * xc), a = Math.atan2(y, xc) / DEG, u = q.slice(0, n); return [pas(u, 72), pas([...Array.from({ length: 40 }, (_, i) => pol(r, a * i / 39)), [xc, u.at(-1)[1]]], 72)]; };
  K.add(brosse, bande(...bord(-(arete || .010), R), dessus)); if (libre) { const cx = F.corne - 1e-4, q = Array.from({ length: 41 }, (_, i) => cx * (1 - i / 40)); K.add(brosse, bande(q.map(x => [x, Math.sqrt(F.gorge ** 2 - x * x)]), q.map(x => [x, Math.sqrt(R * R - x * x)]), dessus)); }
  K.add(m.satineTour, bande(...bord(-.022, 1.62), dessous, true));
  // sous la lunette, le siège de la glace ; au centre, le logement du mouvement ; derrière, l'anneau où le fond se visse
  const [rs, zs] = B.siege ?? [1.60, .11]; K.add(m.satineDouce, tour(cercle, [[puits, zs], [rs, zs], [rs, B.haut - .004], [f.lunette.dehors - .03, B.haut - .004]])); K.add(m.satineDouce, tour(cercle, [[puits + .012, B.dessous], [puits, B.dessous + .012], [puits, zs]])); K.add(m.satineTour, tour(cercle, [[1.67, B.bas - .002], [1.60, B.bas - .02], [puits + .012, B.dessous]]));
  // là où la lumière se prend sur les arêtes des cornes
  return { C, dessus, dessous, eclats: [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([s, t]) => [18, 46, 70].map(i => { const [x, y] = C(0)[i]; return repere(Z.clone().cross(V(x * s, y * t, 0)).normalize(), V(0, 0, -1), V(x * s, y * t, .5).normalize(), V(x * s, y * t, dessus(x, y))); })) };
}
export function boitier(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), B = f.boitier, { eclats } = carcasse(K, f, m, metal);
  // couronne cannelée, à demi enfoncée dans le flanc
  { const c = B.couronne, k = new Kit(), r = c.r, dents = 34, q = []; for (let i = 0; i < dents * 4; i++) q.push(pol([r * .94, r, r, r * .94][i % 4], (i + .5) * 90 / dents)); const C = new THREE.Group();
    k.add(metal, extrude(rounded(q, .002), 0, c.long, .012, { smoothAngle: .3 })); k.add(metal, lathe([[0, c.long + .016], [r * .5, c.long + .013], [r * .80, c.long + .004], [r * .88, c.long - .008]], 64)); k.add(m.fente, lathe([[r * .72, .03], [r * .72, -.10]], 40)); C.add(k.build()); C.applyMatrix4(new THREE.Matrix4().makeRotationZ(c.angle * DEG).multiply(mat(c.x, 0, c.z, 0, Math.PI / 2, 0))); G.add(C); }
  G.add(K.build()); G.userData.pierres = eclats; return G;
}

/* ---------- fond vissé : un plateau rond, une pente creusée de six encoches ---------- */
export function fond(f, m, metal) {
  const G = new THREE.Group(), K = new Kit(), B = f.boitier, F = B.fond, { a, plateau: p, z, encoches: E } = F, bord = z + .085, creux = bord + .004, demi = E.large / 2 / (a - .13) / DEG;
  K.add(m.satineTour, tour(cercle, biseau([[a, B.dessous + .01], [a, bord + .016], [a - .012, bord + .002], [a - .030, bord]], .003))); K.add(metal, tour(cercle, [[p + .012, z + .006], [p - .006, z]])); K.add(m.satineRond, plaque(cercle(p - .006), z, true)); K.add(m.satineDouce, plaque(cercle(a - .05), bord + .020, false)); K.add(m.satineDouce, tour(cercle, [[a - .05, bord + .02], [a - .05, B.dessous + .01], [a, B.dessous + .01]]));
  for (let i = 0; i < E.nombre; i++) {
    const c = 180 - (E.angle + i * 360 / E.nombre), d = c + demi, e = c + 360 / E.nombre - demi, r0 = p + .012, r1 = a - .030; K.add(metal, part([[r1, bord], [r0, z + .006]], d, e, 26)); K.add(m.satineTour, part([[r1, creux], [r0, creux]], c - demi, d, 6)); K.add(metal, part([[r0, creux], [r0, z + .006]], c - demi, d, 6));
    for (const [t, s] of [[c - demi, 1], [d, -1]]) { const q = [[r1, bord], [r0, z + .006], [r0, creux], [r1, creux]].map(([r, h]) => [...pol(r, t), h]), T = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.flatMap(j => q[j]), 3)); g.computeVertexNormals(); K.add(m.acierSombre, g); }
  }
  // les gravures, lues de dos. arc : l'angle du milieu du mot sur son cercle ; metal : la ligne ne vaut que pour ces métaux
  const dos = mat(0, 0, z + .0035, 0, Math.PI, 0), selon = [];
  for (const { mot, logo, x = 0, y = 0, haut, large, gras, arc, rayon, metal: ids } of F.ecrits) { const k = ids ? new Kit() : K, q = logo ? embleme(logo, large) : filets(mot, haut, { gras, large }); ecrit(k, m.creux, arc ? cintre(q, rayon, arc) : q, dos.clone().multiply(mat(x, y, 0)), .006, .0012); if (ids) { const o = k.build(); G.add(o); selon.push([ids, o]); } }
  G.add(K.build()); if (selon.length) G.userData.metal = selon; return G;
}

/* ---------- cadran : un soleil brossé, des index facettés, la date dans son cadre ---------- */
const VOILE = { // ombres douces : bord de lunette, index, cadre de la date, aiguilles ; et la nuit, la lueur du lume sur le cadran
  vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float A,ah,am,as,oa,ol; uniform vec2 lh,lm; uniform vec4 I,D,F; uniform float P; uniform vec3 lueur; varying vec2 p;
    float bloc(vec2 q,vec2 h){ q=abs(q)-h; return length(max(q,0.))+min(max(q.x,q.y),0.); }
    float sg(vec2 q,float a,float t,float l){ vec2 u=vec2(sin(a),cos(a)); float k=clamp(dot(q,u),-t,l); return length(q-u*k); }
    void main(){ float o=ol*(.52*exp(-max(0.,A-length(p+vec2(.02,.075)))/.07)+.24*exp(-max(0.,A-length(p))/.045));
      vec2 q=p-vec2(-.012,-.026); float a=atan(q.x,q.y), k=floor(a/.5235988+.5), t=a-k*.5235988, L=length(q); if(abs(k-3.)>.5) o=max(o,.50*(1.-smoothstep(0.,.034,bloc(vec2(L*sin(t),L*cos(t)-I.x),vec2(abs(k)<.5?I.w:I.z,I.y)))));
      o=max(o,.46*(1.-smoothstep(0.,.036,bloc(q-D.xy,D.zw))));
      o=max(o,oa*.66*(1.-smoothstep(lh.y*.5,lh.y*2.3,sg(p-vec2(-.020,-.040),ah,.24,lh.x)))); o=max(o,oa*.58*(1.-smoothstep(lm.y*.4,lm.y*2.6,sg(p-vec2(-.030,-.060),am,.24,lm.x)))); o=max(o,oa*.34*(1.-smoothstep(.004,.032,sg(p-vec2(-.038,-.075),as,.36,1.2)))); o=max(o,oa*.6*smoothstep(.15,.08,length(p-vec2(-.02,-.04))));
      o=clamp(o,0.,.9); float n=max(lueur.r,max(lueur.g,lueur.b)); if(n<.002){ gl_FragColor=vec4(0.,0.,0.,o); return; }
      a=atan(p.x,p.y); t=a-floor(a/.5235988+.5)*.5235988; L=length(p); float g=.34*exp(-length(vec2(L*sin(t),L*cos(t)-P))/.055)+oa*(.30*exp(-sg(p,ah,-F.x,F.y)/.085)+.26*exp(-sg(p,am,-F.z,F.w)/.075));
      vec3 c=lueur*g; o=max(o,min(1.,g*n)); gl_FragColor=vec4(c/max(o,.001),o); }`,
};
// une barre facettée : dessus plat, deux pentes ; q : son contour à plat
export const barre = (K, dessus, flancs, q, z, h, b, M) => { const c = decale(q); K.add(flancs, tour(c, [[-b, z + h], [-.002, z + h * .30], [0, z + h * .22], [0, z]], { lisse: .15 }), M); K.add(dessus, plaque(c(-b), z + h), M); };
// le disque des dates, vu par son guichet : un seul jour à la fois
export function quantieme(w, h) {
  const t = document.createElement('canvas'); t.width = 192; t.height = 128; const x = t.getContext('2d'), carte = new THREE.CanvasTexture(t); carte.colorSpace = THREE.SRGBColorSpace; carte.anisotropy = 8; let jour = 0; const POLICE = '500 120px "Familjen Grotesk", sans-serif';
  const date = n => { if (n === jour) return; jour = n; x.fillStyle = '#d3d3cf'; x.fillRect(0, 0, 192, 128); x.fillStyle = '#0b0b0d'; x.font = POLICE; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; for (const [i, c] of [...String(n)].entries()) x.fillText(c, n > 9 ? 60 + 72 * i : 96, 106); carte.needsUpdate = true; };
  document.fonts?.load(POLICE).then(() => { const n = jour; jour = 0; if (n) date(n); }, () => {}); date(new Date().getDate());
  return [new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: carte, roughness: .6, metalness: 0, envMapIntensity: .9 })), date];
}
export function cadran(f, m, metal) {
  const G = new THREE.Group(), C = f.cadran, K = new Kit(), [z0, z1] = C.z, R = C.r, D = C.date, I = C.index, axe = cercle(.064, 40), guichet = u => rectangle(D.x, D.y, D.large + u, D.haut + u, Math.max(.012, .034 + u * .3)), trou = guichet(-D.cadre), eclats = [];
  K.add(m.soleil, plaque(cercle(R), z1, false, [trou, axe])); K.add(m.satineDouce, plaque(cercle(R), z0, true, [axe])); K.add(m.satineDouce, tour(cercle, [[R, z1], [R, z0]]));
  // index : une barre d'acier par heure, deux à midi ; au bout, un point de lume. À trois heures, la date prend la place
  const l = (I.b - I.a) / 2, rc = (I.a + I.b) / 2, q = w => [[w, -l], [w, l], [-w, l], [-w, -l]];
  for (let h = 1; h <= 12; h++) {
    const d = 90 - h * 30, [ux, uy] = pol(1, d), M = (s, r) => mat(ux * r + uy * s, uy * r - ux * s, 0, 0, 0, (d - 90) * DEG); if (h !== D.heure) for (const s of h === 12 ? [-I.jumelles, I.jumelles] : [0]) { barre(K, m.facette, metal, q(h === 12 ? I.large * .92 : I.large), z1 - .002, I.haut, I.large * .46, M(s, rc)); for (const [k, i] of [[-.6, .5], [.7, -.5]]) eclats.push(M(s, rc + l * k).multiply(mat(0, 0, z1 + I.haut, 0, i, 0))); }
    K.add(m.lume, lathe([[0, z1 + .009], [I.point * .6, z1 + .0075], [I.point, z1 + .002], [I.point, z1]], 24), mat(...pol(I.lume, d), 0));
  }
  // imprimé : un trait par minute, les textes, et les deux codes qui suivent le bord
  for (let i = 0; i < 60; i++) if (i % 5) K.add(m.encre, plaque([[.0048, C.minutes[0]], [.0048, C.minutes[1]], [-.0048, C.minutes[1]], [-.0048, C.minutes[0]]], z1 + .0016), mat(0, 0, 0, 0, 0, -i * 6 * DEG));
  for (const { mot, logo, x = 0, y = 0, haut, large, gras = 9, arc, rayon, relief } of C.ecrits) { const e = logo ? embleme(logo, large) : filets(mot, haut, { gras, large }); ecrit(K, relief ? m.facette : m.encre, arc ? cintre(e, rayon, arc) : e, mat(x, y, z1 + (relief ? -.001 : .0002)), relief ?? .0018, relief ? .0045 : 0); }
  // la date : un filet poli, puis un cadre clair qui descend vers le guichet
  K.add(metal, tour(guichet, biseau([[-.020, z1 + .034], [-.015, z1 + .043], [-.004, z1 + .043], [0, z1 + .032], [0, z1 - .002]], .002), { lisse: .3 })); K.add(m.plaquette, tour(guichet, [[-D.cadre, z1 - .03], [-D.cadre, z1 + .002], [-.020, z1 + .034]], { lisse: .3 })); G.add(K.build());
  const [disque, date] = quantieme(2 * (D.large - D.cadre) + .03, 2 * (D.haut - D.cadre) + .03); disque.position.set(D.x, D.y, z1 - .024); G.add(disque);
  const A = f.aiguilles, o = p => new THREE.Vector2(p.at(-1)[0] * .97, Math.max(...p.map(v => v[1]))), voile = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.ShaderMaterial({ ...VOILE, transparent: true, depthWrite: false, uniforms: { A: { value: f.lunette.rehaut[0][0] }, I: { value: new THREE.Vector4(rc, l, I.large, I.jumelles + I.large) }, D: { value: new THREE.Vector4(D.x, D.y, D.large, D.haut) }, ah: { value: 0 }, am: { value: 0 }, as: { value: 0 }, oa: { value: 1 }, ol: { value: 1 }, lh: { value: o(A.heures.profil) }, lm: { value: o(A.minutes.profil) }, F: { value: new THREE.Vector4(...A.heures.lume.slice(0, 2), ...A.minutes.lume.slice(0, 2)) }, P: { value: I.lume }, lueur: { value: new THREE.Color(0) } } }));
  voile.position.z = z1 + .0008; voile.renderOrder = 1; G.add(voile); Object.assign(G.userData, { voile: voile.material.uniforms, date, pierres: eclats }); return G;
}

/* ---------- aiguilles : des bâtons d'acier, une gorge de lume, et la trotteuse ---------- */
export function aiguilles(f, m, metal) {
  const A = f.aiguilles, un = (p, r) => { const k = new Kit(), q = [...p.profil.map(([y, w]) => [w, y]), ...[...p.profil].reverse().map(([y, w]) => [-w, y])], [a, b, w] = p.lume; barre(k, m.aiguilleMate, m.aiguille, q, p.z, p.haut, p.biseau); k.add(m.lume, extrude(rounded([[w, a], [w, b], [-w, b], [-w, a]], .004), p.z + p.haut - .006, .010, .0025)); k.add(m.aiguille, lathe([[0, p.z + p.haut + .006], [r * .9, p.z + p.haut + .006], [r, p.z + p.haut - .002], [r, p.z]], 48)); return k.build(); };
  const h = un(A.heures, .090), mn = un(A.minutes, .080), T = A.secondes, z = T.z, k = new Kit(), H = new THREE.Group(), N = new THREE.Group();
  k.add(m.aiguilleMate, extrude(rounded([...T.profil.map(([y, w]) => [w, y]), ...[...T.profil].reverse().map(([y, w]) => [-w, y])], .002), z, .011, .0025)); k.add(m.aiguille, lathe([[0, z + .019], [.050, z + .019], [.057, z + .012], [.057, z - .012]], 40)); k.add(m.fente, lathe([[0, z + .0195], [.009, z + .0195]], 20)); const s = k.build();
  H.add(h); N.add(mn, s); return { H, N, h, mn, s };
}

/* ---------- bracelet d'acier : cinq rangs, deux fins qui glissent entre trois larges ---------- */
export function bracelet(f, m, metal) {
  const B = f.bracelet, kits = [new Kit(), new Kit()], { dessus } = faces(f.boitier), J = f.lunette.dehors - .022, { centre: c, fin, jeu } = B, xf = c / 2 + jeu + fin / 2;
  // la pièce d'about, taillée pour épouser la boîte entre les cornes, et ses deux petites attaches polies
  const large = f.forme.ronde.corne - .022, y0 = Math.sqrt(J * J - large * large), pente = y => dessus(0, y) - B.about.sous, creux = [], [n0, n1] = B.about.encoche; for (const s of [1, -1]) creux.push([s * xf + (fin / 2 + .012), n1], [s * xf + (fin / 2 + .012), n0, .02], [s * xf - (fin / 2 + .012), n0, .02], [s * xf - (fin / 2 + .012), n1]);
  const cote = Array.from({ length: 9 }, (_, i) => lerp(y0, n1, i / 8)), forme = [...cote.map((y, i) => [large, y, i === 8 ? .02 : 0]), ...creux, ...[...cote].reverse().map((y, i) => [-large, y, i ? 0 : .02]), ...Array.from({ length: 23 }, (_, i) => { const x = lerp(-large, large, (i + 1) / 24); return [x, Math.sqrt(J * J - x * x), 0]; })];
  for (const [i, K] of kits.entries()) {
    const M = i ? mat(0, 0, 0, 0, 0, Math.PI) : null, g = epouse(extrude(rounded(forme, 0), -.17, .17, .012, { smoothAngle: .4 }), (x, y) => pente(y)); K.plate(m.satineLong, metal, g, M);
    for (const s of [1, -1]) K.add(metal, epouse(extrude(rounded([[fin / 2, n0 + .012], [fin / 2, B.about.attache], [-fin / 2, B.about.attache], [-fin / 2, n0 + .012]].map(([x, y]) => [x + s * xf, y]), .015), -.14, .135, .018, { smoothAngle: .5, seg: 3 }), (x, y) => pente(y) - .010 - .9 * Math.max(0, y - n1)), M);
  }
  // un maillon vu de côté : le dessus à peine bombé, les bouts roulés
  const maillon = (h, w, e) => { const s = new THREE.Shape([[-h + .03, -.09], [h - .03, -.09], [h, -.055], [h, .020], [h - .012, .054], [h - .034, .078], [h - .066, .092], [h * .5, e - .002], [0, e], [-h * .5, e - .002], [-h + .066, .092], [-h + .034, .078], [-h + .012, .054], [-h, .020], [-h, -.055]].map(p => new THREE.Vector2(...p))); return extrude(s, -w / 2, w, .011, { smoothAngle: .7, seg: 2 }); };
  const demi = B.trace.map(([y, z]) => V(0, y, z)), boucle = new THREE.CatmullRomCurve3([...demi, ...demi.slice(0, -1).reverse().map(p => V(0, -p.y, p.z))], false, 'centripetal'); boucle.arcLengthDivisions = 600;
  const L = boucle.getLength(), n = 2 * Math.round(L / B.pas / 2), h = L / n / 2 - .006, faits = new Map(), geo = (w, k) => { const id = w.toFixed(4) + k; if (!faits.has(id)) faits.set(id, maillon(k ? h - .004 : h, w, k ? .108 : .102)); return faits.get(id); };
  const pose = (u, x) => { const Y = boucle.getTangentAt(clamp(u)), N = X.clone().cross(Y); return repere(Y, N, X, boucle.getPointAt(clamp(u)).addScaledVector(X, x)); };
  for (let i = 0; i < n; i++) {
    const K = kits[i < n / 2 ? 0 : 1], u = (i + .5) / n, rang = Math.min(i, n - 1 - i), W = lerp(...B.large, Math.pow(rang / (n / 2 - 1), .85)), w = W - (c / 2 + fin + 2 * jeu), glisse = B.glisse * (1 - rang / (n / 2 - 1)) / L * (i < n / 2 ? 1 : -1);
    for (const s of [1, -1]) { K.plate(metal, m.satineLarge, geo(w, 0), pose(u, s * (W - w / 2))); K.plate(metal, m.satineVif, geo(fin, 1), pose(u + glisse, s * xf)); } K.plate(metal, m.satineLarge, geo(c, 0), pose(u, 0));
    if (i) K.add(m.acierSombre, new THREE.BoxGeometry(2 * W - .16, .16, .08), repere(X, boucle.getTangentAt(i / n), X.clone().cross(boucle.getTangentAt(i / n)), boucle.getPointAt(i / n)).multiply(mat(0, 0, -.01))); // ce qui relie les maillons, au fond des joints
  }
  return kits.map(K => { const G = new THREE.Group(); G.add(K.build()); return G; });
}
