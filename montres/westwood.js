// Vivienne Westwood Camberwell, référence VV261BYSG : cadran violet, boîte d'acier, lunette et cœur de bracelet dorés. Proportions relevées sur les photos d'un revendeur, de face, de côté et de dos : aucun plan n'a été trouvé. Unité : 1 = 10 mm.
export default {
  id: 'westwood', nom: 'Vivienne Westwood', court: 'Westwood',
  phrase: 'Un orbe d’or sur un cadran {cadran}, où une signature s’est perdue en relief.',
  // pas de pierres : c'est son cadran qui jette de la lumière sur les murs
  cage: { duree: 56, prisme: .60, nuit: '#a9a2ff' },
  metal: 'acier',
  atelier: { metal: ['acier', 'orJaune', 'noir'], cadran: ['prune', 'ciel', 'argent'], aiguilles: ['dorees', 'acier', 'noires'] },
  // la vraie n'a pas de matière lumineuse : la nuit, ce sont ses lettres embossées qui luisent
  lume: { couleur: '#b48cff' },
  forme: { cotes: 0, demi: 1.85, bicolore: true, ronde: { flanc: [[1.850, 0], [1.818, .34], [1.750, .61], [1.626, .875], [1.458, 1.145], [1.320, 1.41], [1.205, 1.68], [1.112, 1.95]], bout: [[1.092, 2.020], [1.066, 2.050], [.935, 2.056]], corne: .907, gorge: 1.780 } },
  lunette: { dedans: 1.540, dehors: 1.700, bas: .150, haut: .318, rehaut: [[1.488, .098], [1.512, .250], [1.542, .262]], verre: { a: 1.532, z: .276, loupe: { x: 1.040, y: 0, w: .310, h: .260, r: 1, bord: .030, haut: .040 } } },
  boitier: {
    haut: .190, bas: -.345, dessous: -.425, puits: 1.485, chute: { de: .80, k: .165, pente: .22, sous: .070 },
    couronne: { r: .206, x: 1.835, z: -.075, angle: 0, long: .215 },
    fond: {
      a: 1.560, plateau: 1.500, z: -.590, anneau: [.950, 1.230], languette: 180,
      // relevé sur le fond d'une référence sœur (VV262LGYSG) ; seule la référence gravée change. x compté vu de dos ; dehors : le haut des lettres vers le bord
      ecrits: [
        { logo: 'Vivienne Westwood', large: 1.590 },
        { mot: 'VIVIENNE WESTWOOD', haut: .165, gras: 17, arc: 90, rayon: 1.090, dehors: true }, { mot: 'TIME MACHINE', haut: .165, gras: 17, arc: 270, rayon: 1.090 }, // polis sur la vraie ; creusés ici, sinon ils s'effacent selon l'angle
        { mot: 'ALL STAINLESS STEEL', haut: .112, arc: 82, rayon: 1.366, dehors: true, metal: ['acier', 'noir'] }, { mot: 'SWISS MOVEMENT', haut: .112, arc: 6, rayon: 1.366, dehors: true }, { mot: '5ATM WATER RESISTANT', haut: .112, arc: 278, rayon: 1.366, dehors: true }, { mot: 'VV261BYSG', haut: .112, arc: 200, rayon: 1.366, dehors: true }, { mot: 'YG', haut: .112, arc: 143, rayon: 1.366, dehors: true },
      ],
    },
  },
  cadran: {
    r: 1.500, z: [.066, .100], teinte: 'prune', minutes: [1.385, 1.465, 1.468],
    clous: { r: 1.234, cote: .150, haut: .060 }, coins: { a: 1.010, b: 1.376, bout: .0575, talon: .087, plat: .0425, haut: .052 }, orbe: { large: .590, y: 1.0825 },
    date: { heure: 3, x: 1.030, y: 0, large: .207, haut: .153, biseau: .022 },
    ecrits: [{ logo: 'Westwood', y: -.5595, large: .751, relief: .022 }, { mot: 'SWISS MOVEMENT', y: -.8215, haut: .063, large: .538, gras: 15, serre: .66 }],
  },
  // large : demi-largeurs au moyeu, au début du jour, à la pointe ; jour : la fenêtre découpée ; rail : ce qui reste de chaque côté
  aiguilles: {
    matiere: 'dorees',
    heures: { z: .146, haut: .024, long: .956, large: [.0530, .0475, .0135], jour: [.235, .640], rail: .0220, moyeu: .115 },
    minutes: { z: .180, haut: .022, long: 1.370, large: [.0400, .0375, .0125], jour: [.283, 1.000], rail: .0200, moyeu: .098 },
    secondes: { z: .216, long: 1.360, large: [.0055, .0085], queue: .335, orbe: .195 },
  },
  bracelet: {
    // demi-largeur près de la boîte, puis au fermoir ; rang : largeur d'un rang doré ; pas : longueur d'un maillon
    large: [.880, .780], pas: .480, rang: .196, jeu: .006, about: { fin: 2.100, sous: .012 },
    trace: [[2.130, -.215], [2.46, -.470], [2.76, -.880], [2.94, -1.46], [2.95, -2.12], [2.71, -2.80], [2.17, -3.38], [1.22, -3.80], [0, -3.93]],
  },
  // un pas par seconde
  mouvement: { quartz: true, pile: ['RENATA', '371'], cadence: 1, epaisseur: .94 },
  son: { haut: 1, force: 1.15 }, // un seul pas par seconde, mais on l'entend
  noms: { lunette: ['Lunette dorée', 1.70], cadran: ['Cadran embossé', 1.45], boitier: ['Boîtier', 1.85], fond: ['Fond clipsé', 1.55], verre: ['Glace et loupe', 1.53] },
  // le plan qui montre les pierres ailleurs s'approche ici des clous et de l'orbe
  plans: { pierres: { vise: [.12, 1.02, .16], cap: .44, site: -.66, demi: .62, angle: 30, dx: .29, flou: .8, z: { verre: 9, lunette: 8, minutes: 7.5, heures: 7.3 } } },
  textes: {
    boitier: ['Le boîtier', 'Un rond {metal}, large de 37 millimètres et haut de 9. Le dessus est brossé en cercle ; la lunette dorée, elle, est polie comme un miroir.'],
    pierres: ['L’orbe', 'À midi, un globe royal pris dans l’anneau de Saturne : la tradition, lancée dans l’espace. Autour, les heures sont des clous en pyramide.'],
    cadran: ['Le cadran', 'Regardez de biais : la signature de la maison est embossée partout, si grande qu’on ne la lit plus. L’orbe revient au bout de la trotteuse. Ici, une heure passe en {duree} secondes.'],
  },
  // le duel : ses mesures, puis une phrase par étape contre chaque montre arrivée avant elle
  duel: {
    mesures: { boitier: ['9', 'millimètres d’épaisseur'], energie: ['371', 'la pile, une Renata'], dos: ['50', 'mètres d’étanchéité'] },
    contre: {
      santos: {
        eclatee: 'La Santos vit d’un ressort et de roues ; la Westwood, d’une pile et d’un cristal.',
        boitier: 'La Santos est un carré serti jusqu’au bracelet ; la Westwood, un rond {westwood.metal} à lunette dorée, à peine plus fin.',
        cadran: 'La Santos cache sa seconde signature dans un chiffre ; la Westwood étale la sienne sur tout le cadran.',
        energie: 'La Santos se remonte au poignet ; la Westwood ne demande rien, jusqu’au jour où sa pile est vide.',
        rouage: 'Dans la Santos, chaque roue va plus vite que la précédente ; dans la Westwood, le moteur pousse et tout ralentit.',
        coeur: 'Un balancier qui bat huit fois par seconde, contre un cristal qui vibre 32 768 fois : voilà pourquoi le quartz dérive moins.',
        dos: 'Dans la Santos, une masse tourne à chaque geste ; dans la Westwood, un circuit et une bobine ont pris sa place.',
      },
      seiko: {
        eclatee: 'Même largeur au poignet, mais deux mondes : un ressort et des roues d’un côté, une pile et un cristal de l’autre.',
        boitier: 'Deux ronds de 37 millimètres, mais la Westwood est plus fine : elle n’a pas de masse oscillante à loger.',
        cadran: 'La trotteuse de la Seiko fait six petits pas par seconde, celle de la Westwood un seul : c’est à ce saut qu’on reconnaît un quartz.',
        energie: 'La Seiko se remonte au poignet et tient 43 heures posée ; la Westwood vit sur sa pile, portée ou non.',
        rouage: 'La Seiko accélère de roue en roue jusqu’à l’échappement ; la Westwood part du moteur et ralentit jusqu’aux aiguilles.',
        coeur: 'Le balancier de la Seiko bat six fois par seconde ; pendant ce temps, le cristal de la Westwood vibre 32 768 fois.',
        dos: 'Dans la Seiko, une masse tourne à chaque geste ; dans la Westwood, presque rien ne bouge.',
      },
    },
  },
};
