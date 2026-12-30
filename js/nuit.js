// La nuit : l'ombre part du fond de la visite et vient vers nous, une rotonde après l'autre. Au retour du jour, la lumière repart de nous vers le fond.
import { clamp, smooth } from './outils.js';
import { U, PAS } from './brume.js';

const BORD = 5, SALLE = 1.0; // demi-épaisseur du bord de l'ombre ; secondes pour gagner une salle
const io = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };

// n : le nombre de salles ; un vestibule précède la première
export function nuit(n, { calme = false } = {}) {
  const total = n + 1, fond = -(n - .5) * PAS - BORD, vite = Math.max(1 / SALLE, total / 3.6); // une longue visite ne fait pas attendre plus longtemps
  const N = {
    voulue: false, u: 0, // u : combien de salles sont déjà éteintes
    bascule(oui = !N.voulue) { N.voulue = oui; return oui; },
    get bouge() { return N.voulue ? N.u < total : N.u > 0; },
    // tout suit le temps de la scène : figée, l'ombre s'arrête au milieu d'une salle
    anime(ds) {
      N.u = clamp(N.u + (N.voulue ? 1 : -1) * ds * vite, 0, total);
      // elle traverse une salle, marque un temps à la porte, puis passe à la suivante
      const j = Math.floor(N.u), f = N.u - j, e = N.voulue ? io(f / .8) : 1 - io((1 - f) / .8); U.ombre.value.set(N.u <= 0 ? -1e4 : N.u >= total ? 1e4 : fond + (j + e) * (PAS + 2 * BORD / total), BORD);
    },
    // la lampe de la salle i : 1 allumée, 0 éteinte. Un sursaut juste avant de mourir, et en renaissant
    lampe(i) { const o = U.ombre.value.x, l = smooth(-BORD * .8, BORD * .8, -i * PAS - o); return calme ? l : l + .55 * Math.exp(-(((l - .82) / .10) ** 2)) * (l < 1 ? 1 : 0); },
  };
  N.anime(0); return N;
}

// Le lume : il boit la lumière en quelques secondes, puis la rend très lentement. Vif d'abord, il tient ensuite toute la nuit, plus pâle.
export function lume() {
  const L = { vif: 1, tenace: 1, get charge() { return .55 * L.vif + .45 * L.tenace; },
    // noir : 0 en pleine lumière, 1 dans le noir
    anime(ds, noir) { const jour = 1 - noir; L.vif += (1 - L.vif) * (1 - Math.exp(-ds * jour / 3)); L.tenace += (1 - L.tenace) * (1 - Math.exp(-ds * jour / 9)); L.vif *= Math.exp(-ds * noir / 38); L.tenace = .55 + (L.tenace - .55) * Math.exp(-ds * noir / 240); return L.charge; } };
  return L;
}
