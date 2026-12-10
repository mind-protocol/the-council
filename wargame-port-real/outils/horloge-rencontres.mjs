import { pour as declencheurDuMoteur, evaluer as evaluerDuMoteur } from './declencheurs.mjs';
// Une rencontre n'est pas toujours un combat. Ce module décide, à partir de la vérité et des ordres seulement :
//
//   « combat »        le moteur le résout seul (outils/horloge-combat.mjs) ;
//   « tir »           le moteur le résout seul ;
//   « face-a-face »   les deux camps sont au même endroit et personne n'attaque : rien à résoudre, on note le contact ;
//   « a-juger »       il faut l'arbitre (trêve à rompre, foule, embuscade, moyens absents, cible introuvable) ;
//   « rien »          pas de rencontre du tout.
//
// LA RÈGLE, dans l'ordre (la première ligne qui s'applique décide) :
//   1. Une troupe hors d'état (rendue, en déroute, désarmée, à bord, dispersée) ne rencontre personne.
//   2. Sans ennemi en état de se battre au même endroit : rien.
//   3. Un combat demande une VOLONTÉ D'ATTAQUER : un verbe d'assaut du catalogue (ASSAUT). Tenir, renforcer, se porter,
//      patrouiller… face à l'ennemi, c'est un face à face — le livret dit « elles s'arrêtent au contact », pas « elles se battent ».
//   4. Une troupe ébranlée n'attaque pas (chapitre 10) : face à face.
//   4 bis. EN MARCHE, HORS LES MURS, le face à face se mesure en mètres (outils/horloge.mjs, RAYON_FACE) : seul l'ennemi à
//      300 m ou moins de la troupe ou de son chemin l'arrête. Dans les murs et à l'arrivée, c'est le secteur qui compte.
//   5. Trêve en cours : attaquer, c'est la rompre — une décision, donc à juger. Tout le reste est un face à face.
//   6. La foule ne se résout jamais seule : l'attaquer, ou marcher sur elle, est à juger.
//   7. Assaillir un rempart sans échelles, viser une cible qui n'est pas là : à juger.
//   8. Entrer, sans ordre d'attaque, dans un quartier où l'ennemi s'est embusqué ou caché : à juger (la surprise est un jugement).
//   9. Sinon, verbe d'assaut + ennemi en état : combat du moteur. Verbe de tir + arme + flèches + cible : tir du moteur.
//  10. « Couvrir par le tir » sans cible désignée n'est pas un tir à lancer d'office (« tir-d-occasion ») : la troupe garde
//      sa volée. Elle tire seule si l'ennemi attaque là où elle couvre ; sinon c'est à l'arbitre de dire si une cible se découvre.
//
// Rien ici ne lit ni n'écrit de fichier : tout est fonction pure.

export const ASSAUT = new Set(['assaillir-rempart', 'assaillir-porte', 'contre-attaquer', 'faire-sortie', 'forcer-quais', 'debarquer-ville', 'engager-reserve', 'debarquer']);
// Ces verbes-là ne sont un assaut que s'il y a un ennemi là où ils mènent : sinon c'est une marche.
export const ASSAUT_SI_ENNEMI = new Set(['engager-reserve', 'debarquer', 'debarquer-ville', 'forcer-quais']);
export const TIR = new Set(['tirer-colonne', 'couvrir', 'tirer-vue']);
export const RETIENT_TIR = new Set(['retenir-tir', 'se-cacher', 'masquer']);
export const PERSONNE = new Set(['parlementer', 'sommer', 'saisir-personne', 'fuir', 'diversion', 'coup-interieur', 'se-rendre', 'abandonner']);
export const COURRIER = new Set(['envoyer-corbeau', 'porter-message', 'porter-ordre']);
export const DRAGON_BAS = new Set(['intimider', 'bruler-point', 'supprimer-defense', 'chasser-dragon', 'dechainer', 'couvrir']);   // ce qui demande un calcul ; se poser, rester, reconnaître n'en demandent pas
const HORS_ETAT = ['rendu', 'en déroute', 'détruite', 'détruit', 'abattu', 'hors jeu', 'pris', 'parlemente'];

