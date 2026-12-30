// Matières : lumière de studio, métaux finis à la main (anisotropie), diamants taillés (lancer de rayons interne), verre.
import * as THREE from 'three';
import { rng, TAU } from './outils.js';
import { VAGUE_PIERRE } from './vague.js';

/* ---------- lumière de studio ---------- */
function panneau(sc, w, h, dir, dist, col, k) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
  m.position.copy(new THREE.Vector3(...dir).normalize().multiplyScalar(dist)); m.lookAt(0, 0, 0); sc.add(m); return m;
}
export function studio(renderer, { fond = '#0a0507', bas = '#1a070d', cle = '#ffffff', froid = '#cfdcff', chaud = '#ffc9a0', derriere = 0 } = {}) {
  const sc = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(fond) }, b: { value: new THREE.Color(bas) } },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 a,b;varying vec3 p;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.6,.5,p.y)),1.);}'
  })); sc.add(dome);
  panneau(sc, 16, 7, [0, 1, .55], 14, cle, 7);        // grande boîte à lumière au-dessus
  panneau(sc, 2.2, 18, [-1, .15, .45], 13, froid, 8); // réglette froide à gauche
  panneau(sc, 1.6, 16, [1, .05, .25], 13, chaud, 4.5);  // réglette chaude à droite
  panneau(sc, 9, 1.2, [.2, -.65, .9], 13, cle, 2.2);  // filet bas
  panneau(sc, 7, 5, [-.4, .5, -1], 14, froid, 4);     // contre-jour
  panneau(sc, 5, 1.4, [.5, .1, 1], 14, cle, 2.5);
  if (derriere) panneau(sc, 17, 13, [0, .05, -1], 15, cle, derriere); // la lumière de la montre elle-même
  // voile de face, en dégradé : les surfaces polies ne virent pas au noir et changent de valeur dès qu'elles bougent
  const face = panneau(sc, 26, 22, [0, .12, 1], 20, froid, 1);
  face.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(froid) }, k: { value: new THREE.Color(chaud) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 c,k;varying vec2 u;void main(){float y=u.y+.18*(u.x-.5); float a=.10+1.15*smoothstep(.40,.95,y)+.32*smoothstep(.36,.05,y); gl_FragColor=vec4(mix(mix(c,vec3(1.),.6),mix(k,vec3(1.),.7),smoothstep(.2,.8,u.x))*a,1.);}' });
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(sc, .012, .1, 100).texture; pm.dispose(); return t;
}
// La nuit, il ne reste que des réglettes très minces, derrière et au-dessus : les plats tombent dans le noir, seules les arêtes accrochent un filet.
export function studioNuit(renderer) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#010203');
  panneau(sc, .8, 22, [-1, .1, -.42], 13, '#bfe2ff', 24); panneau(sc, .7, 22, [1, .2, -.60], 13, '#ffdca6', 20); panneau(sc, 20, .6, [0, 1, -.30], 13, '#d9ecff', 15); panneau(sc, 13, .35, [.1, -.55, -.9], 13, '#ffcf94', 5);
  panneau(sc, .35, 15, [-1, .35, .55], 14, '#cfe6ff', 8); panneau(sc, 9, .35, [.25, .95, .75], 14, '#ffffff', 8); // deux fils devant : assez pour deviner les formes
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(sc, .008, .1, 100).texture; pm.dispose(); return t;
}
// Ciel de points lumineux : c'est lui qui fait scintiller les pierres.
// nuit : un ciel presque noir, piqué de peu d'étoiles, froides
export function cielDiamant(renderer, { nuit = false } = {}) {
  const sc = new THREE.Scene(), R = rng(nuit ? 19 : 7); sc.background = new THREE.Color(nuit ? '#05070b' : '#443f44');
  const teintes = nuit ? ['#ffffff', '#dcebff', '#bfdcff', '#ffe6c4'] : ['#ffffff', '#ffffff', '#ffffff', '#dfe8ff', '#ffe9d2', '#ffd3dc'];
  for (let i = 0; i < (nuit ? 96 : 170); i++) {
    const z = R() * 1.7 - .7, a = R() * TAU, r = Math.sqrt(1 - Math.min(1, z * z)), s = nuit ? .22 + R() * R() * .8 : .35 + R() * R() * 2.2;
    panneau(sc, s, s * (.4 + R() * 1.8), [Math.cos(a) * r, z, Math.sin(a) * r], 14, teintes[R() * teintes.length | 0], 2 + R() * R() * 26).rotateZ(R() * 3);
  }
  if (!nuit) { panneau(sc, 12, 5, [0, 1, .5], 15, '#ffffff', 3.2); panneau(sc, 3, 12, [-1, .1, .5], 15, '#dbe5ff', 3); panneau(sc, 2.5, 12, [1, 0, .4], 15, '#ffe0c4', 3); }
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cam = new THREE.CubeCamera(.1, 60, rt), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; cam.update(renderer, sc); renderer.toneMapping = tm;
  return rt.texture;
}

