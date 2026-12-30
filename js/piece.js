// Les salles : une rotonde noir et or par montre, sous une coupole ouverte au sommet d'où tombe la lumière. Bâtie une seule fois, puis posée à chaque place, un coup à l'endroit, un coup en miroir. Un vestibule vide précède la première.
import * as THREE from 'three';
import { Kit, creased, extrude, mat, TAU } from './outils.js';
import { MAXC, PAS, ECART, RONDE, habille } from './brume.js';
import { denture, ajours } from './mouvement.js';
import { matieres } from './marbre.js';

const { r: R, col: RC, rc, porte: LP, naissance: YP, axe, jambe, court, long } = RONDE, PI = Math.PI, D = PI / 2;
const ENTAB = 9.15, DOME = { r: 12.9, y: 10.95, h: 8.6, oeil: 3.0, n: 30 }, MILIEU = PAS / 2 / Math.cos(axe); // dessous de l'entablement ; la coupole, son ouverture, ses caissons ; du centre au milieu d'une porte
const SOURCE = `uniform vec2 uc; uniform vec3 teintes[${MAXC}]; void main(){ float r=length(vU-.5)*2., k=uc.x; vec3 t=teintes[int(max(k,0.))]; gl_FragColor=vec4(embrume(mix(t,vec3(1.),.55+.3*exp(-r*r*3.))*(k<-.5?.55*jourEn(vW):cages[int(k)].z)*uc.y*(.35+.65*pow(max(0.,1.-r*r),.6)),vW),1.); }`;

const V2 = (x, y) => new THREE.Vector2(x, y), boite = (x, y, z, sx = 1) => new THREE.BoxGeometry(x, y, z, sx, 1, 1);
let fin = true; const moins = (n, min = 8) => fin ? n : Math.max(min, Math.round(n * .34)), biseau = b => fin ? b : 0; // la même rotonde se bâtit deux fois : entière, puis avec bien moins de facettes pour le fond de l'enfilade et les reflets
const tourne = (pts, n = 64, a = .5) => creased(new THREE.LatheGeometry(pts.map(p => V2(...p)), moins(n, 20)), a); // profil [rayon, hauteur]
function cylindre(rayon, haut, seg, a = .5) { const g = new THREE.CylinderGeometry(1, 1, haut, seg, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = g.attributes.uv.getX(i), r = rayon(u), t = u * TAU; p.setX(i, Math.sin(t) * r); p.setZ(i, Math.cos(t) * r); } return creased(g, a); }
const cranté = (r, h, n) => !fin ? cylindre(() => r, h, 40, .9) : cylindre(u => r + .028 * Math.cos(u * n * TAU), h, n * 6, .9);
const centré = (g, y = 0) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getY(i) - y); return g; }; // le guillochage se mesure depuis le centre
// tout ce qui touche au mur est dessiné à plat, x le long du mur et z vers le centre, puis courbé sur le tambour
function courbe(g, phi, rayon = R, a = .5) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = phi + p.getX(i) / rayon, r = rayon - p.getZ(i); p.setXYZ(i, Math.sin(t) * r, p.getY(i), Math.cos(t) * r); } g.deleteAttribute('normal'); if (!a) { g.computeVertexNormals(); return g; } return creased(g, a); }
// contour d'une baie en plein cintre : demi-largeur, appui, naissance de l'arc
const baie = (w, y0, y1, Cls = THREE.Shape, n = moins(40, 12)) => { const s = new Cls(); s.moveTo(-w, y0); s.lineTo(w, y0); for (let i = 0; i <= n; i++) s.lineTo(w * Math.cos(PI * i / n), y1 + w * Math.sin(PI * i / n)); s.closePath(); return s; };
const cadre = (w, y0, y1, e, z0, ep, b = .03) => { const s = baie(w + e, y0 - (y0 > 0 ? e : 0), y1); s.holes.push(baie(w, y0, y1, THREE.Path)); return extrude(s, z0, ep, biseau(b), { smoothAngle: .5, curve: 1 }); };
function mur(l, y0, y1, trou) { const s = new THREE.Shape(), n = 14; s.moveTo(-l / 2, y0); for (let i = 1; i <= n; i++) s.lineTo(-l / 2 + l * i / n, y0); for (let i = 0; i <= n; i++) s.lineTo(l / 2 - l * i / n, y1); s.closePath(); if (trou) s.holes.push(trou); return new THREE.ShapeGeometry(s); }
// nappe réglée : f(u, v) -> [x, y, z], uv donnés par la même fonction
function nappe(nu, nv, f) { const p = [], t = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z, u, v] = f(i / nu, j / nv); p.push(x, y, z); t.push(u, v); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }

