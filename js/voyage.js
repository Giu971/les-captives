// Le voyage : une suite de plans, de la montre entière jusqu'à la montre remontée. Chaque plan dit ce qu'on regarde, d'où, et où se trouvent les pièces.
// Rien ici ne dépend d'une montre en particulier : une fiche apporte ses textes, et au besoin un autre cadrage (plans). Un plan sans texte n'existe pas pour elle.
import { lerp, clamp, TAU } from './outils.js';
import { ECLATE, MILIEU } from './montre.js';
import { POS } from './mouvement.js';
import { VOYAGE as QUARTZ } from './quartz.js';

// d'avant en arrière ; cet ordre n'est jamais rompu, aucune pièce n'en traverse une autre
export const PIECES = ['verre', 'lunette', 'minutes', 'heures', 'cadran', 'minuterie', 'flocon', 'platine', 'balancier', 'ancre', 'echappement', 'secondes', 'moyenne', 'centre', 'couvercle', 'barillet', 'ponts', 'rotor', 'boitier', 'fond'];
const GROUPES = { glace: ['verre'], lunette: ['lunette'], minutes: ['minutes'], heures: ['heures'], cadran: ['cadran'], platine: ['minuterie', 'flocon', 'platine'], rouage: ['balancier', 'ancre', 'echappement', 'secondes', 'moyenne', 'centre', 'couvercle', 'barillet'], ponts: ['ponts', 'rotor'], boitier: ['boitier'], fond: ['fond'] };
const range = o => { const z = {}; for (const [g, v] of Object.entries(o)) for (const p of GROUPES[g]) z[p] = v; return z; };
const DEHORS = { glace: 9, lunette: 8, minutes: 7.5, heures: 7.3, cadran: 7, platine: 6, ponts: -3.0, boitier: -5, fond: -6.6 }; // le mouvement seul dans le vide : ce qu'on a vu est derrière nous, le reste attend dans la brume

