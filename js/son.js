// Le son : coupé au départ, il s'allume d'un bouton. Il ne commande rien : il regarde la scène, image par image, et joue ce qu'il y voit.
// Tout suit le temps de la scène. Figé, chaque son s'étire, descend et s'éteint ; la rotonde seule finit de résonner. Au retour, il repart là où il s'était arrêté.
import { clamp, damp, lerp, smooth } from './outils.js';
import { timbres, DUREE_BRISE } from './timbres.js';

const LEVEE = .0296; // la part d'une alternance que l'ancre met à se dégager, puis à retomber : 26° de levée sur 280° d'amplitude (js/mouvement.js)
// ce qu'on entend à chaque alternance : [quand, le son, sa force]. Au ralenti, les trois petits chocs d'un tic se séparent
const TIC = [[-LEVEE, 'degage', .34], [0, 'impulse', .55], [LEVEE, 'chute', 1]], PAS = [[0, 'pas', 1], [.034, 'degage', .4], [.121, 'pas', .22]];
const PREVOIT = .13; // les battements sont écrits un peu d'avance : une image en retard ne les fait pas boiter
const GRAVE = 24000; // les deux souffles n'ont rien d'aigu : moitié moins de mémoire
const BOUCLES = { fond: 'voile', creux: 'voile', vent: 'scene', rouage: 'scene', masse: 'scene', courant: 'scene' };

