// LES IA. Trois emplois, tous facultatifs (config.json → ia.active) :
//   bloc(P, D, candidats)       un bloc choisit ses motions parmi celles que la règle lui propose, et dit un mot en séance
//   recit(P, D, film)           l'arbitre raconte la semaine, d'après les faits calculés
//   replique(P, D, id, …)       un délégué répond au joueur, d'après la décision calculée par outils/entretien.mjs
// Aucune ne décide d'un vote. Chaque appel lance `claude -p` sans outils, le texte passé sur l'entrée standard.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { RACINE, presentsDe } from './partie.mjs';
import { NOM_BLOC, titreMotion } from './semaine.mjs';

export function creerIA(conf) {
  if (!conf?.active) return null;
  const cwd = path.join(RACINE, 'partie', 'ia');
  fs.mkdirSync(cwd, { recursive: true });

  function appeler(prompt, delaiMs = (conf.delai_s || 150) * 1000) {
    return new Promise((ok, ko) => {
      const args = ['-p', '--model', conf.modele || 'claude-sonnet-5-5', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--output-format', 'text'];
      const win = process.platform === 'win32';
      // sous Windows la commande passe par l'invite : chaque argument est mis entre guillemets (un argument vide disparaîtrait)
      const p = spawn(conf.commande || 'claude', win ? args.map((x) => '"' + x + '"') : args, { cwd, shell: win, windowsHide: true });
      let sortie = '', err = '';
      const garde = setTimeout(() => { p.kill(); ko(new Error('délai dépassé')); }, delaiMs);
      p.stdout.on('data', (d) => { sortie += d; });
      p.stderr.on('data', (d) => { err += d; });
      p.on('error', (e) => { clearTimeout(garde); ko(e); });
      p.on('close', (code) => { clearTimeout(garde); code === 0 && sortie.trim() ? ok(sortie.trim()) : ko(new Error(`code ${code} ${err.slice(0, 200)}`)); });
      p.stdin.end(prompt);
    });
  }
  const objet = (s) => { const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('pas d\'objet JSON'); return JSON.parse(s.slice(a, b + 1)); };

  const etatDuProjet = (P, D) => D.questions.map((q) => {
    const e = P.projet[q.id], o = (id) => q.options.find((x) => x.id === id)?.texte.toLowerCase();
    return `- ${q.nom} : ${e.statut === 'vote' ? `VOTÉ, ${o(e.courante)}` : e.statut === 'comite' ? 'devant un comité' : e.statut === 'bloque' ? 'bloqué' : e.proposee ? `proposé par la Virginie (${o(e.proposee)}), pas encore voté` : 'pas encore débattu'}`;
  }).join('\n');
  const cadre = (P, D) => `Convention de Philadelphie, été 1787, à huis clos. Semaine ${P.semaine} sur ${D.semaines.length} (${D.semaines.find((s) => s.n === P.semaine)?.dates}).\nLe projet en discussion :\n${etatDuProjet(P, D)}`;

  return {
    appeler,

    async bloc(P, D, c) {
      const prompt = `${cadre(P, D)}

Tu mènes ${NOM_BLOC[c.bloc]} dans cette Convention (ténors : ${c.tenors.join(', ') || 'aucun'}). Voici les motions que ton bloc peut déposer cette semaine, de la plus utile à la moins utile selon tes propres comptes :
${c.motions.map((m) => `- ${m.id} : ${m.titre}`).join('\n')}

Choisis-en une ou deux (pas plus), dis si ton meilleur orateur prend la parole, et donne UNE phrase qu'il prononce en séance (style du XVIIIe siècle, en français, sans guillemets).
Réponds uniquement par un objet JSON : {"motions": ["id", …], "discours": true, "declaration": "…"}`;
      return objet(await appeler(prompt));
    },

    async recit(P, D, film) {
      const nom = (id) => D.parId.get(id)?.nom || id, etat = (id) => D.etats.find((e) => e.id === id).nom;
      const faits = [
        ...film.notes,
        ...film.discours.map((d) => `Discours de ${nom(d.orateur)} pour « ${D.regle.Q.get(d.question).options.find((o) => o.id === d.option).texte} » (${D.regle.Q.get(d.question).court}) ; ${d.ebranles} délégué(s) ébranlé(s).`),
        ...film.declarations.map((d) => `${nom(d.orateur)} a dit : ${d.texte}`),
        ...film.votes.map((v) => `Vote « ${v.titre} » (déposé par ${v.auteurs.join(', ')}) : ${v.adopte ? 'ADOPTÉ' : 'REJETÉ'} ${v.pour} États contre ${v.contre}, ${v.partages} partagé(s). Pour : ${Object.entries(v.parEtat).filter(([, x]) => x.resultat === 'pour').map(([e]) => etat(e)).join(', ') || 'aucun'}. Contre : ${Object.entries(v.parEtat).filter(([, x]) => x.resultat === 'contre').map(([e]) => etat(e)).join(', ') || 'aucun'}. Partagés : ${Object.entries(v.parEtat).filter(([, x]) => x.resultat === 'partage').map(([e]) => etat(e)).join(', ') || 'aucun'}.${v.comite_forme ? ` Un comité est formé : ${v.comite_forme.membres.map(nom).join(', ')}.` : ''}${v.paroles.filter((p) => !p.tenu).map((p) => ` ${nom(p.delegue)} avait donné sa parole à Madison et ne l'a pas tenue (${p.raison}).`).join('')}`),
        `Humeur des délégations (sur 100 ; en dessous de 35 elles parlent de partir) : ${Object.entries(film.dispositions).map(([e, n]) => `${etat(e)} ${n}`).join(', ')}.`,
      ];
      const prompt = `${cadre(P, D)}

Tu es le chroniqueur de la Convention. Raconte la semaine qui vient de s'écouler en 120 à 180 mots, en français, au passé, comme une page des notes de Madison : sobre, précis, avec un ou deux détails de salle (la chaleur, un silence, un visage). N'invente AUCUN vote, AUCUN chiffre, AUCUN nom qui ne soit pas dans les faits ; ne dis rien de ce que pensent les hommes en secret. Pas de titre, pas de liste.

LES FAITS :
${faits.map((f) => '- ' + f).join('\n')}`;
      return await appeler(prompt);
    },

    async replique(P, D, id, { message, decision, fil }) {
      const d = D.parId.get(id), E = D.etats.find((e) => e.id === d.etat), collegues = presentsDe(D).filter((x) => x.etat === d.etat && x.id !== id).map((x) => x.nom);
      const idees = D.questions.map((q) => {
        const o = q.options.find((x) => x.id === D.regle.preferee(q.id, P.ideal[id][q.id])), f = d.ferme[q.id];
        return `- ${q.nom} : tu préfères « ${o.texte.toLowerCase()} » (${f >= 0.9 ? 'tu ne céderas jamais' : f >= 0.65 ? 'tu y tiens' : f >= 0.4 ? 'tu peux en discuter' : 'cela t\'importe peu'})`;
      }).join('\n');
      const consigne = decision.type === 'causer'
        ? 'Il ne te demande rien de précis : réponds en homme poli et prudent, sans rien promettre et sans dévoiler tes comptes.'
        : `CE QUE TU DÉCIDES (c'est arrêté, ne le change pas) : ${decision.dit} Dis-le à ta manière, en donnant ta raison${decision.type === 'sonde' && !decision.mur ? ' ; tu peux être franc sur cette question-là, pas sur les autres' : ''}.`;
      const prompt = `${cadre(P, D)}

Tu es ${d.nom}, délégué de ${E.nom}. ${d.portrait || 'Tu es un délégué discret, qui parle peu en séance.'}
${E.instructions ? `Instructions de ton État : ${E.instructions}\n` : ''}${collegues.length ? `Tes collègues de délégation : ${collegues.join(', ')}.\n` : ''}Ce que tu penses vraiment :
${idees}
Ta confiance en James Madison : ${P.confiance[id] >= 0.7 ? 'bonne' : P.confiance[id] >= 0.4 ? 'réservée' : 'mauvaise, il t\'a manqué de parole'}.

James Madison, de Virginie, est venu te parler en particulier${d.etat === 'va' ? ' (vous êtes de la même délégation)' : ''}.
${fil.length ? 'Ce qui s\'est déjà dit cette semaine :\n' + fil.map((m) => `${m.de === 'vous' ? 'Madison' : d.nom} : ${m.texte}`).join('\n') + '\n' : ''}Madison : ${message || '(il vous aborde)'}

${consigne}
Réponds par ta seule réplique : deux à cinq phrases, en français, dans le ton d'un homme de 1787, à la première personne. Pas de guillemets, pas de didascalie, pas ton nom devant.`;
      return await appeler(prompt, 90000);
    },
  };
}

export { titreMotion };