// vise : le point regardé, dans la montre ; cap et site : l'angle ; demi : demi-hauteur cadrée ; angle : focale ; brume : ce qu'elle voile déjà à la distance du point regardé ; flou : profondeur de champ ; nom : le nom géant ; ote : la part du bracelet partie ; tire : le couvercle du barillet qui glisse de côté
const BASE = { plein: 0, vise: [0, 0, 0], cap: 0, site: 0, demi: 1, large: 0, angle: 34, av: 0, dx: .23, dy: .27, haut: 0, brume: .45, flou: 1, nom: 0, ote: 1, tire: 0, z: {} };
const ENTIERE = { vise: [0, 0, -1.55], cap: .12, site: .10, demi: 3.55, large: 3.2, angle: 26, av: 1.55, dx: 0, dy: 0, brume: 0, flou: 0, nom: 1, ote: 0 };
const PLANS = [
  { id: 'entiere', ...ENTIERE },
  { id: 'eclatee', chapitre: 'Vue éclatée', vise: [0, 0, MILIEU], cap: -.98, site: -.24, demi: 3.75, large: 6.45, angle: 14, dx: 0, dy: 0, haut: .5, brume: 0, flou: 0, z: { ...ECLATE, ponts: 1.9, rotor: .95, boitier: -.45, fond: -2.0 }, debout: { cap: -.09, site: -1.0, demi: 6.9, large: 3.7, haut: 4.9, plein: 5.8, dy: .115 } }, // plein : la demi-hauteur de tout ce qui doit rester entre les boutons du haut et ceux du bas
  { id: 'boitier', chapitre: 'Habillage', vise: [.25, 0, .55], cap: -1.02, site: -.26, demi: 3.0, angle: 24, dx: .26, brume: .2, flou: .5, z: range({ glace: 2.5, lunette: 1.15, fond: -1.5 }) },
  { id: 'pierres', chapitre: 'Habillage', vise: [-1.02, 1.30, 1.42], cap: .62, site: -.62, demi: .82, angle: 30, z: range({ glace: 6, lunette: 1.15, fond: -1.5 }) },
  { id: 'cadran', chapitre: 'Cadran', vise: [0, -.05, .2], cap: .34, site: -.46, demi: 2.35, angle: 32, brume: .3, dx: .27, z: range({ glace: 9, lunette: 8, minutes: .30, heures: .16, fond: -1.5 }) },
  { id: 'energie', chapitre: 'Énergie', vise: [POS.barillet[0] - .06, POS.barillet[1] - .08, -.38], cap: -.42, site: -.62, demi: .80, z: range(DEHORS), tire: 1 },
  { id: 'rouage', chapitre: 'Rouage', vise: [-.16, .10, -.30], cap: .50, site: -1.12, demi: .62, angle: 40, brume: .5, z: range(DEHORS), tire: 1 },
  { id: 'seconde', chapitre: 'Rouage', vise: [-.56, -.14, -.24], cap: .55, site: -.58, demi: .50, angle: 36, z: range(DEHORS), tire: 1 },
  { id: 'echappement', chapitre: 'Cœur', vise: [-.24, -.55, -.18], cap: -.25, site: .40, demi: .45, dx: .27, z: range(DEHORS), tire: 1 },
  { id: 'balancier', chapitre: 'Cœur', vise: [0, -.80, -.12], cap: -.52, site: .52, demi: .60, angle: 38, z: range(DEHORS), tire: 1 },
  { id: 'dos', chapitre: 'Dos', vise: [0, 0, -.5], cap: Math.PI + .34, site: -.20, demi: 2.5, angle: 30, dx: .30, brume: .25, flou: .6, z: range({ fond: -7 }) },
  { id: 'fin', ...ENTIERE, cap: ENTIERE.cap + TAU },
];
// Duel : deux montres et le même défilement. Chaque étape reprend un plan du voyage, cadré pour deux. Ici cap se lit vers l'extérieur : l'une est le miroir de l'autre, leurs pièces s'en vont chacune de leur côté sans se croiser.
// large : la demi-largeur à loger dans une moitié d'image ; dx et dy : où se tient la montre, en part de la demi-image ; debout : l'une au-dessus de l'autre, tournées du même côté, un peu à gauche pour laisser la place aux mesures
const SERRE = Object.fromEntries(Object.entries({ ...ECLATE, ponts: 1.9, rotor: .95, boitier: -.45, fond: -2.0 }).map(([k, z]) => [k, z * .74]));
const LOIN_SEUL = { ponts: -6, rotor: -6, boitier: -8, fond: -9.6 }, LOIN = { ...range(DEHORS), ...LOIN_SEUL }; // de près, le reste s'efface tout à fait : le texte passe devant
const DEUX = { cap: -.24, site: .07, demi: 4.65, large: 2.75, dx: .44, dy: -.075, debout: { cap: .16, demi: 10.9, large: 2.7 } }, PRES = { dx: .48, dy: .27, brume: .5, z: LOIN };
const DUEL = [
  { etape: 'entiere', de: 'entiere', ...DEUX },
  { etape: 'eclatee', de: 'eclatee', chapitre: 'Vue éclatée', vise: [0, 0, 2.75], cap: .10, site: -1.04, demi: 6.0, large: 3.4, angle: 16, dx: .41, dy: .20, haut: 2.4, z: SERRE, debout: { cap: -.98, site: -.24, demi: 11.2, large: 5.0, haut: .5 } },
  { etape: 'boitier', de: 'boitier', chapitre: 'Habillage', vise: [0, 0, .35], cap: .98, site: -.24, demi: 3.5, large: 2.6, dx: .47, dy: .25, z: range({ glace: 1.9, lunette: .95, fond: -1.2 }), debout: { cap: -.98, demi: 8.4, large: 2.8, dx: -.17 } },
  { etape: 'cadran', de: 'cadran', chapitre: 'Cadran', vise: [0, 0, .2], cap: .30, site: -.40, demi: 3.2, large: 2.0, dx: .47, dy: .25, debout: { demi: 7.8, large: 2.2, dx: -.14, z: range({ glace: 24, lunette: 22 }) } },
  { etape: 'energie', de: 'energie', chapitre: 'Énergie', cap: .40, site: -.60, demi: .92, large: .70, ...PRES, debout: { demi: 2.5, large: .8 } },
  { etape: 'rouage', de: 'rouage', chapitre: 'Rouage', cap: .46, site: -1.06, demi: .80, large: .68, angle: 38, ...PRES, debout: { demi: 2.5, large: .8, dx: -.26 } },
  { etape: 'coeur', de: 'balancier', quartz: 'echappement', chapitre: 'Cœur', cap: .50, demi: .66, large: .50, angle: 36, ...PRES, debout: { demi: 1.9, large: .7 } },
  { etape: 'dos', de: 'dos', chapitre: 'Dos', cap: Math.PI + .30, site: -.16, demi: 3.3, large: 2.0, dx: .47, dy: .25, debout: { demi: 7.9, large: 2.2, dx: -.14 } },
  { etape: 'fin', de: 'fin', ...DEUX, cap: DEUX.cap + TAU, debout: { ...DEUX.debout, cap: DEUX.debout.cap + TAU } },
];
// ce que toutes les montres ont en commun ; la fiche peut le redire à sa façon
const COMMUN = {
  eclatee: ['Vue éclatée', 'Toutes les pièces, dans l’ordre du montage. Choisissez un nom pour vous en approcher.'],
  energie: ['L’énergie', 'Un long ressort enroulé dans un tambour : c’est toute la réserve de la montre. Un tour de ce barillet la fait vivre huit heures.'],
  rouage: ['Le rouage', 'Chaque roue entraîne la suivante plus vite qu’elle. Celle du centre fait un tour par heure et porte l’aiguille des minutes.'],
  seconde: ['La roue de secondes', 'Soixante fois plus rapide que la roue de centre : un tour par minute, tout juste.'],
  echappement: ['L’échappement', 'Deux palettes de rubis arrêtent la roue, puis la relâchent, huit fois par seconde. C’est le tic-tac.'],
  balancier: ['Le balancier', 'Il va et vient, rappelé par un spiral plus fin qu’un cheveu. C’est lui qui compte le temps : 28 800 alternances par heure.'],
  dos: ['Le dos', 'Les ponts tiennent les roues en place. Leurs pivots tournent dans des rubis, si durs qu’ils ne s’usent presque pas.'],
};
// où mène chaque nom de la vue éclatée
const MENE = { verre: 'boitier', lunette: 'pierres', boitier: 'boitier', fond: 'dos', minutes: 'cadran', cadran: 'cadran', minuterie: 'cadran', platine: 'dos', ponts: 'dos', rotor: 'dos', barillet: 'energie', centre: 'rouage', moyenne: 'rouage', secondes: 'seconde', echappement: 'echappement', ancre: 'echappement', flocon: 'balancier', balancier: 'balancier' };

