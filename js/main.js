// Chef d'orchestre : une horloge, deux lieux (la salle et l'examen d'une montre), la libération qui mène de l'un à l'autre, et le temps figé.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from './outils.js';
import { studio, studioNuit, cielDiamant, reglagePierres } from './matieres.js';
import { temps } from './temps.js';
import { image } from './image.js';
import { salle } from './salle.js';
import { DENSITE, U } from './brume.js';
import { MILIEU_Y } from './stase.js';
import { liberation, partition, RUPTURE, DUREE } from './liberation.js';
import { examen } from './examen.js';
import { reglageMarbre } from './marbre.js';
import { MARGE } from './noms.js';
import { recit } from './recit.js';
import { encyclopedie } from './encyclopedie.js';
import { nomDe } from './fiche.js';
import { atelier, dit } from './atelier.js';
import { duel } from './duel.js';
import { son } from './son.js';
import fiches from '../fiches/index.js';
import catalogue from '../montres/catalogue.js';

const $ = id => document.getElementById(id), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }), toile = r.domElement; document.body.prepend(toile); toile.tabIndex = 0; toile.setAttribute('role', 'img');
const doigt = matchMedia('(pointer: coarse)').matches; window.journal?.moteur(r); if (doigt) reglagePierres.rebonds = 3; // un rebond de moins dans les pierres : invisible à cette taille, et un quart de calcul en moins
/* ---------- un téléphone qui a coupé la 3D, ou fermé la page tout seul, la retrouve allégée pour le reste de la visite (à l'adresse : ?leger) ---------- */
const suivi = { lit: k => { try { return sessionStorage.getItem('captives.' + k); } catch { return null; } }, met(k, oui) { try { oui ? sessionStorage.setItem('captives.' + k, 1) : sessionStorage.removeItem('captives.' + k); } catch { /* tant pis */ } } };
if (doigt && suivi.lit('encours')) suivi.met('leger', true); suivi.met('encours', true); // resté posé : la visite d'avant ne s'est pas terminée d'elle-même
const quitte = () => { if (banc.images > 1 || performance.now() < 6000) suivi.met('encours', false); }; addEventListener('pagehide', quitte); document.addEventListener('visibilitychange', () => document.hidden ? quitte() : suivi.met('encours', true));
const leger = !!suivi.lit('leger') || new URLSearchParams(location.search).has('leger'); if (leger) { reglagePierres.rebonds = 2; reglageMarbre.taille = 1024; window.journal?.note('version légère'); }
/* ---------- la carte graphique peut nous être retirée (téléphone à court de mémoire) : on recharge, et on revient dans la même salle ---------- */
const memoire = { lit() { try { const q = JSON.parse(sessionStorage.getItem('captives.retour')); sessionStorage.removeItem('captives.retour'); return q; } catch { return null; } }, garde(q) { try { sessionStorage.setItem('captives.retour', JSON.stringify(q)); } catch { /* tant pis */ } } }, retour = memoire.lit();
// une image toute noire, sans la moindre erreur : certaines cartes graphiques échouent en silence
const eteinte = () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 16; x.fillRect(0, 0, 16, 16); x.drawImage(toile, 0, 0, 16, 16); return x.getImageData(0, 0, 16, 16).data.every((v, i) => i % 4 === 3 || v < 2); };
const enPanne = () => { document.querySelector('#panne p').textContent = 'Le téléphone a coupé la 3D plusieurs fois. Fermez quelques onglets, puis rechargez la page.'; $('panne').hidden = false; };
toile.addEventListener('webglcontextlost', e => { e.preventDefault(); if (doigt && !document.hidden) suivi.met('leger', true); r.setAnimationLoop(null); N.bascule(false); toile.classList.remove('pret'); document.getElementById('seuil')?.classList.remove('passe'); const essais = (retour && Date.now() - retour.quand < 60000 ? retour.essais : 0) + 1; memoire.garde({ i: libre >= 0 ? libre : S.proche(), nuit: S.nuit.voulue, quand: Date.now(), essais }); const va = () => essais > 3 ? enPanne() : location.reload(); document.hidden ? document.addEventListener('visibilitychange', va, { once: true }) : setTimeout(va, 400); });
const sc = new THREE.Scene(); sc.background = new THREE.Color('#070503'); const LUMIERES = { nuit: { env: studioNuit(r), ciel: cielDiamant(r, { nuit: true }), force: 2.3, fond: .12 }, examen: { env: studio(r), ciel: cielDiamant(r), force: 1.85, fond: 1 }, salle: { env: studio(r, { derriere: 1.5, bas: '#1c1209', fond: '#17110b', froid: '#fff1dd', chaud: '#ffd9a6' }), ciel: null, force: 1.8, fond: .75 } }; LUMIERES.salle.ciel = LUMIERES.examen.ciel; sc.environment = LUMIERES.examen.env;
window.journal?.note('lumières prêtes'); const cam = new THREE.PerspectiveCamera(26, 1, .1, 260), S = salle(sc, cam, catalogue, r, { calme, depart: retour?.i ?? 0 }), img = image(r, sc, cam, S.air, leger ? { depart: .7, plancher: .5, plafond: .7, points: 0, frais: true } : doigt ? { depart: .8, plancher: .62, plafond: .8, frais: true } : {}), cle = new THREE.DirectionalLight('#fff6ee', 1.6); sc.add(cle, cle.target);
// ce que reflète une montre : le ciel du lieu, ou celui de la nuit. Entre les deux, un noir complet : l'œil met un temps à s'habituer
function eclaire(c, force, fond, tour) { const n = c.nuit, sombre = n > .5, L = sombre ? LUMIERES.nuit : LUMIERES[env ?? 'salle']; c.M.eclaire(sombre ? L : { env: L.env, ciel: L.ciel, force, fond }, sombre ? smooth(.5, 1, n) : 1 - smooth(0, .5, n), tour, smooth(.3, 1, n)); }
window.journal?.note('lumières et salle bâties'); const BRUME_JOUR = sc.fog.color.clone(); let noir = 0; // la nuit, là où l'on se trouve
function ambiance(c) { noir = smooth(.2, 1, c.nuit); sc.fog.color.copy(BRUME_JOUR).multiplyScalar(lerp(1, .15, noir)); reglagePierres.brumeCol.value.copy(sc.fog.color); img.halo.threshold = lerp(3.5, 1.1, noir); img.fin.expo.value = lerp(1.12, 1.3, noir); }
const X = examen(sc, cam, { calme, hote: $('noms'), choisi: (cle, e) => { const i = X.V.mene(cle); if (i > 0) file(i, e); } }), B = liberation(sc, { fin: doigt });