/* ---------- finitions : chaque texture donne le SENS des rayures, la lumière fait le reste ---------- */
function champ(n, fn) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [a, k = 1] = fn((i + .5) / n * 2 - 1, 1 - (j + .5) / n * 2), o = (j * n + i) * 4;
    d.data[o] = Math.cos(a) * 127 + 128; d.data[o + 1] = Math.sin(a) * 127 + 128; d.data[o + 2] = k * 255; d.data[o + 3] = 255;
  }
  x.putImageData(d, 0, 0); return c;
}
const cache = new Map();
const canv = (id, f) => { if (!cache.has(id)) cache.set(id, f()); return cache.get(id); };
function tex(canvas, rayon, { repete = false, data = true } = {}) {
  const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = repete ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.repeat.set(1 / (2 * rayon), 1 / (2 * rayon)); t.offset.set(.5, .5); t.anisotropy = 8; t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; return t;
}
const R0 = rng(3), grain = Array.from({ length: 4096 }, () => R0() - .5);
const bruit = i => grain[((i | 0) % 4096 + 4096) % 4096];
export const sens = {
  soleil: r => tex(canv('soleil', () => champ(512, (x, y) => { const a = Math.atan2(y, x); return [a + bruit(a * 640) * .28]; })), r),
  // le même, plus fin, pour un cadran vu de près : des rayons nets, sans trame
  rayons: r => tex(canv('rayons', () => champ(1024, (x, y) => { const a = Math.atan2(y, x), u = (a + Math.PI) * 110, i = Math.floor(u), f = u - i; return [a + (bruit(i) * (1 - f) + bruit(i + 1) * f) * .26]; })), r),
  colimacon: r => tex(canv('colim', () => champ(512, (x, y) => { const d = Math.hypot(x, y); return [Math.atan2(y, x) + Math.PI / 2 + bruit(d * 300) * .35]; })), r),
  droit: r => tex(canv('droit', () => champ(256, (x, y) => [bruit(y * 220 + 500) * .35])), r, { repete: true }),
  vertical: r => tex(canv('vert', () => champ(256, (x, y) => [Math.PI / 2 + bruit(x * 220 + 900) * .35])), r, { repete: true }),
  cotes: r => tex(canv('cotes', () => champ(1024, (x, y) => { const u = (x * .82 + y * .57) * 8, f = u - Math.floor(u); return [Math.atan2(.82, -.57) + (f - .5) * 1.45 + bruit((x * -.57 + y * .82) * 900 + 40) * .05]; })), r),
  perlage: r => tex(canv('perl', () => {
    const n = 26, pts = []; // chaque goutte recouvre la précédente
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) pts.push([(i + (j & 1) * .5) / n * 2 - 1, j / n * 2 - 1]);
    const rr = 1.22 / n;
    return champ(1024, (x, y) => { let b = null; const j0 = Math.floor((y + 1) / 2 * n); for (let j = j0 + 2; j >= j0 - 2 && !b; j--) for (let i = Math.floor((x + 1) / 2 * n) + 2; i >= Math.floor((x + 1) / 2 * n) - 2; i--) { const px = (i + (j & 1) * .5) / n * 2 - 1, py = j / n * 2 - 1; if ((x - px) ** 2 + (y - py) ** 2 < rr * rr) { b = [px, py]; break; } } return b ? [Math.atan2(y - b[1], x - b[0]) + Math.PI / 2] : [0, 0]; });
  }), r),
};

