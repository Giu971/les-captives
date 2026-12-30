// Duel : deux montres côte à côte, démontées par le même défilement, pièce en face de pièce. Sur un écran étroit, l'une au-dessus de l'autre.
// Rien ici ne dépend d'une montre en particulier. Une fiche apporte ses mesures et ses phrases (duel) ; sans elles, le duel compare ce qu'il sait calculer.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth, ease, TAU } from './outils.js';
import { habille } from './brume.js';
import { MILIEU_Y } from './stase.js';
import { LETTRES, FOND, DEVANT } from './liberation.js';
import { voyage, PIECES } from './voyage.js';
import { dit as habit } from './atelier.js';

const ENTREE = 2.5, CHOC = .62; // la durée de l'arrivée ; l'instant où les deux montres se font face
const COTES = [-1, 1], TITRES = { eclatee: 'Vue éclatée', boitier: 'Le boîtier', cadran: 'Le cadran', energie: 'L’énergie', rouage: 'Le rouage', coeur: 'Le cœur', dos: 'Le dos' };
// où mène chaque nom, au milieu de la vue éclatée
const MENE = { verre: 'boitier', lunette: 'boitier', boitier: 'boitier', fond: 'dos', platine: 'dos', ponts: 'dos', rotor: 'dos', minutes: 'cadran', cadran: 'cadran', minuterie: 'cadran', barillet: 'energie', centre: 'rouage', moyenne: 'rouage', secondes: 'rouage', echappement: 'coeur', ancre: 'coeur', flocon: 'coeur', balancier: 'coeur' };
const el = (nom, props = {}, ...dedans) => { const e = Object.assign(document.createElement(nom), props); e.append(...dedans); return e; }, NS = 'http://www.w3.org/2000/svg';
const nombre = x => x.toLocaleString('fr-FR'), lie = t => t.replace(/ ([:;!?])/g, '\u00a0$1');

// ce que le mouvement suffit à dire ; la fiche complète ou remplace
function mesures(f) {
  const n = f.mouvement.cadence ?? 8, q = f.mouvement.quartz;
  return { cadran: [nombre(n), 'pas de la trotteuse par seconde'], energie: q ? null : [nombre(f.reserve ?? 48), 'heures de marche'], rouage: [nombre(q ? 30 : n * 1.5), 'tours par minute, au plus rapide'], coeur: q ? [nombre(32768), 'vibrations par seconde'] : [nombre(n * 3600), 'alternances par heure'], ...f.duel?.mesures };
}
// une phrase par étape : elle est écrite dans la fiche de l'une ou de l'autre. {santos.gemmes} : l'habit du moment d'une des deux
function phrase(a, b, etape) {
  const [f, g] = [a.fiche, b.fiche], t = f.duel?.contre?.[g.id]?.[etape] ?? g.duel?.contre?.[f.id]?.[etape];
  if (t) return lie(t.replace(/\{(\w+)\.(\w+)\}/g, (_, id, quoi) => habit(`{${quoi}}`, (f.id === id ? a : b).tenue)));
  const [m, n] = [mesures(f)[etape], mesures(g)[etape]]; return m && n ? lie(`${f.nom} : ${m.join(' ').trim()}. ${g.nom} : ${n.join(' ').trim()}.`) : '';
}

