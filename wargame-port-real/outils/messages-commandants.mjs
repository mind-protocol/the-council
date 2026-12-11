// Les messages aux commandants de bataille, l'hypothèse sur l'ennemi et la fin de tour automatique.
//
// Camp qui commande par cavaliers (livret, 13 bis ; outils/cavaliers.mjs) : le chef des armées ne propose plus
// d'ordres de bataille. Il tient une hypothèse sur l'ennemi, propose des plans (A, B, C), et une fois un plan adopté
// il rédige UN MESSAGE par bataille : mission, limite, conduite devant l'imprévu, compte rendu attendu.
// C'est LUI qui les fait partir : dès sa réponse ils sont scellés dans conseil/messages-<siège>.json, sans relecture
// du souverain, et rejoignent la feuille quand elle est rendue, sous la forme d'un ordre de bataille qui porte
// « message ». Le souverain voit ce qui est parti ; il peut seulement tout retenir avant la fin du tour.
// Le souverain est soit en reconnaissance, soit au quartier général (enReconnaissance) : en reconnaissance, aucun
// plan n'est adopté et aucun message ne part en son nom.
// C'est donc le courrier ordinaire qui les achemine (cavaliers.mjs → courrierDuTour) : à la voix dans le secteur du
// souverain, sinon par cavalier. Le commandant les trouve dans sa vue (ordres_recus, outils/vues.mjs) et décide alors
// des ordres de ses troupes. La table n'applique jamais un message aux troupes elle-même (outils/executer.mjs).
//
// Ce module ne lit ni la vérité ni l'autre camp : seulement la vue du camp, que le serveur lui passe.
import path from 'node:path';
import crypto from 'node:crypto';
import { reglages, actif, souverainsDe, chevauchee, pied, volTrace, aPorteeDeVoix, porteeDeVoix } from './cavaliers.mjs';

// Un nom dit par le chef des armées, ramené à l'essentiel : sans accents, sans casse, sans article ni ponctuation.
const norme = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(la|le|les|l) /, '');

/** Les quatre parties d'un message, en clair : pour le commandant qui le reçoit, pour l'arbitre, pour le fil. */
export function texteDuMessage(m, sep = '\n') {
  if (!m || !m.mission) return '';
  return [`MISSION : ${m.mission}`, m.limite && `LIMITE À NE PAS FRANCHIR : ${m.limite}`, m.imprevu && `DEVANT L'IMPRÉVU : ${m.imprevu}`, m.compte_rendu && `COMPTE RENDU ATTENDU : ${m.compte_rendu}`].filter(Boolean).join(sep);
}

/**
 * d : ce que le serveur prête — lireOuNul, lireJson, ecrireJson, supprimer(rel), lirePartie, contexte(ech), lireVue(ech, camp),
 * chefDe, bataillesPour, resoudreLieu, resoudreRef, texte(v, max), ajouterLigne(rel, message), relConseil(camp),
 * feuilleRendue(ech, tour, siege), estHumain(partie, siege), brouillon(ech, tour, siege), lirePlan(camp),
 * ecrirePlan(camp, plan), conseilEnCours(siege) : une demande au chef des armées qui peut encore donner des lettres.
 */