const chauffe = (m, c) => { m.emissive.set(c); m.emissiveIntensity = 0; return m; };
let TOUS = null;
export function metal(col, rough, { aniso = 0, map = null, clear = 0, env = 1, metalness = 1, spec = 1 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: col, metalness, roughness: rough, anisotropy: aniso, clearcoat: clear, clearcoatRoughness: .04, envMapIntensity: env, specularIntensity: spec });
  if (map) m.anisotropyMap = map; return m;
}
// un jeu commun pour le banc d'essai ; chaque montre a le sien, pour changer d'habit et de lumière sans toucher à ses voisines
export const matieres = () => TOUS ??= palette();
export function palette() {
  const A = { aniso: .85 };
  return {
    acier: metal('#dfe1e6', .1), acierBrosse: metal('#c6c9cf', .3, { ...A, map: sens.droit(.5) }), acierVert: metal('#c6c9cf', .3, { ...A, map: sens.vertical(.5) }),
    orBlanc: metal('#e9e7ea', .12), orRose: metal('#e3a07c', .13), orRoseBrosse: metal('#d8936f', .3, { ...A, map: sens.droit(.5) }),
    noirPoli: metal('#17171b', .12), noirBrosse: metal('#1f1f24', .34, { ...A, map: sens.droit(.5) }), ceramique: metal('#040405', .1, { metalness: 0, clear: 1, env: 1.3 }),
    laiton: metal('#e2b567', .2, { ...A, map: sens.colimacon(.5) }), laitonPoli: metal('#e8c07a', .12), dore: metal('#f3c680', .16, { env: 1.5 }),
    platine: metal('#cfd2d8', .27, { ...A, map: sens.perlage(1.5) }), cotes: metal('#d5d8de', .26, { ...A, map: sens.cotes(1.5) }), cotesNoires: metal('#3a3a42', .28, { ...A, map: sens.cotes(1.5) }), cotesRoses: metal('#dba386', .26, { ...A, map: sens.cotes(1.5) }),
    colim: metal('#d3d6dc', .24, { ...A, map: sens.colimacon(.5) }), soleilOr: metal('#e0ac74', .26, { ...A, map: sens.soleil(1.4) }),
    bleui: metal('#2338b8', .16, { env: 1.5 }), ressort: metal('#9fb0e8', .2, { env: 1.3 }), acierSombre: metal('#6d7178', .22), ressortMoteur: metal('#8fa0cf', .2, { env: 1.2 }),
    rubis: new THREE.MeshPhysicalMaterial({ color: '#c4062f', roughness: .06, metalness: .1, clearcoat: 1, emissive: '#5a0014', emissiveIntensity: .8, envMapIntensity: 1.5 }),
    fente: new THREE.MeshStandardMaterial({ color: '#050506', roughness: .9, metalness: 0, envMapIntensity: .2 }),
    caoutchouc: metal('#0b0c0d', .55, { metalness: 0, env: .8 }),
    creux: metal('#26262c', .45),
    sertissure: metal('#6a676b', .5, { env: .28, spec: .5 }), lit: metal('#c9cad0', .36, { env: .85 }), plaquette: metal('#d4d4da', .55, { env: 1.25, metalness: .22 }), satineFond: metal('#8f8f97', .56, { ...A, map: sens.droit(.09), env: 1, metalness: .7 }), creux: metal('#1c1b1f', .5, { env: .4 }), laque: metal('#020203', .22, { metalness: 0, clear: .22, env: .3, spec: .3 }), blanc: metal('#e9e8ee', .5, { metalness: 0, env: 1.4 }), satine: metal('#cfd0d5', .3, { ...A, map: sens.droit(.11) }), satineDouce: metal('#7d7c84', .36, { ...A, map: sens.droit(.07), env: .75 }), satineSombre: metal('#5d5c63', .32, { ...A, map: sens.droit(.11) }),
    satineLong: metal('#cfd0d5', .3, { ...A, map: sens.vertical(.11) }), satineRond: metal('#b4b4bb', .34, { ...A, map: sens.colimacon(1.3) }), satineTour: metal('#d4d5da', .27, { ...A, map: sens.droit(.09) }),
    satineLarge: metal('#cfd0d5', .28, { ...A, map: sens.droit(.13) }), satineVif: metal('#d8d9de', .19, { aniso: .6, map: sens.droit(.13) }),
    facette: metal('#f1f0ec', .24, { aniso: .6, map: sens.droit(.13), env: 2 }), soleil: metal('#1a2b70', .42, { ...A, map: sens.rayons(1.5), clear: 1 }), encre: metal('#e9ecf2', .5, { metalness: 0 }),
    // les compteurs d'un chronographe : creusés de sillons ronds, si fins qu'on n'en voit que le reflet
    compteur: metal('#0b1230', .34, { ...A, map: sens.colimacon(.5), clear: .3 }), filet: metal('#e3e5ea', .16, { env: 1.1 }), encreFine: metal('#e9ecf2', .5, { metalness: 0 }),
    // l'or d'une montre en deux métaux : il ne suit pas la vague du métal
    or: metal('#efbb58', .13, { env: 1.2 }), orSatine: metal('#e6b252', .28, { ...A, map: sens.droit(.09), env: 1.2 }), orMat: metal('#b98a3a', .34, { env: .8 }), orFacette: metal('#f6c766', .16, { env: 1.7 }),
    satineCercle: metal('#cfd0d5', .3, { ...A, map: sens.colimacon(2.3) }), satineMat: metal('#bcbcc3', .40), givre: metal('#85858d', .62, { env: .8 }), acierFin: metal('#e3e5ea', .14, { env: 1.15 }), satineFin: metal('#c6c9cf', .3, { ...A, map: sens.droit(.16) }),
    // le quartz et son électronique
    cuivre: chauffe(metal('#c8632c', .30, { env: 1.25 }), '#ff7a2a'), fer: metal('#80848c', .30, { ...A, map: sens.droit(.12), env: .8 }), joue: metal('#17181c', .5, { metalness: 0 }), aimant: metal('#41444c', .26), vernis: metal('#120c1a', .34, { metalness: 0, clear: .7 }), vernisBord: metal('#3a2c1c', .6, { metalness: 0 }), resine: metal('#08080a', .46, { metalness: 0 }), etain: metal('#cdd0d6', .26), tube: metal('#c9ced6', .18, { env: 1.1 }),
    cristal: Object.assign(metal('#dcecff', .04, { metalness: 0, clear: 1, env: 2.4 }), { transparent: true, opacity: .46, depthWrite: true }),
    flocon: metal('#f1eff2', .14, { env: 1.25 }), lume: metal('#dfeae6', .5, { metalness: 0, env: 1.1 }),
  };
}

