// Le commandement par cavaliers (livret, chapitre 13 bis). Pour un camp inscrit dans echelles/ville.json →
// « commandants.camps » ET rangé en batailles (etat/batailles.json) :
//   - le souverain (le siège qui n'est le lieutenant de personne) n'a plus de plafond d'ordres : un ordre part à la
//     VOIX si sa cible est à portée mesurée (250 m par défaut), sinon il lui faut un CAVALIER libre ;
//   - chaque bataille a son commandant (joué par l'IA du lieutenant, qui ne sait que ce que sa bataille voit) et son
//     propre cavalier, qui porte ses RAPPORTS au souverain : ce que le souverain sait d'une bataille date du dernier
//     rapport arrivé (outils/vues.mjs).
// Ce module ne décide rien du combat : il compte les cavaliers, les trajets et ce qui est arrivé.
//
//   node outils/cavaliers.mjs                 l'état des cavaliers et des courses (ARBITRE SEUL)
//   node outils/cavaliers.mjs perdu <id>      ce cavalier est pris ou tué : sa charge n'arrive pas, il ne revient pas
//   node outils/cavaliers.mjs retenu <pli-…>  le camp qui a reçu ce pli garde le parlementaire : le pli est remis, il ne revient pas
//                                             (« perdu <pli-…> » : le parlementaire est pris en route, le pli n'est pas remis)
//   node outils/cavaliers.mjs retard <id> <n> il arrivera n tours plus tard
//   node outils/cavaliers.mjs vu <id> "…"     ce que ce cavalier a vu lui-même en route : deux lignes au plus, qu'il dira à l'arrivée
//   node outils/cavaliers.mjs introuvable <id> "…"   ce cavalier du souverain n'a pas trouvé le commandant : l'ordre n'est
//                                             pas remis, il revient et ne rapporte que ce qu'il a vu et entendu
//   node outils/cavaliers.mjs confier <camp> <bataille> <fichier.json | "texte">   ce que le commandant confie ce tour
//                                             (d'ordinaire posé par la table ; voir outils/rapports.mjs)
// Ce que disent les cavaliers à l'arrivée (les bulles, les deux voix, les délais) : outils/rapports.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { aDireCeTour, deuxLignes, ligneArbitre, normaliserDit, tourAttendu } from './rapports.mjs';
import { lieutenantsEffectifs, souverainsDe } from './sieges.mjs';
import { ordreRetarde } from './atouts-info.mjs';
import { itineraireIntramuros } from './cavaliers-rues.mjs';
import crypto from 'node:crypto';
export { souverainsDe };

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DEFAUT = { camps: [], cavaliers_du_souverain: 2, cavaliers_par_achat: 2, kmh: { route: 12, ville: 6, ruelle: 4 }, trouver_min: 10, ordres_du_souverain: 12, rapports_gardes: 3, bulles: false, nouvelles_des_autres: true };      // bulles : les rapports sont livrés à part, par la voix des cavaliers, et le compte rendu de l'arbitre est réduit (outils/rapports.mjs)

export const reglages = (echelle) => ({ ...DEFAUT, ...(echelle?.commandants || {}), kmh: { ...DEFAUT.kmh, ...(echelle?.commandants?.kmh || {}) } });
/** Le camp joue-t-il au commandement par cavaliers ? Il faut qu'il soit inscrit et qu'il ait des batailles. */
export const actif = (echelle, camp, toutesBatailles) => reglages(echelle).camps.includes(camp) && ((toutesBatailles?.[camp] || []).length > 0);
// Un lieutenant ne l'est que tant que l'IA tient son siège (outils/sieges.mjs) : tenu par un humain, c'est un souverain.
/** Le premier souverain du camp (le seul, d'ordinaire). Pour tous : souverainsDe. */
export function souverainDe(partie, echelle, camp) {
  return souverainsDe(partie, echelle, camp)[0] || null;
}
export const lieutenantsDe = (partie, echelle, camp) => Object.keys(lieutenantsEffectifs(partie, echelle)).filter((s) => partie.sieges?.[s]?.camp === camp);
const motif = (siege) => new RegExp(`(^|[^a-zà-ÿ])${siege}([^a-zà-ÿ]|$)`, 'i');
/** Le pion où se tient le chef d'un siège : sa monture, sa personne, ou la troupe qu'il mène. */
export function pionDuChef(verite, siege) {
  const m = motif(siege);
  return verite.pions.find((x) => m.test(x.cavalier || '')) || verite.pions.find((x) => m.test(x.nom || '') && x.type === 'personne') || verite.pions.find((x) => m.test(x.chef || '')) || null;
}
const vivant = (p) => p && p.secteur && !/rendu|d[ée]truit|abattu|mort/i.test(`${p.etat || ''}`);

/** Les batailles d'un camp, plus celle du lieutenant en personne (sa monture et lui) : chacune a un commandant. */
export function bataillesDe(verite, toutesBatailles, partie, echelle, camp) {
  const parId = new Map(verite.pions.map((p) => [p.id, p]));
  const liste = (toutesBatailles?.[camp] || []).map((b) => ({ id: b.id, nom: b.nom, chef: { nom: b.chef?.nom || '', pion: b.chef?.pion || null }, membres: (b.membres || []).filter((id) => vivant(parId.get(id))) }))
    .filter((b) => b.membres.length && vivant(parId.get(b.chef.pion)));
  const pris = new Set(liste.flatMap((b) => b.membres));
  for (const lt of lieutenantsDe(partie, echelle, camp)) {
    const m = motif(lt);
    const siens = verite.pions.filter((p) => p.camp === camp && !pris.has(p.id) && vivant(p) && (m.test(p.cavalier || '') || (m.test(p.nom || '') && p.type === 'personne')));
    const tete = siens.find((p) => p.cavalier) || siens[0];
    if (tete) liste.push({ id: `chef-${lt}`, nom: `${partie.sieges[lt].nom || lt} en personne`, chef: { nom: partie.sieges[lt].nom || lt, pion: tete.id }, membres: siens.map((p) => p.id), personnel: lt });
  }
  return liste;
}

/** Où un chef met pied à terre : son secteur, ou la terre la plus proche s'il vole au-dessus de l'eau. C'est de là que partent et où arrivent les cavaliers. */
/**
 * Le souverain de ce siège vole-t-il en reconnaissance ce tour ? Vrai si un vol est tracé (etat/vols/tour-NN-*.json,
 * écrits par outils/vol-serveur.mjs) pour le dragon que MONTE son chef (partie.json, sieges.<siège>.chef.pion), qui que
 * soit le siège qui l'a tracé. Le vol d'un autre de ses dragons ne le prive ni de ses ordres ni de ses cavaliers.
 * On n'y lit que « dragon » et « tour » : un souverain qui vole ne transmet rien.
 */
export function volTrace(tour, siege, racine = process.env.WARGAME_RACINE || ICI) {
  try {
    const monture = JSON.parse(fs.readFileSync(path.join(racine, 'partie.json'), 'utf8')).sieges?.[siege]?.chef?.pion;
    return !!monture && dragonsEnVol(tour, racine).has(monture);
  } catch { return false; }
}
/** Les dragons dont un vol de reconnaissance est tracé à ce tour (ids). Un tel dragon ne fait rien d'autre ce tour. */
export function dragonsEnVol(tour, racine = process.env.WARGAME_RACINE || ICI) {
  const ids = new Set();
  try {
    const dossier = path.join(racine, 'etat', 'vols'), prefixe = `tour-${String(tour).padStart(2, '0')}-`;
    for (const f of fs.readdirSync(dossier)) {
      if (!f.startsWith(prefixe) || !f.endsWith('.json')) continue;
      try { const v = JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8')); if (v.dragon && (v.tour ?? tour) === tour) ids.add(v.dragon); } catch { /* fichier en cours d'écriture */ }
    }
  } catch { /* pas de dossier des vols */ }
  return ids;
}

// À PORTÉE DE VOIX : le même pion ou une distance mesurée jusqu'à « parole.portee_m » (250 m par défaut).
export const porteeDeVoix = (cfg) => Number(cfg?.parole?.portee_m) || 250;
export function aPorteeDeVoix(moi, cible, portee = 250) {
  if (!moi || !cible) return false;
  if (cible.id != null && cible.id === moi.id) return true;
  if ([moi.x, moi.y, cible.x, cible.y].every(Number.isFinite)) return Math.hypot(moi.x - cible.x, moi.y - cible.y) <= portee;
  return false;      // sans deux coordonnées, la distance n'est pas établie : pas de voix automatique
}

