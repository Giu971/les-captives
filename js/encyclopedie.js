// L'encyclopédie : une plaque gravée par vraie montre, qui flotte derrière sa captive. On la choisit, elle vient vers nous, se retourne, et son dos porte la fiche.
// L'index est au dos d'une plaque de plus, qui n'a pas de place au mur. Le texte est du vrai texte, posé exactement sur la plaque.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth, extrude, rounded } from './outils.js';
import { habille } from './brume.js';
import { COMMUN, marbre } from './marbre.js';
import { index, page, anDe } from './fiche.js';
import { LOGOS, peint } from './logos.js';

const PI = Math.PI, MAISON = new THREE.Vector2(1.3, 1.85), COIN = .34, EP = .15, DEVANT = 6, PX = 320; // demi-taille au mur ; coin qui ne s'étire pas ; épaisseur ; distance de lecture ; points par unité de gravure
const io = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };

/* ---------- la matière : or brossé et guilloché, gravure émaillée de noir ; au dos, un métal sombre et satiné ---------- */
const SOMMET = `attribute vec2 coin; uniform vec2 demi; varying vec3 vW,vN,vL,vT; varying vec2 vU; varying float vR,vF;
  void main(){ vec3 p=position; p.xy+=coin*(demi-${COIN.toFixed(2)}); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vL=p; vF=normal.z; vR=0.; vU=p.xy/demi*.5+.5; vN=normalize(mat3(modelMatrix)*normal); vT=normalize(mat3(modelMatrix)*vec3(1.,0.,0.)); gl_Position=projectionMatrix*viewMatrix*w; }`;
