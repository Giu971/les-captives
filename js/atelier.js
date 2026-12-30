// L'atelier : changer en direct le métal, les pierres, le cadran et les aiguilles de la montre libérée. Les choix viennent de sa fiche ; le dernier est gardé dans le navigateur.
import { damp } from './outils.js';
import { METAUX, GEMMES, LAQUES, CADRANS } from './matieres.js';

const RAYONS = [['metal', 'Métal', METAUX], ['pierres', 'Pierres', GEMMES], ['cadran', 'Cadran', CADRANS], ['aiguilles', 'Aiguilles', LAQUES]], CLE = 'captives.tenues';
const el = (nom, props = {}, ...dedans) => { const e = Object.assign(document.createElement(nom), props); e.append(...dedans); return e; };
// un texte de fiche, accordé à l'habit du moment
export const dit = (texte, t) => texte.replace('{metal}', METAUX[t.metal].de).replace('{gemmes}', GEMMES[t.pierres].des).replace('{cadran}', CADRANS[t.cadran]?.est ?? '');
// la mémoire du navigateur peut être absente, pleine ou abîmée : on s'en passe
const lit = () => { try { return JSON.parse(localStorage.getItem(CLE)) ?? {}; } catch { return {}; } }, garde = t => { try { localStorage.setItem(CLE, JSON.stringify(t)); } catch { /* tant pis */ } };

export function atelier({ hote, cages, calme, quand }) {
  // chaque montre reprend l'habit qu'on lui a choisi la dernière fois
  const habite = c => { const tenues = lit(); if (c.M && c.fiche.atelier) for (const [q] of RAYONS) { const id = tenues[c.fiche.id]?.[q]; if (id && c.fiche.atelier[q]?.includes(id)) c.M.habille(q, id, true); } }; cages.forEach(habite);

  const titre = el('h2', { id: 'atelier-titre', textContent: 'L’atelier' }), corps = el('div', { className: 'rayons' }), origine = el('button', { type: 'button', textContent: 'Montre d’origine' }), fermer = el('button', { type: 'button', className: 'fermer', textContent: 'Fermer' });
  const dom = el('section', { id: 'atelier', inert: true }, titre, corps, el('div', { className: 'fin' }, origine, fermer)); dom.setAttribute('aria-labelledby', 'atelier-titre'); hote.append(dom);
  let c = null, champs = [];
  const A = {
    dom, habite, part: 0, get ouvert() { return !!c; },
    ouvre(cage, clavier) { c = cage; peint(); dom.classList.add('vue'); dom.inert = false; quand.ouvre(); if (clavier) dom.querySelector(':checked')?.focus({ preventScroll: true }); },
    ferme(clavier = false) { c = null; dom.classList.remove('vue'); dom.inert = true; quand.ferme(clavier); },
    anime(dt) { A.part = Math.abs(A.part - +!!c) < 1e-3 ? +!!c : damp(A.part, +!!c, 4, dt); },
  };
  function choisit(q, id) { if (c.M.tenue[q] === id) return; c.M.habille(q, id, calme); }
  function suit() {
    const t = c.M.tenue, o = c.M.origine; for (const { q, choix, mot } of champs) { mot.textContent = choix[t[q]].nom; for (const i of dom.querySelectorAll(`input[name=atelier-${q}]`)) i.checked = i.value === t[q]; }
    const propre = RAYONS.every(([q]) => t[q] === o[q]); origine.disabled = propre; const tout = lit(); if (propre) delete tout[c.fiche.id]; else tout[c.fiche.id] = t; garde(tout); quand.change(c);
  }
  function peint() {
    corps.textContent = ''; champs = [];
    for (const [q, nom, choix] of RAYONS) {
      const ids = c.fiche.atelier?.[q]; if (!ids?.length) continue; const mot = el('span', { className: 'choisi' }), rang = el('div', { className: 'pastilles' });
      for (const id of ids) {
        const e = choix[id], i = el('input', { type: 'radio', name: `atelier-${q}`, value: id }), p = el('span', { className: `pastille ${q === 'pierres' ? 'gemme' : 'metal'}` }); p.style.setProperty('--clair', e.pastille[0]); p.style.setProperty('--fonce', e.pastille[1]); i.setAttribute('aria-label', e.nom);
        i.addEventListener('change', () => { choisit(q, id); suit(); }); const l = el('label', { title: e.nom }, i, p); l.addEventListener('pointerup', () => setTimeout(quand.rend)); rang.append(l); // la souris rend la main à la scène : la barre d'espace doit pouvoir figer la vague
      }
      corps.append(el('fieldset', {}, el('legend', {}, nom), mot, rang)); champs.push({ q, choix, mot });
    }
    suit();
  }
  origine.addEventListener('click', e => { for (const [q] of RAYONS) choisit(q, c.M.origine[q]); suit(); (e.detail ? quand.rend() : dom.querySelector(':checked')?.focus()); });
  fermer.addEventListener('click', e => A.ferme(!e.detail));
  return A;
}