export function duel(scene, cam, X, { hote, section, nav, jauge, noms, calme = false, cages, police, va, quand }) {
  const G = new THREE.Group(); G.visible = false; scene.add(G);
  // place : où elle se tient, tournée vers l'œil ; pivot : l'angle du plan et la main du visiteur
  const C = COTES.map(cote => { const place = new THREE.Group(), pivot = new THREE.Group(); place.add(pivot); G.add(place); return { cote, place, pivot, M: null, V: null, flux: null, regle: null, cage: null }; });
  const voyages = new Map(), oeil = new THREE.Vector3(), but = new THREE.Vector3(), P = new THREE.Vector3(), debout = X.debout;
  let e = 0, sens = 0, choc = 9, distance = 15, d = 15, serre = 0, rendue = false, adieu = false;
  const voy = (M, cote) => { const k = M.fiche.id + cote; if (!voyages.has(k)) voyages.set(k, voyage(M.fiche, cote)); return voyages.get(k); };
  // la demi-hauteur cadrée : chaque montre doit tenir dans sa moitié
  const cadre = v => { const h = Math.exp(v.lis('demi')), l = v.lis('large'), x = Math.abs(v.lis('dx')); return Math.max(h, l / cam.aspect / (debout() ? 1 : Math.min(x, 1 - x) || .5)); };

  /* ----- les deux noms, immenses, derrière elles ----- */
  const enseignes = C.map(() => {
    const toile = document.createElement('canvas'), carte = new THREE.CanvasTexture(toile), u = { carte: { value: carte }, force: { value: 0 }, nuit: { value: 0 }, couleur: { value: new THREE.Color() }, lueur: { value: new THREE.Color() }, dim: { value: new THREE.Vector2(1, 1) }, decale: { value: 0 } }; carte.anisotropy = 8; carte.colorSpace = THREE.NoColorSpace;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 96, 1), habille(LETTRES, u, { defines: { DEVANT }, transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide })); o.frustumCulled = false; o.renderOrder = -1; o.visible = false; G.add(o); return { toile, carte, u, o, x: toile.getContext('2d') };
  });
  // le pied des lettres juste derrière le haut du bracelet : on les lit, et la montre reste devant. Un nom court ne doit pas écraser un nom long
  function compose() {
    if (!C[0].M || debout()) return; const v = C[0].V, v0 = { lis: k => v.plan0(k) }, D = cadre(v0), a = Math.tan(v0.lis('angle') * Math.PI / 360), l = D / a + v0.lis('av'), s = (l + FOND) / l, dy = v0.lis('dy') * D, X0 = Math.abs(v0.lis('dx')) * D * cam.aspect;
    const noms = C.map(c => [...(c.M.fiche.geant ?? c.M.fiche.nom).toLocaleUpperCase('fr')]), Q = enseignes[0].x; Q.font = '100px "Six Caps", "Familjen Grotesk", sans-serif'; const cap = Q.measureText('H').actualBoundingBoxAscent || 90, W = noms.map(T => T.map(c => Q.measureText(c).width / cap + .045)), large = W.map(w => w.reduce((p, q) => p + q, 0));
    const pied = (2.86 + dy) * s, tient = large.map(w => 2 * Math.min(X0 * .95, D * cam.aspect - X0 - .2) * s / w), hauts = tient.map(h => Math.min((D * .965) * s - pied, h, Math.min(...tient) * 1.4));
    enseignes.forEach((n, j) => {
      const haut = hauts[j], lt = haut * large[j] + .8, H = haut + .8, px = 100, k = Math.min(2048, Math.ceil(lt * px)) / lt, x = n.x; n.toile.width = Math.round(lt * k); n.toile.height = Math.ceil(H * k); x.fillStyle = '#000'; x.fillRect(0, 0, n.toile.width, n.toile.height); x.fillStyle = '#fff'; x.font = `${100 * haut * k / cap}px "Six Caps", "Familjen Grotesk", sans-serif`; x.textBaseline = 'alphabetic';
      let u = .4; noms[j].forEach((c, i) => { x.fillText(c, (u + haut * .0225) * k, (H - .4) * k); u += haut * W[j][i]; }); n.carte.dispose(); n.carte.needsUpdate = true;
      n.o.scale.set(lt, H, 1); n.u.dim.value.set(lt, H); n.o.position.set(COTES[j] * X0 * s, pied - .4 + H / 2, -FOND); n.u.couleur.value.copy(C[j].cage.jour); n.u.lueur.value.copy(C[j].cage.lueur);
    });
  }
  police?.then(compose);

  /* ----- le texte : une phrase au milieu, une mesure de chaque côté ----- */
  const camp = () => { const h = el('h3'), b = el('b'), s = el('span'), p = el('p', { className: 'chiffre' }, b, s); return { h, b, s, p, dom: el('div', { className: 'camp' }, h, p) }; }, camps = [camp(), camp()], h = el('h2'), p = el('p'), mot = el('div', { className: 'mot' }, h, p); mot.setAttribute('aria-live', 'polite'); section.append(camps[0].dom, mot, camps[1].dom);
  let ici = -2, habits = '', points = [];
  /* ----- la vue éclatée : les noms au milieu, un trait vers chacune ----- */
  const svg = document.createElementNS(NS, 'svg'), boite = el('div', { className: 'noms epine' }); boite.append(svg); boite.inert = true; noms.append(boite); let rangs = [];
  for (const [k, oui] of [['pointerover', true], ['pointerout', false], ['focusin', true], ['focusout', false]]) boite.addEventListener(k, () => { if (e > 0) X.vue.lit = oui; });
  function nommeTout() {
    for (const r of rangs) for (const q of r.t) { q.t.remove(); for (const l of q.traits) l.p.remove(); } const L = C.map(c => new Map(c.M.noms.map(n => [n.cle, n])));
    rangs = PIECES.filter(k => L.some(m => m.has(k))).map(cle => {
      const [a, b] = L.map(m => m.get(cle)), un = a && b && a.nom === b.nom, textes = un ? [[a.nom, 0, [0, 1]]] : [a && [a.nom, -1, [0]], b && [b.nom, 1, [1]]].filter(Boolean);
      return { cle, n: [a, b], t: textes.map(([nom, cote, vers]) => { const t = el('button', { type: 'button', textContent: nom }), traits = vers.map(j => { const p = document.createElementNS(NS, 'path'); svg.append(p); return { j, p }; }); t.addEventListener('click', ev => va(C[0].V.plans.findIndex(q => q.etape === MENE[cle]), ev)); for (const [k, o] of [['pointerenter', 'add'], ['pointerleave', 'remove']]) t.addEventListener(k, () => { for (const l of traits) l.p.classList[o]('vif'); }); boite.append(t); return { t, cote, traits, w: 0, h: 0 }; }) };
    });
    mesure();
  }
  const mesure = () => { for (const r of rangs) for (const q of r.t) { q.w = q.t.offsetWidth; q.h = q.t.offsetHeight; } }; addEventListener('resize', mesure);
  function nomme() {
    const V = C[0].V, i = V.rang('eclatee'), f = sens < 0 || debout() || .41 * cam.aspect - 340 / innerHeight < .2 /* pas la place entre les deux */ || X.vue.zoomCible > 1.6 ? 0 : V.pres(i); boite.style.opacity = f; if (boite.inert !== f < .5) boite.inert = f < .5; if (f < .01) return;
    const W = innerWidth, H = innerHeight, k = H / 2 / Math.tan(cam.fov * Math.PI / 360), O = (c, n) => { P.set(n.x, n.y, n.piece.position.z + n.z).applyMatrix4(c.M.groupe.matrixWorld).applyMatrix4(cam.matrixWorldInverse); const z = -P.z; return [W / 2 + P.x * k / z - c.cote * n.r * k / z, H / 2 - P.y * k / z]; };
    for (const r of rangs) { r.o = r.n.map((n, j) => n && O(C[j], n)); const y = r.o.filter(Boolean).map(o => o[1]); r.y = y.reduce((a, b) => a + b) / y.length; }
    const N = [...rangs].sort((a, b) => a.y - b.y); for (let t = 0; t < 24; t++) { for (let i = 1; i < N.length; i++) { const x = 25 - (N[i].y - N[i - 1].y); if (x > 0) { N[i - 1].y -= x / 2; N[i].y += x / 2; } } N[0].y = Math.max(N[0].y, 24); }
    for (const r of rangs) for (const q of r.t) {
      const x = q.cote < 0 ? W / 2 - 9 - q.w : q.cote > 0 ? W / 2 + 9 : W / 2 - q.w / 2; q.t.style.transform = `translate(${x.toFixed(1)}px,${(r.y - q.h / 2).toFixed(1)}px)`;
      for (const l of q.traits) { const o = r.o[l.j], a = l.j ? x + q.w + 7 : x - 7, loin = (l.j ? 1 : -1) * 14; l.p.setAttribute('d', `M${a.toFixed(1)} ${r.y.toFixed(1)}h${loin}L${o[0].toFixed(1)} ${o[1].toFixed(1)}`); }
    }
  }

  /* ----- le choix de l'adversaire ----- */
  const liste = el('ul'), fermer = el('button', { type: 'button', className: 'fermer', textContent: 'Fermer' }), defi = el('section', { id: 'defi', inert: true }, el('h2', { id: 'defi-titre', textContent: 'Contre qui ?' }), liste, fermer); defi.setAttribute('aria-labelledby', 'defi-titre'); hote.append(defi); let ouvert = false;
  fermer.addEventListener('click', ev => D.ferme(!ev.detail));

  const D = {
    groupe: G, part: 0, dom: defi, camps: C, get actif() { return e > 0 || sens > 0; }, get sens() { return adieu ? -1 : sens; }, get part2() { return e; }, get V() { return C[0].V; }, get ouvert() { return ouvert; }, get distance() { return distance; }, get loin() { return d; }, get eclair() { return Math.exp(-choc * 5); },
    /* ----- choisir ----- */
    ouvre(i, clavier) {
      const autres = cages.filter(c => c.M && c.i !== i); if (autres.length < 2) return autres[0] && quand.choisi(autres[0].i, clavier);
      liste.replaceChildren(...autres.map(c => { const m = c.fiche.mouvement, b = el('button', { type: 'button' }, el('span', { className: 'nom', textContent: c.fiche.geant ?? c.fiche.nom }), el('span', { className: 'detail', textContent: m.quartz ? 'Quartz' : m.automatique ? 'Automatique' : 'Mécanique' })); b.addEventListener('click', ev => quand.choisi(c.i, !ev.detail)); return el('li', {}, b); }));
      ouvert = true; defi.classList.add('vue'); defi.inert = false; quand.ouvre(); if (clavier) liste.querySelector('button').focus({ preventScroll: true });
    },
    ferme(clavier = false) { if (!ouvert) return; ouvert = false; defi.classList.remove('vue'); defi.inert = true; quand.ferme(clavier); },

    /* ----- entrer et sortir ----- */
    // a : la cage de la montre libérée ; b : celle de son adversaire ; az : d'où on les regarde
    commence(a, b, az) {
      [a, b].forEach((cage, j) => { const c = C[j]; Object.assign(c, { cage, M: cage.M, V: voy(cage.M, c.cote), flux: X.grains(cage.M), regle: { ralenti: 1, choix: cage.M.mouvement.ralenti ?? .1, arme: false, coule: true } }); c.V.debout = debout(); c.V.remets(); c.V.avance(0, 1); c.pivot.add(c.M.groupe); c.M.groupe.add(c.flux.o); c.M.groupe.visible = true; });
      C[0].V.depuis(X.V.pose, 1.7); X.V.remets(); X.V.avance(0, 1); X.centre(); X.vue.lit = false; G.position.set(a.x, MILIEU_Y, a.z); G.rotation.y = az; G.visible = true; e = 0; sens = 1; choc = 9; rendue = adieu = false; compose(); nommeTout();
      nav.textContent = ''; points = C[0].V.chapitres.map(q => { const b = el('button', { type: 'button', textContent: q.nom }); b.addEventListener('click', ev => va(q.i, ev)); nav.append(b); return { ...q, b }; }); ici = -2;
      camps.forEach((c, j) => { c.h.textContent = C[j].M.fiche.nom; }); if (calme) { C[0].V.saut = null; e = 1; sens = 0; }
    },
    finit() {
      if (sens < 0 || !D.actif) return; if (calme) { D.va(0); for (const c of C) c.V.saut = null; X.V.remets(); e = 0; sens = 0; return rend(); }
      // démontées, elles se remontent d'abord : ensuite seulement l'adversaire s'en va
      const v = C[0].V; if (!adieu && (v.saut && v.saut.vers || v.p > .04 && v.p < v.fin - .04)) { for (const c of C) c.V.depuis(c.V.pose, 1.35); X.centre(); X.vue.lit = false; adieu = true; return; }
      adieu = false; sens = -1; e = Math.min(e, .9); X.V.debout = debout(); X.V.depuis(C[0].V.pose, 1.5); C[1].V.depuis(C[1].V.pose, 1.2); X.centre(); X.regle.ralenti = C[0].regle.ralenti;
    },
    va(i, duree) { if (sens < 0 || adieu) return; for (const c of C) c.V.va(i, duree); X.centre(); X.vue.lit = false; },
    // sans mouvement : tout de suite devant le plan i
    pose(i) { for (const c of C) { c.V.remets(); c.V.p = c.V.cible = i; } }, compose,

    /* ----- chaque image ----- */
    anime(temps) {
      const ds = temps.ds, avant = e; D.part = Math.abs(D.part - +ouvert) < 1e-3 ? +ouvert : damp(D.part, +ouvert, 4, temps.dt); rendue = false; if (!D.actif) return; choc += ds; if (adieu && !C[0].V.saut) D.finit();
      if (sens) { e = clamp(e + sens * ds / ENTREE * (sens < 0 ? 1.7 : 1)); if (sens > 0 && avant < CHOC && e >= CHOC) { choc = 0; quand.choc(); } if (e >= 1) sens = 0; }
      const [a, b] = C, v = sens < 0 ? X.V : a.V; if (sens >= 0) { b.V.cible = a.V.cible; if (!a.V.saut && !b.V.saut) { b.V.p = a.V.p; b.V.v = a.V.v; } } a.actif = v;
      for (const c of C) { const w = c === a ? v : c.V, q = w.plans[w.proche]; c.regle.arme = sens >= 0 && q.etape === 'energie' && w.pres(w.proche) > .6; X.vit(c.M, w, c === a && sens < 0 ? X.regle : c.regle, c.flux, temps, 1); }
      if (sens < 0 && e <= 0) { sens = 0; e = 0; rendue = true; }
    },
    // le même œil pour les deux : à l'arrivée, il part de là où regardait l'examen
    camera(temps, dt) {
      const [a, b] = C, v = a.actif, L = k => v.lis(k), vue = X.vue, q = ease.io(clamp(e / .85)), D0 = lerp(X.demi(v), cadre(sens < 0 ? b.V : v), q), t = cam.aspect; X.main(v, temps, dt);
      const pres = Math.min(1, D0 / 3.55), T = vue.t += temps.ds * (vue.allure = damp(vue.allure, vue.lit ? 0 : 1, vue.lit ? 14 : 2, dt)), k = vue.libre / Math.max(1, vue.zoom) * lerp(.22, 1, pres * pres), D1 = D0 / vue.zoom;
      cam.fov = L('angle'); cam.near = Math.min(.1, D0 * .1); cam.far = 200; cam.updateProjectionMatrix(); d = D1 / Math.tan(cam.fov * Math.PI / 360); distance = d + L('av'); const larg = lerp(clamp((t - .9) / .4), 1, q);
      const ou = w => [w.lis('dx') * D1 * t * larg, w.lis('dy') * D1], [ax, ay] = ou(v), [bx, by] = ou(b.V), x0 = -ax * (1 - q), y0 = -ay * (1 - q);
      // l'adversaire surgit du noir, fait un tour complet et freine net en face d'elle
      const f = 1 - ease.out5(clamp((e - .06) / .80)), recul = Math.exp(-choc * 4.2) * Math.sin(choc * 15) * .10;
      G.position.y = MILIEU_Y + L('haut'); G.updateMatrixWorld();
      C.forEach((c, j) => {
        const w = j ? b.V : v, px = j ? bx + 15 * f : ax * q, py = j ? by - (debout() ? 2 : -1.2) * f : ay * q, m = j ? 1 : q, s = c.cote, B = Math.sin(T * .31 + j) * .05 * k, A = Math.sin(T * .23) * (debout() ? .16 : -.14 * s) * lerp(-1, 1, q) * k;
        c.place.position.set(px + s * recul * .8, py + Math.sin(T * .5 + j * 1.9) * .04 * vue.libre * pres, -9 * (j ? f : 0)); c.place.rotation.set(Math.atan2(py - y0, distance) * m, -Math.atan2(px - x0, distance) * m, 0);
        c.pivot.rotation.set(w.lis('site') + vue.site + B, w.lis('cap') + vue.cap + A + (j ? -TAU * f : 0) - s * recul, 0); c.M.groupe.position.set(-w.lis('vx'), -w.lis('vy'), -w.lis('vz'));
      });
      G.updateMatrixWorld(true); cam.position.copy(G.localToWorld(oeil.set(x0, y0, distance))); cam.lookAt(G.localToWorld(but.set(x0, y0, 0))); cam.updateMatrixWorld(); for (const c of C) X.devant(c.M);
      // de près, elles déborderaient l'une sur l'autre : chacune reste dans sa part d'image, et l'image fond au noir entre les deux
      const ecart = debout() ? (ay - by) / 2 : Math.abs(ax), vaste = debout() ? 2.9 : 2.3; serre = smooth(vaste, vaste * .72, ecart) * smooth(.6, .85, e); D.couture = [serre, debout() ? .5 + (ay + by) / 4 / D1 : .5, debout() ? 1 : 0];
      const y = D.couture[1]; D.parts = serre > .001 ? { groupe: G, liste: C.map((c, j) => debout() ? { objet: c.place, x: 0, y: j ? 0 : y, l: 1, h: j ? y : 1 - y } : { objet: c.place, x: j ? .5 : 0, y: 0, l: .5, h: 1 }) } : null;
    },
    couture: [0, .5, 0], parts: null,
    // les noms, les phrases, les mesures ; nuit : de 0 à 1
    maj(actif, nuit) {
      const V = C[0].V; if (!D.actif) { if (ici !== -3) { ici = -3; section.style.opacity = 0; section.inert = true; boite.style.opacity = 0; boite.inert = true; for (const n of enseignes) n.o.visible = false; } return; }
      const nom = debout() ? 0 : smooth(.60, .95, e) * V.lis('nom') ** 2 * (sens < 0 ? smooth(.5, .9, e) : 1); for (const n of enseignes) { n.u.force.value = nom; n.u.nuit.value = nuit; n.o.visible = nom > .002; }
      const la = actif && sens >= 0 && !adieu ? 1 : 0, i = V.proche, q = V.plans[i], o = la * (q.chapitre ? V.pres(i) : 0), dedans = la * clamp(Math.min(V.p, V.fin - V.p) / .5); section.style.opacity = debout() ? la * smooth(.7, 1, e) : o; section.inert = o < .5; mot.style.opacity = o; for (const c of camps) c.p.style.opacity = o;
      nav.style.opacity = jauge.style.opacity = dedans.toFixed(3); nav.inert = dedans < .5; jauge.style.setProperty('--fait', clamp((V.p - .5) / (V.fin - 1)).toFixed(4)); nomme();
      const cle = C.map(c => Object.values(c.M.tenue).join()).join(); if (i === ici && cle === habits) return; ici = i; habits = cle; section.dataset.etape = q.etape; if (!q.chapitre) return;
      h.textContent = TITRES[q.etape]; p.textContent = phrase(C[0].M, C[1].M, q.etape); camps.forEach((c, j) => { const m = mesures(C[j].M.fiche)[q.etape]; c.p.hidden = !m; if (m) { c.b.textContent = m[0] ?? ''; c.b.hidden = !m[0]; c.s.textContent = m[1]; } });
      for (const c of points) c.nom === q.chapitre ? c.b.setAttribute('aria-current', 'step') : c.b.removeAttribute('aria-current');
    },
    // l'adversaire est reparti : chacune retrouve sa place
    get rendue() { return rendue; }, lache() { rend(); },
  };
  function rend() { G.visible = false; D.parts = null; D.couture = [0, .5, 0]; X.range(C[1].M); quand.fini(C[0], C[1]); for (const c of C) c.M = c.cage = null; }
  return D;
}
