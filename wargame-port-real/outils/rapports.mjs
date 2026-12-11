// Ce que DIT un cavalier quand il arrive (livret, chapitre 13 bis). Une course (outils/cavaliers.mjs) ne portait qu'un
// état chiffré ; elle porte désormais des paroles, en DEUX VOIX qu'on ne mélange jamais :
//
//   1. ce que le COMMANDANT a confié — écrit par le commandant de la bataille (l'IA du lieutenant) avec ce qu'il sait
//      à l'heure du départ : où il est, ses pertes, l'ennemi vu, l'état de la troupe, son intention, ce qu'il demande ;
//   2. ce que le CAVALIER a vu lui-même en route — écrit par l'arbitre, deux lignes au plus, ou rien.
//
// Deux sortes de courses parlent :
//   - le RAPPORT d'une bataille (sens « rapport ») : le cavalier du commandant part vers le souverain ;
//   - le RETOUR d'un cavalier du souverain (sens « ordre ») : il a porté un ordre, il revient avec la réponse du
//     commandant (« reçu, j'exécute »), ou sans l'avoir trouvé (il ne dit alors que ce qu'il a vu et entendu).
// S'y ajoute la parole DE VIVE VOIX d'un commandant qui se tient dans le quartier du souverain (aucune course).
//
// LE TEMPS. Un commandant écrit en même temps que ses ordres, au début du tour E, avec ce qu'il sait à la fin du tour
// E-1. Son texte s'attache donc à la course de rapport partie au tour E-1, et au cavalier du souverain arrivé chez lui
// au tour E-1. Une course ne parle qu'une fois le texte écrit :
//   - un rapport est REMIS à la fin du tour max(arrivée, départ + 1) ;
//   - À L'OUVERTURE, le cavalier de chaque bataille part dès le premier calcul des vues (outils/vues.mjs) : ce que le
//     commandant écrit au tour 1 part avec lui ;
//   - SANS CAVALIER POUR LE PORTER (cavalier pas rentré), ce que le commandant a écrit au
//     début du tour E ATTEND le cavalier qui part à la fin de ce même tour E : il l'emporte tel quel (la bulle le dit :
//     « écrit au début du tour E ») et parle dès son arrivée, sans attendre un tour de plus. Si ce cavalier est encore en
//     route au début du tour E+1, le commandant lui confie son texte du tour E+1, plus frais, à la place ;
//   - UN TEXTE, UNE BULLE : ce qu'un commandant écrit part avec son propre cavalier ; le cavalier du souverain qui rentre
//     au même moment dit seulement que l'ordre est remis et renvoie à ce rapport (« reponse_dans »). Faute de rapport,
//     c'est lui qui porte la réponse — un seul, s'ils sont plusieurs ;
//   - un cavalier du souverain rend compte à la fin du tour max(retour, arrivée + 1).
// LE SOUVERAIN EST SOIT EN RECONNAISSANCE, SOIT À SON QUARTIER GÉNÉRAL, jamais les deux dans le même tour. Monté sur son
// dragon en reconnaissance, il ne reçoit aucun cavalier et n'envoie aucun ordre : les rapports l'attendent et lui sont
// remis à son retour, dans l'ordre d'arrivée, datés de leur départ d'origine (« attendait_depuis_tour » sur la bulle).
// Un cavalier perdu ne parle jamais : son camp le croit en route, puis compte les tours de silence (« attendus »).
//
// OÙ CELA S'ÉCRIT.
//   - le commandant : etat/batailles/dit-<camp>-<bataille>.json  { tour, texte, intention, demande }
//     (posé par la table d'après le champ « rapport » de sa feuille ; `node outils/cavaliers.mjs confier …` à la main) ;
//   - l'arbitre : `node outils/cavaliers.mjs vu <course> "…"` et `… introuvable <course> "…"` ;
//   - le réglage : echelles/ville.json, « commandants.bulles » (relu à chaque tour). Éteint : les bulles sont quand
//     même calculées et rangées dans la vue, mais le dossier ne demande rien à l'arbitre et son compte rendu reste entier ;
//   - le résultat : verite.cavaliers.<camp>.bulles (arbitre), recopié dans la vue du camp, `cavaliers.rapports`
//     (les bulles remises) et `cavaliers.attendus` (qui est en route, attendu quand, silencieux depuis combien de tours).
//
// Ce module ne lit ni n'écrit aucun fichier : outils/vues.mjs et outils/cavaliers.mjs s'en servent.

