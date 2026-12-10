// LES RÔLES D'UNE BATAILLE DANS LE CHÂTEAU. Un ordre de bataille donne UN lieu, et ses `roles` disent en phrases où va
// chaque troupe : « Garde de maison : 72 à la Herse, 20 au Premier bout de mur… Arbalétriers : les 96 de la Salle des
// assommoirs se dégagent derrière la Herse ». L'horloge ne lisait que le lieu : elle rangeait toute la bataille au même
// endroit, et l'arbitre remettait chaque heure les gardes à leurs postes. Ici on lit les rôles.
//
//   postesDesRoles(plan, roles, pion, membres, camp)
//     → { postes: [{ lieu, effectif }], lu: 'N lieux', … }   les détachements de CETTE troupe, à l'effectif d'aujourd'hui
//     → { garde: 'raison' }                                   les rôles parlent, mais pas assez net : on ne déplace pas
//     → null                                                  pas de rôles : l'ordre vaut pour tous, comme avant
//
// Prudence : on n'écrit des postes que si les nombres lus font l'effectif de la troupe à 10 % près (ils sont alors
// remis à l'échelle de l'effectif réel). Dans le doute, la troupe garde ses postes : mieux vaut ne pas bouger que
// ranger la Garde Royale sur un mur.
import { connuDe, normeLieu } from './lieux-chateau.mjs';

