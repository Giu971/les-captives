// L'air de la salle : le puits de lumière qui tient chaque montre se voit parce qu'un peu de vapeur y flotte. Calculé d'un seul coup par rayon, sans pas, à mi-résolution.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U, BRUME, MAXC, bruit3 } from './brume.js';

const VOLUME = {
  vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `precision highp sampler3D; uniform sampler2D prof; uniform sampler3D bruit; uniform mat4 versMonde; uniform vec3 oeil,teintes[${MAXC}]; uniform vec4 etats[${MAXC}],chocs[${MAXC}]; varying vec2 u;
    #define cameraPosition oeil
    ${BRUME}
    float erf(float x){ return tanh(1.2028*x); }
    void main(){ float z=texture2D(prof,u).r; vec4 w=versMonde*vec4(u*2.-1.,z*2.-1.,1.); vec3 P=w.xyz/w.w, D=P-oeil, col=vec3(0.); float L=length(D); D/=L; if(z>=1.) L=150.; float a=dot(D.xz,D.xz)+1e-5, s=sqrt(a);
      for(int i=0;i<${MAXC};i++){ vec4 c=cages[i]; if(c.z<-900.) break; vec2 o=oeil.xz-c.xy; float tc=-dot(o,D.xz)/a, tm=clamp(tc,0.,L), v=1.-voileBrume(tm); if(v<.02) continue; vec2 q=o+D.xz*tc; float h=dot(q,q); if(h>420.) continue;
        // quantité de vapeur traversée avant de toucher la matière : une colonne nette, puis sa lueur
        #define COLONNE(R) (R*.886/s*exp(-h/(R*R))*(erf((L-tc)*s/R)+erf(tc*s/R)))
        vec3 p=oeil+D*tm, e=vec3(p.x-c.x,p.y-4.6,p.z-c.y); vec2 n=texture(bruit,vec3(e.x*.075,p.y*.030-uT*.010,e.z*.075)).rg, m=texture(bruit,vec3(e.x*.19+n.x*.2,p.y*.065-uT*.022,e.z*.19)).rg;
        float haut=smoothstep(.1,.9,p.y)*smoothstep(19.8,18.4,p.y), fil=COLONNE(1.95)*haut*(.42+.58*smoothstep(1.,18.,p.y))*(.35+.75*n.x+.55*m.y), lueur=COLONNE(6.2)*exp(-pow((p.y-6.)/7.5,2.));
        fil*=smoothstep(-.5,.9,abs(p.y-4.6)-etats[i].z); // brisée, la colonne disparaît à partir de la montre
        if(etats[i].w>-.5) fil*=1.-.40*smoothstep(4.6,1.8,p.y); // la montre fait de l'ombre sous elle
        vec4 k=chocs[i]; float r=length(e); vec2 b=(vec2(r)-k.xz*7.)/(.9+k.xz); float onde=dot(exp(-b*b)*exp(-k.xz*2.),k.yw)*.30; // un coup part en bouffée, sans bord
        col+=c.z*v*(mix(teintes[i],vec3(1.),.42)*fil*.066+mix(teintes[i],vec3(1.),.15)*(lueur*.0036+onde*.22)); }
      gl_FragColor=vec4(col,0.); }`,
};

// rendu à part : `texture` est ensuite posée sur l'image par image.js
export class Air extends Pass {
  constructor(cam) {
    super(); this.needsSwap = false; this.cam = cam; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.texture = this.rt.texture; this.part = .5;
    this.m = new THREE.ShaderMaterial({ ...VOLUME, depthTest: false, depthWrite: false, uniforms: { ...U, prof: { value: null }, bruit: { value: bruit3() }, versMonde: { value: new THREE.Matrix4() }, oeil: { value: new THREE.Vector3() } } }); this.q = new FullScreenQuad(this.m);
  }
  setSize(w, h) { this.rt.setSize(Math.max(2, Math.round(w * this.part)), Math.max(2, Math.round(h * this.part))); }
  render(r, _, lu) {
    const u = this.m.uniforms; u.prof.value = lu.depthTexture; u.versMonde.value.multiplyMatrices(this.cam.matrixWorld, this.cam.projectionMatrixInverse); u.oeil.value.setFromMatrixPosition(this.cam.matrixWorld);
    r.setRenderTarget(this.rt); this.q.render(r);
  }
  dispose() { this.rt.dispose(); this.m.dispose(); this.q.dispose(); }
}
