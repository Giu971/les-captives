// La montre perd sa matière : ses bords s'effacent en grains de diamant qui tournent autour d'elle, puis la reforment. Le même champ décide où le métal disparaît et quand chaque grain se détache.
import * as THREE from 'three';
import { rng, clamp, smooth } from './outils.js';
import { U, MAXC, PAS } from './brume.js';
import { taillePoint } from './brume.js';


const CHAMP = `
  float dh(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float db(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(dh(i),dh(i+vec3(1.,0.,0.)),f.x),mix(dh(i+vec3(0.,1.,0.)),dh(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(dh(i+vec3(0.,0.,1.)),dh(i+vec3(1.,0.,1.)),f.x),mix(dh(i+vec3(0.,1.,1.)),dh(i+vec3(1.,1.,1.)),f.x),f.y),f.z); }
  // petit aux extrémités (bracelet, pointes de la lunette), grand au centre : le cadran et les aiguilles tiennent toujours
  float champPerte(vec3 L){ float r=length(vec3(L.xy,min(0.,L.z+.25)*1.15)); return .10+.34*db(L*2.3+40.)+.16*db(L*7.1+90.)+.62*(1.-smoothstep(1.30,2.35,r)); }`;
const TETE = `uniform mat4 inverses[${MAXC}]; uniform vec4 etats[${MAXC}]; varying vec3 vDL; varying float vDN;`;
const PLACE = m => `{ vec4 dW=modelMatrix*${m}; int dI=int(clamp(floor(-dW.z/${PAS}.+.5),0.,${MAXC - 1}.)); vDN=etats[dI].w; vDL=(inverses[dI]*dW).xyz; }`;
const TRI = `varying vec3 vDL; varying float vDN; ${CHAMP}`;
const PERD = 'float dBord=0.; if(vDN>.001){ float dC=champPerte(vDL); if(dC<vDN) discard; dBord=smoothstep(.045,0.,dC-vDN)*(.25+.75*step(.55,dh(floor(vDL*60.)))); }';
const LUIT = 'gl_FragColor.rgb+=dBord*vec3(1.5,1.75,2.3);';
const INST = p => `\n#ifdef USE_INSTANCING\n${PLACE(`instanceMatrix*${p}`)}\n#else\n${PLACE(p)}\n#endif\n`;
const faites = new WeakSet();
function dissoluble(m) {
  if (faites.has(m)) return; faites.add(m); const u = { inverses: U.inverses, etats: U.etats }, fin = (s, x) => { const i = s.lastIndexOf('}'); return s.slice(0, i) + x + s.slice(i); };
  if (m.isShaderMaterial) {
    Object.assign(m.uniforms, u); const pt = m.vertexShader.includes('attribute vec3 ou');
    m.vertexShader = TETE + (pt ? CHAMP : '') + fin(m.vertexShader, pt ? PLACE('vec4(ou,1.)') + ' if(vDN>.001&&champPerte(vDL)<vDN+.03) gl_Position=vec4(0.,0.,-9.,1.);' : INST('vec4(position,1.)'));
    if (!pt) { m.fragmentShader = TRI + fin(m.fragmentShader.replace(/void main\(\)\s*\{/, x => x + PERD), LUIT); }
  } else {
    const avant = m.onBeforeCompile, cle = m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile = (s, r) => { avant?.call(m, s, r); Object.assign(s.uniforms, u); s.vertexShader = TETE + '\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + INST('vec4(transformed,1.)')); s.fragmentShader = TRI + '\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + PERD).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + LUIT); };
    m.customProgramCacheKey = () => 'perte' + (avant ? avant.toString().length : 0) + (cle ? cle() : '');
  }
  m.needsUpdate = true;
}