export function creerMessages(d) {
  const rel = (siege) => path.join('conseil', `messages-${siege}.json`);
  const parCavaliers = (cfg, camp) => { try { return actif(cfg, camp, d.lireOuNul('etat', 'batailles.json')); } catch { return false; } };
  /** Ce siège est-il le souverain d'un camp qui commande par cavaliers ? Lui seul écrit aux commandants. */
  const pourSiege = (ech, siege) => {
    if (ech !== 'ville') return false;
    const partie = d.lirePartie(), cfg = d.contexte(ech).cfg, camp = partie.sieges[siege]?.camp;
    return !!camp && parCavaliers(cfg, camp) && souverainsDe(partie, cfg, camp).includes(siege);
  };

  /**
   * Le souverain est-il en reconnaissance ce tour ? Il a tracé un vol, son pion vole déjà en reconnaissance, ou il
   * vient de s'en donner l'ordre (dans « feuille » si on la donne, sinon dans son brouillon).
   */
  function enReconnaissance(ech, siege, vue, feuille) {
    try {
      if (!pourSiege(ech, siege)) return false;
      if (d.contexte(ech).cfg.commandants?.voler_ou_commander === false) return false;      // règle éteinte : voler n'empêche plus de commander
      const partie = d.lirePartie(), camp = partie.sieges[siege].camp, v = vue || d.lireVue(ech, camp) || {};
      const tour = partie.echelles[ech].tour;
      if (volTrace(tour, siege)) return true;      // voler ou commander : un vol tracé ce tour suffit
      const id = d.chefDe(partie, siege, v)?.pion;
      if (!id) return false;
      if (v.cavaliers?.en_reconnaissance || /reconn/i.test((v.forces || []).find((x) => x.id === id)?.posture || '')) return true;
      const ordres = (Array.isArray(feuille?.ordres) ? feuille.ordres : d.brouillon(ech, tour, siege)?.ordres) || [];
      return ordres.some((o) => (o.unite?.id ?? o.unite) === id && /reconn/i.test(typeof o.verbe === 'string' ? o.verbe : `${o.verbe?.id || ''} ${o.verbe?.libelle || ''}`));
    } catch { return false; }
  }
  const REFUS_RECO = 'Vous êtes en reconnaissance ce tour : aucun plan ne peut être adopté et aucun message ne part en votre nom. Le chef des armées poursuit le plan déjà validé.';

  // Comment un message atteindra son commandant, estimé d'après la vue du camp (les portes fermées n'y sont pas :
  // c'est une estimation, « si la route est libre » ; l'arbitre compte le trajet vrai).
  function acheminement(c, ech, camp, siege, vue, bat) {
    try {
      const partie = d.lirePartie(), R = reglages(c.cfg), parId = new Map((vue.forces || []).map((f) => [f.id, f]));
      // le souverain : le pion avec lequel il se tient, ou, à pied, le secteur du lieu où il est
      const ch = d.chefDe(partie, siege, vue), moi = ch?.pion ? parId.get(ch.pion) : ch?.x != null ? { id: null, secteur: c.rattacher(ch.x, ch.y)?.secteur?.id, x: ch.x, y: ch.y } : null, cible = parId.get(bat.chef.pion);
      if (!moi?.secteur || !cible?.secteur) return { moyen: 'inconnu', texte: 'trajet inconnu' };
      // le commandant écrit ses ordres à l'ouverture d'un tour : une lettre remise au tour N agit au tour N + 1
      const T = partie.echelles[ech].tour;
      const aLaVoix = aPorteeDeVoix(moi, cible, porteeDeVoix(c.cfg));      // 250 m par défaut, mesurés entre les pions
      if (aLaVoix && c.cfg.commandants?.reaction_immediate === true) return { moyen: 'voix', minutes: 0, tours: 0, agit_au_tour: T, texte: 'de vive voix : le commandant refait ses ordres aussitôt, ils changent dès ce tour' };
      if (aLaVoix) return { moyen: 'voix', minutes: 0, tours: 0, agit_au_tour: T + 1, texte: `de vive voix : le commandant donnera ses ordres au tour ${T + 1}` };
      const carte = d.lireJson(c.cfg.fichiers.secteurs);
      // LA ROUTE ET SON RISQUE, D'APRÈS LA VUE DU CAMP : les quartiers où il voit l'ennemi (observation placée, de moins de
      // trois heures, hors dragons, personnes et navires), seul ou parmi les siens. Le cavalier les évite si le détour reste
      // sous le double ; l'arbitre, lui, compte sur la vérité.
      const eux = new Set((vue.observations || []).filter((o) => o.secteur && o.x != null && !o.entendu && (o.age_heures ?? 0) <= 3 && !/dragon|personne|navire|nef|galere|barque|reseau/i.test(`${o.genre || ''} ${o.pion_type || ''}`)).map((o) => o.secteur));
      const siens = new Set((vue.forces || []).filter((f) => f.secteur && !f.a_bord_de).map((f) => f.secteur));
      const ennemis = { seul: new Set([...eux].filter((s) => !siens.has(s))), dispute: new Set([...eux].filter((s) => siens.has(s))) };
      const r = chevauchee(carte, { portes: {}, secteurs: {} }, camp, pied(carte, moi), cible.secteur, R, { jusqua: cible, ennemis });
      if (!r) return { moyen: 'aucun', texte: 'aucun chemin à cheval : ce message ne peut pas partir' };
      const nomS = (id) => carte.secteurs.find((s) => s.id === id)?.nom || id, k = r.risques || { seul: 0, dispute: 0 };
      const risque = !k.seul && !k.dispute ? "sûre d'après ce que tu vois" : [k.seul ? `${k.seul} quartier(s) que l'ennemi tient seul (le cavalier passe sur 7+)` : '', k.dispute ? `${k.dispute} quartier(s) disputé(s) (5+)` : ''].filter(Boolean).join(', ');
      const route = `${(r.par || []).length > 1 ? 'par ' + r.par.slice(0, -1).map(nomS).join(', ') : 'directe'}, ${r.minutes} min, ${risque}${r.detour ? ` — détour pris pour éviter l'ennemi (le plus court : ${r.detour.direct_min} min, à travers ${r.detour.direct.seul + r.detour.direct.dispute} quartier(s) où il est)` : ''}`;
      // la durée d'un tour, comptée comme l'arbitre la compte (outils/preparer.mjs)
      const P = partie.echelles[ech], A = c.cfg.phases?.assaut || {};
      const heures = Number(P.duree_tour_heures) || (T >= (A.duree_des_le_tour || 1) ? Number(A.duree_tour_heures) || 1 : 1), dureeMin = P.phase === 'assaut' ? 60 * heures : 720;
      const tours = Math.round(r.minutes / dureeMin);
      // une lettre qui atteint le commandant au cours d'un tour est déjà dans les ordres qu'il écrit pour ce tour (outils/vues.mjs)
      const agit = T + Math.max(1, tours);
      // la distance à vol d'oiseau et la portée de voix : le souverain doit voir ce que lui coûte de se tenir loin
      const voix = porteeDeVoix(c.cfg), loin = [moi.x, moi.y, cible.x, cible.y].every(Number.isFinite) ? Math.round(Math.hypot(moi.x - cible.x, moi.y - cible.y) / 10) * 10 : null;
      const ou = loin != null ? `le commandant est à ${loin} m du souverain, hors de voix (${voix} m)` : `le commandant est hors de voix (${voix} m)`;
      return { moyen: 'cavalier', minutes: r.minutes, tours, agit_au_tour: agit, distance_m: loin, voix_m: voix, duree_tour_min: dureeMin, route, risques: k,
        texte: `par cavalier : ${ou} ; environ ${r.minutes} min si la route est libre (${route}), la lettre jouera au tour ${agit}. À moins de ${voix} m, la voix suffit et il refait ses ordres sans attendre le cavalier` };
    } catch { return { moyen: 'inconnu', texte: 'trajet inconnu' }; }
  }

  // La bataille que le chef des armées désigne : par son identifiant, sinon par son nom (ou celui de son commandant),
  // sans tenir compte des accents, de la casse ni de l'article ; un nom approchant ne vaut que s'il n'en désigne qu'une.
  function trouverBataille(bs, ref) {
    const miennes = bs.filter((x) => x.a_moi), brut = ref?.id ?? ref?.nom ?? ref, n = norme(brut);
    const exacte = miennes.find((x) => x.id === brut);
    if (exacte || !n) return exacte || null;
    const egales = miennes.filter((x) => norme(x.id) === n || norme(x.nom) === n || norme(x.chef?.nom) === n);
    if (egales.length) return egales.length === 1 ? egales[0] : null;
    const proches = miennes.filter((x) => { const a = norme(x.nom); return a && (a.includes(n) || n.includes(a)); });
    return proches.length === 1 ? proches[0] : null;
  }
  // Vérifie les lettres du chef des armées : une bataille que ce siège commande, une mission ; une seule lettre par
  // bataille. Une lettre écartée n'est jamais jetée en silence : la raison va dans « rejets » (« lettre écartée : … »).
  function nettoyer(c, ech, camp, siege, liste, vue, rejets = []) {
    const bs = d.bataillesPour(c, camp, vue.forces || [], siege), vus = new Set(), res = [];
    const connues = bs.filter((x) => x.a_moi).map((x) => `« ${x.nom} » (${x.id})`).join(', ') || 'aucune';
    for (const m of Array.isArray(liste) ? liste.slice(0, 12) : []) {
      const b = trouverBataille(bs, m?.bataille), mission = d.texte(m?.mission, 900);
      const dite = d.texte(String(m?.bataille?.id ?? m?.bataille?.nom ?? m?.bataille ?? ''), 60) || '?';
      if (!b) { rejets.push(`lettre écartée : « ${dite} » n'est pas une de vos batailles (vos batailles : ${connues})`); continue; }
      if (vus.has(b.id)) { rejets.push(`lettre écartée : une seconde lettre pour « ${b.nom} » dans la même réponse`); continue; }
      if (!mission) { rejets.push(`lettre écartée : la lettre pour « ${b.nom} » n'a pas de mission`); continue; }
      vus.add(b.id);
      let lieu = null;
      try { lieu = m.lieu ? (Number.isFinite(m.lieu.x) && Number.isFinite(m.lieu.y) ? c.rattacher(m.lieu.x, m.lieu.y) : d.resoudreLieu(c, m.lieu, camp)) : null; } catch { lieu = null; }
      res.push({
        id: d.texte(String(m.id || ''), 24).replace(/[^\w-]/g, '') || crypto.randomUUID().slice(0, 8),
        bataille: { id: b.id, nom: b.nom, chef: b.chef.nom }, lieu,
        mission, limite: d.texte(m.limite, 600), imprevu: d.texte(m.imprevu, 900), compte_rendu: d.texte(m.compte_rendu, 400),
        acheminement: acheminement(c, ech, camp, siege, vue, b),
      });
    }
    return res;
  }

  // LES RÉPONSES AUX DEMANDES DES COMMANDANTS. Le chef des armées en propose une par demande lue dans les rapports
  // (champ `reponses` de sa réponse) ; elles ne partent PAS : le souverain valide chacune d'un clic (POST /api/reponse).
  function nettoyerReponses(c, camp, siege, liste, vue) {
    const bs = d.bataillesPour(c, camp, vue.forces || [], siege), vus = new Set(), res = [];
    for (const r of Array.isArray(liste) ? liste.slice(0, 8) : []) {
      const b = trouverBataille(bs, r?.bataille), reponse = d.texte(r?.reponse, 500);
      if (!b || !reponse || vus.has(b.id)) continue;
      vus.add(b.id);
      res.push({ id: crypto.randomUUID().slice(0, 8), bataille: { id: b.id, nom: b.nom, chef: b.chef.nom }, demande: d.texte(r.demande, 300),
        avis: ['oui', 'non', 'plus tard'].includes(r.avis) ? r.avis : null, reponse });
    }
    return res;
  }
  // POST /api/reponse : { bataille, demande, reponse, id } — le souverain valide une réponse. Elle part comme une lettre
  // (à la voix ou par cavalier) ; si cette bataille a déjà une lettre ce tour, la réponse s'y ajoute.
  function repondreDemande(siege, ech, corps) {
    const partie = d.lirePartie();
    if (!partie.sieges[siege] || !corps) return [400, { erreur: 'Demande refusée.' }];
    if (!d.estHumain(partie, siege)) return [403, { erreur: "Ce siège est tenu par l'IA." }];
    if (!pourSiege(ech, siege)) return [400, { erreur: "Ce siège n'écrit pas à des commandants de bataille." }];
    const c = d.contexte(ech), camp = partie.sieges[siege].camp, tour = partie.echelles[ech].tour, vue = d.lireVue(ech, camp) || { forces: [] };
    if (d.feuilleRendue(ech, tour, siege)) return [409, { erreur: 'La feuille de ce tour est déjà rendue : plus rien ne part.' }];
    if (enReconnaissance(ech, siege, vue)) return [409, { erreur: 'Vous êtes en reconnaissance ce tour : rien ne part.' }];
    const reponse = d.texte(corps.reponse, 500), demande = d.texte(corps.demande, 300);
    if (!reponse) return [400, { erreur: 'Réponse vide.' }];
    const suite = `RÉPONSE À VOTRE DEMANDE${demande ? ` (« ${demande} »)` : ''} : ${reponse}`;
    const deja = scelles(ech, siege)?.messages || [], rejets = [];
    const [net] = nettoyer(c, ech, camp, siege, [{ bataille: corps.bataille, mission: `Votre mission ne change pas. ${suite}` }], vue, rejets);
    if (!net) return [400, { erreur: rejets[0] || 'Bataille inconnue.' }];
    const ancien = deja.find((m) => m.bataille.id === net.bataille.id);
    const lettre = ancien ? { ...ancien, mission: d.texte(`${ancien.mission}
${suite}`, 1500) } : net;
    const sc = ecrireScelles(c, ech, camp, siege, tour, [...deja.filter((m) => m.bataille.id !== net.bataille.id), lettre], vue);
    const moyen = lettre.acheminement?.moyen === 'voix' ? 'de vive voix' : 'par cavalier';
    d.ajouterLigne(d.relConseil(camp, siege), { tour, de: 'table', pour: siege, reponse_envoyee: d.texte(String(corps.id || ''), 24) || null, bataille: net.bataille.id,
      texte: `Réponse envoyée au commandant de « ${net.bataille.nom} », ${moyen} : ${reponse}` });
    return [200, { ok: true, messages_scelles: sc, moyen }];
  }

  // L'hypothèse du chef des armées sur l'ennemi : quelques lignes, chacune avec son lieu, sa fourchette, sa certitude.
  function nettoyerHypothese(c, vue, liste) {
    const res = [];
    for (const h of Array.isArray(liste) ? liste.slice(0, 8) : []) {
      const quoi = d.texte(h?.quoi, 160);
      if (!quoi) continue;
      let ou = null;
      try { ou = h.ou ? d.resoudreRef(c, vue, h.ou) : null; } catch { ou = null; }
      const cert = String(h.certitude || '').toLowerCase();
      res.push({
        ou: ou ? { genre: ou.genre, id: ou.id, nom: ou.nom, x: ou.x, y: ou.y } : null, ou_texte: ou?.nom || d.texte(typeof h.ou === 'string' ? h.ou : h.ou?.repere || h.ou?.secteur || '', 80),
        quoi, combien: d.texte(String(h.combien ?? ''), 60), certitude: /^vu/.test(cert) ? 'vu' : /^rapport/.test(cert) ? 'rapporte' : 'suppose',
        source: d.texte(h.source, 200), dement: d.texte(h.dement, 300),
      });
    }
    return res;
  }
  /** La dernière hypothèse dite au siège, relue du fil : redonnée au chef des armées à chaque appel. */
  function derniereHypothese(camp, siege) {
    const l = d.lireLignes(d.relConseil(camp, siege));
    for (let i = l.length - 1; i >= 0; i--) if (l[i].de === 'conseiller' && l[i].pour === siege && Array.isArray(l[i].hypothese) && l[i].hypothese.length) return { tour: l[i].tour, lignes: l[i].hypothese };
    return null;
  }

  /** Les messages scellés par ce siège pour le tour en cours, ou null. */
  function scelles(ech, siege) {
    const m = d.lireOuNul(rel(siege)), tour = d.lirePartie().echelles[ech]?.tour;
    return m && m.echelle === ech && m.tour === tour && Array.isArray(m.messages) ? m : null;
  }
  // Un message scellé, tel qu'il entre dans la feuille : un ordre de bataille au verbe libre, qui porte « message ».
  const ordreDuMessage = (m) => ({
    bataille: m.bataille.id, verbe: { libelle: 'Message au commandant', libre: true }, lieu: m.lieu || null, quand: 'immédiatement',
    but: m.mission, arret: (m.limite || '').slice(0, 400), condition: m.imprevu || '',
    message: { mission: m.mission, limite: m.limite || '', imprevu: m.imprevu || '', compte_rendu: m.compte_rendu || '' },
  });
  /** La feuille que le siège rend, avec ses messages scellés : un message remplace tout autre ordre à la même bataille. */
  function avec(ech, siege, corps) {
    const sc = scelles(ech, siege);
    if (!sc || !sc.messages.length || enReconnaissance(ech, siege, null, corps)) return corps;
    const visees = new Set(sc.messages.map((m) => m.bataille.id));
    const autres = (Array.isArray(corps.ordres) ? corps.ordres : []).filter((o) => o?.reorganisation || !visees.has(o?.bataille?.id ?? o?.bataille));
    return { ...corps, ordres: [...autres, ...sc.messages.map(ordreDuMessage)] };
  }
  // Avant d'enregistrer la feuille : ce qui ferait perdre des lettres sans le dire. Rend { erreur } ou null.
  //  - des lettres sont parties et la feuille (ou un vol tracé) met le souverain en reconnaissance : c'est l'un ou l'autre ;
  //  - le chef des armées n'a pas fini de répondre : s'il écrit des lettres, elles arriveraient après la feuille.
  //    Presser « Fin du tour » une seconde fois dans les deux minutes passe outre.
  const insistances = new Map();
  function refusDeRendre(ech, siege, corps) {
    if (!pourSiege(ech, siege)) return null;
    const n = scelles(ech, siege)?.messages.length || 0;
    if (n && enReconnaissance(ech, siege, null, corps))
      return { erreur: `Le chef des armées a fait partir ${n} lettre${n > 1 ? 's' : ''} et vous partez en reconnaissance ce tour : c'est l'un ou l'autre. Pour que les lettres partent, ôtez l'ordre de reconnaissance (ou renoncez au vol). Pour voler, pressez d'abord « Tout retenir » : les lettres ne partiront pas.`, lettres_ou_vol: true };
    if (d.conseilEnCours(siege)) {
      const t = insistances.get(siege);
      if (t && Date.now() - t < 120000) { insistances.delete(siege); return null; }
      insistances.set(siege, Date.now());
      return { erreur: "Le chef des armées n'a pas fini de vous répondre : s'il écrit des lettres, elles seraient perdues. Attendez sa réponse. Pour rendre quand même, pressez de nouveau « Fin du tour ».", attente_chef: true };
    }
    insistances.delete(siege);
    return null;
  }
  /** Le champ « message » d'un ordre de feuille, vérifié (ou rien). */
  function champMessage(o, estBataille) {
    const m = o?.message;
    if (!estBataille || !m || typeof m !== 'object' || !d.texte(m.mission, 900)) return {};
    return { message: { mission: d.texte(m.mission, 900), limite: d.texte(m.limite, 600), imprevu: d.texte(m.imprevu, 900), compte_rendu: d.texte(m.compte_rendu, 400) } };
  }

  // La fin de tour automatique (echelles/<id>.json, « conseiller.fin_de_tour_auto ») : quand le chef des armées a fait
  // partir ses messages, ou que le souverain dit qu'il n'envoie rien, la page rend la feuille d'elle-même après un
  // court délai annulable.
  function finAuto(cfg) {
    const r = cfg.conseiller?.fin_de_tour_auto;
    return { actif: r === true || (!!r && typeof r === 'object' && r.actif === true), delai_s: Math.min(120, Math.max(3, Number(r?.delai_s) || 20)) };
  }

  /** Ce que l'état donne à la page d'un siège. */
  const pourEtat = (ech, siege, cfg) => ({ messages_scelles: ech === 'ville' ? scelles(ech, siege) : null, par_messages: pourSiege(ech, siege), en_reconnaissance: enReconnaissance(ech, siege), fin_auto: finAuto(cfg) });

  const cavaliersDe = (c, camp, vue, messages) => ({ libres: (vue.cavaliers || d.cavaliersAuDepart(c.cfg, camp))?.libres ?? null, requis: messages.filter((m) => m.acheminement.moyen !== 'voix').length });
  const ecrireScelles = (c, ech, camp, siege, tour, messages, vue) => {
    const sc = { siege, echelle: ech, tour, scelles_le: new Date().toISOString(), messages, cavaliers: cavaliersDe(c, camp, vue, messages) };
    d.ecrireJson(rel(siege), sc);
    return sc;
  };
  // Le chef des armées vient de répondre : ce qu'il a écrit aux commandants PART, sans relecture. Un message à une
  // bataille remplace celui qu'elle avait déjà reçu ce tour. En reconnaissance : ni plan ni message. Modifie « rep ».
  function apresReponse(c, ech, camp, siege, rep) {
    const tour = d.lirePartie().echelles[ech].tour;
    if (!pourSiege(ech, siege)) return rep;
    const vue = d.lireVue(ech, camp) || { forces: [] };
    // une lettre que la table n'a pas pu adresser : dite au souverain, dans le fil et dans le panneau
    const ecartees = (rep.verification?.rejets || []).filter((x) => /^lettre écartée/.test(x));
    if (ecartees.length) rep.lettres_ecartees = ecartees;
    const voulu = rep.plan_adopte;
    delete rep.plan_adopte;
    const raison = enReconnaissance(ech, siege, vue) ? 'le souverain est en reconnaissance ce tour' : d.feuilleRendue(ech, tour, siege) ? 'la feuille de ce tour est déjà rendue' : '';
    if (raison && (rep.plans || rep.messages || voulu || rep.calendrier)) { rep.retenus = `Ni plan ni message ni calendrier : ${raison}.`; delete rep.plans; delete rep.messages; delete rep.calendrier; return rep; }
    // le souverain a choisi un plan par écrit (« A », « va pour le B ») et le chef l'a compris : le plan est enregistré,
    // comme par le bouton « Adopter ce plan »
    if (voulu) {
      const id = norme(voulu), lignes = d.lireLignes(d.relConseil(camp, siege));
      const pareil = (p) => norme(p.id) === id || norme(p.nom) === id;
      let net = (rep.plans || []).find(pareil) || null;
      for (let i = lignes.length - 1; i >= 0 && !net; i--) if (lignes[i].de === 'conseiller' && lignes[i].pour === siege && Array.isArray(lignes[i].plans)) net = lignes[i].plans.find(pareil) || null;
      if (net) {
        const ancien = d.lirePlan(camp, siege);
        if (!(ancien && ancien.pose_au_tour === tour && ancien.nom === net.nom)) {
          d.ecrirePlan(camp, { camp, par: siege, pose_au_tour: tour, ...net, precedent: ancien ? { nom: ancien.nom, pose_au_tour: ancien.pose_au_tour } : null, historique: [] }, siege);
          d.ajouterLigne(d.relConseil(camp, siege), { tour, de: 'table', pour: siege, texte: `Plan adopté : « ${net.nom} » (choisi par écrit).` });
        }
        rep.plan_adopte = { id: net.id || null, nom: net.nom };
        delete rep.plans;
      } else (rep.verification ||= { rejets: [] }).rejets.push(`plan_adopte « ${voulu} » : aucun plan de ce nom n'a été proposé, rien n'est enregistré`);
    }
    if (!rep.messages?.length) return rep;
    const neufs = new Set(rep.messages.map((m) => m.bataille.id));
    const tous = [...(scelles(ech, siege)?.messages || []).filter((m) => !neufs.has(m.bataille.id)), ...rep.messages];
    const sc = ecrireScelles(c, ech, camp, siege, tour, tous, vue);
    rep.partis = { tour, cavaliers: sc.cavaliers };
    return rep;
  }

  // POST /api/messages : retenir les messages, ou modifier les champs des messages scellés avant de rendre la feuille.
  function sceller(siege, ech, corps) {
    const partie = d.lirePartie();
    if (!partie.sieges[siege] || !corps) return [400, { erreur: 'Demande refusée.' }];
    if (!d.estHumain(partie, siege)) return [403, { erreur: "Ce siège est tenu par l'IA." }];
    if (!pourSiege(ech, siege)) return [400, { erreur: "Ce siège n'écrit pas à des commandants de bataille : il donne ses ordres sur sa feuille." }];
    const c = d.contexte(ech), camp = partie.sieges[siege].camp, tour = partie.echelles[ech].tour, auto = finAuto(c.cfg);
    if (d.feuilleRendue(ech, tour, siege)) return [409, { erreur: 'La feuille de ce tour est déjà rendue : les messages sont partis.' }];
    if (corps.annuler) {
      d.supprimer(rel(siege));
      d.ajouterLigne(d.relConseil(camp, siege), { tour, de: 'table', pour: siege, texte: 'Messages retenus : rien ne part ce tour. Demandez au chef des armées de les réécrire si vous changez d\'avis.' });
      return [200, { ok: true, messages_scelles: null, fin_auto: auto }];
    }
    if (corps.modifier === true && Array.isArray(corps.messages)) {
      const ancien = scelles(ech, siege);
      if (!ancien || corps.messages.length !== ancien.messages.length) return [409, { erreur: 'Les messages de ce tour ont changé. Rechargez la page avant de les modifier.' }];
      const recus = new Map(corps.messages.map((m) => [String(m?.bataille || ''), m]));
      const messages = ancien.messages.map((m) => {
        const x = recus.get(m.bataille.id);
        if (!x) return null;
        const mission = d.texte(x.mission, 900);
        if (!mission) return null;
        return { ...m, mission, limite: d.texte(x.limite, 600), imprevu: d.texte(x.imprevu, 900), compte_rendu: d.texte(x.compte_rendu, 400) };
      });
      if (messages.some((m) => !m) || recus.size !== ancien.messages.length) return [400, { erreur: 'Chaque message doit garder sa bataille et une mission non vide.' }];
      const sc = ecrireScelles(c, ech, camp, siege, tour, messages, d.lireVue(ech, camp) || { forces: [] });
      d.ajouterLigne(d.relConseil(camp, siege), { tour, de: 'table', pour: siege, messages_modifies: true, texte: 'Le souverain a corrigé les messages aux commandants avant de rendre sa feuille.' });
      return [200, { ok: true, messages_scelles: sc, fin_auto: auto }];
    }
    if (!Array.isArray(corps.messages) || corps.messages.length) return [400, { erreur: "C'est le chef des armées qui écrit aux commandants et fait partir les messages : dites-lui ce que vous voulez changer." }];
    const sc = ecrireScelles(c, ech, camp, siege, tour, [], d.lireVue(ech, camp) || { forces: [] });
    d.ajouterLigne(d.relConseil(camp, siege), { tour, de: 'table', pour: siege, messages_scelles: 0, texte: 'Aucun message ce tour : les batailles poursuivent sur leur dernier message.' });
    return [200, { ok: true, messages_scelles: sc, fin_auto: auto }];
  }

  // ------------------------------------------------------------------ ce qu'on dit au chef des armées
  const texteHypothese = (camp, siege) => {
    const h = derniereHypothese(camp, siege);
    if (!h) return "\nHYPOTHÈSE SUR L'ENNEMI : tu n'en as encore donné aucune. Donne-la dans `hypothese` (quatre à six lignes : où, quoi, combien en fourchette, certitude, ce qui la démentirait).\n";
    return `\nTON HYPOTHÈSE SUR L'ENNEMI (dite au tour ${h.tour}) :\n${h.lignes.map((x) => `- ${x.ou_texte || '?'} : ${x.quoi}, ${x.combien || '?'} — ${x.certitude}${x.source ? ' (' + x.source + ')' : ''}${x.dement ? ' ; démentie si : ' + x.dement : ''}`).join('\n')}\nSi ce que tu viens d'apprendre la confirme ou la dément, dis-le en une phrase et redonne la liste entière dans \`hypothese\`.\n`;
  };
  const texteCavaliers = (c, camp, vue) => {
    const cav = vue?.cavaliers || d.cavaliersAuDepart(c.cfg, camp);
    return cav ? `\nCAVALIERS : ${cav.libres} libre(s) sur ${cav.total} auprès de ton souverain${(cav.en_course || []).length ? ` ; en course : ${cav.en_course.map((x) => `vers ${x.vers}, ${x.etat || 'de retour au tour ' + (x.retour_prevu ?? '?')}`).join(' ; ')}` : ''}. Un message à un commandant qui n'est pas dans le secteur de ton souverain prend un cavalier.\n` : '';
  };
  const FORMAT_PLAN = 'FORMAT D\'UN PLAN (champ `plans` de ta réponse ; deux plans réellement différents, trois si la situation l\'offre, `id` « A », « B », « C » ; un seul si ton chef dicte le sien) : `{ "id": "A", "nom": "trois mots", "idee": "une phrase : comment on gagne", "effort": "quelle bataille porte l\'effort", "batailles": [ { "bataille": "<id>", "verbe": "ce qu\'elle fait, en clair", "lieu": <lieu>, "but": "…", "suite": { "verbe": "ce qu\'elle fait ensuite", "lieu": <lieu>, "si": "condition de passage" }, "arret": "ce qui l\'arrête" } ], "directs": [ { "unite": "<pion hors bataille>", "verbe": "…", "lieu": <lieu>, "but": "…" } ], "calendrier": [ { "dans_h": 0, "but": "…", "actions": "…", "si": "condition de poursuite", "repli": "…" }, { "dans_h": 6, "but": "…", "actions": "…", "si": "…", "repli": "…" }, { "dans_h": 12, "but": "…", "actions": "…", "si": "…", "repli": "…" }, { "dans_h": 18, "but": "…", "actions": "…", "si": "…", "repli": "…" } ], "refus": "ce qu\'on s\'interdit", "hypotheses": "ce qu\'on suppose de l\'ennemi pour que ce plan marche", "cavaliers": "combien de messages, combien de cavaliers, quand le dernier commandant sera prévenu", "prix": "ce que ce plan coûte ou risque" }`. Le calendrier prévoit des blocs successifs de six heures, quatre à huit blocs, ou s\'arrête à l\'événement décisif plus proche. `dans_h` vaut 0, 6, 12… depuis l\'heure actuelle. Chaque bloc dit le but, les actions principales, la condition de poursuite et le repli. Il ne donne aucun ordre automatique. Chaque bataille y a son rôle (attaquer, fixer, couvrir, tenir, réserve) ; deux maillons au plus ; `arret` toujours. Ne détaille jamais les troupes d\'une bataille. Quand l\'objectif du souverain est offensif, au moins une bataille doit engager l\'ennemi ou gagner du terrain dès le premier bloc (dans_h: 0) ; la préparation peut l\'accompagner, pas la remplacer si l\'attaque est praticable. Propose aussi une option qui attaque tout de suite si ton plan préféré temporise. Après un repoussement, adapte l\'assaut et reprends l\'initiative dès qu\'une fenêtre existe ; pas de pause indéfinie. Respecte toute limite explicite du souverain, les impossibilités mécaniques et les objectifs défensifs. Quand tu proposes des plans, ton texte ne les décrit pas : il dit lequel tu prendrais et pourquoi, en deux phrases.\n';
  const FORMAT_MESSAGE = 'FORMAT D\'UN MESSAGE (champ `messages` de ta réponse, un par bataille) : `{ "id": "court", "bataille": "<id>", "lieu": <lieu de la mission, facultatif>, "mission": "ce qu\'on attend de la bataille, où, pour quand, et à quoi cela sert", "limite": "la ligne à ne pas franchir", "imprevu": "la conduite à tenir si cela tourne autrement : deux ou trois cas", "compte_rendu": "ce que tu veux savoir en retour, et quand" }`. Tu écris à un commandant, pas à des troupes : ne lui dis pas comment ranger ses hommes. Le message sera lu à l\'arrivée du cavalier : il doit rester vrai une heure ou trois plus tard.\nTEMPO : si la mission vise une prise ou un assaut, formule une action offensive réalisable dès la réception. Le tir, la reconnaissance et le repositionnement servent l\'attaque ; ils ne la remplacent pas par une suite de tours préparatoires quand ils peuvent accompagner l\'effort. Ne crée pas une interdiction d\'attaquer, une attente de nouveau signal ou un « repli si possible » que le souverain n\'a pas demandé. Retarde l\'assaut seulement pour une limite explicite du souverain, une condition réellement non remplie ou une incapacité constatée ; précise alors le premier acte qui rapproche concrètement de l\'objectif et la condition observable de reprise.\nMISE EN FORME : tu peux employer le Markdown `**gras**` pour un ordre, une limite ou une échéance décisive, et `*italique*` pour une réserve ou une condition. Ajoute au plus un ou deux emojis bien choisis comme repères visuels (par exemple ⚠️ pour une limite, ⏳ pour une échéance) ; ils restent facultatifs. Ne formate pas chaque phrase, ne remplace jamais les mots par des pictogrammes, et garde le message naturel et lisible en texte brut. Écris toujours du Markdown simple dans les chaînes JSON, sans balises HTML.\n';
  /** Le mode d'emploi du plan et des batailles, pour un camp qui commande par messages. */
  function consignePlan({ c, camp, siege, vue, textePlan, texteBatailles, ouverture }) {
    let s = texteHypothese(camp, siege) + texteCavaliers(c, camp, vue);
    if (enReconnaissance('ville', siege, vue)) s += "\nTON SOUVERAIN EST EN RECONNAISSANCE CE TOUR, sur son dragon. Il est soit en reconnaissance, soit au quartier général à transmettre : jamais les deux. Ce tour, tu ne proposes AUCUN plan et tu n'écris AUCUN message : la table les jetterait. Tu restes au quartier général et tu continues le plan déjà validé, dans ses limites ; dis seulement ce qu'il faut regarder de là-haut et ce qui attendra son retour.\n";
    else s += "\nTOUT MESSAGE QUE TU ÉCRIS PART AUSSITÔT : la table le remet au cavalier (ou le dit de vive voix) sans que ton souverain le relise. N'écris donc un message que pour un plan adopté, ou parce que ton souverain te le demande. Désigne chaque bataille par son `id` exact, tel qu'il est listé plus bas : une lettre mal adressée est écartée et ton souverain en est averti. Le commandant écrit ses ordres à l'ouverture d'un tour : une lettre remise ce tour agit au tour suivant, pas avant.\nSI TON SOUVERAIN CHOISIT UN PLAN PAR ÉCRIT (« A », « va pour le B », ou il dicte le sien et te dit de l'exécuter) : mets `\"plan_adopte\": \"A\"` dans ta réponse (l'`id` du plan ; pour un plan qu'il dicte, mets-le aussi dans `plans` avec cet `id`) et écris les lettres dans la MÊME réponse. Sans ce champ, la table ne sait pas qu'un plan est adopté.\n";
    s += textePlan
      ? `\n${textePlan}\nLE PLAN, MODE D'EMPLOI. ${ouverture ? "C'est l'ouverture du tour : commence par juger le plan. Donne" : 'Si ce que tu apprends change le sort du plan, donne'} dans ta réponse \`"plan_etat": "tient" | "glisse" | "mort"\` et \`"plan_note"\` (UNE phrase : ce qui le confirme, le retarde ou le casse). À chaque ouverture, rends aussi \`calendrier\` au premier niveau : remplace tout le calendrier par quatre à huit blocs de six heures recalés depuis l'heure actuelle, ou jusqu'à l'événement décisif plus proche. Le premier bloc couvre les six prochaines heures ; les ordres de la prochaine heure restent dans la feuille, séparés de cette prévision. Les commandants ont reçu, ou recevront, leur message : tu n'as rien à leur redire tant que leur mission ne change pas. S'il TIENT ou GLISSE : ton texte fait 60 mots au plus. Si une seule bataille doit changer de mission, écris-lui UN message (champ \`messages\`) et dis pourquoi. Si tu vois MIEUX que le plan en cours, même s'il tient : dis-le en deux phrases avec le prix du changement (cavaliers, délais) et mets le plan amendé ou le nouveau plan dans \`plans\`. S'il est MORT, ou si ton chef te demande un autre plan : dis en une phrase ce qui l'a tué, puis propose deux ou trois plans dans \`plans\`. N'écris PAS les messages d'un plan qui n'est pas encore adopté.\n`
      : `\nAUCUN PLAN N'EST ADOPTÉ. ${ouverture ? 'Propose deux ou trois plans dans `plans`' : 'Si ton chef veut un plan, ou te dicte le sien, mets-le dans `plans`'} : c'est sur un plan que se fait la discussion, jamais ordre par ordre. ${ouverture ? 'Rends aussi au premier niveau un calendrier de campagne provisoire pour ce souverain dans `calendrier` : quatre à huit blocs de six heures depuis maintenant, fondés sur sa direction actuelle et les faits connus. C’est une prévision à réviser, pas un plan adopté ni un ordre.' : ''}\n`;
    s += FORMAT_PLAN;
    s += "Les lignes `batailles` d'un plan ne sont PAS des ordres : elles disent à ton souverain ce que chaque bataille fera si le plan est adopté. Rien n'atteint un commandant sans une lettre (`messages`). Ne dis donc jamais à ton souverain que la table te tend deux formats ou que tu hésites entre eux : un plan se propose, une lettre s'envoie.\n";
    if (texteBatailles) s += `\n${texteBatailles}\nBATAILLES — tu ne leur donnes pas d'ordres : tu écris à leur commandant. ${FORMAT_MESSAGE}Les dragons et les troupes hors bataille n'ont pas de commandant : ton souverain les commande en personne, par un ordre direct dans \`carte.ajouter\` (deux ou trois au plus par tour). Un ordre direct à une troupe d'une bataille est refusé.\n`;
    return s;
  }
  /** Un plan vient d'être adopté : le chef des armées rédige les messages. */
  const consigneRediger = (nomSouverain, siege, nomPlan) => `
TON SOUVERAIN VIENT D'ADOPTER LE PLAN « ${nomPlan} » (${nomSouverain}, siège « ${siege} »).
Rédige MAINTENANT les messages aux commandants, dans \`messages\` : un par bataille dont la mission change, d'abord celles qui portent l'effort. Chaque message a ses quatre parties (mission, limite, imprevu, compte_rendu), formulées en phrases complètes, précises et utiles au commandant. Appuie-toi sur le plan, les ordres déjà convenus et les faits connus ; ne laisse pas un champ vide par simple économie, mais n'invente ni fait, ni objectif, ni décision stratégique. Compte les cavaliers et indique le moyen et le délai de chaque lettre.
${FORMAT_MESSAGE}
Ton texte répond au choix du souverain en deux ou trois phrases naturelles : confirme le plan retenu, ce que tu as confié à chaque bataille et quand les commandants pourront agir. Les lettres sont préparées dans le panneau et restent modifiables par le souverain avant qu'il rende sa feuille. S'il demande ensuite une précision ou une réécriture, renvoie une version complète pour la même bataille : elle remplace la précédente. Pas de question si son intention et les faits disponibles suffisent.
`;
  const consigneOuverture = `3. ton hypothèse sur l'ennemi, mise à jour (\`hypothese\`), puis ton jugement sur le plan ou, s'il n'y en a pas, tes plans. Tu ne proposes AUCUN ordre de bataille : des plans, et après adoption des messages. Un ordre direct n'est permis que pour un dragon ou une troupe hors bataille. En mode « veiller », ni plan ni message : seulement ce qui manque ou menace.`;

  // ------------------------------------------------------------------ ce qu'on dit au commandant qui reçoit
  /** Un ordre reçu, tel que le commandant le lit : un message a ses quatre parties, en entier. */
  // Ce que le porteur dit des autres batailles (outils/cavaliers.mjs, nouvellesDesAutres) : daté, et déjà vieux.
  const texteNouvelles = (nv) => !Array.isArray(nv) || !nv.length ? '' : "\n    CE QUE LE PORTEUR T'APPREND DES AUTRES BATAILLES (ce qu'on savait auprès de ton souverain à son départ : c'est déjà vieux quand tu le lis, et rien ne dit qu'elles ont fait depuis ce qu'on leur a écrit) :"
    + nv.map((n) => `\n    - « ${n.bataille} »${n.chef ? ` (${n.chef})` : ''}${n.ou ? ` : vers ${n.ou}` : ''}${n.hommes ? `, environ ${n.hommes} hommes` : ''}${n.su_au_tour != null ? `, d'après ses nouvelles du tour ${n.su_au_tour}` : ''}${n.mission ? ` ; mission écrite au tour ${n.mission_au_tour} : « ${n.mission} »` : ''}`).join('');
  function ligneRecue(o, tourVue, avecNouvelles = true) {
    const tete = o.arrive_min > 0 ? `- le cavalier de ton souverain, parti ce tour, t'atteint à la minute ${o.arrive_min} de l'heure qui s'ouvre : tes ordres de ce tour partent à cette minute` : o.en_cours_de_tour ? `- le cavalier de ton souverain, parti au tour ${o.parti_au_tour}, t'atteint au début de l'heure qui s'ouvre : tes ordres de ce tour en tiennent compte` : `- reçu au tour ${o.recu_au_tour} (${o.par === 'voix' ? 'de vive voix' : 'par cavalier, parti au tour ' + o.parti_au_tour})`;
    const m = o.ordre?.message;
    const nv = avecNouvelles ? texteNouvelles(o.nouvelles || o.ordre?.nouvelles || m?.nouvelles) : '';
    if (!m?.mission) return `${tete} : ${o.texte}${nv}`;
    const neuf = tourVue != null && o.recu_au_tour >= tourVue && !o.deja_lu;      // deja_lu : annoncée à la vue d'avant, quand son cavalier était en chemin
    return `${tete}${neuf ? ' — CE MESSAGE VIENT D\'ARRIVER : il te réveille, relis-le en entier avant d\'écrire' : ''} — MESSAGE DE TON SOUVERAIN :\n    ${texteDuMessage(m, '\n    ')}${nv}`;
  }
  const CONSIGNE_COMMANDANT = "- Quand ce que tu as reçu est un MESSAGE (mission, limite, imprévu, compte rendu) : c'est toi, et toi seul, qui décides des ordres de tes troupes pour remplir la MISSION — qui tire, qui monte, qui reste en réserve. La LIMITE est la règle : respecte-la d'ordinaire. Tu peux la franchir de ton propre chef dans deux cas seulement — une occasion décisive qui ne se représentera pas, ou ta bataille à sauver — et tu l'écris alors dans ton rapport. Devant un cas prévu par « DEVANT L'IMPRÉVU », fais d'abord ce qui est écrit ; si ce qui est écrit ne répond plus à ce que tu vois, fais ce que ton souverain aurait voulu, et dis-le. Devant un cas que personne n'a prévu, sers la mission au mieux. Le COMPTE RENDU ATTENDU te dit ce que ton souverain guette : tes rapports partent seuls par ton cavalier, veille seulement à ce que tes troupes soient là où il pourra le constater.\n- INITIATIVE OFFENSIVE : si ta mission vise une porte, une brèche, un passage ou une position ennemie, donne chaque tour un ordre qui attaque ou rapproche réellement la bataille de cette prise. Un risque ou un tir ennemi ne suffit pas à suspendre l'assaut. Le tir, la reconnaissance et le repositionnement accompagnent l'effort ; ne leur consacre pas un tour entier s'ils peuvent se faire pendant l'avance ou l'attaque. Après un assaut repoussé, regroupe seulement les troupes qui en ont réellement besoin, pour le temps nécessaire, puis reprends l'objectif dès qu'elles peuvent agir. Ne répète pas un ordre préparatoire qui n'a produit aucun changement mesurable : choisis une action différente qui fait progresser la mission. Cette règle cède devant une interdiction explicite et actuelle du souverain, une condition obligatoire non remplie ou une troupe réellement incapable ; dans ce cas, nomme le fait précis et l'action immédiate qui prépare la reprise.\n- Si tu rencontres un BLOCAGE TECHNIQUE concret (fichier ou donnée nécessaire absent ou illisible, ordre impossible à exprimer dans le format accepté, incohérence du moteur qui empêche l'exécution), ajoute au JSON de ta feuille le champ supérieur `probleme_technique` avec une description factuelle courte ; sinon `null`. Ne l'utilise pas pour une difficulté tactique, une incertitude sur l'ennemi ou un choix risqué. Ce champ est transmis en rouge au chat de l'arbitre et de ton camp.";

  return { rel, parCavaliers, pourSiege, enReconnaissance, REFUS_RECO, refusDeRendre, apresReponse, acheminement, nettoyer, nettoyerHypothese, nettoyerReponses, repondreDemande, derniereHypothese, scelles, avec, champMessage, finAuto, pourEtat, sceller, consignePlan, consigneRediger, consigneOuverture, ligneRecue, CONSIGNE_COMMANDANT };
}
