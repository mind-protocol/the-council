// LES DEMANDES DES COMMANDANTS, ET LA RÉPONSE QUE LE CHEF DES ARMÉES PROPOSE.
//
// À l'ouverture du tour, le chef des armées lit les rapports des cavaliers et propose, pour chaque demande d'un
// commandant, une réponse (champ `reponses` de son message dans le fil). Elles ne sont plus dans le menu : elles se
// présentent SUR LA CARTE, à la fin de la présentation du chef, une bulle par demande posée sur le commandant
// (page/table.js → decouperParoles, finirDeroule). Dans le déroulé : ✓ envoie la réponse proposée, ✗ ne répond rien,
// 🎙 la réécrit. Une réponse envoyée part comme une lettre (POST /api/reponse) : de vive voix si le commandant est
// auprès du souverain, par cavalier sinon.
//
//   creerReponsesPage({ etat, api, envoyer, esc, fil: () => messages du fil })
//     → { aProposer(message), envoyer(r, texte), ignorer(id), rafraichir() }

export function creerReponsesPage(d) {
  const { etat } = d;
  document.getElementById('reponses-cmd')?.remove();      // l'ancien panneau du menu, s'il traîne
  const tour = () => etat.partie?.tour;
  const cle = () => `reponses-ignorees:${etat.moi?.siege || etat.moi || ''}:${tour()}`;
  const ignorees = () => { try { return new Set(JSON.parse(sessionStorage.getItem(cle()) || '[]')); } catch { return new Set(); } };
  const faites = new Set();      // envoyées depuis cette page, avant même que le fil le dise

  /** Les demandes de ce message du chef qui attendent encore une réponse : ni envoyées, ni écartées, et du tour en cours. */
  function aProposer(m) {
    if (!m || m.tour !== tour() || !Array.isArray(m.reponses) || !m.reponses.length) return [];
    const f = d.fil() || [], parties = f.filter((x) => x.tour === tour() && x.reponse_envoyee);
    const ids = new Set(parties.map((x) => x.reponse_envoyee)), bats = new Set(parties.map((x) => x.bataille)), ign = ignorees();
    return m.reponses.filter((r) => r?.bataille?.id && r.reponse && !ign.has(r.id) && !faites.has(r.id) && !ids.has(r.id) && !bats.has(r.bataille.id));
  }
  /** Envoie la réponse (celle du chef, ou le texte réécrit). Lève une erreur si la table refuse. */
  async function envoyer(r, texte) {
    const t = String(texte || '').trim();
    if (!t) throw new Error('Réponse vide.');
    const rep = await d.envoyer(d.api('reponse'), 'POST', { id: r.id, bataille: r.bataille.id, demande: r.demande, reponse: t });
    if (rep?.erreur) throw new Error(rep.erreur);
    faites.add(r.id);
    if (rep?.messages_scelles) etat.messages_scelles = rep.messages_scelles;
    return rep;
  }
  /** Ne rien répondre à cette demande ce tour : elle ne sera plus présentée. */
  function ignorer(id) {
    const ign = ignorees(); ign.add(id);
    try { sessionStorage.setItem(cle(), JSON.stringify([...ign])); } catch { /* sans mémoire : elle reviendra au rechargement */ }
  }
  return { aProposer, envoyer, ignorer, rafraichir() {} };
}