export function pied(carte, p) {
  const s = carte.secteurs.find((x) => x.id === p?.secteur);
  if (!p || !s) return p?.secteur || null;
  if (s.nature !== 'eau') return s.id;
  const x = p.x ?? s.centre[0], y = p.y ?? s.centre[1];
  return carte.secteurs.filter((k) => k.nature !== 'eau' && k.centre && !k.dedans).sort((a, b) => Math.hypot(a.centre[0] - x, a.centre[1] - y) - Math.hypot(b.centre[0] - x, b.centre[1] - y))[0]?.id || s.id;
}

// ------------------------------------------------------------------ la chevauchée
/** Minutes à cheval d'un secteur à un autre, et les secteurs traversés ; null s'il n'y a pas de chemin. */
// LA BARQUE (livret, « Le messager » : un cavalier par les rues, une barque sur l'eau). Un bout du trajet sur l'eau — un
// commandant embarqué — se fait en barque entre le navire et la rive amie la plus proche (un secteur de terre qui touche
// l'eau et que l'ennemi ne tient pas), à « kmh.barque » (4 km/h à défaut) ; le reste à cheval. Un ordre qui VA vers un
// navire met une heure au moins : une flotte ne se commande pas à la minute. « depuis » et « jusqua » : les pions des
// deux bouts, pour partir de la place du navire et non du milieu de la rade.
// LA ROUTE PRUDENTE. Le cavalier évite un quartier que l'ennemi tient seul (7+ pour passer) ou dispute (5+), tant que le
// détour ne coûte pas plus de DETOUR_MAX fois le plus court. « ennemis » : { seul, dispute } (des ensembles de quartiers)
// quand celui qui appelle ne connaît que la vue d'un camp ; sinon on les tire de la vérité — des troupes en ordre, sans
// les navires, les dragons, les personnes, les trains, ni ce qui est caché (un réseau ne tient pas un quartier).
const DETOUR_MAX = 2;
export function quartiersEnnemis(verite, camp, racine = null) {
  const seul = new Set(), dispute = new Set();
  if (!Array.isArray(verite?.pions)) return { seul, dispute };
  const F = fichesTroupes(racine), autre = camp === 'noirs' ? 'verts' : 'noirs';
  const compte = (p) => p.x != null && p.secteur && (p.effectif ?? 1) > 0 && !p.a_bord_de && !p.cache && !/d[ée]route|rendu|d[ée]truit|mort|abattu|absent/i.test(`${p.etat || ''} ${p.posture || ''}`)
    && F[p.type] && !['personnes', 'dragons', 'navires', 'reseaux'].includes(F[p.type].famille) && p.type !== 'personne' && p.type !== 'train';
  const eux = new Set(verite.pions.filter((p) => p.camp === autre && compte(p)).map((p) => p.secteur)), siens = new Set(verite.pions.filter((p) => p.camp === camp && compte(p)).map((p) => p.secteur));
  for (const s of eux) (siens.has(s) ? dispute : seul).add(s);
  return { seul, dispute };
}
export function chevauchee(carte, verite, camp, de, vers, R, { parlementaire = false, depuis = null, jusqua = null, ennemis = null, prudent = true } = {}) {
  if (!de || !vers) return null;
  const nature = new Map(carte.secteurs.map((s) => [s.id, s.nature]));
  // Un messager ne choisit pas seulement la route la plus rapide : traverser le cœur
  // de Port-Réal l'expose davantage qu'un détour par les quartiers périphériques.
  // Ce surcoût ne change pas la durée réelle du trajet, seulement le choix du chemin.
  const intra = carte.secteurs.filter((s) => s.dedans && s.centre);
  const centreVille = intra.length ? [0, 1].map((axe) => intra.reduce((n, s) => n + s.centre[axe], 0) / intra.length) : null;
  const rayonVille = centreVille ? Math.max(1, ...intra.map((s) => Math.hypot(s.centre[0] - centreVille[0], s.centre[1] - centreVille[1]))) : 1;
  const coutIntra = new Map(intra.map((s) => {
    const profondeur = Math.max(0, 1 - Math.hypot(s.centre[0] - centreVille[0], s.centre[1] - centreVille[1]) / rayonVille);
    return [s.id, 6 + 18 * profondeur];
  }));
  let barque = 0;
  const versEau = nature.get(vers) === 'eau';
  const aTerre = (id, p) => {
    if (nature.get(id) !== 'eau') return id;
    const s = carte.secteurs.find((k) => k.id === id), x = p?.x ?? s?.centre?.[0], y = p?.y ?? s?.centre?.[1], autre = camp === 'noirs' ? 'verts' : 'noirs';
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    const rives = new Set();
    for (const l of carte.liens) if ((nature.get(l.de) === 'eau') !== (nature.get(l.vers) === 'eau')) rives.add(nature.get(l.de) === 'eau' ? l.vers : l.de);
    const quai = [...rives].map((r) => carte.secteurs.find((k) => k.id === r)).filter((k) => k?.centre && verite.secteurs?.[k.id]?.tenu_par !== autre)
      .sort((a, b) => Math.hypot(a.centre[0] - x, a.centre[1] - y) - Math.hypot(b.centre[0] - x, b.centre[1] - y))[0];
    if (!quai) return null;
    barque += (Math.hypot(quai.centre[0] - x, quai.centre[1] - y) / 1000 / (Number(R.kmh?.barque) || 4)) * 60;
    return quai.id;
  };
  de = aTerre(de, depuis); vers = aTerre(vers, jusqua);
  if (!de || !vers) return null;
  const fin = (minutes, par) => (barque ? { minutes: Math.max(versEau ? 60 : 0, Math.round(minutes + barque)), par, barque_min: Math.round(barque) } : { minutes: Math.round(minutes), par });
  const E = ennemis || quartiersEnnemis(verite, camp), croise = (l) => ({ seul: l.slice(0, -1).filter((k) => E.seul.has(k)).length, dispute: l.slice(0, -1).filter((k) => E.dispute.has(k)).length });
  const detailRues = itineraireIntramuros(carte, de, vers, depuis, jusqua, R, E);
  if (detailRues) {
    const risques = croise(detailRues.par);
    return { ...fin(detailRues.minutes + (Number(R.trouver_min) || 0), detailRues.par), points: detailRues.points, risques };
  }
  if (de === vers) return barque ? fin(R.trouver_min, []) : { minutes: 0, par: [] };
  const assaillant = (verite.assaillant || 'noirs') === camp;
  const fermee = (a, b) => {
    const p = Object.values(verite.portes || {}).find((x) => [x.dedans, x.dehors].includes(a) && [x.dedans, x.dehors].includes(b));
    return !!p && assaillant && !parlementaire && (p.points > 0) && (p.etat === 'fermee' || p.muree);     // le défenseur passe ses propres portes ; un parlementaire remet son pli à la porte, qui le fait suivre
  };
  // D'abord par la terre seule. S'il n'y a aucune route (une rive que seule l'eau touche), le messager passe l'eau dans
  // les BARQUES de son camp, à la rame (6 km/h) — leur fiche dit « porter un message ou quelques hommes ». Il faut un pion
  // « barques » du camp, en état : les prendre ou les couler recoupe la rive. Un dragonnier posé de l'autre côté du fleuve
  // n'est donc plus hors du monde, et l'ennemi a une cible qui le coupe de sa reine.
  const route = (parEau, peine = null) => {
    const dist = { [de]: 0 }, vrai = { [de]: 0 }, prec = {}, surEau = {}, vus = new Set();
    for (;;) {
      let u = null;
      for (const k in dist) if (!vus.has(k) && (u === null || dist[k] < dist[u])) u = k;
      if (u === null || u === vers) break;
      vus.add(u);
      for (const l of carte.liens) {
        const autre = l.de === u ? l.vers : l.vers === u ? l.de : null;
        if (!autre) continue;
        const eau = l.par === 'eau' || nature.get(autre) === 'eau' || nature.get(u) === 'eau';
        if (eau && !parEau) continue;
        if (l.par === 'porte' && fermee(l.de, l.vers)) continue;
        const kmh = eau ? (Number(R.kmh?.rame) || 6) : ['route', 'chemin', 'greve'].includes(l.par) ? R.kmh.route : l.par === 'ruelle' ? R.kmh.ruelle : R.kmh.ville;
        const pas = ((l.distance_m || 500) / 1000 / kmh) * 60 * (!eau && (verite.secteurs?.[autre]?.feu || 0) >= 2 ? 2 : 1);
        const t = dist[u] + pas + (autre !== vers ? (coutIntra.get(autre) || 0) + (peine ? peine(autre) : 0) : 0);      // l'arrivée ne compte pas : il y est attendu
        if (dist[autre] === undefined || t < dist[autre]) { dist[autre] = t; vrai[autre] = vrai[u] + pas; prec[autre] = u; surEau[autre] = (surEau[u] || 0) + (eau ? pas : 0); }
      }
    }
    return dist[vers] === undefined ? null : { minutes: vrai[vers], prec, eau: surEau[vers] || 0 };
  };
  const aDesBarques = (verite.pions || []).some((p) => p.camp === camp && p.type === 'barques' && p.x != null && (p.nefs ?? p.effectif ?? 1) > 0 && !/pris|coul|d[ée]truit|d[ée]route|rendu|absent/i.test(`${p.etat || ''} ${p.posture || ''}`));
  let r = route(false) || (aDesBarques ? route(true) : null);
  if (!r) return null;
  const chemin = (x) => { const l = []; for (let k = vers; x.prec[k]; k = x.prec[k]) l.unshift(k); return l; };
  // ce que la route croise (ni le départ ni l'arrivée), d'après la vérité ou d'après ce que l'appelant sait
  const poids = (c) => 10 * c.seul + 3 * c.dispute;
  let detour = null;
  const c0 = croise(chemin(r));
  if (prudent && !parlementaire && poids(c0) > 0) {      // un parlementaire va droit au chef d'en face, sous drapeau blanc
    const peine = (k) => (E.seul.has(k) ? 10000 : E.dispute.has(k) ? 3000 : 0);
    const s = route(false, peine) || (aDesBarques ? route(true, peine) : null);
    if (s) { const c1 = croise(chemin(s)); if (poids(c1) < poids(c0) && s.minutes <= DETOUR_MAX * r.minutes) { detour = { direct_min: Math.round(r.minutes - r.eau + R.trouver_min), direct: c0 }; r = s; } }
  }
  barque += r.eau;
  const cheminQuartiers = [de, ...chemin(r)], par = [], points = [];
  let minutes = r.minutes - r.eau + R.trouver_min;
  const centre = (id) => carte.secteurs.find((s) => s.id === id)?.centre;
  const ajouterPoint = (P) => {
    if (!P) return;
    const xy = Array.isArray(P) ? P : [P.x, P.y];
    if (!xy.every(Number.isFinite)) return;
    const dernier = points.at(-1);
    if (!dernier || Math.hypot(dernier[0] - xy[0], dernier[1] - xy[1]) > 1) points.push(xy);
  };
  ajouterPoint(depuis?.x != null ? depuis : centre(de));
  for (let i = 0; i < cheminQuartiers.length;) {
    const secteur = carte.secteurs.find((s) => s.id === cheminQuartiers[i]);
    if (!secteur?.dedans) {
      const id = cheminQuartiers[i++];
      if (id !== de && par.at(-1) !== id) par.push(id);
      ajouterPoint(centre(id));
      continue;
    }
    let j = i;
    while (j + 1 < cheminQuartiers.length && carte.secteurs.find((s) => s.id === cheminQuartiers[j + 1])?.dedans) j++;
    const departExact = i === 0 && depuis?.x != null ? depuis : { x: centre(cheminQuartiers[i])?.[0], y: centre(cheminQuartiers[i])?.[1] };
    const arriveeExact = j === cheminQuartiers.length - 1 && jusqua?.x != null ? jusqua : { x: centre(cheminQuartiers[j])?.[0], y: centre(cheminQuartiers[j])?.[1] };
    const rue = itineraireIntramuros(carte, cheminQuartiers[i], cheminQuartiers[j], departExact, arriveeExact, R, E);
    if (!rue) {
      for (let k = i; k <= j; k++) { const id = cheminQuartiers[k]; if (id !== de && par.at(-1) !== id) par.push(id); ajouterPoint(centre(id)); }
      i = j + 1; continue;
    }
    if (i > 0 && par.at(-1) !== cheminQuartiers[i]) par.push(cheminQuartiers[i]);
    for (const id of rue.par) if (id !== de && par.at(-1) !== id) par.push(id);
    for (const P of rue.points) ajouterPoint(P);
    let ancien = 0;
    for (let k = i; k < j; k++) {
      const l = carte.liens.find((x) => (x.de === cheminQuartiers[k] && x.vers === cheminQuartiers[k + 1]) || (x.vers === cheminQuartiers[k] && x.de === cheminQuartiers[k + 1]));
      if (!l) continue;
      const kmh = ['route', 'chemin', 'greve'].includes(l.par) ? R.kmh.route : l.par === 'ruelle' ? R.kmh.ruelle : R.kmh.ville;
      ancien += ((l.distance_m || 500) / 1000 / kmh) * 60;
    }
    minutes += rue.minutes - ancien;
    i = j + 1;
  }
  if (par.at(-1) !== vers) par.push(vers);
  ajouterPoint(jusqua?.x != null ? jusqua : centre(vers));
  return { ...fin(minutes, par), points, risques: croise(par), ...(detour ? { detour } : {}) };
}

