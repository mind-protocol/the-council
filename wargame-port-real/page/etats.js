// Traduire les chiffres d'un pion en mots, avec un émoji et une couleur.
// Module ES sans dépendance, lisible par la page comme par le serveur (comme geo.js).
//
//   import { traduire, rendreHtml } from '/page/etats.js';
//   const t = traduire(pion, types);            // { etat: [pastilles], nature: [pastilles], pire }
//   element.innerHTML = rendreHtml(t.etat);     // pastilles en HTML, styles en ligne
//
// `pion`  : une entrée de etat/vue-<camp>.json (forces) ou de etat/verite.json (pions).
// `types` : le contenu de donnees/types-pions.json.
// Les seuils suivent regles/livret.md (fatigue 3 = malus, 5 = ne peut plus attaquer ; tests de moral
// à la moitié du seuil de rupture puis au seuil). Si le livret change, c'est ici qu'on recale.
//
// Champs lus sur un pion de troupe : effectif, effectif_depart (ou depart.effectif), moral, fatigue (0-5),
// etat (en ordre | ébranlé | en déroute | rendu), fleches. Sur un dragon : taille, endurance, endurance_max,
// blessures. Tout champ absent est simplement ignoré : aucune pastille n'est inventée.

export const TONS = {
  bon:    { nom: 'bon',    couleur: '#2f8f4e', fond: '#e3f4e8' },
  moyen:  { nom: 'moyen',  couleur: '#a37a00', fond: '#fbf1cf' },
  alerte: { nom: 'alerte', couleur: '#c2571a', fond: '#fde6d6' },
  grave:  { nom: 'grave',  couleur: '#b3261e', fond: '#fbdcd9' },
  eteint: { nom: 'eteint', couleur: '#5d6470', fond: '#e7e9ed' },
  neutre: { nom: 'neutre', couleur: '#3d4654', fond: '#eef0f3' },
};
const RANG = { bon: 0, neutre: 0, moyen: 1, alerte: 2, grave: 3, eteint: 4 };

const FAMILLES = ['troupes', 'defenses', 'navires', 'dragons', 'personnes', 'reseaux'];

/** La fiche complète d'un pion : son type, corrigé par ses `ecarts`, puis par ses propres valeurs. */
export function fiche(pion, types) {
  let base = {};
  let famille = null;
  for (const f of FAMILLES) {
    const t = types && types[f] && types[f][pion.type];
    if (t && typeof t === 'object') { base = t; famille = f; break; }
  }
  return { ...base, ...(pion.ecarts || {}), ...pion, famille, nom_type: base.nom || pion.type };
}

const p = (cle, mot, emoji, ton, detail) => ({ cle, mot, emoji, ton, couleur: TONS[ton].couleur, fond: TONS[ton].fond, detail });
const nb = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const sansAccent = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function moral(f) {
  const e = sansAccent(f.etat);
  if (e.includes('rendu')) return p('moral', 'Rendus', '🏳️', 'eteint', 'Ils ont déposé les armes.');
  if (e.includes('deroute')) return p('moral', 'En déroute', '🏃', 'grave', 'Ne combattent plus, fuient vers leur refuge.');
  const m = nb(f.moral);
  if (e.includes('ebranl')) return p('moral', 'Ébranlés', '😨', 'alerte', 'Ont reculé ; un chef peut les reprendre en main.');
  if (m === null) return null;
  if (m >= 8) return p('moral', 'Résolus', '💪', 'bon', 'Tiendront sous les coups.');
  if (m >= 6) return p('moral', 'Tiennent bon', '🙂', 'bon', 'Moral correct.');
  if (m >= 4) return p('moral', 'Hésitants', '😟', 'moyen', 'Un revers peut les faire reculer.');
  return p('moral', 'Moral bas', '😨', 'alerte', 'Près de lâcher au premier choc.');
}

function fatigue(f) {
  const v = nb(f.fatigue);
  if (v === null) return null;
  if (v <= 0) return p('fatigue', 'Frais', '🌿', 'bon', 'Reposés.');
  if (v <= 2) return p('fatigue', 'Éprouvés', '😮‍💨', 'moyen', 'La fatigue monte, sans effet encore.');
  if (v <= 4) return p('fatigue', 'Épuisés', '🥵', 'alerte', 'Se battent moins bien et marchent moins vite ; il faut les relever.');
  return p('fatigue', 'À bout', '⛔', 'grave', 'Ne peuvent plus attaquer avant d\'avoir soufflé.');
}

function pertes(f) {
  const maintenant = nb(f.effectif) ?? nb(f.nefs);
  const depart = nb(f.effectif_depart) ?? nb(f.depart && f.depart.effectif) ?? nb(f.nefs_depart);
  if (maintenant === null || depart === null || depart <= 0) return null;
  const pct = Math.max(0, (1 - maintenant / depart) * 100);
  const rupture = nb(f.rupture_pct) ?? 30;
  if (maintenant <= 0) return p('pertes', 'Anéantis', '💀', 'eteint', 'Il n\'en reste rien.');
  if (pct < 5) return p('pertes', 'Intacts', '🛡️', 'bon', 'Pas de pertes sensibles.');
  if (pct < rupture / 2) return p('pertes', 'Entamés', '🩹', 'moyen', 'Des pertes, la troupe reste entière.');
  if (pct < rupture) return p('pertes', 'Durement éprouvés', '🩸', 'alerte', 'De lourdes pertes ; chaque revers les met à l\'épreuve.');
  return p('pertes', 'Décimés', '💀', 'grave', 'Au-delà de ce que cette troupe supporte : elle peut rompre à tout moment.');
}

