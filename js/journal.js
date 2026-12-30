// Le journal de bord : chargé seulement avec ?mesure à l'adresse. Il affiche la vitesse, note ce qui se passe au démarrage et toute erreur,
// et le répète au serveur local du Mac (des lignes « HEAD /?journal=… » dans ses messages) : ainsi on sait ce qui bloque sur un vrai téléphone.
const chezNous = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])|\.local$/.test(location.hostname); // une fois en ligne, rien ne part
const o = document.createElement('p'), lignes = []; o.id = 'mesure'; document.body.append(o);
let essai = 1, vitesse = '', fautes = 0, vues = 0; try { essai = +(sessionStorage.getItem('captives.essai') ?? 0) + 1; sessionStorage.setItem('captives.essai', essai); } catch { /* tant pis */ }
const montre = () => { o.textContent = [vitesse, ...(vues < 2 || fautes ? lignes.slice(-6) : [])].filter(Boolean).join('\n'); };
const note = m => { const l = `${(performance.now() / 1000).toFixed(1)} s  ${m}`; lignes.push(l); montre(); if (chezNous) fetch('/?journal=' + encodeURIComponent(`[${essai}] ${l}`.slice(0, 900)), { method: 'HEAD', cache: 'no-store', keepalive: true }).catch(() => {}); };
const faute = m => { if (++fautes < 12) note('ERREUR ' + m); }, dit = x => x instanceof Error ? `${x.message} ${(x.stack ?? '').split('\n').slice(0, 3).join(' < ')}` : String(x);
addEventListener('error', e => faute(dit(e.error ?? e.message))); addEventListener('unhandledrejection', e => faute('promesse : ' + dit(e.reason)));
for (const q of ['error', 'warn']) { const vrai = console[q]; console[q] = (...a) => { vrai.apply(console, a); (q === 'error' ? faute : note)(q + ' : ' + a.map(dit).join(' ')); }; }
addEventListener('webglcontextlost', () => faute('la 3D a été coupée par l’appareil'), true); addEventListener('pagehide', () => note('page quittée')); document.addEventListener('visibilitychange', () => note(document.hidden ? 'page cachée' : 'page visible'));
note(`essai ${essai}, ${(navigator.userAgent.match(/OS [\d_]+|Mac OS X [\d_]+|Android [\d.]+/) ?? ['?'])[0]} ${(navigator.userAgent.match(/Version\/[\d.]+|Chrome\/\d+/) ?? [''])[0]}, page ${innerWidth} × ${innerHeight}, écran ${screen.width} × ${screen.height} à ${devicePixelRatio}`);

// la vitesse de calcul de l'appareil : la même petite boucle partout. Safari calcule bien plus lentement sur une adresse http:// du réseau que sur une adresse sûre (https:// ou localhost)
{ const t = performance.now(); let a = 0; for (let i = 0; i < 3e6; i++) a = (a * 1.0000001 + Math.sqrt(i ^ 7)) % 1e6; note(`calcul ${Math.round(performance.now() - t)} ms, adresse sûre ${isSecureContext ? 'oui' : 'non'}${a < 0 ? ' ' : ''}`); }