function rotonde(M) {
  const k = new Kit(), angles = [];
  for (const { a, n, d } of [court, long]) for (let i = 0; i <= n; i++) angles.push(a + i * d);
  const pose = (phi, r, y = 0) => mat(Math.sin(phi) * r, y, Math.cos(phi) * r, 0, phi + PI); // z vers le centre

  /* ----- les travées : une niche dans chacune, garnie tour à tour d'un soleil guilloché et d'une grande roue ----- */
  const W = 1.55, Y0 = 1.95, Y1 = 5.5, fond = baie(W, Y0, Y1), plat = new THREE.ShapeGeometry(fond, 1); centré(plat, 5.0);
  const roues = [[48, 5], [60, 6], [40, 4]].map(([N, bras]) => { const m = 2.36 / N, s = new THREE.Shape(denture(N, m)); s.holes.push(...ajours(bras, .30, 1.18 - m * 1.45 - .16, .075)); return extrude(s, 0, .16, biseau(.02), { smoothAngle: .45, curve: fin ? 24 : 5 }); });
  const moyeu = tourne([[.02, .30], [.10, .30], [.17, .22], [.22, .16], [.22, 0]], 40).rotateX(D), bague = new THREE.TorusGeometry(1.40, .035, fin ? 8 : 4, moins(72)); let num = 0;
  for (const { a, n, d } of [court, long]) for (let i = 0; i < n; i++) {
    const phi = a + (i + .5) * d, l = d * R; k.add(M.noir, courbe(mur(l, -1, ENTAB + .4, baie(W, Y0, Y1, THREE.Path)), phi, R, 0));
    k.add(M.noir, courbe(extrude(cadreCreux(W, Y0, Y1), -.55, .56, 0, { smoothAngle: .5, curve: 1 }), phi)); k.add(M.laiton, courbe(cadre(W, Y0, Y1, .16, -.02, .13), phi)); k.add(M.laiton, courbe(cadre(W + .30, Y0 - .30, Y1, .05, -.02, .07, .015), phi));
    if (num % 2) { k.add(M.brun, courbe(plat.clone(), phi, R + .55, 0)); const at = pose(phi, R + .50, 5.0); k.add(M.laiton, roues[(num >> 1) % 3], at); k.add(M.laiton, moyeu, at); k.add(M.laiton, bague, at); } else k.add(M.guilloche, courbe(plat.clone(), phi, R + .5, 0));
    k.add(M.brun, courbe(boite(l, 2.3, .30, 6), phi).translate(0, .12, 0)); k.add(M.laiton, courbe(boite(l, .08, .36, 6), phi).translate(0, 1.30, 0)); k.add(M.laiton, courbe(boite(l, .05, .34, 6), phi).translate(0, .42, 0)); num++;
  }

  /* ----- les colonnes ----- */
  const fut = cylindre(u => { const x = (u * 20 % 1 - .5) / .42; return rc - .06 + (Math.abs(x) < 1 ? -.062 * Math.sqrt(1 - x * x) : 0); }, 6.36, 20 * (fin ? 10 : 4), .7);
  const base = tourne([[.86, 1.28], [.90, 1.34], [.90, 1.46], [.85, 1.52], [.74, 1.55], [.71, 1.61], [.73, 1.67], [.79, 1.70], [.80, 1.77], [.76, 1.83], [.64, 1.86], [.55, 1.92]], 48), chapiteau = tourne([[.54, 8.20], [.62, 8.22], [.63, 8.28], [.57, 8.31], [.58, 8.42], [.64, 8.56], [.76, 8.68], [.92, 8.76], [.93, 8.84], [.88, 8.88]], 48), godrons = cylindre(u => .66 + .075 * Math.abs(Math.sin(u * 16 * PI)), .24, 16 * (fin ? 8 : 2), .6);
  for (const phi of angles) {
    const at = pose(phi, RC); k.add(M.noir, boite(1.78, 1.96, 1.78), pose(phi, RC, .22)); for (const [y, e] of [[1.22, .10], [.34, .05]]) k.add(M.laiton, boite(1.84, e, 1.84), pose(phi, RC, y)); k.add(M.laiton, base, at); k.add(M.colonne, fut, pose(phi, RC, 5.06)); k.add(M.laiton, chapiteau, at); k.add(M.laiton, godrons, pose(phi, RC, 8.46)); k.add(M.noir, boite(1.92, .24, 1.92), pose(phi, RC, 9.02));
    k.add(M.noir, courbe(boite(1.24, ENTAB, .22, 2), phi).translate(0, ENTAB / 2, 0)); k.add(M.laiton, courbe(boite(1.30, .10, .26, 2), phi).translate(0, 8.4, 0)); // le pilastre derrière elle
  }

  /* ----- l'entablement : un tour d'heures géant, soixante index d'or sur fond noir ----- */
  k.add(M.laiton, tourne([[R, ENTAB], [12.50, ENTAB], [12.44, ENTAB + .06], [12.44, ENTAB + .20], [12.52, ENTAB + .26], [12.52, ENTAB + .34], [12.62, ENTAB + .38]], 180, .4)); k.add(M.noir, tourne([[12.62, ENTAB + .36], [12.62, ENTAB + 1.18]], 180)); k.add(M.laiton, tourne([[12.62, ENTAB + 1.16], [12.52, ENTAB + 1.22], [12.52, ENTAB + 1.30], [12.30, ENTAB + 1.44], [12.02, ENTAB + 1.50], [11.98, ENTAB + 1.62], [12.10, ENTAB + 1.70], [12.40, ENTAB + 1.76], [13.0, ENTAB + 1.80]], 180, .4));
  for (let i = 0; i < 60; i++) { const h = i % 5 === 0; k.add(M.laiton, boite(h ? .26 : .07, h ? .56 : .34, .10), pose(i * TAU / 60, 12.60, ENTAB + .77)); }
  for (let i = 0; i < 180; i++) k.add(M.laiton, boite(.20, .16, .22), pose(i * TAU / 180, 12.42, ENTAB + 1.24));

  /* ----- la coupole : des caissons qui rapetissent en montant, jusqu'à l'œil ----- */
  { const { r, y, h, oeil, n } = DOME, t1 = Math.acos(oeil / r), N = fin ? 48 : 24, s = [0]; for (let i = 1; i <= N; i++) { const a = (i - .5) / N * t1; s.push(s[i - 1] + Math.hypot(r * Math.sin(a), h * Math.cos(a)) * t1 / N / (TAU * r * Math.cos(a) / n)); } const q = Math.round(s[N]) / s[N];
    k.add(M.caisson, nappe(fin ? 120 : 60, N, (u, v) => { const a = v * t1, f = u * TAU, c = r * Math.cos(a); return [Math.sin(f) * c, y + h * Math.sin(a), Math.cos(f) * c, u * n, s[Math.round(v * N)] * q]; }));
    const z = y + h * Math.sin(t1); k.add(M.laiton, tourne([[oeil + .34, z - .16], [oeil + .26, z - .24], [oeil + .06, z - .22], [oeil - .02, z - .12], [oeil - .20, z - .10], [oeil - .26, z], [oeil - .26, z + .9]], 128, .4)); k.add(M.laiton, cranté(oeil + .36, .16, 120), mat(0, z - .06, 0)); }

  /* ----- les deux portes : le mur percé, puis un court passage voûté jusqu'à la salle voisine ----- */
  const lp = 2 * jambe * R;
  for (const phi of [axe, PI - axe]) {
    k.add(M.noir, courbe(mur(lp, -1, ENTAB + .4, baie(LP, -1, YP, THREE.Path)), phi, R, 0)); k.add(M.laiton, courbe(cadre(LP, -1, YP, .20, -.04, .20, .04), phi)); k.add(M.laiton, courbe(cadre(LP + .34, -1, YP, .06, -.04, .10, .02), phi));
    const at = mat(0, 0, 0, 0, phi), bout = MILIEU + .02, part = x => Math.sqrt(R * R - x * x) - .02;
    for (const s of [-1, 1]) { const pan = (m, y0, y1, d) => k.add(m, nappe(1, 1, (u, v) => { const x = s * (LP - d); return [x, y0 + (y1 - y0) * v, part(x) + (bout - part(x)) * u, u, v]; }), at); pan(M.noir, -1, YP, 0); pan(M.brun, -1, 1.26, .10); for (const [y, h, e] of [[1.30, .08, .14], [YP, .14, .12]]) k.add(M.laiton, boite(e, h, bout - part(LP)), at.clone().multiply(mat(s * (LP - e / 2), y, (bout + part(LP)) / 2))); }
    k.add(M.caisson, nappe(40, 2, (u, v) => { const a = PI * u, x = LP * Math.cos(a), z = part(x); return [x, YP + LP * Math.sin(a), z + (bout - z) * v, u * 9, (z + (bout - z) * v - part(0)) / 1.36]; }), at);
    k.add(M.laiton, cadre(LP - .16, -1, YP, .20, 0, .22, .03), mat(0, 0, 0, 0, phi).multiply(mat(0, 0, bout - .22)));
  }

  /* ----- le socle ----- */
  k.add(M.noir, tourne([[3.70, -1], [3.70, .10], [3.66, .15], [3.24, .15], [3.24, .36], [3.20, .41], [2.62, .41]], 128, .4)); k.add(M.laiton, cranté(3.255, .13, 150), mat(0, .25, 0)); k.add(M.laiton, cranté(3.715, .06, 150), mat(0, .06, 0)); k.add(M.laiton, tourne([[2.64, .41], [2.60, .47], [2.46, .47], [2.42, .42], [2.42, .20]], 128)); k.add(M.guilloche, centré(new THREE.CircleGeometry(2.26, 128)), mat(0, .26, 0, -D));
  return k.build();
}
// l'épaisseur d'une niche : un anneau très mince dont seul le chant intérieur se voit
function cadreCreux(w, y0, y1) { const s = baie(w + .02, y0 - .02, y1); s.holes.push(baie(w, y0, y1, THREE.Path)); return s; }