/* ---------- les deux lieux ---------- */
// Trois états : 'salle', 'passage' et 'examen'. La salle ne disparaît jamais : elle s'éteint autour de la montre libérée.
let lieu = 'salle', libre = -1, az = 0, env = null; const voile = { v: 0, sens: 0 }, flot = { a: 0, h: 0, ac: 0, hc: 0 };
const dire = () => toile.setAttribute('aria-label', lieu === 'salle' ? 'Une suite de rotondes en marbre noir et or. Sous chaque coupole, une montre est suspendue, figée dans un puits de lumière. Flèches pour avancer et reculer.' : `${catalogue[libre].nom}, montre libérée. Flèches haut et bas pour la traverser pièce par pièce, gauche et droite pour la tourner, plus et moins pour approcher.`);
function reflete(l) { env = l; }
function installe(l) { lieu = l; nommeLivre(); document.body.dataset.lieu = l; $('cartels').inert = l !== 'salle'; $('aide').classList.remove('vu'); toile.style.cursor = ''; if (l === 'salle') { reflete('salle'); sc.fog.density = reglagePierres.brume.value = DENSITE; U.salle.value = 1; U.coupe.value.set(0, 0, 0, 99); S.air.enabled = true; img.fin.plonge.value = 0; } dire(); }

/* ---------- la libération, et son retour ---------- */
const nomme = () => libre >= 0 && B.compose(catalogue[libre].geant ?? catalogue[libre].nom, X.cadre()); B.police?.then(nomme);
function libere(i) {
  const c = S.cages[i]; if (lieu !== 'salle' || !c.fiche) return; S.termine(i); libre = i; S.vise = -1; geste.clear(); c.perte?.eteint(); Object.assign(flot, { a: 0, h: 0, ac: 0, hc: 0 });
  az = Math.atan2(cam.position.x - c.x, cam.position.z - c.z); X.prend(c.M, c.x, c.z, az); B.place(c.x, c.z, az, c.jour, c.lueur); B.tau = 0; B.sens = 1; nomme(); installe('passage'); voile.sens = calme ? 1 : 0;
}
// tout se joue à l'envers : elle se remonte, les lettres redeviennent des éclats, les éclats redeviennent la lumière
function encage() { if (lieu === 'salle' || B.sens < 0 || D.actif) return; if (A.ouvert) A.ferme(); if (D.ouvert) D.ferme(); X.repose(); B.sens = -1; geste.clear(); installe('passage'); voile.sens = calme ? 1 : 0; }
function arrive() {
  if (B.sens > 0) { B.tau = DUREE; B.sens = 0; installe('examen'); suis(); $('demonter').focus({ preventScroll: true }); if (souris) toile.focus({ preventScroll: true }); return; }
  const M = X.quitte(), c = S.cages[libre]; B.tau = 0; B.sens = 0; B.joue(0); M.groupe.position.z = c.recul; c.pivot.add(M.groupe); c.lib = null; c.cage.recommence(); let ou = c; if (suite >= 0) { sens = 0; ou = S.cages[suite]; S.va(suite); suite = -1; } for (const k of S.cages) if (k.M) k.M.groupe.visible = true; installe('salle'); (souris ? toile : ou.bouton).focus({ preventScroll: true });
}

/* ---------- le voyage : le scroll traverse la montre ---------- */
const fondu = { v: 0, sens: 0, fait: null }, voy = () => D.actif ? D.V : X.V, vers = i => { sensV = 0; if (!calme) return D.actif ? D.va(i) : X.va(i); fondu.fait = () => { if (D.actif) return D.pose(i); const V = X.V; V.remets(); V.p = V.cible = i; }; fondu.sens = 1; }; // sans mouvement : on change de pièce par le noir
const file = (i, e) => { if (lieu !== 'examen') return; vers(i); if (e?.detail) toile.focus({ preventScroll: true }); }; let sensV = 0, reposV = 0;
const R = recit({ section: $('voyage'), nav: $('etapes'), jauge: $('jauge'), X, va: file }), bDem = $('demonter'), bSuiv = $('suivante');
const defile = d => { const V = voy(); if (D.sens < 0 || V.saut || !temps.cible) return; V.cible = clamp(V.cible + d, 0, V.fin); reposV = 0; if (d) sensV = Math.sign(d); };
// un petit geste suffit pour aller au plan suivant : le voyage s'arrête de lui-même devant chaque pièce
const cale = (c, sens, min, max) => sens > 0 ? Math.min(max, Math.ceil(c - .12)) : sens < 0 ? Math.max(min, Math.floor(c + .12)) : Math.round(c);
let suite = -1;

