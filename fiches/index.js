// Les vraies montres de l'encyclopédie. Ajouter une fiche : écrire son fichier, puis l'ajouter ici. Sa plaque se pose toute seule derrière sa captive, ou à la cellule vide si cette captive n'existe pas encore.
//
// Une fiche :
//   captive   : l'identifiant de la captive qui a son caractère (montres/…) ; null si aucune n'est prévue
//   naissance : l'année où le modèle est apparu ; annee : celle de cette référence ; null s'affiche « non trouvé »
//   vue       : seulement si naissance est null : [l'année lue sur un vrai exemplaire, la phrase qui le dit, ses sources] ; la plaque la grave, en précisant d'où elle vient
//   grave     : seulement si ni naissance ni vue ne sont connues : ce que la plaque porte en grand à la place de l'année
//   reference : null si aucune n'a été trouvée
//   chiffres  : [ce que c'est, la valeur ou null, les numéros des sources, une réserve éventuelle, ses sources]
//   histoire  : trois phrases au plus, chacune avec ses sources ; fait : une seule phrase
//   voir      : la captive, l'étape du voyage (js/voyage.js), et ce qu'on y regarde
//   sources   : dans l'ordre des numéros ; officiel : la page de la marque, ou [texte du lien, adresse] si la marque n'a pas de page pour cette montre ; consulte : le jour de la lecture
//   marque    : son emblème est dans js/logos.js ; pour une nouvelle marque, y dessiner le sien
//   court     : le nom à mettre sur le bouton « Fiche … » quand le modèle est trop long pour un téléphone
//   motif     : le guillochage de la plaque [rayons, ondes, pétales, torsion], sans rapport avec le cadran de la vraie montre
import santos from './cartier-santos.js';
import submariner from './rolex-submariner.js';
import speedmaster from './omega-speedmaster.js';
import royalOak from './audemars-piguet-royal-oak.js';
import nautilus from './patek-philippe-nautilus.js';
import seiko from './seiko-7025-8100.js';
import westwood from './vivienne-westwood-camberwell.js';
import aura from './piaget-aura.js';
import graff from './graff-hallucination.js';
import tissot from './tissot-pr-100-chronographe.js';
export default [santos, seiko, westwood, aura, graff, tissot, submariner, speedmaster, royalOak, nautilus];