export function piece(rendu, places) {
  const G = new THREE.Group(), M = matieres(rendu), batie = oui => { fin = oui; const q = rotonde(M); fin = true; q.traverse(m => m.geometry?.computeBoundingSphere()); return q; }, modele = batie(true), simple = batie(false), salles = [], z = DOME.y + DOME.h * Math.sin(Math.acos(DOME.oeil / DOME.r)), haut = new THREE.CircleGeometry(DOME.oeil - .2, 96), bord = new THREE.RingGeometry(2.26, 2.42, 128);
  for (let i = -1; i < places.length; i++) {
    const s = i % 2 ? -1 : 1, g = new THREE.Group(); g.position.set(-s * ECART, 0, -i * PAS); G.add(g);
    const [plein, leger] = [modele, simple].map(q => { const h = new THREE.Group(); for (const m of q.children) { const o = new THREE.Mesh(m.geometry, m.material); o.scale.x = s; h.add(o); } g.add(h); return h; }); leger.visible = false;
    salles.push({ i, g, plein, leger, boite: new THREE.Box3(new THREE.Vector3(-s * ECART - 17.5, -22, -i * PAS - PAS / 2 - 1.5), new THREE.Vector3(-s * ECART + 17.5, 22, -i * PAS + PAS / 2 + 1.5)) }); // la boîte descend aussi bas qu'elle monte : elle vaut pour le reflet
    const source = (geo, y, r, force) => { const o = new THREE.Mesh(geo, habille(SOURCE, { uc: { value: V2(i, force) } })); o.position.y = y; o.rotation.x = r; g.add(o); }; source(haut, z + .55, D, 2.6); source(bord, .27, -D, .9);
    // la visite est fermée aux deux bouts : un mur plein derrière le vestibule, la grande roue au fond de la dernière salle
    const ferme = (phi, roue) => { const at = mat(0, 0, 0, 0, phi * s), k = new Kit(), p = MILIEU - .02; k.add(M.noir, new THREE.PlaneGeometry(9, 12), at.clone().multiply(mat(0, 4, p))); if (roue) { k.add(M.rosace, new THREE.CircleGeometry(3.1, 128), at.clone().multiply(mat(0, YP - .1, p - .10, 0, PI))); k.add(M.laiton, new THREE.TorusGeometry(3.16, .16, 12, 128), at.clone().multiply(mat(0, YP - .1, p - .12))); } g.add(k.build()); };
    if (i < 0) ferme(axe, false); if (i === places.length - 1) ferme(PI - axe, true);
  }
  G.traverse(m => { m.castShadow = m.receiveShadow = false; }); G.userData.salles = salles; return G;
}
