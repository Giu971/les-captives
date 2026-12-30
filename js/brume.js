// Ce que toute la salle partage : l'air, la forme et la lumière des montres, la façon dont elle éclaire la pierre, le bruit.
import * as THREE from 'three';
import { rng } from './outils.js';

export const DENSITE = .0085, MAXC = 12, PAS = 34, ECART = 5; // PAS : d'une montre à la suivante ; ECART : à l'axe de la visite
// Chaque montre a sa salle ronde. Deux portes, vers la salle d'avant et la salle d'après, penchées du même côté parce que les salles sont en quinconce.
// Angles comptés depuis l'arrivée (+z), vers la droite. Entre les portes, 5 travées du côté court et 8 du côté long.
const AXE = Math.atan2(2 * ECART, PAS), JAMBE = Math.asin(4.8 / 15);
export const RONDE = { r: 15, col: 13.3, rc: .62, porte: 3.9, naissance: 5, axe: AXE, jambe: JAMBE, court: { a: AXE + JAMBE, n: 5, d: (Math.PI - 2 * AXE - 2 * JAMBE) / 5 }, long: { a: -Math.PI - AXE + JAMBE, n: 8, d: (Math.PI + 2 * AXE - 2 * JAMBE) / 8 } };
export const taillePoint = { value: 1000 }; // pixels par unité à une unité de l'œil, tenu à jour par la salle
// uniformes communs, une seule copie pour toute la salle
export const U = {
  uT: { value: 0 },                                                                        // temps de la scène
  coupe: { value: new THREE.Vector4(0, 0, 0, 99) },                                        // plan qui efface la salle entre l'œil et une montre libérée
  brumeK: { value: DENSITE }, salle: { value: 1 },                                         // salle : 1 allumée, 0 éteinte
  ombre: { value: new THREE.Vector2(-1e4, 5) },                                            // la nuit qui vient du fond : où est son bord, et sa demi-épaisseur (nuit.js)
  cages: { value: Array.from({ length: MAXC }, () => new THREE.Vector4(0, 0, -999, 0)) },  // x, z du centre, intensité, éclair
  etats: { value: Array.from({ length: MAXC }, () => new THREE.Vector4(0, 0, 0, 0)) },     // fissures, survol, colonne brisée jusqu'où (−1 : intacte), matière perdue (−1 : cellule vide)
  chocs: { value: Array.from({ length: MAXC }, () => new THREE.Vector4(99, 0, 99, 0)) },   // âge et force des deux derniers coups
  feux: { value: Array.from({ length: MAXC }, () => new THREE.Vector4(0, 0, 0, -999)) },   // où est la lumière de chaque montre, et sa force
  formes: { value: Array.from({ length: MAXC }, () => new THREE.Vector4(6, 2, 1, 3)) },    // sa silhouette : côtés, apothème, demi-largeur et demi-hauteur du bracelet
  inverses: { value: Array.from({ length: MAXC }, () => new THREE.Matrix4()) },            // du monde vers chaque montre
  teintes: { value: Array.from({ length: MAXC }, () => new THREE.Color(1, 1, 1)) },
  prismes: { value: Array.from({ length: MAXC }, () => new THREE.Vector4(0, 0, 0, 0)) },  // éclats de prisme : force, tour lent
  gemmes: { value: Array.from({ length: MAXC }, () => new THREE.Color(1, 1, 1)) },         // leur couleur : celle des pierres de la montre
  prisme: { value: null },                                                                 // leur dessin, peint une fois (prisme.js)
};
// distance au contour d'une montre vue de face, polygone posé à plat ou cercle
export const CONTOUR = `float contour(vec2 p,vec4 f){ float l=length(p); if(f.x<2.5) return l-f.y; float s=6.2831853/f.x, a=mod(atan(p.x,p.y)+s*.5,s)-s*.5; return l*cos(a)-f.y; }
  // la même, arrondie aux pointes : pour la lumière, qui n'a pas d'angles
  float contourDoux(vec2 p,vec4 f){ float l=length(p); if(f.x<2.5) return l-f.y; float s=6.2831853/f.x, a=mod(atan(p.x,p.y)+s*.5,s)-s*.5, x=l*cos(a)-f.y, y=max(0.,abs(l*sin(a))-f.y*tan(s*.5)); return x>0.?length(vec2(x,y)):x; }`;
