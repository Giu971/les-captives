// Image finale : rendu en demi-flottants anticrénelé, halo sur les hautes lumières, vignettage, grain. Résolution adaptative.
import * as THREE from 'three';
import { reglagePierres } from './matieres.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// le halo de three.js, sans sa dernière étape : reposer le halo sur l'image anticrénelée coûtait 3 ms, on l'ajoute dans la passe finale
class Halo extends UnrealBloomPass {
  render(r, _, lu) {
    const auto = r.autoClear, q = this.fsQuad, pose = (m, cible) => { q.material = m; r.setRenderTarget(cible); q.render(r); }; r.autoClear = false;
    this.highPassUniforms.tDiffuse.value = lu.texture; this.highPassUniforms.luminosityThreshold.value = this.threshold; pose(this.materialHighPassFilter, this.renderTargetBright); let s = this.renderTargetBright;
    for (let i = this.court ? 1 : 0; i < this.nMips; i++) { const m = this.separableBlurMaterials[i], u = m.uniforms; u.colorTexture.value = s.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; pose(m, this.renderTargetsHorizontal[i]); u.colorTexture.value = this.renderTargetsHorizontal[i].texture; u.direction.value = UnrealBloomPass.BlurDirectionY; pose(m, s = this.renderTargetsVertical[i]); }
    const c = this.compositeMaterial.uniforms; if (this.court) c.blurTexture1.value = this.renderTargetsVertical[1].texture; c.bloomStrength.value = this.strength; c.bloomRadius.value = this.radius; c.bloomTintColors.value = this.bloomTintColors; pose(this.compositeMaterial, this.renderTargetsHorizontal[0]); r.autoClear = auto;
  }
}
// court : au téléphone, on saute le premier flou, le plus cher de tous ; l'œil ne voit pas la différence
// Le rendu de la scène. En duel, de près, les deux montres déborderaient l'une sur l'autre : la salle d'abord, puis chaque montre dans sa part d'image, sur la même profondeur.
class Vues extends RenderPass {
  constructor(s, c) { super(s, c); this.parts = null; } // parts : { groupe, liste: [{ objet, x, y, l, h }] }, en fractions de l'image
  render(r, w, lu, ...n) {
    const P = this.parts, s = this.scene; if (!P) return super.render(r, w, lu, ...n);
    P.groupe.visible = false; super.render(r, w, lu, ...n); P.groupe.visible = true;
    const auto = r.autoClear, fond = s.background, reste = s.children.filter(o => o !== P.groupe && o.visible && !o.isLight), L = lu.width, H = lu.height; r.autoClear = false; s.background = null; s.matrixWorldAutoUpdate = false; for (const o of reste) o.visible = false;
    for (const p of P.liste) { for (const q of P.liste) q.objet.visible = q === p; const x = Math.round(p.x * L), y = Math.round(p.y * H); lu.scissor.set(x, y, Math.round((p.x + p.l) * L) - x, Math.round((p.y + p.h) * H) - y); lu.scissorTest = true; r.setRenderTarget(lu); r.render(s, this.camera); }
    for (const q of P.liste) q.objet.visible = true; for (const o of reste) o.visible = true; lu.scissorTest = false; lu.scissor.set(0, 0, L, H); s.matrixWorldAutoUpdate = true; s.background = fond; r.autoClear = auto;
  }
}
// La profondeur de champ, comme un objectif macro : tout ce qui n'est pas à la bonne distance fond. Calculée sur le quart des pixels, puisqu'un flou n'a pas de détail ; ce qui est net garde toute sa finesse (passe finale).
// net : force du flou, distance nette, plans proche et lointain
const CERCLE = 'uniform sampler2D prof; uniform vec4 net; float cercle(vec2 p){ float d=texture2D(prof,p).r, z=net.z*net.w/(net.w-d*(net.w-net.z)); return clamp(net.x*(1./net.y-1./z)*net.y,-1.,1.); }';
const PLEIN = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
class Objectif extends Pass {
  constructor(net, tirs) {
    super(); this.needsSwap = false; const cible = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.reduit = cible(); this.flou = cible(); this.prof = { value: null }; const image = { value: null }, ratio = this.ratio = { value: 1 }; this.image = image;
    const passe = (uniforms, frag) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: PLEIN, fragmentShader: frag, depthTest: false, depthWrite: false }));
    this.reduire = passe({ image, prof: this.prof, net }, `varying vec2 u; uniform sampler2D image; ${CERCLE} void main(){ gl_FragColor=vec4(min(texture2D(image,u).rgb,vec3(9.)),cercle(u)); }`);
    // dans l'alpha : ce qui déborde ici d'un premier plan flou, même sur un point net
    this.fondre = passe({ q: { value: this.reduit.texture }, ratio, tirs }, `varying vec2 u; uniform sampler2D q; uniform float ratio,tirs;
      void main(){ vec4 o=texture2D(q,u); float k0=o.a, a=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, n=1., d=0.; vec3 c=o.rgb; const float R=.0125;
        for(float i=1.;i<37.;i++){ if(i>tirs) break; float r=sqrt(i/(tirs+.5)), w=i*2.39996+a; vec4 s=texture2D(q,u+vec2(cos(w),sin(w)*ratio)*r*R); float m=s.a>k0+.02?min(abs(s.a),abs(k0)+.03):abs(s.a), p=smoothstep(r-.14,r+.02,m); c+=s.rgb*p; n+=p; if(s.a<k0-.02) d+=p; }
        gl_FragColor=vec4(c/n,smoothstep(0.,.34,d/tirs)); }`);
  }
  setSize(w, h) { w = Math.ceil(w / 2); h = Math.ceil(h / 2); this.reduit.setSize(w, h); this.flou.setSize(w, h); this.ratio.value = w / h; }
  render(r, _, lu) { const auto = r.autoClear; r.autoClear = false; this.image.value = lu.texture; this.prof.value = lu.depthTexture; r.setRenderTarget(this.reduit); this.reduire.render(r); r.setRenderTarget(this.flou); this.fondre.render(r); r.autoClear = auto; }
}
const FINAL = {
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, expo: { value: 1.12 }, vignette: { value: .38 }, grain: { value: .028 }, ratio: { value: 1 }, fige: { value: 0 }, noir: { value: 0 }, fumee: { value: null }, lueur: { value: null }, brumeux: { value: 0 }, plonge: { value: 0 }, prof: { value: null }, net: { value: new THREE.Vector4() }, flou: { value: null }, pasF: { value: new THREE.Vector2() }, pasN: { value: new THREE.Vector2() }, tirs: { value: 36 }, couture: { value: new THREE.Vector3(0, .5, 0) } },
  vertexShader: PLEIN,
  fragmentShader: `uniform sampler2D tDiffuse,fumee,lueur,flou; uniform vec2 pasF,pasN; uniform float brumeux; ${CERCLE} uniform vec3 couture; uniform float t,expo,vignette,grain,ratio,fige,noir,plonge; varying vec2 u;
    vec3 aces(vec3 c){ const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
      c=a*(c/.6); c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(b*c,0.,1.); }
    float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    void main(){ vec3 c; vec2 w=u;
      if(plonge>.002){ // la plongée : l'image se bombe et file vers les bords, le rouge un peu plus que le bleu
        vec2 e=u-.5; float q=smoothstep(.16,.70,length(e)); w=.5+e*(1.-plonge*.14*(1.-q)); c=vec3(0.); vec3 k=vec3(0.); for(float i=0.;i<12.;i++){ float s=(i+h(gl_FragCoord.xy))/12.; vec3 p=vec3(.4+1.2*s,1.,1.6-1.2*s); c+=min(texture2D(tDiffuse,w-e*s*q*plonge*.11).rgb,vec3(6.))*p; k+=p; } c/=k; }
      else { c=texture2D(tDiffuse,u).rgb;
        if(net.x>.004){ vec4 f=(texture2D(flou,u+pasN)+texture2D(flou,u-pasN)+texture2D(flou,u+vec2(pasN.x,-pasN.y))+texture2D(flou,u+vec2(-pasN.x,pasN.y)))*.25; c=mix(c,f.rgb,max(smoothstep(.02,.11,abs(cercle(u))),f.a)); } } // quatre lectures : le grain du flou disparaît
      if(brumeux>0.){ vec4 f=vec4(0.); for(float i=-1.;i<2.;i++) for(float j=-1.;j<2.;j++) f+=texture2D(fumee,w+vec2(i,j)*pasF); f*=brumeux/9.; c=c*(1.-f.a)+f.rgb; } // la fumée, lissée sur neuf points : c'est la période de son grain, il disparaît
      vec4 b=texture2D(lueur,w); c+=b.rgb*b.a; if(couture.x>.001) c*=1.-couture.x*(1.-smoothstep(.0,.085,abs(mix(u.x,u.y,couture.z)-couture.y)*mix(1.,.6,couture.z)*2.)); c*=expo; vec2 d=(u-.5)*vec2(min(ratio,1.3),min(1./ratio,1.3)); c*=1.-(vignette+.3*fige)*smoothstep(.25,1.,length(d)*1.35);
      c=mix(c,dot(c,vec3(.25,.6,.15))*vec3(.9,.98,1.1),.22*fige); // le temps arrêté est un peu plus froid
      c*=(1.-noir)*(1.-noir); c=aces(c); c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
      c+=(h(gl_FragCoord.xy+fract(t)*917.)-.5)*grain*(1.-.6*dot(c,vec3(.333))); gl_FragColor=vec4(c,1.); }`,
};