const court = (t, n) => { const s = String(t ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
/** Deux lignes au plus : ce que le cavalier a vu en route. */
export const deuxLignes = (t) => court(String(t ?? '').split(/\n/).map((l) => l.trim()).filter(Boolean).slice(0, 2).join('\n'), 320);

/** Ce qu'un commandant confie : { texte, intention, demande } nettoyés ; null s'il n'a rien dit. Longueur libre, bornée large. */
export function normaliserDit(brut) {
  if (brut == null) return null;
  const o = typeof brut === 'string' ? { texte: brut } : brut;
  const d = { texte: court(o.texte, 2400), intention: court(o.intention, 500), demande: court(o.demande, 500) };
  // les ordres qu'il vient de donner à sa bataille voyagent avec son rapport : le souverain ne les apprend que par là
  const ordres = (Array.isArray(o.ordres) ? o.ordres : []).map((x) => court(x, 220)).filter(Boolean).slice(0, 8);
  if (!d.texte && !d.intention && !d.demande && !ordres.length) return null;
  return { ...Object.fromEntries(Object.entries(d).filter(([, v]) => v)), ...(ordres.length ? { ordres } : {}) };
}

const prevuArrive = (c) => c.prevu?.arrive ?? c.arrive, prevuRetour = (c) => c.prevu?.retour ?? c.retour;
/** Le tour à la fin duquel une course parle (voir « LE TEMPS »). */
const dejaEcrit = (c) => c.dit?.ecrit_au_tour != null && c.dit.ecrit_au_tour <= c.part;      // le texte attendait ce cavalier : il part avec
export const tourDeRemise = (c) => (c.sens === 'rapport' ? (dejaEcrit(c) ? c.arrive : Math.max(c.arrive, c.part + 1)) : Math.max(c.retour, c.arrive + 1));
/** Le même, tel que le camp l'attend : un retard ou une perte décidés par l'arbitre n'y paraissent pas. */
export const tourAttendu = (c) => (c.sens === 'rapport' ? (dejaEcrit(c) ? prevuArrive(c) : Math.max(prevuArrive(c), c.part + 1)) : Math.max(prevuRetour(c), prevuArrive(c) + 1));
const pourBataille = (c, b) => c.bataille === b.id || (b.membres || []).includes(c.cible);

/**
 * Attache ce qu'un commandant a écrit au début du tour `tour` aux cavaliers qui sont alors auprès de lui : le sien,
 * parti au tour d'avant avec son rapport, et celui du souverain, arrivé au tour d'avant avec un ordre.
 * UN TEXTE, UNE BULLE : le texte va à son propre cavalier ; à défaut à UN cavalier du souverain ; à défaut (et si le
 * commandant n'est pas auprès du souverain, opt.aupres) il attend le cavalier qui part à la fin de ce tour.
 * Rend { rapport: id|null, reponses: [ids], attend: id|null } ; rien ne s'attache deux fois.
 */
export function confier(s, bataille, tour, brut, opt = {}) {
  const dit = normaliserDit(brut), fait = { rapport: null, reponses: [], attend: null };
  if (!dit) return fait;
  const vivantes = (s.courses || []).filter((c) => !c.perdu && !c.remis);
  const sien = vivantes.find((c) => c.sens === 'rapport' && c.bataille === bataille.id && c.part === tour - 1);
  // un texte qui attendait ce cavalier depuis le tour d'avant cède la place au plus frais
  if (sien && (!sien.dit || sien.dit.ecrit_au_tour < tour)) sien.dit = { ...dit, ecrit_au_tour: tour };
  if (sien) fait.rapport = sien.id;
  const duSouverain = vivantes.filter((c) => c.sens === 'ordre' && pourBataille(c, bataille) && !c.introuvable && c.arrive === tour - 1);
  let porteur = sien ? 'bulle-' + sien.id : null;
  for (const c of duSouverain) {
    if (c.reponse || c.reponse_dans) { porteur ||= c.reponse ? 'bulle-' + c.id : c.reponse_dans; continue; }
    if (porteur) c.reponse_dans = porteur;
    else { c.reponse = { ...dit, ecrit_au_tour: tour }; porteur = 'bulle-' + c.id; }
    fait.reponses.push(c.id);
  }
  if (!porteur && !opt.aupres) {
    const prochain = vivantes.find((c) => c.sens === 'rapport' && c.bataille === bataille.id && c.part === tour);
    if (prochain) { if (!prochain.dit) prochain.dit = { ...dit, ecrit_au_tour: tour }; fait.attend = prochain.id; }
  }
  return fait;
}

/** Les courses qui parleront à la fin de ce tour : celles dont l'arbitre peut encore dire ce que le cavalier a vu. */
export const aDireCeTour = (s, tour) => (s?.courses || []).filter((c) => !c.perdu && !c.remis && tourDeRemise(c) <= tour).sort((a, b) => tourDeRemise(a) - tourDeRemise(b));      // dans l'ordre d'arrivée

/** Les ordres du souverain pour cette bataille qui n'étaient pas arrivés quand le rapport a été écrit (vu du souverain). */
function ordresPasEncoreRecus(s, c, tour) {
  return (s.courses || []).filter((o) => o.sens === 'ordre' && o.bataille && o.bataille === c.bataille && o.part <= tour && prevuArrive(o) > c.part)
    .map((o) => ({ course: o.id, parti_au_tour: o.part, ordre: o.texte }));
}

/**
 * Remet les rapports dus à la fin de ce tour. ctx : { nomBataille(id), chefDe(id), lieu(secteur) → {secteur, nom, x, y},
 * souverain: {secteur, nom, x, y}, heure(horloge) → texte, releve(course) → texte|null }.
 * Marque les courses « remis » et ajoute les bulles à s.bulles (les quarante dernières sont gardées). Rend les nouvelles.
 */
/** « du capitaine », « de ser Harys », « d'Otto » : le français, pas « de le ». */
const deQui = (nom) => !nom ? 'de la bataille' : /^le /i.test(nom) ? 'du ' + nom.slice(3) : /^les /i.test(nom) ? 'des ' + nom.slice(4) : /^[aeiouyhéèê]/i.test(nom) ? "d'" + nom : 'de ' + nom;


/** La dernière lettre du souverain que la bataille avait reçue au départ de ce rapport (registre s.recus), dite en clair. */
function lettreEnMain(s, c) {
  const r = (s.recus || []).filter((x) => x.bataille && x.bataille === c.bataille && x.recu <= c.part).sort((a, b) => a.recu - b.recu || a.parti - b.parti).at(-1);
  if (!r) return null;
  const n = c.part - r.recu;
  return { parti_au_tour: r.parti, recu_au_tour: r.recu, moyen: r.moyen || null,
    texte: `J'ai en main votre lettre partie au tour ${r.parti}, reçue au tour ${r.recu}${r.moyen === 'voix' ? ' (de vive voix)' : ''} ; aucune autre ne m'est parvenue depuis${n > 0 ? ` (${n} tour${n > 1 ? 's' : ''})` : ''}.` };
}
export function remettre(s, tour, ctx) {
  const neuves = [];
  // LE SOUVERAIN EN RECONNAISSANCE (ctx.absent) : monté sur son dragon, il ne reçoit personne. Les cavaliers l'attendent au
  // quartier général ; ils parleront à son retour, dans l'ordre d'arrivée, avec leur heure de départ d'origine.
  if (ctx.absent) { s.bulles ||= []; return neuves; }
  // une partie commencée avant les bulles : les courses déjà rentrées aux tours d'avant ne se mettent pas à parler d'un coup
  if (!s.bulles) for (const c of s.courses || []) if (!c.remis && !c.perdu && tourDeRemise(c) < tour) c.remis = tourDeRemise(c);
  for (const c of aDireCeTour(s, tour)) {
    const base = {
      id: `bulle-${c.id}`, course: c.id, remis_au_tour: tour, parti_au_tour: c.part, heure_depart: c.horloge ? ctx.heure(c.horloge) : null,
      bataille: c.bataille || null, bataille_nom: c.bataille ? ctx.nomBataille(c.bataille) : null, commandant_nom: c.bataille ? ctx.chefDe(c.bataille) : null,
      arrive_a: ctx.souverain, cavalier: c.vu_en_route ? deuxLignes(c.vu_en_route) : null,
      ...(tourDeRemise(c) < tour ? { attendait_depuis_tour: tourDeRemise(c) } : {}),      // il attendait le souverain au quartier général
    };
    if (c.sens === 'rapport') {
      const avant = ordresPasEncoreRecus(s, c, tour), enMain = c.bataille ? lettreEnMain(s, c) : null;
      neuves.push({ ...base, genre: 'rapport', qui: `Le cavalier ${deQui(base.commandant_nom)}`, vient_de: ctx.lieu(c.de),
        commandant: c.dit ? { texte: c.dit.texte || null, intention: c.dit.intention || null, demande: c.dit.demande || null, ...(c.dit.ordres?.length ? { ordres: c.dit.ordres } : {}), ...(dejaEcrit(c) ? { ecrit_au_tour: c.dit.ecrit_au_tour } : {}) } : null,
        releve: ctx.releve?.(c) || null, ...(enMain ? { lettre_en_main: enMain } : {}), ...(avant.length ? { ecrit_avant_ordre: avant } : {}) });
    } else {
      const trouve = !c.introuvable;
      // il revient de là où il a porté l'ordre ; l'heure dite est celle où il a quitté le souverain
      neuves.push({ ...base, genre: 'retour', qui: 'Votre cavalier', vient_de: ctx.lieu(c.vers), ordre: c.texte, trouve,
        commandant: trouve && c.reponse ? { texte: c.reponse.texte || null, intention: c.reponse.intention || null, demande: c.reponse.demande || null,
          ...(c.reponse.ecrit_au_tour != null ? { ecrit_au_tour: c.reponse.ecrit_au_tour } : {}), ...(c.reponse.ordres?.length ? { ordres: c.reponse.ordres } : {}) } : null,
        ...(trouve && c.reponse_dans ? { reponse_dans: c.reponse_dans } : {}) });
    }
    c.remis = tour;
    delete c.dit; delete c.reponse;
  }
  s.bulles = [...(s.bulles || []), ...neuves].slice(-40);
  return neuves;
}

/** La parole de vive voix d'un commandant qui se tient auprès du souverain : une bulle sans course, une fois par tour. */
export function deViveVoix(s, bataille, tour, brut, ctx) {
  const dit = normaliserDit(brut), id = `bulle-voix-${bataille.id}-${tour}`;
  if (!dit || (s.bulles || []).some((b) => b.id === id)) return null;
  const b = { id, course: null, genre: 'voix', remis_au_tour: tour, parti_au_tour: tour, heure_depart: null, bataille: bataille.id, bataille_nom: bataille.nom, commandant_nom: bataille.chef?.nom || null,
    qui: bataille.chef?.nom || 'Le commandant', vient_de: ctx.souverain, arrive_a: ctx.souverain, cavalier: null,
    commandant: { texte: dit.texte || null, intention: dit.intention || null, demande: dit.demande || null, ...(dit.ordres?.length ? { ordres: dit.ordres } : {}) } };
  s.bulles = [...(s.bulles || []), b].slice(-40);
  return b;
}

/**
 * Qui est en route, vu du camp : ses propres cavaliers (partis avec un ordre) et le cavalier de chaque bataille.
 * Un cavalier perdu y reste « en route », puis « sans nouvelles » : `silence_tours` compte les tours passés depuis
 * l'heure où on l'attendait. batailles : [{id, nom, chef:{nom}}] ; dernier(id) → tour du dernier rapport reçu, ou null.
 */
export function attendus(s, tour, batailles, dernier) {
  const etatDe = (c) => { const t = tourAttendu(c), silence = Math.max(0, tour - t + 1); return { attendu_au_tour: t, silence_tours: silence, etat: silence > 0 ? 'sans nouvelles' : 'en route' }; };
  const enRoute = (s?.courses || []).filter((c) => !c.remis);
  const miens = enRoute.filter((c) => c.sens === 'ordre').map((c) => ({ id: c.id, genre: 'retour', vers: c.cible, bataille: c.bataille || null, ordre: c.texte, parti_au_tour: c.part, arrivee_prevue_au_tour: prevuArrive(c), ...etatDe(c) }));
  const leurs = batailles.map((b) => {
    // le dernier cavalier parti de cette bataille ; un cavalier perdu est remplacé au bout de trois tours (cavaliers.mjs)
    const c = enRoute.filter((x) => x.sens === 'rapport' && x.bataille === b.id).sort((x, y) => y.part - x.part)[0];
    const d = dernier(b.id);
    const jamais = !(s?.courses || []).some((x) => x.sens === 'rapport' && x.bataille === b.id);      // aucun cavalier n'est encore parti de cette bataille
    return { bataille: b.id, nom: b.nom, commandant: b.chef?.nom || '', dernier_rapport_au_tour: d ?? null, sans_rapport_depuis_tours: d == null ? null : Math.max(0, tour - d), ...(jamais ? { premier_cavalier_a_venir: true } : {}),
      ...(c ? { cavalier: c.id, parti_au_tour: c.part, ...etatDe(c) } : { cavalier: null, attendu_au_tour: null, silence_tours: 0, etat: 'aucun cavalier en route' }) };
  });
  return { les_miens: miens, des_batailles: leurs };
}

/** Pour l'arbitre : une ligne par course qui parlera à la fin de ce tour. */
export function ligneArbitre(c) {
  const trajet = [c.de, ...(c.par || [])].join(' → ') || c.de || '?';
  const quoi = c.sens === 'rapport' ? `rapport de la bataille ${c.bataille}, vers le souverain` : `cavalier du souverain, de retour de ${c.vers} (ordre : ${c.texte})`;
  const dit = c.sens === 'rapport' ? (c.dit ? 'le commandant a écrit' : 'le commandant n\'a encore rien écrit') : c.introuvable ? 'N\'A PAS TROUVÉ le commandant' : c.reponse ? 'le commandant a répondu' : 'pas encore de réponse';
  return `${c.id} — ${quoi} ; parti au tour ${c.part}, par ${trajet} ; ${dit} ; vu en route : ${c.vu_en_route ? '« ' + deuxLignes(c.vu_en_route).replace(/\n/g, ' / ') + ' »' : 'RIEN D\'ÉCRIT'}`;
}

/** Le bloc du dossier du tour (outils/preparer.mjs) : les cavaliers dont l'arbitre doit dire ce qu'ils ont vu en route. */
export function blocDossier(s, tour, bulles) {
  if (!bulles) return [];      // réglage « commandants.bulles » éteint : l'arbitre raconte encore les rapports lui-même
  if (bulles === 'reconnaissance') return ["**LE SOUVERAIN EST EN RECONNAISSANCE CE TOUR** : il ne reçoit aucun cavalier (ceux qui arrivent l'attendent au quartier général et parleront à son retour, dans l'ordre d'arrivée) et aucun de ses ordres ne part. Son compte rendu de ce tour est ce qu'il voit depuis son dragon."];
  const marque = '**RAPPORTS EN BULLES.** Les nouvelles des batailles arrivent à ce camp par la bouche de ses cavaliers, affichées à part : son compte rendu est RÉDUIT à ce que le souverain voit lui-même, à ce qui est public, et aux ordres non partis.';
  const dus = aDireCeTour(s, tour);
  if (!dus.length) return [marque, 'Aucun cavalier ne rend compte au souverain à la fin de ce tour.'];
  return [marque, "**POUR L'ARBITRE PRINCIPAL (ou l'arbitre unique) — CAVALIERS QUI PARLERONT AU SOUVERAIN À LA FIN DE CE TOUR.** Ce que le commandant leur a confié est déjà écrit, ou le sera sans toi. Toi, dis pour chacun ce qu'il a VU LUI-MÊME sur son chemin — deux lignes au plus, rien s'il n'a rien vu : `node outils/cavaliers.mjs vu <id> \"…\"`. Un cavalier du souverain qui n'a pas pu joindre le commandant : `node outils/cavaliers.mjs introuvable <id> \"ce qu'il a vu et entendu\"`.",
    ...dus.map((x) => '- ' + ligneArbitre(x))];
}

/** Le relevé d'un rapport : ce qu'il porte de chiffré, en une ligne, pour la bulle (la carte, elle, reçoit tout le détail). */
export function releveRapport(r, nomSecteur) {
  const fs_ = Object.values(r.forces || {}), hommes = fs_.reduce((n, x) => n + (Number(x.effectif) || 0), 0), ou = [...new Set(fs_.map((x) => nomSecteur(x.secteur)).filter(Boolean))];
  const mal = fs_.filter((x) => /déroute|rompu|épuis|ébranl/i.test(String(x.etat || ''))).map((x) => x.nom + ' (' + x.etat + ')'), ennemis = Object.values(r.observations || {}).length;
  return [fs_.length + ' troupe' + (fs_.length > 1 ? 's' : '') + (hommes ? ', ' + hommes + ' hommes' : '') + (ou.length ? ' — ' + ou.join(', ') : ''), mal.length ? mal.join(', ') : null, ennemis ? ennemis + ' ennemi' + (ennemis > 1 ? 's' : '') + ' en vue' : 'aucun ennemi en vue'].filter(Boolean).join(' ; ');
}

/** Dans la vue d'un commandant, à la fin du tour : qui est là pour porter ce qu'il écrira au début du tour suivant. */
export function pourLeCommandant(s, b, tour, aupres, la = false) {      // la : son cavalier est auprès de lui (outils/cavaliers.mjs, cavalierDeBataille)
  const mien = (s.courses || []).find((c) => c.sens === 'rapport' && c.bataille === b.id && c.part === tour && !c.perdu);
  const attend = (s.courses || []).filter((c) => c.sens === 'ordre' && !c.perdu && !c.introuvable && !c.remis && c.arrive === tour && pourBataille(c, b)).map((c) => ({ ordre: c.texte, parti_au_tour: c.part }));
  return { ton_cavalier: mien ? 'il part avec ce que tu écris' : aupres ? 'inutile : ton souverain est dans ton quartier, tu lui parles de vive voix' : la ? "il est auprès de toi, mais il ne trouve aucun chemin jusqu'à ton souverain : ce que tu écris ne partira pas ce tour, sauf par un cavalier du souverain" : "il n'est pas rentré : ce que tu écris ne partira pas ce tour, sauf par un cavalier du souverain",
    part: !!mien || aupres || attend.length > 0, de_vive_voix: aupres, cavalier_du_souverain: attend.length ? attend : null,
    dernier_rapport_parti_au_tour: (s.courses || []).filter((c) => c.sens === 'rapport' && c.bataille === b.id).reduce((m, c) => Math.max(m, c.part), -1) };
}