// ------------------------------------------------------------------ le passage du cavalier (livret, ch. 13 bis)
// UN CAVALIER QUI CROISE L'ENNEMI PEUT ÊTRE PRIS, ET C'EST LE MOTEUR QUI LE JETTE. Sa route est connue (les quartiers
// traversés, la barque s'il rejoint un navire). On cherche ce qu'elle croise :
//   - un quartier que l'ennemi tient seul (des troupes en ordre, aucune des siennes) : il passe sur 7+ ;
//   - un quartier disputé (l'ennemi y est, les siens aussi) : 5+ ;
//   - des tireurs ennemis à portée de sa route (une porte, un rempart qu'il longe ; pas les engins) : 5+ ;
//   - des navires ennemis à moins de 500 m de sa barque : 6+.
// Un seul jet de 2d6, au seuil le plus dur ; +2 de nuit. Sous le seuil : pris ou tué, sa charge n'arrive pas, son camp le
// croit en route. Rien sur sa route : pas de jet, il passe. Le jet est tiré de l'identité de la course (toujours le même
// pour la même course) : ce calcul tourne aussi sur des copies (serveur, horloge), qui doivent tomber d'accord.
const NUIT_APRES_HEURE = 14;      // outils/auto.mjs, HEURES_DE_JOUR
let _fiches = null;
function fichesTroupes(racine) {
  if (_fiches) return _fiches;
  _fiches = {};
  try { const t = JSON.parse(fs.readFileSync(path.join(racine || process.env.WARGAME_RACINE || ICI, 'donnees', 'types-pions.json'), 'utf8'));
    for (const [fam, liste] of Object.entries(t)) if (liste && typeof liste === 'object' && !fam.startsWith('_')) for (const [k, f] of Object.entries(liste)) if (f && typeof f === 'object') _fiches[k] = { ...f, famille: fam }; } catch { /* sans fiches : pas de tireurs */ }
  return _fiches;
}
const auSegment = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy; const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0; return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)); };
export function passageDuCavalier(verite, ctx, camp, course, depart, cible, barque, routePoints = null) {
  const autre = camp === 'noirs' ? 'verts' : 'noirs', F = fichesTroupes(ctx.racine);
  const centre = (id) => { const c = ctx.carte.secteurs.find((x) => x.id === id)?.centre; return c ? { x: c[0], y: c[1] } : null; };
  const nomDe = (id) => ctx.carte.secteurs.find((x) => x.id === id)?.nom || id;
  const enOrdre = (p) => p.x != null && p.secteur && (p.effectif ?? 1) > 0 && !p.a_bord_de && !/d[ée]route|rendu|d[ée]truit|mort|abattu|absent/i.test(`${p.etat || ''} ${p.posture || ''}`);
  const troupe = (p) => { const f = F[p.type]; return f && !['personnes', 'dragons'].includes(f.famille) && p.type !== 'personne' && p.type !== 'train'; };
  const eux = verite.pions.filter((p) => p.camp === autre && enOrdre(p) && troupe(p)), siens = verite.pions.filter((p) => p.camp === camp && enOrdre(p) && troupe(p));
  const dangers = [];
  // les quartiers traversés (pas celui du départ, pas celui de l'arrivée : il y est attendu)
  for (const id of (course.par || []).slice(0, -1)) {
    const la = eux.filter((p) => p.secteur === id && F[p.type]?.famille !== 'navires');
    if (!la.length) continue;
    const amis = siens.some((p) => p.secteur === id);
    dangers.push({ seuil: amis ? 5 : 7, quoi: `traverse ${nomDe(id)}, ${amis ? "disputé à l'ennemi" : "que l'ennemi tient seul"} (${la.map((p) => p.nom).slice(0, 3).join(', ')})` });
  }
  // sa route, point par point : le départ, le milieu des quartiers traversés, l'arrivée
  const points = Array.isArray(routePoints) && routePoints.length > 1
    ? routePoints.map(([x, y]) => ({ x, y })).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    : [depart, ...(course.par || []).map(centre), cible].filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y));
  const segments = points.slice(1).map((b, i) => [points[i], b]);
  // IL REJOINT LES SIENS : si des troupes de son camp sont à 150 m de l'arrivée, les 200 derniers mètres ne comptent pas pour
  // les tireurs. Un cavalier qui se fond dans huit cents hommes au pied d'un mur n'est pas la cible du rempart ; sinon un
  // souverain perdait un ordre sur six à l'intérieur de ses propres lignes, parce que son commandant assaillait.
  const ARRIVEE_M = 200, attendu = cible && Number.isFinite(cible.x) && siens.some((p) => Math.hypot(p.x - cible.x, p.y - cible.y) <= 150);
  const segmentsTir = !attendu ? segments : segments.map(([a, b], i) => {
    if (i < segments.length - 1) return [a, b];
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    if (l <= ARRIVEE_M) return null;      // tout le dernier bout se fait parmi les siens
    const k = (l - ARRIVEE_M) / l; return [a, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }];
  }).filter(Boolean);
  for (const p of eux) {
    const portee = Number(F[p.type]?.tir?.portee_m) || 0;
    if (!portee || F[p.type]?.famille !== 'troupes' || (p.fleches !== undefined && p.fleches <= 0)) continue;
    if ((course.par || []).slice(0, -1).includes(p.secteur)) continue;      // déjà compté : il traverse leur quartier
    if (!segmentsTir.length) continue;
    const d = Math.min(...segmentsTir.map(([a, b]) => auSegment(p, a, b)));
    if (d <= portee) dangers.push({ seuil: 5, quoi: `passe à ${Math.round(d)} m de ${p.nom} (${nomDe(p.secteur)}), qui tire à ${portee} m` });
  }
  if (barque && segments.length) {
    const pres = (p) => Math.min(...segments.map(([a, b]) => auSegment(p, a, b)));
    const nef = eux.concat(verite.pions.filter((p) => p.camp === autre && enOrdre(p) && F[p.type]?.famille === 'navires')).find((p) => F[p.type]?.famille === 'navires' && pres(p) <= 500);
    if (nef) dangers.push({ seuil: 6, quoi: `sa barque passe à moins de 500 m de ${nef.nom}` });
  }
  if (!dangers.length) return null;
  const seuil = Math.max(...dangers.map((d) => d.seuil)), nuit = !!verite.horloge && verite.horloge.heure > NUIT_APRES_HEURE;
  const h = crypto.createHash('sha256').update(`${course.id}|${course.part}|${course.de}|${course.vers}|${course.texte || ''}`).digest();
  const des = [1 + (h[0] % 6), 1 + (h[1] % 6)], total = des[0] + des[1] + (nuit ? 2 : 0);
  return { seuil, des, mod: nuit ? 2 : 0, total, passe: total >= seuil, raisons: dangers.map((d) => `${d.quoi} : ${d.seuil}+`), ...(nuit ? { nuit: true } : {}) };
}
/** Une ligne pour le dossier de l'arbitre. */
export const textePassage = (p) => !p ? '' : `jet du moteur : 2d6${p.mod ? ' +2 (nuit)' : ''} → [${p.des.join(', ')}] = ${p.total}, il fallait ${p.seuil}+ (${p.raisons.join(' ; ')})`;
/** Écrit au journal de l'arbitre (mj/calculs.jsonl) les jets de passage pas encore consignés. Rend vrai s'il a écrit. */
export function consignerPassages(racine, verite, tour) {
  let ecrit = false;
  for (const [camp, s] of Object.entries(verite.cavaliers || {})) for (const c of s?.courses || []) {
    if (!c.passage || c.passage.consigne) continue;
    c.passage.consigne = true; ecrit = true;
    try { fs.appendFileSync(path.join(racine, 'mj', 'calculs.jsonl'), JSON.stringify({ quand: new Date().toISOString(), tour, commande: `passage du cavalier ${c.id} (${camp})`, lignes: [`PASSAGE DU CAVALIER ${c.id} — ${c.de} → ${c.vers}`, ...c.passage.raisons.map((x) => '  ' + x), `  ${c.passage.passe ? 'IL PASSE' : 'PRIS OU TUÉ EN ROUTE : sa charge n\'arrive pas'}`], des: [{ motif: `passage du cavalier ${c.id}`, des: c.passage.des, mod: c.passage.mod, total: c.passage.total }], changements: c.passage.passe ? [] : [`${c.id} : perdu`], suite: [] }) + '\n'); } catch { /* pas de journal */ }
  }
  return ecrit;
}

