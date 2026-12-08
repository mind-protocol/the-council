// Les zones de combat : des groupes de quartiers où les deux camps sont au contact ou à vue l'un de l'autre.
// Calculées par script, à partir de la place des pions — pas par l'arbitre, qui peut ensuite les retoucher.
//
//   node outils/zones.mjs                    les zones vraies (ARBITRE SEUL) → etat/zones.json
//   node outils/zones.mjs --camp noirs       les zones telles que ce camp peut les connaître, d'après SA vue
//                                            (ses troupes, ses observations) → etat/zones-noirs.json
//   --contact    ne compter que les quartiers où les deux camps sont ENSEMBLE (pas ceux qui se font face) : des zones plus petites
//   Les batailles sont lues dans etat/batailles.json (celles du camp seulement avec --camp).
//   --essai      n'écrit rien          --racine <dossier>   une autre copie du projet
//
// La règle :
//   1. un quartier est CHAUD si les deux camps y ont des troupes, ou s'il porte un combat engagé ;
//   2. deux quartiers voisins tenus chacun par un camp différent sont chauds tous les deux (ils se voient) ;
//   3. deux quartiers chauds voisins sont du même combat s'ils S'OPPOSENT (un camp d'un côté, l'autre en face) :
//      deux quartiers voisins tenus par le même camp seul ne lient pas deux combats — c'est là qu'on coupe ;
//   4. le DONJON (tout quartier « chateau ») est une zone à lui seul dès qu'il est chaud : son siège ne se
//      mêle pas aux combats de rue ;
//   5. une BATAILLE n'est jamais coupée : tous les quartiers où elle a des troupes vont dans la même zone,
//      quitte à réunir deux zones ou à rattacher le Donjon (la bataille qui l'assaille) ;
//   6. les quartiers voisins qui portent des troupes (soutiens, réserves) rejoignent la zone la plus grosse
//      qui les touche ; un quartier n'est que dans une zone ;
//   7. tout le reste est calme : rien à arbitrer, le moteur y suffit.
// Les dragons en vol, les personnes, le trésor et les réseaux ne font pas une zone à eux seuls.
// Une zone garde son identifiant d'un tour à l'autre tant qu'elle recouvre en majorité les mêmes quartiers.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SANS_POIDS = new Set(['dragon', 'dragon-enchaine', 'personne', 'tresor', 'reseau']);
const HORS_JEU = /rendu|d[ée]truit|abattu|mort|absent|hors jeu/i;

/**
 * pions : [{ id, camp, secteur, type, effectif?, nefs?, engins?, nom? }] (déjà filtrés : en jeu, avec un secteur)
 * carte : donnees/secteurs.json ; combats : les clés de verite.combats (facultatif) ; avant : les zones du tour d'avant
 * batailles : [{ id, camp, membres:[pions] }] — aucune n'est coupée entre deux zones
 */
