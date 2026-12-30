// Seiko 7025-8100, cadran bleu 810L, fin des années 1970. Proportions relevées sur les photos de plusieurs exemplaires : aucun plan de Seiko n'a été trouvé. Unité : 1 = 10 mm.
export default {
  id: 'seiko', nom: 'Seiko 7025',
  phrase: 'Un soleil {cadran} sous une glace bombée, et pas un seul diamant.',
  // pas de pierres : c'est son cadran qui jette de la lumière sur les murs. nuit : la couleur de la salle éteinte ; sans elle, le lume verdirait tout le marbre
  cage: { duree: 60, prisme: .55, nuit: '#8fb0ff' },
  metal: 'acier',
  atelier: { metal: ['acier', 'orJaune', 'orRose', 'noir'], cadran: ['bleu', 'argent'], aiguilles: ['acier', 'dorees', 'noires'] },
  lume: { couleur: '#8dffb0' },
  reserve: 43,
  // demi : la silhouette, pour la lumière de la salle. ronde : un quart de contour ; flanc, du milieu de la carrure au bout de la corne
  forme: { cotes: 0, demi: 1.85, ronde: { flanc: [[1.810, 0], [1.755, .50], [1.684, .85], [1.498, 1.38], [1.220, 2.02]], bout: [[1.200, 2.052], [1.165, 2.072], [1.015, 2.080]], corne: 1.015, gorge: 1.70 } },
  lunette: { dedans: 1.555, dehors: 1.750, bas: .200, haut: .338, rehaut: [[1.412, .102], [1.418, .152], [1.452, .166], [1.470, .226], [1.520, .246], [1.540, .306], [1.556, .310]], verre: { a: 1.550, z: .305, sommet: .485 } },
  boitier: {
    haut: .210, bas: -.400, dessous: -.505, puits: 1.485, chute: { de: .85, k: .27, pente: .09, sous: .075 },
    // enfoncée à quatre heures ; x : où elle sort du flanc
    couronne: { r: .200, x: 1.815, z: -.120, angle: -25, long: .245 },
    fond: {
      a: 1.500, plateau: 1.235, z: -.715, encoches: { nombre: 6, angle: 18, large: .215 },
      // relevé sur le vrai fond, x compté vu de dos ; le numéro de série est inventé, sauf ses deux premiers chiffres : 1978, janvier
      ecrits: [
        { logo: 'Seiko', y: .020, large: .660 }, { mot: 'WATER RESISTANT', y: -.128, haut: .088, large: 1.050 }, { mot: '810000', y: -.348, haut: .104, large: .755, gras: 15 }, { mot: 'JAPAN-M', y: -.522, haut: .088, large: .575 }, { logo: 'Daini', y: -.690, large: .185 },
        { mot: 'STAINLESS STEEL', haut: .088, large: 1.110, arc: 237.2, rayon: .905, metal: ['acier', 'noir'] }, { mot: '7025-8100', haut: .088, large: .700, arc: 310.9, rayon: .905 },
      ],
    },
  },
  cadran: {
    r: 1.470, z: [.066, .100], teinte: 'bleu', minutes: [1.300, 1.348],
    // a et b : du centre vers le bord ; lume : où se pose le point lumineux
    index: { a: .970, b: 1.335, large: .0395, haut: .054, jumelles: .043, lume: 1.362, point: .020 },
    date: { heure: 3, x: 1.068, y: 0, large: .238, haut: .187, cadre: .085 },
    ecrits: [
      { logo: 'Seiko', y: .706, large: .630, relief: .026 }, { mot: 'aUTOMATIC', y: .573, haut: .066, large: .555 }, { mot: '17 JEWELS', y: -.677, haut: .060, large: .545 }, { logo: 'Daini', y: -.785, large: .124 },
      { mot: 'JAPAN 7025', haut: .032, large: .352, arc: 259.8, rayon: 1.386, gras: 12 }, { mot: '-810L R', haut: .032, large: .228, arc: 277.4, rayon: 1.386, gras: 12 },
    ],
  },
  // profil : [y, demi-largeur], de la queue à la pointe ; lume : [de, à, demi-largeur]
  aiguilles: {
    matiere: 'acier',
    heures: { z: .150, haut: .028, biseau: .013, profil: [[-.262, .044], [-.248, .054], [0, .046], [.838, .0385], [.860, .032]], lume: [.395, .755, .0205] },
    minutes: { z: .190, haut: .026, biseau: .012, profil: [[-.252, .042], [-.240, .051], [0, .043], [1.214, .0345], [1.235, .029]], lume: [.460, 1.130, .0180] },
    secondes: { z: .232, profil: [[-.390, .0120], [-.370, .0135], [0, .0115], [1.240, .0062]] },
  },
  bracelet: {
    // demi-largeur près de la boîte, puis au fermoir ; pas : longueur d'un maillon ; centre et fin : largeur des rangs du milieu ; glisse : de combien les rangs fins sont décalés
    large: [.985, .80], pas: .70, centre: .240, fin: .212, jeu: .012, glisse: .11, about: { sous: .014, encoche: [1.865, 1.995], attache: 2.13 },
    // demi-boucle [y, z], de la pièce d'about au fermoir ; l'autre moitié est son miroir
    trace: [[2.015, -.285], [2.42, -.545], [2.76, -.985], [2.95, -1.60], [2.96, -2.30], [2.72, -3.02], [2.18, -3.64], [1.22, -4.08], [0, -4.22]],
  },
  // 21 600 alternances par heure : six battements par seconde
  mouvement: { automatique: true, epaisseur: .76, cadence: 6 },
  son: { haut: .88 }, // une boîte épaisse sous une glace bombée : un tic-tac plus rond
  noms: { lunette: ['Lunette lisse', 1.75], cadran: ['Cadran soleil', 1.42], boitier: ['Boîtier', 1.85], fond: ['Fond vissé', 1.5], flocon: ['Pont de balancier', .5], verre: ['Glace bombée', 1.55] },
  // le plan qui montre les pierres ailleurs s'approche ici de la couronne
  plans: { pierres: { vise: [1.66, -.70, .02], cap: -.86, site: -.24, demi: .98, angle: 28, flou: .7, z: { verre: 6 } } },
  textes: {
    boitier: ['Le boîtier', 'Un rond {metal}, large de 37 millimètres, dont les cornes coulent d’un seul trait. Le dessus est brossé, les flancs sont polis.'],
    pierres: ['La couronne', 'À quatre heures au lieu de trois, et à demi enfoncée dans la boîte. Au poignet, la montre se remonte sans elle.'],
    cadran: ['Le cadran', 'Un soleil {cadran}, brossé du centre vers le bord : la lumière y tourne avec vous. L’éclair minuscule, sous le compte des rubis, est la marque de Daini, qui fabriquait pour Seiko. Ici, une heure passe en {duree} secondes.'],
    energie: ['L’énergie', 'Un long ressort enroulé dans un tambour. Au poignet, il se remonte tout seul ; ici, c’est à vous de le tendre.'],
    echappement: ['L’échappement', 'Deux palettes de rubis arrêtent la roue, puis la relâchent, six fois par seconde. C’est le tic-tac.'],
    balancier: ['Le balancier', 'Il va et vient, rappelé par un spiral plus fin qu’un cheveu. C’est lui qui compte le temps : 21 600 alternances par heure.'],
    dos: ['Le dos', 'Cette masse tourne à chaque geste du poignet et remonte le ressort. Faites tourner la montre : elle suit.'],
  },
  // le duel : ses mesures, puis une phrase par étape contre chaque montre arrivée avant elle. {santos.gemmes} : l'habit du moment
  duel: {
    mesures: { boitier: ['12', 'millimètres d’épaisseur'], dos: [null, 'Étanchéité non trouvée'] },
    contre: { santos: {
      eclatee: 'Deux automatiques, presque pièce pour pièce : ce qui les sépare, c’est l’habit et le rythme.',
      boitier: 'La Santos est un carré tenu par huit vis ; la Seiko, un rond d’un seul trait, plus petit mais plus épais.',
      cadran: 'Sur la Santos, des {santos.gemmes} entourent des chiffres romains ; sur la Seiko, un soleil {seiko.cadran} et de simples bâtons.',
      energie: 'Les deux remontent leur ressort au poignet ; chargée à fond, la Seiko tient trois heures de plus.',
      rouage: 'Même chemin, autre allure : la dernière roue de la Seiko fait neuf tours par minute, celle de la Santos douze.',
      coeur: 'Le balancier de la Santos bat huit fois par seconde, celui de la Seiko six : plus il bat vite, plus la trotteuse glisse.',
      dos: 'La même masse remonte les deux ; la Santos la cache sous un fond à huit vis, la Seiko sous un fond qui se visse d’un bloc.',
    } },
  },
};