export const plat = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export function familleDe(types, type) {
  for (const [f, v] of Object.entries(types)) if (!f.startsWith('_') && v && typeof v === 'object' && type in v) return f;
  return null;
}
export const ficheDe = (types, p) => { const f = familleDe(types, p.type); return { ...(f ? types[f][p.type] : {}), ...(p.ecarts || {}), famille: f }; };
// l'identifiant d'une cible d'ordre : les feuilles désignent une OBSERVATION (« obs-<pion> »)
export const cibleDe = (o) => (o?.cible?.id ? String(o.cible.id).replace(/^obs-/, '') : null);

// En état de se battre au corps à corps (comme défenseur). Les batteries se défendent, elles n'attaquent pas.
export function enEtat(types, p) {
  if (!p || !(p.effectif > 0) || !p.secteur || p.a_bord_de) return false;
  if (HORS_ETAT.includes(p.etat)) return false;
  if (!['troupes', 'defenses', 'engins'].includes(familleDe(types, p.type))) return false;
  if (/desarm|prisonn|dispers|hors jeu|rentree chez|en fuite|abandonn/.test(plat(p.posture))) return false;
  return true;
}
export const peutAssaillir = (types, p) => enEtat(types, p) && familleDe(types, p.type) === 'troupes';
export const embusque = (p) => /embus|cache|a l'affut/.test(plat(p.posture)) || !!p.cache;

