// Tissot PR 100 Chronographe, référence T150.417.11.041.00 : cadran bleu, boîte et bracelet d'acier. Proportions relevées sur les photos officielles de Tissot, de face, de profil et de dos : aucun plan n'a été trouvé, aucune photo n'est copiée. Unité : 1 = 10 mm.
export default {
  id: 'tissot', nom: 'PR 100 Chronographe', court: 'PR 100', geant: 'PR 100', // geant : le nom écrit en immense derrière elle
  phrase: 'Trois compteurs sur un cadran {cadran}, et une aiguille qui part au doigt.',
  // pas de pierres : c'est son cadran qui jette de la lumière sur les murs
  cage: { duree: 52, prisme: .60, nuit: '#9fc3ff' },
  metal: 'acier',
  // les trois cadrans existent chez Tissot ; un quatrième, vert, est laissé de côté
  atelier: { metal: ['acier', 'orJaune', 'noir'], cadran: ['marine', 'ivoire', 'glacier'], aiguilles: ['acier', 'dorees', 'noires'] },
  // le vrai porte du Super-LumiNova sur ses deux aiguilles ; sa couleur n'est pas donnée
  lume: { couleur: '#8fd6ff' },
  forme: { cotes: 0, demi: 2.0, chrono: true, ronde: { flanc: [[2.000, 0], [1.980, .28], [1.932, .52], [1.870, .72], [1.808, .872], [1.661, 1.221], [1.475, 1.686], [1.382, 1.919], [1.293, 2.151], [1.207, 2.384]], bout: [[1.190, 2.424], [1.160, 2.446], [1.030, 2.450]], corne: 1.000, gorge: 1.995 } },
  // levre : où finit le plat poli qui borde la glace ; bord : la hauteur où finit le cône ; rehaut : du cadran jusque sous la glace
  lunette: { dedans: 1.768, levre: 1.830, dehors: 1.985, bas: .115, bord: .160, haut: .376, rehaut: [[1.626, .104], [1.766, .335]], verre: { a: 1.750, z: .420 } },
  boitier: {
    haut: .090, bas: -.520, dessous: -.540, puits: 1.500, siege: [1.700, .050], arete: .030, chute: { rond: true, de: 1.980, k: 1.020, pente: .150, sous: .100, plat: .154 },
    couronne: { logo: 'TissotT', r: .372, x: 2.010, z: -.226, angle: 0, long: .220, dents: 24 },
    poussoirs: { angles: [30, -30], r: .218, x: 1.985, z: -.226, long: .225 },
    fond: {
      a: 1.900, plateau: 1.720, z: -.706, bord: -.580,
      // relevé sur la photo officielle du dos ; le numéro est inventé. arc compté vu de dos ; dehors : le haut des lettres vers le bord
      ecrits: [
        { mot: 'TISSOT', haut: .112, gras: 24, large: .620, arc: 90, rayon: 1.806, dehors: true }, { mot: 'STAINLESS STEEL', haut: .098, arc: 45, rayon: 1.806, dehors: true, metal: ['acier', 'noir'] }, { mot: 'SAPPHIRE CRYSTAL', haut: .098, arc: 137, rayon: 1.806, dehors: true },
        { mot: 'T150417 A', haut: .098, arc: 189, rayon: 1.806 }, { mot: 'WATER-RESISTANT 10bɑr (100m / 330ft)', haut: .098, arc: 263, rayon: 1.806 }, { mot: '417 PRT 100', haut: .098, arc: 350, rayon: 1.806 },
      ],
    },
  },
  cadran: {
    r: 1.655, z: [.066, .100], teinte: 'marine', piste: [1.440, 1.628], minutes: { a: 1.462, b: 1.562, sauf: [28, 29, 31, 32] }, creux: .012, chiffres: .104,
    index: { a: 1.120, court: 1.270, six: 1.310, b: 1.572, large: .043, jumelles: .052, haut: .042 },
    // dans l'ordre : les minutes, les dixièmes, la petite seconde. traits : [combien, de, à, demi-largeur, sauf un sur] ; nombres : [ce qu'on lit, la part du tour, à quelle distance du centre]
    compteurs: [
      { x: -.6383, y: .3685, r: .489, anneau: .019, traits: [[30, .392, .443, .0045, 5], [6, .338, .443, .0060]], nombres: [['30', 0, .256], ['10', 1 / 3, .230], ['20', 2 / 3, .230]] },
      { x: .6383, y: .3685, r: .489, anneau: .019, traits: [[10, .370, .443, .0055]], nombres: [['10', 0, .266], ['2', .2, .266], ['4', .4, .266], ['6', .6, .266], ['8', .8, .266]] },
      { x: 0, y: -.7540, r: .525, anneau: .018, traits: [[60, .430, .480, .0040, 5], [12, .375, .480, .0055]], nombres: [['60', 0, .295], ['15', .25, .262], ['30', .5, .305], ['45', .75, .262]] },
    ],
    date: { x: .9051, y: -.9051, large: .150, haut: .1400, biseau: [.020, .042] },
    ecrits: [{ logo: 'TissotCadran', y: .9465, large: .790 }, { mot: '1853', y: .7750, haut: .113, large: .340, gras: 15 }, { mot: 'SWISS', haut: .062, gras: 14, arc: 259.9, rayon: 1.512 }, { mot: 'MADE', haut: .062, gras: 14, arc: 280.1, rayon: 1.512 }],
  },
  // profil : [distance au centre, demi-largeur] ; lume : [de, à, demi-largeur] ; fente : [début, demi-largeur]
  aiguilles: {
    matiere: 'acier',
    heures: { z: .158, haut: .026, profil: [[-.245, .040], [0, .084], [.270, .088], [.930, .048], [.950, .042]], lume: [.350, .857, .0235], fente: [-.225, .0300] },
    minutes: { z: .200, haut: .024, profil: [[-.245, .040], [0, .080], [.270, .084], [1.440, .046], [1.460, .040]], lume: [.360, 1.360, .0225], fente: [-.225, .0285] },
    // la grande aiguille du chronographe : masse, son contrepoids [longueur, demi-largeur]
    centrale: { z: .242, long: 1.540, large: [.0085, .0050], masse: [.473, .0265], moyeu: .070 },
    petites: { z: .116, long: .415, large: [.0160, .0100], moyeu: .056 },
  },
  bracelet: {
    large: [.975, .840], pas: .500, coeur: .970, barres: [.130, .064], about: { fin: 2.440, suit: .95, sous: .012 },
    trace: [[2.455, -.560], [2.70, -.905], [2.90, -1.42], [2.97, -2.06], [2.76, -2.78], [2.20, -3.38], [1.25, -3.80], [0, -3.93]],
  },
  mouvement: { quartz: true, pile: ['RENATA', '394'], cadence: 1, epaisseur: 1 },
  son: { haut: 1.06, force: 1 },
  noms: { lunette: ['Lunette polie', 1.98], cadran: ['Cadran à compteurs', 1.60], boitier: ['Boîtier et poussoirs', 2.0], fond: ['Fond', 1.90], verre: ['Glace saphir', 1.74] },
  // devant les compteurs, toutes les aiguilles restent en place ; heure : celle où les deux grandes ne cachent rien, 8 h 20
  plans: {
    pierres: { vise: [.12, -.16, .16], cap: -.26, site: -.34, demi: 1.98, angle: 30, dx: .34, flou: .5, ote: 1, brume: .2, heure: 30000, z: { verre: 9, lunette: 8 }, debout: { demi: 2.36, dy: .43 } },
  },
  textes: {
    boitier: ['Le boîtier', 'Un rond {metal}, large de 40 millimètres et haut de 11,26. Les flancs sont brossés, la lunette est polie comme un miroir. Deux poussoirs encadrent la couronne, marquée d’un T.'],
    pierres: ['Les compteurs', 'À 10 heures les minutes, à 2 heures les dixièmes, à 6 heures la petite seconde. Les aiguilles s’écartent : à vous de jouer.'],
    cadran: ['Le cadran', 'Un cadran {cadran}, brossé en rayons, et la date posée de biais avant 5 heures. La plus longue aiguille ne donne pas l’heure : elle mesure. Ici, une heure passe en {duree} secondes.'],
    balancier: ['Le moteur', 'À 32 768 vibrations, le circuit envoie une impulsion : l’aimant bascule d’un demi-tour, une seconde est passée. Le vrai mouvement a quatre moteurs, pour ses compteurs ; un seul est dessiné.'],
  },
  // le duel : ses mesures, puis une phrase par étape contre chaque montre arrivée avant elle
  duel: {
    mesures: { boitier: ['11,26', 'millimètres d’épaisseur'], cadran: ['3', 'compteurs, jusqu’au dixième de seconde'], energie: ['394', 'la pile, une Renata'], dos: ['100', 'mètres d’étanchéité'] },
    contre: {
      santos: {
        eclatee: 'La Santos est faite pour briller ; la Tissot, pour mesurer.',
        boitier: 'Un carré couvert de pierres, contre un rond {tissot.metal} à deux poussoirs, plus épais de près de deux millimètres.',
        cadran: 'La Santos montre l’heure, la seconde et la date ; la Tissot y ajoute trois compteurs et une aiguille qu’on lance.',
        energie: 'La Santos se remonte au poignet ; la Tissot vit sur une pile, et chaque départ du chronographe l’use un peu plus.',
        rouage: 'Dans la Santos, chaque roue va plus vite que la précédente ; dans la Tissot, le moteur pousse et tout ralentit.',
        coeur: 'Un balancier qui bat huit fois par seconde, contre un cristal qui vibre 32 768 fois : de quoi compter les dixièmes.',
        dos: 'Dans la Santos, une masse tourne à chaque geste ; dans la Tissot, un circuit commande tout.',
      },
      seiko: {
        eclatee: 'Deux montres de tous les jours, de deux époques : un ressort d’un côté, une pile de l’autre.',
        boitier: 'La Seiko fait 37 millimètres, la Tissot 40. À la couronne, la Tissot ajoute deux poussoirs.',
        cadran: 'La grande aiguille de la Seiko ne s’arrête jamais ; celle de la Tissot attend qu’on la lance.',
        energie: 'La Seiko se remonte au poignet et tient 43 heures posée ; la Tissot vit sur sa pile, portée ou non.',
        rouage: 'La Seiko accélère de roue en roue jusqu’à l’échappement ; la Tissot part du moteur et ralentit jusqu’aux aiguilles.',
        coeur: 'Le balancier de la Seiko bat six fois par seconde ; pendant ce temps, le cristal de la Tissot vibre 32 768 fois.',
        dos: 'Deux fonds d’acier gravés : celui de la Seiko cache une masse qui tourne, celui de la Tissot un circuit.',
      },
      westwood: {
        eclatee: 'Deux montres à quartz, le même chemin à l’intérieur : l’une joue avec son nom, l’autre avec le temps.',
        boitier: 'La Westwood est plus petite, et plus fine de deux millimètres ; la Tissot, elle, a un chronographe à loger.',
        cadran: 'La Westwood écrit son nom en immense ; la Tissot le garde petit, et laisse la place à trois compteurs.',
        energie: 'Une pile Renata dans chacune : la 371 suffit à trois aiguilles, la 394 en fait marcher six.',
        rouage: 'Même principe des deux côtés : le moteur fait un demi-tour par seconde, et les roues ralentissent jusqu’à l’heure.',
        coeur: 'Le même cœur : un cristal qui vibre 32 768 fois par seconde. La Tissot s’en sert aussi pour compter les dixièmes.',
        dos: 'La Westwood est étanche à 50 mètres, la Tissot à 100 : c’est le chiffre qu’elle porte dans son nom.',
      },
      aura: {
        eclatee: 'Une pièce unique en diamants et rubis, face à une montre faite pour servir tous les jours.',
        boitier: 'L’Aura cache son métal sous les diamants ; la Tissot le montre, brossé d’un côté, poli de l’autre.',
        cadran: 'Deux aiguilles sur un soleil de {aura.gemmes}, contre six aiguilles et trois compteurs.',
        energie: 'L’Aura se remonte à la main, pour 36 heures ; la Tissot ne demande rien, jusqu’au jour où sa pile est vide.',
        rouage: 'Dans l’Aura, chaque roue va plus vite que la précédente ; dans la Tissot, le moteur pousse et tout ralentit.',
        coeur: 'Un balancier qui bat six fois par seconde, contre un cristal qui vibre 32 768 fois.',
        dos: 'Dans l’Aura, des ponts et leurs rubis ; dans la Tissot, un circuit et une bobine.',
      },
      graff: {
        eclatee: 'Deux montres à quartz : l’une a mis tout son prix au-dehors, l’autre tout son esprit au-dedans.',
        boitier: 'La Graff réduit son métal à des griffes ; la Tissot est un bloc {tissot.metal}, avec deux poussoirs à presser.',
        cadran: 'La Graff n’a que deux aiguilles, sur un cadran minuscule ; la Tissot en fait courir six.',
        energie: 'Une pile dans chacune : 55 millions de dollars d’un côté, 395 euros de l’autre, et la même énergie.',
        rouage: 'Même principe des deux côtés : le moteur pousse, et les roues ralentissent jusqu’à l’heure.',
        coeur: 'Le même cœur : un cristal qui vibre 32 768 fois par seconde.',
        dos: 'La Tissot grave ce qu’elle sait faire ; le dos de la Graff, aucune photo ne nous l’a montré.',
      },
    },
  },
};