export function calculerZones(pions, carte, { combats = [], avant = [], aVue = true, batailles = [] } = {}) {
  const voisins = new Map(carte.secteurs.map((s) => [s.id, new Set()]));
  for (const l of carte.liens) { voisins.get(l.de)?.add(l.vers); voisins.get(l.vers)?.add(l.de); }
  const fiche = new Map(carte.secteurs.map((s) => [s.id, s]));
  const nom = (id) => fiche.get(id)?.nom || id, chateau = (id) => fiche.get(id)?.nature === 'chateau';
  const la = new Map();      // secteur → pions qui pèsent
  for (const p of pions) if (p.secteur && p.camp && !SANS_POIDS.has(p.type)) la.set(p.secteur, [...(la.get(p.secteur) || []), p]);
  const camps = (s) => new Set((la.get(s) || []).map((p) => p.camp));
  const opposes = (u, v) => { const a = camps(u), b = camps(v); return [...a].some((c) => [...b].some((d) => d !== c)); };
  const chauds = new Set();
  for (const [s] of la) {
    if (camps(s).size > 1) chauds.add(s);
    if (aVue) for (const v of voisins.get(s) || []) if (la.has(v) && opposes(s, v)) { chauds.add(s); chauds.add(v); }
  }
  for (const cle of combats) for (const s of carte.secteurs) if (String(cle).split(/[|>:,\s]+/).includes(s.id) && la.has(s.id)) chauds.add(s.id);
  // les combats : des quartiers chauds voisins qui s'opposent ; le Donjon ne se lie à rien par voisinage
  const vus = new Set();
  let zones = [];
  for (const s of chauds) {
    if (vus.has(s)) continue;
    const g = [], file = [s];
    vus.add(s);
    while (file.length) {
      const u = file.shift(); g.push(u);
      if (chateau(u)) continue;
      for (const v of voisins.get(u) || []) if (chauds.has(v) && !vus.has(v) && !chateau(v) && opposes(u, v)) { vus.add(v); file.push(v); }
    }
    zones.push({ coeur: g, secteurs: [...g] });
  }
  const poids = (secteurs) => secteurs.reduce((n, s) => n + (la.get(s) || []).reduce((m, p) => m + (p.effectif || (p.nefs || 0) * 30 || (p.engins || 0) * 10 || 20), 0), 0);
  // une bataille n'est jamais coupée : ses quartiers vont tous dans la zone qu'elle touche, et réunissent celles qu'elle chevauche
  const ou = new Map(pions.map((p) => [p.id, p.secteur]));
  const lieux = batailles.map((b) => ({ id: b.id, secteurs: [...new Set((b.membres || []).map((m) => ou.get(m)).filter((s) => s && la.has(s)))] })).filter((b) => b.secteurs.length);
  const souder = () => {
    let bouge = true;
    while (bouge) {
      bouge = false;
      for (const b of lieux) {
        const touchees = zones.filter((z) => b.secteurs.some((s) => z.secteurs.includes(s)));
        if (!touchees.length) continue;
        const [z, ...autres] = touchees.sort((x, y) => poids(y.secteurs) - poids(x.secteurs));
        for (const o of autres) { z.coeur.push(...o.coeur); z.secteurs.push(...o.secteurs.filter((s) => !z.secteurs.includes(s))); zones = zones.filter((q) => q !== o); bouge = true; }
        for (const s of b.secteurs) if (!z.secteurs.includes(s)) { z.secteurs.push(s); bouge = true; }
      }
    }
  };
  souder();
  zones.sort((a, b) => poids(b.secteurs) - poids(a.secteurs));
  // les soutiens : les quartiers voisins qui portent des troupes, donnés à la plus grosse zone qui les touche (jamais par-dessus le mur du Donjon)
  const pris = new Set(zones.flatMap((z) => z.secteurs));
  for (const z of zones) for (const s of z.coeur) if (!chateau(s)) for (const v of voisins.get(s) || []) if (la.has(v) && !pris.has(v) && !chateau(v)) { pris.add(v); z.secteurs.push(v); }
  souder();
  zones.sort((a, b) => poids(b.secteurs) - poids(a.secteurs));
  // l'identité : la même qu'au tour d'avant si la zone recouvre en majorité les mêmes quartiers
  const libres = new Set(avant.map((z) => z.id)), utilises = new Set();
  const res = zones.map((z) => {
    const ancien = avant.filter((a) => libres.has(a.id)).map((a) => ({ a, commun: a.secteurs.filter((s) => z.secteurs.includes(s)).length })).sort((x, y) => y.commun - x.commun)[0];
    const tete = [...z.coeur].sort((a, b) => poids([b]) - poids([a]))[0];
    let id = ancien && ancien.commun * 2 >= Math.min(ancien.a.secteurs.length, z.secteurs.length) && ancien.commun > 0 ? ancien.a.id : `zone-${tete}`;
    if (ancien && id === ancien.a.id) libres.delete(id);
    while (utilises.has(id)) id += '-b';
    utilises.add(id);
    const dedans = pions.filter((p) => z.secteurs.includes(p.secteur));
    const par = (c) => dedans.filter((p) => p.camp === c);
    return {
      id, nom: ancien && id === ancien.a.id ? ancien.a.nom : nom(tete), secteurs: z.secteurs, coeur: z.coeur,
      batailles: lieux.filter((b) => b.secteurs.some((s) => z.secteurs.includes(s))).map((b) => b.id),
      camps: Object.fromEntries(['noirs', 'verts'].map((c) => [c, { pions: par(c).map((p) => p.id), hommes: par(c).reduce((n, p) => n + (p.effectif || 0), 0) }])),
    };
  });
  const dansZone = new Set(zones.flatMap((z) => z.secteurs));
  const calmes = [...la.keys()].filter((s) => !dansZone.has(s));
  return { zones: res, calme: { secteurs: calmes, pions: pions.filter((p) => calmes.includes(p.secteur)).map((p) => p.id) } };
}

