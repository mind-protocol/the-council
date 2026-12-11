// Les verbes des commandants de bataille : uniquement ceux du catalogue.
//
// Pourquoi : un ordre en phrases (« verbe libre ») ne peut être exécuté par aucun script ; il faut qu'un arbitre
// l'interprète, et c'est ce qui arrête l'horloge à la première minute presque à chaque heure (voir outils/horloge.mjs :
// 110 tickets d'interprétation sur 132 dans la partie 1). Le souverain écrit en phrases à son commandant ; c'est le
// commandant qui traduit, et sa feuille ne porte que des verbes que le moteur connaît. La nuance va dans `but`,
// `roles`, `suite` et `arret`, qui restent en phrases.
//
//   consigne(cfg, categories)        le paragraphe à ajouter à la consigne d'un commandant
//   verifier(ordres, cfg, categorieDe) → { ordres, hors }   range ce qui peut l'être, liste ce qui reste hors catalogue
//   correction(hors, cfg, categories)  le texte de la seconde demande, quand il reste des verbes hors catalogue
//
// Aucune écriture, aucune lecture de la partie : des fonctions pures. Essai : node outils/essais/verbes-commandant.essai.mjs

const plat = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ').trim();
// Ce qu'une troupe sait toujours faire, quelle que soit la phase.
const TOUJOURS = { colonne: ['tenir', 'se-porter', 'se-replier', 'couvrir', 'tirer-colonne'], cavalerie: ['tenir', 'se-porter', 'se-replier'] };
const LIBELLE = { tenir: 'Tenir', 'se-porter': 'Se porter à', 'se-replier': 'Se replier', couvrir: 'Couvrir par le tir', 'tirer-colonne': 'Tirer sur une troupe' };

// Les verbes permis à une catégorie : ceux de toutes les phases (un commandant ne change pas de métier quand la phase change).
export function verbesDe(cfg, categorie) {
  const vus = new Map();
  for (const [ph, parCat] of Object.entries(cfg.verbes || {})) {
    if (ph.startsWith('_') || !parCat || typeof parCat !== 'object') continue;
    for (const v of Array.isArray(parCat[categorie]) ? parCat[categorie] : []) if (v?.id && !vus.has(v.id)) vus.set(v.id, v.libelle || v.id);
  }
  for (const id of TOUJOURS[categorie] || []) if (!vus.has(id)) vus.set(id, LIBELLE[id] || id);
  return vus;
}

// Un verbe du catalogue qui porte `types` n'est permis qu'aux pions de ces types (« bombarder » : le trébuchet seul).
export function reserves(cfg) {
  const R = new Map();
  (function voir(x) { if (Array.isArray(x)) x.forEach(voir); else if (x && typeof x === 'object') { if (typeof x.id === 'string' && Array.isArray(x.types) && x.types.length) R.set(x.id, x.types); else Object.values(x).forEach(voir); } })(cfg.verbes || {});
  return R;
}

export function consigne(cfg, categories) {
  const R = reserves(cfg);
  const lignes = [...new Set(categories)].map((c) => `  - ${c} : ${[...verbesDe(cfg, c)].map(([id, lib]) => `\`${id}\` (${lib}${R.has(id) ? ` — seulement pour une troupe de type ${R.get(id).join(' ou ')}` : ''})`).join(', ')}`);
  return [
    "- TES ORDRES NE PORTENT QUE DES VERBES DU CATALOGUE. Ton souverain t'écrit en phrases ; toi, tu traduis. Dans chaque ordre, `verbe` est `{ \"id\": \"<identifiant>\" }`, pris dans la liste ci-dessous selon la troupe (pour un ordre de bataille : selon la troupe qui porte le chef). Aucun verbe libre, aucune phrase à la place du verbe : une feuille qui en porte t'est renvoyée.",
    ...lignes,
    "- Tir immédiat : pour tirer maintenant sur une troupe identifiée, donne `tirer-colonne` et une cible structurée, `cible: { \"genre\": \"force\", \"id\": \"<id de la troupe>\" }`, choisie dans ta vue actuelle. Vérifie que la cible est encore visible, à portée et dans un axe de tir libre ; une observation ancienne ne confirme ni sa position ni un tir possible. `couvrir` sans cible signifie garder une volée disponible : le moteur ne choisit pas une troupe à ta place, et peut laisser la décision à l'arbitre.",
    "- Tout ce que le verbe ne dit pas va ailleurs, en phrases : `but` (pourquoi), `roles` (qui tire, qui monte, qui reste en réserve), `suite` (ce qu'elle fait ensuite, et à quelle condition), `arret` (ce qui arrête tout), `condition`. Si aucun verbe ne convient tout à fait, prends le plus proche et dis l'écart dans `but`.",
    "- Ce qui n'est pas un simple mouvement ou un combat (une ruse, une feinte, parlementer, se rendre) reste à ta main : prends le verbe du catalogue le plus proche de ce que fait ta troupe, écris dans `but` et dans `roles` ce que tu tentes au juste — l'arbitre le lira et en jugera — et dis-le aussi dans ton rapport à ton souverain.",
  ].join('\n');
}

// Range chaque ordre : identifiant du catalogue reconnu tel quel, ou par son libellé. Le reste est « hors catalogue ».
export function verifier(ordres, cfg, categorieDe) {
  const hors = [];
  const rendus = (ordres || []).map((o, i) => {
    if (!o || o.reorganisation || o.message) return o;
    const cat = categorieDe(o), permis = verbesDe(cfg, cat);
    const v = typeof o.verbe === 'string' ? { libelle: o.verbe } : o.verbe || {};
    let id = v.id && permis.has(v.id) && !v.libre ? v.id : null;
    if (!id) { const cherche = plat(v.id && v.id !== 'autre' ? v.id : v.libelle); for (const [k, lib] of permis) if (plat(k) === cherche || plat(lib) === cherche) { id = k; break; } }
    if (!id) { hors.push({ rang: i + 1, categorie: cat, ecrit: String(v.libelle || v.id || '').slice(0, 120), pour: o.bataille?.id ?? o.bataille ?? o.unite?.id ?? o.unite ?? '?' });
      // il repart en verbe libre AVEC un libellé : sans lui le serveur refuserait la feuille entière (« il manque le verbe »)
      return { ...o, verbe: { id: 'autre', libelle: String(v.libelle || v.id || 'À préciser').slice(0, 120), libre: true } };
    }
    return { ...o, verbe: { id, libelle: permis.get(id), libre: false } };
  });
  return { ordres: rendus, hors };
}

export function correction(hors, cfg) {
  return [
    '', '---', 'TA FEUILLE EST RENVOYÉE : elle porte des verbes hors catalogue.',
    ...hors.map((h) => `- ordre ${h.rang} (${h.pour}) : « ${h.ecrit} » — choisis parmi : ${[...verbesDe(cfg, h.categorie).keys()].join(', ')}`),
    "Réécris `feuille.json` en entier, avec `verbe: { \"id\": … }` pour chacun, et mets ta phrase d'origine dans `but` ou `roles`. Ne change rien d'autre.",
  ].join('\n');
}