// ce que voit l'œil : la clarté moyenne de l'image, lue juste après son dessin. Zéro : l'écran est noir
const mini = document.createElement('canvas'), x = mini.getContext('2d', { willReadFrequently: true }); mini.width = mini.height = 16;
const clarte = toile => { try { x.fillStyle = '#000'; x.fillRect(0, 0, 16, 16); x.drawImage(toile, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return (s / 768 / 255 * 100).toFixed(1) + ' %'; } catch (e) { return dit(e); } };
let k = 0, pire = 0, t0 = performance.now(), avant = t0, relais = 0, prochain = 0;

// où l'on se trouve, en clair : « voyage Santos, coeur, nuit »
const ou = () => {
  const c = window.captives, nom = q => q?.fiche?.nom ?? 'cellule vide', plan = V => V.p < .5 ? 'montre entière' : V.plans[V.proche]?.id ?? '?', tient = M => c.S.cages.find(q => q.M === M); if (!c) return '?';
  const la = c.E.ouvert ? 'fiche' : c.lieu === 'passage' ? 'passage' : c.lieu === 'salle' ? (Math.abs(c.S.p - Math.round(c.S.p)) > .12 ? 'entre deux salles' : 'salle ' + nom(c.S.cages[Math.max(0, Math.round(c.S.p))]))
    : c.D.actif ? `duel ${c.D.camps.map(q => nom(q.cage)).join(' contre ')}, ${plan(c.D.V)}` : `voyage ${nom(tient(c.X.M))}, ${plan(c.X.V)}`;
  return la + (c.A.ouvert ? ', atelier' : '') + (c.N.voulue ? ', nuit' : '') + (c.temps.cible ? '' : ', figé');
};
// le relevé continu : une ligne par endroit, ou toutes les cinq secondes si l'on y reste. « calcul » est le temps que prend le code ; si l'image ralentit alors qu'il est court, c'est la carte graphique qui peine
const T = new Map(); let L = null, lignesVitesse = 0;
const ferme = t => { if (!L || L.n < 20) return; const d = t - L.t0, i = Math.round(L.n * 1000 / d), c = (L.calcul / L.n).toFixed(1); const b = T.get(L.la) ?? { d: 0, n: 0, calcul: 0, min: 999 }; b.d += d; b.n += L.n; b.calcul += L.calcul; b.min = Math.min(b.min, i); T.set(L.la, b); if (lignesVitesse++ < 400) note(`${L.la} : ${i} images par seconde, la plus lente ${Math.round(L.pire)} ms, calcul ${c} ms, finesse ${Math.round(L.f * 100)} %`); };
const suit = (t, ms, img, ecart) => { const la = ou(); if (L && (la !== L.la || t - L.t0 > 5000)) { ferme(L.fin); L = null; } L ??= { la, t0: t - ecart, n: 0, pire: 0, calcul: 0, fin: t, f: 1 }; L.n++; L.fin = t; L.pire = Math.max(L.pire, ecart); L.calcul += performance.now() - ms; L.f = img.finesse; };
// en partant : le bilan, de l'endroit le plus lent au plus rapide
const bilan = () => { if (L) ferme(L.fin); L = null; const l = [...T].filter(([, b]) => b.d > 1500).map(([la, b]) => [la, b.n * 1000 / b.d, b]).sort((a, b) => a[1] - b[1]); l.slice(0, 12).forEach(([la, i, b]) => note(`BILAN ${la} : ${Math.round(i)} images par seconde sur ${Math.round(b.d / 1000)} s, au pire ${b.min}, calcul ${(b.calcul / b.n).toFixed(1)} ms`)); T.clear(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) bilan(); });
// l'essai à vide : quand tout ralentit, on ne dessine plus rien pendant une demi-seconde. Si les images n'arrivent pas plus vite, ce n'est pas le site qui est lourd, c'est l'appareil qui se bride (chaleur, économie d'énergie)
let vide = null, prochainVide = 0, lent = 0;
export const journal = {
  repos(ms) {
    const t = performance.now(); if (vide) { vide.n++; if (t - vide.t0 < 600) return true; note(`ESSAI À VIDE : ${Math.round((vide.n - 1) * 1000 / (t - vide.t0))} images par seconde sans rien dessiner`); vide = null; prochainVide = t + 20000; avant = t; L = null; k = pire = 0; t0 = t; return false; }
    if (vues < 3 || t < prochainVide || lent < 90) return false; lent = 0; vide = { t0: t, n: 0 }; return true;
  },
  note, lignes,
  // le moteur est prêt : ce que la carte graphique sait faire
  moteur(r) { const g = r.getContext(), i = g.getExtension('WEBGL_debug_renderer_info'); note(`moteur ${i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : '?'}, textures ${g.getParameter(g.MAX_TEXTURE_SIZE)}, échantillons ${g.getParameter(g.MAX_SAMPLES)}, demi-flottants ${!!g.getExtension('EXT_color_buffer_half_float') || !!g.getExtension('EXT_color_buffer_float')}`); },
  image(n, img, r, ms) {
    const t = performance.now(); vues = n; if (n <= 2) { const e = r.getContext().getError(); note(`image ${n}, clarté ${clarte(r.domElement)}${e ? ', erreur 3D ' + e : ''}`); t0 = avant = t; k = pire = 0; return; }
    lent = t - avant > 25 && t - avant < 200 ? lent + 1 : Math.max(0, lent - 2);
    if (t - avant < 1500) suit(t, ms, img, t - avant); else L = null; // au-delà, la page dormait
    k++; pire = Math.max(pire, t - avant); avant = t; if (t - t0 < 1000) return;
    vitesse = `${Math.round(k * 1000 / (t - t0))} images par seconde\nla plus lente ${Math.round(pire)} ms, finesse ${Math.round(img.finesse * 100)} %`; k = pire = 0; t0 = t; montre();
    if (t > prochain && relais < 4) { relais++; prochain = t + 2000; // relire l'image coûte cher : seulement au démarrage
      const e = r.getContext().getError(); note(`${vitesse.replace('\n', ', ')}, clarté ${clarte(r.domElement)}, ${r.info.programs?.length} matières, toile « ${r.domElement.className} »${e ? ', erreur 3D ' + e : ''}`); }
  },
};