export const BRUME = `
  uniform float brumeK, uT, salle; uniform vec2 ombre; uniform vec4 coupe; uniform vec4 cages[${MAXC}];
  // la lumière générale en w : tout ce qui est plus loin que le bord de la nuit est déjà éteint
  float jourEn(vec3 w){ return salle*mix(.05,1.,smoothstep(ombre.x-ombre.y,ombre.x+ombre.y,w.z)); }
  vec3 brumeVers(vec3 d,float jour){ return vec3(.0150,.0104,.0062)*(1.-.45*abs(d.y))*mix(.1,1.,jour); }
  float voileBrume(float r){ return 1.-exp(-brumeK*brumeK*r*r); }
  vec3 embrume(vec3 c,vec3 w){ float k=coupe.w-dot(w,coupe.xyz); if(k<0.) discard; vec3 v=w-cameraPosition; float r=length(v); return mix(c,brumeVers(v/r,jourEn(w)),voileBrume(r))*smoothstep(0.,5.,k); }
`;
// Chaque montre est tenue dans un puits de lumière, une colonne verticale : c'est la seule lampe de sa salle. Les colonnes de pierre la coupent, les portes en laissent passer un peu chez la voisine.
const g = x => x.toFixed(5), { court: K, long: L } = RONDE;
export const PUITS = `uniform vec3 teintes[${MAXC}];
  float rangDe(vec2 w){ return floor(-w.y/${g(PAS)}+.5); } // −1 : le vestibule
  float pair(float k){ return mod(k,2.)<.5?1.:-1.; }
  vec2 centreDe(float k){ return vec2(-pair(k)*${g(ECART)},-k*${g(PAS)}); }
  // le mur vu du centre, à l'angle a : écart à la colonne la plus proche, numéro de la travée, sa demi-largeur
  vec3 travee(float a){ float t,n,d; if(a>${g(AXE)}&&a<${g(Math.PI - AXE)}){ d=${g(K.d)}; t=(a-(${g(K.a)}))/d; n=clamp(floor(t+.5),0.,${g(K.n)}); } else { d=${g(L.d)}; t=((a>${g(AXE)}?a-6.2831853:a)-(${g(L.a)}))/d; n=clamp(floor(t+.5),0.,${g(L.n)}); } return vec3((t-n)*d,floor(t)+(d<${g((K.d + L.d) / 2)}?0.:20.),d*.5); }
  // ce qui passe de la lumière j jusqu'en w, salle k
  float passe(vec3 w,vec2 c,float j,float k){ vec2 p=w.xz-c; float r=length(p);
    if(j==k){ if(r<13.4||w.y>9.9) return 1.; float e=(r-13.3)/13.3, q=.05+2.*e, x=abs(${g(RONDE.col)}*sin(travee(atan(p.x*pair(k),p.y)).x)); return mix(smoothstep(${g(RONDE.rc)}-q,${g(RONDE.rc)}+q,x),1.,smoothstep(9.0,9.9,w.y)); }
    vec2 u=normalize(centreDe(k)-c); float a=dot(p,u), b=abs(p.x*u.y-p.y*u.x)*min(1.,20.9/max(a,1.)); return a>0.?smoothstep(4.2,2.9,b)*smoothstep(13.,8.,w.y):0.; }
  float forceDe(float k){ return k<-.5?.55*jourEn(vec3(0.,0.,${g(PAS)})):cages[int(k)].z; }
  // lumière reçue en w, normale N ; reflet : ce que la matière polie en renvoie vers l'œil
  vec3 puits(vec3 w,vec3 N,vec3 V,float poli,out vec3 reflet){ vec3 s=vec3(0.); reflet=vec3(0.); vec3 R=reflect(V,N); float rl=length(R.xz)+1e-4, k=rangDe(w.xz);
    for(int i=-1;i<2;i++){ float j=k+float(i); if(j<-1.||j>${MAXC - 1}.||(j>-.5&&cages[int(j)].z<-900.)) continue; float fo=forceDe(j); if(fo<.03) continue; vec2 c=centreDe(j), l=c-w.xz; float d=length(l)+1e-3, o=passe(w+vec3(N.x,0.,N.z)*.05,c,j,k); if(o<.004) continue; vec3 t=mix(vec3(1.),teintes[int(max(j,0.))],.55)*fo*o; float e=0.;
      for(int m=0;m<3;m++){ vec3 L=vec3(l.x,2.+6.2*float(m)-w.y,l.y); float q=dot(L,L)+5.; e+=max(0.,dot(N,L))/(q*sqrt(q)); } s+=t*e*2.67;
      float y=w.y+R.y/rl*d; reflet+=t*pow(max(0.,dot(R.xz,l)/(rl*d)),poli)*smoothstep(-1.,2.,y)*smoothstep(20.,15.,y)/(1.+d*.06); }
    return s; }`;
