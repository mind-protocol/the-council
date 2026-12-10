// LES DÉCLENCHEURS : ce qu'un ordre attend pour partir, écrit de façon que le moteur sache le vérifier seul.
//
// Un ordre qui n'est pas « immédiatement » portait jusqu'ici une phrase (« au signal convenu », « quand la porte cède et
// qu'il fait jour »), que seul l'arbitre pouvait lire. Il peut maintenant porter, à côté de la phrase, un champ
//
//   "declencheur": { "tous": [ { "fait": "jour" }, { "fait": "porte-ouverte", "porte": "porte-dragons" }, … ] }
//
// Toutes les lignes doivent être vraies en même temps. Les faits que le moteur sait vérifier :
//   jour                          il fait jour (de l'aube à la quatorzième heure)
//   nuit                          il fait nuit
//   moment        + moment        aube | matin | midi | apres-midi | crepuscule | nuit | minuit
//   signal        (+ nom)         le souverain du camp a donné le signal (etat/signaux.json), ce tour-ci ou depuis l'ordre
//   porte-ouverte + porte         cette porte est enfoncée ou ouverte (l'identifiant de son quartier, ou son nom)
//   aucun-dragon-ennemi-en-vol    aucun dragon adverse n'est en l'air
//   ennemi-dans   + secteur       une troupe adverse en état de se battre est dans ce quartier
//   aucun-ennemi-dans + secteur   aucune
//   ami-dans      + secteur       une troupe du camp, autre que celle de l'ordre, est dans ce quartier
//
// Ce module est pur : il ne lit aucun fichier. outils/executer.mjs (la partie) et outils/horloge-rencontres.mjs
// (l'horloge) lui passent la vérité, le moment, le camp, les signaux.
//
//   normaliser(brut)                     → le déclencheur nettoyé, ou null s'il n'en reste rien de lisible
//   lire(quand, condition)               → le déclencheur d'une phrase connue (« à la nuit tombée », « au signal convenu »), ou null
//   pour(ordre)                          → ordre.declencheur nettoyé, sinon lire(ordre.quand, ordre.condition)
//   evaluer(decl, ctx)                   → { vrai, lignes: [{ fait, vrai, dit }], manque: […] }
//   dire(decl)                           → la phrase, pour le dossier de l'arbitre et la feuille
//   CONSIGNE                             → le mode d'emploi, pour les commandants IA

const plat = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// LES SIGNAUX NOMMÉS. Un camp peut convenir de plusieurs signaux (« trois feux au port », « le cor au nord ») et en tenir
// plusieurs armés à la fois. Deux noms désignent le même signal quand tous les mots qui comptent du plus court sont dans
// le plus long : « feux-port » et « trois feux au port » se valent. Un ordre qui NOMME son signal ne part que sur lui, ou
// sur un signal GÉNÉRAL (donné sans nom), qui fait tout partir. Un ordre « au signal » sans nom part sur n'importe lequel.
const MOTS_VIDES = new Set(['signal', 'convenu', 'les', 'des', 'aux', 'sur', 'par', 'une', 'pour', 'dans', 'vers', 'the']);
const motsDuSignal = (s) => [...new Set(plat(s).split(' ').filter((m) => m.length >= 3 && !MOTS_VIDES.has(m)).map((m) => m.replace(/[sx]$/, '')))];
export function memeSignal(a, b) {
  const A = motsDuSignal(a), Bm = motsDuSignal(b);
  if (!A.length || !Bm.length) return plat(a) === plat(b);
  const [court, long] = A.length <= Bm.length ? [A, Bm] : [Bm, A];
  return court.every((m) => long.includes(m));
}
// Un jour : 14 heures de jour (1 à 14, l'aube est l'heure 1), puis 10 heures de nuit (15 à 24). Voir outils/auto.mjs.
export const MOMENTS = { aube: [1, 1], matin: [1, 6], midi: [7, 8], 'apres-midi': [9, 12], crepuscule: [13, 14], nuit: [15, 24], minuit: [20, 21] };
const NOM_MOMENT = { aube: "l'aube", matin: 'la matinée', midi: 'midi', 'apres-midi': "l'après-midi", crepuscule: 'le crépuscule', nuit: 'la nuit', minuit: 'minuit' };
export const FAITS = ['jour', 'nuit', 'moment', 'signal', 'porte-ouverte', 'aucun-dragon-ennemi-en-vol', 'ennemi-dans', 'aucun-ennemi-dans', 'ami-dans'];
const HORS = ['rendu', 'abattu', 'détruite', 'détruit', 'en déroute'];

