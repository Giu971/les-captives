// La stase : une montre suspendue, figée en plein geste dans un puits de lumière. Elle force, la lumière la retient, l'onde part dans l'air et dans l'eau (Évasion). Aucune paroi, aucun trait.
import * as THREE from 'three';
import { rng, damp, smooth, ease } from './outils.js';
import { CONTOUR, habille } from './brume.js';

export const MILIEU_Y = 4.6;
// une lueur courte qui suit sa silhouette, posée derrière elle : elle la détache du noir
const HALO = 8, LUEUR = `uniform float feu; uniform vec4 forme; uniform vec3 couleur; ${CONTOUR}
  void main(){ vec2 p=(vU-.5)*${(HALO * 2).toFixed(1)}; float b=contourDoux(p,vec4(forme.x,forme.y,0.,0.)); vec2 q=abs(p)-forme.zw*.9; float c=length(max(q,0.))+min(max(q.x,q.y),0.), h=clamp(.5+(c-b)/2.4,0.,1.), d=max(0.,mix(c,b,h)-1.2*h*(1.-h));
    vec3 k=mix(couleur,vec3(1.),.35)*exp(-d*1.8)*.17+couleur*exp(-d*.6)*.050; gl_FragColor=vec4(k*feu*smoothstep(${HALO.toFixed(1)},${(HALO * .4).toFixed(1)},length(p))*(1.-voileBrume(length(vW-cameraPosition))),1.); }`;

