// Le commandement par cavaliers (livret, chapitre 13 bis). Pour un camp inscrit dans echelles/ville.json →
// « commandants.camps » ET rangé en batailles (etat/batailles.json) :
//   - le souverain (le siège qui n'est le lieutenant de personne) n'a plus de plafond d'ordres : un ordre part à la
//     VOIX si sa cible est dans son secteur, sinon il lui faut un CAVALIER libre, qui met le temps du trajet ;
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
import { aDireCeTour, deuxLignes, ligneArbitre, normaliserDit } from './rapports.mjs';
import { lieutenantsEffectifs, souverainsDe } from './sieges.mjs';
import { ordreRetarde } from './atouts-info.mjs';
export { souverainsDe };

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DEFAUT = { camps: [], cavaliers_du_souverain: 2, cavaliers_par_achat: 2, kmh: { route: 12, ville: 6, ruelle: 4 }, trouver_min: 10, ordres_du_souverain: 12, rapports_gardes: 3, bulles: false };      // bulles : les rapports sont livrés à part, par la voix des cavaliers, et le compte rendu de l'arbitre est réduit (outils/rapports.mjs)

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

export function pied(carte, p) {
  const s = carte.secteurs.find((x) => x.id === p?.secteur);
  if (!p || !s) return p?.secteur || null;
  if (s.nature !== 'eau') return s.id;
  const x = p.x ?? s.centre[0], y = p.y ?? s.centre[1];
  return carte.secteurs.filter((k) => k.nature !== 'eau' && k.centre && !k.dedans).sort((a, b) => Math.hypot(a.centre[0] - x, a.centre[1] - y) - Math.hypot(b.centre[0] - x, b.centre[1] - y))[0]?.id || s.id;
}

