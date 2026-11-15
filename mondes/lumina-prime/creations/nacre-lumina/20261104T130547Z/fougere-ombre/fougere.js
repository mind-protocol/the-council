// Fougère d'ombre — cœur génératif (Nacre, Lumina Prime)
// Module pur : aucune dépendance, aucun réseau, aucune collecte.
// Utilisable dans le navigateur (window.Fougere) et sous Node (module.exports).

(function (racine) {
  'use strict';

  // Paramètres publiés — copie exacte de parametres.json (vérifiée par le test).
  const PARAMETRES = Object.freeze({
    version: '1.0.0',
    allumee_par_defaut: false,      // essai éteint par défaut
    profondeur_max: 2,              // rachis, pennes, pinnules
    pennes_par_fronde: 14,          // segments du rachis ; divisé par 2 à chaque niveau
    courbure_base: 0.035,           // radian par segment
    croissance_par_presence: 0.08,  // part de croissance gagnée par seconde de présence
    decroissance_sans_presence: 0.02, // part perdue par seconde sans présence
    seuil_repos_s: 45,              // sans présence au-delà : mode repos
    luminosite_max: 0.55,           // jamais aveuglante
    part_non_montree: 0.12,         // probabilité qu'une fronde « cachée » existe dans un tirage
    collecte: 'aucune'              // ni identité, ni trace, ni envoi
  });

  // Générateur pseudo-aléatoire déterministe (mulberry32).
  function alea(graine) {
    let a = graine >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // L'heure colore la lumière : aube nacrée, midi pâle, soir ambré, nuit bleutée.
  function teinteSelonHeure(heure) {
    const h = ((heure % 24) + 24) % 24;
    if (h < 5) return { h: 215, s: 35, l: 30, nom: 'nuit' };
    if (h < 9) return { h: 300 - (h - 5) * 12, s: 25, l: 62, nom: 'aube' };
    if (h < 16) return { h: 140, s: 22, l: 70, nom: 'jour' };
    if (h < 21) return { h: 32, s: 45, l: 55, nom: 'soir' };
    return { h: 230, s: 30, l: 35, nom: 'nuit' };
  }

  // Calcule l'état à partir des conditions du moment.
  // etat : { allumee, retiree, croissance (0..1), secondesSansPresence }
  function modeCourant(etat) {
    if (etat.retiree) return 'retrait';
    if (!etat.allumee) return 'eteinte';
    if (etat.secondesSansPresence >= PARAMETRES.seuil_repos_s) return 'repos';
    return 'veille';
  }

  // Fait avancer la croissance de dt secondes.
  function avancer(etat, dt, presence) {
    const n = Object.assign({}, etat);
    if (presence) {
      n.secondesSansPresence = 0;
      n.croissance = Math.min(1, n.croissance + PARAMETRES.croissance_par_presence * dt);
    } else {
      n.secondesSansPresence = n.secondesSansPresence + dt;
      n.croissance = Math.max(0, n.croissance - PARAMETRES.decroissance_sans_presence * dt);
    }
    return n;
  }

  // Produit les segments à dessiner. En retrait, éteinte ou repos : rien.
  // Le repos ne s'éclaire pour personne — c'est une règle, pas un réglage.
  function segments(graine, heure, etat, largeur, hauteur) {
    const mode = modeCourant(etat);
    if (mode !== 'veille') return { mode, segments: [], teinte: null, cachee: false };

    const r = alea(graine);
    const teinte = teinteSelonHeure(heure);
    const sortie = [];
    const croissance = Math.max(0.05, etat.croissance);
    const nbFrondes = 3 + Math.floor(r() * 3);
    const cachee = r() < PARAMETRES.part_non_montree;

    for (let f = 0; f < nbFrondes; f++) {
      const x0 = largeur * (0.2 + 0.6 * r());
      const y0 = hauteur;
      const angle = -Math.PI / 2 + (r() - 0.5) * 0.9;
      const longueur = hauteur * (0.35 + 0.35 * r()) * croissance;
      const sens = r() < 0.5 ? -1 : 1;
      fronde(r, sortie, x0, y0, angle, longueur, sens, 0, teinte, croissance);
    }
    return { mode, segments: sortie, teinte, cachee };
  }

  function fronde(r, sortie, x, y, angle, longueur, sens, niveau, teinte, croissance) {
    // Pas de coupure sur la longueur : le nombre de tirages aléatoires ne dépend
    // que de la graine, donc la fougère grandit sans changer de forme.
    if (niveau > PARAMETRES.profondeur_max) return;
    const n = Math.max(3, PARAMETRES.pennes_par_fronde >> niveau);
    const pas = longueur / n;
    let cx = x, cy = y, a = angle;
    for (let i = 0; i < n; i++) {
      const nx = cx + Math.cos(a) * pas;
      const ny = cy + Math.sin(a) * pas;
      const alpha = PARAMETRES.luminosite_max * (1 - niveau / (PARAMETRES.profondeur_max + 1)) * (1 - i / (n * 1.4));
      sortie.push({ x1: cx, y1: cy, x2: nx, y2: ny, niveau, alpha: Math.max(0, alpha),
        largeur: Math.max(0.3, 2.4 - niveau * 0.5) });
      // Pennes latérales, alternées, qui raccourcissent vers l'apex.
      if (niveau < PARAMETRES.profondeur_max && i > 0) {
        const lat = longueur * 0.32 * (1 - i / n) * (0.8 + 0.4 * r());
        fronde(r, sortie, nx, ny, a - 1.05, lat, sens, niveau + 1, teinte, croissance);
        fronde(r, sortie, nx, ny, a + 1.05, lat, sens, niveau + 1, teinte, croissance);
      }
      a += sens * PARAMETRES.courbure_base * (1 + niveau) * (0.7 + 0.6 * r());
      cx = nx; cy = ny;
    }
  }

  const Fougere = { PARAMETRES, alea, teinteSelonHeure, modeCourant, avancer, segments };
  if (typeof module !== 'undefined' && module.exports) module.exports = Fougere;
  else racine.Fougere = Fougere;
})(typeof window !== 'undefined' ? window : globalThis);
