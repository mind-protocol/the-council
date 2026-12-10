// La lecture à voix haute : POST /api/dire { texte } → le son (audio/mpeg), synthétisé par ElevenLabs.
// GET /api/dire → { dispo } : la page sait ainsi si une clé est réglée, sans jamais la voir.
//
// Réglages dans voix/elevenlabs.json (SECRET, hors de git) : { "cle", "voix", "modele", "roles", "qui" }.
// « roles » : une voix et ses réglages par rôle ({ "chef": { "voix", "reglages": { speed, stability, style… } }, "narrateur": … }).
// « qui » : quel auteur de message tient quel rôle ({ "conseiller": "chef", "mj": "narrateur", … }). Sans rôle : la voix par défaut.
// La clé ne quitte pas le serveur. Chaque texte déjà dit est gardé dans voix/cache/ : relire une
// bulle ne coûte rien et ne repasse pas par le réseau.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const CACHE = path.join(ICI, 'cache');
const LONGUEUR_MAX = 1500;        // une bulle est courte ; au-delà on coupe plutôt que de payer un roman
const DELAI_MS = 45_000;
const enCours = new Map();        // clé de cache → promesse : deux demandes du même texte n'en font qu'une

function reglages() {
  try {
    const r = JSON.parse(fs.readFileSync(path.join(ICI, 'elevenlabs.json'), 'utf8'));
    return r && r.cle && r.voix ? r : null;
  } catch { return null; }
}

/** Ce qu'on dit vraiment : sans renvois [n], sans gras ni italique, sans emojis, sans titres ni puces. */
export function nettoyer(texte) {
  return String(texte || '')
    .replace(/\s*\[\d+\]/g, '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*([^*\n]+?)\*/g, '$1').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/^\s*#+\s*/gm, '').replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\s+/g, ' ').trim().slice(0, LONGUEUR_MAX);
}

function lireCorps(req, max = 20_000) {
  return new Promise((resoudre, rejeter) => {
    const morceaux = []; let taille = 0;
    req.on('data', (m) => { taille += m.length; if (taille > max) { rejeter(new Error('Texte trop long.')); req.destroy(); } else morceaux.push(m); });
    req.on('end', () => resoudre(Buffer.concat(morceaux).toString('utf8')));
    req.on('error', rejeter);
  });
}

const QUI = { conseiller: 'chef', mj: 'narrateur', commentateur: 'narrateur' };

async function synthetiser(r, texte, de) {
  const modele = r.modele || 'eleven_multilingual_v2';
  const role = (r.roles || {})[{ ...QUI, ...(r.qui || {}) }[de]] || {};
  const voix = role.voix || r.voix, reglagesVoix = role.reglages || null;
  // Sans réglages propres, la clé reste celle d'avant : les sons déjà gardés resservent.
  const cle = crypto.createHash('sha1').update([voix, modele, ...(reglagesVoix ? [JSON.stringify(reglagesVoix)] : []), texte].join('\n')).digest('hex');
  const fichier = path.join(CACHE, cle + '.mp3');
  if (fs.existsSync(fichier)) return fs.readFileSync(fichier);
  if (enCours.has(cle)) return enCours.get(cle);
  const promesse = (async () => {
    const rep = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voix)}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': r.cle, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text: texte, model_id: modele, ...(reglagesVoix ? { voice_settings: reglagesVoix } : {}) }),
      signal: AbortSignal.timeout(DELAI_MS),
    });
    if (!rep.ok) {
      let detail = '';
      try { const j = await rep.json(); detail = j?.detail?.message || j?.detail?.status || (typeof j?.detail === 'string' ? j.detail : ''); } catch { /* corps illisible */ }
      throw Object.assign(new Error(`ElevenLabs a refusé (${rep.status})${detail ? ' : ' + detail : ''}.`), { statut: rep.status });
    }
    const son = Buffer.from(await rep.arrayBuffer());
    fs.mkdirSync(CACHE, { recursive: true });
    fs.writeFileSync(fichier, son);
    return son;
  })().finally(() => enCours.delete(cle));
  enCours.set(cle, promesse);
  return promesse;
}

export async function traiterDire(req, res, repondre) {
  const r = reglages();
  if (req.method === 'GET') return repondre(res, 200, { dispo: !!r });
  if (!r) return repondre(res, 503, { erreur: 'Lecture à voix haute non réglée : il manque voix/elevenlabs.json.' });
  let texte = '', de = '';
  try { const c = JSON.parse(await lireCorps(req)); texte = nettoyer(c.texte); de = String(c.de || '').slice(0, 30); } catch (e) { return repondre(res, 400, { erreur: e.message || 'Demande illisible.' }); }
  if (!texte) return repondre(res, 400, { erreur: 'Rien à dire.' });
  try {
    const son = await synthetiser(r, texte, de);
    res.writeHead(200, { 'content-type': 'audio/mpeg', 'content-length': son.length, 'cache-control': 'no-store' });
    res.end(son);
  } catch (e) {
    repondre(res, e.statut === 401 || e.statut === 403 ? 502 : 504, { erreur: e.message || 'La synthèse a échoué.' });
  }
}
