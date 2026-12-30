// La visite : une salle ronde par montre, chacune suspendue sous la coupole dans son puits de lumière. Règle la caméra du parcours, les poussières et le miroir d'eau.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { rng, clamp, damp, lerp, smooth, TAU } from './outils.js';
import { U, DENSITE, MAXC, PAS, ECART, taillePoint, habille } from './brume.js';
import { stase } from './stase.js';
import { piece } from './piece.js';
import { marbre } from './marbre.js';
import { prisme } from './prisme.js';
import { reglagePierres } from './matieres.js';
import { montre, batir, finis } from './montre.js';
import { EAU } from './eau.js';
import { Air } from './air.js';
import { poussiere } from './poussiere.js';
import { nuit } from './nuit.js';

const RECUL = 14.2, PRES = 11.6; // de la montre à l'œil : au seuil de la salle, puis quand on tourne autour d'elle sans toucher aux colonnes
// quand elle s'ouvre, la lumière du cœur passe entre les pièces
const COEUR = 'uniform float feu; void main(){ float d=length(vU-.5)*2.; gl_FragColor=vec4(mix(vec3(1.,.62,.26),vec3(1.,.93,.80),exp(-d*d*14.))*(exp(-d*d*5.)*1.5+exp(-d*d*40.)*3.)*smoothstep(1.,.6,d)*feu,1.); }';

const POUSSIERE = {
  vertexShader: `attribute vec4 a; attribute vec2 k; uniform float uT,brumeK,salle,taille; uniform vec4 feux[${MAXC}]; varying float f; varying vec2 z;
    void main(){ vec3 p=position; float t=uT; p+=vec3(sin(t*.05*a.x+a.w*6.),sin(t*.04*a.y+a.w*11.)*.8,sin(t*.05*a.z+a.w*17.))*.7; p.y=max(p.y,.3); // presque immobiles : le temps s'arrête ici aussi
      vec4 m=modelViewMatrix*vec4(p,1.); float d=-m.z; gl_Position=projectionMatrix*m;
      float s=k.x*taille/d; gl_PointSize=clamp(s,1.6,34.); float flou=smoothstep(5.,1.5,d); z=vec2(flou,0.); f=k.y*min(1.,s*s/2.56)*(.55+.45*sin(t*(.6+a.w)+a.w*40.))*exp(-brumeK*brumeK*d*d)*smoothstep(.6,2.5,d)*mix(1.,.25,flou);
      float l=0.; for(int i=0;i<${MAXC};i++){ if(feux[i].w<-900.) break; vec3 e=p-feux[i].xyz; float q=dot(e,e); l+=feux[i].w/(1.+q*.055); } f*=l; }`,
  fragmentShader: 'varying float f; varying vec2 z; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.84,.60)*f*mix(exp(-r*r*5.),smoothstep(1.,.75,r)*.5,z.x)*smoothstep(1.,.8,r),1.); }',
};

// ce que la montre découpe dans sa propre lumière : lu dans sa fiche
const silhouette = f => { const c = f.forme?.cotes ?? 0, l = f.bracelet?.large?.[0] ?? 1.2, t = f.bracelet?.trace ?? [[0, 0]]; return [c, f.forme.demi ?? Math.max(...f.boitier.profil.map(p => p[0])), l, Math.max(...t.map(p => p[0]))]; };