/* ---------- l'encyclopédie : les plaques, la page, et le chemin d'une fiche jusqu'au mécanisme qu'elle montre ---------- */
const E = encyclopedie({ sc, cam, S, rendu: r, fiches, catalogue, hote: document.body, calme, police: B.police ?? Promise.resolve(), quand: {
  ouvre() { document.body.dataset.page = ''; geste.clear(); mission = null; for (const id of ['cartels', 'barre', 'voyage', 'noms']) $(id).inert = true; toile.style.cursor = ''; },
  ferme(retour) { delete document.body.dataset.page; $('barre').inert = $('noms').inert = false; $('cartels').inert = lieu !== 'salle'; (retour?.isConnected && !souris ? retour : toile).focus({ preventScroll: true }); },
  voir(v, j) { mission = { i: catalogue.findIndex(c => c.id === v.captive), plan: v.plan, j }; venu = j; if (lieu === 'examen') suis(); },
} }), bLivre = $('livre');
let mission = null, venu = -1; // où l'on va, et la fiche d'où l'on vient
// une étape à la fois : rejoindre la salle, la bonne montre, la libérer, puis la pièce
function suis() {
  if (!mission) return; const { i, plan } = mission; if (lieu === 'examen') { if (libre !== i) return encage(); mission = null; vers(Math.max(0, X.V.rang(plan))); nommeLivre(); } else if (lieu === 'salle') { if (Math.abs(S.p - i) > .22) { sens = 0; S.va(i); } else libere(i); }
}
const liees = i => E.parCage[i] ?? [];
function nommeLivre() { const l = lieu === 'examen' ? (venu >= 0 ? [E.plaques[venu]] : liees(libre)) : []; const nom = l.length === 1 ? `Fiche ${l[0].f.court ?? l[0].f.modele}` : 'Encyclopédie'; bLivre.textContent = estEtroit() && nom.length > 12 ? 'Sa fiche' : nom; bLivre.setAttribute('aria-label', nom); } // un nom trop long pousserait les boutons sur trois rangs, par-dessus le texte
bLivre.addEventListener('click', e => { const l = lieu === 'examen' ? (venu >= 0 ? [E.plaques[venu]] : liees(libre)) : [], o = { clavier: !e.detail, retour: bLivre }; souris = e.detail > 0; l.length === 1 ? E.ouvre(l[0].j, o) : E.index(o); });

/* ---------- l'atelier et l'interrupteur ---------- */
const bAtelier = $('ouvrir-atelier'), bNuit = $('nuit');
const A = atelier({ hote: document.body, cages: S.cages, calme, quand: {
  ouvre() { document.body.dataset.atelier = ''; bAtelier.setAttribute('aria-expanded', true); }, ferme(clavier) { delete document.body.dataset.atelier; bAtelier.setAttribute('aria-expanded', false); (clavier ? bAtelier : toile).focus({ preventScroll: true }); },
  change(c) { c.phrase.textContent = dit(c.fiche.phrase, c.M.tenue); }, rend() { toile.focus({ preventScroll: true }); },
} });
bAtelier.addEventListener('click', e => { if (lieu !== 'examen' || D.actif) return; if (D.ouvert) D.ferme(); A.ouvert ? A.ferme(!e.detail) : A.ouvre(S.cages[libre], !e.detail); });
function nuitJour(oui) { S.nuit.bascule(oui); const n = S.nuit.voulue; bNuit.setAttribute('aria-checked', n); document.body.classList.toggle('nuit', n); }
bNuit.addEventListener('click', e => { nuitJour(); if (e.detail) toile.focus({ preventScroll: true }); });

/* ---------- le duel : une seconde montre vient se placer en face de la première ---------- */
const bDuel = $('ouvrir-duel'), bEnc = $('encager'), D = duel(sc, cam, X, { hote: document.body, section: $('duel'), nav: $('etapes'), jauge: $('jauge'), noms: $('noms'), calme, cages: S.cages, police: B.police, va: file, quand: {
  ouvre() { document.body.dataset.atelier = ''; bDuel.setAttribute('aria-expanded', true); }, ferme(clavier) { delete document.body.dataset.atelier; bDuel.setAttribute('aria-expanded', false); (clavier ? bDuel : toile).focus({ preventScroll: true }); },
  choisi: provoque, choc() { S.cages[libre].cage.onde(1.7); },
  // l'adversaire regagne sa cage, la première reste à nous
  fini(a, b) { X.pivot.add(a.M.groupe); a.M.groupe.add(a.flux.o); const c = b.cage; b.M.groupe.position.z = c.recul; c.pivot.add(b.M.groupe); c.lib = null; c.cage.recommence(); b.M.groupe.visible = false; delete document.body.dataset.duel; R.oublie(); bEnc.textContent = 'Remettre en cage'; $('aide').classList.remove('vu'); if (!souris) bDuel.focus({ preventScroll: true }); },
} });
function provoque(j, clavier) {
  if (lieu !== 'examen' || D.actif || libre === j) return; S.termine(j); D.ferme(clavier); if (A.ouvert) A.ferme(); souris = !clavier; mission = null; sensV = 0; const va = () => { S.cages[j].perte?.eteint(); D.commence(S.cages[libre], S.cages[j], az); document.body.dataset.duel = ''; bEnc.textContent = 'Quitter le duel'; $('aide').classList.remove('vu'); (clavier ? bDem : toile).focus({ preventScroll: true }); };
  if (calme) { fondu.fait = va; fondu.sens = 1; } else va();
}
const separe = () => { if (D.sens < 0 || fondu.sens > 0) return; if (calme) { fondu.fait = () => D.finit(); fondu.sens = 1; } else D.finit(); };
bDuel.addEventListener('click', e => { if (lieu !== 'examen' || D.actif) return; if (D.ouvert) return D.ferme(!e.detail); if (A.ouvert) A.ferme(); D.ouvre(libre, !e.detail); });

/* ---------- le son : coupé au départ ---------- */
const bSon = $('son'), N = son({ S, X, B, D, E, temps, cam, calme, lieu: () => lieu, libre: () => libre }), sonne = oui => { const a = N.bascule(oui); bSon.setAttribute('aria-checked', a); }; bSon.hidden = !N.dispo;
bSon.addEventListener('click', e => { sonne(); if (e.detail) toile.focus({ preventScroll: true }); });