// ------------------------------------------------------------------ le stock
export function stock(verite, camp, R) {
  const tout = (verite.cavaliers ||= { _: "ARBITRE SEUL. Les cavaliers de chaque camp qui commande par cavaliers : `total` ceux du souverain, `courses` les chevauchées (ordre : du souverain vers un commandant ou une troupe ; rapport : d'un commandant vers le souverain). Tenu par outils/cavaliers.mjs." });
  if (!tout[camp]) {
    const achats = (verite.soutiens?.[camp] || []).filter((s) => s.type === 'messagers').reduce((n, s) => n + (Number(s.quantite) || 1), 0);
    tout[camp] = { total: R.cavaliers_du_souverain + achats * R.cavaliers_par_achat, courses: [], n: 0 };
  }
  return tout[camp];
}
// À plusieurs souverains dans un camp (deux attaquants humains), chacun a SES cavaliers : les deux du départ, plus deux
// par lot de messagers qu'il a acheté lui-même (verite.soutiens.<camp>[].joueur ; sans nom, le lot est au premier). Les
// courses portent le siège qui les a lancées. Avec un seul souverain, rien ne change : le stock du camp est le sien.
/** Combien de cavaliers a ce souverain. souverains : la liste du camp (souverainsDe) ; à un seul, le total du camp. */
export function totalDe(verite, camp, R, siege = null, souverains = null) {
  const s = stock(verite, camp, R);
  if (!siege || !souverains || souverains.length < 2) return s.total;
  const lots = (verite.soutiens?.[camp] || []).filter((x) => x.type === 'messagers' && (x.joueur && souverains.includes(x.joueur) ? x.joueur : souverains[0]) === siege).reduce((n, x) => n + (Number(x.quantite) || 1), 0);
  return R.cavaliers_du_souverain + lots * R.cavaliers_par_achat;
}
const duSiege = (c, siege, souverains) => !siege || !souverains || souverains.length < 2 || (c.siege && souverains.includes(c.siege) ? c.siege : souverains[0]) === siege;
/** Les cavaliers du souverain qui sont à sa main au début de ce tour. */
export function libres(verite, camp, tour, R, siege = null, souverains = null) {
  const s = stock(verite, camp, R);
  const pris = s.courses.filter((c) => c.sens === 'ordre' && !c.avec && duSiege(c, siege, souverains) && (c.perdu ? c.part + 3 > tour : c.remis == null && !c.introuvable)).length      // un cavalier n'est libre qu'après son retour attesté ; une échéance prévue ne suffit pas. `avec` est porté par un autre ordre ; un cavalier perdu est remplacé trois tours après son départ.
    + (verite.plis?.liste || []).filter((p) => p.camp === camp && !p.echec && duSiege(p, siege, souverains) && (p.perdu || p.retenu || p.retour > tour)).length;      // un parlementaire parti est un cavalier de moins
  return Math.max(0, totalDe(verite, camp, R, siege, souverains) - pris);
}
/** Le cavalier d'une bataille est-il auprès de son commandant ? (un cavalier perdu est remplacé au bout de trois tours) */
export function cavalierDeBataille(verite, camp, idBataille, tour, R) {
  return !stock(verite, camp, R).courses.some((c) => c.sens === 'rapport' && c.bataille === idBataille && (c.perdu ? c.part + 3 > tour : c.retour > tour));
}
const court = (t, n = 160) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const texteMessage = (m) => ['MISSION : ' + m.mission, m.limite && 'LIMITE : ' + m.limite, m.imprevu && "DEVANT L'IMPRÉVU : " + m.imprevu, m.compte_rendu && 'COMPTE RENDU ATTENDU : ' + m.compte_rendu].filter(Boolean).join(' — ');
const texteOrdre = (o) => o?.message?.mission ? court('MESSAGE AU COMMANDANT — ' + texteMessage(o.message), 2400) : court(`${o.verbe?.libelle || o.verbe?.id || o.verbe || '?'}${o.lieu?.texte || o.lieu?.secteur?.nom ? ' — ' + (o.lieu.texte || o.lieu.secteur.nom) : ''}${o.but ? ' ; but : ' + o.but : ''}`, 240);