export function salle(scene, cam, fiches, rendu, { calme = false, depart = 0 } = {}) {
  const G = new THREE.Group(), n = fiches.length + 1; scene.add(G); scene.fog = new THREE.FogExp2(new THREE.Color(.0150, .0104, .0062), DENSITE); reglagePierres.brumeCol.value.copy(scene.fog.color);
  const debut = PAS + 20, fin = -(n - 1) * PAS - 20, long = debut - fin; U.prisme.value = prisme(rendu);

  /* ----- les montres ----- */
  const C = Array.from({ length: n }, (_, i) => {
    const f = fiches[i], x = (i % 2 ? 1 : -1) * ECART, z = -i * PAS, k = f?.cage ?? {}, forme = f ? silhouette(f) : [0, .5, 0, 0], c = stase({ graine: 11 + i * 7, couleur: k.couleur, duree: (k.duree ?? 60) + i * 5, vide: !f, forme, stade: (.10 + i * .618) % .86 }); // jamais deux montres au même stade
    c.groupe.position.set(x, 0, z); c.groupe.rotation.y = -Math.sign(x) * .30; G.add(c.groupe, c.halo); if (i < MAXC) U.formes.value[i].set(...forme); const pivot = new THREE.Group(); if (f) c.prise.add(pivot);
    const feu = { value: 0 }, coeur = f ? new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), habille(COEUR, { feu }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })) : null; if (f) { coeur.visible = false; pivot.add(coeur); }
    const boite = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 5.3, 12.4, 8).translate(0, 6, 0)); boite.position.copy(c.groupe.position); boite.updateMatrixWorld(); boite.userData.i = i; // jamais dessinée : elle sert à savoir ce que vise la souris
    return { i, fiche: f, lib: null, nuit: 0, jour: new THREE.Color(k.couleur ?? c.valeurs.couleur.value), lueur: new THREE.Color('#9cc4ff'), noirceur: new THREE.Color(k.nuit ?? '#9cc4ff'), recul: 1.45, coeur, feu, prisme: k.prisme ?? 0, cage: c, M: null, pret: f ? 0 : 1, pivot, perte: null, x, z, boite, face: 0, vise: 0 };
  });

  /* ----- leur arrivée ----- */
  // Les deux premières montres sont là d'emblée. Les autres se construisent une étape à la fois, entre deux images : ajouter une montre n'allonge plus l'attente. Leur rotonde s'allume quand elles sont prêtes.
  function pose(c, M, tout = false) {
    const { i, fiche: f } = c, k = f.cage ?? {}; c.M = M; c.lueur = M.lueur; if (!k.nuit) c.noirceur = M.lueur; M.groupe.position.z = c.recul; c.pivot.add(M.groupe); c.perte = k.poussiere && i < MAXC ? poussiere(M, i, { graine: 5 + i, calme }) : null; if (tout) c.pret = 1; else S.prete?.(c);
  }
  const chantiers = new Map(); let tic = 0, compile = false; const attend = () => C.filter(c => c.fiche && !c.M);
  // celle vers qui l'on va passe devant ; si l'on est déjà à sa porte, on la termine d'un coup
  function batit() {
    const L = attend(); if (!L.length) return; for (const c of L) if (Math.abs(S.p - c.i) < 1.15) termine(c.i); if (compile || ++tic % 3) return; const c = L.filter(c => !c.M).sort((a, b) => Math.abs(S.cible - a.i) - Math.abs(S.cible - b.i))[0]; if (!c) return;
    if (!chantiers.has(c)) chantiers.set(c, batir(c.fiche)); const q = chantiers.get(c).next(); if (!q.done) return;
    // ses matières se préparent à part ; on la pose quand elles sont prêtes
    chantiers.set(c, { fini: q.value }); compile = true; const r0 = rendu.getRenderTarget(); rendu.setRenderTarget(S.cadre?.() ?? r0); const p = rendu.compileAsync(q.value.groupe, cam, scene); rendu.setRenderTarget(r0); p.catch(() => {}).then(() => { compile = false; if (!c.M) termine(c.i); });
  }
  function termine(i) { const c = C[i]; if (!c?.fiche || c.M) return; const g = chantiers.get(c) ?? batir(c.fiche); chantiers.delete(c); pose(c, g.fini ?? finis(g)); }

  /* ----- la pièce et l'eau ----- */
  const rotondes = piece(rendu, C), salles = rotondes.userData.salles, champ = new THREE.Frustum(), MV = new THREE.Matrix4(); G.add(rotondes);
  const sol = new Reflector(new THREE.PlaneGeometry(42, long), { textureWidth: 512, textureHeight: 512, multisample: 0, shader: EAU }); Object.assign(sol.material.uniforms, U, { marbre: { value: marbre(rendu) } }); sol.rotation.x = -Math.PI / 2; sol.position.z = (debut + fin) / 2; G.add(sol);
  // l'eau ne reflète que la montre devant nous et sa voisine ; les autres y seraient des points
  // S.saut : une image sur combien refait le reflet ; au-delà de 1 (sur téléphone), il est aussi dessiné plus simplement. Entre-temps l'ancien reste posé à sa place sur l'eau
  let tour = 0; const grains = c => c.grains ??= (() => { const L = []; c.M.groupe.traverse(o => { if (o.userData.grain) L.push(o); }); return L; })();
  const miroite = sol.onBeforeRender; sol.onBeforeRender = (...a) => {
    if (tour++ % S.saut) return; const L = C.filter(c => c.M?.groupe.visible && Math.abs(S.p - c.i) > 1.4), simple = S.saut > 1, Q = simple ? salles.filter(q => q.plein.visible) : [], g = simple ? C.filter(c => c.M).flatMap(grains) : [];
    for (const c of L) c.M.groupe.visible = false; for (const q of Q) { q.plein.visible = false; q.leger.visible = true; } for (const o of g) o.visible = false; miroite(...a);
    for (const c of L) c.M.groupe.visible = true; for (const q of Q) { q.plein.visible = true; q.leger.visible = false; } for (const o of g) o.visible = true;
  };

  /* ----- la poussière ----- */
  const R = rng(31), P = [], A = [], K = []; const grain = (x, y, z, t, f) => { P.push(x, y, z); A.push(.5 + R(), .5 + R(), .5 + R(), R()); K.push(t, f); };
  for (let i = 0; i < long * 5; i++) grain((R() - .5) * 24, R() * 14, debut - R() * long, .008 + R() * .014, .10 + R() * .16);
  for (const c of C) for (let i = 0; i < 300; i++) { const r = .4 + 3.2 * Math.sqrt(R()), a = R() * TAU; grain(c.x + r * Math.cos(a), .6 + R() * 15, c.z + r * Math.sin(a), .010 + R() * .022, .8 + 2.2 * R() ** 3); }
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gp.setAttribute('a', new THREE.Float32BufferAttribute(A, 4)); gp.setAttribute('k', new THREE.Float32BufferAttribute(K, 2));
  const taille = { value: 1000 }, pous = new THREE.Points(gp, new THREE.ShaderMaterial({ ...POUSSIERE, uniforms: { ...U, taille }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pous.frustumCulled = false; pous.renderOrder = 3; pous.layers.set(1); G.add(pous); cam.layers.enable(1);

  /* ----- le parcours ----- */
  // p compte les cages : 0 devant la première, 1 devant la suivante. Avant 0, on voit tout de loin.
  const S = { saut: 1, groupe: G, cages: C, n, min: -.55, p: calme ? 0 : -.55, cible: 0, orbite: 0, orbiteCible: 0, haut: 0, hautCible: 0, souris: [0, 0], sx: 0, sy: 0, vise: -1, sol, ouverture: calme ? 1 : 0, nuit: nuit(n, { calme }) };
  const poste = i => { const c = C[clamp(i, 0, n - 1)], e = clamp((cam.aspect - .55) / .75); return { x: c.x - Math.sign(c.x) * lerp(4.2, 5.0, e), z: c.z + RECUL, vx: c.x * lerp(.97, .80, e) }; };
  function camera(dt) {
    // à l'arrivée, on glisse lentement jusqu'à la première montre
    S.ouverture = Math.min(1, S.ouverture + dt / 3.8); S.p = damp(S.p, S.cible, S.ouverture < 1 ? .35 + 2.6 * S.ouverture * S.ouverture : 3.2, dt);
    S.sx = damp(S.sx, S.souris[0], 2.4, dt); S.sy = damp(S.sy, S.souris[1], 2.4, dt); S.orbite = damp(S.orbite, S.orbiteCible, 5, dt); S.haut = damp(S.haut, S.hautCible, 5, dt);
    const p = Math.max(0, S.p), i = Math.min(n - 2, Math.floor(p)), f = p - i, a = poste(i), b = poste(i + 1), q = smooth(0, 1, f), arriere = Math.min(0, S.p) * -44;
    // écran étroit : la cage monte un peu, le texte prend le bas
    const haut = clamp((1.3 - cam.aspect) / .4), bas = 1.15 * haut, demi = Math.max(lerp(7.0, 8.4, haut), 4.5 / cam.aspect); cam.fov = 2 * Math.atan(demi / RECUL) * 180 / Math.PI; cam.near = .3; cam.far = 260; cam.updateProjectionMatrix();
    // le chemin contourne le socle, puis se range dans l'axe de la porte suivante
    let x = lerp(a.x, b.x, q) - Math.sign(C[i].x) * (2.4 * smooth(0, .4, f) - 3.6 * smooth(.45, .74, f) + 1.2 * smooth(.78, 1, f)), z = lerp(a.z, b.z, f) + arriere, vx = lerp(a.vx, b.vx, q), vz = lerp(a.z, b.z, f) - RECUL, y = 3.7 - bas * .9 + arriere * .03, vy = 4.15 - bas + (calme ? 0 : 4.2 * Math.sin(Math.PI * f) ** 2); // en chemin, on lève les yeux vers la coupole
    x = lerp(x, 0, clamp(arriere / 22)); vx = lerp(vx, 0, clamp(arriere / 40));
    // glisser : on tourne autour de la cage la plus proche
    if (Math.abs(S.orbite) > 1e-3) { const c = C[Math.round(p)], X = x - c.x, Z = z - c.z, d0 = Math.hypot(X, Z), o = Math.abs(S.orbite), e = clamp(o * 2), d = lerp(d0, Math.min(d0, PRES), smooth(0, .24, o)), a = Math.atan2(X, Z) + S.orbite; x = c.x + Math.sin(a) * d; z = c.z + Math.cos(a) * d; vx = lerp(vx, c.x, e); vz = lerp(vz, c.z, smooth(0, .24, o));
      cam.fov = 2 * Math.atan(demi / lerp(RECUL, d, smooth(0, .24, o))) * 180 / Math.PI; cam.updateProjectionMatrix(); } // on entre dans la rotonde et l'angle s'élargit : la montre garde sa taille, la salle s'ouvre autour
    cam.position.set(x + S.sx * .7, Math.max(1.1, y + S.sy * .5 + S.haut * 3), z); cam.lookAt(vx + S.sx * .15, vy + S.haut * .4, vz);
    taillePoint.value = taille.value = innerHeight * Math.min(2, devicePixelRatio) / (2 * Math.tan(cam.fov * Math.PI / 360));
  }
  const V = new THREE.Vector3(), W = new THREE.Vector3(), rayon = new THREE.Raycaster();
  C.forEach((c, i) => { if (i < MAXC) U.teintes.value[i].copy(c.cage.valeurs.couleur.value); if (c.fiche && Math.abs(i - depart) <= 1) pose(c, montre(c.fiche), true); }); S.air = new Air(cam);
  return Object.assign(S, {
    camera, batit, termine, toutes: () => !attend().length,
    // au bout de l'enfilade, une montre n'est plus qu'un reflet dans la brume
    eloigne() { for (const c of C) if (c.M) c.M.groupe.visible = Math.abs(S.p - c.i) < 3.6; },
    // juste avant de dessiner : une rotonde hors du champ ne coûte rien, celles du fond se contentent de leur version simple
    trie() { cam.updateMatrixWorld(); champ.setFromProjectionMatrix(MV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const q of salles) { q.g.visible = champ.intersectsBox(q.boite); q.plein.visible = Math.abs(S.p - q.i) < 1.3; q.leger.visible = !q.plein.visible; } },
    viseA(nx, ny) { rayon.setFromCamera({ x: nx, y: ny }, cam); const h = rayon.intersectObjects(C.map(c => c.boite), false)[0]; return h ? h.object.userData.i : -1; },
    va(i) { S.cible = clamp(i, S.min, n - 1); S.ouverture = 1; }, proche: () => clamp(Math.round(S.p), 0, n - 1),
    miroir(w, h) { tour = 0; sol.getRenderTarget().setSize(w, h); sol.material.uniforms.texel.value.set(1 / w, 1 / h); },
    // la vie de la salle : tout ici suit le temps de la scène
    anime(temps) {
      const t = temps.scene, ds = temps.ds; U.uT.value = t; S.nuit.anime(ds);
      C.forEach((c, i) => {
        const v = S.vise === i && c.M && !c.lib && c.cage.etat.tO < 0 ? 1 : 0, autre = S.vise >= 0 && C[S.vise].M && S.vise !== i; c.vise = damp(c.vise, v, 4, ds);
        const e = c.cage.anime(ds, t, v, autre ? .55 : 1, c.lib), E = c.cage.etat, jour = i < MAXC ? S.nuit.lampe(i) : 1, lampe = jour * smooth(0, 1, c.pret), reste = lerp(.075, 1, lampe), cv = c.cage.valeurs;
        // la nuit la gagne vite ; ensuite l'œil met un temps à s'habituer. Au retour du jour, l'inverse
        if (c.M && c.pret < 1) c.pret = Math.min(1, c.pret + ds / 1.6);
        c.nuit = clamp(c.nuit + (jour < .5 ? 1 : -1) * ds / (jour < .5 ? (c.nuit < .5 ? .5 : 2.8) : (c.nuit > .5 ? .4 : 1.2))); c.M?.lume.anime(ds, c.nuit > .5 ? 1 : 0);
        if (c.M) {
          // au repos, elle est prise en plein geste et ne dérive presque pas ; visée, elle se tourne vers nous
          if (ds > 0) c.face = Math.atan2(cam.position.x - c.x, cam.position.z - c.z) - c.cage.groupe.rotation.y; V.set(.13 + Math.sin(t * .11 + i) * .025, -Math.sign(c.x) * -.42 + Math.sin(t * .08 + i * 2) * .10, .12 * Math.sign(c.x) + Math.sin(t * .09 + i) * .02);
          // ouverte, elle se présente de trois quarts, les pièces vers le milieu de la salle
          const o = E.ouv, m = c.M.groupe; V.x = lerp(V.x, .10, o); V.y = lerp(V.y, c.face - Math.sign(c.x) * .98, smooth(0, .7, o)); V.z = lerp(V.z, .04 * Math.sign(c.x), o); c.recul = lerp(1.45, .30, o); if (!c.lib) { c.M.ouvre(o); m.position.z = c.recul; } c.coeur.visible = o > .01 && !c.lib; if (c.coeur.visible) { const b = t * 1.15 % 1, u = c.M.pieces; c.coeur.position.z = m.position.z + (u.platine.position.z + u.balancier.position.z) / 2 - .1; c.feu.value = smooth(.05, .7, o) * (.62 + .55 * Math.exp(-b * 7) + .30 * Math.exp(-(((b + .72) % 1) * 7))) * U.salle.value * lerp(.4, 1, lampe); }
          c.pivot.rotation.set(lerp(V.x, .02, c.vise), lerp(V.y, c.face, c.vise), lerp(V.z, 0, c.vise)); c.pivot.position.y = Math.sin(t * .35 + i) * .06; if (!c.lib) c.M.anime(temps); // dehors, c'est l'examen qui l'anime
          c.M.groupe.updateWorldMatrix(true, false); if (c.perte) { c.perte.anime(ds, E.age, E.forceCoup, c.vise, c.cage.valeurs.lumiere.value * E.braise); }
        }
        // la lumière se tient derrière la montre, à l'opposé de l'œil : d'où qu'on regarde, elle se détache
        c.cage.prise.getWorldPosition(W); if (c.M) W.lerp(V.setFromMatrixPosition(c.M.groupe.matrixWorld), .5); V.copy(W).sub(cam.position).normalize(); c.cage.halo.position.copy(W).addScaledVector(V, 2.6); c.cage.halo.quaternion.copy(cam.quaternion); c.cage.halo.rotateZ(c.pivot.rotation.z + c.cage.prise.rotation.z);
        if (i < MAXC) {
          const p = c.cage.halo.position; cv.couleur.value.lerpColors(c.jour, c.noirceur, c.nuit); U.teintes.value[i].copy(cv.couleur.value); cv.feu.value *= lerp(.30, 1, lampe); if (c.M) U.gemmes.value[i].copy(c.M.gemme);
          U.cages.value[i].set(c.x, c.z, E.feu * U.salle.value * reste, e); U.feux.value[i].set(p.x, p.y, p.z, E.feu * U.salle.value * reste); U.etats.value[i].set(E.c, E.survol, c.lib ? c.lib.front : -1, c.perte ? c.perte.etat.niveau : c.fiche ? 0 : -1); U.chocs.value[i].copy(E.ondes); U.prismes.value[i].set(c.prisme * (.55 + .30 * E.survol + .35 * E.ouv + .8 * E.forceCoup * Math.exp(-E.age * 2.2) + 1.6 * e) * E.braise * cv.lumiere.value * U.salle.value * lerp(.16, 1, lampe) + (c.lib ? c.prisme * (1.8 * c.lib.eclair + .13 * c.lib.pose * lerp(.5, 1, lampe)) : 0), t * .045 + i, 0, 0); // dehors, ses pierres éclairent encore un peu les murs
          U.inverses.value[i].copy(c.M ? c.M.groupe.matrixWorld : c.cage.groupe.matrixWorld).invert();
        }
      });
    },
  });
}
