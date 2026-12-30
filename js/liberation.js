// La libération : le puits de lumière qui retient la montre se brise en éclats, ils flottent, puis se rassemblent derrière elle et forment son nom.
// Tout est écrit en fonction d'un seul temps, `tau` : l'arrêter fige les éclats en vol, le faire reculer rejoue la scène à l'envers.
import * as THREE from 'three';
import { rng, clamp, lerp, smooth, TAU } from './outils.js';
import { habille, AVANT } from './brume.js';
import { MILIEU_Y } from './stase.js';

export const DEVANT = '2.80'; // le nom reste derrière le bracelet, et passe devant les colonnes
export const RUPTURE = .24, DUREE = 4.2, FOND = 7.5; // l'instant où la lumière cède, la durée totale, la distance du nom derrière la montre
const ONDE = 26, RAYON = 1.95, HAUT = 18.4; // la rupture court le long de la colonne ; rayon et hauteur de celle-ci
const doux = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }, entre = (a, b, x) => doux((x - a) / (b - a));

// ce que la scène entière doit savoir à l'instant tau
export const partition = tau => { const t = tau - RUPTURE; return {
  lumiere: t < 0 ? 1 + 1.5 * (tau / RUPTURE) ** 2 : 2.4 * Math.exp(-t * 2.8) * (1 - smooth(1.1, 2.0, t)), // elle enfle, éclate, retombe
  front: t < 0 ? -1 : t * ONDE, salle: lerp(1, .045, smooth(.02, 1.25, t)), eclair: t < 0 ? 0 : Math.exp(-t * 5),
  approche: entre(.26, 1.80, tau), recul: entre(1.45, 3.75, tau), pose: entre(.28, 2.3, tau), tour: entre(.28, 3.5, tau) * TAU, plonge: Math.sin(Math.PI * clamp((tau - .24) / 1.5)) ** 2, coupe: lerp(40, 8, smooth(.7, 1.9, tau)), nom: smooth(2.55, 3.75, t) }; };

const SOMMET = `attribute vec3 centre,bary; attribute vec2 loc; attribute vec4 al,but; uniform float t; varying vec3 vN,vP,vB; varying vec2 vL; varying vec4 vA; varying float vG,vD,vS; ${AVANT}
  mat3 autour(vec3 a,float w){ float c=cos(w),s=sin(w),k=1.-c; return mat3(c+a.x*a.x*k,a.x*a.y*k+a.z*s,a.x*a.z*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.y*a.z*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k); }
  float doux(float x){ x=clamp(x,0.,1.); return x*x*x*(x*(x*6.-15.)+10.); }
  void main(){ float a=centre.x, d=t-abs(centre.y-${MILIEU_Y.toFixed(2)})/${ONDE.toFixed(1)}; vD=d; d=max(d,0.); vec3 n=vec3(sin(a),0.,cos(a));
    // l'élan part vite, puis l'éclat flotte presque sur place : c'est le ralenti
    float e=1.-exp(-2.3*d); vec3 dir=normalize(n*(.5+al.x)+(al.yzw-.5)*1.15); float loin=mix(1.6,8.6,al.w*al.w*.75+.25*al.y); float r=centre.z; vec3 p=n*r+vec3(0.,centre.y,0.)+dir*(loin*e+.32*d)*vec3(1.,.75,1.); p.y-=.10*d*d; float w=(al.x-.35)*.42*d; p.xz=mat2(cos(w),-sin(w),sin(w),cos(w))*p.xz; p.y=max(p.y,.12+al.z*.5);
    // rassemblement : chacun rejoint sa place dans une lettre, par une courbe
    float g=but.z*doux((t-1.75-but.w)/1.05); vec3 q=vec3(but.xy,-${FOND.toFixed(1)}), m=mix(p,q,.55)+vec3((al.x-.5)*5.,(al.y-.2)*3.,(al.z-.3)*4.); p=mix(mix(p,m,g),mix(m,q,g),g); vG=g; vS=but.z;
    float lacet=a*(1.-g); mat3 R=autour(normalize(al.xyz-.5+1e-3),(1.-g)*(al.w*2.-1.)*9.*(1.-exp(-1.3*d))+(1.-g)*d*(al.x-.5)*.9); vec3 T=vec3(cos(lacet),0.,-sin(lacet)); vec3 o=R*(T*loc.x+vec3(0.,1.,0.)*loc.y)*mix(1.,.42,g)*mix(1.,.86,min(1.,d*4.));
    vN=normalize(mat3(modelMatrix)*(R*vec3(sin(lacet),0.,cos(lacet)))); vec4 W=modelMatrix*vec4(p+o,1.); vP=W.xyz; vL=loc; vA=al; vB=bary; gl_Position=projectionMatrix*viewMatrix*W; gl_Position.z=mix(gl_Position.z,devance(gl_Position.w,avance(p.x+o.x))*gl_Position.w,vG); }`;
