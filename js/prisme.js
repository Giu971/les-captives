// Les éclats de prisme : ce que les diamants jettent autour d'eux. Un dessin sur une sphère, peint une fois, que chaque montre fait tourner avec elle sur les murs, la coupole et le sol.
import * as THREE from 'three';
import { rng, TAU } from './outils.js';
import { MAXC } from './brume.js';

let carte = null;
export function prisme(renderer) {
  if (carte) return carte; const R = rng(53), n = 300, P = [], U = [], K = [], ix = [], d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const y = R() * 1.9 - .95, f = R() * TAU, blanc = R() < .30, long = blanc ? .012 + .016 * R() : .040 + .085 * R() ** 1.6, large = blanc ? long * (.6 + .5 * R()) : .010 + .015 * R(), t = R() * TAU; d.set(Math.sqrt(1 - y * y) * Math.sin(f), y, Math.sqrt(1 - y * y) * Math.cos(f));
    a.set(d.z, 0, -d.x).normalize(); b.crossVectors(d, a); const x = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)), z = new THREE.Vector3().crossVectors(d, x), biais = (R() - .5) * 1.2, force = (blanc ? .9 : 1) * (.18 + 1.1 * R() ** 2.4);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.copy(d).addScaledVector(x, u * long).addScaledVector(z, v * large + u * large * biais); P.push(p.x, p.y, p.z); U.push(u, v); K.push(blanc ? 1 : 0, force); } const q = i * 4; ix.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(ix);
  // du rouge au violet, bords à peine fondus : une facette plate garde une forme franche
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 k; varying vec2 u,c; void main(){ u=uv; c=k; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 u,c; void main(){ float t=u.x*.5+.5; vec3 s=clamp(vec3(1.15-abs(t-.10)*3.2+.55*smoothstep(.80,1.,t),1.1-abs(t-.42)*3.0,1.15-abs(t-.80)*2.9),0.,1.); s=mix(s,vec3(1.),c.x)*smoothstep(1.,.62,abs(u.y))*smoothstep(1.,.80,abs(u.x)); gl_FragColor=vec4(s*c.y,1.); }' });
  const rt = new THREE.WebGLCubeRenderTarget(1024, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), sc = new THREE.Scene(), o = new THREE.Mesh(g, m), cam = new THREE.CubeCamera(.1, 10, rt); o.frustumCulled = false; sc.add(o); cam.update(renderer, sc); g.dispose(); m.dispose(); return carte = rt.texture;
}

// un reflet tourne deux fois plus vite que la pierre : les deux couches glissent l'une sur l'autre
export const PRISME = `uniform samplerCube prisme; uniform mat4 inverses[${MAXC}]; uniform vec4 prismes[${MAXC}]; uniform vec3 gemmes[${MAXC}];
  vec3 eclatsPrisme(vec3 w,vec3 N){ float k=rangDe(w.xz); if(k<-.5||k>${MAXC - 1}.) return vec3(0.); vec4 q=prismes[int(k)]; if(q.x<.002) return vec3(0.); vec2 o=centreDe(k); vec3 d=w-vec3(o.x,4.6,o.y); float r=length(d); d/=r; float f=smoothstep(0.,.35,-dot(N,d)); if(f<=0.) return vec3(0.);
    mat3 M=mat3(inverses[int(k)]); vec3 a=M*d, b=M*a; float c=cos(q.y), s=sin(q.y); b.xz=mat2(c,-s,s,c)*b.xz; a.yz=mat2(c,s,-s,c)*a.yz; return (textureCube(prisme,a).rgb+textureCube(prisme,b.yzx).rgb*.45)*mix(1.,.45,smoothstep(9.,12.,w.y))*q.x*f*min(1.6,170./(r*r))*passe(w,o,k,k)*gemmes[int(k)]; }`;
