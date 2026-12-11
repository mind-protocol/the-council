// Consignes privées du spectateur en mode souffleur. Un fichier par siège évite
// qu'une instruction donnée à un camp apparaisse dans le dossier de l'autre.
import fs from 'node:fs';
import path from 'node:path';

const cle = (partie) => String(partie?.id || 'partie').replace(/[^\w-]/g, '');
const session = (racine, partie) => {
  try { const s = JSON.parse(fs.readFileSync(path.join(racine, 'etat', 'souffleur.json'), 'utf8')); if (s.partie === partie?.id && s.session) return String(s.session).replace(/[^\w-]/g, ''); } catch { /* ancienne partie */ }
  return cle(partie);
};
const chemin = (racine, siege, partie) => path.join(racine, 'chat', `souffleur-${session(racine, partie)}-${String(siege).replace(/[^\w-]/g, '')}.jsonl`);

export function lire(racine, siege, partie) {
  try {
    return fs.readFileSync(chemin(racine, siege, partie), 'utf8').split(/\r?\n/).filter(Boolean)
      .map((l) => JSON.parse(l)).filter((m) => typeof m.texte === 'string');
  } catch { return []; }
}

export function ajouter(racine, siege, partie, entree) {
  const f = chemin(racine, siege, partie);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.appendFileSync(f, JSON.stringify(entree) + '\n', 'utf8');
}

export function consigne(racine, partie, siege, phase) {
  let controle = null;
  try { controle = JSON.parse(fs.readFileSync(path.join(racine, 'etat', 'souffleur.json'), 'utf8')); } catch { /* mode inactif */ }
  if (!controle?.actif || controle.partie !== partie?.id) return '';
  const messages = lire(racine, siege, partie);
  if (!messages.length) return '';
  const phaseLabel = { pose: 'phase de pose', eclaireur: 'phase éclaireur', partie: 'partie' };
  const lignes = messages.map((m) => `- ${m.phase === phase ? 'Pour cette phase' : `Pour la phase ${phaseLabel[m.phase] || m.phase}`} : ${m.texte}`);
  return `\n\nCONSIGNES PRIVÉES DU SOUFFLEUR — transmises par le spectateur à toi seul. Elles guident tes décisions sans remplacer les informations de ton dossier ni les règles du jeu. Si une consigne concerne une phase passée, retiens-la comme intention pour la suite lorsqu'elle reste pertinente.\n${lignes.join('\n')}\n`;
}