// nuit : la lumière qui se brise, et le nom qu'elle forme, prennent la couleur du lume
const ECLATS = `uniform float t,nuit; uniform vec3 couleur,lueur; varying vec3 vN,vP,vB; varying vec2 vL; varying vec4 vA; varying float vG,vD,vS;
  void main(){ if(vD<=0.) discard; vec3 V=vP-cameraPosition; float r=length(V); V/=r; vec3 N=normalize(vN); float c=abs(dot(N,V)); vec3 R=reflect(V,N);
    // une lame de lumière : presque transparente au milieu, vive sur la tranche ; quand elle s'incline, elle prend feu et décompose la lumière
    float h=fract(c*1.5+vA.x*.9+vB.x*.42-vB.y*.25); vec3 arc=clamp(vec3(abs(h*6.-3.)-1.,2.-abs(h*6.-2.),2.-abs(h*6.-4.)),0.,1.); arc*=arc; vec3 or=mix(mix(couleur*vec3(1.,.70,.34),vec3(1.,.90,.72),.6*vA.y*vA.y),mix(lueur,vec3(1.),.35*vA.y)*.62,nuit);
    float m=min(vB.x,min(vB.y,vB.z)), l=fwidth(m)*1.3+.012, tranche=exp(-m*m/(l*l)), coin=vB.x*vB.x, feu=pow(max(0.,abs(R.y*.8+R.x*.35*sign(vA.w-.5))),18.), k=.6*(1.-vG)*smoothstep(.30,.95,vA.z);
    vec3 q=mix(or,arc*1.5,k)*(.030+.20*coin*coin+feu*3.4)+mix(or,vec3(1.,.96,.9),.35)*tranche*(.24+1.6*feu); q=mix(q,or*(.35+.5*vA.y),vG*vG*vG*.9); q*=1.+3.2*exp(-vD*2.4);
    q*=smoothstep(.8,4.2,r)*smoothstep(3.75,2.95,t)*mix(smoothstep(3.1,1.3,t),1.,vS)*mix(1.,.45,smoothstep(9.,16.,vP.y)); gl_FragColor=vec4(q,1.); }`;
export const LETTRES = `uniform sampler2D carte; uniform float force,nuit; uniform vec3 couleur,lueur; uniform vec2 dim;
  float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  void main(){ float m=texture2D(carte,vU).r; if(m<.004||force<.002) discard; vec2 p=(vU-.5)*dim; float g=h(floor(p*7.)), y=vU.y, vu=smoothstep(g*.8,g*.8+.25,force*1.05);
    float lame=p.x*.34-p.y*.16-mod(uT*.55,13.)+5.5, onde=exp(-lame*lame*1.4), grain=.88+.12*h(floor(vec2(p.x*90.,3.))); // une lueur passe lentement d'une lettre à l'autre
    vec3 c=mix(mix(couleur*vec3(1.,.80,.52),vec3(1.,.95,.86),smoothstep(.15,.95,y)*.75+onde*.5),mix(lueur*vec3(.7,.9,1.),vec3(.85,.96,1.),smoothstep(.25,1.,y)*.55+.3*onde)*(.28+.52*y*y+.42*onde),nuit); gl_FragColor=vec4(c*m*vu*grain*(.20+.13*y+.42*onde)*min(1.,force*1.4),m*vu*.92); }`;