const sansAccent = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`]/g, "'");
const baseNom = (nom) => sansAccent(nom).replace(/\s*\(\d+\)\s*$/, '').trim();
const ART = "(?:la |le |les |l')?";
const MOUVEMENT = /(decroch|degag|mont|se port|se repli|rejoign|pass|recul|gagn|descend|rentr|sort|vont|va |file|court|cour)/;

// tous les lieux connus du camp, noms normalisés, du plus long au plus court (« Tour du sud-est » avant « Tour »)
function lieuxNommes(plan, camp) {
  const tous = plan?.lieux || [], res = [];
  tous.forEach((l, i) => {
    if (l.sans_nom || !l.nom || !connuDe(l, camp)) return;
    const n = sansAccent(normeLieu(l.nom));
    res.push({ l, n });
    // « Ses caves », après « Tour de la Main » : on dit aussi « caves de la tour de la Main », « caves de la Main »
    const m = n.match(/^ses (.+)$/), avant = tous[i - 1]?.nom ? sansAccent(normeLieu(tous[i - 1].nom)) : null;
    if (m) res.push({ l, n: m[1] });
    if (m && avant) { res.push({ l, n: `${m[1]} de la ${avant}` }); const fin = avant.split(' ').at(-1); if (fin && fin !== avant) res.push({ l, n: `${m[1]} de la ${fin}` }); }
  });
  return res.filter((x) => x.n.length >= 3).sort((a, b) => b.n.length - a.n.length);
}
// le lieu dont le nom commence à cet endroit du texte (déjà sans accent), ou null. « caves de la Main » vaut « Caves de la tour de la Main ».
function lieuIci(noms, texte) {
  const t = texte.replace(new RegExp('^' + ART), '');
  for (const x of noms) if (t.startsWith(x.n) && !/[a-z0-9]/.test(t[x.n.length] || ' ')) return x;
  for (const x of noms) {      // nom abrégé : les mots du texte sont, dans l'ordre, des mots du nom (au moins deux mots pleins)
    const mots = x.n.split(/[\s'-]+/).filter((m) => m.length > 2 && !['des', 'les', 'aux'].includes(m));
    if (mots.length < 3) continue;
    const dits = t.split(/[\s',.;:-]+/).slice(0, mots.length + 2).filter((m) => m.length > 2 && !['des', 'les', 'aux'].includes(m));
    let i = 0, pris = 0; for (const m of dits) { const k = mots.indexOf(m, i); if (k < 0) break; i = k + 1; pris++; }
    if (pris >= 2 && mots[0] === dits[0] && pris >= mots.length - 1) return x;
  }
  return null;
}

/** La part des rôles qui parle de cette troupe : de son nom (« Garde de maison : ») au nom de la suivante. */
export function partDe(roles, pion, membres) {
  const t = sansAccent(roles), bases = (membres || []).map((m) => ({ id: m.id, base: baseNom(m.nom || ''), plein: sansAccent(m.nom || '') })).filter((m) => m.base);
  const moi = bases.find((m) => m.id === pion.id) || { id: pion.id, base: baseNom(pion.nom || ''), plein: sansAccent(pion.nom || '') };
  if (!moi.base) return null;
  const homonymes = bases.filter((m) => m.base === moi.base).length > 1;
  const tetes = [];      // { i, id } : chaque endroit où une troupe de la bataille est nommée en tête de phrase
  for (const m of bases.length ? bases : [moi]) {
    const cle = bases.filter((q) => q.base === m.base).length > 1 ? m.plein : m.base;
    let i = -1;
    while ((i = t.indexOf(cle, i + 1)) >= 0) {
      const avant = t.slice(Math.max(0, i - 6), i);
      if (i === 0 || /[.;:!?]\s*(les |la |le |l')?$/.test(avant) || /^\s*(les |la |le |l')?$/.test(t.slice(0, i))) tetes.push({ i, id: m.id });
    }
  }
  tetes.sort((a, b) => a.i - b.i);
  const k = tetes.findIndex((x) => x.id === moi.id);
  if (k < 0) return homonymes ? null : null;
  const parts = [];
  for (let n = 0; n < tetes.length; n++) if (tetes[n].id === moi.id) parts.push(t.slice(tetes[n].i, tetes[n + 1]?.i ?? t.length));
  return parts.join(' ');
}

export function postesDesRoles(plan, roles, pion, membres, camp) {
  if (typeof roles !== 'string' || !roles.trim() || !plan) return null;
  const part = partDe(roles, pion, membres);
  if (!part) return { garde: 'les rôles ne nomment pas cette troupe' };
  const noms = lieuxNommes(plan, camp), lus = new Map(), cites = new Set();      // lieu.id → hommes ; lieux dont les rôles parlent
  const ajouter = (x, n) => { cites.add(x.l.id); lus.set(x.l.id, (lus.get(x.l.id) || 0) + n); };
  for (const phrase of part.split(/(?<=[.;!?])\s+/)) {
    let reste = phrase;
    // « À la Herse, 80 hommes »
    for (const m of phrase.matchAll(new RegExp(`(?:^|[,;:] )(?:a |au |aux |dans |sur )${ART}([^,.;]{3,60}), (\\d{1,5}) hommes?`, 'g'))) {
      const x = lieuIci(noms, m[1].trim()); if (x) { ajouter(x, Number(m[2])); reste = reste.replace(m[0], ' '); }
    }
    // « les 72 de la Voûte décrochent derrière la Herse » : d'où ils sont, et où ils vont s'il y a un mouvement
    for (const m of reste.matchAll(new RegExp(`(\\d{1,5})(?: hommes?)? (?:de |du |des |d')${ART}`, 'g'))) {
      const apres = reste.slice(m.index + m[0].length), x = lieuIci(noms, apres);
      if (!x) continue;
      const suite = apres.slice(x.n.length).split(/[,;]| et les? \d/)[0];
      let dest = null;
      if (MOUVEMENT.test(suite)) for (const d of suite.matchAll(new RegExp(`(?:a |au |aux |derriere |vers |jusqu'a |jusqu'au |dans )${ART}`, 'g'))) { const y = lieuIci(noms, suite.slice(d.index + d[0].length)); if (y) { dest = y; break; } }
      cites.add(x.l.id); ajouter(dest || x, Number(m[1]));
      reste = reste.slice(0, m.index) + ' '.repeat(m[0].length) + reste.slice(m.index + m[0].length);
    }
    // « 72 à la Herse », « 30 montent au Premier bout de mur », « 80 hommes à la Voûte »
    for (const m of reste.matchAll(new RegExp(`(\\d{1,5})(?: hommes?)?(?: [a-z']+){0,2}? (?:a |au |aux |dans |derriere )${ART}`, 'g'))) {
      const x = lieuIci(noms, reste.slice(m.index + m[0].length)); if (x) ajouter(x, Number(m[1]));
    }
  }
  if (!lus.size) return { garde: 'les rôles parlent de cette troupe sans donner de lieu chiffré' };
  // un détachement déjà posté à un lieu que les rôles ne citent pas reste où il est (« les autres gardent leurs postes »)
  for (const q of Array.isArray(pion.postes) ? pion.postes : []) if (q?.lieu && !cites.has(q.lieu) && Number.isFinite(q.effectif) && q.effectif > 0) lus.set(q.lieu, q.effectif);
  const eff = Number.isFinite(pion.effectif) ? pion.effectif : null, somme = [...lus.values()].reduce((a, b) => a + b, 0);
  if (eff == null || eff <= 0) return { garde: 'troupe sans effectif' };
  if (Math.abs(somme - eff) > Math.max(5, eff * 0.1)) return { garde: `les rôles placent ${somme} hommes, la troupe en compte ${eff} : trop loin pour l'écrire seul` };
  // remise à l'échelle de l'effectif d'aujourd'hui ; le reste de l'arrondi va au plus gros détachement
  const postes = [...lus.entries()].map(([lieu, n]) => ({ lieu, effectif: Math.max(1, Math.round((n * eff) / somme)) })).sort((a, b) => b.effectif - a.effectif);
  postes[0].effectif += eff - postes.reduce((a, b) => a + b.effectif, 0);
  if (postes[0].effectif <= 0) return { garde: 'répartition impossible' };
  return { postes, lu: `${postes.length} lieu(x), ${somme} hommes dits pour ${eff}` };
}