/* ---------- une pose : tout ce qui définit un plan, dans un seul tableau, pour pouvoir mélanger deux plans quelconques ---------- */
const CHAMPS = ['vx', 'vy', 'vz', 'cap', 'site', 'demi', 'large', 'plein', 'angle', 'av', 'dx', 'dy', 'haut', 'brume', 'flou', 'nom', 'ote', 'tire'], N = CHAMPS.length;
const pose = (q, debout, cote = 0) => { const o = { ...BASE, ...q, ...(debout ? q.debout : null) }; if (debout && q.debout?.z) o.z = { ...q.z, ...q.debout.z }; [o.vx, o.vy, o.vz] = o.vise; o.demi = Math.log(o.demi); if (cote) { if (debout) { o.dx = q.debout.dx ?? 0; o.dy = cote < 0 ? RANGS[0] : RANGS[1]; } else { o.cap *= cote; o.dx *= cote; } } else if (debout) { o.dx = 0; } else o.dy = 0; return Float64Array.from([...CHAMPS.map(k => o[k]), ...PIECES.map(p => o.z[p] ?? 0)]); };
export const RANGS = [.60, .02]; // en duel sur un téléphone : la hauteur des deux montres, le texte prend le bas
const io = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
// Les pièces partent l'une après l'autre : vers l'avant, celle de devant d'abord ; vers l'arrière, celle de derrière d'abord.
function entre(a, b, f, out, etale = .34, sec = false) {
  const u = io(f); for (let i = 0; i < N; i++) out[i] = lerp(a[i], b[i], u);
  const n = PIECES.length, g = sec ? clamp((f - .30) / .42) : f; for (let i = 0; i < n; i++) { const d = b[N + i] - a[N + i], r = (d > 0 ? i : n - 1 - i) / (n - 1) * (sec ? .12 : etale), k = clamp((g - r) / (1 - (sec ? .12 : etale))); out[N + i] = a[N + i] + d * (sec ? k * k * k : io(k)); }
  return out;
}

