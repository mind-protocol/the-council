// L'IMAGE DU TOUR. Après chaque résolution, le commentateur de la tribune décrit UNE scène du tour ; Ideogram la
// peint, et la tribune la montre en grande bulle après ses commentaires (serveur.mjs, direCommentaire ; page/table.js).
//
//   import { peindreTour } from './outils/image-tour.mjs';
//   const rel = await peindreTour({ racine, tour, scene });      // → 'tribune/tour-07-3fa9c1.png', ou lève une erreur
//
// Même style que le palmarès (outils/palmares.mjs). La clé Ideogram est lue dans ../.env ; elle n'est ni affichée,
// ni recopiée, ni écrite dans un journal.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ENDPOINT = 'https://api.ideogram.ai/v1/ideogram-v3/generate';
const PRISE = ' Cinematic film still, photorealistic, shot on anamorphic lens, 35mm film grain, natural practical lighting,'
  + ' muted earthy colour grade, shallow depth of field, gritty late-medieval realism, worn steel and wool and leather,'
  + ' no text, no watermark, no caption.';
const NEGATIF = 'illustration, painting, cartoon, anime, 3d render, video game, glossy fantasy art, text, letters, watermark, logo, modern objects';
export const DOSSIER = 'tribune';

function cle(racine) {
  let lignes;
  try { lignes = fs.readFileSync(path.join(racine, '..', '.env'), 'utf8').split(/\r?\n/); } catch { throw new Error('../.env introuvable : pas de clé Ideogram'); }
  for (const ligne of lignes) if (ligne.startsWith('IDEOGRAM_API_KEY=')) return ligne.slice('IDEOGRAM_API_KEY='.length).trim().replace(/^["']|["']$/g, '');
  throw new Error('IDEOGRAM_API_KEY introuvable dans ../.env');
}

/** Peint la scène et rend le chemin du fichier, relatif à la racine du projet (barres obliques). */
export async function peindreTour({ racine, tour, scene, attente_s = 90 }) {
  const texte = String(scene || '').trim();
  if (texte.length < 20) throw new Error('scène trop courte pour être peinte');
  const corps = new FormData();
  corps.set('prompt', texte.slice(0, 1400) + PRISE);
  corps.set('negative_prompt', NEGATIF);
  corps.set('aspect_ratio', '16x9');
  corps.set('rendering_speed', 'DEFAULT');
  corps.set('style_type', 'REALISTIC');
  corps.set('magic_prompt', 'OFF');
  const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Api-Key': cle(racine) }, body: corps, signal: AbortSignal.timeout(attente_s * 1000) });
  if (!r.ok) throw new Error(`Ideogram : ${r.status} ${(await r.text()).slice(0, 200)}`);
  const url = (await r.json())?.data?.[0]?.url;
  if (!url) throw new Error("Ideogram n'a pas rendu d'image");
  const image = Buffer.from(await (await fetch(url, { signal: AbortSignal.timeout(attente_s * 1000) })).arrayBuffer());
  fs.mkdirSync(path.join(racine, DOSSIER), { recursive: true });
  const nom = `tour-${String(tour).padStart(2, '0')}-${crypto.randomBytes(3).toString('hex')}.png`;
  fs.writeFileSync(path.join(racine, DOSSIER, nom), image);
  return `${DOSSIER}/${nom}`;
}
