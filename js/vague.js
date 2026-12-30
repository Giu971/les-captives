// La vague : quand on change une matière, un trait de lumière balaie la montre. Devant lui l'ancienne, derrière lui la nouvelle.
// Chaque vague (métal, pierres, aiguilles) a son front ; une montre a les trois, et rien ne déborde sur sa voisine.
import * as THREE from 'three';
import { clamp } from './outils.js';

const PENTE = 24 * Math.PI / 180, LOIN = 99; // elle monte du bas à gauche vers le haut à droite

// vers : du monde vers la montre ; portee : demi-longueur balayée ; duree : en secondes
export function vague(vers, portee, duree) {
  const onde = { value: new THREE.Vector4(Math.sin(PENTE), Math.cos(PENTE), LOIN, 0) }, suivis = [];
  const W = {
    uniforms: { versMontre: vers, onde }, id: null, avant: null, suite: null, k: 1,
    // f(id) : écrit la nouvelle valeur ; recule() : la nouvelle devient l'ancienne
    suit(s) { suivis.push(s); return s; },
    // sans vague : au chargement, ou quand on ne veut pas de mouvement
    pose(id) { W.id = W.avant = id; W.k = 1; W.suite = null; onde.value.z = LOIN; for (const s of suivis) { s.ecrit(id); s.recule(); } },
    lance(id) { if (W.k < 1) { W.suite = id; return; } if (id === W.id) return; for (const s of suivis) { s.recule(); s.ecrit(id); } W.avant = W.id; W.id = id; W.k = 0; onde.value.z = -portee; },
    // un choix de plus pendant qu'elle passe : elle se dépêche, puis repart avec le dernier
    anime(ds) { if (W.k >= 1) return false; W.k = Math.min(1, W.k + ds / duree * (W.suite ? 2.6 : 1)); if (W.k < 1) { onde.value.z = portee * (2 * (W.k + .12 * Math.sin(Math.PI * W.k) * (W.k - .5)) - 1); return true; } onde.value.z = LOIN; const s = W.suite; W.suite = null; if (s) W.lance(s); return true; },
    get voulu() { return W.suite ?? W.id; }, get part() { return clamp(W.k); },
  };
  return W;
}

// une matière à deux états. etat(id) -> { col, rough, metal, clear, env } ; les reflets sont dosés ici, `envMapIntensity` ne sert plus qu'à l'éclairage du lieu
export function ondule(m, W, etat) {
  const u = { colA: { value: new THREE.Color() }, colB: { value: new THREE.Color() }, regA: { value: new THREE.Vector4() }, regB: { value: new THREE.Vector4() }, ...W.uniforms };
  m.envMapIntensity = 1; m.color.set('#fff'); m.metalness = 1;
  W.suit({ ecrit(id) { const e = etat(id); u.colB.value.set(e.col); if (e.teinte) u.colB.value.multiply(e.teinte); u.regB.value.set(e.rough, e.metal ?? 1, e.clear ?? 0, e.env ?? 1); }, recule() { u.colA.value.copy(u.colB.value); u.regA.value.copy(u.regB.value); } });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'uniform mat4 versMontre; varying vec3 vOnde;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vOnde=(versMontre*modelMatrix*q).xyz; }`);
    s.fragmentShader = 'uniform vec4 onde,regA,regB; uniform vec3 colA,colB; varying vec3 vOnde; float neuf, choc;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float q=onde.z-dot(vOnde.xy,onde.xy)+.035*sin(vOnde.x*7.+vOnde.z*5.); neuf=smoothstep(-.02,.02,q); choc=exp(-abs(q)*26.)*3.4+exp(-max(q,0.)*3.6)*step(0.,q)*.32; diffuseColor.rgb=mix(colA,colB,neuf); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(regA.x,regB.x,neuf);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=mix(regA.y,regB.y,neuf);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.,.90,.72)*choc;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      #ifdef USE_CLEARCOAT
        material.clearcoat=mix(regA.z,regB.z,neuf);
      #endif`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { float e=mix(regA.w,regB.w,neuf); radiance*=e; iblIrradiance*=e;
      #ifdef USE_CLEARCOAT
        clearcoatRadiance*=e;
      #endif
      }`);
  };
  return m;
}

// pour les pierres : chacune bascule d'un seul coup, un peu plus tôt ou un peu plus tard que sa voisine
export const VAGUE_PIERRE = {
  uniforms: 'uniform mat4 versMontre; uniform vec4 onde; flat varying float neuf,choc,grainP;',
  sommet: `{ vec3 l=(versMontre*vec4(m[3].xyz,1.)).xyz; grainP=fract(sin(dot(l.xy,vec2(12.9898,78.233))+l.z*37.7)*43758.5453); float q=onde.z-dot(l.xy,onde.xy)-grainP*.34; neuf=smoothstep(0.,.06,q); choc=exp(-pow((q-.04)/.13,2.)); }`,
};
