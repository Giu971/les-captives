// Piaget Aura haute joaillerie, référence G0A49140 : or blanc, diamants et rubis, pièce unique de 2024. Proportions relevées sur les photos du Grand Prix d'Horlogerie de Genève, de face et de trois quarts : aucun plan n'a été trouvé, aucune photo n'est copiée. Unité : 1 = 10 mm.
// Tout est donné pour un quart de la montre, entre trois heures et midi ; js/joyau.js reflète le reste.
export default {
  id: 'aura', nom: 'Aura',
  phrase: 'Un soleil de {gemmes} dans une armure de diamants.',
  cage: { duree: 62, prisme: 1.05 },
  metal: 'orBlanc', pierres: 'grandRubis',
  atelier: { metal: ['orBlanc', 'orJaune', 'orRose'], pierres: ['grandRubis', 'saphir', 'blanc', 'noir'], aiguilles: ['acier', 'dorees', 'noires'] },
  // la vraie n'a pas de matière lumineuse : la nuit, ce sont les pierres de son cadran qui rougeoient
  lume: { couleur: '#ff2d55', pierres: true },
  reserve: 36,
  // ouverture : le bord du cadran ; contour : le bord du boîtier
  forme: { cotes: 4, demi: 1.72, joyau: { ouverture: [[1.060, 0], [.970, .450], [.785, .860], [.245, 1.260]], contour: [[1.630, 0], [1.560, .500], [1.385, .940], [1.205, 1.345], [1.020, 1.750]] } },
  lunette: { haut: .292, bas: .070, verre: { a: 1.004, z: .244 }, signature: { logo: 'Piaget', x: .012, y: .7635, large: .597 } },
  boitier: {
    dessus: { haut: .205, bas: .040 }, bas: -.400, dessous: -.455, puits: 1.490, colonne: .115,
    // vingt-six diamants, chacun taillé pour sa place. deux : posé sur l'axe, il n'existe qu'en haut et en bas
    pierres: [
      { deux: true, coins: [[.220, 1.370], [.217, 1.745], [-.217, 1.745], [-.220, 1.370]] },
      { coins: [[.220, 1.370], [.705, 1.352], [.655, 1.745], [.217, 1.745]] }, { coins: [[.705, 1.352], [1.198, 1.348], [1.018, 1.745], [.655, 1.745]] },
      { coins: [[.400, 1.318], [.690, 1.318], [.800, 1.165], [.770, 1.030]] }, { coins: [[.862, .945], [1.382, .945], [1.203, 1.340], [.752, 1.340]] },
      { coins: [[1.075, .497], [1.558, .503], [1.386, .940], [.892, .940]] }, { coins: [[1.182, .0], [1.628, .0], [1.560, .497], [1.082, .497]] },
    ],
    // x, y, demi-côté, angle
    griffes: [[.225, 1.380, .032], [.395, 1.330, .032, .35], [.700, 1.345, .034], [.770, 1.060, .032, .8], [.885, .940, .032, .5], [1.085, .500, .032, .2], [1.185, 0, .032], [.217, 1.740, .032], [.655, 1.740, .032]],
    couronne: { r: .205, x: 1.615, z: -.185, long: .125, dents: 21, logo: 'PiagetP', large: .120 },
    // le dos n'a pas été trouvé en photo : il reste nu, avec le nom et la référence seulement
    fond: { z: -.535, ecrits: [{ logo: 'Piaget', y: .16, large: 1.050 }, { mot: 'G0A49140', y: -.36, haut: .090, large: .640, gras: 15 }] },
  },
  cadran: {
    z: [.050, .076], graine: 6, jeu: .0065, coin: .040,
    // treize pierres par quart, en trois couronnes
    pierres: [
      [[0, .120], [0, .500], [.195, .455], [.047, .110]], [[.047, .110], [.195, .455], [.320, .350], [.081, .089]], [[.081, .089], [.320, .350], [.415, .178], [.110, .047]], [[.110, .047], [.415, .178], [.448, 0], [.120, 0]],
      [[0, .500], [.195, .455], [.340, .785], [0, .885]], [[.195, .455], [.320, .350], [.562, .592], [.340, .785]], [[.320, .350], [.415, .178], [.700, .297], [.562, .592]], [[.415, .178], [.448, 0], [.755, 0], [.700, .297]],
      [[0, .885], [.185, .865], [.245, 1.250], [0, 1.255]], [[.185, .865], [.340, .785], [.485, 1.085], [.245, 1.250]], [[.340, .785], [.562, .592], [.785, .855], [.485, 1.085]], [[.562, .592], [.700, .297], [.968, .445], [.785, .855]], [[.700, .297], [.755, 0], [1.055, 0], [.968, .445]],
    ],
    griffes: [[0, .500, .027], [.195, .455, .027], [.320, .350, .027], [.415, .178, .027], [.448, 0, .027], [0, .885, .028], [.185, .865, .019], [.340, .785, .028], [.562, .592, .029], [.700, .297, .028], [.755, 0, .028], [0, 1.243, .024], [.243, 1.238, .024], [.483, 1.078, .025], [.779, .845, .026], [.960, .438, .025], [1.046, 0, .024]],
  },
  aiguilles: {
    matiere: 'acier', moyeu: { r: .135, axe: .028 },
    heures: { z: .176, haut: .018, profil: [[-.205, .004], [.105, .088], [.630, 0]] },
    minutes: { z: .204, haut: .018, profil: [[-.200, .004], [.110, .075], [1.000, 0]] },
  },
  bracelet: {
    large: [1.005, .765], pas: .432, colonnes: 5, epais: .225, griffe: .030,
    // demi-boucle [y, z], à la hauteur des pierres ; l'autre moitié est son miroir
    trace: [[1.752, .038], [2.13, -.13], [2.50, -.44], [2.78, -.94], [2.89, -1.58], [2.78, -2.30], [2.36, -2.98], [1.40, -3.50], [0, -3.66]],
  },
  mouvement: { cadence: 6, epaisseur: .64 },
  son: { haut: 1.16, force: .85 }, // son mouvement est minuscule : plus clair et plus discret que les autres
  noms: { lunette: ['Cadre poli', 1.16], cadran: ['Cadran de pierres', 1.06], minutes: ['Aiguilles dauphine', .14], boitier: ['Boîtier de diamants', 1.62], fond: ['Fond', 1.55], flocon: ['Pont de balancier', .5], verre: ['Glace et signature', 1.06] },
  // un cadrage propre à cette montre : le bracelet reste en place, et les diamants coulent du boîtier jusqu'à lui
  plans: { pierres: { vise: [-.98, .92, .16], cap: .52, site: -.40, demi: .84, angle: 28, dx: .20, dy: .10, flou: .7, ote: 0, brume: .2, z: { verre: 6 } } },
  textes: {
    boitier: ['Le boîtier', 'Il n’y a pas de cornes : le bracelet commence là où le boîtier finit. L’or ne se montre presque pas, il ne fait que tenir les diamants.'],
    pierres: ['Les pierres', 'Aucune n’est interchangeable. Chaque diamant est taillé en gradins, à la forme exacte de sa place, et de petites griffes le tiennent par les coins.'],
    cadran: ['Le cadran', '{pierres} {gemmes} en trois couronnes, comme les rayons d’un soleil. La signature flotte devant eux, imprimée sous la glace. Ici, une heure passe en {duree} secondes.'],
    energie: ['L’énergie', 'Un long ressort enroulé dans un tambour. Rien ne le remonte au poignet : il faut tourner la couronne. Ici, c’est à vous de le tendre.'],
    dos: ['Le dos', 'Pas de masse oscillante, juste les ponts et leurs rubis. Cela aide le vrai calibre 40P à tenir dans deux millimètres d’épaisseur.'],
    seconde: ['La roue de secondes', 'Un tour par minute, tout juste. Sur d’autres montres, elle porte la trotteuse ; ici, elle tourne en secret.'],
    echappement: ['L’échappement', 'Deux palettes de rubis arrêtent la roue, puis la relâchent, six fois par seconde. C’est le tic-tac.'],
    balancier: ['Le balancier', 'Il va et vient, rappelé par un spiral plus fin qu’un cheveu. C’est lui qui compte le temps : 21 600 alternances par heure.'],
  },
  // le duel : ses mesures, puis une phrase par étape contre chaque montre arrivée avant elle. Pas de trotteuse : l'étape du cadran compte les aiguilles
  duel: {
    mesures: { boitier: ['8,4', 'millimètres d’épaisseur'], cadran: ['2', 'aiguilles, pas de trotteuse'], dos: ['30', 'mètres d’étanchéité'] },
    contre: {
      santos: {
        eclatee: 'Deux façons de couvrir une montre de pierres : la Santos les veut petites et toutes pareilles, l’Aura les veut grandes et taillées une par une.',
        boitier: 'La Santos montre ses vis et ses cornes ; l’Aura n’en a pas, et son bracelet prolonge le boîtier sans coupure.',
        cadran: 'Sur la Santos, on lit des chiffres romains et la date ; sur l’Aura, il n’y a qu’un soleil de {aura.gemmes} et deux aiguilles.',
        energie: 'La Santos se remonte au poignet ; l’Aura attend qu’on tourne sa couronne, et tient quatre heures de moins.',
        rouage: 'Même chemin, autre allure : la dernière roue de la Santos fait douze tours par minute, celle de l’Aura neuf.',
        coeur: 'Le balancier de la Santos bat huit fois par seconde, celui de l’Aura six : sans trotteuse, cela ne se voit pas, mais s’entend.',
        dos: 'Une masse couvre le dos de la Santos ; rien ne tourne au-dessus de celui de l’Aura, et c’est ainsi qu’un calibre devient ultra-plat.',
      },
      seiko: {
        eclatee: 'Une montre de tous les jours, une pièce unique : sous l’habit, le même chemin, du ressort jusqu’au balancier.',
        boitier: 'Plus de trois millimètres les séparent : sans masse oscillante à loger, l’Aura s’affine.',
        cadran: 'La Seiko donne aussi la seconde et la date ; l’Aura ne garde que l’heure et la minute, et laisse la place aux {aura.gemmes}.',
        energie: 'La Seiko se remonte au poignet et tient 43 heures posée ; l’Aura ne se remonte qu’à la main, pour 36 heures.',
        rouage: 'Même cadence, donc même allure : dans les deux, la dernière roue fait neuf tours par minute.',
        coeur: 'Les deux balanciers battent six fois par seconde : écoutez, ils vont au même pas.',
        dos: 'Dans la Seiko, une masse tourne à chaque geste ; dans l’Aura, rien ne vient couvrir les ponts.',
      },
      westwood: {
        eclatee: 'L’Aura vit d’un ressort et de roues ; la Westwood, d’une pile et d’un cristal.',
        boitier: 'À peine plus d’un demi-millimètre les sépare. Sur la Westwood, le métal se montre ; sur l’Aura, il s’efface sous les pierres.',
        cadran: 'La Westwood étale son nom en relief sur tout le cadran ; l’Aura l’imprime sous la glace, et il flotte au-dessus des {aura.gemmes}.',
        energie: 'La Westwood ne demande rien jusqu’au jour où sa pile est vide ; l’Aura, il faut y penser presque tous les jours.',
        rouage: 'Dans l’Aura, chaque roue va plus vite que la précédente ; dans la Westwood, le moteur pousse et tout ralentit.',
        coeur: 'Un balancier qui bat six fois par seconde, contre un cristal qui vibre 32 768 fois.',
        dos: 'Dans l’Aura, des ponts et leurs rubis ; dans la Westwood, un circuit et une bobine.',
      },
    },
  },
};
