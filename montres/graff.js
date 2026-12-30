// Graff Hallucination, 2014 : une montre à quartz minuscule au milieu d'un bracelet de diamants de couleur. Aucun plan ni aucune dimension n'ont été trouvés : tout est relevé sur la photo du bracelet à plat, publiée par The Jewellery Editor ; aucune photo n'est copiée. L'échelle suppose un tour de poignet de 17,4 cm. Unité : 1 = 10 mm.
export default {
  id: 'graff', nom: 'Hallucination',
  phrase: 'Des diamants de toutes les couleurs, et l’heure cachée au milieu.',
  // la nuit de la salle reste bleue : quelques diamants sont verts, le marbre ne doit pas le devenir
  cage: { duree: 60, prisme: 1.25, nuit: '#b9a4ff' },
  metal: 'platine', pierres: 'rose',
  // seules les pierres du cadran et de la lunette changent ; les diamants de couleur restent ce qu'ils sont
  atelier: { metal: ['platine', 'orJaune', 'orRose'], pierres: ['rose', 'blanc', 'saphir'], aiguilles: ['bleuies', 'acier', 'dorees'] },
  // la vraie n'a pas de matière lumineuse : la nuit, chaque pierre rend un peu de sa couleur
  lume: { couleur: '#ff9ccb', pierres: true },
  forme: {
    cotes: 0, demi: 1.86,
    semis: {
      graine: 27, centre: 1.74,
      // le bracelet à plat, pierre par pierre : taille (R ronde ou ovale, C coussin, E émeraude, P poire, M marquise, T triangle), place en travers et le long, demi-largeur, demi-hauteur (en dixièmes de millimètre), angle, couleur relevée sur la photo
      pierres: 'R -25.7 863.4 13.7 13.7 0 e5c8da|R 5.9 869.4 11.7 10.7 0 d4a2b8|R 29.5 865.5 10.6 11.1 0 e4d6e0|C -61.7 824.6 20 27.4 0 ddadcb|P -21.7 814.3 13.1 16 0 b9966f|R 26 822.3 19.1 19.1 0 d1d155|C 67.1 826.8 19.5 24.2 352 c3b1b4|C -63.9 768.3 21.4 21.4 0 cacabb|P -22.3 751.2 20.4 39.6 343 cb965d|P 26.9 764 19.4 22.8 190 e4ac22|E 72 758.4 23.1 27.6 2 c6c1b2|T -65.1 719.7 19.5 19 0 d9808f|T 19.4 714.3 31.5 27.6 0 dfb521|R 79.4 703.3 19.2 25.9 0 cf7d70|E -62.3 681.5 20.6 17.4 0 bfbca6|P -23.1 684 13.8 16.3 0 a0544e|C 32 669.7 13.9 14.4 0 bd5e64|P -10 652.7 18 27.7 318 c07a0a|E 79.4 647.4 22.5 24.1 0 dfa52a|C -69.1 634.8 25.8 27.4 0 dea1ac|R 32.2 633.8 22.4 17.2 0 cd7279|P -25.2 611.8 11.7 15.4 180 9b685c|C -74.9 583.4 25.1 21.7 4 b47b40|T -16.6 574.3 17.7 16.6 340 b24970|P 31.8 583.4 23.1 36.6 221 b9833f|C 85.7 590.9 23.4 25.1 0 acb486|C -75.4 537.1 27.8 22.1 0 bab7a9|E 97.1 542.8 20.5 21.1 0 d58b90|T -22.7 533.8 13.4 13.4 340 b0665f|R 26.6 524.2 36 31.7 0 dfc85c|T -38.2 496.4 22.8 18.4 0 ddc63f|E -85.1 484.6 17.6 23.2 0 c27372|R 108.1 497.8 13.1 21 18 cc668c|M 74.3 477.9 18.7 40.1 70 958751|P -43.5 449.9 18.3 26.7 176 cc818c|P -8 469.1 9.7 13.1 340 de9ac1|T 26.3 471.7 18.3 14.3 0 df9696|M 14.9 435.4 20.2 45.1 279 d9aa3f|C -84 442.3 18.4 17.3 0 a6af90|C 94.3 425 24.9 26 0 adbcd9|E -84.6 409.7 21.7 12.8 4 cf8ca6|E -28.1 397 22.3 20.7 0 c4c3b8|C 48.3 403.4 17.4 15 332 bd7822|T 15.1 390.9 16.3 17.3 20 dd9fbc|R -89.1 370.3 27.5 24.2 0 b47d31|P 92 361.3 32.4 35.7 145 e8c928|C 44.3 366.8 16 14.5 0 c66c96|R -25.7 355.6 28.3 18.2 0 8e838d|C -89.3 319.7 26 24.4 0 c9c471|P -38 321.8 16.5 20.6 270 cf8aa3|C 27.7 329.2 21.1 21.1 42 b3c3e2|C 119.8 321.2 15.6 13.2 0 cb799e|P -9.5 288.3 21.9 29.1 190 8f929e|E 89.9 304.5 15.4 15.4 35 c08649|R 49.2 287.5 25.1 20.3 0 edc456|E -103.4 270.1 17.8 19.9 0 d27593|P -53.6 278.6 16 27.1 253 a7b9dc|T 118.5 273.5 16.3 14.8 90 c5548a|M -36.5 241.4 20.6 42.4 77 ae9f5b|R 35.4 245.6 24.8 21.4 0 d484b3|M 105.1 242.7 17.5 48.9 60 de98a9|R -106.3 217.3 27.5 33.5 320 ddc747|C -45.7 198.2 23 21.5 354 8096cc|P 14.2 185.5 29.7 45.1 318 c0906a|R 95.5 190.5 35.4 32 0 7a89b6|E 152 188.6 15.4 17.7 0 c7717d|T -136.1 166.8 17.3 19.3 348 989fbe|R -95.6 167.5 16.8 16.3 0 a85790|P -53.6 143.4 24.7 30.4 214 d47573|P 82.7 124.8 24.3 46.4 222 ba6b78|R 146.3 146 27.3 21.7 0 ddb05f|R 7.4 108.6 37.6 34.2 0 c28c1b|C -123.2 121.6 26.9 25.5 14 cb95ae|R -73.9 81.3 33.1 33.1 0 566293|C -146.9 68 25.8 24.1 0 687cb7|C 70.9 70.9 24.7 25.3 40 91a6d1|R 153.2 92.3 31.3 30.7 0 8b9eca|P 107.4 38.9 22.8 31.9 116 b95466|R 163.4 35.4 22.3 22.3 0 d6ba57|R -160.6 4 22.2 35.9 3 c49334|E -104 10.3 29.1 30.9 0 b76785|R 101.1 -17 28.4 28.4 0 ba8d43|R 157.2 -16 26 26 0 6c7dab|C -150.3 -57.1 21.5 24.3 8 ae4a5a|P -102.3 -44.6 19.4 25.2 295 986923|C -66.8 -71.4 24.8 24.8 40 7e8eb8|R 77.1 -81.8 36.1 39.5 0 5a6895|C 146.9 -72.6 24.6 26.3 0 cd8493|R 0.5 -109 38.5 36.9 0 c27583|R -124.6 -102.7 32.1 22.5 0 d07e8a|P 133.7 -126.3 24 34.3 92 c8a148|E -133.7 -156.8 23.1 29.2 3 dabc3f|P -71.8 -142.1 28.5 33.3 76 cda74c|R -9.7 -172.7 26.4 25.8 0 ce8094|E 55.5 -159.5 27.7 39.1 343 b57a4a|R 116.6 -180 31.4 32.6 0 90a0c7|P -67.6 -197.9 25.1 38 42 8f9bbd|M -117.1 -216.6 17.7 36.6 46 d16a7a|C -1.1 -220.6 20.4 19.9 0 ce9c40|E 43.4 -220 16.6 18.3 354 b95f73|M 102.3 -249.7 26.2 42.8 24 e2a0ab|R 134.9 -225.7 11.4 13.1 0 b36677|R -37.7 -251.4 21.7 21.7 0 d5bd59|R 31.9 -267.9 38.4 25.6 344 c9a24e|R -116.6 -259.4 14.9 17.7 0 cd83a0|P -78.7 -270 15.9 23 45 e4be80|C 79.2 -307.7 23.6 24.1 42 dabe6a|R -99 -308.3 33.4 23.5 342 7984a8|P -28 -309.1 28 43.4 332 d0a349|P 16.6 -309.7 15.4 18.3 20 9e5a89|P 113.7 -338.9 18.8 27.3 0 ab6951|R 50.1 -350 31.7 23.4 344 e29b9f|R 0.1 -351.4 16 18.2 340 8092c0|E -92.6 -366.8 30 31.7 355 d98f8f|R -32.1 -380.1 23.7 23.7 0 ca7384|C 30.3 -396.7 26.8 22.9 0 b1b08b|R 93.2 -402.7 31.3 30.2 0 d9b81a|T -89.7 -418.9 23.6 18 180 ad735d|R -16.5 -435.4 39.3 25.5 340 e3c443|E 43.3 -455.5 21.4 27.3 352 c68f1e|R 91.4 -456.1 23.7 21.5 0 8a9cc9|E -95.5 -462.9 17.7 22.8 0 c55f8f|M -60 -464 15.4 27.4 20 ebb74a|P -16 -481.1 19.3 22.7 288 d8828d|E -88.6 -513.1 21.7 22.3 0 b4b6a4|E -48 -516 14.3 21.7 6 b8596b|P 17.3 -518 31.5 40.6 315 9f8e34|C 86.3 -505.9 25.8 25.8 0 bfbc8e|E -87.4 -565.7 16.9 24.8 0 a87314|R -32.6 -566.1 33 21.4 0 e3bd31|C 88 -553.6 18.5 20.1 0 c16e6a|R 40.1 -574.4 22 34.4 330 a09464|C -71.4 -621.7 29.1 27.4 0 d2aa85|T -7 -600.4 17.8 16.9 305 b37952|C 38.3 -630.8 14.7 16.3 0 d0637a|R 82.3 -614.9 19.3 34.5 354 d3869d|P -2.5 -654.4 27.3 36.6 34 cda06a|P -60.5 -679.8 28.4 32.2 315 e3e173|C 74.9 -683.3 26.3 28.4 0 e5c843|P -17 -702.8 15.2 19.7 0 dea73e|M -63.1 -743.7 25.2 39.8 32 deb17c|P 9 -738.3 24.6 37.7 332 dfd26e|E 70.3 -730.4 21 17 0 c18c48|R -78.1 -776.5 7.7 8.1 0 b76178|C 15.6 -788.5 14.4 14 0 d47283|R 62.2 -775.7 22.9 23.4 0 baad8d|C -53.1 -812 22.3 26.3 0 d3d09a|P -1.2 -824.1 24.8 36.4 40 ddb443|C 73.8 -819.8 17.1 19.6 0 c4c8ad',
    },
  },
  lunette: { dedans: .452, dehors: .702, haut: .285, serti: { n: 18, r: .580, d: .074 }, verre: { a: .450, z: .238 } },
  boitier: {
    r: 1.560, haut: .030, bas: -.520, dessous: -.575, puits: 1.474,
    // son dos n'a pas été trouvé en photo : il reste nu, avec le nom seulement
    fond: { z: -.625, ecrits: [{ logo: 'Graff', y: .10, large: 1.500 }, { mot: 'HALLUCINATION', y: -.30, haut: .085, large: .900, gras: 14 }] },
  },
  cadran: {
    z: [.045, .078], r: .418, bord: .640, graine: 3, jeu: .0035,
    rangs: [.440, .298, .040, -.195, -.430], colonnes: [-.430, -.250, 0, .250, .430],
    midi: { nid: [[.092, .430], [-.092, .430], [-.132, .346], [-.066, .306], [-.030, .256], [0, .196], [.030, .256], [.066, .306], [.132, .346]], blanc: [[.062, .408], [-.062, .408], [-.066, .356], [0, .240], [.066, .356]] },
  },
  aiguilles: {
    matiere: 'bleuies', moyeu: { r: .084, axe: .018 },
    heures: { z: .158, haut: .010, profil: [[0, .036], [.070, .036], [.290, .003]] },
    minutes: { z: .184, haut: .010, profil: [[0, .030], [.070, .030], [.412, .003]] },
  },
  bracelet: {
    // tour : la longueur de la boucle ; large : demi-largeur au milieu, puis au fermoir ; demi-boucle [y, z], à la hauteur des pierres
    tour: 17.12, large: [1.86, .98],
    trace: [[0, .205], [.95, .195], [1.70, .060], [2.36, -.33], [2.87, -.96], [3.10, -1.76], [3.01, -2.62], [2.56, -3.37], [1.74, -3.89], [.86, -4.13], [0, -4.19]],
  },
  mouvement: { quartz: true, cadence: 1, epaisseur: .94 },
  son: { haut: 1.32, force: .8 }, // une montre minuscule sous beaucoup de pierres : un tic clair, à peine posé
  noms: { lunette: ['Pierres du centre', 1.60], cadran: ['Cadran de pierres', .50], minutes: ['Deux aiguilles', .14], boitier: ['Boîtier', 1.54], fond: ['Fond', 1.50], verre: ['Glace', .46] },
  // de près sur les pierres, sans ôter le bracelet : c'est lui, la montre. Le bord gauche laisse sa place au texte. Le cadran reste au milieu de ses pierres
  plans: {
    pierres: { vise: [-.92, .72, .20], cap: -.40, site: -.34, demi: 1.06, angle: 28, dx: .20, dy: .0, flou: .6, ote: 0, brume: .2, z: { verre: 6 } },
    cadran: { vise: [0, 0, .14], cap: -.30, site: -.30, demi: 1.22, angle: 30, dx: .42, flou: .7, brume: .2, z: { verre: 6, minutes: .02 } },
  },
  textes: {
    boitier: ['Le boîtier', 'Un tambour {metal}, que les pierres cachent en entier. Ni cornes, ni couronne visible : ici, la montre, c’est le bracelet.'],
    pierres: ['Les pierres', 'Plus de 110 carats, et pas deux pierres pareilles : rondes, poires, marquises ou émeraudes. Chacune a sa place, son chaton et ses griffes.'],
    cadran: ['Le cadran', 'Un tout petit disque pavé de {gemmes}, cerclé des mêmes. Un diamant blanc en pointe marque midi. Ici, une heure passe en {duree} secondes.'],
  },
  // le duel : ses mesures, puis une phrase par étape contre chaque montre arrivée avant elle. Ni épaisseur ni étanchéité connues : ce sont ses diamants et son prix qui la mesurent
  duel: {
    mesures: { boitier: ['110', 'carats de diamants, et plus'], cadran: ['2', 'aiguilles, pas de trotteuse'], energie: ['1', 'pile, et rien à remonter'], dos: ['55', 'millions de dollars, à sa sortie'] },
    contre: {
      santos: {
        eclatee: 'La Santos porte des centaines de pierres toutes pareilles ; dans la Graff, aucune ne ressemble à sa voisine.',
        boitier: 'Sur la Santos, les pierres habillent une montre ; sur la Graff, la montre se cache entre les pierres.',
        cadran: 'La Santos donne l’heure, la seconde et la date ; la Graff n’a que deux aiguilles, sur un disque de {graff.gemmes}.',
        energie: 'La Santos se remonte au poignet ; la Graff ne demande qu’une pile, de temps en temps.',
        rouage: 'Dans la Santos, chaque roue va plus vite que la précédente ; dans la Graff, le moteur pousse et tout ralentit.',
        coeur: 'Un balancier qui bat huit fois par seconde, contre un cristal qui vibre 32 768 fois.',
        dos: 'La Santos laisse tourner une masse à chaque geste ; dans la Graff, presque rien ne bouge, sauf les couleurs.',
      },
      seiko: {
        eclatee: 'Une montre de tous les jours face à un bracelet de diamants : la plus savante des deux n’est pas la plus chère.',
        boitier: 'La Seiko n’a pas une seule pierre sur son boîtier ; la Graff en est faite.',
        cadran: 'Le cadran de la Seiko remplit la montre ; celui de la Graff tient entre quelques diamants.',
        energie: 'La Seiko se remonte au poignet et tient 43 heures posée ; la Graff vit sur sa pile, portée ou non.',
        rouage: 'La Seiko accélère de roue en roue jusqu’à l’échappement ; la Graff part du moteur et ralentit jusqu’aux aiguilles.',
        coeur: 'Le balancier de la Seiko bat six fois par seconde ; pendant ce temps, le cristal de la Graff vibre 32 768 fois.',
        dos: 'Dans la Seiko, une masse tourne à chaque geste ; dans la Graff, un circuit et une bobine ont pris sa place.',
      },
      westwood: {
        eclatee: 'Deux montres à quartz, le même chemin à l’intérieur : tout ce qui les sépare est au-dehors.',
        boitier: 'La Westwood montre son métal, brossé et poli ; la Graff le réduit à des griffes.',
        cadran: 'La Westwood écrit son nom en immense sur le cadran ; sur celui de la Graff, on n’a vu aucune signature.',
        energie: 'Une pile dans chacune : là-dessus, 55 millions de dollars n’achètent rien de plus.',
        rouage: 'Même mécanique dans les deux : le moteur fait un demi-tour par seconde, et les roues ralentissent jusqu’à l’heure.',
        coeur: 'Le même cœur : un cristal qui vibre 32 768 fois par seconde.',
        dos: 'La Westwood grave son nom et sa référence au dos ; celui de la Graff, aucune photo ne nous l’a montré.',
      },
      aura: {
        eclatee: 'L’Aura taille chaque pierre pour sa place ; la Graff a cherché la place de chaque pierre.',
        boitier: 'L’Aura range ses diamants en lignes, tous blancs ; la Graff mêle les tailles et les couleurs, sans une seule ligne droite.',
        cadran: 'Deux aiguilles de part et d’autre. Le soleil de {aura.gemmes} occupe toute l’Aura ; dans la Graff, le cadran n’est qu’une pierre de plus.',
        energie: 'L’Aura se remonte à la main, pour 36 heures ; la Graff ne demande rien, jusqu’au jour où sa pile est vide.',
        rouage: 'Dans l’Aura, chaque roue va plus vite que la précédente ; dans la Graff, le moteur pousse et tout ralentit.',
        coeur: 'Un balancier qui bat six fois par seconde, contre un cristal qui vibre 32 768 fois.',
        dos: 'Dans l’Aura, des ponts et leurs rubis ; dans la Graff, un circuit et une bobine. Le plus précieux est resté devant.',
      },
    },
  },
};