// ------------------------------------------------------------------ la chevauchée
/** Minutes à cheval d'un secteur à un autre, et les secteurs traversés ; null s'il n'y a pas de chemin. */
export function chevauchee(carte, verite, camp, de, vers, R, { parlementaire = false } = {}) {
  if (!de || !vers) return null;
  if (de === vers) return { minutes: 0, par: [] };
  const nature = new Map(carte.secteurs.map((s) => [s.id, s.nature]));
  const assaillant = (verite.assaillant || 'noirs') === camp;
  const fermee = (a, b) => {
    const p = Object.values(verite.portes || {}).find((x) => [x.dedans, x.dehors].includes(a) && [x.dedans, x.dehors].includes(b));
    return !!p && assaillant && !parlementaire && (p.points > 0) && (p.etat === 'fermee' || p.muree);     // le défenseur passe ses propres portes ; un parlementaire remet son pli à la porte, qui le fait suivre
  };
  const dist = { [de]: 0 }, prec = {}, vus = new Set();
  for (;;) {
    let u = null;
    for (const k in dist) if (!vus.has(k) && (u === null || dist[k] < dist[u])) u = k;
    if (u === null || u === vers) break;
    vus.add(u);
    for (const l of carte.liens) {
      const autre = l.de === u ? l.vers : l.vers === u ? l.de : null;
      if (!autre || l.par === 'eau' || nature.get(autre) === 'eau') continue;
      if (l.par === 'porte' && fermee(l.de, l.vers)) continue;
      const kmh = ['route', 'chemin', 'greve'].includes(l.par) ? R.kmh.route : l.par === 'ruelle' ? R.kmh.ruelle : R.kmh.ville;
      const t = dist[u] + ((l.distance_m || 500) / 1000 / kmh) * 60 * ((verite.secteurs?.[autre]?.feu || 0) >= 2 ? 2 : 1);
      if (dist[autre] === undefined || t < dist[autre]) { dist[autre] = t; prec[autre] = u; }
    }
  }
  if (dist[vers] === undefined) return null;
  const par = [];
  for (let k = vers; prec[k]; k = prec[k]) par.unshift(k);
  return { minutes: Math.round(dist[vers] + R.trouver_min), par };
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
  const pris = s.courses.filter((c) => c.sens === 'ordre' && duSiege(c, siege, souverains) && (c.perdu || c.retour > tour)).length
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
      if (cible.id === moi?.id || (moi && cible.secteur === moi.secteur)) { (s.recus ||= []).push({ recu: tour, parti: tour, moyen: 'voix', cible: cible.id, bataille: bat?.id || null, texte: texteOrdre(o), charge: o }); return r.ordres.push({ ...base, moyen: 'voix' }); }
      if (/signal/i.test(`${o.quand || ''}`)) return r.ordres.push({ ...base, moyen: 'signal', note: 'part sans délai si le signal est donné et peut être perçu : à toi de juger' });
      if (!moi) return r.ordres.push({ ...base, moyen: 'arbitre', note: 'on ne sait pas où est le souverain' });
      if (/dragon/.test(moi.type || '') && /vol/.test(moi.posture || '') && o.porte_par_dragon) return r.ordres.push({ ...base, moyen: 'dragon', note: 'le souverain le porte lui-même à dos de dragon (livret : le dragon messager)' });
      const ch = chevauchee(ctx.carte, verite, camp, r.ou, cible.secteur, R);
      if (!ch) return r.ordres.push({ ...base, moyen: 'aucun', note: `aucun chemin à cheval de ${r.ou} à ${cible.secteur} (porte fermée, eau) : l'ordre ne part pas` });
      if (reste <= 0) return r.ordres.push({ ...base, moyen: 'aucun', note: "pas de cavalier libre : l'ordre ne part pas" });
      reste--;
      const delai = Math.round(ch.minutes / ctx.dureeMin), id = `cav-${camp[0]}-${tour}-${++s.n}`;
      const course = { id, sens: 'ordre', camp, siege, part: tour, arrive: tour + delai, retour: tour + Math.max(1, Math.round((2 * ch.minutes) / ctx.dureeMin)), ...(verite.horloge ? { horloge: { ...verite.horloge } } : {}), minutes: ch.minutes, de: r.ou, vers: cible.secteur, par: ch.par, cible: cible.id, bataille: bat?.id || null, rang: rang + 1, charge: o, texte: texteOrdre(o) };
      course.prevu = { arrive: course.arrive, retour: course.retour };      // ce que le camp attend : un retard décidé par l'arbitre n'y touche pas
      s.courses.push(course);
      // dessiné sur la carte de son camp par la voie des messagers (outils/vues.mjs)
      const centre = (id_) => ctx.carte.secteurs.find((x) => x.id === id_)?.centre;
      (verite.messagers ||= []).push({ id, camp, siege, porteur: 'cavalier', nom: 'Cavalier du souverain', vers: cible.id, ordre: course.texte, parti_au_tour: tour, arrive_au_tour: course.arrive, sort: 'en route', x: moi.x ?? centre(moi.secteur)?.[0], y: moi.y ?? centre(moi.secteur)?.[1], trajet: [r.ou, ...ch.par].map(centre).filter(Boolean) });
      r.ordres.push({ ...base, moyen: 'cavalier', course: id, minutes: ch.minutes, arrive: course.arrive, par: ch.par });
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
    for (const c of s.courses) if (c.sens === 'ordre' && !c.perdu && !c.introuvable && c.arrive === tour) (s.recus ||= []).push({ recu: tour, parti: c.part, moyen: 'cavalier', course: c.id, cible: c.cible, bataille: c.bataille, texte: c.texte, charge: c.charge });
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
      const ch = chevauchee(ctx.carte, verite, camp, ou, pied(ctx.carte, cible.pion), R, { parlementaire: true });
      if (!ch) { echec('aucun chemin à cheval jusqu\'au chef adverse (eau) : le pli ne part pas'); continue; }
      const delai = Math.round(ch.minutes / ctx.dureeMin), arrive = tour + delai, retour = tour + Math.max(1, Math.round((2 * ch.minutes) / ctx.dureeMin));
      P.liste.push({ ...base, arrive, retour, prevu: { arrive, retour }, minutes: ch.minutes, de: ou, vers: pied(ctx.carte, cible.pion), par: ch.par, ...(verite.horloge ? { horloge: { ...verite.horloge } } : {}) });
      if (courrier) courrier.libres_apres = reste - 1;
    }
  }
  if (P.liste.length > 80) P.liste = P.liste.slice(-80);
  return P;
}
/** Ce qu'un camp sait des plis (pour sa vue, bâtie à la fin du tour `tour`) : ceux qu'il a reçus, et le sort apparent des siens. */
export function plisPourLaVue(verite, camp, tour) {
  const liste = verite.plis?.liste || [], vu = tour + 1;      // la vue ouvre le tour suivant
  const recus = liste.filter((p) => p.vers_camp === camp && !p.echec && p.arrive <= vu && !(p.perdu && !p.retenu))
    .map((p) => ({ id: p.id, de: p.de_nom, texte: p.texte, parti_au_tour: p.part, recu_au_tour: Math.max(p.arrive, p.part + 1),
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
  return { total: s.total, libres: libres(verite, camp, tour + 1, R), en_course: s.courses.filter((c) => c.sens === 'ordre' && (c.perdu || c.retour > tour + 1)).map((c) => ({ id: c.id, siege: c.siege || null, vers: c.cible, ordre: c.texte, parti_au_tour: c.part, arrive_au_tour: c.arrive, retour_prevu: c.perdu ? null : c.retour, trajet: [c.de, ...(c.par || [])] })) };      // trajet : les secteurs traversés, pour le dessiner en route (page/table.js)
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
    fs.writeFileSync(abs(`etat/batailles/dit-${camp}-${bat}.json`), JSON.stringify({ _: 'Ce que le commandant de cette bataille confie à un cavalier, écrit au début du tour dit (outils/rapports.mjs).', tour: t, ...dit }, null, 1) + '\n');
    console.log(`Confié pour le tour ${t} : etat/batailles/dit-${camp}-${bat}.json`);
  } else { console.error('Commandes : (rien) | perdu <id> | retard <id> <n> | vu <id> "…" | introuvable <id> "…" | confier <camp> <bataille> <fichier | "texte">'); process.exit(1); }
}