// ------------------------------------------------------------------ ce que le porteur sait des autres batailles
// Le cavalier qui porte une lettre part d'auprès du souverain : il dit au commandant ce qu'on y savait des AUTRES
// batailles du camp à son départ — où chacune était et ce qu'elle comptait d'hommes d'après son dernier rapport
// parvenu (verite.rapports), et la dernière mission que le souverain lui a écrite. Rien de l'état vrai : la nouvelle
// a l'âge du rapport, plus le trajet. De vive voix, le souverain le dit lui-même. Éteint par
// « nouvelles_des_autres »: false sous commandants (echelles/ville.json).
export function nouvellesDesAutres(verite, ctx, camp, idBataille, tour, ordresDuTour = []) {
  try {
    if (reglages(ctx.echelle).nouvelles_des_autres === false) return [];
    const rap = verite.rapports?.[camp] || {}, s = verite.cavaliers?.[camp] || {};
    const nomSect = (id) => ctx.carte?.secteurs?.find((x) => x.id === id)?.nom || id || null;
    const dites = new Map();
    const noter = (id, t, m) => { if (id && m?.mission && (!dites.has(id) || dites.get(id).tour <= t)) dites.set(id, { tour: t, texte: court(m.mission, 220) }); };
    for (const x of s.recus || []) noter(x.bataille, x.parti, x.charge?.message);
    for (const c of s.courses || []) if (c.sens === 'ordre') noter(c.bataille, c.part, c.charge?.message);
    for (const o of ordresDuTour || []) noter(o?.bataille?.id ?? (typeof o?.bataille === 'string' ? o.bataille : null), tour, o?.message);
    const res = [];
    for (const b of bataillesDe(verite, ctx.batailles, ctx.partie, ctx.echelle, camp)) {
      if (b.id === idBataille) continue;
      const r = rap[b.id], troupes = r ? Object.values(r.forces || {}) : [], chef = r?.forces?.[b.chef?.pion] || troupes[0], dite = dites.get(b.id);
      if (!r && !dite) continue;
      const hommes = Math.round(troupes.reduce((n, f) => n + (f && f.type !== 'personne' && !/d[ée]truit|rendu|mort/i.test(String(f.etat || '')) ? Number(f.effectif) || 0 : 0), 0) / 10) * 10;
      res.push({ bataille: b.nom, chef: b.chef?.nom || null, ...(r ? { su_au_tour: r.tour, ou: nomSect(chef?.secteur), ...(hommes ? { hommes } : {}) } : {}), ...(dite ? { mission: dite.texte, mission_au_tour: dite.tour } : {}) });
    }
    return res.slice(0, 8);
  } catch { return []; }
}

/**
 * Les ordres du souverain pour ce tour : lesquels passent à la voix, lesquels partent à cheval, lesquels n'ont pas
 * de cavalier ; et les ordres partis aux tours d'avant qui arrivent ce tour. Ne s'exécute qu'une fois par tour.
 * ctx : { partie, echelle, carte, batailles (etat/batailles.json), feuille: (siege) => feuille du tour ou null, dureeMin }
 */