// Les pions qui comptent, d'après la vue d'un camp seulement : ses forces, et les observations qui ont encore un lieu
// et ne sont pas des rumeurs. Rien de ce que le camp ignore n'y entre.
export function pionsDeLaVue(vue, camp) {
  const adv = camp === 'noirs' ? 'verts' : 'noirs';
  return [
    ...(vue.forces || []).filter((f) => f.secteur && !HORS_JEU.test(`${f.etat || ''} ${f.posture || ''}`)).map((f) => ({ ...f, camp })),
    ...(vue.observations || []).filter((o) => o.secteur && o.certitude !== 'rumeur' && o.genre !== 'personne' && o.genre !== 'lieu' && o.genre !== 'dragon')
      .map((o) => ({ id: o.pion || o.id, camp: adv, secteur: o.secteur, type: o.pion_type || o.genre, effectif: Number(/(\d[\d ]*) hommes/.exec(o.estimation || '')?.[1]?.replace(/ /g, '')) || 0 })),
  ];
}
// Les pions qui comptent, d'après la vérité (ARBITRE SEUL).
export const pionsDeLaVerite = (v) => (v.pions || []).filter((p) => p.secteur && p.camp && !p.a_bord_de && !HORS_JEU.test(`${p.etat || ''} ${p.posture || ''}`));

// ------------------------------------------------------------------ en ligne de commande
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : null; };
  const racine = path.resolve(opt('racine') || process.env.WARGAME_RACINE || ICI), essai = argv.includes('--essai'), camp = opt('camp');
  const lire = (rel) => JSON.parse(fs.readFileSync(path.join(racine, rel), 'utf8')), lireOuNul = (rel) => { try { return lire(rel); } catch { return null; } };
  const carte = lire('donnees/secteurs.json'), tour = lire('partie.json').echelles.ville.tour;
  let pions, combats = [], rel;
  const bat = lireOuNul('etat/batailles.json') || {};
  const batailles = (camp ? [camp] : ['noirs', 'verts']).flatMap((c) => (Array.isArray(bat[c]) ? bat[c] : []).map((x) => ({ id: x.id, camp: c, membres: x.membres || [] })));
  if (camp) {
    // d'après la vue du camp seulement : ses forces, et les observations qui ont encore un lieu et ne sont pas des rumeurs
    pions = pionsDeLaVue(lire(`etat/vue-${camp}.json`), camp);
    rel = `etat/zones-${camp}.json`;
  } else {
    const v = lire('etat/verite.json');
    pions = pionsDeLaVerite(v);
    combats = Object.keys(v.combats || {});
    rel = 'etat/zones.json';
  }
  const r = calculerZones(pions, carte, { combats, batailles, avant: lireOuNul(rel)?.zones || [], aVue: !argv.includes('--contact') });
  const sortie = { _lisez_moi: camp ? `Les zones de combat telles que les ${camp} peuvent les connaître, d'après leur vue. Calculé par outils/zones.mjs.` : "ARBITRE SEUL. Les zones de combat vraies : des quartiers où les deux camps sont au contact ou à vue. Calculé par outils/zones.mjs ; tu peux les retoucher.", tour, ...r };
  if (!essai) fs.writeFileSync(path.join(racine, rel), JSON.stringify(sortie, null, 2) + '\n');
  const nomS = (id) => carte.secteurs.find((s) => s.id === id)?.nom || id;
  console.log(`${essai ? 'ESSAI — ' : ''}Tour ${tour} : ${r.zones.length} zone(s) de combat${camp ? ` (vue des ${camp})` : ''}`);
  for (const z of r.zones) console.log(`  ${z.id} — « ${z.nom} » : ${z.secteurs.map(nomS).join(', ')} | noirs ${z.camps.noirs.pions.length} pions, ${z.camps.noirs.hommes} h. ; verts ${z.camps.verts.pions.length} pions, ${z.camps.verts.hommes} h.${z.batailles.length ? ` | batailles : ${z.batailles.join(', ')}` : ''}`);
  console.log(`  calme : ${r.calme.secteurs.length} quartier(s) avec des troupes, ${r.calme.pions.length} pion(s)`);
}
