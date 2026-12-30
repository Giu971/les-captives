// Les noms des pièces autour de la vue éclatée : deux rangées parallèles à l'axe de la montre, de part et d'autre, reliées par un trait fin.
import * as THREE from 'three';
import { smooth, clamp } from './outils.js';

const NS = 'http://www.w3.org/2000/svg', V = new THREE.Vector3();
export const MARGE = { x: 12 }; // le bord à respecter : plus large quand l'encoche d'un téléphone couché mange un côté
export function noms(liste, hote, choisi = () => {}) {
  const svg = document.createElementNS(NS, 'svg'); hote.append(svg);
  const L = liste.map((l, i) => { const t = document.createElement('button'), p = document.createElementNS(NS, 'path'); t.type = 'button'; t.textContent = l.nom; t.addEventListener('click', e => choisi(l.cle, e)); t.addEventListener('pointerenter', () => p.classList.add('vif')); t.addEventListener('pointerleave', () => p.classList.remove('vif')); hote.append(t); svg.append(p); return { ...l, t, p, cote: i % 2 ? 1 : -1 }; });
  const mesure = () => L.forEach(l => { l.w = l.t.offsetWidth; l.h = l.t.offsetHeight; }); mesure(); document.fonts?.ready.then(mesure); addEventListener('resize', mesure);
  let cache = true; hote.inert = true;
  return { liste: L, maj(groupe, cam, force) {
    const e = groupe.matrixWorld.elements, vz = V.set(e[8], e[9], e[10]).transformDirection(cam.matrixWorldInverse).z, f = force * smooth(.35, .62, Math.sqrt(1 - Math.min(1, vz * vz)));
    if (f < .01) { if (!cache) { hote.style.opacity = 0; hote.inert = true; cache = true; } return; } if (cache || hote.inert !== f < .5) hote.inert = f < .5; cache = false; hote.style.opacity = f;
    const W = innerWidth, H = innerHeight, plat = document.body.classList.contains('couche'), bas = plat ? 66 : W > 760 ? 84 : 128, k = H / 2 / Math.tan(cam.fov * Math.PI / 360);
    const P = (x, y, z) => { V.set(x, y, z).applyMatrix4(groupe.matrixWorld).applyMatrix4(cam.matrixWorldInverse); const d = -V.z; return [W / 2 + V.x * k / d, H / 2 - V.y * k / d, k / d]; };
    const a = P(0, 0, -1), b = P(0, 0, 8), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let p = [-u[1], u[0]]; if (Math.abs(p[1]) > .5 ? p[1] > 0 : p[0] < 0) p = [-p[0], -p[1]];
    for (const c of [-1, 1]) {
      const R = L.filter(q => q.cote === c);
      for (const q of R) {
        const z = q.piece.position.z + q.z, C = P(q.x, q.y, z), A = P(0, 0, z), D = Math.max(Math.min(q.loin * C[2], H * .4), (q.r + Math.hypot(q.x, q.y)) * C[2] * .6 + 40); q.ancre = [C[0] + p[0] * c * q.r * C[2], C[1] + p[1] * c * q.r * C[2]];
        const s = (C[0] - A[0]) * u[0] + (C[1] - A[1]) * u[1]; q.rang = [A[0] + p[0] * c * D + u[0] * s, A[1] + p[1] * c * D + u[1] * s]; q.s0 = q.s = q.rang[0] * u[0] + q.rang[1] * u[1];
        q.la = C[0] > -20 && C[0] < W + 20 && C[1] > -20 && C[1] < H + 20; // pièce hors de l'image : on ne la nomme pas
      }
      const N = R.filter(q => q.la).sort((m, n) => m.s - n.s), couche = Math.abs(u[0]) > .35, rangs = couche && N.reduce((t, q) => t + q.w + 16, 2 * MARGE.x - 16) > W ? 2 : 1; // trop de noms pour une ligne : ils se posent sur deux
      for (let k = 0; k < 24; k++) { for (let i = rangs; i < N.length; i++) { const m = N[i - rangs], n = N[i], e = (couche ? ((m.w + n.w) / 2 + 16) / Math.abs(u[0]) : ((m.h + n.h) / 2 + 4) / Math.abs(u[1])) - (n.s - m.s); if (e > 0) { m.s -= e / 2; n.s += e / 2; } }
        if (couche) for (const q of N) { const b = p[0] * c * q.w / 2, x = q.rang[0] + u[0] * (q.s - q.s0) + b; q.s += (clamp(x, MARGE.x + q.w / 2, W - MARGE.x - q.w / 2) - x) / u[0]; } } // aucun ne sort de l'image
      for (const q of R) { q.t.style.visibility = q.p.style.visibility = q.la ? '' : 'hidden'; }
      for (const [i, q] of N.entries()) {
        const x = q.rang[0] + u[0] * (q.s - q.s0), y = q.rang[1] + u[1] * (q.s - q.s0), X = clamp(x - q.w / 2 + p[0] * c * q.w / 2, MARGE.x, W - q.w - MARGE.x), haut = plat ? 62 : document.body.classList.contains('etroit') ? 68 : 80 - 72 * smooth(400, 490, X), Y = (plat && rangs > 1 ? (c * p[1] < 0 ? haut : H - q.h - bas) : clamp(y - q.h / 2 + p[1] * c * q.h / 2, haut, H - q.h - bas)) - (rangs > 1 && i % 2 ? c * Math.sign(p[1] || 1) * (q.h + 2) : 0); // en haut à gauche, la place est prise par les boutons, de Nuit à Duel
        q.t.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
        const lx = clamp(x, X, X + q.w), ly = clamp(y, Y, Y + q.h), dx = lx - q.ancre[0], dy = ly - q.ancre[1], dl = Math.hypot(dx, dy) || 1, r = Math.max(0, dl - 5) / dl;
        q.p.setAttribute('d', `M${q.ancre[0].toFixed(1)} ${q.ancre[1].toFixed(1)}L${(q.ancre[0] + dx * r).toFixed(1)} ${(q.ancre[1] + dy * r).toFixed(1)}`);
      }
    }
  } };
}