export function courrierDuTour(verite, ctx, tour) {
  const R = reglages(ctx.echelle), res = {};
  for (const camp of R.camps) {
    if (!actif(ctx.echelle, camp, ctx.batailles)) continue;
    const s = stock(verite, camp, R), souv = souverainsDe(ctx.partie, ctx.echelle, camp);
    if (s.courrier?.tour === tour) { res[camp] = s.courrier; continue; }
    // un courrier par souverain ; celui du premier porte les autres dans « par_siege », et ce qui arrive ce tour
    let premier = null;
    for (const siege of souv.length ? souv : [null]) {
    const r = { tour, siege, ou: null, libres_au_debut: libres(verite, camp, tour, R, siege, souv), ordres: [], arrives: [] };
    const moi = siege && pionDuChef(verite, siege);
    r.ou = moi ? pied(ctx.carte, moi) : null;
    const bs = bataillesDe(verite, ctx.batailles, ctx.partie, ctx.echelle, camp), parId = new Map(verite.pions.map((p) => [p.id, p]));
    let reste = r.libres_au_debut;
    // UN CAVALIER PAR DESTINATAIRE : deux ordres du même tour pour le même commandant (une lettre et un rattachement), ou pour
    // deux destinataires à portée de voix l'un de l'autre, partent dans la même sacoche. Même route, même jet de passage.
    const partisCeTour = [];
    // soit en reconnaissance, soit au quartier général : un souverain qui s'ordonne une reconnaissance ce tour ne transmet rien
    const propre = (o) => (o.unite?.id ?? o.unite) === moi?.id;
    const volants = dragonsEnVol(tour, ctx.racine);      // ctx.racine : la partie dont on lit les vols (par défaut, celle du projet)
    // (éteint par « voler_ou_commander »: false sous commandants, dans echelles/ville.json : voler n'empêche plus de commander)
    r.reconnaissance = R.voler_ou_commander === false ? false : ((!!moi && (ctx.feuille(siege)?.ordres || []).some((o) => propre(o) && /reconn/i.test(`${o.verbe?.id || ''} ${o.verbe?.libelle || ''} ${typeof o.verbe === 'string' ? o.verbe : ''}`)))
      || (!!siege && volTrace(tour, siege, ctx.racine)));      // un vol tracé ce tour (la route dessinée) vaut un ordre de reconnaissance
    (ctx.feuille(siege)?.ordres || []).forEach((o, rang) => {
      const idBat = o.bataille?.id ?? (typeof o.bataille === 'string' ? o.bataille : null);
      const bat = idBat ? bs.find((b) => b.id === idBat) : null;
      const cible = bat ? parId.get(bat.chef.pion) : parId.get(o.unite?.id || o.reorganisation?.troupe?.id);
      const titre = bat ? `bataille « ${bat.nom} » (${bat.chef.nom})` : cible?.nom || o.unite?.id || '?';
      const base = { rang: rang + 1, vers: cible?.id || null, bataille: bat?.id || null, titre };
      if (r.reconnaissance && !propre(o)) return r.ordres.push({ ...base, moyen: 'aucun', note: "le souverain est en reconnaissance ce tour : il ne transmet aucun ordre, celui-ci ne part pas" });
      // un dragon dont un vol de reconnaissance est tracé ce tour ne fait rien d'autre : le vol l'emporte sur la feuille
      if (!bat && cible && volants.has(cible.id)) return r.ordres.push({ ...base, moyen: 'aucun', note: "ce dragon a un vol de reconnaissance tracé ce tour : le vol l'emporte, cet ordre ne s'applique pas" });
      if (!cible || !cible.secteur) return r.ordres.push({ ...base, moyen: 'arbitre', note: 'cible introuvable : à toi de dire' });
      if (aPorteeDeVoix(moi, cible, porteeDeVoix(ctx.echelle))) { (s.recus ||= []).push({ recu: tour, parti: tour, moyen: 'voix', cible: cible.id, bataille: bat?.id || null, texte: texteOrdre(o), charge: o, ...(bat ? { nouvelles: nouvellesDesAutres(verite, ctx, camp, bat.id, tour, ctx.feuille(siege)?.ordres) } : {}) }); return r.ordres.push({ ...base, moyen: 'voix' }); }
      if (/signal/i.test(`${o.quand || ''}`)) return r.ordres.push({ ...base, moyen: 'signal', note: 'part sans délai si le signal est donné et peut être perçu : à toi de juger' });
      if (!moi) return r.ordres.push({ ...base, moyen: 'arbitre', note: 'on ne sait pas où est le souverain' });
      if (/dragon/.test(moi.type || '') && /vol/.test(moi.posture || '') && o.porte_par_dragon) return r.ordres.push({ ...base, moyen: 'dragon', note: 'le souverain le porte lui-même à dos de dragon (livret : le dragon messager)' });
      const ch = chevauchee(ctx.carte, verite, camp, r.ou, cible.secteur, R, { depuis: moi, jusqua: cible });
      if (!ch) return r.ordres.push({ ...base, moyen: 'aucun', note: `aucun chemin de ${r.ou} à ${cible.secteur} : porte fermée, ou de l'eau à passer sans barques en état. L'ordre ne part pas` });
      const meme = partisCeTour.find((q) => q.cible.id === cible.id || aPorteeDeVoix(q.cible, cible, porteeDeVoix(ctx.echelle)));
      if (!meme && reste <= 0) return r.ordres.push({ ...base, moyen: 'aucun', note: "pas de cavalier libre : l'ordre ne part pas" });
      if (!meme) reste--;
      const delai = Math.round(ch.minutes / ctx.dureeMin), id = `cav-${camp[0]}-${tour}-${++s.n}`;
      const course = { id, sens: 'ordre', camp, siege, part: tour, arrive: tour + delai, retour: tour + Math.max(1, Math.round((2 * ch.minutes) / ctx.dureeMin)), ...(verite.horloge ? { horloge: { ...verite.horloge } } : {}), minutes: ch.minutes, de: r.ou, vers: cible.secteur, par: ch.par, cible: cible.id, bataille: bat?.id || null, rang: rang + 1, charge: o, texte: texteOrdre(o), ...(bat ? { nouvelles: nouvellesDesAutres(verite, ctx, camp, bat.id, tour, ctx.feuille(siege)?.ordres) } : {}) };
      course.prevu = { arrive: course.arrive, retour: course.retour };      // ce que le camp attend : un retard décidé par l'arbitre n'y touche pas
      // son passage : s'il croise l'ennemi, le moteur jette ; pris, il est perdu dès maintenant (son camp le croit en route)
      if (meme) {      // il voyage avec le cavalier de l'ordre d'avant : même délai, même sort, et aucun cavalier de plus
        course.avec = meme.course.id; course.arrive = meme.course.arrive; course.retour = meme.course.retour; course.minutes = meme.course.minutes; course.prevu = { ...meme.course.prevu };
        if (meme.course.passage) course.passage = meme.course.passage; if (meme.course.perdu) course.perdu = true;
        s.courses.push(course);
        r.ordres.push({ ...base, moyen: 'cavalier', course: id, avec: meme.course.id, minutes: course.minutes, arrive: course.arrive, par: ch.par, note: `porté par le même cavalier que l'ordre n° ${meme.rang} (même destinataire) : il n'en coûte pas un de plus`, ...(course.passage ? { passage: course.passage } : {}) });
        return;
      }
      course.passage = passageDuCavalier(verite, ctx, camp, course, { x: moi.x, y: moi.y }, { x: cible.x, y: cible.y }, !!ch.barque_min, ch.points);
      if (!course.passage) delete course.passage; else if (!course.passage.passe) course.perdu = true;
      partisCeTour.push({ cible, course, rang: rang + 1 });
      s.courses.push(course);
      // dessiné sur la carte de son camp par la voie des messagers (outils/vues.mjs)
      const centre = (id_) => ctx.carte.secteurs.find((x) => x.id === id_)?.centre;
      (verite.messagers ||= []).push({ id, camp, siege, porteur: 'cavalier', nom: 'Cavalier du souverain', vers: cible.id, ordre: course.texte, parti_au_tour: tour, arrive_au_tour: course.arrive, minutes: ch.minutes, depart_horloge: verite.horloge ? { ...verite.horloge } : null, sort: 'en route', x: moi.x ?? centre(moi.secteur)?.[0], y: moi.y ?? centre(moi.secteur)?.[1], trajet: ch.points || [r.ou, ...ch.par].map(centre).filter(Boolean) });
      if (course.perdu) { const m = verite.messagers[verite.messagers.length - 1]; if (m) m.sort = 'perdu'; }
      r.ordres.push({ ...base, moyen: 'cavalier', course: id, minutes: ch.minutes, arrive: course.arrive, par: ch.par, ...(course.passage ? { passage: course.passage } : {}) });
    });
    r.libres_apres = reste;
    if (!premier) premier = r; else (premier.par_siege ||= {})[siege] = r;
    }
    const r = premier;
    // Corbeaux interceptés (atout du camp d'en face, tours 1 à 3) : UN ordre parti à cheval ce tour, tiré au sort, arrive
    // un tour plus tard. Un ordre donné à la voix n'est jamais retardé (il n'a pas de course). Son camp n'en sait rien :
    // « prevu » garde l'arrivée qu'il attend ; le messager reste « en route » un tour de plus, comme pour `retard <id> 1`.
    try {
      const registre = ctx.atouts !== undefined ? ctx.atouts : JSON.parse(fs.readFileSync(path.join(ctx.racine || process.env.WARGAME_RACINE || ICI, 'etat', 'atouts.json'), 'utf8'));
      const parties = s.courses.filter((c) => c.sens === 'ordre' && c.part === tour && !c.perdu && !c.intercepte).sort((a, b) => a.id.localeCompare(b.id));
      const pris = s.courses.some((c) => c.intercepte === tour) ? null : ordreRetarde(registre, camp, parties, { tour })?.ordre;
      if (pris) {
        pris.arrive += 1; pris.retour += 1; pris.intercepte = tour;
        const m = (verite.messagers || []).find((x) => x.id === pris.id); if (m) m.arrive_au_tour = pris.arrive;
        for (const rr of [r, ...Object.values(r?.par_siege || {})]) for (const o of rr?.ordres || []) if (o.course === pris.id) { o.arrive = pris.arrive; o.note = `CORBEAU INTERCEPTÉ (atout adverse) : cet ordre arrive au tour ${pris.arrive}, un tour plus tard que prévu ; son camp l'ignore, ne le lui dis pas`; }
      }
    } catch { /* pas de registre des atouts : personne n'intercepte rien */ }
    for (const c of s.courses) if (c.sens === 'ordre' && !c.perdu && !c.introuvable && c.arrive === tour && c.part < tour) r.arrives.push({ course: c.id, parti: c.part, siege: c.siege, cible: c.cible, bataille: c.bataille, charge: c.charge, texte: c.texte });
    for (const c of s.courses) if (c.sens === 'ordre' && !c.perdu && !c.introuvable && c.arrive === tour) (s.recus ||= []).push({ recu: tour, parti: c.part, moyen: 'cavalier', course: c.id, cible: c.cible, bataille: c.bataille, texte: c.texte, charge: c.charge, ...(c.nouvelles?.length ? { nouvelles: c.nouvelles } : {}) });
    if (s.recus && s.recus.length > 60) s.recus = s.recus.slice(-60);
    s.courrier = r;
    res[camp] = r;
  }
  plisDuTour(verite, ctx, tour);
  return res;
}