// depart, plancher, plafond : la finesse au premier instant, la plus basse et la plus haute permises ; points : ceux qui adoucissent chaque bord
export function image(renderer, scene, camera, fumee = null, { depart = 1, plancher = .55, plafond = 1, points = 4, frais = false } = {}) {
  renderer.toneMapping = THREE.NoToneMapping;
  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: points, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }));
  const halo = new Halo(new THREE.Vector2(4, 4), .10, .30, 3.5), fin = new ShaderPass(FINAL), objectif = new Objectif(fin.uniforms.net, fin.uniforms.tirs);
  // un seul pixel de métal peut valoir cent fois le blanc : sans plafond, il bave en tache carrée. Le plafond suit le seuil : 14 le jour, plus bas la nuit
  const hp = halo.materialHighPassFilter; hp.fragmentShader = hp.fragmentShader.replace(/vec4 texel = texture2D\( tDiffuse, vUv \);/, 'vec4 texel = min(texture2D( tDiffuse, vUv ), vec4(luminosityThreshold*4.));'); if (!hp.fragmentShader.includes('luminosityThreshold*4.')) console.warn('image.js : plafond du halo non posé');
  halo.court = frais; const vues = new Vues(scene, camera); comp.addPass(vues); if (fumee) { comp.addPass(fumee); fin.uniforms.fumee.value = fumee.texture; } comp.addPass(objectif); comp.addPass(halo); comp.addPass(fin); fin.uniforms.flou.value = objectif.flou.texture; fin.uniforms.lueur.value = halo.renderTargetsHorizontal[0].texture;
  const I = {
    halo, fin: fin.uniforms, comp, vues, finesse: depart, moyenne: 1 / 60, prochain: 2, repos: 0, vu: 0, essai: null,
    taille() { const w = innerWidth, h = innerHeight, p = Math.min(2, devicePixelRatio) * I.finesse; renderer.setPixelRatio(p); renderer.setSize(w, h); comp.setPixelRatio(p); comp.setSize(w, h); reglagePierres.haut.value = h * p / 2; fin.uniforms.ratio.value = w / h; fin.uniforms.pasN.value.set(.75 / objectif.flou.width, .75 / objectif.flou.height); if (fumee) fin.uniforms.pasF.value.set(1 / fumee.rt.width, 1 / fumee.rt.height); I.surTaille?.(w * p, h * p); },
    // sous 57 images par seconde, on allège ; on ne remonte que s'il reste de la marge, ou après un long calme (sur un écran à 60 Hz la marge ne se voit pas)
    rendu(dt, reel) {
      const h = performance.now(), dort = h - I.vu > 200; I.vu = h; // une page cachée ne reçoit qu'une image par seconde : ce n'est pas de la lenteur
      fin.uniforms.t.value = reel; if (dt > 0 && !dort) I.moyenne += (Math.min(dt, .1) - I.moyenne) * .04;
      if (reel > I.prochain) {
        const lent = I.moyenne > 1 / 57; let f = lent ? Math.max(plancher, I.finesse * .88) : I.moyenne < 1 / 80 || (I.moyenne < 1 / 58.5 && reel > I.repos) ? Math.min(plafond, I.finesse * 1.08) : I.finesse; I.prochain = reel + 1.5;
        if (lent) { I.repos = reel + 25; I.essai ??= { f: I.finesse, m: I.moyenne }; } else I.essai = null;
        // tout en bas et pas plus fluide qu'au début : la lenteur ne vient pas des pixels (économie d'énergie, autre programme). On rend la finesse, et on n'insiste pas. Sauf sur un téléphone (frais) : là, c'est souvent la chaleur, et il ne refroidit que si on lui demande moins
        if (lent && I.finesse <= plancher + .01) { if (!frais && I.essai.f > plancher + .05 && I.moyenne > I.essai.m * .9) { f = I.essai.f; I.prochain = reel + 40; } I.essai = null; }
        if (Math.abs(f - I.finesse) > .01) { I.finesse = f; I.taille(); }
      }
      fin.uniforms.prof.value = comp.readBuffer.depthTexture; objectif.enabled = fin.uniforms.net.value.x > .004 && fin.uniforms.plonge.value <= .002;
      if (fumee) fin.uniforms.brumeux.value = fumee.enabled ? 1 : 0;
      comp.render(dt);
    },
  };
  // toutes les passes, même celles qui ne servent pas encore : de quoi préparer leurs matières d'avance (main.js, prepare)
  I.passe = () => { const f = fin.uniforms, x = f.net.value.x; for (const p of comp.passes) p.enabled = true; f.prof.value = comp.readBuffer.depthTexture; f.net.value.x = .5; comp.render(0); f.net.value.x = x; };
  I.taille(); return I;
}