// cote : en duel, −1 pour la montre de gauche ou du haut, 1 pour l'autre ; 0, elle voyage seule
export function voyage(fiche, cote = 0) {
  const K = fiche.mouvement.quartz ? QUARTZ : {}, rang = id => K.ordre?.indexOf(id) ?? 0, textes = { ...COMMUN, ...K.textes, ...fiche.textes }, mene = { ...MENE, ...K.mene }; // un mouvement à quartz a ses propres textes, ses plans, et son ordre : de la pile jusqu'aux roues
  const propre = q => ({ ...q, ...K.plans?.[q.id], ...fiche.plans?.[q.id] }), seule = () => PLANS.filter(q => !q.chapitre || textes[q.id]).map((q, i) => ({ ...propre(q), i })).sort((a, b) => rang(a.id) - rang(b.id) || a.i - b.i), deux = () => DUEL.map(q => { const de = K.ordre && q.quartz || q.de; const o = propre(PLANS.find(p => p.id === de)); return { ...o, ...q, id: de, cap: de === q.quartz ? o.cap * cote : q.cap, /* de l'autre côté, le circuit cacherait le cristal */ z: q.z === LOIN ? { ...o.z, ...LOIN_SEUL } : q.z ?? o.z ?? {}, /* ce qu'une fiche garde en place, elle le garde aussi debout */ ...(fiche.plans?.[de]?.z && q.debout?.z ? { debout: { ...q.debout, z: o.z } } : null) }; });
  const plans = cote ? deux() : seule(), P = [plans.map(q => pose(q, false, cote)), plans.map(q => pose(q, true, cote))], L = N + PIECES.length, A = new Float64Array(L), B = new Float64Array(L), fin = plans.length - 1;
  const V = {
    plans, textes, fin, p: 0, cible: 0, v: 0, saut: null, debout: false, pose: A, rang: id => plans.findIndex(q => q.id === id), mene: cle => V.rang(mene[cle] ?? ''),
    chapitres: [...new Set(plans.map(q => q.chapitre).filter(Boolean))].map(nom => ({ nom, i: plans.findIndex(q => q.chapitre === nom) })),
    lis: k => A[CHAMPS.indexOf(k)], z: i => A[N + i], plan0: k => P[+V.debout][0][CHAMPS.indexOf(k)],
    // d'un plan au suivant, on fait le chemin ; plus loin, on coupe droit
    va(i, duree = 2.6) { i = clamp(i, 0, fin); if (Math.abs(i - V.p) < 1.05 && !V.saut) { V.cible = i; return; } V.saut = { de: Float64Array.from(A), vers: i, k: 0, duree }; const c = CHAMPS.indexOf('cap'); V.saut.de[c] += TAU * Math.round((P[+V.debout][i][c] - V.saut.de[c]) / TAU); V.p = V.cible = i; V.v = 0; },
    remets() { Object.assign(V, { p: 0, cible: 0, v: 0, saut: null }); },
    // d'une pose quelconque, prise à un autre voyage, jusqu'au début de celui-ci
    depuis(q, duree) { V.remets(); V.cible = 1; V.p = 3; const de = Float64Array.from(q); V.va(0, duree); V.saut.de = de; const c = CHAMPS.indexOf('cap'); de[c] += TAU * Math.round((P[+V.debout][0][c] - de[c]) / TAU); },
    // ds : temps de la scène, pour que figer le temps arrête aussi le voyage
    avance(ds, vite) {
      const e = V.cible - V.p, w = 3.4, max = vite * (.62 + 1.1 * Math.max(0, Math.abs(e) - 1)); for (let i = 0, h = ds / 4; i < 4; i++) { V.v = clamp(V.v + (w * w * (V.cible - V.p) - 2 * w * V.v) * h, -max, max); V.p += V.v * h; } if (Math.abs(e) < 2e-4 && Math.abs(V.v) < 1e-3) { V.p = V.cible; V.v = 0; } V.p = clamp(V.p, 0, fin);
      const T = P[+V.debout], i = Math.min(fin - 1, Math.floor(V.p)); entre(T[i], T[i + 1], V.p - i, A, i ? .34 : .42, i === fin - 1);
      if (V.saut) { const s = V.saut; s.k += ds / s.duree; if (s.k >= 1) V.saut = null; else { B.set(A); entre(s.de, B, s.k, A, .30); } }
    },
    // à quel point on est posé devant le plan i
    pres: i => V.saut ? (V.saut.vers === i ? clamp((V.saut.k - .72) / .24) : 0) : clamp((.36 - Math.abs(V.p - i)) / .22), get proche() { return Math.round(V.p); },
  };
  V.avance(0, 1); return V;
}
