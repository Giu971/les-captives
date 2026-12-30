// L'horloge unique de la scène. Tout ce qui bouge lit `scene` et `ds` ; seules la caméra et l'interface lisent `reel` et `dt`.
import { damp } from './outils.js';

const aujourdhui = () => { const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000; };
let avant = null;

export const temps = {
  reel: 0, dt: 0,              // secondes vraies
  scene: 0, ds: 0,             // secondes de la scène, ralenties ou arrêtées
  vitesse: 1, cible: 1,        // facteur global ; on change `cible`, `vitesse` la rejoint en un quart de seconde
  jour: aujourdhui(),          // l'heure affichée par les montres, en secondes depuis minuit
  avance(ms) {
    this.dt = avant === null ? 0 : Math.min(.1, (ms - avant) / 1000); avant = ms;
    this.reel += this.dt;
    this.vitesse = Math.abs(this.cible - this.vitesse) < .002 ? this.cible : damp(this.vitesse, this.cible, 14, this.dt);
    this.ds = this.dt * this.vitesse; this.scene += this.ds; this.jour += this.ds;
    // après un arrêt, les aiguilles rattrapent l'heure réelle en douceur
    if (this.vitesse > .98) { const vrai = aujourdhui(); if (Math.abs(vrai - this.jour) > 43200) this.jour = vrai; this.jour = damp(this.jour, vrai, 4, this.dt); }
  },
};