const GRAIN = {
  vertexShader: `attribute vec4 k; uniform float niveau,tau,uT,taille,brumeK,force; varying float f; varying vec3 t; ${CHAMP}
    void main(){ float s=champPerte(position), e=niveau-s, v=smoothstep(-.01,.30,e); vec3 C=vec3(0.,0.,-1.45), q=position-C; // C : le centre du bracelet refermé
      vec3 o=normalize(q+(k.xyz-.5)*1.6); q+=o*v*(.12+1.15*k.x*k.x*k.x)+v*.26*vec3(sin(q.y*2.1+tau*.9+k.y*3.),sin(q.z*1.7+tau*.7+k.z*4.),sin(q.x*2.3+tau*.8+k.x*5.)); q.y+=v*(k.z-.45)*1.1;
      float a=v*v*(.5+1.5*k.y)*(.35+tau*.34), c=cos(a), n=sin(a); q.xz=vec2(c*q.x+n*q.z,-n*q.x+c*q.z); float r=length(q.xz); q.xz*=min(1.,3.45/max(r,.01));
      vec4 m=modelViewMatrix*vec4(q+C,1.); float d=-m.z, g=(.013+.030*k.w*k.w)*taille/d; gl_Position=projectionMatrix*m; gl_PointSize=clamp(g,1.4,14.); if(e<-.012) gl_Position=vec4(0.,0.,-9.,1.);
      float scin=pow(.5+.5*sin(uT*(1.2+k.y*3.5)+k.w*90.+a*7.),14.); f=(.32+7.*scin*k.w)*min(1.,g*g/2.)*smoothstep(-.012,.02,e)*exp(-brumeK*brumeK*d*d)*force;
      t=mix(vec3(1.,1.,1.06),.6+.6*cos(6.2831853*(k.x+scin*.3+vec3(0.,.33,.67))),.32); }`,
  fragmentShader: 'varying float f; varying vec3 t; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(t*f*exp(-r*r*3.8)*smoothstep(1.,.75,r),1.); }',
};
// des points semés sur toute la surface de la montre, là où elle est vraiment
function seme(M, n, R) {
  const pos = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), X = new THREE.Matrix4(), Y = new THREE.Matrix4(); M.groupe.updateMatrixWorld(true); const inv = M.groupe.matrixWorld.clone().invert(), S = [], P = [];
  for (const nom of ['braceletHaut', 'braceletBas', 'boitier', 'lunette']) M.pieces[nom].traverse(o => {
    if (!o.isMesh || o.geometry.isInstancedBufferGeometry) return; X.multiplyMatrices(inv, o.matrixWorld);
    if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, Y); Y.premultiply(X); const e = Y.elements, s = Math.hypot(e[0], e[1], e[2]); P.push([e[12], e[13], e[14], s]); } return; }
    const g = o.geometry, p = g.attributes.position, ix = g.index, T = (ix ? ix.count : p.count) / 3; for (let i = 0; i < T; i++) { const [a, b, c] = [0, 1, 2].map(j => ix ? ix.getX(i * 3 + j) : i * 3 + j), va = A.fromBufferAttribute(p, a).applyMatrix4(X).clone(), vb = B.fromBufferAttribute(p, b).applyMatrix4(X).clone(), vc = C.fromBufferAttribute(p, c).applyMatrix4(X).clone(); S.push([va, vb, vc, vb.clone().sub(va).cross(vc.clone().sub(va)).length()]); }
  });
  let tot = 0; const cum = S.map(s => tot += s[3]), nP = P.length ? Math.round(n * .55) : 0;
  for (let i = 0; i < nP; i++) { const [x, y, z, s] = P[(R() * P.length) | 0]; pos.push(x + (R() - .5) * s * 1.6, y + (R() - .5) * s * 1.6, z + (R() - .5) * s * 1.6); } // les pierres donnent le plus de grains
  for (let i = nP; i < n; i++) { const x = R() * tot; let a = 0, b = cum.length - 1; while (a < b) { const m = a + b >> 1; cum[m] < x ? a = m + 1 : b = m; } const [p, q, r] = S[a]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } pos.push(p.x + (q.x - p.x) * u + (r.x - p.x) * v, p.y + (q.y - p.y) * u + (r.y - p.y) * v, p.z + (q.z - p.z) * u + (r.z - p.z) * v); }
  return pos;
}
export function poussiere(M, i, { grains = 26000, graine = 5, calme = false } = {}) {
  const R = rng(graine * 31 + 7), g = new THREE.BufferGeometry(), pos = seme(M, grains, R); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(Array.from({ length: grains * 4 }, R), 4));
  for (const nom of ['braceletHaut', 'braceletBas', 'boitier', 'lunette', 'cadran', 'fond', 'verre']) M.pieces[nom]?.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) dissoluble(m); });
  const u = { uT: U.uT, brumeK: U.brumeK, taille: taillePoint, niveau: { value: 0 }, tau: { value: 0 }, force: { value: 1 } }, P = new THREE.Points(g, new THREE.ShaderMaterial({ ...GRAIN, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); P.frustumCulled = false; P.renderOrder = 6; P.layers.set(1); M.groupe.add(P);
  const E = { t: -(5 + i * 6 % 11), niveau: 0, chauffe: 4 }; // dessinée à vide sur les premières images, pour que la première perte ne fasse pas sauter l'image
  return {
    points: P, etat: E,
    // une grande perte toutes les vingt secondes environ ; entre deux, chaque coup arrache un peu de poussière
    anime(ds, age, force, survol, lum) {
      E.t += ds * (E.t > 0 ? 1 + 1.4 * survol : 1 - survol); const a = smooth(0, 3.2, E.t) * (1 - smooth(5.4, 9.4, E.t)); if (E.t > 9.6) E.t = -(11 + R() * 8);
      const coup = calme ? 0 : .30 * force * smooth(0, .10, age) * Math.exp(-age * 1.05); E.niveau = clamp(Math.max(a * (calme ? .38 : .56), coup) - .002); if (E.niveau > 0) u.tau.value += ds; else u.tau.value = 0;
      u.niveau.value = E.niveau; u.force.value = lum; P.visible = E.niveau > .05 || E.chauffe-- > 0; U.etats.value[i].w = E.niveau;
    },
    eteint() { P.visible = false; u.niveau.value = 0; U.etats.value[i].w = 0; },
  };
}