// le nom géant est loin derrière la montre, mais aucune colonne ne doit le couper : pour la profondeur seulement, il s'avance de d vers l'œil. Son image ne change pas.
// à côté de la montre (x, compté depuis elle), rien n'est à ménager : il avance bien plus, devant les colonnes les plus proches
export const AVANT = 'float devance(float w,float d){ return -projectionMatrix[2][2]+projectionMatrix[3][2]/max(w-d,.2); }\n#ifdef DEVANT\n float avance(float x){ return DEVANT+13.*smoothstep(3.2,4.4,abs(x)); }\n#endif\n';
const SOMMET = `varying vec3 vW,vN; varying vec2 vU;
  #ifdef USE_INSTANCING
    attribute float rang;
  #endif
  #ifdef DEVANT
    uniform float decale;
  #endif
  varying float vR;
  ${AVANT}
  void main(){ mat4 m=modelMatrix; vR=0.;
    #ifdef USE_INSTANCING
      m=modelMatrix*instanceMatrix; vR=rang;
    #endif
    vec4 w=m*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(m)*normal); vU=uv; gl_Position=projectionMatrix*viewMatrix*w; 
    #ifdef DEVANT
      gl_Position.z=devance(gl_Position.w,avance(position.x*length(modelMatrix[0].xyz)+decale))*gl_Position.w;
    #endif
  }`;
export const habille = (frag, uniforms = {}, opts = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader: SOMMET, fragmentShader: `varying vec3 vW,vN; varying vec2 vU; varying float vR;\n${BRUME}\n${frag}`, ...opts });

/* ---------- bruit en volume, raccordé sur ses six faces : R en grandes masses, G en filaments ---------- */
let B = null;
export function bruit3() {
  if (B) return B; const N = 64, R = rng(97), D = new Uint8Array(N * N * N * 2), q = t => t * t * t * (t * (t * 6 - 15) + 10);
  const couche = p => { const g = Float32Array.from({ length: p * p * p }, R), a = new Uint8Array(N), b = new Uint8Array(N), f = new Float32Array(N); for (let i = 0; i < N; i++) { const x = i / N * p; a[i] = x | 0; b[i] = ((x | 0) + 1) % p; f[i] = q(x - (x | 0)); }
    return (x, y, z) => { const z0 = a[z] * p * p, z1 = b[z] * p * p, y0 = a[y] * p, y1 = b[y] * p, u = f[x], v = f[y], w = f[z], l = (o) => g[o + a[x]] + (g[o + b[x]] - g[o + a[x]]) * u, m = l(z0 + y0) + (l(z0 + y1) - l(z0 + y0)) * v, n = l(z1 + y0) + (l(z1 + y1) - l(z1 + y0)) * v; return m + (n - m) * w; }; };
  const c = [4, 8, 16, 5, 11, 22].map(couche);
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    D[i++] = 255 * (c[0](x, y, z) * .55 + c[1](x, y, z) * .30 + c[2](x, y, z) * .15);
    const f = 1 - Math.abs(c[3](x, y, z) * 2 - 1), g = 1 - Math.abs(c[4](x, y, z) * 2 - 1), h = 1 - Math.abs(c[5](x, y, z) * 2 - 1); D[i++] = 255 * Math.min(1, f * f * .55 + g * g * .30 + h * h * .15); // crêtes : des fils, pas des boules
  }
  B = new THREE.Data3DTexture(D, N, N, N); B.format = THREE.RGFormat; B.type = THREE.UnsignedByteType; B.minFilter = B.magFilter = THREE.LinearFilter; B.wrapS = B.wrapT = B.wrapR = THREE.RepeatWrapping; B.unpackAlignment = 1; B.needsUpdate = true; return B;
}