function fleches(f) {
  const v = nb(f.fleches);
  if (v === null) return null;
  if (v <= 0) return p('fleches', 'Carquois vides', '🏹', 'grave', 'Plus de tir possible.');
  if (v <= 3) return p('fleches', 'Flèches comptées', '🏹', 'alerte', 'Quelques volées encore.');
  return null; // tant qu'il y en a, on ne dit rien
}

function dragonEndurance(f) {
  const v = nb(f.endurance);
  if (v === null) return null;
  const max = nb(f.endurance_max) ?? nb(f.depart && f.depart.endurance);
  if (v <= 0) return p('endurance', 'Doit se poser', '⛔', 'grave', 'À bout de souffle : plus d\'action lourde avant deux tours de repos.');
  if (v === 1) return p('endurance', 'Essoufflé', '😮‍💨', 'alerte', 'Encore une action lourde, puis il devra se poser.');
  if (max !== null && v < max) return p('endurance', 'Entamé', '🐉', 'moyen', 'A déjà donné, garde de la ressource.');
  return p('endurance', 'Dispos', '🐉', 'bon', 'En pleine possession de ses moyens.');
}

function dragonBlessures(f) {
  const b = nb(f.blessures);
  if (b === null) return null;
  const taille = nb(f.taille) ?? 3;
  if (b <= 0) return p('blessures', 'Indemne', '✨', 'bon', 'Aucune blessure.');
  if (b >= taille) return p('blessures', 'Abattu', '💀', 'eteint', 'Hors de combat.');
  if (b * 2 >= taille) return p('blessures', 'Gravement blessé', '🩸', 'grave', 'Son feu et son souffle sont très diminués.');
  return p('blessures', 'Blessé', '🩹', 'alerte', 'Diminué, mais il vole et il brûle.');
}

const QUALITE = [null, ['Milice', '🧑‍🌾'], ['Levée', '🪓'], ['Troupe réglée', '🪖'], ['Vétérans', '🎖️'], ['Élite', '⭐']];
const TAILLE = [null, 'Jeune dragon', 'Petit dragon', 'Dragon adulte', 'Grand dragon', 'Dragon colossal'];

function nature(f) {
  const out = [];
  if (f.famille === 'dragons') {
    const t = nb(f.taille);
    if (t !== null && TAILLE[t]) out.push(p('taille', TAILLE[t], '🐲', 'neutre', 'La taille fait presque tout dans un duel.'));
    const x = nb(f.experience);
    if (x !== null) out.push(p('experience', x >= 4 ? 'Cavalier aguerri' : x >= 2 ? 'Cavalier exercé' : 'Cavalier novice', '🏇', 'neutre', 'Départage les dragons de taille voisine.'));
    return out;
  }
  const q = nb(f.qualite);
  if (q !== null && QUALITE[q]) out.push(p('qualite', QUALITE[q][0], QUALITE[q][1], 'neutre', 'Ce que vaut la troupe en général.'));
  const m = nb(f.melee);
  if (m !== null) out.push(p('melee', m >= 4 ? 'Redoutables au corps à corps' : m >= 3 ? 'Solides au corps à corps' : 'Faibles au corps à corps', '⚔️', 'neutre'));
  const pr = nb(f.protection);
  if (pr !== null) out.push(p('protection', pr >= 4 ? 'Bardés de fer' : pr >= 3 ? 'Bien protégés' : 'Sans armure', '🛡️', 'neutre'));
  const tir = f.tir && nb(f.tir.force);
  if (tir) out.push(p('tir', tir >= 3 ? 'Bons tireurs' : 'Tir d\'appoint', '🏹', 'neutre', f.tir.portee_m ? `Portée utile ${f.tir.portee_m} m.` : undefined));
  return out;
}

/**
 * Les pastilles d'un pion.
 *   etat   : ce qui change en cours de partie (moral, fatigue, pertes ; endurance et blessures pour un dragon)
 *   nature : ce que vaut la troupe, fixe
 *   pire   : le ton le plus grave parmi `etat` (pour colorer le bord du pion), ou null
 * `options.incertain` : true pour un pion ennemi observé — les pastilles portent `incertain: true`
 * et rendreHtml les dessine en pointillé, précédées de « ≈ ».
 */
export function traduire(pion, types, options = {}) {
  const f = fiche(pion, types);
  const etat = (f.famille === 'dragons'
    ? [dragonEndurance(f), dragonBlessures(f)]
    : [moral(f), fatigue(f), pertes(f), fleches(f)]).filter(Boolean);
  const nat = nature(f);
  if (options.incertain) for (const x of [...etat, ...nat]) x.incertain = true;
  let pire = null;
  for (const x of etat) if (pire === null || RANG[x.ton] > RANG[pire]) pire = x.ton;
  return { etat, nature: nat, pire, couleur_pire: pire ? TONS[pire].couleur : null };
}

const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Des pastilles en HTML, styles en ligne (rien à ajouter à la feuille de style). `compact` : émoji seul. */
export function rendreHtml(pastilles, { compact = false } = {}) {
  return pastilles.map((x) => {
    const bord = x.incertain ? `1px dashed ${x.couleur}` : `1px solid ${x.couleur}`;
    const texte = compact ? x.emoji : `${x.emoji} ${x.incertain ? '≈ ' : ''}${echapper(x.mot)}`;
    const titre = echapper(x.mot + (x.detail ? ' — ' + x.detail : '') + (x.incertain ? ' (d\'après ce qu\'on a vu)' : ''));
    return `<span class="etat etat-${x.cle} ton-${x.ton}" title="${titre}" style="display:inline-block;margin:1px 3px 1px 0;`
      + `padding:1px ${compact ? 4 : 7}px;border-radius:999px;border:${bord};background:${x.fond};color:${x.couleur};`
      + `font-size:12px;line-height:1.5;white-space:nowrap">${texte}</span>`;
  }).join('');
}