// ------------------------------------------------------------------ quand l'ordre s'exécute, et ce que vaut un ordre en phrases
// Même lecture que outils/executer.mjs : tout ce qui n'est pas « immédiatement » attend un signal, une heure ou un fait.
const IMMEDIAT = /^\s*(imm[ée]diat|d[èe]s (le d[ée]but|la r[ée]ception|r[ée]ception)|[àa] la r[ée]ception|tout de suite|sans d[ée]lai|maintenant)/i;
export const immediat = (quand) => IMMEDIAT.test(quand || 'immédiatement');
// LE DÉCLENCHEUR : un ordre qui n'est pas « immédiatement » attend une heure, un signal ou un fait. Le moteur sait lire :
//   - un moment du jour (« à la nuit tombée », « dans la matinée », « vers midi », « à l'aube », « à minuit ») ;
//   - un signal (« au signal convenu ») : donné quand la vérité le porte — verite.signaux[camp] = [{ tour, minute? }] ;
//   - un fait sur une porte, lu dans la condition (« quand la porte des Dragons cède ») : l'état de la porte le dit.
// Rend { etat: 'maintenant', minute } (l'ordre part à cette minute du tour), { etat: 'attend', raison } (rien à juger :
// la troupe attend, sans arbitre) ou { etat: 'a-juger', raison } (une condition en phrases que le moteur ne sait pas lire).
// `ancien` : l'ordre date d'un tour passé ; il ne se réveille que si son moment TOMBE dans ce tour (sinon il est déjà parti).
const FENETRES = [[/mi-?nuit/, 20, 21, 'minuit'], [/crepuscule|soir|coucher|tombee|nuit/, 15, 24, 'la nuit'], [/midi/, 7, 8, 'midi'], [/aube|lever/, 1, 1, "l'aube"], [/matin/, 1, 6, 'la matinée']];
const FAIT_PORTE = /tomb|ced|cede|enfonc|ouvert|ouvre|bris|pris|force|abattu/;
// deux verbes de porte reliés par « ou » (phrase déjà mise à plat : sans accents ni apostrophes)
const REDITE_PORTE = /\b((?:tombee?|cedee?|cede|enfoncee?|ouverte?|ouvre|brisee?|forcee?|abattue?|prise))[ ,]+ou[ ,]+(?:(?:qu|que|s|se|elle|il|est|soit|a ete|ete)['’ ]+)*(?:tombee?|cedee?|cede|enfoncee?|ouverte?|ouvre|brisee?|forcee?|abattue?|prise)\b/g;
export function declencheur(o, { verite, moment, horizon = 60, camp, tour, ancien = false } = {}) {
  const q = plat(o?.quand);
  // D'abord le lecteur du moteur (outils/declencheurs.mjs) : les cases cochées de la feuille (`declencheur`) et les phrases
  // qu'il sait lire. L'horloge et le moteur donnent ainsi la même réponse. Une attente qui ne tient qu'à l'heure, dite en
  // phrase, garde la lecture ci-dessous : elle sait dire à quelle minute du tour le moment tombe.
  const decl = declencheurDuMoteur(o);
  if (decl && !(decl.tous.every((l) => ['jour', 'nuit', 'moment'].includes(l.fait)) && FENETRES.some(([re]) => re.test(q)))) {
    const signaux = verite?.signaux || {};
    const r = evaluerDuMoteur(decl, { verite, moment, camp, tour, signaux, depuis: tour });
    if (!r.manque.length) {
      // Les cases cochées ne disent que « tout ceci à la fois ». Si la phrase donne une ALTERNATIVE (« dès que X, ou dès
      // que Y »), la branche non cochée peut être vraie : l'ordre n'attend pas sûrement, la question va à l'arbitre.
      // « dès que la porte cède ou s'ouvre », « tombe ou est enfoncée » : le même fait dit deux fois, pas une alternative.
      // On ôte ces redites (deux verbes de porte reliés par « ou ») avant de chercher un vrai « ou » dans la phrase.
      const qSansRedite = decl.tous.some((l) => l.fait === 'porte-ouverte') ? q.replace(REDITE_PORTE, '$1') : q;
      if (!r.vrai && o?.declencheur && /\bou\b/.test(qSansRedite)) return { etat: 'a-juger', raison: `les cases cochées (${r.lignes.map((l) => l.dit).join(' ; ')}) ne disent qu'une branche de la phrase, qui donne une alternative` };
      if (!r.vrai) {
        // une seule chose manque, et c'est l'ennemi dans un quartier : l'horloge peut la voir arriver dans l'heure (ennemiDans)
        const faux = r.lignes.map((l, i) => [l, decl.tous[i]]).filter(([l]) => !l.vrai);
        const ennemiDans = faux.length === 1 && faux[0][1]?.fait === 'ennemi-dans' && faux[0][1].secteur ? faux[0][1].secteur : null;
        return { etat: 'attend', raison: faux.map(([l]) => l.dit).join(' ; ') || 'attend', ...(ennemiDans ? { ennemiDans } : {}) };
      }
      // l'ordre d'un tour passé dont le déclencheur est DÉJÀ vrai au début de l'heure : il est parti quand le fait est
      // arrivé, à un tour d'avant ; il ne repart pas (seul un signal donné ce tour-ci le réveille)
      if (ancien && !decl.tous.some((l) => l.fait === 'signal')) return { etat: 'maintenant', minute: 0, deja: true };
      const sg = decl.tous.some((l) => l.fait === 'signal') ? (signaux[camp] || []).find((x) => x && x.tour === tour) : null;
      return { etat: 'maintenant', minute: Math.max(0, Math.round(sg?.minute || 0)) };
    }
  }
  if (/signal|flamme|trompe|\bcor\b/.test(q)) {
    const s = (verite?.signaux?.[camp] || []).find((x) => x && x.tour === tour);
    return s ? { etat: 'maintenant', minute: Math.max(0, Math.round(s.minute || 0)) } : { etat: 'attend', raison: 'le signal n\'est pas donné' };
  }
  const f = FENETRES.find(([re]) => re.test(q));
  if (f) {
    if (!moment) return { etat: 'a-juger', raison: 'moment du tour illisible' };
    const [, a, b, nom] = f, debut = moment.heure, fin = debut + horizon / 60;
    if (!ancien && debut >= a && debut <= b) return { etat: 'maintenant', minute: 0 };
    const cible = a >= debut ? a : a + 24;
    if (cible < fin) return { etat: 'maintenant', minute: Math.round((cible - debut) * 60) };
    return { etat: 'attend', raison: `attend ${nom}` };
  }
  if (/condition/.test(q)) {      // « quand la condition est remplie » : seul cas où la condition est un déclencheur, et non une limite
    const c = plat(o?.condition);
    if (c && FAIT_PORTE.test(c)) {
      const portes = Object.entries(verite?.portes || {}).filter(([k, x]) => { const n = plat(x?.nom || k).replace(/^(la|le|les) /, ''); return n && c.includes(n); });
      if (portes.length === 1) { const x = portes[0][1]; return !(x.points > 0) || (x.etat !== 'fermee' && !x.muree) ? { etat: 'maintenant', minute: 0 } : { etat: 'attend', raison: `${portes[0][1].nom || portes[0][0]} tient encore` }; }
    }
  }
  return { etat: 'a-juger', raison: 'condition en phrases' };
}
// Ce qu'une personne (ou un réseau) fait sans que personne ait à en juger, tant qu'aucun ennemi n'est dans son quartier.
export const TRANQUILLE = new Set(['rester', 'se-cacher', 'mettre-surete', 'tenir', 'tenir-rempart', 'placer-reserve', 'patrouiller', 'surveiller-route', 'guetter-ciel', 'se-reposer']);

// LA RÈGLE PAR DÉFAUT d'un ordre en phrases, quand l'arbitre ne répond pas à temps : le verbe du catalogue le plus proche,
// par mots. La retenue passe avant tout (une fausse attaque n'est pas une attaque), puis le tir, puis l'assaut ; sinon tenir.
export function verbeParDefaut(libelle, { aTir = false, cible = false, dragons = [] } = {}) {
  const t = plat(libelle);
  if (/cesser|retenir|suspendre|debande|treve|sans tirer|sans monter|sans entrer|sans engager|sans se montrer|fausse|feinte|demonstration|simul|fixer|ne pas |ne rien |le premier|attendre|se reposer|relever|embuscade|parlement|heraut|guetter|veille|vivant|postes de combat/.test(t)) return 'tenir';
  // tirer sur un dragon n'est pas un tir du chapitre 6 : les batteries le font d'elles-mêmes quand il descend (chapitre 9)
  if (/dragon/.test(t) || dragons.some((n) => n && t.includes(plat(n)))) return /\btirs?\b|tirer/.test(t) ? 'tirer-dragon' : 'tenir';
  if (aTir && /\btirs?\b|tirer|couvrir|balayer|battre |harceler/.test(t)) return cible ? 'tirer-colonne' : 'couvrir';
  if (/porte|herse|vantaux|belier/.test(t) && /enfoncer|forcer|abattre|briser|assaillir/.test(t)) return 'assaillir-porte';
  if (/reprendre|prendre |enfoncer|forcer|emporter|assaillir|assaut|escalad|pousser|charger|attaquer|chasser|rejeter|nettoyer|contre-attaqu|monter a l/.test(t)) return 'contre-attaquer';
  return 'tenir';
}

// ------------------------------------------------------------------ le moment, la trêve
const ORDINAUX = ['premi', 'deuxi', 'troisi', 'quatri', 'cinqui', 'sixi', 'septi', 'huiti', 'neuvi', 'dixi', 'onzi', 'douzi', 'treizi', 'quatorzi'];
const ordinal = (mot) => ORDINAUX.findIndex((o) => mot.startsWith(o)) + 1;
// « Troisième jour, la nuit — deuxième heure de la nuit » → { jour: 3, heure: 16, heures: 1 }. Heure 1 = l'aube, 15 = première de la nuit.
export function lireMoment(texte) {
  const t = plat(texte);
  const j = /(\w+) jour/.exec(t);
  const jour = j ? ordinal(j[1]) : 0;
  const hs = [...t.matchAll(/(\w+) (?:et \w+ )?heures?( de la nuit| du jour)?/g)].map((m) => ({ n: ordinal(m[1]), nuit: m[2] ? / nuit/.test(m[2]) : null })).filter((h) => h.n);
  if (!jour || !hs.length) return null;
  const nuit = hs[0].nuit ?? (/la nuit|mi-nuit|avant l'aube/.test(t) && !/du jour/.test(t));
  const deux = / et \w+ heures?| et \w+$/.test(t.split('—').pop() || '') && !/une heure seulement|\(une heure/.test(t);
  return { jour, heure: hs[0].n + (nuit ? 14 : 0), heures: deux ? 2 : 1 };
}
const HEURE_DU_MOT = [[/mi-?nuit/, 20], [/crepuscule|soir|coucher|tombee|nuit/, 15], [/midi/, 7], [/aube|lever|matin/, 1]];
// La trêve notée dans la vérité : { conclue_au_tour, jusqu_a: « le crépuscule du deuxième jour », rompue?… }.
// Rend { etat: 'oui' | 'non' | 'inconnu', raison }.
export function treveEnCours(verite, moment) {
  const t = verite?.treve;
  if (!t) return { etat: 'non', raison: 'aucune trêve notée' };
  if (t.rompue || t.rompue_au_tour != null || t.finie || t.etat === 'rompue' || t.etat === 'finie') return { etat: 'non', raison: 'trêve rompue ou finie' };
  const txt = plat(t.jusqu_a);
  const j = /(\w+) jour/.exec(txt), jour = j ? ordinal(j[1]) : 0;
  const h = HEURE_DU_MOT.find(([re]) => re.test(txt))?.[1];
  if (!jour || !h || !moment) return { etat: 'inconnu', raison: `trêve « ${t.jusqu_a || '?'} » : fin ou moment illisible` };
  const fin = jour * 24 + h, maintenant = moment.jour * 24 + moment.heure;
  return maintenant < fin ? { etat: 'oui', raison: `trêve jusqu'à ${t.jusqu_a}` } : { etat: 'non', raison: `la trêve a pris fin (${t.jusqu_a})` };
}

// ------------------------------------------------------------------ classer une rencontre
// pion      : la troupe qui agit ;  intention : { verbe, libre, cible }  ;  ennemis : les pions d'un autre camp au même endroit
// arrive    : true si elle ENTRE dans le quartier (false : elle y était déjà) ;  amisSurPlace : des amis y étaient avant elle
export function classer({ types, pion, intention, ennemis = [], treve = { etat: 'non' }, arrive = false, amisSurPlace = false, parId = {} }) {
  const verbe = intention?.verbe || 'aucun';
  const f = ficheDe(types, pion);
  if (!enEtat(types, pion)) return { verdict: 'rien', raison: 'troupe hors d\'état de se battre' };
  const foule = ennemis.filter((x) => x.camp === 'peuple' && enEtat(types, x));
  const adverses = ennemis.filter((x) => x.camp !== 'peuple' && enEtat(types, x));
  const cible = intention?.cible ? parId[intention.cible] : null;
  const cibleEnnemie = cible && cible.camp !== pion.camp ? cible : null;

  // le tir : pas besoin d'être au même endroit, il faut une cible, une arme et des flèches
  if (TIR.has(verbe)) {
    if (!(f.tir?.force > 0)) return { verdict: 'rien', raison: 'pas d\'arme de tir' };
    if (pion.fleches !== undefined && pion.fleches <= 0) return { verdict: 'rien', raison: 'plus de flèches' };
    if (cibleEnnemie && familleDe(types, cibleEnnemie.type) === 'dragons') return { verdict: 'rien', raison: 'cible : un dragon — les batteries tirent d\'elles-mêmes quand il descend (chapitre 9)' };
    const but = cibleEnnemie && cibleEnnemie.effectif > 0 && !HORS_ETAT.includes(cibleEnnemie.etat) ? cibleEnnemie : adverses[0];
    if (!but) return { verdict: 'rien', raison: 'aucune cible' };
    if (treve.etat === 'oui') return { verdict: 'a-juger', raison: `tirer romprait la trêve (${treve.raison})`, cibles: [but.id] };
    if (but.camp === 'peuple') return { verdict: 'a-juger', raison: 'tirer sur la foule', cibles: [but.id] };
    // couvrir par le tir sans désigner de cible, c'est garder sa volée pour ce qui se présentera : le moteur ne choisit pas
    // la cible à la place de la troupe. L'horloge ne tire seule que si l'ennemi attaque là où elle couvre ; sinon, à juger.
    if (verbe === 'couvrir' && !cibleEnnemie) return { verdict: 'tir-d-occasion', raison: 'couvre par le tir sans cible désignée : garde sa volée pour l\'ennemi qui attaque ou se découvre', cibles: adverses.map((x) => x.id) };
    return { verdict: 'tir', raison: 'ordre de tir, cible en vue', cibles: [but.id] };
  }

  if (!adverses.length && !foule.length && !cibleEnnemie) return { verdict: 'rien', raison: 'aucun ennemi en état' };
  // engager la réserve, c'est rejoindre les siens : ce n'est un assaut que si l'ordre désigne un ennemi
  const assaut = ASSAUT.has(verbe) && !(ASSAUT_SI_ENNEMI.has(verbe) && !adverses.length && !(cibleEnnemie && enEtat(types, cibleEnnemie)))
    && !(verbe === 'engager-reserve' && !cibleEnnemie);
  if (!assaut) {
    if (foule.length && arrive && !amisSurPlace) return { verdict: 'a-juger', raison: `marche sur la foule (${foule[0].nom})`, cibles: foule.map((x) => x.id) };
    if (arrive && !amisSurPlace && adverses.some(embusque)) return { verdict: 'a-juger', raison: 'entre dans un quartier où l\'ennemi est embusqué', cibles: adverses.filter(embusque).map((x) => x.id) };
    if (!adverses.length && !foule.length) return { verdict: 'rien', raison: 'aucun ennemi en état' };
    return { verdict: 'face-a-face', raison: arrive ? 's\'arrête au contact, sans ordre d\'attaquer' : 'tient en face de l\'ennemi, sans ordre d\'attaquer', cibles: [...adverses, ...foule].map((x) => x.id) };
  }
  // un ordre d'assaut
  if (!peutAssaillir(types, pion)) return { verdict: 'face-a-face', raison: 'cette troupe n\'attaque pas au corps à corps' };
  if (pion.etat === 'ébranlé') return { verdict: 'face-a-face', raison: 'ébranlée : elle n\'attaque pas' };
  if (cible && cible.camp === pion.camp) return { verdict: adverses.length ? 'face-a-face' : 'rien', raison: 'la cible est une troupe amie : c\'est un renfort, pas un assaut' };
  if (cibleEnnemie && cibleEnnemie.camp === 'peuple') return { verdict: 'a-juger', raison: 'assaut contre la foule', cibles: [cibleEnnemie.id] };
  if (cibleEnnemie && !enEtat(types, cibleEnnemie)) return { verdict: 'a-juger', raison: `la cible (${cibleEnnemie.nom}) n'est plus en état de se battre : que fait la troupe ?`, cibles: [cibleEnnemie.id] };
  if (cibleEnnemie && !adverses.includes(cibleEnnemie)) return { verdict: 'a-juger', raison: `la cible (${cibleEnnemie.nom}) n'est pas là où l'ordre mène`, cibles: [cibleEnnemie.id] };
  if (!adverses.length) return foule.length ? { verdict: 'a-juger', raison: 'assaut là où il n\'y a que la foule', cibles: foule.map((x) => x.id) } : { verdict: 'rien', raison: 'aucun ennemi en état' };
  const defenseurs = cibleEnnemie ? [cibleEnnemie] : adverses.filter((x) => familleDe(types, x.type) === 'troupes').length ? adverses.filter((x) => familleDe(types, x.type) === 'troupes') : adverses;
  if (treve.etat === 'oui') return { verdict: 'a-juger', raison: `attaquer romprait la trêve (${treve.raison})`, cibles: defenseurs.map((x) => x.id) };
  if (treve.etat === 'inconnu') return { verdict: 'a-juger', raison: treve.raison, cibles: defenseurs.map((x) => x.id) };
  if (verbe === 'assaillir-rempart' && !(pion.equipements || []).includes('échelles')) return { verdict: 'a-juger', raison: 'assaillir un rempart sans échelles', cibles: defenseurs.map((x) => x.id) };
  return { verdict: 'combat', raison: `ordre d'assaut (${verbe}), ennemi en état`, cibles: defenseurs.map((x) => x.id) };
}

// ------------------------------------------------------------------ un combat déjà engagé reprend-il ?
// La vérité garde { crans, attaquant, tour } sous une clé qui est souvent un nom de lieu en clair. On retrouve le quartier
// par la clé « secteur:passage », sinon par les mots communs entre la clé et le lieu des troupes des deux camps.
export function secteurDuCombat(cle, c, verite, types) {
  if (c?.secteur) return c.secteur;
  const avant = String(cle).split(':')[0];
  if (verite.secteurs?.[avant]) return avant;
  const mots = new Set(plat(cle).split(/[^a-z]+/).filter((m) => m.length >= 4));
  const score = {};
  for (const p of verite.pions) {
    if (!p.secteur || !enEtat(types, p)) continue;
    const n = plat(`${p.lieu} ${p.posture}`).split(/[^a-z]+/).filter((m) => mots.has(m)).length;
    if (n) score[p.secteur] = (score[p.secteur] || 0) + n;
  }
  const tri = Object.entries(score).sort((a, b) => b[1] - a[1]);
  return tri.length ? tri[0][0] : null;
}
// Reprend seul si l'assaillant n'a pas été repoussé (dernier effet B ou P), qu'il est toujours là, en état, sans ordre
// contraire. La vérité de la première partie ne garde pas le dernier effet : sans lui, pas de reprise sans ordre.
// L'ORDRE REÇU DEPUIS LE DERNIER COMBAT. Un ordre d'un tour passé que la troupe poursuit (le sien ou celui de sa bataille)
// commande encore : s'il date du dernier combat ou d'après et n'est pas un ordre d'assaut, elle ne repart pas d'elle-même.
// En phrases : on y cherche l'arrêt (« tenez », repli, « plus d'attaque ») ou l'assaut ; ni l'un ni l'autre, c'est à l'arbitre.
const DIT_ARRET = /\b(tenir|tenez|tient|tiennent|repli\w*|retir\w*|recul\w*|cess\w*|romp\w*|halte|arret\w*|defensi\w*|sans attaquer|plus d[' ]?(attaque|assaut)|pas d[' ]?(attaque|assaut)|ne (plus |pas |jamais )?(attaqu|assaill)\w*|n[' ]?(attaqu|assaill)\w* (plus|pas)|aucun(e)? (attaque|assaut))\b/;
const DIT_ASSAUT = /\b(assaut|assaill\w*|attaqu\w*|emport\w*|prendre|prenez|forc\w*|perc\w*|poursuiv\w*|continu\w*|enfonc\w*)\b/;
export function lectureDArret(o) {
  if (!o) return 'rien';
  if (!o.libre) return ASSAUT.has(o.verbe) ? 'assaut' : 'arret';
  const t = plat(o.libelle || '');
  return DIT_ARRET.test(t) ? 'arret' : DIT_ASSAUT.test(t) ? 'assaut' : 'doute';
}
export function repriseDuCombat({ c, tour, attaquantsSurPlace, ordreDe, ordreSuivi = null }) {
  if (!attaquantsSurPlace.length) return { verdict: 'rien', raison: 'l\'assaillant n\'est plus là' };
  const ordonnes = attaquantsSurPlace.filter((p) => ordreDe(p.id));
  if (ordonnes.some((p) => ASSAUT.has(ordreDe(p.id).verbe))) return { verdict: 'deja', raison: 'un ordre d\'assaut de ce tour le relance' };
  if (c.tour !== undefined && tour !== undefined && c.tour < tour - 1) return { verdict: 'rien', raison: 'le combat s\'est tu depuis plus d\'une heure' };
  // une percée (P+) se poursuit comme un pied gagné : l'assaillant qui perce ne s'arrête pas
  if (!['B', 'P', 'P+'].includes(c.dernier_effet)) return { verdict: 'rien', raison: c.dernier_effet === 'R' ? "s'arrête : l'assaillant a été repoussé, pas de reprise sans un nouvel ordre d'assaut" : c.dernier_effet ? `s'arrête : dernier effet ${c.dernier_effet}` : "s'arrête : issue de l'heure passée inconnue (l'arbitre la donne par : node outils/resoudre.mjs combat-issue --passage … --effet B|P|R)" };
  // l'ordre d'un tour passé, reçu depuis le dernier combat (ou sans date connue) : il commande encore
  const depuis = (p) => { const o = ordreSuivi ? ordreSuivi(p.id) : null; return o && o.ancien && (o.du_tour == null || c.tour === undefined || o.du_tour >= c.tour) ? o : null; };
  const lu = (p) => lectureDArret(depuis(p));
  const arretes = attaquantsSurPlace.filter((p) => !ordreDe(p.id) && lu(p) === 'arret'), douteux = attaquantsSurPlace.filter((p) => !ordreDe(p.id) && lu(p) === 'doute' && p.etat !== 'ébranlé');
  const libres = attaquantsSurPlace.filter((p) => !ordreDe(p.id) && p.etat !== 'ébranlé' && !['arret', 'doute'].includes(lu(p)));
  if (!libres.length && douteux.length) return { verdict: 'a-juger', pions: douteux.map((p) => p.id), raison: `l'assaut reprend-il ? ${douteux.map((p) => p.nom).join(', ')} suit un ordre en phrases reçu depuis le dernier combat (« ${String(depuis(douteux[0]).libelle || '').slice(0, 140)} ») qui ne dit ni d'attaquer ni de s'arrêter. Si oui : node outils/resoudre.mjs combat … ; sinon rien à faire` };
  if (!libres.length && arretes.length) return { verdict: 'rien', raison: `s'arrête : ${arretes.map((p) => p.nom).join(', ')} a reçu depuis le dernier combat un ordre qui n'est pas d'attaquer (« ${String(depuis(arretes[0]).libelle || '').slice(0, 80)} », tour ${depuis(arretes[0]).du_tour ?? '?'})` };
  if (!libres.length) return { verdict: 'rien', raison: 'l\'assaillant a reçu d\'autres ordres ou est ébranlé' };
  return { verdict: 'combat', raison: `se poursuit (dernier effet ${c.dernier_effet})`, attaquants: libres.map((p) => p.id) };
}