// deux fois par cycle, la montre s'ouvre dans le vide, reste un moment suspendue, puis se referme d'un coup sec
const OUVRE = [.13, .57], OUV = { monte: 3.4, tient: 4.6, ferme: .26 };
const SEUILS = [.06, .22, .38, .52, .64, .74, .82, .89, .95], CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;
// forme : [côtés (0 : ronde), apothème, demi-largeur et demi-hauteur du bracelet]
export function stase({ graine = 1, couleur = '#ffe0b4', duree = 60, vide = false, stade = .1, forme = [6, 2.12, 1.1, 3.1] } = {}) {
  const G = new THREE.Group(), prise = new THREE.Group(), R = rng(graine + 77), Ri = rng(graine); prise.position.y = MILIEU_Y; G.add(prise); // la montre s'accroche à `prise`
  const E = { c: vide ? .3 : stade, phase: 'monte', t: 0, survol: 0, age: 9, dir: new THREE.Vector3(), x: new THREE.Vector3(), v: new THREE.Vector3(), rx: 0, vx: 0, forceCoup: 0, attente: -1, ondes: new THREE.Vector4(99, 0, 99, 0), feu: 0, braise: 1, ouv: 0, tO: -1 };
  const V = { feu: { value: 0 }, forme: { value: new THREE.Vector4(...forme) }, couleur: { value: new THREE.Color(couleur) }, lumiere: { value: 1 }, eclair: { value: 0 } };
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(HALO * 2, HALO * 2), habille(LUEUR, V, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); halo.renderOrder = -2; halo.frustumCulled = false; halo.visible = !vide; // posée par la salle, face à l'œil
  // vers où elle se jette : les premiers coups viennent vers nous
  const I = [.25, -.75, .95, -.15, -1.25, Math.PI, 1.5].map(a => ({ a: a + (Ri() - .5) * .3, y: (Ri() - .5) * .7 })); E.rang = SEUILS.filter(s => s < E.c).length; E.rangO = OUVRE.filter(s => s < E.c).length;
  function frappe(j, k = 1) { const p = I[j]; E.dir.set(Math.sin(p.a), p.y, Math.cos(p.a)).normalize(); E.forceCoup = k; E.attente = CALME ? 0 : .09; if (!CALME) { E.v.addScaledVector(E.dir, 8.5 * k); E.vx += (R() - .5) * 6 * k; } }
  return {
    recommence() { Object.assign(E, { phase: 'monte', t: 0, c: .03, rang: 0, rangO: 0, tO: -1, ouv: 0, braise: 1 }); },
    onde(k) { E.age = 0; E.forceCoup = 0; E.ondes.set(0, k, E.ondes.x, E.ondes.y); },
    groupe: G, prise, halo, valeurs: V, etat: E, vide,
    // ds : temps de la scène ; vise : 1 si on la survole ; lum : 1 pleine lumière, plus bas quand une autre est regardée
    // lib : la montre est dehors ; sa lumière suit la partition de la libération
    anime(ds, t, vise, lum, lib) {
      E.survol = damp(E.survol, vise, 5, ds); V.lumiere.value = damp(V.lumiere.value, lum, 4, ds); E.t += ds;
      if (lib) { E.tO = -1; E.ouv = Math.max(0, E.ouv - ds / .3); V.eclair.value = 0; }
      else if (!vide) {
        if (E.phase === 'monte') {
          if (E.tO < 0) E.c += ds / duree * (1 + 3 * E.survol); // ouverte, elle ne se débat plus
          if (E.tO < 0 && E.rangO < OUVRE.length && E.c >= OUVRE[E.rangO]) { E.tO = 0; E.rangO++; }
          if (E.rang < SEUILS.length && E.c >= SEUILS[E.rang]) { frappe(E.rang < I.length ? E.rang : (R() * 5 | 0), .7 + .35 * E.c); E.rang++; }
          if (E.c >= 1) { E.phase = 'dernier'; E.t = 0; frappe(0, 1.3); }
        } else if (E.phase === 'dernier') { if (E.t > .09) V.eclair.value = Math.exp(-(E.t - .09) * 4.5) * (CALME ? .3 : 1); if (E.t > 1) { E.phase = 'eteint'; E.t = 0; V.eclair.value = 0; } }
        else if (E.phase === 'eteint') { if (E.t > .8) { E.phase = 'rallume'; E.t = 0; } }
        else if (E.t > 3) { E.phase = 'monte'; E.c = 0; E.rang = E.rangO = 0; }
        if (E.tO >= 0) {
          E.tO += ds; const f = CALME ? 2.4 : OUV.ferme, x = (E.tO - OUV.monte - OUV.tient) / f; E.ouv = x < 0 ? ease.io(Math.min(1, E.tO / OUV.monte)) : x < 1 ? 1 - x * x * (CALME ? 3 - 2 * x : x) : 0;
          if (x >= 1) { E.tO = -1; if (!CALME) { E.vx += 3; E.age = 0; E.forceCoup = .8; E.ondes.set(0, .8, E.ondes.x, E.ondes.y); } }
        }
        if (E.attente >= 0) { E.attente -= ds; if (E.attente < 0) { E.age = 0; E.ondes.set(0, E.forceCoup, E.ondes.x, E.ondes.y); } }
      }
      // au dernier coup la lumière éclate, faiblit un instant, puis se referme sur elle
      const braise = E.phase === 'eteint' ? .35 : E.phase === 'rallume' ? .35 + .65 * smooth(0, 2.6, E.t) : 1; E.braise = braise < E.braise ? damp(E.braise, braise, 7, ds) : braise;
      E.feu = V.lumiere.value * E.braise * ((vide ? .62 : .92 + .16 * E.c) * (1 + .22 * E.survol) + .45 * E.forceCoup * Math.exp(-E.age * 4) + 2.2 * V.eclair.value) * (lib ? lib.lumiere : 1); V.feu.value = E.feu * (lib ? 1 - lib.pose : 1);
      E.ondes.x += ds; E.ondes.z += ds; E.age += ds;
      // ressorts : elle est ramenée au centre, comme dans un liquide épais
      for (let k = 0, n = Math.max(1, Math.ceil(ds / .008)), h = ds / n; k < n; k++) { E.v.addScaledVector(E.x, -210 * h).multiplyScalar(Math.exp(-13 * h)); E.x.addScaledVector(E.v, h); E.vx = (E.vx - 130 * E.rx * h) * Math.exp(-9 * h); E.rx += E.vx * h; }
      prise.position.set(E.x.x, MILIEU_Y + E.x.y, E.x.z); prise.rotation.z = E.rx * .5; prise.rotation.x = E.rx * .35; return V.eclair.value;
    },
  };
}
