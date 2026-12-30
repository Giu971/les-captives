// Santos de Cartier, grand modèle en acier, entièrement serti. Proportions relevées sur la photo de face de Cartier. Unité : 1 = 10 mm.
export default {
  id: 'santos', nom: 'Santos',
  phrase: 'Huit vis, des chiffres romains, et des {gemmes} partout ailleurs.',
  // sa prison : secondes entre deux éclats de lumière, force des éclats de prisme que ses pierres jettent sur les murs
  cage: { duree: 60, prisme: 1 },
  metal: 'acier', pierres: 'blanc',
  atelier: { metal: ['acier', 'orJaune', 'orRose', 'noir'], pierres: ['blanc', 'noir', 'rubis', 'emeraude', 'saphir'], aiguilles: ['bleuies', 'noires', 'grenat', 'dorees'] },
  // la nuit : la piste des minutes et l'arête des aiguilles
  lume: { couleur: '#3fc4ff' },
  reserve: 40,
  // cotes et demi : la silhouette, pour la lumière de la salle. carrure et lunette : un quart de contour, du flanc droit vers midi
  forme: {
    cotes: 4, demi: 1.95,
    carrure: { courbe: [[1.916, .92], [1.911, 1.07], [1.891, 1.20], [1.854, 1.328], [1.798, 1.444], [1.725, 1.546], [1.636, 1.638], [1.547, 1.740], [1.475, 1.853], [1.418, 1.966], [1.378, 2.079], [1.349, 2.168], [1.318, 2.250], [1.265, 2.318], [1.190, 2.362], [1.115, 2.384], [1.066, 2.388]], fin: [[1.066, 1.925]] },
    lunette: { courbe: [[1.672, .86], [1.668, 1.021], [1.657, 1.134], [1.628, 1.247], [1.571, 1.360], [1.491, 1.457], [1.410, 1.522], [1.313, 1.578], [1.232, 1.635], [1.151, 1.708], [1.095, 1.780], [1.052, 1.862]], fin: [[1.040, 1.885]] },
    ouverture: { a: 1.357, coin: .335 },
    pli: { de: 1.3, k: .26, p: 1.6 },
  },
  lunette: { r: .0475, dedans: .322, dehors: .272, bas: .10, vis: { r: .081, at: [[.775, 1.654], [1.533, .774]] }, verre: { a: 1.357, z: .322 } },
  boitier: {
    r: .0475, haut: .200, bas: -.420, dessous: -.520,
    fond: {
      a: 1.50, coin: .42, z: -.598, vis: [[1.36, .72], [.72, 1.36]], panneau: { a: 1.125, coin: .16, e: .014 },
      // les gravures du vrai fond, x compté vu de dos. ancre : 0, calé à gauche ; 1, à droite. metal : la ligne ne vaut que pour ces métaux
      ecrits: [
        { logo: 'Cartier', y: .664, large: 1.247 }, { mot: 'SWISS MADE', y: -.176, haut: .088, large: .794 },
        { mot: 'AUTOMATIC', x: -.857, y: -.364, haut: .088, large: .725, ancre: 0 }, { mot: '000000XX', x: .857, y: -.364, haut: .088, large: .844, ancre: 1 },
        { mot: 'WATER RESISTANT', x: -.857, y: -.547, haut: .088, large: 1.167, ancre: 0 }, { mot: '100m', x: .857, y: -.547, haut: .088, large: .315, ancre: 1 },
        { mot: 'STAINLESS STEEL', x: -.768, y: -.733, haut: .088, large: 1.094, ancre: 0, metal: ['acier', 'noir'] }, { mot: '4072', x: .748, y: -.733, haut: .088, large: .282, ancre: 1, metal: ['acier', 'noir'] },
      ],
    },
    couronne: { r: .318, x: 1.895, z: -.115, pierre: 'saphir', gardes: [[1.85, .93], [1.915, .90], [1.945, .73], [2.02, .575], [2.08, .47], [2.125, .395], [2.105, .345], [1.85, .345]] },
  },
  cadran: {
    demi: 1.40, z: [.066, .100], graine: 11, hauteur: [.905, 1.200], chemin: [.745, .815],
    pierres: { r: .0455, petites: [.038, .031, .025, .0195, .015] },
    // les signatures du vrai cadran. secrete : le nom caché dans le trait fin du VII, de et a disent où il s'interrompt. plaque : demi-largeur et demi-hauteur, sans pierres
    ecrits: [{ mot: 'CARTIER', type: 'capitales', y: .507, haut: .080, large: .690, plaque: [.395, .070] }, { mot: 'AUTOMATIC', type: 'filets', y: -.524, haut: .056, large: .600, plaque: [.345, .054] }, { mot: 'SWISS MADE', type: 'filets', y: -1.272, haut: .040, large: .420, plaque: [.250, .036] }],
    secrete: { heure: 7, de: .10, a: .76, haut: .026 },
    // VI laisse sa place à la date
    chiffres: [['XII', 0], ['I', 1], ['II', 2], ['III', 3], ['IIII', 4], ['V', 5], ['VII', 7], ['VIII', 8], ['IX', 9], ['X', 10], ['XI', 11]], date: { x: 0, y: -1.045, demi: .145 },
  },
  aiguilles: {
    matiere: 'bleuies',
    heures: { z: .152, profil: [[.08, .024], [.665, .044], [.813, 0]], haut: .016, lume: [[.20, .005], [.60, .013], [.67, .001]] },
    minutes: { z: .190, profil: [[.07, .022], [1.03, .040], [1.18, 0]], haut: .015, lume: [[.20, .005], [.95, .011], [1.03, .001]] },
    secondes: { z: .228, profil: [[-.42, .036], [-.09, .013], [.05, .011], [1.14, .0035]] },
  },
  bracelet: {
    type: 'vis', large: [1.045, .86], pas: .592, demi: .284, rangs: 6, r: .0435, vis: { r: .112, bord: .31 },
    // demi-boucle [y, z], de l'attache jusqu'au fermoir ; l'autre moitié est son miroir
    trace: [[1.925, .025], [2.38, -.19], [2.78, -.62], [3.02, -1.26], [3.04, -2.02], [2.80, -2.84], [2.24, -3.56], [1.24, -4.06], [0, -4.20]],
  },
  // epaisseur : le mouvement est aplati pour tenir dans les 9,38 mm de la vraie boîte
  mouvement: { automatique: true, epaisseur: .72 },
  son: { haut: 1.07 }, // son tic-tac : plus sec et plus clair que le tic-tac commun, elle est fine et couverte de pierres
  noms: { lunette: ['Lunette vissée', 1.66], cadran: ['Cadran serti', 1.36], boitier: ['Boîtier', 1.92], fond: ['Fond vissé', 1.5], flocon: ['Pont de balancier', .5], verre: ['Glace saphir', 1.36] },
  // un cadrage propre à cette montre : un angle de la lunette, avec deux de ses vis
  plans: { pierres: { vise: [-1.16, 1.10, 1.40], cap: -.34, site: -.40, demi: .80, angle: 28, flou: .7 } },
  // le voyage : ce qui manque ici est dans js/voyage.js. {pierres} : le compte exact des pierres du cadran ; {metal} et {gemmes} : l'habit du moment ; {duree} : ce que dure une heure en accéléré
  textes: {
    boitier: ['Le boîtier', 'Un carré {metal}, aux angles adoucis, dont les cornes coulent vers le bracelet. Louis Cartier l’a dessiné pour un aviateur, Alberto Santos-Dumont.'],
    pierres: ['La lunette', 'Huit vis apparentes la tiennent : c’est la signature de la Santos. Entre elles, des {gemmes} en serti pavé, rang contre rang.'],
    cadran: ['Le cadran', '{pierres} {gemmes} autour des chiffres romains. Cherchez dans le VII : une seconde signature s’y cache, minuscule. Ici, une heure passe en {duree} secondes.'],
    energie: ['L’énergie', 'Un long ressort enroulé dans un tambour. Au poignet, il se remonte tout seul ; ici, c’est à vous de le tendre.'],
    dos: ['Le dos', 'Cette masse tourne à chaque geste du poignet et remonte le ressort. Faites tourner la montre : elle suit.'],
  },
  // le duel : une mesure par étape, [chiffre, unité] ; la cadence, l'autonomie et le rouage se calculent seuls (js/duel.js). Les phrases sont dans le fichier de la plus récente des deux
  duel: { mesures: { boitier: ['9,38', 'millimètres d’épaisseur'], dos: ['100', 'mètres d’étanchéité'] } },
};
