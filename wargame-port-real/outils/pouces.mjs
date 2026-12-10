// LES POUCES DE LA TRIBUNE. Le spectateur lève ou baisse le pouce sur un commentaire du commentateur — sur un passage
// (une bulle du déroulé) ou sur la prise de parole entière (la bulle du fil). On les garde, et on les redit au
// commentateur à chaque prise de parole, pour qu'il sache ce qui porte et ce qui tombe à plat.
//
// Tout est dans chat/pouces-commentaire.json :
//   { partie, pouces: [ { quand, passage: n | null, tour, moment, avis: 'haut' | 'bas', extrait, le } ] }
// `quand` : la date de la ligne de chat/commentaire.jsonl ; `passage` : le rang de la bulle (0, 1, 2…), ou null pour
// la prise de parole entière ; `extrait` : le début de ce qui a été dit là. Un pouce se change, ou se retire (avis null).
// Le commentaire parle de la vérité du terrain : ce fichier ne sort que par la tribune (serveur.mjs, /api/pouces).
import fs from 'node:fs';
import path from 'node:path';

export const REL = path.join('chat', 'pouces-commentaire.json');
const DITS = 14;      // combien de pouces on redit au commentateur, les plus récents d'abord
const court = (s, n) => String(s ?? '').replace(/\s*\[\d+\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

export function lire(racine, partie) {
  let P = null;
  try { P = JSON.parse(fs.readFileSync(path.join(racine, REL), 'utf8')); } catch { P = null; }
  if (!P || !Array.isArray(P.pouces) || (partie?.id && P.partie !== partie.id)) P = { _: 'Les pouces du spectateur de la tribune sur les commentaires (outils/pouces.mjs). Les extraits parlent des deux camps : ce fichier ne se montre qu\'à la tribune.', partie: partie?.id || null, pouces: [] };
  return P;
}

/** Note, change ou retire un pouce. `message` : la ligne du fil du commentateur que le pouce vise. */
export function noter(racine, partie, message, { passage = null, avis = null, extrait = '' } = {}) {
  if (!message || message.de !== 'commentateur') return { erreur: 'Ce commentaire est introuvable.' };
  if (![null, 'haut', 'bas'].includes(avis)) return { erreur: 'Pouce attendu : haut, bas, ou rien.' };
  const rang = passage == null ? null : Math.round(Number(passage));
  if (rang != null && !(rang >= 0 && rang < 40)) return { erreur: 'Passage inconnu.' };
  const P = lire(racine, partie), i = P.pouces.findIndex((p) => p.quand === message.quand && p.passage === rang);
  if (i >= 0) P.pouces.splice(i, 1);
  if (avis) P.pouces.push({ quand: message.quand, passage: rang, tour: message.tour ?? null, moment: message.moment || null, avis, extrait: court(extrait || (rang == null ? message.texte : ''), 260), le: new Date().toISOString() });
  fs.mkdirSync(path.join(racine, 'chat'), { recursive: true });
  fs.writeFileSync(path.join(racine, REL), JSON.stringify(P, null, 2) + '\n');
  return { ok: true, pouces: parMessage(P)[message.quand] || { passages: {}, tout: null } };
}

/** Pour la page : par message (`quand`), le pouce de chaque passage et celui de la prise de parole entière. */
export function parMessage(P) {
  const r = {};
  for (const p of P.pouces) {
    const m = r[p.quand] ||= { passages: {}, tout: null };
    if (p.passage == null) m.tout = p.avis; else m.passages[p.passage] = p.avis;
  }
  return r;
}

/** Ce qu'on dit au commentateur, à la suite de sa consigne du moment. Rien tant qu'aucun pouce n'a été donné. */
export function consigne(P) {
  if (!P.pouces.length) return '';
  const haut = P.pouces.filter((p) => p.avis === 'haut').length, bas = P.pouces.length - haut;
  const ou = (p) => `${p.moment === 'question' ? 'ta réponse' : p.moment === 'avant' ? 'avant' : 'après'}${p.tour != null ? ` le tour ${p.tour}` : ''}${p.passage == null ? ', toute ta prise de parole' : ''}`;
  const lignes = [...P.pouces].sort((a, b) => String(b.le).localeCompare(String(a.le))).slice(0, DITS)
    .map((p) => `  ${p.avis === 'haut' ? '👍 a plu' : '👎 est tombé à plat'} (${ou(p)}) : « ${p.extrait || '…'} »`);
  return `\n\nLES POUCES DE TON PUBLIC. Il lève ou baisse le pouce sur tes passages : ${haut} pouce(s) levé(s), ${bas} baissé(s) depuis le début. Les derniers, du plus récent au plus ancien :\n${lignes.join('\n')}\n`
    + "Tires-en ta leçon sans la réciter : cherche ce que les passages qui ont plu ont en commun (le ton, le chiffre, la pique, la longueur, le sujet) et fais-en davantage ; laisse tomber ce qui est tombé à plat, ou fais-le autrement. Ne refais pas la même blague parce qu'elle a plu une fois, ne mendie pas les pouces et n'en parle pas à chaque fois : une allusion de temps en temps suffit. Un passage sans pouce ne dit rien, ni en bien ni en mal.\n";
}