export function normaliser(brut) {
  const liste = Array.isArray(brut) ? brut : Array.isArray(brut?.tous) ? brut.tous : brut && typeof brut === 'object' && brut.fait ? [brut] : [];
  const tous = [];
  for (const x of liste.slice(0, 6)) {
    const fait = typeof x === 'string' ? x : x?.fait;
    if (!FAITS.includes(fait)) continue;
    const l = { fait };
    if (fait === 'moment') { const m = plat(x.moment).replace(/ /g, '-'); if (!MOMENTS[m]) continue; l.moment = m; }
    if (fait === 'signal' && x.nom) l.nom = String(x.nom).slice(0, 80);
    if (fait === 'porte-ouverte') { const p = String(x.porte?.id ?? x.porte ?? '').slice(0, 80); if (!p) continue; l.porte = p; }
    if (['ennemi-dans', 'aucun-ennemi-dans', 'ami-dans'].includes(fait)) { const s = String(x.secteur?.id ?? x.secteur ?? '').slice(0, 80); if (!s) continue; l.secteur = s; }
    tous.push(l);
  }
  return tous.length ? { tous } : null;
}

/** Les phrases toutes faites de la feuille d'ordres, et rien de plus : une phrase libre reste à l'arbitre. */
export function lire(quand, condition, lieu) {
  const q = plat(quand);
  if (!q) return null;
  if (/^au signal/.test(q)) { const nom = String(quand).split(':').slice(1).join(':').trim(); return { tous: [{ fait: 'signal', ...(nom ? { nom: nom.slice(0, 80) } : {}) }] }; }
  if (/nuit tombee|a la nuit|de nuit/.test(q)) return { tous: [{ fait: 'nuit' }] };
  if (/crepuscule/.test(q)) return { tous: [{ fait: 'moment', moment: 'crepuscule' }] };
  if (/apres midi/.test(q)) return { tous: [{ fait: 'moment', moment: 'apres-midi' }] };
  if (/midi/.test(q)) return { tous: [{ fait: 'moment', moment: 'midi' }] };
  if (/matinee|au matin/.test(q)) return { tous: [{ fait: 'moment', moment: 'matin' }] };
  if (/a l aube|au lever/.test(q)) return { tous: [{ fait: 'jour' }] };
  if (/minuit/.test(q)) return { tous: [{ fait: 'moment', moment: 'minuit' }] };
  // Deux phrases courantes qui parlent du lieu de l'ordre. Seulement si la phrase est courte et simple : une phrase à
  // plusieurs conditions (« et », « ou », « sauf »…) lue à moitié ferait partir l'ordre trop tôt ; elle reste à l'arbitre.
  if (lieu && q.length <= 70 && !/ (et|ou|sauf|sans|si|apres|puis|mais|ne|n|pas|jamais) /.test(` ${q} `)) {
    if (/porte (est |sera |soit )?(ouverte|enfoncee|prise|tombee|forcee)|porte (cede|tombe|s ouvre)|voie (est |sera |soit )?ouverte|breche (est |sera |soit )?(faite|ouverte)/.test(q)) return { tous: [{ fait: 'porte-ouverte', porte: String(lieu) }] };
    if (/(secteur|quartier|lieu|passage|place|rue|pont) (est |sera |soit )?(libre|degage|degagee|vide|nettoye|nettoyee)|plus (d|aucun) ennemi/.test(q)) return { tous: [{ fait: 'aucun-ennemi-dans', secteur: String(lieu) }] };
  }
  return null;
}
export const pour = (o) => normaliser(o?.declencheur) || lire(o?.quand, o?.condition, o?.lieu?.secteur?.id ?? o?.lieu?.secteur);