/* ---------- cartels : le nom de chaque captive et son bouton ---------- */
S.cages.forEach((c, i) => {
  const a = document.createElement('article'), h = document.createElement('h2'), p = document.createElement('p'); a.className = 'cartel'; h.textContent = c.fiche ? c.fiche.nom : 'Cellule vide'; p.textContent = c.fiche ? c.M ? dit(c.fiche.phrase, c.M.tenue) : '' : 'La place est prête. La prochaine arrive.\nCes montres l’attendent :'; a.append(h, p); c.cartel = a; c.phrase = p;
  if (c.fiche) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Libérer'; b.setAttribute('aria-label', `Libérer ${c.fiche.nom}`); b.addEventListener('click', e => { souris = e.detail > 0; libere(i); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { sens = 0; S.va(i); cible.focus = i; } }); b.addEventListener('blur', () => cible.focus = -1); b.addEventListener('pointerenter', () => cible.bouton = i); b.addEventListener('pointerleave', () => cible.bouton = -1); a.append(b); c.bouton = b; }
  // les vraies montres qui ont son caractère ; à la cellule vide, celles qui attendent la leur
  if (liees(i).length) { const u = document.createElement('ul'); u.className = 'vraies'; for (const p of liees(i)) { const b = document.createElement('button'), li = document.createElement('li'); b.type = 'button'; { const m = document.createElement('span'); m.className = 'm'; m.textContent = `${p.f.marque} `; b.append(m, p.f.modele); } b.setAttribute('aria-label', `Lire la fiche ${nomDe(p.f)}`); b.addEventListener('click', e => { souris = e.detail > 0; E.ouvre(p.j, { mur: true, clavier: !e.detail, retour: b }); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { sens = 0; S.va(i); cible.plaque = p.j; } }); b.addEventListener('blur', () => cible.plaque = -1); b.addEventListener('pointerenter', () => cible.plaque = p.j); b.addEventListener('pointerleave', () => cible.plaque = -1); li.append(b); u.append(li); } a.append(u); }
  $('cartels').append(a);
});
S.prete = c => { A.habite(c); c.phrase.textContent = dit(c.fiche.phrase, c.M.tenue); }; S.cadre = () => img.comp.readBuffer;
const P = new THREE.Vector3();
let marge = 28; function placeCartels() { // marge : le bord de l'écran, ou l'encoche d'un téléphone couché
  const etroit = estEtroit() && !estCouche();
  for (const c of S.cages) {
    const o = lieu !== 'salle' ? 0 : smooth(.42, .14, Math.abs(S.p - c.i)) * smooth(.9, .35, Math.abs(S.orbite)) * (1 - smooth(0, .35, E.part)); c.cartel.style.opacity = o.toFixed(3); c.cartel.classList.toggle('loin', o < .5);
    if (etroit) { c.cartel.dataset.cote = 'bas'; c.cartel.style.transform = ''; continue; }
    // du côté libre : la cage suivante occupe l'autre
    const s = c.x < 0 ? -1 : 1; c.cartel.dataset.cote = s > 0 ? 'droite' : 'gauche'; P.set(c.x + (s > 0 ? 6.9 : -6.1), 6.2, c.z).project(cam); const w = c.cartel.offsetWidth, x = (P.x * .5 + .5) * innerWidth - (s > 0 ? 0 : w), y = (-P.y * .5 + .5) * innerHeight;
    c.cartel.style.transform = `translate(${clamp(x, marge, innerWidth - w - marge).toFixed(1)}px,${clamp(y, 20, innerHeight - c.cartel.offsetHeight - 28).toFixed(1)}px)`;
  }
}