export function liberation(scene, { fin = false } = {}) {
  const G = new THREE.Group(); G.visible = false; scene.add(G);
  /* ----- la colonne, pavée d'éclats qui se touchent, et sa poussière de lumière ----- */
  const R = rng(61), NA = fin ? 28 : 40, NY = fin ? 60 : 88, C = [], L = [], A = [], BA = [1, 0, 0, 0, 1, 0, 0, 0, 1], coin = [], ys = [0]; for (let j = 0; j < NY; j++) ys.push(ys[j] + .4 + R() * 1.2); const ech = (HAUT - .3) / ys[NY];
  for (let j = 0; j <= NY; j++) coin.push(Array.from({ length: NA }, (_, i) => [(i + (R() - .5) * .75) / NA * TAU, .3 + ys[j] * ech + (j && j < NY ? (R() - .5) * .16 : 0)]));
  const pose = pts => { const a = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, y = (pts[0][1] + pts[1][1] + pts[2][1]) / 3, q = [R(), R(), R(), R()]; for (const [u, v] of pts) { C.push(a, y, RAYON); L.push((u - a) * RAYON, v - y); A.push(...q); } };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const k = (i + 1) % NA, s = i + 1 === NA ? TAU : 0, a = coin[j][i], b = [coin[j][k][0] + s, coin[j][k][1]], c = [coin[j + 1][k][0] + s, coin[j + 1][k][1]], d = coin[j + 1][i]; if (R() < .5) { pose([a, b, c]); pose([a, c, d]); } else { pose([a, b, d]); pose([b, c, d]); } }
  for (let i = 0, n = fin ? 700 : 1700; i < n; i++) { const a = R() * TAU, y = .4 + R() * (HAUT - 1), r = RAYON * Math.sqrt(R()), s = .025 + .05 * R(), q = [R(), R(), R(), R()], f = R() * TAU; for (let k = 0; k < 3; k++) { C.push(a, y, r); L.push(Math.cos(f + k * TAU / 3) * s, Math.sin(f + k * TAU / 3) * s); A.push(...q); } }
  const n = C.length / 9, but = new THREE.BufferAttribute(new Float32Array(n * 12), 4), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 9), 3)); g.setAttribute('centre', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('loc', new THREE.Float32BufferAttribute(L, 2)); g.setAttribute('al', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('but', but); g.setAttribute('bary', new THREE.Float32BufferAttribute(Array.from({ length: n * 9 }, (_, i) => BA[i % 9]), 3));
  const t = { value: -1 }, couleur = { value: new THREE.Color(1, .8, .5) }, lueur = { value: new THREE.Color(.5, .9, 1) }, nuit = { value: 0 }, eclats = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { DEVANT }, uniforms: { t, couleur, lueur, nuit }, vertexShader: SOMMET, fragmentShader: ECLATS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); eclats.frustumCulled = false; eclats.renderOrder = 4; G.add(eclats);

  /* ----- le nom ----- */
  const toile = document.createElement('canvas'), x = toile.getContext('2d', { willReadFrequently: true }), carte = new THREE.CanvasTexture(toile); carte.anisotropy = 8; carte.colorSpace = THREE.NoColorSpace;
  const force = { value: 0 }, dim = { value: new THREE.Vector2(1, 1) }, decale = { value: 0 }, nom = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 96, 1), habille(LETTRES, { carte: { value: carte }, force, couleur, lueur, nuit, dim, decale }, { defines: { DEVANT }, transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide })); nom.frustumCulled = false; nom.renderOrder = -1; G.add(nom);
  const police = document.fonts?.load('100px "Six Caps"', 'SANTOS').catch(() => {}); let cle = '';
  // Les lettres s'écartent autour de la montre pour rester lisibles ; sur un écran étroit, le nom passe au-dessus d'elle, sur deux lignes s'il est long.
  function compose(texte, { demi, d, aspect }) {
    const k = [texte, demi.toFixed(2), aspect.toFixed(2), document.fonts?.check('100px "Six Caps"')].join(); if (k === cle) return; cle = k; const T = [...texte.toLocaleUpperCase('fr')], px = 84, Hv = demi * (d + FOND) / d, large = 2 * Hv * aspect * .93;
    x.font = '100px "Six Caps", "Familjen Grotesk", sans-serif'; const cap = x.measureText('H').actualBoundingBoxAscent || 90, w = T.map(c => x.measureText(c).width / cap + .045), etroit = aspect < 1.15, m = Math.ceil(T.length / 2); let W = w.reduce((a, b) => a + b, 0);
    let deux = 0, trou = 6.3, h = Math.min(8.2, (large - trou) / W), bas = Math.max(.35, MILIEU_Y - h / 2); const autour = [W, h, bas];
    if (etroit) { const haut = MILIEU_Y + Hv * .85, ombre = MILIEU_Y + 3.15 * (d + FOND) / d; trou = 0; h = Math.min(4.4, large / W, haut - ombre); if (h < 1.6) {
      // la coupe se fait à l'espace le plus proche du milieu ; un nom d'un seul mot s'écarte autour de la montre
      const long = (a, b) => w.slice(a, b).reduce((p, q) => p + q, 0), c = T.reduce((p, q, i) => q !== ' ' ? p : [...p, i], []).sort((a, b) => Math.abs(long(0, a) - W / 2) - Math.abs(long(0, b) - W / 2))[0];
      if (c) { deux = c; W = Math.max(long(0, c), long(c + 1)); h = Math.min(4.4, large / W, (haut - ombre) / 2.14); } else { trou = 3.2; h = Math.min(4.4, (large - trou) / W); } }
    bas = haut - h * (deux ? 2.14 : 1);
      // fenêtre presque carrée : il ne reste rien au-dessus de la montre, le nom s'écarte autour d'elle comme sur un écran large
      if (h < 1.1 && autour[1] > h) { deux = 0; trou = 6.3; [W, h, bas] = autour; } }
    const total = h * W + trou, l = total + 1, H = h * (deux ? 2.14 : 1) + .8; toile.width = Math.min(2048, Math.ceil(l * px)); toile.height = Math.ceil(H * toile.width / l); const e = toile.width / l; x.fillStyle = '#000'; x.fillRect(0, 0, toile.width, toile.height); x.fillStyle = '#fff'; x.font = `${100 * h * e / cap}px "Six Caps", "Familjen Grotesk", sans-serif`; x.textBaseline = 'alphabetic';
    // la montre se tient dans l'écart : c'est lui qui est au centre, pas le mot
    let u = .5; const g0 = .5 + h * w.slice(0, m).reduce((a, b) => a + b, 0) + trou / 2, cx = etroit && !trou ? l / 2 : lerp(l / 2, g0, .75); 
    const debut = (a, b) => .5 + h * (W - w.slice(a, b).reduce((p, q) => p + q, 0)) / 2; if (deux) u = debut(0, deux);
    T.forEach((c, i) => { if (deux && i === deux) { u = debut(deux + 1); return; } if (i === m) u += trou; x.fillText(c, (u + h * .0225) * e, (H - .4 - (i < deux ? 1.14 * h : 0)) * e); u += h * w[i]; });
    carte.dispose(); carte.needsUpdate = true; nom.scale.set(l, H, 1); dim.value.set(l, H); decale.value = l / 2 - cx; nom.position.set(l / 2 - cx, bas - .4 + H / 2, -FOND);
    // une place dans les lettres pour trois éclats sur quatre, les autres se perdent dans le noir
    const D = x.getImageData(0, 0, toile.width, toile.height).data, encre = [], pas = 5, Q = rng(17); for (let j = 0; j < toile.height; j += pas) for (let i = 0; i < toile.width; i += pas) if (D[(j * toile.width + i) * 4] > 128) encre.push(i, j);
    for (let i = 0; i < n; i++) { const s = Q() < .78 && encre.length ? 1 : 0, o = (Q() * encre.length / 2 | 0) * 2, X = s ? encre[o] / e - cx : 0, Y = s ? bas - .4 + H - encre[o + 1] / e : 0, r = Q() * .72; for (let v = 0; v < 3; v++) but.setXYZW(i * 3 + v, X, Y, s, r); } but.needsUpdate = true;
  }
  return {
    groupe: G, tau: 0, sens: 0, police, compose, nom,
    place(cx, cz, az, teinte, lume) { G.position.set(cx, 0, cz); G.rotation.y = az; couleur.value.copy(teinte); lueur.value.copy(lume); G.updateMatrixWorld(true); },
    // efface : le nom s'estompe quand la montre se démonte, pour laisser lire les pièces
    joue(tau, efface = 0, noir = 0) { const T = tau - RUPTURE; t.value = T; nuit.value = noir; eclats.visible = T > 0 && T < 3.76; force.value = partition(tau).nom * (1 - .88 * efface); nom.visible = force.value > .002; G.visible = tau > 0; },
  };
}
