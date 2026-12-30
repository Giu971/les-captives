// Les timbres : tous les bruits du site, calculés ici. Aucun fichier, aucun enregistrement.
// Chaque recette rend une ou deux voies de Float32Array ; js/son.js les joue, les ralentit et les place dans la salle.
import { rng, clamp, lerp, TAU } from './outils.js';

export const DUREE_BRISE = 7.2; // la lumière qui se brise : 4,2 s de scène, puis sa résonance
const GAMME = [110, 123.47, 164.81, 185, 220, 246.94, 329.63, 369.99, 440, 493.88, 659.26, 739.99, 880, 987.77, 1318.5, 1480, 1760, 1975.5, 2637, 2960, 3520, 3951, 5274, 5920, 7040, 7902]; // la, si, mi, fa dièse : jamais faux entre eux, ni gais ni tristes

export function timbres(sr) {
  const R = rng(4242), toile = (s, voies = 2) => Array.from({ length: voies }, () => new Float32Array(Math.ceil(s * sr)));
  const place = (T, pan) => T.length > 1 ? [Math.cos((pan + 1) * Math.PI / 4) * 1.2, Math.sin((pan + 1) * Math.PI / 4) * 1.2] : [1];
  // une lame qu'on frappe : un son pur qui s'éteint. f en hertz, tau en secondes ; att : le temps qu'elle met à parler
  function lame(T, t0, f, amp, tau, pan = 0, att = 0) {
    if (f > sr * .45) return; const L = T[0].length, i0 = Math.max(0, Math.round(t0 * sr)), n = Math.min(L - i0, Math.ceil(tau * 6.5 * sr)), g = place(T, pan), w = TAU * f / sr;
    const file = (a, d) => { const r = Math.exp(-1 / (d * sr)), k = 2 * r * Math.cos(w), q = r * r; let y1 = 0, y2 = -Math.sin(w) * a / r; for (let i = 0; i < n; i++) { const y = k * y1 - q * y2; y2 = y1; y1 = y; for (let v = 0; v < T.length; v++) T[v][i0 + i] += y * g[v]; } };
    file(amp, tau); if (att) file(-amp, tau * att / (tau + att)); // elle enfle avant de s'éteindre
  }
  // un son qui glisse d'une hauteur à l'autre ; env(k) : son volume, k de 0 à 1
  function glisse(T, t0, duree, f0, f1, amp, env, pan = 0) { const i0 = Math.round(t0 * sr), n = Math.min(T[0].length - i0, Math.round(duree * sr)), g = place(T, pan); let p = 0; for (let i = 0; i < n; i++) { const k = i / n; p += TAU * f0 * (f1 / f0) ** k / sr; const y = Math.sin(p) * amp * env(k); for (let v = 0; v < T.length; v++) T[v][i0 + i] += y * g[v]; } }
  // de l'air : un bruit filtré, dont la hauteur f(k) se déplace. q : sa finesse
  function air(T, t0, duree, f, q, amp, env, { bas = false, large = 1 } = {}) {
    const i0 = Math.round(t0 * sr), n = Math.min(T[0].length - i0, Math.round(duree * sr));
    for (let v = 0; v < T.length; v++) { let b = 0, l = 0, F = 0; const graine = rng(77 + v * large * 13); for (let i = 0; i < n; i++) { const k = i / n; if (!(i & 31)) F = 2 * Math.sin(Math.PI * Math.min(.22, f(k) / sr)); const x = graine() * 2 - 1, h = x - l - b / q; b += F * h; l += F * b; T[v][i0 + i] += (bas ? l : b / Math.sqrt(q)) * amp * env(k); } }
  }
  // une boucle sans couture : la fin se fond dans le début
  function boucle(T, s, fondu = 1) { const n = Math.round(s * sr), m = Math.round(fondu * sr); return T.map(d => { const o = d.slice(0, n); for (let i = 0; i < m; i++) { const k = i / m; o[i] = d[i] * Math.sqrt(k) + d[n + i] * Math.sqrt(1 - k); } return o; }); }
  // des notes tenues qui se referment sur la durée s : une fréquence entière de tours, et aucun raccord à faire
  function tenues(T, s, notes) { for (const [f, amp, pan, souffle = 0, phase = 0] of notes) { const w = TAU * Math.round(f * s) / s / sr, g = place(T, pan), n = T[0].length, k = 2 * Math.cos(w), m = TAU * Math.round(souffle * s) / s / sr; let y1 = Math.sin(phase * TAU), y2 = Math.sin(phase * TAU - w); for (let i = 0; i < n; i++) { const e = souffle ? .55 + .45 * Math.sin(m * i + phase * 9) : 1; for (let v = 0; v < T.length; v++) T[v][i] += y1 * amp * e * g[v]; const y = k * y1 - y2; y2 = y1; y1 = y; } } }
  const chute = p => k => (1 - k) ** p, cloche = k => Math.sin(Math.PI * k) ** 2, note = k => GAMME[Math.round(clamp(k) * (GAMME.length - 1))];
  // rien ne doit claquer aux bords, et chaque recette sort au même niveau ; une boucle ne s'éteint pas
  function niveau(T, crete = .8) { let m = 1e-9; for (const d of T) for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > m) m = a; } for (const d of T) for (let i = 0; i < d.length; i++) d[i] *= crete / m; return T; }
  function fini(T) { const f = Math.min(T[0].length >> 2, Math.round(.008 * sr)); for (const d of T) for (let i = d.length - f; i < d.length; i++) d[i] *= (d.length - i) / f; return niveau(T, .9); }

  // un des trois petits chocs d'un tic : l'ancre qui se dégage, l'impulsion, la dent qui retombe
  const choc = (h, corps, sec) => () => { const T = toile(.09, 1); for (const [f, a, t] of [[2150, .30, .0062], [3380, .75, .0036], [5120, 1, .0023], [7650, .70, .0014], [10900, .35, .0008]]) lame(T, 0, f * h, a * sec, t); lame(T, 0, 820 * h, .34 * corps, .011); lame(T, 0, 1240 * h, .26 * corps, .007); air(T, 0, .0016, () => 6500, .8, .8 * sec, chute(1)); return fini(T); };

  return {
    // ----- le tic-tac -----
    degage: choc(1.10, .35, .8), impulse: choc(.93, .8, .9), chute: choc(1, 1, 1),
    // le même tic, écouté au ralenti : lourd et profond, comme l'horloge d'une cathédrale
    lourd() { const T = toile(1.5, 1); for (const [f, a, t] of [[92, .9, .16], [147, .55, .20], [233, .5, .24], [391, .34, .17], [688, .22, .10], [1130, .12, .06]]) lame(T, 0, f, a, t); air(T, 0, .05, () => 1400, 1, .5, chute(2)); return fini(T); },
    // le moteur d'une montre à quartz : un demi-tour, l'aimant qui accroche, un rebond
    pas() { const T = toile(.12, 1); for (const [f, a, t] of [[1180, .6, .010], [1870, .85, .0075], [2960, .8, .0042], [4700, .5, .0022], [560, .4, .014]]) lame(T, 0, f, a, t); air(T, 0, .003, () => 3800, .8, .6, chute(1)); return fini(T); },

    // ----- la salle -----
    // le souffle grave : quatre notes qui respirent sous la coupole, et un peu d'air
    fond() { const s = 16, T = toile(s); tenues(T, s, [[55, .22, -.3, .0625, .1], [55.19, .19, .3, .125, .4], [82.4, .17, .1, .125, .7], [110, .22, -.5, .0625, .3], [110.31, .18, .5, .1875, .9], [164.8, .15, -.2, .125, .2], [220.2, .10, .6, .1875, .6], [246.9, .07, -.7, .125, .8], [329.6, .045, .4, .25, .1], [493.9, .018, -.5, .1875, .3], [659.3, .012, .5, .1875, .5]]); const A = toile(s + 3); air(A, 0, s + 3, k => 240 + 120 * Math.sin(k * 19), .7, .9, () => 1, { bas: true }); boucle(A, s, 3).forEach((d, v) => { for (let i = 0; i < d.length; i++) T[v][i] += d[i] * .22; }); return niveau(T); },
    // la salle éteinte : plus bas, presque rien
    creux() { const s = 14, T = toile(s); tenues(T, s, [[41.2, .34, 0, .0714, .2], [61.7, .26, -.4, .0714, .6], [82.5, .24, .4, .1428, .1], [123.5, .15, .2, .0714, .8], [185, .07, -.6, .1428, .3], [247, .035, .6, .0714, .5], [493.9, .008, .5, .2142, .7]]); return niveau(T); },
    // l'air qu'on déplace en avançant
    vent() { const T = toile(7.5); air(T, 0, 7.5, k => 480 + 160 * Math.sin(k * 23) + 90 * Math.sin(k * 61), .75, 1, k => .8 + .2 * Math.sin(k * 40)); return niveau(boucle(T, 6, 1.5)); },
    // elle se jette contre la lumière : un coup sourd, le bracelet qui frémit, et la lumière qui gronde en la retenant
    coup() { const T = toile(2.6); glisse(T, 0, 1.3, 74, 31, 1, chute(2.6)); glisse(T, 0, .5, 190, 92, .42, chute(3), .15); lame(T, .004, 141, .30, .15, -.2); air(T, 0, .16, k => 900 - 700 * k, .8, .7, chute(2), { bas: true }); for (let i = 0; i < 16; i++) lame(T, .01 + R() * .16, 1500 + R() * 4600, .035 * (1 - i / 22), .02 + R() * .06, R() * 1.4 - .7); for (const [f, a, p] of [[110, .16, -.6], [164.8, .12, .6], [220.7, .09, -.3], [331, .05, .4]]) lame(T, .02, f, a, .55, p, .12); for (let i = 0; i < 5; i++) glisse(T, .34 + i * .13 + R() * .07, .09, 260 + R() * 160, 430 + R() * 240, .05 * (1 - i / 7), cloche, R() - .5); return fini(T); },
    // le dernier coup : la lumière éclate, puis faiblit
    eclair() { const T = toile(3.2); air(T, 0, 1.1, k => 5200 * (1 - k) + 300, .8, .55, chute(2.4)); glisse(T, 0, 1.6, 58, 27, .8, chute(2)); for (let i = 0; i < 34; i++) lame(T, R() ** 2 * .7, note(.55 + .45 * R()), .06 + .05 * R(), .10 + R() * .5, R() * 1.8 - .9); return fini(T); },
    // elle s'ouvre : ses pièces quittent leur place, l'une après l'autre
    ouvre() { const T = toile(6); air(T, 0, 3.6, k => 500 + 1500 * k, 1.2, .12, cloche); [0, 1, 2, 3, 4, 5, 6, 7, 8].forEach(i => { const t = .35 + i * .31, f = note(.86 - i * .055), p = (i % 2 ? 1 : -1) * (.2 + i * .07); lame(T, t, f, .16, .55, p); lame(T, t, f * 2.76, .06, .16, p); lame(T, t, f * 5.4, .025, .05, p); air(T, t, .03, () => 4200, 1.5, .10, chute(2)); }); for (const [f, p] of [[220, -.5], [329.6, .5], [493.9, 0]]) lame(T, .8, f, .05, 1.3, p, .9); return fini(T); },
    // et se referme d'un coup sec, 0,26 seconde plus tard
    ferme() { const T = toile(1.7), F = .26; for (let i = 0; i < 9; i++) { const t = F * Math.cbrt((i + 1) / 10), f = 1500 + i * 210; lame(T, t, f, .10 + i * .012, .012, (i % 2 ? .4 : -.4)); lame(T, t, f * 2.3, .08, .006); } for (const [f, a, t] of [[78, .9, .13], [205, .6, .07], [540, .55, .045], [1330, .6, .035], [2410, .5, .024], [4120, .38, .014], [6800, .25, .007]]) lame(T, F, f, a, t); air(T, F, .035, () => 3000, .8, .8, chute(2)); for (const [f, p] of [[1318.5, -.4], [1975.5, .4], [2960, 0]]) lame(T, F + .004, f, .05, .34, p); return fini(T); },

    // ----- le clic : la lumière se brise, flotte, puis forme le nom. Écrit sur le même temps que l'image (js/liberation.js) -----
    brise() {
      const T = toile(DUREE_BRISE), Z = .24; air(T, 0, Z, k => 260 + 5200 * k * k, 1.1, .34, k => k * k * k); glisse(T, 0, Z, 164, 660, .16, k => k * k); glisse(T, 0, Z, 82, 246, .22, k => k * k);
      air(T, Z, .10, () => 6200, .6, .75, chute(3)); glisse(T, Z, 1.9, 66, 26, .60, chute(2.2)); glisse(T, Z, .7, 210, 74, .30, chute(2.6)); air(T, Z, .9, k => 1500 * (1 - k) ** 2 + 90, .8, .42, chute(2.2), { bas: true });
      // les éclats : la rupture court le long de la colonne, puis ils s'entrechoquent au ralenti
      for (let i = 0; i < 150; i++) { const t = Z + (i < 95 ? -Math.log(1 - R() * .98) * .11 : .25 + R() ** 1.6 * 1.7), h = i < 95 ? .5 + .5 * R() : .42 + .5 * R(), a = i < 95 ? .15 : .085; lame(T, t, note(h) * (1 + (R() - .5) * .004), a * (.4 + .6 * R()), .05 + .42 * R() ** 2, R() * 1.9 - .95); if (i % 3 === 0) lame(T, t, 5200 + R() * 6200, a * .5, .015 + R() * .05, R() * 1.9 - .95); }
      air(T, Z, 1.6, k => 1700 * (1 - k) + 160, 1, .38, k => Math.sin(Math.PI * k) ** 2 * (1 - .4 * k)); // la plongée
      // ils se rassemblent : de plus en plus serrés, de plus en plus haut, et l'accord se pose avec le nom
      for (let i = 0; i < 110; i++) { const k = Math.sqrt(R()), t = 1.95 + k * 1.75; lame(T, t, note(.34 + .52 * k + (R() - .5) * .16), .030 + .050 * k, .10 + .22 * R(), R() * 1.8 - .9, .012); }
      [[55, .16, 0], [110, .20, -.3], [164.8, .15, .4], [220, .13, .1], [246.9, .09, -.6], [329.6, .08, .6], [493.9, .05, -.2], [740, .022, .5], [987.8, .014, -.5]].forEach(([f, a, p]) => { lame(T, 1.7, f, a * 3.4, 1.6, p, 1.3); lame(T, 1.7, f * 1.0028, a * 2, 1.6, -p, 1.3); });
      for (const [f, a, t] of [[659.3, .16, .9], [1318.5, .10, .6], [1975.5, .06, .4], [3951, .025, .2]]) lame(T, 3.86, f, a, t, .1); for (const d of T) for (let i = 0, n = d.length; i < n; i++) d[i] *= Math.min(1, (n - i) / (2.2 * sr)) ** 1.5; return fini(T);
    },

    // ----- dehors -----
    // un cran : on arrive devant une pièce
    cran() { const T = toile(.35, 1); for (const [f, a, t] of [[310, .5, .022], [905, .6, .013], [2270, .75, .008], [3900, .5, .005], [6400, .3, .002]]) lame(T, 0, f, a, t); for (const [f, a, t] of [[2600, .3, .004], [1010, .22, .010]]) lame(T, .021, f, a, t); return fini(T); },
    // le cliquet du barillet
    cliquet() { const T = toile(.12, 1); for (const [t0, k] of [[0, .55], [.014, 1]]) for (const [f, a, t] of [[480, .35, .010], [1720, .8, .006], [3150, .8, .004], [5400, .5, .002]]) lame(T, t0, f, a * k, t); return fini(T); },
    // le courant qui part vers le quartz
    courant() { const s = 2, T = toile(s); tenues(T, s, [[100, .30, 0], [200, .16, -.3], [300, .20, .3], [500, .10, -.5], [700, .07, .5], [1100, .035, 0], [2048, .05, .2, 1.5]]); for (let i = 0; i < 26; i++) lame(T, R() * 1.9, 3000 + R() * 5000, .10 * R(), .003, R() - .5); return niveau(T, .7); },
    // les roues lancées : des dents qui se croisent, à trois allures
    rouage() { const s = 4, T = toile(s); for (const [n, f, a, p] of [[88, 2900, .16, -.4], [212, 4300, .10, .4], [37, 1450, .30, 0]]) for (let i = 0; i < n; i++) { const k = .6 + .4 * R(); lame(T, i / n * s, f * (1 + (R() - .5) * .05), a * k, .005, p); lame(T, i / n * s, f * .37, a * .5 * k, .008, p); } return niveau(T); },
    // la masse oscillante sur ses billes
    masse() { const T = toile(2.6); air(T, 0, 2.6, k => 1500 + 500 * Math.sin(k * 31), 1.4, 1, k => .55 + .45 * Math.sin(k * 340) ** 2); return niveau(boucle(T, 2, .6)); },
    // une nouvelle matière balaie la montre
    vague() { const T = toile(3); air(T, 0, 1.9, k => 700 + 5200 * k, 1.6, .20, cloche); for (let i = 0; i < 70; i++) { const k = R(); lame(T, .08 + k * 1.55, note(.45 + .5 * k + (R() - .5) * .1), .05 * Math.sin(Math.PI * k) + .01, .06 + .20 * R(), k * 1.6 - .8); } return fini(T); },
    // une plaque de métal vient vers nous et se retourne
    plaque() { const T = toile(1.9); air(T, 0, .55, k => 380 + 1500 * Math.sin(Math.PI * k), 1, .55, cloche); for (const [f, a, t, p] of [[196, .32, .30, 0], [311, .18, .26, -.3], [587, .20, .30, .3], [1046, .12, .24, -.4], [1790, .07, .16, .4], [3120, .04, .09, 0]]) lame(T, .42, f, a, t, p, .004); return fini(T); },

    // ----- la nuit : une salle après l'autre -----
    eteint() { const T = toile(1.6); for (const [f, a, t] of [[61, 1, .20], [118, .6, .12], [287, .5, .06], [760, .45, .035], [1650, .35, .02], [3300, .2, .009]]) lame(T, 0, f, a, t); air(T, 0, .05, () => 1900, .8, .6, chute(2)); for (const [f, a] of [[100, .20], [200, .10], [300, .06]]) glisse(T, .01, .9, f, f * .42, a, chute(2)); return fini(T); },
    allume() { const T = toile(2); for (const [f, a, t] of [[88, .8, .12], [340, .45, .05], [980, .5, .03], [2300, .4, .014]]) lame(T, 0, f, a, t); air(T, 0, .03, () => 2600, .8, .5, chute(2)); for (const [f, a] of [[50, .20], [100, .16], [200, .09]]) glisse(T, .02, .8, f * .7, f, a, cloche); for (let i = 0; i < 12; i++) lame(T, .05 + R() * .5, note(.6 + .35 * R()), .05, .15 + .3 * R(), R() * 1.6 - .8); return fini(T); },

    // ----- le duel : elle surgit du noir, et les deux aciers se répondent. L'instant du choc est celui de js/duel.js -----
    duel() { const T = toile(5), C = 1.55; air(T, .1, C - .1, k => 160 + 2400 * k ** 3, .9, .75, k => k ** 2.2); glisse(T, .1, C - .1, 48, 118, .34, k => k * k); for (const [d, p, h] of [[0, -.55, 1], [.017, .55, 1.045]]) for (const [f, a, t] of [[196, .5, 1.1], [331, .42, .95], [587, .38, .8], [923, .30, .62], [1410, .24, .46], [2230, .18, .30], [3480, .12, .17], [5600, .08, .08]]) lame(T, C + d, f * h, a, t, p); glisse(T, C, 1.2, 82, 32, .95, chute(2.4)); air(T, C, .06, () => 4200, .7, .7, chute(3)); return fini(T); },

    // ----- la résonance de la rotonde : la réponse d'une coupole de pierre -----
    coupole() { const s = 3.1, T = toile(s); T.forEach((d, v) => { const g = rng(900 + v); let l = 0, m = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, x = g() * 2 - 1, k = lerp(.62, .06, Math.min(1, t / 1.6)); l += k * (x - l); m += .004 * (l - m); d[i] = (l - m) * Math.exp(-t * 2.15) * Math.min(1, t / .012); } for (const [t, a] of [[.017, .5], [.029, .42], [.041, -.36], [.058, .30], [.083, -.24], [.121, .18]]) d[Math.round((t + v * .0037) * sr)] += a; }); return T; },
  };
}