/* ---------- gestes ---------- */
let souris = false, repos = 0, sens = 0, vitesseV = 0; const cible = { x: 9, y: 9, survol: false, focus: -1, bouton: -1, doigt: -1, plaque: -1 }, geste = new Map(), vu = () => $('aide-tourner').classList.add('vu');
const nx = e => e.clientX / innerWidth * 2 - 1, ny = e => 1 - e.clientY / innerHeight * 2;
const avance = d => { S.cible = clamp(S.cible + d, S.min, S.n - 1); S.ouverture = 1; repos = 0; if (d) sens = Math.sign(d); vu(); };
toile.addEventListener('pointerdown', e => {
  toile.setPointerCapture(e.pointerId); souris = true; mission = null; if (E.ouvert) return E.ferme(); if (lieu === 'examen') return X.bas(e);
  geste.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, doigt: e.pointerType !== 'mouse', loin: 0, v: 0 }); if (e.pointerType !== 'mouse') cible.doigt = S.viseA(nx(e), ny(e));
});
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { if (libre >= 0) for (const M of D.actif ? D.camps.map(c => c.M) : [S.cages[libre]?.M]) M?.pousse((nx(e) - cible.x > 1 ? 0 : nx(e) - cible.x) * 5); cible.x = nx(e); cible.y = ny(e); cible.survol = e.target === toile; S.souris = [cible.x, cible.y]; } });
document.documentElement.addEventListener('pointerleave', () => { cible.survol = false; S.souris = [0, 0]; });
toile.addEventListener('pointermove', e => {
  if (lieu === 'examen') { const d = X.bouge(e, !temps.cible); if (d) { defile(-d / innerHeight * 1.7); vitesseV = vitesseV * .6 - d / innerHeight * .7; } return; }
  const g = geste.get(e.pointerId); if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; g.x = e.clientX; g.y = e.clientY; g.loin = Math.max(g.loin, Math.hypot(g.x - g.x0, g.y - g.y0)); if (g.loin < 7) return;
  if (lieu === 'passage') { if (!temps.cible) { flot.ac = clamp(flot.ac - dx * 3 / Math.min(innerWidth, 900), -2.9, 2.9); flot.hc = clamp(flot.hc + dy * .0022, -.35, .9); } return; } // figés en plein vol, on tourne autour des éclats
  const k = 2.6 / Math.min(innerWidth, 900), max = temps.cible ? 1.05 : 2.7; S.orbiteCible = clamp(S.orbiteCible - dx * k, -max, max); // figé, on peut passer derrière la cage
  if (g.doigt && temps.cible) { avance(-dy / innerHeight * 1.25); g.v = g.v * .6 - dy / innerHeight * .5; cible.doigt = -1; } else S.hautCible = clamp(S.hautCible + dy * .0022, -.8, 1);
});
const lache = e => {
  if (lieu === 'examen') { const p = X.haut(e); if (p?.sens === 'defile') defile(clamp(vitesseV * 4, -.6, .6)); vitesseV = 0; return; } const g = geste.get(e.pointerId); geste.delete(e.pointerId); cible.doigt = -1; if (!g || lieu !== 'salle') return;
  if (e.type === 'pointerup' && g.loin < 7) { const j = E.viseA(nx(e), ny(e)), i = S.viseA(nx(e), ny(e)); if (j >= 0) E.ouvre(j, { mur: true }); else if (i >= 0) { sens = 0; Math.abs(S.p - i) < .5 ? libere(i) : S.va(i); } } else if (g.doigt) avance(clamp(g.v * 3, -.6, .6));
};
toile.addEventListener('pointerup', lache); toile.addEventListener('pointercancel', lache);
addEventListener('wheel', e => { if (E.ouvert) { if (!E.dom.contains(e.target) || e.ctrlKey) e.preventDefault(); return; } e.preventDefault(); mission = null; if (lieu === 'passage') return; if (lieu === 'examen') { e.ctrlKey ? X.molette(e) : defile(clamp(e.deltaY, -140, 140) * (e.deltaMode ? 30 : 1) * .0014); } else avance(clamp(e.deltaY, -140, 140) * (e.deltaMode ? 30 : 1) * .0016); }, { passive: false });
toile.addEventListener('dblclick', e => lieu === 'examen' && !E.ouvert && X.double(e));
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape') { mission = null; return E.ouvert ? E.ferme() : A.ouvert ? A.ferme(true) : D.ouvert ? D.ferme(true) : D.actif ? (souris = false, separe()) : encage(); } if (E.ouvert) return;
  if (e.target.closest?.('input')) return; if (e.key === 'n' || e.key === 'N') { if (!e.repeat) nuitJour(); return; } if (e.key === 's' || e.key === 'S') { if (!e.repeat) sonne(); return; } if (lieu === 'passage') return;
  if (lieu === 'examen') { const V = voy(), i = Math.round(V.cible), v = { ArrowDown: i + 1, PageDown: i + 1, ArrowUp: i - 1, PageUp: i - 1, Home: 0, End: V.fin }[e.key]; if (v !== undefined) { if (!V.saut) vers(clamp(v, 0, V.fin)); e.preventDefault(); } else if (X.touche(e)) { vu(); e.preventDefault(); } return; }
  const i = Math.round(S.cible), v = { ArrowDown: i + 1, ArrowRight: i + 1, PageDown: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, PageUp: i - 1, Home: 0, End: S.n - 1 }[e.key]; if (v === undefined) return; sens = 0; S.va(v < 0 ? S.min : v); vu(); e.preventDefault();
});
// un clic de souris rend la main à la scène, pour que la barre d'espace fige le temps au lieu de rappuyer sur le bouton ; au clavier, le bouton garde le focus
bDem.addEventListener('click', e => { const V = voy(); file(V.p < .5 || V.p > V.fin - .5 ? V.rang('eclatee') : V.fin, e); });
bSuiv.addEventListener('click', e => { suite = libre + 1; souris = e.detail > 0; encage(); });
bEnc.addEventListener('click', e => { souris = e.detail > 0; D.actif ? separe() : encage(); });

/* ---------- temps figé : tant qu'on maintient ---------- */
const figeRaisons = new Set(), bFiger = $('figer');
function fige(raison, oui) { oui ? figeRaisons.add(raison) : figeRaisons.delete(raison); const f = figeRaisons.size > 0; temps.cible = f ? 0 : 1; bFiger.classList.toggle('tenu', f); if (f) $('aide-figer').classList.add('vu'); }
addEventListener('keydown', e => { if (e.code !== 'Space' || e.target.closest?.('button, a, input, select, textarea')) return; e.preventDefault(); if (!e.repeat) fige('espace', true); });
addEventListener('keyup', e => { if (e.code === 'Space') fige('espace', false); });
bFiger.addEventListener('pointerdown', e => { e.preventDefault(); fige('bouton', true); bFiger.setPointerCapture(e.pointerId); });
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) bFiger.addEventListener(k, () => fige('bouton', false));
bFiger.addEventListener('contextmenu', e => e.preventDefault());
bFiger.addEventListener('keydown', e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); fige('clavier', true); } });
for (const k of ['keyup', 'blur']) bFiger.addEventListener(k, () => fige('clavier', false));
// si la fenêtre perd la main pendant l'arrêt, on ne reste pas figé
const relache = () => { for (const x of [...figeRaisons]) fige(x, false); geste.clear(); }; addEventListener('blur', relache); document.addEventListener('visibilitychange', () => document.hidden && relache());

/* ---------- l'éclairage des montres ---------- */
let face = 0;
function contre(ds) { // le ciel des reflets tourne avec l'œil, pour que la lumière reste derrière ; au survol, un peu plus de face pour lire l'heure
  const c = S.cages[S.proche()], a = Math.atan2(cam.position.x - c.x, cam.position.z - c.z); reglagePierres.tourne.value -= a; ambiance(c);
  face = damp(face, S.vise >= 0 && S.cages[S.vise].M ? 1 : 0, 4, ds); cle.intensity = (1.3 + .15 * face) * (1 - noir); cle.position.set(cam.position.x - 5, 13, cam.position.z + 2); cle.target.position.set(c.x, 4.6, c.z); cle.target.updateMatrixWorld(); for (const k of S.cages) if (k.M) eclaire(k, LUMIERES.salle.force * (1 - .12 * face), LUMIERES.salle.fond, a);
}

