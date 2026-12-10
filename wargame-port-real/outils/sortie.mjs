// LA SORTIE DE CARTE : une troupe, un navire, un dragon ou une personne qui quitte le champ de bataille pour de bon.
//
// Un pion sorti n'est plus dans verite.pions : aucun outil ne peut plus le faire combattre, marcher, tirer ni le montrer
// sur la carte. Il est rangé dans verite.sortis, tel qu'il était en partant, avec `sorti: { tour, par, raison }` :
// l'arbitre et le compte de fin de partie savent ainsi qui est parti, d'où, et dans quel état. La sortie est définitive.
//
// On ne sort que par un BORD : les quartiers de campagne et d'eau qui touchent le bord de la carte. Un dragon en vol
// sort de n'importe où. Ce module est pur : il ne lit ni n'écrit aucun fichier.
//
//   bords(carte)                          → les identifiants des quartiers de bord
//   estBord(carte, secteur)               → vrai si l'on peut quitter la carte depuis ce quartier
//   empechement(verite, carte, p, o)      → pourquoi ce pion ne peut pas sortir seul (une phrase), ou null
//   sortir(verite, ids, { tour, par, raison, statut })   → { sortis: [pions], lignes: [phrases] } ; les passagers suivent leur navire
//   retirerDesBatailles(batailles, ids, verite)          → les phrases de ce qui a changé (batailles modifié sur place)
//   pointDEntree(carte, bornes, secteur, rang)           → { x, y, cote } : où un arrivant entre par ce bord (on ENTRE aussi par un bord)

export const NATURES_DE_BORD = ['campagne', 'eau'];
export const CONTACT_M = 400;
const HORS = ['rendu', 'abattu', 'détruite', 'détruit'];
const secteurs = (carte) => (Array.isArray(carte?.secteurs) ? carte.secteurs : Object.values(carte?.secteurs || {}));
export const bords = (carte) => secteurs(carte).filter((s) => NATURES_DE_BORD.includes(s.nature)).map((s) => s.id);
export const estBord = (carte, id) => NATURES_DE_BORD.includes(secteurs(carte).find((s) => s.id === id)?.nature);
/** Où l'on entre sur la carte par ce quartier de bord : sur le côté de la carte le plus proche de son centre, à 50 m
 *  du bord. `rang` écarte les arrivants de 60 m le long du bord (0 au milieu, puis de part et d'autre).
 *  `bornes` = [x0, y0, x1, y1] de la carte ; sans bornes, le centre du quartier. Rend { x, y, cote } ou null. */
export function pointDEntree(carte, bornes, id, rang = 0) {
  const s = secteurs(carte).find((q) => q.id === id);
  if (!s || !Array.isArray(s.centre)) return null;
  const [cx, cy] = s.centre;
  if (!Array.isArray(bornes) || bornes.length < 4) return { x: Math.round(cx), y: Math.round(cy), cote: null };
  const [x0, y0, x1, y1] = bornes, MARGE = 50;
  const cote = [[cx - x0, 'ouest'], [x1 - cx, 'est'], [cy - y0, 'sud'], [y1 - cy, 'nord']].sort((a, b) => a[0] - b[0])[0][1];
  const ecart = 60 * Math.ceil(rang / 2) * (rang % 2 ? 1 : -1);
  const borne = (v, a, b) => Math.max(a + MARGE, Math.min(b - MARGE, v));
  const p = cote === 'ouest' ? [x0 + MARGE, borne(cy + ecart, y0, y1)] : cote === 'est' ? [x1 - MARGE, borne(cy + ecart, y0, y1)]
    : cote === 'sud' ? [borne(cx + ecart, x0, x1), y0 + MARGE] : [borne(cx + ecart, x0, x1), y1 - MARGE];
  return { x: Math.round(p[0]), y: Math.round(p[1]), cote };
}
const enVol = (p) => /vol/i.test(p.posture || '') && !/pos[ée]/i.test(p.posture || '');

