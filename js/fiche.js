// Ce qui s'écrit au dos des plaques : la fiche d'une vraie montre, et l'index avec sa recherche. Du texte ordinaire, lisible au clavier et par un lecteur d'écran.
import { LOGOS, dessin } from './logos.js';
const h = (nom, props = {}, ...enfants) => { const e = document.createElement(nom); for (const [k, v] of Object.entries(props)) k === 'on' ? Object.entries(v).forEach(([t, f]) => e.addEventListener(t, f)) : k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v); e.append(...enfants.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
const typo = s => s.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=\d{3}\b)/g, '$1\u202f').replace(/(\d) (?=(mm|carats|heures|mètres|secondes)\b)/g, '$1\u00a0');
const jour = s => new Date(`${s}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const lien = (texte, url) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, texte);

// la marque et son emblème ; quand l'emblème est déjà le nom écrit, le texte reste pour les lecteurs d'écran
const signature = (balise, props, marque) => { const s = dessin(marque); return h(balise, props, s, s && LOGOS[marque].mot ? h('span', { className: 'cache' }, marque) : marque); };
// l'année qui range une montre : sa naissance, sinon celle lue sur un vrai exemplaire
// rien des deux : elle se range à la fin
export const anDe = f => f.naissance ?? f.vue?.[0] ?? null;
const dateDe = f => f.naissance ? String(f.naissance) : f.vue ? `Vers ${f.vue[0]}` : 'Année non trouvée', parAn = (a, b) => (anDe(a) ?? 9999) - (anDe(b) ?? 9999);
export const nomDe = f => `${f.marque} ${f.modele}`;
const de = s => (/^[aeiouyàâéèêëîïôûh]/i.test(s) ? 'd’' : 'de ') + s;

/* ---------- la fiche ---------- */
export function page(f, { catalogue, index, ferme, voir }) {
  // les numéros renvoient à la liste des sources
  const notes = refs => h('sup', {}, (refs ?? []).flatMap((n, i) => [i ? '\u00a0' : '', h('a', { href: f.sources[n - 1][1], target: '_blank', rel: 'noopener noreferrer', title: f.sources[n - 1][0], 'aria-label': `Source ${n} : ${f.sources[n - 1][0]}` }, String(n))]));
  const ligne = ([nom, valeur, refs, reserve, refsR]) => [h('dt', {}, nom), h('dd', {}, valeur ? typo(valeur) : h('span', { className: 'absent' }, 'non trouvé'), valeur && refs ? ['\u00a0', notes(refs)] : null, reserve ? h('small', {}, typo(reserve), refsR ? ['\u00a0', notes(refsR)] : null) : null)];
  const cible = catalogue.find(c => c.id === f.voir.captive), sienne = catalogue.find(c => c.id === f.captive);
  return [outils({ index, ferme }), h('div', { className: 'corps' }, h('div', { className: 'fiche' },
    h('div', { className: 'recit' },
      signature('p', { className: 'marque' }, f.marque), h('h2', { id: 'page-titre', tabIndex: -1, 'aria-label': nomDe(f), style: `--n:${f.modele.length}` }, f.modele), h('p', { className: 'type' }, `${f.type}, ${f.reference ? `référence ${f.reference}` : 'référence non trouvée'}`),
      h('div', { className: 'histoire' }, f.histoire.map(([t, refs]) => [typo(t), '\u00a0', notes(refs), ' ']).flat()),
      h('p', { className: 'fait' }, typo(f.fait[0]), '\u00a0', notes(f.fait[1])),
      cible ? h('div', { className: 'voir' }, h('p', {}, typo(f.voir.mot)), h('button', { type: 'button', on: { click: e => voir(f.voir, e) } }, `Le voir dans ${cible.nom}`)) : null,
      sienne ? null : h('p', { className: 'attente' }, 'Aucune captive ne lui ressemble encore. Sa plaque attend à la cellule vide.')),
    h('div', { className: 'chiffres' },
      h('dl', {}, ligne(f.naissance ? ['Le modèle', `Né en ${f.naissance}`] : ['Le modèle', null, null, ...(f.vue?.slice(1) ?? ['Aucune source lue ne donne son année.'])]), ligne([f.reference ? 'Cette référence' : 'Cette montre', f.annee ? `Sortie en ${f.annee[0]}` : null, f.annee?.[1]]), f.chiffres.flatMap(ligne)),
      h('p', { className: 'officiel' }, lien(...(Array.isArray(f.officiel) ? f.officiel : [`La page officielle ${de(f.marque)}`, f.officiel]))),
      h('details', {}, h('summary', {}, `${f.sources.length} sources, consultées le ${jour(f.consulte)}`), h('ol', {}, f.sources.map(([n, u]) => h('li', {}, lien(n, u))))))))];
}
const outils = ({ index, ferme }) => h('div', { className: 'outils' }, index ? h('button', { type: 'button', on: { click: index } }, 'Toutes les fiches') : null, h('button', { type: 'button', on: { click: ferme } }, 'Fermer'));

/* ---------- l'index ---------- */
const plat = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const CLASSEMENTS = { marque: ['Marque', f => f.marque, (a, b) => a.marque.localeCompare(b.marque, 'fr')], annee: ['Année', dateDe, parAn], mecanisme: ['Mécanisme', f => f.mecanisme, (a, b) => a.mecanisme.localeCompare(b.mecanisme, 'fr') || parAn(a, b)] };
export function index({ fiches, etat, ouvre, ferme }) {
  const liste = h('div', { className: 'liste' }), compte = h('p', { className: 'compte', role: 'status' });
  const texte = f => plat([f.marque, f.modele, f.reference ?? '', anDe(f) ?? '', f.annee?.[0] ?? '', f.type, f.mecanisme, ...f.chiffres.map(c => c[1] ?? '')].join(' '));
  function remplit() {
    const mots = plat(etat.cherche).split(/\s+/).filter(Boolean), [, cle, tri] = CLASSEMENTS[etat.mode], vus = fiches.map((f, j) => [f, j]).filter(([f]) => mots.every(m => texte(f).includes(m))).sort((a, b) => tri(a[0], b[0])), groupes = new Map(); for (const v of vus) { const k = cle(v[0]); groupes.set(k, [...(groupes.get(k) ?? []), v]); }
    compte.textContent = vus.length > 1 ? `${vus.length} montres` : vus.length ? '1 montre' : '';
    // le titre du groupe porte ce qu'on a choisi de lire ; la ligne dit le reste
    const detail = f => ({ marque: [dateDe(f), f.mecanisme], annee: [f.marque, f.mecanisme], mecanisme: [f.marque, dateDe(f)] })[etat.mode].map(String);
    liste.replaceChildren(...(vus.length ? [...groupes].map(([k, g]) => h('section', {}, etat.mode === 'marque' ? signature('h3', {}, k) : h('h3', {}, k), h('ul', {}, g.map(([f, j]) => h('li', {}, h('button', { type: 'button', on: { click: () => ouvre(j) } }, h('span', { className: 'nom' }, f.modele), detail(f).map(d => h('span', { className: 'detail' }, d)))))))) : [h('p', { className: 'vide' }, typo(`Rien pour « ${etat.cherche.trim()} ». Demandez cette montre, et sa fiche s’ajoutera ici.`))]));
  }
  const champ = h('input', { type: 'search', id: 'cherche', placeholder: 'Marque, année, calibre', value: etat.cherche, autocomplete: 'off', spellcheck: false, on: { input: e => { etat.cherche = e.target.value; remplit(); } } });
  const choix = h('fieldset', {}, h('legend', {}, 'Classer par'), Object.entries(CLASSEMENTS).map(([k, [nom]]) => h('label', {}, h('input', { type: 'radio', name: 'classer', value: k, checked: etat.mode === k, on: { change: () => { etat.mode = k; remplit(); } } }), h('span', {}, nom))));
  remplit(); return [outils({ ferme }), h('div', { className: 'corps' }, h('div', { className: 'index' }, h('div', { className: 'tete' }, h('h2', { id: 'page-titre', tabIndex: -1 }, 'Les vraies montres'), h('div', { className: 'recherche' }, h('label', { htmlFor: 'cherche' }, 'Chercher'), champ), choix, compte), liste))];
}