/* ---------- entre la salle et l'examen ---------- */
const P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), CENTRE = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), QF = new THREE.Quaternion(), DROITE = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0), LA = new THREE.Matrix4();
const tanF = f => Math.tan(f * Math.PI / 360), deg = t => Math.atan(t) * 360 / Math.PI;
function dehors() {
  const dt = temps.dt, c = S.cages[libre], avant = B.tau;
  if (voile.sens && calme) { voile.v = clamp(voile.v + voile.sens * temps.ds / .5); if (voile.v >= 1) { voile.sens = -1; B.tau = B.sens > 0 ? DUREE : 0; if (B.sens < 0) X.V.remets(); } else if (voile.v <= 0) { voile.sens = 0; arrive(); if (lieu === 'salle') return; } } // sans mouvement : un simple passage par le noir
  else if (B.sens) { B.tau = clamp(B.tau + B.sens * temps.ds * (B.sens < 0 ? 1.2 : 1), 0, DUREE); if ((avant < RUPTURE) !== (B.tau < RUPTURE)) c.cage.onde(B.sens > 0 ? 1.5 : .8); }
  const p = partition(B.tau), k = p.pose; c.lib = p; const cede = B.tau >= RUPTURE;
  reflete(cede ? 'examen' : 'salle'); for (const q of S.cages) if (q.M && q.i !== libre) q.M.groupe.visible = q.cage.halo.visible = !cede; /* sur téléphone, l'œil recule au-delà de la salle voisine : son halo ferait un voile */ if (D.actif) { const b = D.camps[1].cage; b.lib = p; b.M.groupe.visible = true; } // l'éclair cache le changement
  U.salle.value = p.salle; const nx = Math.sin(az), nz = Math.cos(az); U.coupe.value.set(nx, 0, nz, c.x * nx + c.z * nz + p.coupe); S.air.enabled = B.tau < DUREE - .2;

  /* la caméra : de la salle, elle plonge dans les éclats jusqu'à la montre, puis recule et découvre le nom */
  CENTRE.set(c.x, MILIEU_Y, c.z); let fa = 40; if (B.tau < DUREE) { S.camera(dt); P1.copy(cam.position); Q1.copy(cam.quaternion); fa = tanF(cam.fov); }
  if (fondu.sens) { fondu.v = clamp(fondu.v + fondu.sens * temps.ds / .35); if (fondu.v >= 1) { fondu.sens = -1; if (lieu === 'examen') fondu.fait?.(); else X.V.remets(); X.vue.cap = X.vue.site = X.vue.vc = X.vue.vs = 0; } else if (fondu.v <= 0) fondu.sens = 0; }
  A.anime(dt); X.vue.cote = Math.max(A.part, D.part); D.anime(temps); if (D.rendue) D.lache(); // elle est repartie : on reprend l'examen là où il en était
  if (D.actif) D.camera(temps, dt); else { X.anime(temps, B.sens < 0 ? 2.2 : 1); if (c.cage.etat.ouv > 0) c.M.ouvre(c.cage.etat.ouv); X.camera(temps, lieu === 'passage' ? temps.ds : dt); }
  const V = voy(), face = D.actif ? D.camps[1] : null, dist = face ? D.distance : X.distance;
  if (B.tau < DUREE) {
    const u = p.approche, v = p.recul, fc = tanF(cam.fov), loin = 5.6 / clamp(cam.aspect / 1.3, .5, 1), fb = tanF(46); P2.set(CENTRE.x + nx * loin + nz * .9, MILIEU_Y - .7, CENTRE.z + nz * loin - nx * .9);
    Q2.setFromRotationMatrix(LA.lookAt(P2, CENTRE, HAUT)); P1.lerp(P2, u); Q1.slerp(Q2, u); P2.copy(cam.position); Q2.copy(cam.quaternion); cam.position.copy(P1).lerp(P2, v); cam.quaternion.copy(Q1).slerp(Q2, v); cam.fov = deg(lerp(lerp(fa, fb, u), fc, v));
    const T = B.tau - RUPTURE; if (!calme && T > 0) { const s = .07 * Math.exp(-T * 5); cam.position.x += Math.sin(T * 71) * s; cam.position.y += Math.sin(T * 93 + 1) * s; }
  }
  if (temps.cible) { flot.ac = damp(flot.ac, 0, 3, dt); flot.hc = damp(flot.hc, 0, 3, dt); } flot.a = damp(flot.a, flot.ac, 6, dt); flot.h = damp(flot.h, flot.hc, 6, dt);
  if (Math.abs(flot.a) + Math.abs(flot.h) > 1e-3) {
    P2.copy(cam.position).sub(CENTRE); const d0 = P2.length(), d = lerp(d0, clamp(d0, 7.5, 11), smooth(0, .3, Math.abs(flot.a))); DROITE.set(P2.z, 0, -P2.x).normalize(); QF.setFromAxisAngle(HAUT, flot.a).multiply(Q2.setFromAxisAngle(DROITE, -flot.h)); P2.applyQuaternion(QF).multiplyScalar(d / d0);
    cam.position.copy(CENTRE).add(P2); cam.position.y = Math.max(.7, cam.position.y); cam.quaternion.premultiply(QF); cam.fov = deg(Math.min(.7, tanF(cam.fov) * d0 / d));
  }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();

  /* la montre quitte sa lumière, fait un tour complet et s'arrête de face */
  S.anime(temps); if (B.tau < DUREE) X.melange(c.pivot, c.recul, k, p.tour); if (libre < U.inverses.value.length) U.inverses.value[libre].copy(c.M.groupe.matrixWorld).invert();
  const noirci = c.nuit > .5 ? smooth(.5, 1, c.nuit) : 0; B.joue(B.tau, face ? smooth(0, .3, D.part2) / .88 : Math.max(1 - V.lis('nom'), X.vue.cote), noirci); R.maj(lieu === 'examen' && !face && !E.ouvert); D.maj(!E.ouvert, noirci);

  /* sa lumière : celle de la salle cède la place à une lumière qui n'est que pour elle */
  const a = Math.atan2(cam.position.x - c.x, cam.position.z - c.z), L1 = LUMIERES.salle, L2 = LUMIERES.examen; reglagePierres.tourne.value -= a; ambiance(c); for (const q of S.cages) if (q.M && (q === c || !cede)) eclaire(q, lerp(L1.force, L2.force, k), lerp(L1.fond, L2.fond, k), a); if (face) eclaire({ M: face.M, nuit: c.nuit }, L2.force, L2.fond, a); sc.fog.density = reglagePierres.brume.value = DENSITE * (1 - k) + V.lis('brume') / dist * k; const flou = lieu === 'examen' || B.sens < 0 ? V.lis('flou') * k * (1 - smooth(0, .4, E.part)) : 0; const lu = smooth(.4, 1, E.part); img.fin.tirs.value = lu ? 16 : 36; img.fin.net.value.set(lu ? .5 * lu : flou / X.vue.zoom, lu ? E.loin : face ? D.loin + V.lis('av') : cam.position.distanceTo(X.groupe.position), cam.near, cam.far); img.vues.parts = D.parts; img.fin.couture.value.set(...D.couture); S.sol.onBeforeRender = D.parts ? repose : miroite; // de près, l'eau est loin : elle garde son dernier reflet
  // pendant la lecture, la plaque est nette et la montre fond derrière elle
  cle.intensity = (lerp(1.3, 1.6, k) + 2.2 * p.eclair + (face ? 1.4 * D.eclair : 0)) * (1 - noir); P1.set(cam.position.x - 5, 13, cam.position.z + 2); X.groupe.localToWorld(P2.set(-3, 6, 7)); cle.position.copy(P1).lerp(P2, k); cle.target.position.copy(CENTRE); cle.target.updateMatrixWorld();
  img.fin.plonge.value = calme ? 0 : p.plonge * temps.vitesse * (B.sens < 0 ? .6 : 1); img.fin.noir.value = smooth(0, 1, Math.max(voile.v, fondu.v)); img.halo.strength = lerp(lerp(.20, .10, k), .20, noir) + .25 * p.eclair + (face ? .22 * D.eclair : 0); if (lieu === 'passage' || D.sens) img.prochain = temps.reel + 1; // pas de changement de finesse en plein vol
  const bout = V.p > V.fin - .5; $('aide').classList.toggle('vu', X.vue.zoomCible > 1.25 || V.p > .3); X.nomme();
  if (lieu === 'examen') {
    reposV += dt; if (reposV > .35 && !X.vue.tient && !V.saut) V.cible = damp(V.cible, cale(V.cible, sensV, 0, V.fin), 6, dt);
    const les = face ? 'les montres' : 'la montre', mot = V.p < .5 || bout ? `Démonter ${les}` : `Remonter ${les}`; if (bDem.textContent !== mot) bDem.textContent = mot; bSuiv.hidden = !bout || !!face || !S.cages[libre + 1]?.fiche;
  }
  if (B.sens && !calme && (B.sens > 0 ? B.tau >= DUREE : B.tau <= 0)) arrive();
}