/* ---------- l'atelier : ce dont on peut habiller une montre. Une fiche n'en cite que les noms ---------- */
// pastille : ce qu'on montre dans le panneau ; de, la : le nom dans une phrase
export const METAUX = {
  acier: { nom: 'Acier', de: 'd’acier', col: '#e2e3e7', rough: .11, pastille: ['#ffffff', '#7f838b'] }, orBlanc: { nom: 'Or blanc', de: 'd’or blanc', col: '#e9e7ea', rough: .12, pastille: ['#ffffff', '#8d8b92'] }, platine: { nom: 'Platine', de: 'de platine', col: '#e4e6ea', rough: .115, pastille: ['#ffffff', '#868a92'] }, orJaune: { nom: 'Or jaune', de: 'd’or jaune', col: '#f2bf57', rough: .12, pastille: ['#ffe7a3', '#b17d1f'] },
  orRose: { nom: 'Or rose', de: 'd’or rose', col: '#e79f7a', rough: .13, pastille: ['#ffd9c4', '#b0674a'] }, noir: { nom: 'Acier noirci', de: 'd’acier noirci', col: '#2c2c33', rough: .17, pastille: ['#8a8a96', '#0b0b0e'] },
};
// absorbe : ce que la pierre retient de rouge, de vert et de bleu sur une longueur ; gain : son cœur est plus sombre, on le pousse un peu ; surface : la part de lumière que renvoie sa table, forte pour un diamant, faible pour un rubis
export const GEMMES = {
  blanc: { nom: 'Diamant', des: 'diamants', absorbe: [0, 0, 0], gain: 1, surface: .172, eclat: '#ffffff', pastille: ['#ffffff', '#a9b4c4'] }, noir: { nom: 'Diamant noir', des: 'diamants noirs', absorbe: [1.7, 1.62, 1.42], gain: 1.15, surface: .105, eclat: '#8f949e', pastille: ['#a4a8b4', '#0a0a0d'] },
  rubis: { nom: 'Rubis', des: 'rubis', absorbe: [.05, 2.7, 1.95], gain: 2.0, surface: .078, eclat: '#ff5a78', pastille: ['#ff6d87', '#8e0325'] }, emeraude: { nom: 'Émeraude', des: 'émeraudes', absorbe: [3.1, .42, 1.12], gain: 1.75, surface: .06, eclat: '#4dffb0', pastille: ['#6dffc0', '#04603a'] },
  saphir: { nom: 'Saphir', des: 'saphirs', absorbe: [2.5, 1.2, .05], gain: 2.2, surface: .078, eclat: '#6a94ff', pastille: ['#86a8ff', '#0a1f8c'] },
};
GEMMES.rose = { nom: 'Diamant rose', des: 'diamants roses', absorbe: [.015, .56, .24], gain: 1.30, surface: .080, eclat: '#ffd3e4', pastille: ['#ffb3d1', '#b23a6e'] };
GEMMES.grandRubis = { ...GEMMES.rubis, absorbe: [.05, 3.3, 1.75] }; // taillé grand, le même rubis tournerait à l'orange : celui-ci tire un peu plus sur le framboise
export const LAQUES = {
  acier: { nom: 'Acier', col: '#e4e5ea', rough: .13, env: 1.1, pastille: ['#ffffff', '#7f838b'] },
  noires: { nom: 'Laque noire', col: '#020203', rough: .22, metal: 0, clear: .22, env: .3, pastille: ['#4a4a52', '#020203'] }, bleuies: { nom: 'Acier bleui', col: '#16298c', rough: .17, env: 1.45, pastille: ['#7d93ff', '#0d1a70'] },
  grenat: { nom: 'Laque grenat', col: '#5e0318', rough: .2, metal: 0, clear: .8, env: .9, pastille: ['#c4365a', '#3a0210'] }, dorees: { nom: 'Or', col: '#f2bf57', rough: .14, env: 1.15, pastille: ['#ffe7a3', '#b17d1f'] },
};

// les cadrans brossés en soleil ; est : le mot dans une phrase ; encre : ce qui est imprimé dessus ; eclat : la lumière qu'il jette sur les murs
export const CADRANS = {
  bleu: { nom: 'Bleu', est: 'bleu nuit', col: '#1a2b70', rough: .42, clear: .20, env: 1.55, encre: '#eceef4', eclat: '#7ea2ff', pastille: ['#7f9bff', '#0b1238'] }, argent: { nom: 'Argent', est: 'argenté', col: '#e6e7ec', rough: .44, clear: .5, env: 1.7, encre: '#0b0b0e', eclat: '#eef3ff', pastille: ['#ffffff', '#84888f'] },
  // les trois cadrans d'un chronographe ; piste : l'anneau des minutes ; compteur : le fond des petits cadrans ; filet : l'anneau qui les cerne ; gorge : le creux des aiguilles ; mat : ce que l'encre garde de reflet, une encre noire tournerait au gris
  marine: { nom: 'Bleu', est: 'bleu marine', col: '#15316f', rough: .38, clear: 0, env: 1.7, encre: '#f0f2f7', eclat: '#7ea2ff', pastille: ['#6f97ff', '#081133'], piste: { col: '#122a62' }, compteur: { col: '#0a1a44', env: 1.35, encre: '#f0f2f7' }, gorge: { col: '#141416', rough: .34, env: .7 } },
  ivoire: { nom: 'Blanc', est: 'blanc', col: '#dcd9cf', rough: .52, metal: .30, clear: 0, env: 1.25, encre: '#050506', mat: .12, eclat: '#f4f1ff', pastille: ['#ffffff', '#1d3aa8'], piste: { col: '#f2f2f3' }, compteur: { col: '#1c3fae', env: 1.7, encre: '#f4f6fb' }, filet: { col: '#2243a8', rough: .3 } },
  glacier: { nom: 'Bleu glacier', est: 'bleu glacier', col: '#9bc3df', rough: .40, clear: 0, env: 1.5, encre: '#06080c', mat: .12, eclat: '#a9d4ff', pastille: ['#d6ecff', '#5b8db4'], piste: { col: '#b2d5ec' }, compteur: { col: '#b4cfe2', env: 1.7, encre: '#06080c', mat: .12 } },
  prune: { nom: 'Violet', est: 'violet', col: '#5a1b54', rough: .37, clear: .22, env: 2.05, encre: '#eceaf2', eclat: '#d79bff', pastille: ['#c77fd6', '#2c0a30'] }, ciel: { nom: 'Bleu clair', est: 'bleu clair', col: '#7fa6cf', rough: .40, clear: .3, env: 1.6, encre: '#f4f6fa', eclat: '#a9ccff', pastille: ['#cfe3fb', '#4d6f97'] },
};