/** Pourquoi ce pion ne quitte pas la carte de lui-même. `o.dragon` : le pion est un dragon. */
export function empechement(verite, carte, p, o = {}) {
  if (!p) return 'pion inconnu';
  if (HORS.includes(p.etat)) return `${p.nom} est ${p.etat}`;
  if (p.etat === 'rendu' || /\bpris/i.test(p.statut || '')) return `${p.nom} est aux mains de l'ennemi`;
  if (p.a_bord_de) return `${p.nom} est à bord de ${p.a_bord_de} : c'est le navire qui sort, ses passagers avec lui`;
  if (!p.secteur) return `${p.nom} n'est pas sur la carte`;
  if (o.dragon && enVol(p)) return null;
  if (!estBord(carte, p.secteur)) return `${p.nom} est à ${p.secteur}, qui n'est pas un bord de la carte (bords : ${bords(carte).join(', ')})`;
  const pres = (verite.pions || []).filter((x) => x.camp && x.camp !== p.camp && x.camp !== 'peuple' && x.secteur === p.secteur && !x.a_bord_de && !HORS.includes(x.etat) && x.etat !== 'en déroute'
    && (x.effectif > 0 || x.nefs > 0 || x.taille) && (x.x == null || p.x == null || Math.hypot(x.x - p.x, x.y - p.y) <= (o.contact_m || CONTACT_M)));
  if (pres.length) return `l'ennemi est au contact (${pres.slice(0, 3).map((x) => x.nom).join(', ')}) : la sortie est à juger`;
  return null;
}

/** Retire les pions de la carte. Les passagers d'un navire qui sort sortent avec lui. */
export function sortir(verite, ids, { tour = null, par = null, raison = null, statut = null } = {}) {
  const tous = new Set(ids);
  for (let grandi = true; grandi;) { grandi = false; for (const p of verite.pions || []) if (p.a_bord_de && tous.has(p.a_bord_de) && !tous.has(p.id)) { tous.add(p.id); grandi = true; } }
  const sortis = [], lignes = [];
  for (const id of tous) {
    const i = (verite.pions || []).findIndex((p) => p.id === id);
    if (i < 0) continue;
    const [p] = verite.pions.splice(i, 1);
    p.sorti = { tour, par: par || p.secteur || null, raison: raison || null, ...(ids.includes(id) ? {} : { avec: p.a_bord_de }) };
    if (statut) p.statut = statut;
    delete p.en_marche; delete p.suite_a_faire;
    (verite.sortis ||= []).push(p);
    sortis.push(p);
    lignes.push(`${p.nom} QUITTE LA CARTE${p.sorti.par ? ` par ${p.sorti.par}` : ''}${p.sorti.avec ? ` (à bord de ${p.sorti.avec})` : ''}${p.effectif ? `, ${p.effectif} hommes` : ''}${raison ? ` — ${raison}` : ''} : il ne revient pas`);
  }
  // les ordres gardés en attente pour ces pions n'ont plus d'objet
  if (Array.isArray(verite.ordres_en_attente)) {
    verite.ordres_en_attente = verite.ordres_en_attente.map((w) => ({ ...w, ids: (w.ids || []).filter((id) => !tous.has(id)) })).filter((w) => w.ids.length);
    if (!verite.ordres_en_attente.length) delete verite.ordres_en_attente;
  }
  return { sortis, lignes };
}

/** Ôte les pions sortis des batailles ; une bataille vidée disparaît, une bataille sans chef passe à sa première troupe. */
export function retirerDesBatailles(batailles, ids, verite) {
  const partis = new Set(ids), lignes = [];
  const nom = (id) => (verite?.pions || []).find((p) => p.id === id)?.nom || id;
  for (const camp of Object.keys(batailles || {})) {
    if (!Array.isArray(batailles[camp])) continue;
    batailles[camp] = batailles[camp].filter((b) => {
      const avant = (b.membres || []).length;
      b.membres = (b.membres || []).filter((id) => !partis.has(id));
      if (b.membres.length === avant) return true;
      if (!b.membres.length) { lignes.push(`la bataille « ${b.nom} » a quitté la carte tout entière : elle n'existe plus`); return false; }
      if (b.chef && partis.has(b.chef.pion)) { b.chef = { nom: `le capitaine des ${nom(b.membres[0])}`, pion: b.membres[0] }; lignes.push(`« ${b.nom} » : son chef est parti, ${b.chef.nom} la commande`); }
      else lignes.push(`« ${b.nom} » : ${avant - b.membres.length} troupe(s) de moins`);
      return true;
    });
  }
  return lignes;
}