/* ---------- la boucle ---------- */
const estEtroit = () => innerWidth < 860 || innerWidth / innerHeight < 1.3 || estCouche(), estCouche = () => innerHeight < 520 && innerWidth / innerHeight >= 1.4; // couché : un téléphone tenu en largeur
function taille() { cam.aspect = innerWidth / innerHeight; document.body.classList.toggle('etroit', estEtroit()); document.body.classList.toggle('couche', estCouche()); marge = estCouche() ? Math.max(20, bNuit.getBoundingClientRect().left) : 28; MARGE.x = estCouche() ? marge - 6 : 12; document.body.classList.toggle('debout', X.debout()); img.taille(); nommeLivre(); }
img.surTaille = (w, h) => S.miroir(...[w, h].map(v => Math.round(v * (leger ? .3 : doigt ? .42 : .5))));
addEventListener('resize', () => { taille(); nomme(); D.compose(); }); taille(); installe('salle'); if (retour) { S.va(retour.i); S.p = retour.i; if (retour.nuit) nuitJour(true); }
let n = 0, vraie = 0, decale = 0, cachee = false; const miroite = S.sol.onBeforeRender, repose = () => {};
function joue(ms) {
  if (window.journal?.repos?.(ms)) return; // l'essai à vide du journal
  temps.avance((vraie = ms) + decale); const dt = temps.dt; img.fin.fige.value = 1 - temps.vitesse; reglagePierres.tourne.value = Math.sin(temps.scene * .22) * .35;
  if (n > 2 && lieu !== 'passage') S.batit(); // les montres suivantes arrivent pendant qu'on regarde la première
  if (lieu !== 'salle') { dehors(); E.anime(temps, B.tau < RUPTURE + 1); }
  else {
    img.fin.noir.value = 0;
    // le parcours s'arrête de lui-même devant une cage
    repos += dt; if (repos > .5 && !geste.size) { // un petit geste suffit pour aller à la suivante, dans le sens où l'on pousse
      const a = sens > 0 ? Math.min(S.n - 1, Math.ceil(S.cible - .12)) : S.cible < -.12 ? S.min : sens < 0 ? Math.floor(S.cible + .12) : Math.round(S.cible); S.cible = damp(S.cible, a, 2.4, dt); } if (!geste.size && temps.cible) { S.orbiteCible = damp(S.orbiteCible, 0, 1.6, dt); S.hautCible = damp(S.hautCible, 0, 1.6, dt); }
    E.vise = E.ouvert ? -1 : cible.plaque >= 0 ? cible.plaque : cible.survol && !geste.size && cible.bouton < 0 ? E.viseA(cible.x, cible.y) : -1;
    const v = E.ouvert || E.vise >= 0 ? -1 : cible.focus >= 0 ? cible.focus : cible.bouton >= 0 ? cible.bouton : cible.doigt >= 0 ? cible.doigt : cible.survol && !geste.size ? S.viseA(cible.x, cible.y) : -1; S.vise = v >= 0 && Math.abs(S.p - v) < 1.3 ? v : -1; toile.style.cursor = (S.vise >= 0 && cible.focus < 0) || E.vise >= 0 ? 'pointer' : '';
    S.camera(dt); cam.updateMatrixWorld(); S.eloigne(); S.anime(temps); E.anime(temps, true); S.sol.onBeforeRender = E.part > .97 ? repose : miroite; /* derrière la page, floue et sombre, l'eau garde son dernier reflet */ contre(temps.ds); img.fin.net.value.set(.5 * smooth(.2, 1, E.part), E.loin, cam.near, cam.far); img.fin.tirs.value = 16; img.halo.strength = lerp(.20, .26, noir); placeCartels();
  }
  // la première image, encore cachée, prépare les éclats et le nom : rien ne doit accrocher au premier clic
  if (!n) { if (!cachee) B.compose(catalogue[0].nom, X.cadre()); B.joue(DUREE - .8); E.prepare(true); } if (E.bouge) img.prochain = temps.reel + 1; if (doigt && !cachee) S.saut = lieu === 'salle' ? 2 : 3; /* moins de travail, moins de chaleur : un téléphone chaud est ralenti par son système */ S.trie(); img.rendu(dt, temps.reel); if (!n) { B.joue(0); E.prepare(false); } if (cachee) return; n++; window.journal?.image(n, img, r, ms); if (n === 2) { if (doigt && eteinte()) throw new Error('image noire'); suivi.met('relu', false); { const s = $('seuil'); s?.classList.add('passe'); setTimeout(() => s?.remove(), 1500); /* sinon un lecteur d'écran l'annoncerait encore */ } document.body.classList.remove('ouvre'); toile.classList.add('pret'); banc.ouverture = Math.round(performance.now()); } banc.images = n; if (mission && lieu === 'salle' && !E.ouvert) suis(); N.anime();
}
// prise pour les essais dans la console : captives.pose(cap, site, zoom), captives.S.va(1), captives.passe(5) déroule cinq secondes même si la page est cachée
const banc = window.captives = { THREE, S, X, B, E, A, D, N, U, nuit: nuitJour, async passe(s, pas = .04) { for (let i = 0; i < s / pas; i++) { decale += pas * 1000; joue(vraie); if (i % 8 === 7) await new Promise(ok => setTimeout(ok)); } }, stop(oui) { temps.cible = temps.vitesse = oui ? 0 : 1; }, temps, img, cam, sc, r, libere, encage, get lieu() { return lieu; }, get M() { return S.cages[Math.max(0, libre)].M; }, images: 0, vue: X.vue, va: i => D.actif ? D.va(i) : X.va(i), duel: j => provoque(j), separe, pose(c, s, z = 1) { Object.assign(X.vue, { cap: c, site: s, vc: 0, vs: 0, zoom: z, zoomCible: z, x: 0, y: 0, xc: 0, yc: 0, libre: 0, fige: true, vers: null }); } };

