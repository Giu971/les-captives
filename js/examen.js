// La montre libérée, au milieu de sa rotonde éteinte : on fait défiler pour la traverser pièce par pièce, on glisse pour la tourner.
import * as THREE from 'three';
import { clamp, damp, lerp, TAU } from './outils.js';
import { MILIEU_Y } from './stase.js';
import { noms } from './noms.js';
import { voyage, PIECES } from './voyage.js';
import { POS } from './mouvement.js';

const A4 = new THREE.Matrix4(), P0 = new THREE.Vector3(), E0 = new THREE.Vector3(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), HAUT = new THREE.Vector3(0, 1, 0), JOUR = 43200;
// l'énergie qu'on donne au mouvement : des grains de lumière courent de roue en roue, du barillet jusqu'au balancier, ou le long du chemin que donne un autre mouvement. Ils écrivent leur profondeur, sinon le flou d'objectif les dissout
function courant(CHEMIN = ['barillet', 'centre', 'moyenne', 'secondes', 'echappement', 'ancre', 'balancier'].map(k => POS[k])) {
  const N = 190, g = new THREE.BufferGeometry(), a = new Float32Array(N * 3), s = new Float32Array(N);
  const long = [0]; for (let i = 1; i < CHEMIN.length; i++) long.push(long[i - 1] + Math.hypot(CHEMIN[i][0] - CHEMIN[i - 1][0], CHEMIN[i][1] - CHEMIN[i - 1][1]));
  for (let i = 0; i < N; i++) { const l = (i + .5) / N * long.at(-1), k = Math.min(CHEMIN.length - 2, long.findLastIndex(v => v <= l)), f = (l - long[k]) / (long[k + 1] - long[k]), h = Math.sin(i * 12.9898) * 43758.5453, r = h - Math.floor(h); a.set([lerp(CHEMIN[k][0], CHEMIN[k + 1][0], f) + (r - .5) * .05, lerp(CHEMIN[k][1], CHEMIN[k + 1][1], f) + (r * 7 % 1 - .5) * .05, -.24 - (r * 3 % 1) * .06], i * 3); s[i] = l / long.at(-1); }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const u = { t: { value: 0 }, f: { value: 0 }, h: { value: 900 } };
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthFunc: THREE.AlwaysDepth, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float s; uniform float t,h; varying float e; void main(){ float x=fract(t*.8-s*3.); e=pow(1.-x,3.2)*(1.-s*.4); vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(h*projectionMatrix[1][1]*.026*(.5+.5*e)/-m.z,1.,64.); }',
    fragmentShader: 'uniform float f; varying float e; void main(){ float r=length(gl_PointCoord-.5)*2., k=e*f; if(r>.75||k<.06) discard; gl_FragColor=vec4(vec3(7.,4.2,1.7)*e*f*(exp(-r*r*7.)-.0195),1.); }' }));
  o.frustumCulled = false; o.visible = false; return { o, u };
}
export function examen(scene, cam, { calme = false, hote, choisi } = {}) {
  const G = new THREE.Group(), pivot = new THREE.Group(); G.visible = false; G.add(pivot); scene.add(G); const courants = new Map(); let flux = null;
  const oeil = new THREE.Vector3(), but = new THREE.Vector3(); let distance = 15, M = null, V = null, ecart = 0;
  // cap et site s'ajoutent à l'angle du plan : c'est la main du visiteur
  const vue = { cap: 0, site: 0, vc: 0, vs: 0, zoom: 1, zoomCible: 1, x: 0, y: 0, xc: 0, yc: 0, avant: [0, 0], tient: false, libre: 0, fige: false, t: 0, allure: 1, lit: false, cote: 0 };
  const regle = { ralenti: 1, choix: .1, arme: false, duree: calme ? 'trente' : 'quatre' }, doigts = new Map(), etiquettes = new Map(), voyages = new Map();
  const debout = () => cam.aspect < .9; // sur téléphone, la montre se démonte à la verticale
  const L = k => V.lis(k);
  // demi-hauteur cadrée, sans zoom ; sur un écran étroit, c'est la largeur qui commande
  const demi = (v = V) => { const d = Math.exp(v.lis('demi')), l = v.lis('large'), t = cam.aspect; return Math.max(d, v.lis('plein') / Math.max(.5, 1 - 200 / innerHeight), l ? l / t : t < 1 ? d * lerp(1.1, .98, t) / t : d * (1.5 / Math.min(1.5, t)) ** .7); };
  // on approche vers le point visé, pas toujours vers le centre
  function approche(z, px = innerWidth / 2, py = innerHeight / 2) {
    z = clamp(z, .7, 5); const d = demi(), k = d * (1 / vue.zoomCible - 1 / z), m = d * .75 * Math.max(0, 1 - 1 / z);
    vue.xc = clamp(vue.xc + (px / innerWidth * 2 - 1) * k * cam.aspect, -m, m); vue.yc = clamp(vue.yc + (1 - py / innerHeight * 2) * k, -m, m); vue.zoomCible = z;
  }
  const centre = () => Object.assign(vue, { xc: 0, yc: 0, zoomCible: 1, fige: false });
  const grains = m => { if (!courants.has(m)) courants.set(m, courant(m.mouvement.chemin)); return courants.get(m); };
  // ce que la main du visiteur ajoute à l'angle d'un plan, avec son élan ; v : le voyage en cours
  function main(v, temps, dt) {
    const site = v.lis('site'), roule = v.saut || Math.abs(v.v) > .03;
    if (!vue.tient) { vue.cap += vue.vc * dt; vue.site += vue.vs * dt; }
    vue.site = clamp(site + vue.site, -1.45, 1.45) - site;
    // l'élan est la vitesse vraie de la main, image par image, plafonnée : un geste vif ne lance pas une toupie
    if (vue.tient && dt > 0) { vue.vc = damp(vue.vc, clamp((vue.cap - vue.avant[0]) / dt, -5, 5), 20, dt); vue.vs = damp(vue.vs, clamp((vue.site - vue.avant[1]) / dt, -3, 3), 20, dt); }
    else { vue.vc = damp(vue.vc, 0, 2.6, dt); vue.vs = damp(vue.vs, 0, 3.4, dt); }
    // dès qu'on repart, la montre revient d'elle-même sous le bon angle
    if (roule && !vue.tient) { const r = TAU * Math.round(vue.cap / TAU), q = temps.ds; vue.cap = damp(vue.cap, r, 3, q); vue.site = damp(vue.site, 0, 3, q); if (vue.zoomCible > 1.02) centre(); }
    vue.avant = [vue.cap, vue.site];
    vue.libre = damp(vue.libre, vue.tient || calme || vue.fige ? 0 : 1, 1.2, dt); vue.zoom = damp(vue.zoom, vue.zoomCible, 7, dt); vue.x = damp(vue.x, vue.xc, 7, dt); vue.y = damp(vue.y, vue.yc, 7, dt);
  }
  // une montre m, posée là où en est son voyage v. Tout suit le temps de la scène : on peut la figer entre deux pièces
  function vit(m, v, regle, flux, temps, hate = 1) {
    const ds = temps.ds, r = m.regle, ici = v.saut ? '' : v.plans[v.proche].id; if (v.debout !== debout()) v.debout = debout();
    v.avance(ds * hate, calme ? .6 : 1); m.dispose(PIECES, v.z, v.lis('ote'), v.lis('tire'));
    // au cœur, le mouvement ralentit ; ailleurs il reprend sa vitesse
    const coeur = ici === 'echappement' || ici === 'balancier'; regle.ralenti = damp(regle.ralenti, coeur ? regle.choix : 1, 3, ds); r.retard += ds * (1 - regle.ralenti);
    // devant le cadran, les aiguilles courent ; en partant elles rejoignent l'heure vraie, par le plus court
    if (ici === 'cadran' && v.pres(v.proche) > .5) r.avance += ds * (calme ? 120 : 900); else if (v.plans[v.proche].heure !== undefined && !v.saut && v.pres(v.proche) > .3) { const e = v.plans[v.proche].heure - temps.jour - r.avance; r.avance = damp(r.avance, r.avance + e - JOUR * Math.round(e / JOUR), 3.2, ds); } // ailleurs, un plan peut demander une heure précise : les aiguilles s'écartent de ce qu'on regarde
    else if (r.avance) { const c = JOUR * Math.round(r.avance / JOUR); r.avance = Math.abs(c - r.avance) < 1 ? 0 : damp(r.avance, c, 3.2, ds); }
    // devant le rouage, les roues tournent quatorze fois plus vite ; elles s'arrêtent ensuite sur une dent
    if (ici === 'rouage') r.plus += ds * 1.2566 * 13 * v.pres(v.proche); else if (r.plus) { const cran = m.mouvement.cran ?? TAU / 20, c = cran * Math.ceil(r.plus / cran - 1e-6); r.plus = c - r.plus < 1e-4 ? 0 : damp(r.plus, c, 4, ds); }
    const a = m.mouvement.arme, geste = m.mouvement.geste; if (regle.arme) a.value = Math.min(geste ? 99 : 1, a.value + ds * .16); else if (geste && a.value) a.value = Math.max(0, damp(a.value, -.02, 3, ds)); // un ressort reste tendu, un courant retombe
    const F = flux.u; F.f.value = damp(F.f.value, regle.arme && (geste || regle.coule || a.value < 1) ? 1 : 0, 4, ds); F.t.value += ds; F.h.value = innerHeight * devicePixelRatio * .5; flux.o.visible = F.f.value > .01;
    m.anime(temps);
  }
  // une pièce passée derrière l'œil n'a plus à être dessinée
  const devant = m => { for (const p of PIECES) if (p !== 'couvercle' && m.pieces[p]) { const o = m.pieces[p]; P0.set(0, 0, o.position.z).applyMatrix4(m.groupe.matrixWorld).applyMatrix4(cam.matrixWorldInverse); o.visible = P0.z < 1.6 && !m.cache(p); } };
  // refermée, à l'heure, prête à retrouver sa lumière
  const range = m => { m.dispose(PIECES, () => 0, 0, 0); for (const [k, p] of Object.entries(m.pieces)) if (k !== 'couvercle') p.visible = !m.cache(k); m.groupe.position.set(0, 0, 0); m.regle.avance = m.regle.plus = 0; courants.get(m).o.visible = false; };
  return {
    demi, centre, main, vit, devant, range, grains,
    groupe: G, pivot, vue, regle, debout, get M() { return M; }, get V() { return V; }, get distance() { return distance; },
    // ce que verra la caméra une fois la montre posée : sert à composer le nom derrière elle
    cadre() { const d = Math.max(3.55, 3.2 / cam.aspect); return { demi: d, d: d / Math.tan(13 * Math.PI / 180), aspect: cam.aspect }; },
    // x, z : le centre de sa rotonde ; az : d'où on la regarde
    prend(montre, x, z, az) {
      M = montre; if (!voyages.has(M)) voyages.set(M, voyage(M.fiche)); V = voyages.get(M); V.remets(); V.debout = debout(); V.avance(0, 1); Object.assign(regle, { ralenti: 1, choix: M.mouvement.ralenti ?? .1, arme: false }); flux = grains(M);
      G.position.set(x, MILIEU_Y, z); G.rotation.y = az; G.visible = true; pivot.add(M.groupe); M.groupe.add(flux.o); Object.assign(vue, { cap: 0, site: 0, vc: 0, vs: 0, zoom: 1, zoomCible: 1, x: 0, y: 0, xc: 0, yc: 0, libre: 0, tient: false }); doigts.clear();
      for (const [m, e] of etiquettes) e.boite.hidden = m !== M; if (!etiquettes.has(M)) { const boite = document.createElement('div'); boite.className = 'noms'; hote.append(boite); for (const [k, oui] of [['pointerover', true], ['pointerout', false], ['focusin', true], ['focusout', false]]) boite.addEventListener(k, () => { vue.lit = oui; }); etiquettes.set(M, { boite, n: noms(M.noms, boite, choisi) }); }
    },
    quitte() {
      G.visible = false; V.remets(); V.avance(0, 1); range(M); etiquettes.get(M).n.maj(M.groupe, cam, 0); const m = M; M = null; return m;
    },
    // vers un plan du voyage
    va(i, duree) { V.va(i, duree); centre(); vue.lit = false; },
    // on la lâche : elle se remonte et revient de face avant de rejoindre sa lumière
    repose() { doigts.clear(); vue.tient = false; ecart = 0; regle.arme = false; if (V.p > .02 && V.p < V.fin - .02 || V.saut) V.va(0, 1.5); else V.remets(); centre(); },
    // le trajet entre la salle et ici : k = 0, elle est encore dans la prise de sa lumière ; k = 1, elle est à nous ; tour : l'angle du tour complet
    melange(ancre, recul, k, tour) {
      A4.copy(G.matrixWorld).invert().multiply(ancre.matrixWorld).decompose(P0, Q0, E0); pivot.quaternion.slerpQuaternions(Q0, Q1.copy(pivot.quaternion), k).premultiply(Q1.setFromAxisAngle(HAUT, tour)); pivot.position.lerpVectors(P0, but.copy(pivot.position), k); const m = M.groupe.position; m.set(m.x * k, m.y * k, lerp(recul, m.z, k)); G.updateMatrixWorld(true);
    },
    /* ----- tourner et approcher ----- */
    bas(e) { doigts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, sens: e.pointerType === 'mouse' ? 'tourne' : null }); vue.tient = true; ecart = 0; },
    // rend ce que le doigt fait défiler : à la verticale on avance, à l'horizontale on tourne ; figé, on tourne dans tous les sens
    bouge(e, fige) {
      const p = doigts.get(e.pointerId); if (!p) return null; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (doigts.size === 2) { const [a, b] = [...doigts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (ecart) approche(vue.zoomCible * d / ecart, (a.x + b.x) / 2, (a.y + b.y) / 2); ecart = d; p.sens = 'tourne'; return 0; }
      if (!p.sens) { const X = Math.abs(p.x - p.x0), Y = Math.abs(p.y - p.y0); if (X + Y < 9) return 0; p.sens = fige || X > Y ? 'tourne' : 'defile'; }
      if (p.sens === 'defile') return dy;
      const k = 4.2 / Math.min(innerWidth, innerHeight) / Math.sqrt(vue.zoom); vue.cap += dx * k; vue.site += dy * k * (e.pointerType === 'mouse' || fige ? 1 : .5); return 0;
    },
    haut(e) { const p = doigts.get(e.pointerId); doigts.delete(e.pointerId); ecart = 0; vue.tient = doigts.size > 0; return p; },
    molette(e) { approche(vue.zoomCible * Math.exp(-clamp(e.deltaY, -120, 120) * .01), e.clientX, e.clientY); },
    double(e) { approche(vue.zoomCible > 1.3 ? 1 : 2.4, e.clientX, e.clientY); },
    touche(e) { if (e.key === 'ArrowLeft') vue.vc = -1.6; else if (e.key === 'ArrowRight') vue.vc = 1.6; else if (e.key === '+' || e.key === '=') approche(vue.zoomCible * 1.2); else if (e.key === '-') approche(vue.zoomCible / 1.2); else return false; return true; },

    // en passage, tout suit le temps de la scène : figée, la montre ne bouge plus d'un cheveu
    camera(temps, dt = temps.dt) {
      main(V, temps, dt); const cap = L('cap'), site = L('site');
      // elle se balance à peine ; elle s'immobilise quand on vise un nom, pour qu'il ne fuie pas sous la souris
      const D = demi(), pres = Math.min(1, D / 3.55), t = vue.t += temps.ds * (vue.allure = damp(vue.allure, vue.lit ? 0 : 1, vue.lit ? 14 : 2, dt)), k = vue.libre / Math.max(1, vue.zoom) * lerp(.22, 1, pres * pres);
      cam.fov = L('angle'); cam.near = Math.min(.1, D * .1); cam.far = 200; cam.updateProjectionMatrix(); const h = Math.tan(cam.fov * Math.PI / 360), d = D / h / vue.zoom;
      pivot.rotation.set(site + vue.site + Math.sin(t * .31) * .05 * k, cap + vue.cap + Math.sin(t * .23) * .22 * k * (debout() ? 1 - .6 * V.pres(V.rang('eclatee')) : 1), 0); /* à la verticale, elle penche moins : ses noms gardent leur place */ pivot.position.set(0, Math.sin(t * .5) * .04 * vue.libre * pres, 0); M.groupe.position.set(-L('vx'), -L('vy'), -L('vz'));
      // démontée, elle monte un peu : rien ne doit tremper dans l'eau ; la place du texte pousse la pièce de l'autre côté
      G.position.y = MILIEU_Y + L('haut'); G.updateMatrixWorld(true); const large = clamp((cam.aspect - .9) / .4), x = vue.x - Math.max(L('dx'), .17 * vue.cote) * D * cam.aspect * large, y = vue.y - Math.max(L('dy'), .30 * vue.cote * (1 - large)) * D; // cote : l'atelier est ouvert, elle lui fait de la place
      distance = d + L('av'); cam.position.copy(G.localToWorld(oeil.set(x, y, distance))); cam.lookAt(G.localToWorld(but.set(x, y, 0))); cam.updateMatrixWorld();
      devant(M);
    },
    anime(temps, hate = 1) { vit(M, V, regle, flux, temps, hate); },
    nomme() { const i = V.rang('eclatee'); etiquettes.get(M)?.n.maj(M.groupe, cam, i < 0 || vue.zoomCible > 3 ? 0 : V.pres(i)); },
  };
}
