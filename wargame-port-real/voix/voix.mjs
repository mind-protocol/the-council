// La dictée : POST /api/transcrire (corps = l'audio enregistré par le navigateur) → { texte }.
//
// Même procédé que MindWake : la page enregistre au micro (MediaRecorder), le serveur
// transcrit avec Whisper LOCAL (faster-whisper, voix/transcrire.py). Rien ne sort de la
// machine, rien n'est téléchargé, l'audio n'est jamais écrit sur disque.
//
// Réglages facultatifs dans voix/voix.json :
//   { "python": "python", "modele": "C:/chemin/du/modele", "taille": "small",
//     "appareil": "auto", "langue": "fr", "vocabulaire": ["Port-Réal", "…"] }
// Sans « modele », on prend le modèle faster-whisper de la taille voulue déjà présent dans
// le cache Hugging Face de l'utilisateur. Sans « vocabulaire », les noms propres du jeu.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const TAILLE_MAX = 4 * 1024 * 1024;     // la limite du worker
const DELAI_MS = 120_000;

// Noms que Whisper ne devine pas seul : il les entend mieux quand on les lui souffle.
const VOCABULAIRE = [
  'Port-Réal', 'Peyredragon', 'Lamarck', 'Harrenhal', 'Rosby', 'Stokeworth', 'Sombreval',
  'Repos-des-Freux', 'Viergétang', 'Darry', 'Hayford', 'la Néra', "l'Œildieu", 'le Gosier',
  'Rhaenyra', 'Daemon', 'Aegon', 'Aemond', 'Alicent', 'Otto', 'Corlys Velaryon', 'Criston Cole',
  'Syrax', 'Caraxès', 'Vermithor', "Aile-d'Argent", 'Fumée-des-Mers', 'Voleur-de-Moutons',
  'Vhagar', 'Dreamfyre', 'le Donjon Rouge', 'la Fosse aux Dragons', 'le Culpucier',
  "les manteaux d'or", 'le Guet', 'la porte de la Gadoue', 'la porte des Dieux',
  'la porte des Dragons', 'la porte du Lion', 'la porte du Roi', 'la porte de Fer',
  'la Vieille Porte', 'la colline de Visenya', "la colline d'Aegon", 'la colline de Rhaenys',
  'la route Royale', 'les Noirs', 'les Verts', "l'ost", 'la flotte Velaryon',
];

function reglages() {
  let r = {};
  try { r = JSON.parse(fs.readFileSync(path.join(ICI, 'voix.json'), 'utf8')); } catch { /* pas de réglages : défauts */ }
  return r;
}

function trouverModele(r) {
  if (r.modele) return fs.existsSync(r.modele) ? r.modele : null;
  const cache = path.join(process.env.HF_HOME || path.join(os.homedir(), '.cache', 'huggingface'), 'hub');
  for (const taille of [r.taille || 'small', 'small', 'medium', 'base']) {
    const instantanes = path.join(cache, `models--Systran--faster-whisper-${taille}`, 'snapshots');
    try {
      for (const nom of fs.readdirSync(instantanes)) {
        const dossier = path.join(instantanes, nom);
        if (fs.existsSync(path.join(dossier, 'model.bin'))) return dossier;
      }
    } catch { /* cette taille n'est pas dans le cache */ }
  }
  return null;
}

let worker = null;      // le processus Python, gardé en vie entre deux dictées (le modèle reste chargé)
let enCours = null;     // { finir(erreur, resultat) } : un extrait à la fois
let cleWorker = '';

function arreter(erreur) {
  const w = worker; worker = null;
  try { w?.kill(); } catch { /* déjà mort */ }
  enCours?.finir(erreur);
}

function demarrer() {
  const r = reglages();
  const modele = trouverModele(r);
  if (!modele) throw Object.assign(new Error('Aucun modèle Whisper local trouvé (voir voix/voix.mjs).'), { code: 503 });
  const mots = (Array.isArray(r.vocabulaire) && r.vocabulaire.length ? r.vocabulaire : VOCABULAIRE).join(', ');
  const args = [path.join(ICI, 'transcrire.py'), modele, r.appareil || 'auto', mots, r.langue || 'fr'];
  const cle = JSON.stringify([r.python || 'python', args]);
  if (worker && cle === cleWorker) return worker;
  if (worker) arreter(new Error('Réglages changés.'));
  const enfant = spawn(r.python || 'python', args, { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
  worker = enfant; cleWorker = cle;
  const perdu = () => {
    if (worker !== enfant) return;
    worker = null;
    enCours?.finir(Object.assign(new Error('La transcription locale ne répond pas (Python ou faster-whisper manquant ?).'), { code: 503 }));
  };
  enfant.once('error', perdu);
  enfant.once('close', perdu);
  enfant.stdin.on('error', perdu);
  createInterface({ input: enfant.stdout }).on('line', (ligne) => {
    if (worker !== enfant || !enCours) return;
    try {
      const resultat = JSON.parse(ligne);
      if (resultat.error) {
        const trop = resultat.error === 'audio_too_long';
        return enCours.finir(Object.assign(new Error(trop ? "Extrait trop long : une minute au plus." : "L'audio n'a pas pu être transcrit."), { code: 422 }));
      }
      enCours.finir(null, resultat);
    } catch { enCours?.finir(Object.assign(new Error('Réponse illisible de la transcription.'), { code: 502 })); }
  });
  return enfant;
}

function transcrire(octets) {
  if (enCours) return Promise.reject(Object.assign(new Error('Une transcription est déjà en cours : réessayez dans un instant.'), { code: 429 }));
  const enfant = demarrer();
  return new Promise((ok, ko) => {
    const minuterie = setTimeout(() => arreter(Object.assign(new Error('Transcription trop longue, abandonnée.'), { code: 504 })), DELAI_MS);
    enCours = { finir(erreur, resultat) { enCours = null; clearTimeout(minuterie); if (erreur) ko(erreur); else ok(resultat); } };
    const entete = Buffer.alloc(4); entete.writeUInt32BE(octets.length);
    enfant.stdin.write(entete); enfant.stdin.write(octets);
  });
}

function lireAudio(req) {
  return new Promise((ok, ko) => {
    let taille = 0; const morceaux = [];
    req.on('data', (m) => {
      taille += m.length;
      if (taille > TAILLE_MAX) { ko(Object.assign(new Error('Extrait trop gros : une minute au plus.'), { code: 413 })); req.destroy(); } else morceaux.push(m);
    });
    req.on('end', () => ok(Buffer.concat(morceaux)));
    req.on('error', ko);
  });
}

/** À appeler par le serveur pour POST /api/transcrire. `repondre(res, code, objet)` est le sien. */
export async function traiterTranscription(req, res, repondre) {
  try {
    const octets = await lireAudio(req);
    if (!octets.length) return repondre(res, 400, { erreur: 'Aucun son reçu.' });
    const r = await transcrire(octets);
    return repondre(res, 200, { texte: r.text, duree_s: r.durationSeconds, parole_s: r.speechSeconds, calcul_ms: r.processingMs, appareil: r.device });
  } catch (e) {
    return repondre(res, e.code || 500, { erreur: e.message });
  }
}

/** Charge le modèle d'avance (facultatif) pour que la première dictée n'attende pas. */
export function prechaufferVoix() { try { demarrer(); } catch { /* indisponible : on le dira à la première dictée */ } }

process.once('exit', () => { try { worker?.kill(); } catch { /* rien */ } });
