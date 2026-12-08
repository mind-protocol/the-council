// Ce que la table fait des rapports de cavaliers (outils/rapports.mjs) : elle ajoute à la consigne de chaque
// commandant celle de son rapport, range ce qu'il a écrit là où outils/vues.mjs le prendra, et met dans le fil du camp
// ce que les cavaliers ont dit en arrivant. Aucune IA ici, et rien de la vérité : seulement ce que le camp sait.
import fs from 'node:fs';
import path from 'node:path';
import { normaliserDit } from './rapports.mjs';

/** d : { abs(...chemin), lireOuNul(...chemin) } prêtés par le serveur. */
export function creerRapportsServeur(d) {
  /** La consigne du rapport, à la suite de celle du commandant (prompts/commandant-rapport.md). */
  const consigne = () => { try { return fs.readFileSync(d.abs('prompts', 'commandant-rapport.md'), 'utf8'); } catch { return ''; } };

  /** Ce qu'un commandant a écrit dans le champ « rapport » de sa feuille, pour le tour dit : rangé pour outils/vues.mjs. */
  function poser(camp, bataille, tour, brut) {
    const dit = normaliserDit(brut);
    if (!dit) return false;
    const f = d.abs('etat', 'batailles', `dit-${camp}-${bataille}.json`);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify({ _: 'Ce que le commandant de cette bataille confie à un cavalier, écrit au début du tour dit (outils/rapports.mjs).', tour, ...dit }, null, 1) + '\n');
    return true;
  }

  /** Le texte nu d'une bulle : pour la voix, la recherche, et tout lecteur qui ne sait pas la dessiner. */
  function enClair(b) {
    const c = b.commandant;
    return [
      b.genre === 'retour' ? `Ordre porté : ${b.ordre || '?'}.` : null,
      b.genre === 'retour' && !b.trouve ? "Je n'ai pas trouvé le commandant : l'ordre n'est pas remis." : null,
      c?.texte ? `${b.commandant_nom || 'Le commandant'} : « ${c.texte} »` : b.genre === 'retour' && b.trouve ? `Ordre remis à ${b.commandant_nom || 'son commandant'}${b.reponse_dans ? ' ; sa réponse est dans le rapport de son propre cavalier.' : ", qui ne m'a rien confié."}` : null,
      c?.intention ? `Son intention : ${c.intention}` : null, c?.demande ? `Il demande : ${c.demande}` : null,
      b.cavalier ? `J'ai vu moi-même : ${b.cavalier}` : null,
      c?.ecrit_au_tour != null ? `(Écrit au début du tour ${c.ecrit_au_tour}.)` : null,
      b.genre === 'rapport' && !c?.texte ? `${b.commandant_nom || 'Le commandant'} ne m'a rien confié de sa main.` : null,
      b.releve ? `État porté sur la carte : ${b.releve}` : null,
    ].filter(Boolean).join('\n');
  }

  /**
   * Les bulles du camp, en messages du fil. Elles se rangent juste AVANT le compte rendu de l'arbitre du même tour
   * (quandCompteRendu(tour) → Date ou null) ; sans compte rendu, à l'heure où la vue a été écrite.
   */
  function pourLeFil(camp, quandCompteRendu) {
    const rel = ['etat', 'batailles', `bulles-${camp}.json`], liste = d.lireOuNul(...rel)?.bulles;
    if (!Array.isArray(liste) || !liste.length) return [];
    let defaut = new Date();
    try { defaut = fs.statSync(d.abs(...rel)).mtime; } catch { /* la vue vient d'être écrite */ }
    const parTour = new Map();
    for (const b of liste) (parTour.get(b.remis_au_tour) || parTour.set(b.remis_au_tour, []).get(b.remis_au_tour)).push(b);
    const messages = [];
    for (const [tour, bs] of parTour) {
      const base = quandCompteRendu(tour)?.getTime() ?? (tour === Math.max(...parTour.keys()) ? defaut.getTime() : null);
      if (base == null) continue;      // un vieux tour dont le compte rendu a disparu : on ne sait plus où le ranger
      bs.forEach((b, i) => messages.push({ quand: new Date(base - (bs.length - i)).toISOString(), tour, de: 'cavalier', bulle: b, texte: enClair(b) }));
    }
    return messages;
  }
  return { consigne, poser, pourLeFil, enClair };
}