const PLAQUE = `${COMMUN}
  uniform sampler2D grave; uniform vec2 demi; uniform float kg,propre,vise,alpha; uniform vec2 bande; uniform vec4 motif; varying vec3 vL,vT; varying float vF;
  float bordure(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  // une boîte à lumière qui suit l'œil : quand la plaque tourne, son reflet la balaie
  float boite(vec3 R){ vec3 r=(viewMatrix*vec4(R,0.)).xyz; float a=(r.y-.42)/.20, b=(r.x+.10)/.42; return exp(-a*a-b*b)*smoothstep(-.2,.5,r.z)+.35*exp(-pow((r.x-.62)/.10,2.))*smoothstep(-.1,.6,r.z); }
  // le tour à guillocher : des rayons qui ondulent, et une rosace au centre
  float tourne(vec2 p){ float r=length(p), a=atan(p.y,p.x); return r<.26?cos(r*72.):cos(a*motif.x+2.3*sin(r*motif.y+1.3*cos(a*motif.z))+r*motif.w*3.); }
  void main(){ FACE vec3 T=normalize(vT), B=cross(N,T); if(vF<0.) B=-B; float ro=dot(texture(marbre,vec2(vL.x*.018+.3,vL.y*.9)),vec4(.2,0.,0.,.8)); vec3 c;
    if(abs(vF)<.92){ c=metal(N,V,1.,.12)*(1.+.6*propre)+DOR*(boite(reflect(V,N))*(1.6*propre+.5*vise)+propre*(.07+.42*smoothstep(-.5,.75,(viewMatrix*vec4(N,0.)).y)*(.45+.55*ro))); }
    else { float dos=vF<0.?1.:1.-kg; vec3 sombre=vec3(0.), or=vec3(0.);
      if(dos>0.){ vec3 M=normalize(N+B*(ro-.5)*.10), s, l=puits(vW,M,V,9.,s); float F=.10+.5*pow(1.-abs(dot(N,V)),4.); sombre=vec3(.0195,.0150,.0118)*(.80+.40*ro)*(1.+l*14.)+(s*.18+alentour(reflect(V,M))*F)*vec3(1.,.86,.66)*.55*(1.-.85*propre)+vec3(1.,.82,.58)*(boite(reflect(V,M))*.075+.020*smoothstep(.25,1.,vU.y)*(.4+.6*ro))*propre; }
      if(dos<1.){ vec2 p=vU*2.-1.; p*=vec2(${MAISON.x.toFixed(2)},${MAISON.y.toFixed(2)}); vec2 q=p-vec2(0.,bande.y); float px=length(fwidth(p)), r=length(q), champ=smoothstep(.0,.02,p.y+.74)*smoothstep(.0,.02,bande.x-.04-p.y)*smoothstep(-.13,-.15,bordure(p,vec2(${MAISON.x.toFixed(2)},${MAISON.y.toFixed(2)}),.34));
        float net=(1.-smoothstep(.20,.55,px*(r<.26?11.5:motif.x/6.2832/r)))*(1.-.8*smoothstep(.02,.30,textureLod(grave,vU,4.6).r)) /* le tour s'apaise autour de la gravure */, h=tourne(q), e=.004; vec2 g=vec2(tourne(q+vec2(e,0.))-h,tourne(q+vec2(0.,e))-h)/e*.0120*net*champ;
        float m=texture(grave,vU).r; vec2 t=vec2(1.6/${(2 * MAISON.x * PX).toFixed(1)},1.6/${(2 * MAISON.y * PX).toFixed(1)}); vec2 k=vec2(textureLod(grave,vU+vec2(t.x,0.),1.2).r-textureLod(grave,vU-vec2(t.x,0.),1.2).r,textureLod(grave,vU+vec2(0.,t.y),1.2).r-textureLod(grave,vU-vec2(0.,t.y),1.2).r);
        float sillon=max(smoothstep(.016,.004,abs(bordure(p,vec2(${MAISON.x.toFixed(2)},${MAISON.y.toFixed(2)}),.34)+.10)),smoothstep(.014,.004,min(abs(p.y+.78),abs(p.y-bande.x)))*step(abs(p.x),1.12));
        vec3 M=normalize(N-T*(g.x-k.x*.9)-B*(g.y-k.y*.9)+B*(ro-.5)*.16*(1.-champ)); or=metal(M,V,(1.-.55*sillon)*mix(.80,.46+.44*h*net,champ),mix(.34,.16,champ))*mix(vec3(1.),vec3(1.10,.96,.80),champ)+DOR*boite(reflect(V,M))*(1.1*propre+.55*vise);
        vec3 s, l=puits(vW,N,V,90.,s); vec3 email=vec3(.0075,.0062,.0055)*(1.+l*20.)+(s*.5+alentour(reflect(V,N)))*.045+boite(reflect(V,N))*.10*propre; or=mix(or,email,smoothstep(.42,.58,m)); }
      c=mix(or,sombre,dos); }
    gl_FragColor=vec4(embrume(c+eclatsPrisme(vW,gN)*(.30+c*1.5)*(1.-propre),vW),alpha); }`;

