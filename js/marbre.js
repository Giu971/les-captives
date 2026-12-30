// Les matières de la pièce : un marbre veiné peint une fois au démarrage, le laiton, le guillochage. Tout reçoit la lumière des puits.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { PUITS, RONDE, habille } from './brume.js';
import { PRISME, prisme } from './prisme.js';

/* ---------- la planche de marbre, raccordée sur ses bords. R : nuages, V : veines claires, B : veines d'or, A : grain ---------- */
let planche = null; export const reglageMarbre = { taille: 2048 };
export function marbre(renderer) {
  if (planche) return planche; const T = reglageMarbre.taille, rt = new THREE.WebGLRenderTarget(T, T, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
  const q = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 u;
    float h(vec2 p,float per,float g){ uvec2 q=uvec2(ivec2(mod(p,per)))+uvec2(uint(g)*17u,uint(g)*41u); uint n=q.x*1597334677u^q.y*3812015801u; n=(n^(n>>15u))*2654435761u; n^=n>>13u; return float(n&0xffffffu)/16777215.; }
    float b(vec2 p,float per,float g){ vec2 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h(i,per,g),h(i+vec2(1,0),per,g),f.x),mix(h(i+vec2(0,1),per,g),h(i+1.,per,g),f.x),f.y); }
    float n(vec2 p,float per,float g){ float s=0.,a=.5; for(int i=0;i<7;i++){ s+=a*b(p,per,g+float(i)); p*=2.; per*=2.; a*=.5; } return s; }
    float veine(vec2 p,float per,float g,float fin){ return exp(-abs(n(p,per,g)-.5)*fin); }
    void main(){ vec2 p=u*4., w=vec2(n(p,4.,3.),n(p,4.,23.))-.5, w2=vec2(n(p*2.,8.,43.),n(p*2.,8.,63.))-.5; vec2 q=p+w*2.6+w2*.7;
      float nuage=n(p+w*3.4,4.,83.), m=smoothstep(.40,.62,n(p+w,4.,103.)), m2=smoothstep(.44,.60,n(p*2.+w,8.,123.));
      float v=veine(q,4.,143.,95.)*(.25+.75*m)+veine(q*2.,8.,163.,120.)*.55*m2+veine(q*4.+w2*2.,16.,183.,110.)*.28*m+.16*pow(veine(q,4.,143.,16.),2.)*m;
      float o=veine(p+w*3.1-w2*.5,4.,203.,120.)*smoothstep(.46,.60,n(p-w,4.,223.))+veine(q*3.,12.,243.,130.)*.45*smoothstep(.52,.62,n(p+w2,4.,263.));
      gl_FragColor=vec4(smoothstep(.28,.72,nuage),clamp(v,0.,1.),clamp(o,0.,1.),n(p*32.,128.,283.)); }` }));
  const avant = renderer.getRenderTarget(); renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(avant); q.material.dispose(); q.dispose(); return planche = rt.texture;
}

/* ---------- éclairage commun ---------- */
export const MARBRE = `uniform sampler2D marbre; const vec3 DOR=vec3(1.08,.735,.325);
  // noir profond (noir : 1) ou brun d'écaille (0), veiné d'ivoire et d'or
  vec3 pierre(vec2 q,float noir,out float or){ vec4 t=texture(marbre,q), u=texture(marbre,q*2.7+.31); vec3 c=mix(mix(vec3(.014,.0098,.0072),vec3(.078,.054,.036),t.r*t.r),mix(vec3(.006,.0055,.005),vec3(.036,.031,.026),t.r),noir)*(.80+.40*u.a);
    c=mix(c,mix(vec3(.60,.50,.36),vec3(.50,.44,.35),noir),clamp(t.g*.80+u.g*.25,0.,1.)*mix(.60,.52,noir)); or=clamp(t.b*1.25+u.b*.45,0.,1.)*mix(.60,.95,noir); return c; }`;
export const COMMUN = `${PUITS} ${MARBRE} ${PRISME}
  vec3 gN;
  // ce que la salle renvoie dans une surface polie : la coupole dorée, l'eau, et les colonnes qui passent
  vec3 alentour(vec3 R){ vec3 c=mix(vec3(.028,.022,.016),vec3(.315,.240,.150),smoothstep(-.05,.80,R.y))+vec3(.125,.098,.066)*smoothstep(-.1,-.8,R.y); return c*(.55+.85*pow(.5+.5*cos(atan(R.x,R.z)*8.),2.)*smoothstep(1.,.5,abs(R.y)))*jourEn(vW); }
  vec3 poli(vec3 a,float or,vec3 N,vec3 V,float ao){ vec3 s, l=puits(vW,N,V,150.,s); float F=.055+.85*pow(1.-abs(dot(N,V)),5.); return (mix(a,DOR*.34,or)*(l*62.+vec3(.24,.19,.13)*jourEn(vW))+(s*1.2+alentour(reflect(V,N)))*mix(vec3(F),DOR*.75,or*.8))*ao; }
  // l'or, battu à la feuille : le grain de la planche en bosselle un peu la surface
  vec3 metal(vec3 N,vec3 V,float ao,float mat){ vec4 g=texture(marbre,vW.zy*.31+vW.xx*.17), h=texture(marbre,vW.yx*.43+vW.zz*.21); N=normalize(N+(vec3(g.a,h.a,g.r)-.5)*.10); vec3 s, l=puits(vW,N,V,mix(60.,12.,mat),s), f=DOR*(.72+.28*pow(1.-abs(dot(N,V)),5.)); float nuit=1.-smoothstep(.045,.9,jourEn(vW)); l=mix(l,vec3(dot(l,vec3(.333))),nuit); s=mix(s,vec3(dot(s,vec3(.333))),nuit); // salle éteinte : il reste un filet d'or sur les arêtes, et l'or reste de l'or même sous une lumière bleue
    return f*(l*mix(9.,24.,mat)+s*mix(1.6,.85,mat)+alentour(reflect(V,N))*1.5+vec3(.017,.015,.0125)*nuit*(.35+8.*pow(1.-abs(dot(N,V)),2.5)))*ao*(.72+.5*g.a); }
  void sortie(vec3 c){ c+=eclatsPrisme(vW,gN)*(.30+c*1.5); gl_FragColor=vec4(embrume(c,vW),1.); }
  #define FACE vec3 N=normalize(vN), V=normalize(vW-cameraPosition); if(dot(N,V)>0.) N=-N; gN=N;
  // place dans la salle : du centre, à l'endroit
  vec2 dedans(){ float k=rangDe(vW.xz); vec2 p=vW.xz-centreDe(k); p.x*=pair(k); return p; }`;

export function matieres(renderer) {
  const u = { marbre: { value: marbre(renderer) } }, m = f => habille(`${COMMUN}\n${f}`, u, { side: THREE.DoubleSide });
  const dalle = (noir, ech) => m(`void main(){ FACE vec2 p=dedans(); float r=length(p), or; vec3 t=travee(atan(p.x,p.y)); // deux plaques en miroir dans chaque travée, comme un livre ouvert
    vec2 q=abs(N.y)>.7?p:vec2((t.z-abs(t.x))*15.+t.y*2.7+(r-15.)*.8,vW.y); vec3 a=pierre(q/${ech.toFixed(1)},${noir.toFixed(1)},or); float ao=1.-.45*exp(-max(0.,vW.y)*.9)*step(abs(N.y),.7); sortie(poli(a,or,N,V,ao)); }`);
  return {
    brun: dalle(0, 7), noir: dalle(1, 6),
    colonne: m(`void main(){ FACE vec2 p=dedans(); float or, c=travee(atan(p.x,p.y)).y*.37, x=abs(fract(vU.x*20.)-.5), creux=smoothstep(.43,.36,x); vec3 a=pierre(vec2(vU.x*.8+c,vW.y/8.2+c*2.),1.,or);
      float baguette=creux*smoothstep(4.02,3.94,vW.y+(x*x)*1.2); vec3 c0=vec3(0.); if(baguette<.99) c0=poli(a*1.2,or,N,V,.55+.45*smoothstep(0.,.42,x)); if(baguette>.01) c0=mix(c0,metal(N,V,.70+.30*smoothstep(0.,.4,x),.35),baguette); sortie(c0); }`),
    laiton: m('void main(){ FACE sortie(metal(N,V,1.,.25)); }'),
    // guillochage : des rayons ondés, gravés au tour, comme sur un cadran
    guilloche: m(`float grave(vec2 p){ float r=length(p), a=atan(p.y,p.x); return r<.62?.5+.5*cos(r*62.):.5+.5*cos(a*96.+2.4*sin(r*5.2)); }
      void main(){ FACE vec2 p=vU; float r=length(p), px=length(fwidth(p)), net=1.-smoothstep(.16,.42,px*(r<.62?9.9:15.3/r)); vec3 U=abs(N.y)>.7?vec3(1.,0.,0.):vec3(N.z,0.,-N.x), W=abs(N.y)>.7?vec3(0.,0.,-1.):vec3(0.,1.,0.); float e=.006, h=grave(p); vec2 g=vec2(grave(p+vec2(e,0.))-h,grave(p+vec2(0.,e))-h)/e*.030*net;
        float bord=smoothstep(.030,.0,abs(r-.66)); N=normalize(N-U*g.x-W*g.y); vec3 c=metal(N,V,mix(.62,.30+.70*h,net),.55); // au loin, les traits se fondent en un soleil
        float onde=.78+.34*cos(atan(p.y,p.x)*2.-atan(V.z,V.x)*2.); sortie(c*onde*(1.-.6*bord)); }`),
    // caissons creusés pour de vrai : le rayon descend deux marches avant de toucher le fond
    caisson: m(`#define PLUS(p) max(abs(p).x,abs(p).y)
      void main(){ FACE vec2 dx=dFdx(vU), dy=dFdy(vU); float det=dx.x*dy.y-dx.y*dy.x; vec3 wx=dFdx(vW), wy=dFdy(vW), T=normalize((wx*dy.y-wy*dx.y)*sign(det)), B=normalize((wy*dx.x-wx*dy.x)*sign(det)); vec2 id=floor(vU), c=fract(vU)-.5, v=vec2(dot(V,T),dot(V,B))/max(.22,-dot(V,N)), c1=c+v*.15, c2=c1+v*.15;
        float net=1.-smoothstep(.10,.34,max(length(dx),length(dy))), or, dor=0., ao=1.; vec3 n=N; vec2 q=c;
        if(PLUS(c)>.42){ dor=1.; float b=smoothstep(.445,.42,PLUS(c)); n=normalize(N+(abs(c.x)>abs(c.y)?-T*sign(c.x):-B*sign(c.y))*b*.9); }
        else if(PLUS(c1)>.42){ dor=1.; ao=.62; n=abs(c1.x)>abs(c1.y)?-T*sign(c1.x):-B*sign(c1.y); }
        else if(PLUS(c1)>.29){ q=c1; ao=.70; dor=smoothstep(.312,.302,PLUS(c1)); }
        else if(PLUS(c2)>.29){ dor=1.; ao=.48; n=abs(c2.x)>abs(c2.y)?-T*sign(c2.x):-B*sign(c2.y); }
        else { q=c2; ao=.62; float f=length(c2), a=atan(c2.y,c2.x), pet=.135+.065*cos(a*8.); dor=smoothstep(pet+.012,pet-.012,f); n=normalize(N+(T*c2.x+B*c2.y)*dor*7.*(.6+.4*cos(a*8.))); }
        vec3 m=pierre(id*.37+q*.30,1.,or); vec3 fini=vec3(0.); if(net>.01) fini=dor>.5?metal(n,V,ao,.35):poli(m,or,n,V,ao); if(net<.99) fini=mix(metal(N,V,.60,.5)*.80,fini,net); sortie(fini); }`),
    // au bout de la visite : une roue de mouvement grande comme une façade, garnie de verre éclairé par derrière
    rosace: m(`float trait(float d,float w){ float e=fwidth(d); return smoothstep(w+e,w-e,d); }
      void main(){ vec2 p=(vU-.5)*2.; float r=length(p), a=atan(p.y,p.x), P=6.2831853, t=a+1.1*r, s1=abs(fract(t*12./P)-.5)*P/12.*r, s2=abs(fract(a*24./P)-.5)*P/24.*r, i1=floor(t*12./P), i2=floor(a*24./P);
        float dent=.655+.022*smoothstep(-.25,.25,cos(a*72.)), m=max(max(trait(abs(r-.21),.016),trait(abs(r-dent),.020)),max(trait(abs(r-.955),.030),trait(abs(r-.09),.014))); if(r>.21&&r<.655) m=max(m,trait(s1,.012+.012*r)); if(r>.67&&r<.95){ m=max(m,trait(s2,.011)); m=max(m,trait(abs(r-.80),.006)); }
        float id=r<.21?.5:r<.655?fract(sin(i1*12.99)*437.5):fract(sin(i2*78.2+3.)*437.5), v=texture(marbre,p*.45+id).r; vec3 c=mix(vec3(1.10,.48,.10),mix(vec3(1.15,.70,.26),vec3(1.05,.92,.70),id),smoothstep(.1,.95,r)*.6+.4*id);
        float jour=jourEn(vW); FACE sortie(mix(c*(.30+.80*v)*(.55+.75*id)*(1.35-.5*r)*1.9*(.012+jour*smoothstep(0.,.35,jour)),metal(N,V,.5,.4),m)); }`),
  };
}