const enEtat = (p) => !!p && p.effectif > 0 && !!p.secteur && !p.a_bord_de && !HORS.includes(p.etat) && !/desarm|prisonn|dispers|absent/.test(plat(p.posture));
const enVol = (p) => !HORS.includes(p.etat) && /\bvol|en l air|reconn|survol|chass|tourne|cercle|plane|patrouill/.test(plat(`${p.posture || ''} ${p.lieu || ''}`)) && !/pose|au sol|enchain|repos|selle/.test(plat(p.posture));
function porteDe(verite, ref) {
  const r = plat(ref).replace(/^(la|le|les) /, '');
  for (const [k, x] of Object.entries(verite?.portes || {})) {
    if (plat(k) === r || plat(x?.nom).replace(/^(la|le|les) /, '') === r || plat(x?.dedans) === r || plat(x?.dehors) === r) return { cle: k, ...x };
  }
  return null;
}

/**
 * ctx : { verite, moment: { jour, heure }, camp, tour, signaux: { <camp>: [{ tour, nom? }] }, depuis: tour où l'ordre a été donné,
 *         estDragon(p), pions de l'ordre: ids }. Un fait qu'on ne peut pas vérifier (moment inconnu, porte inconnue) rend
 * « manque » : l'ordre va alors à l'arbitre, comme une phrase.
 */
export function evaluer(decl, ctx = {}) {
  const d = normaliser(decl), lignes = [], manque = [];
  if (!d) return { vrai: false, lignes, manque: ['déclencheur illisible'] };
  const { verite = {}, moment = null, camp, tour, signaux = {}, depuis = tour, ids = [] } = ctx;
  const h = moment?.heure;
  const la = (s, f) => (verite.pions || []).filter((p) => p.secteur === s && f(p));
  for (const l of d.tous) {
    let v = null, dit = '';
    if (l.fait === 'jour' || l.fait === 'nuit') {
      if (h == null) manque.push('heure inconnue'); else { const jour = h >= 1 && h <= 14; v = l.fait === 'jour' ? jour : !jour; dit = jour ? 'il fait jour' : 'il fait nuit'; }
    } else if (l.fait === 'moment') {
      if (h == null) manque.push('heure inconnue'); else { const [a, b] = MOMENTS[l.moment]; v = h >= a && h <= b; dit = v ? `c'est ${NOM_MOMENT[l.moment]}` : `ce n'est pas ${NOM_MOMENT[l.moment]}`; }
    } else if (l.fait === 'signal') {
      const s = (signaux[camp] || []).find((x) => x && x.tour >= (depuis ?? 0) && x.tour <= tour && (!l.nom || !x.nom || memeSignal(l.nom, x.nom)));
      v = !!s; dit = s ? `le signal${s.nom ? ` « ${s.nom} »` : ''} est donné (tour ${s.tour})` : `le signal${l.nom ? ` « ${l.nom} »` : ''} n'est pas donné`;
    } else if (l.fait === 'porte-ouverte') {
      const p = porteDe(verite, l.porte);
      if (!p) manque.push(`porte inconnue : ${l.porte}`); else { v = !(p.points > 0) || (p.etat !== 'fermee' && !p.muree); dit = `${p.nom || p.cle} ${v ? 'est ouverte' : 'tient encore'}`; }
    } else if (l.fait === 'aucun-dragon-ennemi-en-vol') {
      const dr = (verite.pions || []).filter((p) => p.camp && p.camp !== camp && p.camp !== 'peuple' && (ctx.estDragon ? ctx.estDragon(p) : !!p.taille) && enVol(p));
      v = !dr.length; dit = v ? 'aucun dragon adverse en vol' : `${dr.length} dragon(s) adverse(s) en vol`;
    } else if (l.fait === 'ennemi-dans' || l.fait === 'aucun-ennemi-dans') {
      const n = la(l.secteur, (p) => p.camp && p.camp !== camp && p.camp !== 'peuple' && enEtat(p)).length;
      v = l.fait === 'ennemi-dans' ? n > 0 : n === 0; dit = n ? `l'ennemi est à ${l.secteur}` : `aucun ennemi à ${l.secteur}`;
    } else if (l.fait === 'ami-dans') {
      v = la(l.secteur, (p) => p.camp === camp && !ids.includes(p.id) && enEtat(p)).length > 0; dit = v ? `des amis sont à ${l.secteur}` : `aucun ami à ${l.secteur}`;
    }
    if (v !== null) lignes.push({ fait: l.fait, vrai: v, dit });
  }
  return { vrai: !manque.length && lignes.length > 0 && lignes.every((x) => x.vrai), lignes, manque };
}