// la gravure : l'emblème de la maison, l'année immense, puis la marque et le modèle ; sans année connue, la fiche dit quoi graver à sa place
function gravure(f, police) {
  const W = Math.round(2 * MAISON.x * PX), H = Math.round(2 * MAISON.y * PX), D = new Uint8Array(W * H), t = new THREE.DataTexture(D, W, H, THREE.RedFormat, THREE.UnsignedByteType); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.unpackAlignment = 1; t.needsUpdate = true;
  const grave = () => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    const an = String(anDe(f) ?? f.grave ?? '?'), blancs = an.length - 1; x.font = '100px "Six Caps", "Familjen Grotesk", sans-serif'; const h = x.measureText('0').actualBoundingBoxAscent || 90, l = [...an].map(q => x.measureText(q).width), tot = l.reduce((a, b) => a + b, 0), jeu = .07 * h, signe = LOGOS[f.marque], k = Math.min((signe ? 1.30 : 1.86) * PX / h, 2.02 * PX / (tot + jeu * blancs)); x.font = `${100 * k}px "Six Caps", "Familjen Grotesk", sans-serif`;
    let u = (W - (tot + jeu * blancs) * k) / 2; const y = (MAISON.y - (signe ? .06 : .52)) * PX + h * k / 2; [...an].forEach((q, i) => { x.fillText(q, u, y); u += (l[i] + jeu) * k; });
    const ligne = (s, taille, graisse, bas) => { x.font = `${graisse} ${taille * PX}px "Familjen Grotesk", sans-serif`; const w = x.measureText(s).width, z = Math.min(1, 2.16 * PX / w); x.font = `${graisse} ${taille * PX * z}px "Familjen Grotesk", sans-serif`; x.fillText(s, .22 * PX, bas * PX); };
    if (signe) peint(x, f.marque, W / 2, .53 * PX, 1.72 * PX, .56 * PX); if (signe?.mot && f.naissance) ligne(f.modele, .56, 500, 3.36); else { ligne(f.naissance || !f.vue ? f.marque : 'Année lue au dos', .27, 500, 2.98); ligne(f.modele, .43, 500, 3.41); }
    const d = x.getImageData(0, 0, W, H).data; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) D[(H - 1 - j) * W + i] = d[(j * W + i) * 4 + 3]; t.needsUpdate = true;
  };
  grave(); police.then(grave); return t;
}

// où flottent les plaques, comptées depuis la cage : vers le milieu de la salle, hauteur, profondeur. Deux jeux, écran large et écran étroit.
const PLACES = {
  pleine: [[[6.5, 5.9, -5.4], [2.9, 11.2, -4.4]], [[9.3, 3.9, -6.6], [-2.6, 11.6, -5.6]], [[8.2, 8.8, -7.8], [.2, 13.6, -6.6]], [[-8.6, 9.2, -7.4], [5.2, 13.2, -7.4]]],
  vide: [[[-2.5, 4.3, -1.2], [-1.75, 7.9, -1.6]], [[.9, 5.6, -3.4], [1.75, 8.3, -2.4]], [[4.5, 4.5, -5.0], [-1.75, 3.7, -.8]], [[8.0, 6.0, -6.6], [1.75, 4.1, -1.6]], [[4.2, 9.4, -7.2], [0, 12.4, -4.4]], [[-1.4, 9.8, -6.4], [3.6, 12.8, -5.4]]],
};

