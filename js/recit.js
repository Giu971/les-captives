// Les textes du voyage et leurs commandes : un titre, une ou deux phrases, et quand la pièce s'y prête, de quoi la faire jouer.
import { clamp } from './outils.js';
import { dit as habit } from './atelier.js';

const el = (nom, props = {}, ...dedans) => { const e = Object.assign(document.createElement(nom), props); e.append(...dedans); return e; };
// du ralenti le plus fort au temps réel, en échelle logarithmique
const LENT = 1 / 60, versVitesse = x => LENT ** (1 - x), versCurseur = v => 1 - Math.log(v) / Math.log(LENT);
const dit = (v, k = 1) => v / k > .97 ? 'Temps réel' : `${Math.round(k / v).toLocaleString('fr-FR')} fois plus lent`;

export function recit({ section, nav, jauge, X, va }) {
  const h = el('h2'), p = el('p'), mot = el('div', { className: 'mot' }, h, p); mot.setAttribute('aria-live', 'polite');
  /* ----- remonter le ressort, ou le geste que propose un autre mouvement : tant qu'on appuie ----- */
  const reserve = el('span', { className: 'mesure' }), armer = el('button', { type: 'button', textContent: 'Remonter le ressort' }), aArmer = el('div', { className: 'commande' }, armer, reserve);
  const tient = oui => { X.regle.arme = oui; armer.classList.toggle('tenu', oui); };
  armer.addEventListener('pointerdown', e => { e.preventDefault(); armer.setPointerCapture(e.pointerId); tient(true); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup']) armer.addEventListener(k, () => tient(false)); armer.addEventListener('contextmenu', e => e.preventDefault());
  armer.addEventListener('keydown', e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); tient(true); } });
  /* ----- ralentir le cœur ----- */
  const curseur = el('input', { type: 'range', min: 0, max: 1, step: .01, id: 'ralenti' }), lu = el('output', { className: 'mesure' }), nomC = el('label', { htmlFor: 'ralenti', textContent: 'Vitesse' }), aRalentir = el('div', { className: 'commande' }, nomC, curseur, lu);
  curseur.addEventListener('input', () => { X.regle.choix = versVitesse(+curseur.value); }); curseur.addEventListener('pointerup', () => curseur.blur()); // la barre d'espace doit pouvoir figer juste après
  /* ----- un chronographe : le lancer, l'arrêter, le remettre à zéro. Tant qu'on n'y touche pas, il court tout seul ----- */
  const bDepart = el('button', { type: 'button' }), bZero = el('button', { type: 'button', textContent: 'À zéro', ariaLabel: 'Remettre à zéro' }), chrono = el('span', { className: 'mesure' }), aJouer = el('div', { className: 'commande jeu', hidden: true }, bDepart, bZero, chrono);
  for (const [b, f] of [[bDepart, j => j.depart()], [bZero, j => j.zero()]]) b.addEventListener('click', e => { if (b.getAttribute('aria-disabled') !== 'true' && X.M?.jeu) f(X.M.jeu); if (e.detail) b.blur(); }); // après un clic, la barre d'espace doit pouvoir figer
  const duree = t => { const d = Math.floor(t * 10 + 1e-6), m = Math.floor(d / 600), s = (d % 600) / 10; return `${m ? `${m} min ` : ''}${s.toLocaleString('fr-FR', { minimumFractionDigits: 1, minimumIntegerDigits: m ? 2 : 1 })}${m ? '' : ' s'}`; };
  let jeu = null; const rend = () => { jeu?.rends(); jeu = null; };
  section.append(mot, aArmer, aRalentir, aJouer);
  let montre = null, tenue = '', ici = -2, points = [], lue = '', vit = '';
  function prend() {
    const V = X.V; montre = X.M; ici = -2; nav.textContent = ''; armer.textContent = montre.mouvement.geste?.mot ?? 'Remonter le ressort';
    points = V.chapitres.map(c => { const b = el('button', { type: 'button', textContent: c.nom }); b.addEventListener('click', e => va(c.i, e)); nav.append(b); return { ...c, b }; });
  }
  return {
    oublie() { montre = null; }, // le duel a emprunté la barre des étapes : on la réécrira
    // actif : la montre est à nous ; sinon tout s'efface
    maj(actif) {
      if (!actif) { if (ici !== -2) { section.style.opacity = nav.style.opacity = jauge.style.opacity = 0; section.inert = nav.inert = true; ici = -2; tient(false); rend(); } return; } if (montre !== X.M) prend();
      const V = X.V, i = V.proche, q = V.plans[i], o = q.chapitre ? V.pres(i) : 0; section.style.opacity = o.toFixed(3); section.inert = o < .5;
      const dedans = clamp(Math.min(V.p, V.fin - V.p) / .5); nav.style.opacity = jauge.style.opacity = dedans.toFixed(3); nav.inert = dedans < .5; jauge.style.setProperty('--fait', clamp((V.p - .5) / (V.fin - 1)).toFixed(4));
      const T = X.M.tenue, cle = T.metal + T.pierres + T.cadran; if (i !== ici || cle !== tenue) {
        ici = i; tenue = cle; section.dataset.plan = q.id; const [titre, texte] = V.textes[q.id] ?? ['', '']; h.textContent = titre; p.textContent = habit(texte, T).replace('{pierres}', X.M.pieces.cadran.userData.compte ?? '').replace('{duree}', X.regle.duree).replace(/ ([:;!?])/g, '\u00a0$1');
        const j = X.M.jeu?.plan === q.id ? X.M.jeu : null; if (j !== jeu) { rend(); jeu = j; } aJouer.hidden = !jeu; aArmer.hidden = q.id !== 'energie'; aRalentir.hidden = q.id !== 'echappement' && q.id !== 'balancier'; if (!aRalentir.hidden) curseur.value = versCurseur(X.regle.choix); for (const c of points) c.nom === q.chapitre ? c.b.setAttribute('aria-current', 'step') : c.b.removeAttribute('aria-current');
      }
      if (!aArmer.hidden) { const a = X.M.mouvement.arme.value, g = X.M.mouvement.geste, H = g ? g.mesure(a) : `${Math.round(a * (X.M.fiche.reserve ?? 48))} heures de marche`; armer.style.setProperty('--plein', Math.min(1, a).toFixed(3)); if (H !== lue) reserve.textContent = lue = H; if (a >= 1 && !g) tient(false); }
      if (!aRalentir.hidden) { const v = dit(X.regle.choix, X.M.mouvement.echelle?.[q.id]); if (v !== vit) { vit = v; lu.textContent = v; curseur.setAttribute('aria-valuetext', v); } }
      if (jeu) { const mot = jeu.lance ? 'Arrêter' : 'Lancer', T = duree(jeu.temps), non = String(jeu.lance || jeu.nul); if (bDepart.textContent !== mot) bDepart.textContent = mot; if (bZero.getAttribute('aria-disabled') !== non) bZero.setAttribute('aria-disabled', non); if (chrono.textContent !== T) chrono.textContent = T; }
    },
  };
}