export function dire(decl) {
  const d = normaliser(decl);
  if (!d) return '';
  return d.tous.map((l) => ({
    jour: "qu'il fasse jour", nuit: "qu'il fasse nuit", moment: `que ce soit ${NOM_MOMENT[l.moment]}`, signal: `que le signal${l.nom ? ` « ${l.nom} »` : ''} soit donné`,
    'porte-ouverte': `que la porte « ${l.porte} » soit ouverte`, 'aucun-dragon-ennemi-en-vol': "qu'aucun dragon adverse ne soit en vol",
    'ennemi-dans': `que l'ennemi soit à ${l.secteur}`, 'aucun-ennemi-dans': `qu'il n'y ait aucun ennemi à ${l.secteur}`, 'ami-dans': `que des amis soient à ${l.secteur}`,
  }[l.fait])).join(' ET ');
}

export const CONSIGNE = [
  "- UN ORDRE QUI ATTEND QUELQUE CHOSE le dit de façon vérifiable. Si l'ordre ne doit pas partir tout de suite, laisse `quand` en phrase pour ton souverain, ET ajoute `declencheur` : `{ \"tous\": [ … ] }`, la liste de ce qui doit être vrai en même temps. Le moteur surveille alors lui-même, tour après tour, et fait partir l'ordre dès que tout est vrai — sans que personne ait à le redire.",
  "  Les faits permis : `{\"fait\":\"jour\"}`, `{\"fait\":\"nuit\"}`, `{\"fait\":\"moment\",\"moment\":\"aube|matin|midi|apres-midi|crepuscule|nuit|minuit\"}`, `{\"fait\":\"signal\"}` (le signal convenu, donné par ton souverain ; si sa lettre NOMME le signal qui vaut pour toi, écris-le : `{\"fait\":\"signal\",\"nom\":\"feux-port\"}` — ton ordre ne partira alors que sur ce signal-là, pas sur celui d'une autre bataille), `{\"fait\":\"porte-ouverte\",\"porte\":\"<identifiant du quartier de la porte>\"}`, `{\"fait\":\"aucun-dragon-ennemi-en-vol\"}`, `{\"fait\":\"ennemi-dans\",\"secteur\":\"<quartier>\"}`, `{\"fait\":\"aucun-ennemi-dans\",\"secteur\":\"<quartier>\"}`, `{\"fait\":\"ami-dans\",\"secteur\":\"<quartier>\"}`.",
  "  Exemple : attaquer la porte au signal, de jour seulement → `\"quand\": \"au signal convenu, de jour\", \"declencheur\": { \"tous\": [ { \"fait\": \"signal\" }, { \"fait\": \"jour\" } ] }`. Si ce que tu attends ne tient dans aucun de ces faits, écris seulement la phrase dans `quand` : l'arbitre en jugera, et ce sera plus lent.",
  "  `condition` reste ce qu'elle était : la LIMITE de l'ordre (ce qui le fait rompre ou s'arrêter), pas ce qui le déclenche.",
  "  UN SEUL ordre à toute ta bataille par tour. S'il doit attendre, c'est cet ordre-là qui porte le `declencheur` : n'écris pas un ordre pour maintenant et un second qui attend, la table n'en garderait qu'un (le dernier).",
].join('\n');