export function encyclopedie({ sc, cam, S, rendu, fiches, catalogue, hote, calme, police, quand }) {
  const forme = rounded([[-COIN, -COIN], [COIN, -COIN], [COIN, COIN], [-COIN, COIN]], .26), geo = extrude(forme, -EP / 2, EP, .045, { seg: 1, curve: 12, smoothAngle: .45 }), n = geo.attributes.position.count, coin = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { coin[i * 2] = Math.sign(geo.attributes.position.getX(i)); coin[i * 2 + 1] = Math.sign(geo.attributes.position.getY(i)); } geo.setAttribute('coin', new THREE.BufferAttribute(coin, 2)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
  const rien = new THREE.DataTexture(new Uint8Array(4), 2, 2, THREE.RedFormat); rien.needsUpdate = true;
  function plaque(f) {
    const u = { marbre: { value: marbre(rendu) }, grave: { value: f ? gravure(f, police) : rien }, demi: { value: MAISON.clone() }, kg: { value: f ? 1 : 0 }, propre: { value: 0 }, vise: { value: 0 }, alpha: { value: 1 }, bande: { value: f && LOGOS[f.marque] ? new THREE.Vector2(.90, 1.32) : new THREE.Vector2(9, .52) } /* sous l'emblème, un bandeau lisse : où il commence, puis le centre du guilloché, qui rayonne depuis l'emblème */, motif: { value: new THREE.Vector4(...(f?.motif ?? [90, 8, 6, 0])).multiply(new THREE.Vector4(f && LOGOS[f.marque] ? 2 : 1, 1, 1, 1)) }, coupe: { value: new THREE.Vector4(0, 0, 0, 99) } };
    const m = new THREE.Mesh(geo, habille(PLAQUE, u, { vertexShader: SOMMET, transparent: true })); m.frustumCulled = false; m.visible = !!f; sc.add(m); return { f, m, u, pos: new THREE.Vector3(), rot: new THREE.Quaternion(), vise: 0 };
  }

  /* ----- les plaques au mur ----- */
  const rang = id => catalogue.findIndex(c => c.id === id), parCage = S.cages.map(() => []);
  const P = fiches.map((f, j) => { const p = plaque(f), i = rang(f.captive), k = i < 0 ? S.n - 1 : i; p.j = j; p.i = k; p.l = parCage[k].length; parCage[k].push(p); return p; }), registre = plaque(null);
  // ce qui assombrit la salle derrière la plaque qu'on lit
  const nuit = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform float k; void main(){ gl_FragColor=vec4(.010,.006,.004,k); }', transparent: true, depthTest: false, depthWrite: false })); nuit.frustumCulled = false; nuit.renderOrder = 98; nuit.visible = false; nuit.layers.set(1); sc.add(nuit);

  /* ----- la page ----- */
  const dom = document.createElement('section'); dom.id = 'page'; dom.setAttribute('role', 'dialog'); dom.setAttribute('aria-modal', 'true'); dom.setAttribute('aria-labelledby', 'page-titre'); dom.inert = true; hote.append(dom); let rect = null;
  const A = { p: null, k: 0, sens: 0, tour: 0, tour0: 0, tour1: 0, t: 1, vu: false, alpha: 1, quoi: null, retour: null, clavier: false };
  const cadre = { etat: { mode: 'marque', cherche: '' }, fiches, catalogue, ouvre: j => E.ouvre(j), index: () => E.index(), ferme: () => E.ferme(), voir: v => { E.ferme(); quand.voir(v, A.quoi); } };
  function montre() { A.vu = true; dom.replaceChildren(...(A.quoi === 'index' ? index(cadre) : page(fiches[A.quoi], cadre))); dom.dataset.quoi = A.quoi === 'index' ? 'index' : 'fiche'; dom.classList.add('vue'); dom.inert = false; const c = dom.querySelector(A.clavier && A.quoi === 'index' ? 'input' : 'h2'); c?.focus({ preventScroll: true }); }
  function cache() { A.vu = false; dom.classList.remove('vue'); dom.inert = true; }

  const V = new THREE.Vector3(), H = new THREE.Vector3(), Q = new THREE.Quaternion(), QT = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), rayon = new THREE.Raycaster(), INV = new THREE.Matrix4(), BOITE = new THREE.Box3(), RAI = new THREE.Ray();
  const E = {
    plaques: P, parCage, etat: A, vise: -1, loin: DEVANT, dom, get ouvert() { return !!A.p; }, get part() { return A.p ? (calme ? A.alpha : io(A.k)) : 0; },
    // j : la fiche ; mur : elle vient de sa place dans la salle, sinon elle monte du bas de l'image
    ouvre(j, { mur = false, clavier = false, retour = null } = {}) { lance(j, mur ? P[j] : registre, clavier, retour); },
    index({ clavier = false, retour = null } = {}) { lance('index', registre, clavier, retour); },
    ferme() { if (!A.p || A.sens < 0) return; cache(); A.sens = -1; A.tour0 = A.tour; A.tour1 = Math.round(A.tour / PI) % 2 ? A.tour + PI : A.tour; A.t = 1; quand.ferme(A.retour); },
    get bouge() { return !!A.p && (A.sens !== 0 || A.t < 1); },
    // la première image, encore cachée, prépare le voile sombre : rien ne doit accrocher au premier vol
    prepare(oui) { nuit.visible = oui; nuit.material.uniforms.k.value = 0; registre.m.visible = oui; registre.m.position.set(0, -60, 0); },
    // la plaque visée, si elle est près de la cage où l'on se trouve
    viseA(nx, ny) { rayon.setFromCamera({ x: nx, y: ny }, cam); let m = -1, d = 1e9; for (const p of P) { if (Math.abs(S.p - p.i) > .5 || !p.m.visible) continue; INV.copy(p.m.matrixWorld).invert(); RAI.copy(rayon.ray).applyMatrix4(INV); BOITE.min.set(-MAISON.x - .1, -MAISON.y - .1, -EP); BOITE.max.set(MAISON.x + .1, MAISON.y + .1, EP); if (RAI.intersectBox(BOITE, V)) { const e = V.applyMatrix4(p.m.matrixWorld).distanceTo(cam.position); if (e < d) { d = e; m = p.j; } } } return m; },
    // salle : vrai tant que les plaques au mur se voient
    anime(temps, salle) {
      const t = temps.scene, ds = temps.ds, e = clamp((cam.aspect - .85) / .55);
      for (const p of P) {
        const loin = Math.abs(S.p - p.i) > 1.6; p.m.visible = (salle && !loin) || A.p === p; if (!p.m.visible) continue;
        const c = S.cages[p.i], sg = -Math.sign(c.x), [L, N] = (c.fiche ? PLACES.pleine : PLACES.vide)[p.l % (c.fiche ? 4 : 6)], x = c.x + sg * lerp(N[0], L[0], e), y = lerp(N[1], L[1], e), z = c.z + lerp(N[2], L[2], e);
        p.vise = damp(p.vise, E.vise === p.j && A.p !== p ? 1 : 0, 6, ds); const a = Math.atan2(c.x + sg * 5 - x, 14.2 + c.z - z), q = 1.7 * p.j;
        // elle flotte ; visée, elle s'avance et se tourne tout à fait vers nous
        p.pos.set(x, y + .10 * Math.sin(t * .5 + q), z); V.copy(cam.position).sub(p.pos).normalize(); p.pos.addScaledVector(V, .9 * p.vise); H.set(0, 0, 0); const a2 = Math.atan2(V.x, V.z);
        p.rot.setFromAxisAngle(Y, lerp(a - sg * .30 + .10 * Math.sin(t * .23 + q), a2, p.vise)).multiply(QT.setFromAxisAngle(H.set(1, 0, 0), lerp(.05 * Math.sin(t * .31 + q * 2), -Math.asin(clamp(V.y, -.5, .5)), p.vise))).multiply(QT.setFromAxisAngle(H.set(0, 0, 1), .035 * Math.sin(t * .27 + q * 3) * (1 - p.vise)));
        if (A.p !== p) { p.m.position.copy(p.pos); p.m.quaternion.copy(p.rot); p.u.demi.value.copy(MAISON); p.u.propre.value = 0; p.u.kg.value = 1; p.u.alpha.value = 1; p.u.vise.value = p.vise; p.m.scale.setScalar(1); p.m.updateMatrixWorld(); }
      }
      if (A.p) vol(ds);
    },
  };
  function lance(quoi, p, clavier, retour) {
    A.clavier = clavier; if (A.p) { if (A.sens < 0) return; cache(); A.quoi = quoi; if (A.k >= 1) { A.tour0 = A.tour; A.tour1 = A.tour + (calme ? 0 : PI); A.t = 0; } return; } // déjà en main : elle se retourne
    Object.assign(A, { p, quoi, k: 0, sens: 1, tour: 0, tour0: 0, tour1: 0, t: 1, retour, alpha: 0 }); E.vise = -1; quand.ouvre();
  }
  // le chemin d'une plaque, de sa place jusqu'à la page ; tout suit le temps de la scène
  function vol(ds) {
    const p = A.p, u0 = p.u; rect = dom.getBoundingClientRect(); if (calme) { A.k = 1; A.alpha = clamp(A.alpha + A.sens * ds / .3); if (!A.sens) A.alpha = 1; } else A.k = clamp(A.k + A.sens * ds / (A.sens > 0 ? 1.5 : 1.15));
    if (A.t < 1) { A.t = Math.min(1, A.t + ds / (calme ? .2 : .95)); A.tour = lerp(A.tour0, A.tour1, io(A.t)); }
    const u = io(A.k); if (A.sens < 0 && !calme) A.tour = lerp(A.tour1, A.tour0, u);
    // la page, en coordonnées de l'œil
    const T = Math.tan(cam.fov * PI / 360), lire = Math.max(DEVANT, 2.93 / T), d = lire + EP / 2, /* plus loin quand l'objectif serre : le liseré garde sa finesse */ wx = rect.width / innerWidth * T * cam.aspect, wy = rect.height / innerHeight * T, cx = ((rect.left + rect.width / 2) / innerWidth * 2 - 1) * T * cam.aspect, cy = (1 - (rect.top + rect.height / 2) / innerHeight * 2) * T;
    let zh = lire, hx = cx, hy = cy - T * 1.15 - wy, tx = wx * .8, ty = wy * .8; // sans place au mur : elle monte du bas
    if (p.f) { V.copy(p.pos).applyMatrix4(cam.matrixWorldInverse); zh = Math.max(2, -V.z); hx = V.x / zh; hy = V.y / zh; tx = MAISON.x / zh; ty = MAISON.y / zh; }
    // elle contourne la montre avant de venir au centre ; elle garde ses proportions tant que sa gravure se voit
    const z = zh * Math.pow(d / zh, u), c = p.f ? smooth(.25, 1, u) : u, f = smooth(.52, 1, u), g = Math.min(wx / tx, wy / ty) * .86, ex = lerp(tx * lerp(1, g, u), wx, f), ey = lerp(ty * lerp(1, g, u), wy, f);
    E.loin = z; const zf = lerp(z, lire, u); p.m.position.set(lerp(hx, cx, c) * zf, lerp(hy, cy, c) * zf + .5 * Math.sin(PI * u) * (p.f ? 1 : 0), -z).applyMatrix4(cam.matrixWorld);
    u0.demi.value.set(ex * zf, ey * zf); const w = PI * smooth(.18, .92, u) + A.tour; Q.copy(cam.quaternion).multiply(QT.setFromAxisAngle(Y, w)); if (p.f) { H.copy(Y); p.m.quaternion.copy(p.rot).multiply(QT.setFromAxisAngle(Y, w)).slerp(Q, smooth(0, .8, u)); } else p.m.quaternion.copy(Q);
    const cote = ((Math.round(A.tour / PI) % 2) + 2) % 2, flip = A.t < 1; u0.kg.value = p.f ? (A.sens < 0 ? (cote ? 1 - u : 1) : flip || cote ? 0 : 1) : 0; u0.propre.value = smooth(0, .5, u); u0.vise.value = p.vise * (1 - u); u0.alpha.value = calme ? A.alpha : 1;
    const pres = u > .45; p.m.visible = true; p.m.renderOrder = pres ? 99 : 0; p.m.material.depthFunc = pres ? THREE.AlwaysDepth : THREE.LessEqualDepth; p.m.layers.set(pres || !p.f ? 1 : 0); p.m.updateMatrixWorld();
    nuit.visible = u > .01; nuit.material.uniforms.k.value = .80 * smooth(.2, 1, u) * (calme ? A.alpha : 1);
    if (A.sens >= 0 && !A.vu && A.k > .965 && (A.t > .80) && (!calme || A.alpha > .5)) montre();
    if (A.sens > 0 && A.k >= 1 && (!calme || A.alpha >= 1)) A.sens = 0;
    if (A.sens < 0 && (calme ? A.alpha <= 0 : A.k <= 0)) { nuit.visible = false; p.m.renderOrder = 0; p.m.material.depthFunc = THREE.LessEqualDepth; p.m.layers.set(0); p.m.visible = !!p.f; A.p = null; A.k = 0; A.sens = 0; A.tour = 0; }
  }
  return E;
}