// three.js n'applique envMapIntensity qu'au ciel posé sur la matière elle-même, pas à scene.environment : sans ceci, tous les `env` ci-dessus sont ignorés
export function eclairer(scene, ciel) { scene.environment = ciel; for (const m of Object.values(matieres())) { m.envMap = ciel; m.needsUpdate = true; } }

/* ---------- pierres : un polyèdre décrit par ses plans, la lumière rebondit vraiment dedans ---------- */
const RAD = Math.PI / 180;
export const tailles = {
  brillant() { const P = [[0, 0, 1, .33]]; for (let i = 0; i < 8; i++) { const a = i * 45 * RAD, c = Math.cos(a), s = Math.sin(a), t = 34 * RAD, p = 41 * RAD; P.push([c * Math.sin(t), s * Math.sin(t), Math.cos(t), Math.sin(t) * .97 + Math.cos(t) * .02]); P.push([c * Math.sin(p), s * Math.sin(p), -Math.cos(p), Math.sin(p) * .97 + Math.cos(p) * .02]); } return P; },
  grand() { const P = tailles.brillant(); for (let i = 0; i < 8; i++) { const a = (i * 45 + 22.5) * RAD, c = Math.cos(a), s = Math.sin(a), t = 41 * RAD, p = 43 * RAD; P.push([c * Math.sin(t), s * Math.sin(t), Math.cos(t), Math.sin(t) * 1.0 + Math.cos(t) * .02]); P.push([c * Math.sin(p), s * Math.sin(p), -Math.cos(p), Math.sin(p) * 1.0 + Math.cos(p) * .02]); } return P; },
  baguette(w = 1, l = 2) { const P = [[0, 0, 1, .34]]; for (const [x, y, d] of [[1, 0, w], [-1, 0, w], [0, 1, l], [0, -1, l]]) { for (const [t, off] of [[46, 1], [24, .93]]) { const s = Math.sin(t * RAD), c = Math.cos(t * RAD); P.push([x * s, y * s, c, s * d * off + c * (t < 30 ? .1 : .02)]); } const p = 44 * RAD; P.push([x * Math.sin(p), y * Math.sin(p), -Math.cos(p), Math.sin(p) * d + Math.cos(p) * .02]); } return P; },
  // pierre calibrée : n'importe quel polygone convexe (sens direct) autour de l'origine, demi-largeur proche de 1
  calibre(pts) {
    const P = [[0, 0, 1, .34]];
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / l, y = (a[0] - b[0]) / l, d = x * a[0] + y * a[1];
      for (const [t, r, h] of [[46, 0, .02], [24, .07, .1], [-1, 0, .02]]) { const q = t < 0 ? 44 * RAD : t * RAD, s = Math.sin(q), c = Math.cos(q); P.push([x * s, y * s, t < 0 ? -c : c, s * (d - r) + c * h]); } });
    return P;
  },
  // taille brillant pour n'importe quel contour convexe tenu dans un carré de demi-côté 1 : rond, coussin, poire, marquise, triangle. grandes, petites : les directions, en degrés, de ses facettes principales et de celles qui les séparent
  // table : sa taille ; haut : la couronne ; fond : la culasse, qui se referme toujours en un point
  brillante(contour, grandes, petites, { table = .56, haut = .31, fond = .86 } = {}) {
    const P = [[0, 0, 1, haut + .02]], pan = (x, y, d, pente, s) => { const n = Math.hypot(1, pente); P.push([x * pente / n, y * pente / n, s / n, (d * pente + .02) / n]); };
    for (const [liste, k, q] of [[grandes, 1, 1], [petites, 1.38, 1.07]]) for (const a of liste) { const x = Math.cos(a * RAD), y = Math.sin(a * RAD), d = Math.max(...contour.map(p => p[0] * x + p[1] * y)); pan(x, y, d, k * haut / ((1 - table) * d), 1); pan(x, y, d, q * fond / d, -1); }
    return P;
  },
  // taille à gradins : des marches parallèles au contour, deux dessous et deux dessus. pts : un polygone convexe (sens direct) autour de l'origine ; un côté sur deux est un angle coupé, qui n'a qu'une marche
  gradins(pts, { dessus = [[47, .13], [30, .25]], dessous = [[52, .42], [38, 1]] } = {}) {
    const P = []; let H = .02; for (const [t, l] of dessus) H += l * Math.tan(t * RAD); P.push([0, 0, 1, H]);
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / l, y = (a[0] - b[0]) / l, d = x * a[0] + y * a[1], coin = i % 2 === 0;
      for (const [marches, s] of [[coin ? [[40, 1]] : dessus, 1], [coin ? [[50, 1]] : dessous, -1]]) { let r = d, h = .02; for (const [t, w] of marches) { const S = Math.sin(t * RAD), C = Math.cos(t * RAD); P.push([x * S, y * S, s * C, S * r + C * h]); r -= w; h += w * S / C; } }
    });
    return P;
  },
};
export function geoTaille(plans, serti = true) {
  const pos = [], nor = [];
  for (const [nx, ny, nz, d] of plans) {
    if (serti && nz < 0) continue;
    const n = new THREE.Vector3(nx, ny, nz), u = new THREE.Vector3(Math.abs(nz) > .9 ? 1 : 0, 0, Math.abs(nz) > .9 ? 0 : 1).cross(n).normalize(), v = n.clone().cross(u), o = n.clone().multiplyScalar(d);
    let poly = [[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([a, b]) => o.clone().addScaledVector(u, a).addScaledVector(v, b));
    for (const q of plans) {
      if (q[0] === nx && q[1] === ny && q[2] === nz) continue;
      const f = p => p.x * q[0] + p.y * q[1] + p.z * q[2] - q[3], out = [];
      poly.forEach((p, i) => { const b = poly[(i + 1) % poly.length], fa = f(p), fb = f(b); if (fa <= 1e-6) out.push(p); if ((fa < 0) !== (fb < 0) && Math.abs(fa - fb) > 1e-9) out.push(p.clone().lerp(b, fa / (fa - fb))); });
      poly = out; if (poly.length < 3) break;
    }
    for (let i = 1; i + 1 < poly.length; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) { pos.push(p.x, p.y, p.z); nor.push(nx, ny, nz); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
// haut : la demi-hauteur de l'image, en pixels ; plus une pierre est petite à l'écran, plus son ciel est doux, sinon ses facettes clignotent
export const reglagePierres = { rebonds: 4, haut: { value: 900 }, ciel: { value: null }, tourne: { value: 0 }, force: { value: 1 }, fond: { value: 1 }, brume: { value: 0 }, brumeCol: { value: new THREE.Color('#0c0407') } };
// La couleur d'une pierre vient du chemin parcouru dedans : le reflet de surface reste blanc, le cœur se colore. lum : la lumière du lieu ; onde : la vague qui la fait changer (vague.js) ; braise : la lueur qu'elle rend la nuit ; propre : chaque pierre apporte sa couleur (teintes, plus bas), et table, le reflet de sa surface ; monture : ce que renvoie le métal sous elle ; clarte : la lumière qui flotte dans sa masse, pour une pierre pâle qui ne doit pas noircir
const IMMOBILE = { versMontre: { value: new THREE.Matrix4() }, onde: { value: new THREE.Vector4(0, 1, 99, 0) } };
export const teinteDe = id => { const g = GEMMES[id]; return [new THREE.Vector4(...g.absorbe, g.gain), g.surface]; };
export function pierre(plans, { teinte = '#ffffff', libre = false, force = 1, lum = reglagePierres, onde = IMMOBILE, gemme = 'blanc', etats = null, braise = null, side = THREE.FrontSide, rebonds = 9, monture = .15, eclat = 5, propre = false, table = null, clarte = 0 } = {}) {
  const c = new THREE.Color(teinte), [g, s] = teinteDe(gemme), E = etats ?? { gA: { value: g }, gB: { value: g }, sA: { value: table ?? s }, sB: { value: table ?? s } };
  return new THREE.ShaderMaterial({
    side, defines: { NP: plans.length, NB: Math.min(rebonds, reglagePierres.rebonds), LIBRE: libre ? 1 : 0, MONTURE: monture.toFixed(3), ECLAT: eclat.toFixed(2), ...(braise ? { BRAISE: 1 } : null), ...(propre ? { PROPRE: 1 } : null), ...(clarte ? { CLARTE: clarte.toFixed(3) } : null) },
    uniforms: { plans: { value: plans.map(p => new THREE.Vector4(...p)) }, haut: reglagePierres.haut, ciel: lum.ciel, tourne: reglagePierres.tourne, forceG: lum.force, brume: reglagePierres.brume, brumeCol: reglagePierres.brumeCol, fond: lum.fond, teinte: { value: c }, force: { value: force }, ...E, ...onde, ...(braise ? { braise } : null) },
    vertexShader: `${VAGUE_PIERRE.uniforms} varying vec3 vP; varying vec3 vO; flat varying vec3 vN,rx,ry,rz; varying float vD; uniform float haut; flat varying float doux;
      #ifdef PROPRE
      attribute vec4 couleurs; flat varying vec4 vC;
      #endif
      void main(){
        #ifdef PROPRE
        vC=couleurs;
        #endif
        mat4 m=modelMatrix;
        #ifdef USE_INSTANCING
          m=modelMatrix*instanceMatrix;
        #endif
        vec3 s=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz));
        rx=m[0].xyz/s.x; ry=m[1].xyz/s.y; rz=m[2].xyz/s.z;
        vec4 w=m*vec4(position,1.); vP=position; vN=normal;
        vec3 d=cameraPosition-m[3].xyz; vO=vec3(dot(d,rx),dot(d,ry),dot(d,rz))/s;
        vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; { vec4 c=viewMatrix*vec4(m[3].xyz,1.); doux=clamp(log2(20./max(1.,s.x*projectionMatrix[1][1]*haut/max(.01,-c.z))),0.,3.2); } ${VAGUE_PIERRE.sommet}
      }`,
    fragmentShader: `uniform vec4 plans[NP]; uniform samplerCube ciel; uniform float tourne,forceG,force,brume,fond; uniform vec3 teinte,brumeCol; uniform vec4 gA,gB;
      #ifdef BRAISE
      uniform vec3 braise;
      #endif
      #ifdef PROPRE
      flat varying vec4 vC;
      #endif
      uniform float sA,sB; flat varying float neuf,choc,grainP;
      varying vec3 vP; varying vec3 vO; flat varying vec3 vN,rx,ry,rz; varying float vD; flat varying float doux;
      vec3 monde(vec3 d){ vec3 w=d.x*rx+d.y*ry+d.z*rz; float c=cos(tourne),s=sin(tourne); return vec3(c*w.x+s*w.z,w.y,-s*w.x+c*w.z); }
      vec3 lum(vec3 d,float l){ return textureLod(ciel,monde(d),l+doux).rgb; }
      void main(){
        vec3 V=normalize(vP-vO), N=vN; if(dot(V,N)>0.) N=-N;
        float f0=mix(sA,sB,neuf), c=max(0.,-dot(V,N)); float F=f0+(1.-f0)*pow(1.-c,5.);
        vec3 table=min(lum(reflect(V,N),1.),vec3(ECLAT*min(1.,.25+fond)))*F, col=vec3(0.); // au-delà, les tables virent au confetti blanc ; la nuit, encore plus tôt
        #ifdef PROPRE
        vec4 gemme=vC;
        #else
        vec4 gemme=mix(gA,gB,neuf);
        #endif
        vec3 abso=gemme.rgb*(.82+.36*grainP), att=vec3(1.-F); // deux pierres n'ont jamais tout à fait la même teinte
        vec3 rd=refract(V,N,1./2.42), p=vP-N*.001;
        #ifdef BRAISE
        float prof=0., part=1.;
        #endif
        for(int b=0;b<NB;b++){
          float t=1e3; vec3 n=vec3(0.,0.,1.);
          for(int i=0;i<NP;i++){ float k=dot(plans[i].xyz,rd); if(k>1e-4){ float q=(plans[i].w-dot(plans[i].xyz,p))/k; if(q<t){t=q;n=plans[i].xyz;} } }
          #ifdef BRAISE
          prof+=part*clamp(t,0.,3.); part*=.62;
          #endif
          p+=rd*max(t,0.); att*=exp(-abso*clamp(t,.18,4.)); float ci=dot(rd,n), k2=1.-2.42*2.42*(1.-ci*ci);
          if(k2>0.){
            float r=.172+.828*pow(1.-sqrt(k2),5.);
            #if LIBRE==0
            if(n.z<0.) col+=att*(1.-r)*vec3(1.,.953,1.047)*mix(min(.15,MONTURE),MONTURE,fond)*fond;
            else
            #endif
            { vec3 a=refract(rd,-n,2.36), g=refract(rd,-n,2.42), v=refract(rd,-n,2.49);
              vec3 cg=lum(g,.5); vec3 cr=dot(a,a)>.1?lum(a,.5):cg, cb=dot(v,v)>.1?lum(v,.5):cg*.4;
              col+=att*(1.-r)*vec3(cr.r,cg.g,cb.b); }
            att*=r; if(max(att.r,max(att.g,att.b))<.03) break;
          }
          rd=reflect(rd,n); p-=n*.001;
        }
        col+=att*lum(rd,2.)*.35;
        #ifdef CLARTE
        { vec3 m=monde(rd); col+=exp(-gemme.rgb*1.35)*CLARTE*fond*(.22+1.10*pow(.5+.5*m.y,2.)+.55*rd.z*rd.z); } // elle change d'une facette à l'autre, sinon la pierre tourne au bonbon
        #endif
        col=(col*gemme.a+table)*teinte*force*forceG;
        #ifdef BRAISE
        #ifdef PROPRE
        col+=max(braise.r,max(braise.g,braise.b))*exp(-vC.rgb*1.9)*(.004+.026*prof*prof);
        #else
        col+=braise*(.004+.030*prof*prof); // la nuit, la pierre rend de la lumière : plus le rayon y voyage, plus elle rougeoie
        #endif
        #endif
        col=col*(1.+2.5*choc)+vec3(1.1,1.,.84)*choc*(.35+2.2*pow(max(0.,monde(N).y*.6+monde(N).z*.5),3.));
        col=mix(brumeCol,col,exp(-brume*brume*vD*vD));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
// une couleur par pierre : la même série peut aller du jaune au bleu. couleurs : ce que chacune retient de rouge, de vert, de bleu, et son gain
export function teintes(im, couleurs) { im.geometry.setAttribute('couleurs', new THREE.InstancedBufferAttribute(Float32Array.from(couleurs.flat()), 4)); return im; }
export function serties(plans, matrices, opts = {}) {
  const im = new THREE.InstancedMesh(opts.geo || geoTaille(plans, !opts.libre), opts.mat || pierre(plans, opts), matrices.length);
  matrices.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; return im;
}

/* ---------- verre : seulement des reflets, ajoutés par-dessus ---------- */
export function verre({ force = 1, teinte = '#eef2ff', flou = 2.5, lum = reglagePierres, dose = { value: 1 } } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { ciel: lum.ciel, dose, force: { value: force }, teinte: { value: new THREE.Color(teinte) }, flou: { value: flou } },
    vertexShader: `varying vec3 n,w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `uniform samplerCube ciel; uniform float force,flou,dose; uniform vec3 teinte; varying vec3 n,w;
      void main(){ vec3 V=normalize(w-cameraPosition), N=normalize(n); if(dot(V,N)>0.)N=-N; float f=.04+.96*pow(1.-max(0.,-dot(V,N)),5.);
      vec3 c=textureLod(ciel,reflect(V,N),flou).rgb; c=min(c,vec3(5.)); gl_FragColor=vec4((c*f*1.3+f*.12)*teinte*force*dose,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  });
}

/* ---------- éclats : une étoile à six branches quand une pierre renvoie une lampe droit dans l'œil ---------- */
export function eclats(matrices, { graine = 9, force = 1, dose = { value: 1 }, couleur = { value: new THREE.Color(1, 1, 1) } } = {}) {
  const R = rng(graine), n = matrices.length, g = new THREE.InstancedBufferGeometry(), o = new Float32Array(n * 3), d = new Float32Array(n * 3), p = new THREE.Vector3();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  matrices.forEach((m, i) => { p.setFromMatrixPosition(m); o.set([p.x, p.y, p.z], i * 3); const e = m.elements, z = new THREE.Vector3(e[8], e[9], e[10]).normalize(); z.x += (R() - .5) * .5; z.y += (R() - .5) * .5; z.z += (R() - .5) * .5; z.normalize(); d.set([z.x, z.y, z.z], i * 3); });
  g.setAttribute('ou', new THREE.InstancedBufferAttribute(o, 3)); g.setAttribute('vers', new THREE.InstancedBufferAttribute(d, 3)); g.instanceCount = n;
  const me = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { force: { value: force }, dose, couleur, tourne: reglagePierres.tourne, brume: reglagePierres.brume },
    vertexShader: `attribute vec3 ou,vers; uniform float tourne,brume; varying vec2 u; varying float k; varying vec3 c;
      void main(){ vec4 w=modelMatrix*vec4(ou,1.); vec3 N=normalize(mat3(modelMatrix)*vers), V=normalize(w.xyz-cameraPosition), r=reflect(V,N);
        float a=cos(tourne*.6),b=sin(tourne*.6); r=vec3(a*r.x+b*r.z,r.y,-b*r.x+a*r.z);
        k=0.; k+=pow(max(0.,dot(r,normalize(vec3(-.35,.75,.75)))),1700.); k+=pow(max(0.,dot(r,normalize(vec3(.62,.25,.8)))),1700.); k+=.8*pow(max(0.,dot(r,normalize(vec3(-.7,-.1,.75)))),1700.); k+=.7*pow(max(0.,dot(r,normalize(vec3(.1,-.55,.85)))),1700.);
        k*=step(0.,-dot(V,N))*exp(-brume*brume*dot(w.xyz-cameraPosition,w.xyz-cameraPosition)); c=mix(vec3(1.),vec3(.8,.88,1.15),fract(ou.x*37.)); u=position.xy; vec4 mv=viewMatrix*w; mv.xyz*=1.-.22/max(1.,-mv.z); float t=(.06+.20*k)*step(.03,k)*(-mv.z)*.07; mv.xy+=position.xy*t; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float force,dose; uniform vec3 couleur; varying vec2 u; varying float k; varying vec3 c;
      void main(){ float l=length(u), e=0.; for(int i=0;i<3;i++){ float a=float(i)*1.0471976+.5235988; vec2 d=vec2(cos(a),sin(a)); float x=abs(dot(u,d)), y=abs(dot(u,vec2(-d.y,d.x))); e+=exp(-y*70.)*pow(max(0.,1.-x),3.); }
        e=e*.8+exp(-l*l*90.)*2.; gl_FragColor=vec4(c*mix(vec3(1.),couleur,.55)*e*k*force*dose*2.6*smoothstep(1.,.7,l),1.); }`,
  }));
  me.frustumCulled = false; me.renderOrder = 5; return me;
}