export function son({ S, X, B, D, E, temps, cam, lieu, libre, calme = false }) {
  let C = null, G = null, allume = false, banque = {}, recettes = null, coupe = 0; const vives = new Set(), boucles = {}, coeurs = new Map(), vu = { ages: [], ouvre: [], lampes: [], p: null, v: 0, plan: -1, sens: 0, e: 0, choc: 9, fiche: false, saut: null, arme: new Map(), change: false, rot: null };
  const N = { dispo: 'AudioContext' in window || 'webkitAudioContext' in window, get allume() { return allume; }, get contexte() { return C; }, get graphe() { return G; }, vives, coeurs, boucles, bascule, anime, banque };

  /* ----- le chemin du son : la scène, le voile de la nuit et de la lecture, la rotonde, puis la sortie ----- */
  function monte() {
    const A = window.AudioContext ?? window.webkitAudioContext; C = new A({ latencyHint: 'interactive' }); recettes = timbres(C.sampleRate); Object.assign(recettes, (({ fond, creux }) => ({ fond, creux }))(timbres(GRAVE))); const gain = v => { const g = C.createGain(); g.gain.value = v; return g; };
    G = { scene: gain(1), voile: C.createBiquadFilter(), passe: C.createBiquadFilter(), sec: gain(1), envoi: gain(.4), coupole: C.createConvolver(), mur: gain(.9), presse: C.createDynamicsCompressor(), garde: gain(0), sortie: gain(0) };
    for (const f of [G.voile, G.passe]) { f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = 16000; } G.coupole.buffer = tampon('coupole'); G.presse.threshold.value = -16; G.presse.knee.value = 14; G.presse.ratio.value = 5; G.presse.attack.value = .004; G.presse.release.value = .22;
    G.voile.connect(G.scene); G.scene.connect(G.passe); G.passe.connect(G.sec); G.passe.connect(G.envoi); G.envoi.connect(G.coupole); G.coupole.connect(G.mur); G.sec.connect(G.presse); G.mur.connect(G.presse); G.presse.connect(G.garde); G.garde.connect(G.sortie); G.sortie.connect(C.destination);
  }
  function tampon(nom, envers = false) {
    const cle = nom + (envers ? '<' : ''); if (banque[cle]) return banque[cle]; const T = envers ? null : recettes[nom](), s = envers ? tampon(nom) : null, b = banque[cle] = C.createBuffer(T ? T.length : s.numberOfChannels, T ? T[0].length : s.length, nom === 'fond' || nom === 'creux' ? GRAVE : C.sampleRate);
    for (let v = 0; v < b.numberOfChannels; v++) b.copyToChannel(T ? T[v] : Float32Array.from(s.getChannelData(v)).reverse(), v); return b;
  }
  // le reste se prépare entre deux images, pour ne rien accrocher
  function prepare() { const suite = [...Object.keys(recettes).map(n => [n]), ['brise', true], ['duel', true]]; const un = () => { const q = suite.shift(); if (!q || !C) return; tampon(...q); setTimeout(un, 30); }; setTimeout(un, 60); }
  const regle = (p, v, t = .06) => { if (Math.abs(p.value - v) > .002 * Math.max(1, Math.abs(v))) p.setTargetAtTime(v, C.currentTime, t); };

  /* ----- jouer un son une fois ----- */
  // vers : 'scene', ou 'voile' quand il doit passer derrière la nuit ; debut : où l'on en est déjà ; vite : sa vitesse propre
  function joue(nom, { g = 1, pan = 0, vite = 1, debut = 0, vers = 'scene', envers = false, retard = 0, monte = 0, suit = true } = {}) {
    if (g < .004) return null; const s = C.createBufferSource(), v = C.createGain(), p = C.createStereoPanner(), t = C.currentTime + retard; s.buffer = tampon(nom, envers); s.playbackRate.value = vite * (suit ? temps.vitesse : 1); p.pan.value = clamp(pan, -1, 1); if (monte) { v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + monte); } else v.gain.value = g;
    s.connect(v).connect(p).connect(G[vers]); s.start(t, Math.max(0, debut)); const o = { s, v, vite, suit, nom, fin(d = .12) { v.gain.cancelScheduledValues(C.currentTime); v.gain.setTargetAtTime(0, C.currentTime, d / 3); try { s.stop(C.currentTime + d * 2); } catch { /* déjà fini */ } } }; vives.add(o); s.onended = () => { vives.delete(o); p.disconnect(); }; return o;
  }
  // les sons continus : on n'en règle que la force et la hauteur
  function tient(nom, g, haut = 1) {
    let b = boucles[nom]; if (!b) { if (g < .004) return; const s = C.createBufferSource(), v = C.createGain(); s.buffer = tampon(nom); s.loop = true; v.gain.value = 0; s.connect(v).connect(G[BOUCLES[nom]]); s.start(); b = boucles[nom] = { s, v }; }
    regle(b.v.gain, g); const r = haut * temps.vitesse; if (Math.abs(b.s.playbackRate.value - r) > .003) b.s.playbackRate.setTargetAtTime(r, C.currentTime, .02);
  }

  /* ----- un cœur : le mouvement d'une montre, battement par battement ----- */
  function coeur(M) {
    const q = !!M.fiche.mouvement.quartz, n = q ? 1 : M.fiche.mouvement.cadence ?? 8, suite = q ? PAS : TIC, v = C.createGain(), p = C.createStereoPanner(); v.gain.value = 0; v.connect(p).connect(G.scene);
    const { haut = 1, force = 1 } = M.fiche.son ?? {}; let dernier = null, avant = 0, attend = []; // sa voix, donnée par sa fiche : plus aiguë ou plus grave, plus forte ou plus douce
    const L = suite.length, quand = j => Math.floor(j / L) + suite[j - Math.floor(j / L) * L][0], rang = f => { let j = (Math.floor(f) + 2) * L; while (quand(j) > f) j--; return j; }; // le dernier choc déjà passé
    return { v, p, entendu: 0,
      // f : où en est l'oscillation, en alternances ; df : sa vitesse vraie ; lent : 1 à vitesse réelle, moins au ralenti
      bat(f, df, g, pan, lent) {
        const t = C.currentTime; regle(v.gain, g * force, .05); regle(p.pan, pan, .05); this.entendu = g;
        attend = attend.filter(a => a.t > t); if (Math.abs(df - avant) > .02 * Math.max(avant, df)) { for (const a of attend) { a.s.onended = null; try { a.s.stop(); } catch { /* il a déjà sonné */ } a.s.disconnect(); if (dernier !== null) dernier = Math.min(dernier, a.j - 1); } attend = []; } avant = df;
        if (dernier === null || Math.abs(dernier / L - f) > Math.max(2, n * .5)) dernier = rang(f); if (g < .003 || df < 1e-3) { if (g < .003) dernier = null; return; }
        for (let j = dernier + 1, tours = 0; tours < 40; j++, tours++) {
          const k = Math.floor(j / L), [, nom, a] = suite[j - k * L], dt = (quand(j) - f) / df; if (dt > PREVOIT) break; dernier = j; if (dt < -.03) continue;
          const profond = 1 - lent, hauteur = haut * lent ** .30 * (k % 2 ? 1 : .955) * (1 + Math.sin(j * 12.9898) * .008), ou = t + Math.max(0, dt - (C.outputLatency || 0) * .5); // le tic et le tac n'ont pas tout à fait la même voix
          const s = C.createBufferSource(), w = C.createGain(); s.buffer = tampon(nom); s.playbackRate.value = hauteur; w.gain.value = a * (1 + .5 * profond); s.connect(w).connect(v); s.start(ou); attend.push({ s, t: ou, j });
          if (!q && profond > .3 && nom === 'chute') { const l = C.createBufferSource(), y = C.createGain(); l.buffer = tampon('lourd'); l.playbackRate.value = k % 2 ? 1 : .92; y.gain.value = .75 * smooth(.3, .95, profond); l.connect(y).connect(v); l.start(ou); attend.push({ s: l, t: ou, j }); }
        }
      },
      tait() { regle(v.gain, 0, .08); dernier = null; this.entendu = 0; },
    };
  }
  const coeurDe = M => { if (!coeurs.has(M)) coeurs.set(M, coeur(M)); return coeurs.get(M); };

  /* ----- où se trouve ce qu'on entend ----- */
  // à gauche ou à droite de l'œil, et de plus en plus faible d'une salle à l'autre
  const cote = c => { const x = c.x - cam.position.x, z = c.z - cam.position.z, e = cam.matrixWorld.elements, l = Math.hypot(x, z) || 1; return clamp((x * e[0] + z * e[2]) / l * .9, -.8, .8); }, portee = i => { const d = Math.abs(S.p - i); return 1 / (1 + (d * 1.9) ** 2.4); };

  function allumer() {
    if (!C) { monte(); prepare(); } if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch { /* sur iPhone : on l'entend même en mode silencieux, puisqu'on l'a demandé */ }
    clearTimeout(coupe); C.resume().catch(() => {}); const t = C.currentTime, g = G.sortie.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(1, t + .9); memorise();
  }
  function eteindre() { const t = C.currentTime, g = G.sortie.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .35); coupe = setTimeout(() => { if (!allume) C.suspend(); }, 450); }
  function bascule(oui = !allume) { if (!N.dispo || oui === allume) return allume; allume = oui; oui ? allumer() : eteindre(); return allume; }
  // une page qu'on ne voit plus se tait
  document.addEventListener('visibilitychange', () => { if (!C || !allume) return; document.hidden ? C.suspend() : (C.resume().catch(() => {}), memorise()); });
  // un appel ou une alarme peut couper le son du téléphone : il revient au premier toucher
  for (const q of ['pointerdown', 'keydown']) addEventListener(q, () => { if (allume && C.state !== 'running' && !document.hidden) C.resume().then(memorise, () => {}); }, true);
  // on ne rejoue pas ce qui s'est passé pendant le silence
  function memorise() { S.cages.forEach((c, i) => { vu.ages[i] = c.cage.etat.age; vu.ouvre[i] = c.cage.etat.tO; vu.lampes[i] = S.nuit.lampe(i) > .5; }); Object.assign(vu, { p: S.p, v: 0, plan: -1, sens: B.sens, e: D.part2, choc: 9, fiche: E.ouvert, saut: null, avant: undefined, change: false, rot: null }); vu.arme.clear(); for (const c of coeurs.values()) c.tait(); if (B.sens) brise(); }

  let passage = null; // la lumière qui se brise : un seul son, calé sur le temps de l'image. À l'envers, il se rejoue à l'envers
  function brise() { passage?.fin(.1); if (calme) { passage = B.sens > 0 ? joue('brise', { g: .5, debut: 3.7, monte: .4 }) : joue('ferme', { g: .3, debut: .2 }); return; } passage = B.sens > 0 ? joue('brise', { g: .85, debut: B.tau }) : joue('brise', { envers: true, g: .7, vite: 1.2, debut: DUREE_BRISE - B.tau, monte: .25 }); }

  // si les images s'arrêtent (fenêtre recouverte, page qui dort), le son s'efface de lui-même au lieu de bégayer
  let veille = 0; function garde() { const t = C.currentTime, p = G.garde.gain; if (t - veille < .1) return; veille = t; p.cancelScheduledValues(t); p.setTargetAtTime(1, t, .06); p.setTargetAtTime(0, t + .45, .1); }

  function anime() {
    if (!allume || C.state !== 'running') return; garde(); const v = temps.vitesse, ds = temps.ds, ici = lieu(), n = libre(), t = temps.scene, fiche = E.part;
    /* ----- le temps figé, la nuit, la lecture ----- */
    regle(G.scene.gain, smooth(.02, .6, v), .02); for (const o of vives) if (o.suit) { const r = o.vite * v; if (Math.abs(o.s.playbackRate.value - r) > .002) o.s.playbackRate.value = r; }
    const c0 = ici === 'salle' ? S.cages[S.proche()] : S.cages[n], noir = c0.nuit, dehors = ici === 'salle' ? 0 : smooth(.3, 2, B.tau); regle(G.passe.frequency, lerp(16000, 700, smooth(0, 1, fiche)), .08); regle(G.voile.frequency, lerp(3200, 420, noir), .3); regle(G.sec.gain, lerp(1, .5, fiche), .1); regle(G.envoi.gain, lerp(.42, ici === 'salle' ? .42 : .16, dehors) * lerp(1, 1.25, noir), .2);

    /* ----- la salle ----- */
    const arrive = 1 - smooth(-.1, -.55, S.p) * .45, dp = vu.p === null || ds <= 0 ? 0 : Math.abs(S.p - vu.p) / Math.max(ds, .004); if (ds > 0) { vu.p = S.p; const V = ici === 'examen' ? (D.actif ? D.V : X.V) : null; vu.v = damp(vu.v, V ? clamp(Math.abs(V.v) * .9 + (V.saut ? .9 * Math.sin(Math.PI * V.saut.k) : 0), 0, 1.4) : clamp(dp * 1.5, 0, 1.4), 7, ds); }
    tient('fond', .20 * arrive * (1 - .88 * dehors) * (1 + .12 * Math.sin(t * .7))); tient('creux', .17 * dehors + .10 * noir * (1 - dehors)); tient('vent', .17 * vu.v ** 1.4, .72 + .5 * vu.v);
    S.cages.forEach((c, i) => {
      const e = c.cage.etat, g = portee(i) * (1 - dehors), p = cote(c), nouveau = e.age < (vu.ages[i] ?? 9) - 1e-6 && ds > 0, l = S.nuit.lampe(i) > .5;
      if (nouveau && !c.lib && g > .01) { const f = e.ondes.y; e.phase === 'dernier' ? (joue('eclair', { g: .8 * g, pan: p * .6 }), joue('coup', { g: .75 * g, pan: p, vite: .9 })) : joue('coup', { g: (vu.ouvre[i] >= 0 ? .28 : .24 + .42 * f * f) * g, pan: p, vite: 1.06 - .12 * f, retard: 0 }); }
      if (e.tO >= 0 && !(vu.ouvre[i] >= 0) && g > .02) joue('ouvre', { g: .34 * g, pan: p * .7 }); if (e.tO >= 8 && vu.ouvre[i] < 8 && vu.ouvre[i] >= 0 && g > .02) joue('ferme', { g: .55 * g, pan: p * .8 }); // elle reste ouverte 8 secondes (js/stase.js)
      if (l !== vu.lampes[i] && vu.lampes[i] !== undefined) { const h = Math.max(portee(i), .10) * (ici === 'salle' ? 1 : i === n ? .8 : .12); joue(l ? 'allume' : 'eteint', { g: .8 * h, pan: p * .7, vite: 1 - .02 * Math.abs(S.p - i) }); }
      if (ds > 0) vu.ages[i] = e.age; vu.ouvre[i] = e.tO; vu.lampes[i] = l;
    });

    /* ----- la lumière se brise, ou se reforme ----- */
    if (B.sens !== vu.sens) { if (B.sens) brise(); else if (ici === 'salle') { passage?.fin(.5); passage = null; } vu.sens = B.sens; }

    /* ----- dehors : les crans du voyage, le ressort, les roues, la masse ----- */
    const duo = D.actif, V = ici === 'salle' ? null : duo ? D.V : X.V, camps = duo ? D.camps : ici === 'salle' ? [] : [S.cages[n]];
    let rouage = 0, masse = 0, courant = 0;
    if (V) {
      const q = V.proche, pres = V.pres(q), id = V.plans[q].id, pose = pres > .02 ? q : vu.plan; if (vu.plan < 0 || ici !== 'examen') vu.plan = q; else if (pose !== vu.plan && !V.saut) { const bout = q === 0 || q === V.fin; if (!bout) joue('cran', { g: .20, vite: .94 + .02 * q }); vu.plan = q; }
      // les pièces quittent leur place, ou la reprennent d'un coup
      const passe = (x, sens) => vu.avant !== undefined && !V.saut && !vu.saut && (sens > 0 ? vu.avant < x && V.p >= x : vu.avant > x && V.p <= x), bout = s => s.vers === 0 || s.vers === V.fin;
      if (passe(.06, 1)) joue('ouvre', { g: .22, vite: 1.8, debut: .2 }); if (passe(.05, -1)) joue('ferme', { g: .32, debut: .2 }); if (passe(V.fin - .36, 1)) joue('ferme', { g: .6, debut: .1 });
      if (V.saut && V.saut !== vu.saut) { vu.ouverte = false; for (let i = 0; i < 20; i++) if (Math.abs(V.z(i)) > .3) vu.ouverte = true; if (!bout(V.saut) && !vu.ouverte) joue('ouvre', { g: .22, vite: 1.8, debut: .2 }); } if (vu.saut && !V.saut && bout(vu.saut) && vu.ouverte) joue('ferme', { g: .45, debut: .2 });
      vu.saut = V.saut; vu.avant = V.p; rouage = id === 'rouage' ? .16 * pres : id === 'cadran' ? .05 * pres : 0;
      masse = V.plans[q].id === 'dos' ? pres : V.plans[q].id === 'eclatee' ? .25 * pres : 0;
    } else { vu.plan = -1; vu.avant = undefined; vu.saut = null; }
    for (const c of camps) {
      const M = c.M, a = M.mouvement.arme.value, b = vu.arme.get(M); if (b !== undefined && a > b + 1e-6) { if (M.mouvement.geste) courant = Math.max(courant, clamp(a / .1)); else if (Math.floor(a * 70) !== Math.floor(b * 70)) joue('cliquet', { g: .30 * (duo ? .5 : 1), vite: .95 + .1 * a + Math.random() * .03, pan: duo ? c.cote * .5 : 0 }); } else if (b !== undefined && M.mouvement.geste && a > .01) courant = Math.max(courant, a * 2); vu.arme.set(M, a);
      const r = M.mouvement.tourne.rotor?.rotation.z; if (r !== undefined && ds > 0) { const w = vu.rot?.get(M); (vu.rot ??= new Map()).set(M, r); vu.masse = damp(vu.masse ?? 0, w === undefined ? 0 : clamp(Math.abs(r - w) / ds / 7), 9, ds); }
      if (M.jeu) { const k = M.jeu.coups, b = (vu.coups ??= new Map()).get(M); if (b !== undefined && k !== b) joue('cran', { g: .34 * (duo ? .5 : 1), vite: 1.35, pan: duo ? c.cote * .5 : .12 }); vu.coups.set(M, k); } // un poussoir s'enfonce
      if (M.change && !vu.change) joue('vague', { g: .34 }); vu.change = M.change;
    }
    tient('rouage', rouage); tient('masse', .20 * masse * (vu.masse ?? 0) ** 1.3, .7 + .5 * (vu.masse ?? 0)); tient('courant', .055 * clamp(courant), 1);

    /* ----- le duel ----- */
    if (duo && D.sens > 0 && vu.e <= 0 && D.part2 > 0) joue('duel', { g: .8, debut: D.part2 * 2.5 }); if (duo && D.sens < 0 && !(vu.part < 0) && D.part2 < .95) joue('duel', { envers: true, g: .4, vite: 1.7, debut: 5 - D.part2 * 2.5, monte: .05 }); vu.part = duo && D.part2 < .95 ? D.sens : 0; vu.e = duo ? D.part2 : 0;

    /* ----- une plaque vient vers nous ----- */
    if (E.ouvert !== vu.fiche) { vu.fiche = E.ouvert; joue('plaque', { g: E.ouvert ? .42 : .26, vite: E.ouvert ? 1 : .86, suit: false }); }

    /* ----- le tic-tac : celui de la montre devant nous, ou des deux qui s'affrontent ----- */
    const bat = new Set(); const fait = (M, g, pan, lent) => { const q = M.fiche.mouvement.quartz, k = q ? 1 : M.fiche.mouvement.cadence ?? 8; bat.add(M); coeurDe(M).bat((t - M.regle.retard) * k, v * lent * k, g, pan, lent); };
    if (ici === 'salle') for (const c of S.cages) { if (!c.M || Math.abs(S.p - c.i) > .9) continue; fait(c.M, portee(c.i) ** 1.6 * (.15 + .10 * c.vise + .22 * c.cage.etat.ouv), cote(c), 1); }
    else for (const c of camps) { // de tout près, on l'entend mieux ; au cœur, on n'entend plus qu'elle
      const w = duo ? c.V : X.V, pres = clamp(3.55 / Math.exp(w.lis('demi')), .6, 7) ** .62, id = w.plans[w.proche].id, aucoeur = (id === 'echappement' || id === 'balancier') ? w.pres(w.proche) : 0, lent = duo ? c.regle.ralenti : X.regle.ralenti; fait(c.M, clamp((.20 + .10 * aucoeur) * pres * (duo ? .8 : 1), 0, .85) * lerp(.7, 1, dehors), duo ? c.cote * .62 * smooth(.2, .7, D.part2) : ici === 'passage' ? cote(c) * (1 - dehors) : 0, clamp(lent, .004, 1)); }
    for (const [M, c] of coeurs) if (!bat.has(M)) c.tait();
  }
  return N;
}