/* ---------- l'ouverture ---------- */
// Chaque matière est un petit programme que la carte graphique doit traduire avant de s'en servir. Une par une, la page restait noire et bloquée : plus de dix secondes dans Safari à la première visite.
// On les demande donc toutes d'un coup, par une image « à blanc » qui ne dessine rien ; elles se traduisent côte à côte, et la page reste libre de montrer l'attente.
async function prepare() {
  const vide = new THREE.Scene(), dessine = r.render; r.render = (s, c) => r.compile(s, c, s.isScene ? s : vide); try { img.passe(); } finally { r.render = dessine; }
  const seuil = $('seuil'), part = v => seuil?.style.setProperty('--part', v), P = r.info.programs; window.journal?.note(`${P.length} matières demandées`);
  await new Promise(ok => { const va = () => { const n = P.filter(p => p.isReady()).length; part(.7 * n / P.length); n < P.length ? setTimeout(va, 40) : ok(); }; va(); }); window.journal?.note('matières prêtes');
  // reste à les poser une première fois : tout ensemble, la page se figeait encore près de deux secondes. On dessine donc la salle en douze images cachées, quelques objets chacune ; le sol y est toujours, pour préparer aussi les reflets
  const O = [], rang = new Map(), T = document.hidden ? 1 : 12; sc.traverse(o => { if (o.material && o !== S.sol) O.push([o, o.layers.mask]); }); for (const [o] of O) if (!rang.has(o.material)) rang.set(o.material, rang.size % T);
  cachee = true; for (const [o] of O) o.layers.mask = 0;
  for (let k = 0; k < T; k++) {
    const ici = O.filter(([o]) => rang.get(o.material) === k); for (const [o, m] of ici) o.layers.mask = m; joue(performance.now()); for (const [o] of ici) o.layers.mask = 0;
    part(.7 + .3 * (k + 1) / T); await new Promise(ok => { requestAnimationFrame(ok); setTimeout(ok, 90); });
  }
  for (const [o, m] of O) o.layers.mask = m; cachee = false; img.moyenne = 1 / 60; img.prochain = temps.reel + 2; window.journal?.note('salle prête');
}
prepare().then(() => r.setAnimationLoop(joue), e => setTimeout(() => { throw e; })); // une panne ici se traite comme une panne en pleine image : version légère, puis message