// ------------------------------------------------------------------ les plis au camp d'en face
// Un souverain peut écrire au chef du camp adverse : la feuille du tour porte « plis »: [{ texte }] (un par tour). Le pli
// part avec un de SES cavaliers, sous drapeau blanc : il chevauche jusqu'où se tient le chef adverse (les portes fermées
// ne l'arrêtent pas : on lui prend son pli à la porte), le remet, et revient. Tant qu'il n'est pas rentré, c'est un
// cavalier de moins. Le camp qui reçoit le lit dans sa vue (« plis.recus ») ; il peut RETENIR le messager — un ordre en
// phrases, que l'arbitre juge (node outils/cavaliers.mjs retenu <id>). Un pli ne change rien par lui-même.
// verite.plis : { liste: [{ id, camp, siege, de_nom, vers_camp, vers_siege, vers_nom, texte, part, arrive, retour, … }], fait, n }
export function plisDuTour(verite, ctx, tour) {
  const R = reglages(ctx.echelle), sieges = ctx.partie?.sieges || {};
  const camps = [...new Set(Object.values(sieges).map((x) => x.camp).filter(Boolean))];
  const P = (verite.plis ||= { _: "ARBITRE SEUL. Les plis portés d'un camp à l'autre par un parlementaire (outils/cavaliers.mjs, plisDuTour). `perdu` : pris ou tué en route, le pli n'est pas remis ; `retenu` : le pli est remis, mais le camp qui l'a reçu garde le messager. Le camp qui l'a envoyé n'en sait rien : il le croit en route, puis sans nouvelles.", liste: [], fait: {}, n: 0 });
  for (const camp of camps) {
    if (P.fait[camp] === tour) continue;
    P.fait[camp] = tour;
    const souv = souverainsDe(ctx.partie, ctx.echelle, camp), autre = camps.find((c) => c !== camp);
    const cible = !autre ? null : souverainsDe(ctx.partie, ctx.echelle, autre).map((sg) => ({ siege: sg, pion: pionDuChef(verite, sg) })).find((x) => x.pion?.secteur) || null;
    for (const siege of souv) {
      const demande = (ctx.feuille(siege)?.plis || [])[0], texte = String(demande?.texte || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
      if (!texte) continue;
      const base = { id: `pli-${camp[0]}-${tour}-${++P.n}`, camp, siege, de_nom: sieges[siege]?.nom || siege, vers_camp: autre || null, vers_siege: cible?.siege || null, vers_nom: sieges[cible?.siege]?.nom || 'le chef adverse', texte, part: tour };
      const echec = (note) => P.liste.push({ ...base, echec: note });
      const moi = pionDuChef(verite, siege), ou = moi ? pied(ctx.carte, moi) : null;
      if (!cible) { echec("on ne sait pas où trouver le chef d'en face : le pli ne part pas"); continue; }
      if (!ou) { echec("on ne sait pas d'où part le messager : le pli ne part pas"); continue; }
      // les cavaliers qui restent à ce souverain une fois ses ordres partis
      const c0 = verite.cavaliers?.[camp]?.courrier, courrier = c0?.tour === tour ? (c0.siege === siege || !c0.siege ? c0 : c0.par_siege?.[siege]) : null;
      const reste = courrier ? courrier.libres_apres : libres(verite, camp, tour, R, siege, souv);
      if (reste <= 0) { echec('pas de cavalier libre : le pli ne part pas'); continue; }
      const ch = chevauchee(ctx.carte, verite, camp, ou, pied(ctx.carte, cible.pion), R, { parlementaire: true, depuis: moi, jusqua: cible.pion });
      if (!ch) { echec('aucun chemin à cheval jusqu\'au chef adverse (eau) : le pli ne part pas'); continue; }
      const delai = Math.round(ch.minutes / ctx.dureeMin), arrive = tour + delai, retour = tour + Math.max(1, Math.round((2 * ch.minutes) / ctx.dureeMin));
      P.liste.push({ ...base, arrive, retour, prevu: { arrive, retour }, minutes: ch.minutes, de: ou, vers: pied(ctx.carte, cible.pion), par: ch.par, ...(verite.horloge ? { horloge: { ...verite.horloge } } : {}) });
      if (courrier) courrier.libres_apres = reste - 1;
    }
  }
  if (P.liste.length > 80) P.liste = P.liste.slice(-80);
  return P;
}
// L'heure où le pli est remis : l'heure du départ (l'horloge du tour où il part) plus la chevauchée.
const heureDeRemise = (p) => {
  const h0 = Number(p.horloge?.heure), j0 = Number(p.horloge?.jour), min = Number(p.minutes);
  if (!Number.isFinite(h0) || !Number.isFinite(min)) return {};
  const t = h0 * 60 + min, jour = (Number.isFinite(j0) ? j0 : 1) + Math.floor(t / 1440), m = Math.round(t % 1440);
  return { remis_a: { jour, heure: Math.floor(m / 60), minute: m % 60, dit: `jour ${jour}, ${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` } };
};
/** Ce qu'un camp sait des plis (pour sa vue, bâtie à la fin du tour `tour`) : ceux qu'il a reçus, et le sort apparent des siens. */
export function plisPourLaVue(verite, camp, tour) {
  const liste = verite.plis?.liste || [], vu = tour + 1;      // la vue ouvre le tour suivant
  const recus = liste.filter((p) => p.vers_camp === camp && !p.echec && p.arrive <= vu && !(p.perdu && !p.retenu))
    .map((p) => ({ id: p.id, de: p.de_nom, texte: p.texte, parti_au_tour: p.part, recu_au_tour: Math.max(p.arrive, p.part + 1), ...heureDeRemise(p),
      messager: p.retenu ? 'retenu chez vous' : p.retour > vu ? 'attend, puis repart vers les siens' : 'reparti' }));
  const envoyes = liste.filter((p) => p.camp === camp).map((p) => {
    const rentre = (p.prevu?.retour ?? p.retour) <= vu;
    const etat = p.echec ? `n'est pas parti : ${p.echec}` : p.perdu || p.retenu ? (rentre ? "sans nouvelles : le cavalier n'est pas rentré" : 'en route') : rentre ? 'remis : le cavalier est rentré' : 'en route';
    return { id: p.id, siege: p.siege, vers: p.vers_nom, texte: p.texte, parti_au_tour: p.part, arrivee_prevue: p.echec ? null : p.prevu?.arrive ?? p.arrive, retour_prevu: p.echec ? null : p.prevu?.retour ?? p.retour, etat };
  });
  if (!recus.length && !envoyes.length) return null;
  return { recus: recus.slice(-10), envoyes: envoyes.slice(-10) };
}
/** Le sort de l'ordre n° rang du souverain ce tour : 'voix' | 'cavalier' (avec arrive) | 'aucun' | … ; null si ce camp ne joue pas aux cavaliers. */
export function sortDeLOrdre(courrier, partie, siege, rang) {
  const camp = partie.sieges?.[siege]?.camp, c0 = courrier?.[camp], c = c0?.siege === siege ? c0 : c0?.par_siege?.[siege];
  if (!c) return null;
  return c.ordres.find((x) => x.rang === rang) || null;
}
/** Ce qu'un camp sait de ses cavaliers (pour sa vue) : rien des cavaliers perdus, qu'il croit en route. */
// CE QUE LE SOUVERAIN SAIT D'UNE LETTRE : trois états, jamais « arrivée » sur la foi de l'heure prévue.
//   partie        le cavalier est en route ou sur le retour : on l'attend au tour dit ;
//   rentré        il est revenu : la lettre est donc arrivée (liste `rentres`) ;
//   non rentré    l'heure de son retour est passée et il n'est pas là : le souverain ne sait rien de plus, et peut douter.
// Une course perdue ne se dit pas : son camp ne l'apprend que par ce silence, après le délai du retour.
const courseDite = (c, tour) => {
  const vu = tour + 1, attendu = tourAttendu(c), enRetard = attendu < vu, k = vu - attendu;
  const ordre = c.texte || c.charge?.message?.mission || c.charge?.but || c.charge?.mission || null;
  return { id: c.id, siege: c.siege || null, vers: c.cible, ordre, parti_au_tour: c.part, arrive_au_tour: c.arrive, arrivee_prevue_au_tour: c.arrive, retour_prevu: enRetard ? null : attendu, attendu_au_tour: attendu,
    ...(enRetard ? { non_rentre: true, non_rentre_depuis_tours: k } : {}),
    etat: enRetard ? `cavalier NON RENTRÉ${k > 0 ? ` depuis ${k} tour${k > 1 ? 's' : ''}` : ''} (attendu au tour ${attendu}) : rien ne te dit que la lettre est arrivée` : `partie au tour ${c.part}, cavalier attendu de retour au tour ${attendu} — tant qu'il n'est pas rentré, tu ne sais pas si elle est arrivée`,
    trajet: [c.de, ...(c.par || [])] };
};
const rentresDits = (s, tour) => s.courses.filter((c) => c.sens === 'ordre' && c.remis != null && !c.perdu && !c.introuvable && c.remis >= tour - 1 && c.remis <= tour + 1)
  .map((c) => ({ id: c.id, siege: c.siege || null, vers: c.cible, ordre: c.texte || c.charge?.message?.mission || c.charge?.but || c.charge?.mission || null, parti_au_tour: c.part, rentre_au_tour: c.remis, etat: `cavalier rentré au tour ${c.remis} : la lettre est arrivée` }));
export function pourLaVue(verite, camp, tour, R, souverains = null) {
  const s = verite.cavaliers?.[camp];
  if (!s) return null;
  if (souverains && souverains.length > 1) {
    // la vue du camp est commune : le compte de chaque souverain y est rangé à son nom, la table montre à chacun le sien
    const par_siege = Object.fromEntries(souverains.map((sg) => [sg, { total: totalDe(verite, camp, R, sg, souverains), libres: libres(verite, camp, tour + 1, R, sg, souverains) }]));
    const tous = pourLaVue(verite, camp, tour, R);
    for (const sg of souverains) par_siege[sg].en_course = tous.en_course.filter((c) => (c.siege && souverains.includes(c.siege) ? c.siege : souverains[0]) === sg);
    return { ...tous, total: Object.values(par_siege).reduce((n, x) => n + x.total, 0), libres: Object.values(par_siege).reduce((n, x) => n + x.libres, 0), par_siege };
  }
  return { total: s.total, libres: libres(verite, camp, tour + 1, R), en_course: s.courses.filter((c) => c.sens === 'ordre' && (c.perdu || (c.remis == null && !c.introuvable))).map((c) => courseDite(c, tour)), rentres: rentresDits(s, tour) };      // une course attend une remise attestée ; passé le retour prévu, elle reste visible comme non rentrée
}

// ------------------------------------------------------------------ en ligne de commande
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const abs = (rel) => path.join(ICI, rel), lire = (rel) => JSON.parse(fs.readFileSync(abs(rel), 'utf8'));
  const verite = lire('etat/verite.json'), [cmd, id, n] = process.argv.slice(2);
  const toutes = () => Object.entries(verite.cavaliers || {}).filter(([k]) => !k.startsWith('_')).flatMap(([, s]) => s.courses);
  const stockDe = (c) => Object.entries(verite.cavaliers || {}).filter(([k]) => !k.startsWith('_')).map(([, s]) => s).find((s) => s.courses.includes(c));
  const pasRecu = (c) => { const s = stockDe(c); if (s?.recus) s.recus = s.recus.filter((x) => x.course !== c.id); };      // l'ordre n'a pas été remis : le commandant ne l'a pas
  const tourCourant = () => { try { return lire('partie.json').echelles.ville.tour; } catch { return null; } };
  const sauver = () => fs.writeFileSync(abs('etat/verite.json'), JSON.stringify(verite, null, 2) + '\n');
  if (!cmd) {
    for (const [camp, s] of Object.entries(verite.cavaliers || {})) {
      if (camp.startsWith('_')) continue;
      console.log(`${camp.toUpperCase()} — ${s.total} cavaliers du souverain`);
      for (const c of s.courses.slice(-30)) console.log(`  ${c.id} [${c.sens}] parti ${c.part}, arrive ${c.arrive}, de retour ${c.retour}${c.perdu ? ' — PERDU' : ''}${c.introuvable ? ' — N\'A PAS TROUVÉ LE COMMANDANT' : ''}${c.remis ? ` — a parlé au tour ${c.remis}` : ''} : ${c.sens === 'ordre' ? `vers ${c.cible} — ${c.texte}` : `rapport de ${c.bataille}`}`);
      const t = tourCourant(), dus = t == null || !reglages((() => { try { return lire('echelles/ville.json'); } catch { return {}; } })()).bulles ? [] : aDireCeTour(s, t);
      if (dus.length) {
        console.log(`  CAVALIERS QUI PARLERONT À LA FIN DU TOUR ${t} — dis pour chacun ce qu'il a VU LUI-MÊME en route (deux lignes au plus, ou rien) : node outils/cavaliers.mjs vu <id> "…"`);
        for (const c of dus) console.log(`    ${ligneArbitre(c)}`);
      }
    }
  } else if ((cmd === 'perdu' || cmd === 'retenu') && String(id || '').startsWith('pli-')) {
    const p = (verite.plis?.liste || []).find((x) => x.id === id);
    if (!p || p.echec) { console.error(`Pli « ${id} » inconnu, ou jamais parti.`); process.exit(1); }
    if (cmd === 'perdu') { p.perdu = true; delete p.retenu; console.log(`${id} : le parlementaire est pris ou tué en route. Le pli N'EST PAS remis ; son camp le croit en route, puis sans nouvelles.`); }
    else { p.retenu = true; console.log(`${id} : le pli est remis, le messager est RETENU par ${p.vers_nom}. Son camp le croit en route, puis sans nouvelles : c'est un cavalier de moins. Retenir un parlementaire est une parole trahie : juge ce qu'il en coûte.`); }
    sauver();
  } else if (cmd === 'perdu' || cmd === 'retard') {
    const c = toutes().find((x) => x.id === id);
    if (!c) { console.error(`Course « ${id} » inconnue.`); process.exit(1); }
    if (cmd === 'perdu') { c.perdu = true; if (c.arrive >= (tourCourant() ?? Infinity)) pasRecu(c); const m = (verite.messagers || []).find((x) => x.id === id); if (m) m.sort = 'perdu'; console.log(`${id} : perdu. Sa charge n'arrivera pas ; son camp le croit en route.`); }
    else { const k = Math.max(1, Number(n) || 1); c.arrive += k; c.retour += k; const m = (verite.messagers || []).find((x) => x.id === id); if (m) m.arrive_au_tour = c.arrive; console.log(`${id} : arrivera au tour ${c.arrive}.`); }
    sauver();
  } else if (cmd === 'vu' || cmd === 'introuvable') {
    const c = toutes().find((x) => x.id === id);
    if (!c) { console.error(`Course « ${id} » inconnue.`); process.exit(1); }
    if (c.remis) { console.error(`${id} a déjà parlé au tour ${c.remis} : ce qu'il a dit ne se corrige plus.`); process.exit(1); }
    const texte = deuxLignes(process.argv.slice(5).length ? process.argv.slice(4).join(' ') : n);
    if (cmd === 'introuvable') {
      if (c.sens !== 'ordre') { console.error(`${id} porte un rapport, pas un ordre : seul un cavalier du souverain peut ne pas trouver le commandant.`); process.exit(1); }
      if (!texte) { console.error('Dis ce qu\'il a vu et entendu là où il cherchait : introuvable <id> "…"'); process.exit(1); }
      c.introuvable = true; pasRecu(c);
      const m = (verite.messagers || []).find((x) => x.id === id); if (m) m.sort = 'retardé';      // son camp le croit en route jusqu'à son retour
    }
    if (texte) c.vu_en_route = texte; else delete c.vu_en_route;
    console.log(cmd === 'introuvable' ? `${id} : n'a pas trouvé le commandant. L'ordre N'EST PAS REMIS (ne l'applique pas) ; il reviendra au tour ${Math.max(c.retour, c.arrive + 1)} dire : « ${texte} »` : texte ? `${id} dira à l'arrivée : « ${texte} »` : `${id} : ne dira rien de la route.`);
    sauver();
  } else if (cmd === 'confier') {
    // node outils/cavaliers.mjs confier <camp> <bataille> <fichier.json | "texte"> : écrit etat/batailles/dit-<camp>-<bataille>.json,
    // que outils/vues.mjs attache au cavalier de la bataille (et au cavalier du souverain qui attend la réponse).
    const camp = id, bat = n, source = process.argv.slice(5).join(' '), t = tourCourant();
    if (!camp || !bat || !source || t == null) { console.error('confier <camp> <bataille> <fichier.json | "texte">'); process.exit(1); }
    let brut = source;
    if (fs.existsSync(source)) { const j = JSON.parse(fs.readFileSync(source, 'utf8')); brut = j.rapport ?? j; }
    const dit = normaliserDit(brut);
    if (!dit) { console.error('Rien à confier : il faut « texte », « intention » ou « demande ».'); process.exit(1); }
    fs.mkdirSync(abs('etat/batailles'), { recursive: true });
    const cible = abs(`etat/batailles/dit-${camp}-${bat}.json`), temporaire = `${cible}.${process.pid}.${crypto.randomUUID()}.tmp`;
    fs.writeFileSync(temporaire, JSON.stringify({ _: 'Ce que le commandant de cette bataille confie à un cavalier, écrit au début du tour dit (outils/rapports.mjs).', tour: t, ...dit }, null, 1) + '\n');
    fs.renameSync(temporaire, cible);      // remplacement atomique : une lecture concurrente ne voit jamais un fichier tronqué
    console.log(`Confié pour le tour ${t} : etat/batailles/dit-${camp}-${bat}.json`);
  } else { console.error('Commandes : (rien) | perdu <id> | retard <id> <n> | vu <id> "…" | introuvable <id> "…" | confier <camp> <bataille> <fichier | "texte">'); process.exit(1); }
}
