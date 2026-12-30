// L'eau noire sur le sol de la salle : un miroir calme, que seuls les coups des montres troublent.
import * as THREE from 'three';
import { BRUME, PUITS, MAXC } from './brume.js';
import { MARBRE } from './marbre.js';
import { PRISME } from './prisme.js';

export const EAU = {
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, texel: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'uniform mat4 textureMatrix; varying vec4 vS; varying vec3 vW; void main(){ vS=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 texel; uniform vec4 chocs[${MAXC}],etats[${MAXC}]; varying vec4 vS; varying vec3 vW; ${BRUME} ${PUITS} ${MARBRE} ${PRISME}
    float trait(float d,float w){ float e=fwidth(d); return smoothstep(w+e,w-e,d)*min(1.,w/max(e,1e-4)*1.5); }
    // sous l'eau, le sol est une marqueterie de marbre et d'or : un soleil autour de la montre, puis des losanges qui grandissent jusqu'aux colonnes
    vec3 marqueterie(vec2 x,out float or){ vec2 p=x-centreDe(rangDe(x)); float r=length(p), a=atan(p.x,p.y), P=6.2831853, n=1., l;
      if(r<7.6){ float t=abs(fract(a*16./P)-.5)*2., k=mix(4.4,7.1,t), e=(k-r)*.62; n=step(0.,e); l=max(trait(abs(e),.035),max(trait(abs(r-7.5),.06),trait(abs(r-4.25),.035))); if(r<4.25) n=1.-n; }
      else if(r<14.5){ const float m=36./6.2831853; vec2 q=vec2(a,log(r/7.6))*m, d=vec2(q.x+q.y,q.x-q.y), f=abs(fract(d)-.5); n=step(.5,fract((floor(d.x)+floor(d.y))*.5)); l=trait(min(.5-f.x,.5-f.y)*r/m*.707,.026); }
      else l=trait(abs(r-14.6),.07);
      float o; vec3 c=pierre(x/6.+n*.4,n,o); or=max(o,l); return c; }
    // un train d'ondes rondes : pente de l'eau à la distance r, âge a
    float train(float r,float a,float v,float l){ float e=(r-a*v)/l; return exp(-e*e*.5)*cos(e*3.6)*smoothstep(0.,.08,a); }
    void main(){ vec3 V=vW-cameraPosition; float r=length(V); V/=r; vec2 x=vW.xz, g=vec2(0.); float vif=0.;
      for(int i=0;i<4;i++){ float k=float(i), an=k*2.4+.6, f=.55*pow(1.62,k); vec2 d=vec2(cos(an),sin(an)); g+=d*cos(dot(d,x)*f+uT*(.40+.16*k)+1.8*sin(dot(d.yx,x)*f*.41+k+uT*.10))*.00055; } // l'eau respire à peine
      for(int i=0;i<${MAXC};i++){ vec4 c=cages[i]; if(c.z<-900.) break; vec4 k=chocs[i]; vec2 d=x-c.xy; float l=length(d); if(l>40.) continue; d/=max(l,.1); float s=max(0.,l-2.7);
        float o=(k.y*exp(-k.x*.8)*train(s,k.x,5.,.70+k.x*.26)+k.w*exp(-k.z*.8)*train(s,k.z,5.,.70+k.z*.26))*.034/(1.+s*.06); g+=d*o; vif+=abs(o)*(c.z*.5+c.w*3.); }
      float loin=smoothstep(70.,12.,r); g*=mix(.35,1.,loin); vec3 v=(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz; vec2 u=vS.xy/vS.w+vec2(v.x*1.5,-v.z*2.6);
      float fl=.5+2.2*smoothstep(8.,60.,r); vec3 c=vec3(0.); float w=0.;
      for(int i=0;i<6;i++){ float k=float(i), t=k*2.39996, d=sqrt(k/5.); vec2 o=vec2(cos(t)*.7,sin(t)*2.)*d*fl*texel; float p=1.-.6*d; c+=min(texture2D(tDiffuse,u+o).rgb,vec3(2.2))*p; w+=p; } c/=w;
      vec3 N=normalize(vec3(-g.x*7.,1.,-g.y*7.)), s, l=puits(vW,N,V,40.,s); float F=.34+.66*pow(1.-max(0.,-V.y),4.);
      vec3 col=c*F+teintes[0]*vif*.5; float or; vec3 m=marqueterie(vW.xz+g*1.5,or); col+=(1.-F)*mix(m,DOR*.55,or)*(l*46.+vec3(.16,.125,.085)*jourEn(vW)); col+=eclatsPrisme(vW,vec3(0.,1.,0.))*(.22+m*1.2+or*.3); gl_FragColor=vec4(embrume(col,vW),1.); }`,
};
