// Peint des scènes de la partie avec Ideogram (v3), en style réaliste de cinéma.
// La clé est lue dans le .env du dossier parent (IDEOGRAM_API_KEY) ; elle n'est ni affichée ni recopiée.
// Usage : node outils/peindre-scenes.mjs [identifiant…]   (sans argument : toutes les scènes)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SORTIE = path.join(RACINE, 'images', 'scenes');
const ENDPOINT = 'https://api.ideogram.ai/v1/ideogram-v3/generate';

const PRISE = ' Cinematic film still, photorealistic, shot on anamorphic lens, 35mm film grain, natural practical lighting,'
  + ' muted earthy colour grade, shallow depth of field, gritty late-medieval realism, worn steel and wool and leather,'
  + ' no text, no watermark, no caption.';
const NEGATIF = 'illustration, painting, cartoon, anime, 3d render, video game, glossy fantasy art, text, letters, watermark, logo, modern objects';

const SCENES = {
  'boyau': 'Pitch-dark underground tunnel hewn in raw rock, no daylight anywhere, very narrow, a steep rock-cut staircase rising away from the camera.'
    + ' Seen from behind and below: a file of men-at-arms in mail and kettle helmets climbing the steps two abreast, backs to the camera, axes in hand.'
    + ' The only light is one small shuttered lantern far up the stairs, where a kneeling old locksmith picks the lock of a massive iron-bound oak door.'
    + ' Deep black shadows, warm glow on wet stone, dust in the beam, absolute silence and tension.',
  'heraut': 'Dawn, cold blue light before sunrise. On top of a tall red stone castle curtain wall a herald in green and silver livery stands between merlons,'
    + ' a white banner beside him, torches still burning, calling down to the besiegers.'
    + ' Seen from the foot of the wall, over the shoulders of exhausted besieging soldiers crouched behind wet wooden mantlets, siege ladders lying hidden in the rubble.'
    + ' Smoke from a burning city quarter drifts across the sky.',
  'dragon': 'Morning light. An enormous silver-grey dragon in full flight, airborne, wings fully spread, a small armoured rider on its back,'
    + ' skimming very low over the crenellated battlements of a huge red stone castle, not breathing fire, its vast shadow falling across the wall.'
    + ' Tiny defenders in green cloaks throw themselves flat behind the merlons.'
    + ' Seen from the tiled rooftops of the medieval town below, two longbow archers in the foreground looking up, out of focus.'
    + ' Epic scale, the dragon dwarfs the towers, haze and smoke in the air.',
  'belier': 'Side view inside a dark vaulted stone gateway, almost no light. Two rows of exhausted men-at-arms in mail and kettle helmets, faces grim, teeth clenched, soot and sweat, heave one massive horizontal oak log with an iron head into a closed iron portcullis on the right.'
    + ' The portcullis is dented and bent inward where the ram strikes, several bars snapped, sparks flying.'
    + ' Just above their heads a low sloping roof of rough timber planks covered with soaked animal hides shelters them; burning pitch runs down it and drips at the edges, thick smoke and steam.'
    + ' No one smiles. A dead man lies on the cobbles. Dim cold daylight from the far left, deep shadow, fear and effort.',
};

function cle() {
  for (const ligne of fs.readFileSync(path.join(RACINE, '..', '.env'), 'utf8').split(/\r?\n/)) {
    if (ligne.startsWith('IDEOGRAM_API_KEY=')) return ligne.slice('IDEOGRAM_API_KEY='.length).trim().replace(/^["']|["']$/g, '');
  }
  throw new Error('IDEOGRAM_API_KEY introuvable dans ../.env');
}

async function peindre(k, ident) {
  const corps = new FormData();
  corps.set('prompt', SCENES[ident] + PRISE);
  corps.set('negative_prompt', NEGATIF);
  corps.set('aspect_ratio', '16x9');
  corps.set('rendering_speed', 'DEFAULT');
  corps.set('style_type', 'REALISTIC');
  corps.set('magic_prompt', 'OFF');
  const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Api-Key': k }, body: corps });
  if (!r.ok) throw new Error(`${ident} : ${r.status} ${(await r.text()).slice(0, 300)}`);
  const url = (await r.json()).data[0].url;
  const image = Buffer.from(await (await fetch(url)).arrayBuffer());
  const fichier = path.join(SORTIE, `${ident}.png`);
  fs.writeFileSync(fichier, image);
  console.log(`${ident} : ${fichier} (${Math.round(image.length / 1024)} ko)`);
}

fs.mkdirSync(SORTIE, { recursive: true });
const voulues = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SCENES);
const k = cle();
const resultats = await Promise.allSettled(voulues.map((id) => peindre(k, id)));
for (const r of resultats) if (r.status === 'rejected') console.error(String(r.reason.message || r.reason));
