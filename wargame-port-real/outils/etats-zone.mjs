// L'état de chaque zone de combat, tel qu'un camp peut le connaître — calculé depuis SA vue, et rien d'autre.
//
//   node outils/etats-zone.mjs --archive archives/partie-1-victoire-amere --tour 30 --camp noirs
//   node outils/etats-zone.mjs --vue <fichier vue-<camp>.json> --camp noirs      une vue quelconque
//   --json                  la sortie entière, en JSON, au lieu du tableau
//   --minutes-par-tour 120  la durée d'un tour (60 par défaut : un tour d'assaut d'une heure)
//   --batailles <fichier>   [{ id, nom, membres:[pions] }] du camp : dit quel cavalier de bataille est en route
//
// Cinq états par zone (et pour ce qui est hors zone) :
//   ciel          qui a des dragons en état de voler au-dessus, quelles batteries de scorpions connues la couvrent
//   forces        nos hommes connus contre l'estimation basse et haute de l'ennemi
//   nouvelles     de quand date ce qu'on sait : vu en direct, rapport vieux de tant de minutes, ou rien
//   commandement  en combien de minutes un message du souverain y arrive, combien de cavaliers libres
//   troupes       pertes, moral, fatigue des nôtres
// Chaque état : { etiquette, chiffres, phrase, appuis, manque }. « appuis » : sur quoi il s'appuie (quelles troupes,
// quelles observations, de quand). « manque » : ce que le camp ne sait pas. Quand il ne sait pas, l'étiquette vaut
// « inconnu » : rien n'est comblé par une supposition.
//
// LA RÈGLE DE FOND : ce module ne lit que la vue qu'on lui passe, la carte et les fiches de types (publiques).
// Il ne lit jamais la vérité, ne devine aucune position ennemie, ne projette rien dans le temps, ne résout aucun combat.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { calculerZones, pionsDeLaVue } from './zones.mjs';
import { chevauchee, pied, reglages as reglagesCavaliers } from './cavaliers.mjs';
import { SEUILS, SEUILS_INVENTES, ETIQUETTES, enClair, fourchetteDeLEstimation, HORS_JEU, ENNEMI_HORS_COMBAT, EN_DEROUTE, BATTERIE_MUETTE, A_LA_CHAINE, POSE, EN_VOL } from './etats-zone-seuils.mjs';

// Les seuils (à partir de quel rapport on parle de supériorité, de quel âge une nouvelle est périmée…), les étiquettes
// et la lecture d'une estimation sont dans outils/etats-zone-seuils.mjs : c'est là qu'on règle, ici qu'on calcule.
export { SEUILS, SEUILS_INVENTES, ETIQUETTES, enClair, fourchetteDeLEstimation };

// ====================================================================== PETITS OUTILS
const arr = (n) => Math.round(n);
const pluriel = (n, un, des = un + 's') => `${n} ${n > 1 ? des : un}`;
const liste = (noms) => (noms.length <= 1 ? noms.join('') : `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`);
const duree = (min) => (min == null ? '?' : min < 90 ? `${arr(min)} min` : `${Math.round(min / 6) / 10} h`.replace('.', ','));
const fourchette = (a, b, unite = '') => (a === b ? `${a}${unite}` : b == null ? `${a}${unite} ou plus` : `${a} à ${b}${unite}`);

function dansContour(x, y, contour) {
  let dedans = false;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [xi, yi] = contour[i], [xj, yj] = contour[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}
function auBord(x, y, contour) {
  let m = Infinity;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [ax, ay] = contour[j], [bx, by] = contour[i], l2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2)) : 0;
    m = Math.min(m, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
  }
  return m;
}
/** Distance en mètres d'un point à un secteur (0 s'il est dedans). */
function distanceAuSecteur(x, y, s) {
  if (!s || x == null || y == null) return Infinity;
  if (Array.isArray(s.contour) && s.contour.length > 2) return dansContour(x, y, s.contour) ? 0 : auBord(x, y, s.contour);
  return s.centre ? Math.max(0, Math.hypot(x - s.centre[0], y - s.centre[1]) - (s.rayon_m || 0)) : Infinity;
}

// ====================================================================== LE CALCUL
/**
 * vue   : etat/vue-<camp>.json (forces, observations, cavaliers, chefs…) — la SEULE source sur la partie
 * camp  : 'noirs' | 'verts' ; carte : donnees/secteurs.json ; types : donnees/types-pions.json ; cfg : echelles/ville.json
 * Facultatifs : batailles [{ id, nom, membres }] du camp ; minutesParTour (60) ; avant (les zones du tour d'avant, pour
 * garder leurs identifiants) ; seuils (surcharge de SEUILS).
 */
export function etatsDesZones({ vue, camp, carte, types, cfg = {}, batailles = [], minutesParTour = 60, avant = [], seuils = {} }) {
  const S = { ...SEUILS, ...seuils };
  const tour = vue.tour ?? null;
  const secteur = new Map(carte.secteurs.map((s) => [s.id, s]));
  const nomS = (id) => secteur.get(id)?.nom || id;
  const famille = {};
  for (const [f, l] of Object.entries(types || {})) if (!f.startsWith('_') && l && typeof l === 'object') for (const id of Object.keys(l)) if (!id.startsWith('_')) famille[id] = f;
  const fiche = (type) => types?.[famille[type]]?.[type] || {};
  const horsJeu = (f) => HORS_JEU.test(`${f.etat || ''} ${f.posture || ''}`);

  // ---- nos forces, telles que la vue les donne (avec la date de leurs nouvelles)
  const forces = (vue.forces || []).filter((f) => f.secteur && !horsJeu(f));
  /** De quand datent les nouvelles de cette force : { direct, tour, age_min, texte }. */
  const nouvellesDe = (f) => {
    const t = f.nouvelles_du_tour;
    if (t == null || tour == null || t >= tour) return { direct: t == null, tour: t ?? tour, age_min: 0, texte: t == null ? 'en direct' : `rapport du tour ${t}` };
    return { direct: false, tour: t, age_min: (tour - t) * minutesParTour, texte: typeof f.nouvelles === 'string' ? f.nouvelles : `rapport du tour ${t}` };
  };
  const appuiForce = (f, plus = {}) => ({ quoi: 'force', id: f.id, nom: f.nom || f.id, secteur: f.secteur, de_quand: nouvellesDe(f).texte, age_min: nouvellesDe(f).age_min, ...plus });
  const ageObs = (o) => (o.age_heures == null ? null : Math.round(o.age_heures * 60));
  const appuiObs = (o, plus = {}) => ({ quoi: 'observation', id: o.id, nom: o.titre || o.pion_type || o.genre, secteur: o.secteur ?? null, certitude: o.certitude ?? null, de_quand: o.age || (ageObs(o) == null ? 'date inconnue' : `il y a ${duree(ageObs(o))}`), age_min: ageObs(o), source: o.source ?? null, ...plus });

  // ---- les zones, par l'outil qui les calcule déjà (outils/zones.mjs), d'après la vue seulement
  const z = calculerZones(pionsDeLaVue(vue, camp), carte, { batailles, avant });
  const batDe = new Map();
  for (const b of batailles) for (const id of b.membres || []) batDe.set(id, b);

  // ---- l'ennemi tel qu'on le connaît
  const obs = vue.observations || [];
  const situee = (o) => !!o.secteur && o.certitude !== 'rumeur';
  const typeObs = (o) => o.pion_type || null;
  const estDragon = (o) => o.genre === 'dragon' || famille[typeObs(o)] === 'dragons';
  const estBatterie = (o) => !!fiche(typeObs(o)).contre_dragon || /scorpion/i.test(`${typeObs(o) || ''} ${o.titre || ''}`);
  const estTroupe = (o) => !estDragon(o) && !estBatterie(o) && (o.genre === 'troupe' || ['troupes', 'soutiens'].includes(famille[typeObs(o)]));
  const dragonsEnnemis = obs.filter((o) => estDragon(o) && typeObs(o) !== 'dragon-enchaine' && !A_LA_CHAINE.test(o.estimation || '') && !HORS_JEU.test(o.estimation || ''));
  const batteries = obs.filter(estBatterie);
  const posture = (f) => `${f.posture || ''} ${f.etat || ''}`;
  const nosDragons = forces.filter((f) => famille[f.type] === 'dragons' && (f.libre === true || (f.type !== 'dragon-enchaine' && !A_LA_CHAINE.test(posture(f)))));
  const peutVoler = (f) => !((f.endurance ?? 1) <= 0) && !(f.repos_tours > 0) && !HORS_JEU.test(`${f.etat_cavalier || ''}`);
  const pasDeVol = (f) => ((f.endurance ?? 1) <= 0 ? 'endurance à zéro, doit se reposer' : f.repos_tours > 0 ? `au repos encore ${pluriel(f.repos_tours, 'tour')}` : 'sans cavalier en état');

  // ---- le souverain : qui, et où (d'après la vue : vue.chefs, ou la force qu'il monte)
  const souverain = (() => {
    const lieut = cfg.lieutenants || {};
    const sieges = [...new Set([...Object.keys(vue.chefs || {}), ...(vue.forces || []).map((f) => f.joueur).filter(Boolean)])];
    const siege = sieges.find((s) => !lieut[s]) || null;
    if (!siege) return { siege: null, secteur: null, pourquoi: 'la vue ne dit pas qui est le souverain' };
    const c = vue.chefs?.[siege] || {};
    const motif = new RegExp(`(^|[^a-zà-ÿ])${siege}([^a-zà-ÿ]|$)`, 'i');
    const pion = (vue.forces || []).find((f) => f.id === c.pion) || (c.x == null ? (vue.forces || []).find((f) => motif.test(f.cavalier || '')) : null);
    if (pion?.secteur) return { siege, secteur: pied(carte, pion), pion: pion.id, ou: pion.lieu || nomS(pion.secteur), en_vol: EN_VOL.test(pion.posture || '') };
    if (c.x != null && c.y != null) {
      const s = carte.secteurs.filter((k) => k.nature !== 'eau').map((k) => ({ k, d: distanceAuSecteur(c.x, c.y, k) })).sort((a, b) => a.d - b.d)[0];
      if (s) return { siege, secteur: s.k.id, ou: c.lieu || s.k.nom };
    }
    return { siege, secteur: null, pourquoi: `la vue ne dit pas où se tient le souverain (${siege})` };
  })();
  const RC = reglagesCavaliers(cfg);
  const cav = vue.cavaliers || null;
  const portesDeLaCarte = Object.fromEntries(carte.liens.filter((l) => l.par === 'porte').map((l, i) => [`porte-${i}`, { dedans: l.de, dehors: l.vers, points: 1, etat: 'fermee' }]));
  const defenseur = vue.atouts?.role && !/attaqu|assaill/i.test(vue.atouts.role);
  // deux chevauchées, sans rien savoir de l'état des portes : toutes ouvertes (au mieux), toutes fermées (au pire)
  const trajet = (vers) => {
    if (!souverain.secteur) return null;
    const mieux = chevauchee(carte, { portes: {}, secteurs: {}, assaillant: camp }, camp, souverain.secteur, vers, RC);
    const pire = defenseur ? mieux : chevauchee(carte, { portes: portesDeLaCarte, secteurs: {}, assaillant: camp }, camp, souverain.secteur, vers, RC);
    const passe = (mieux?.par || []).some((s, i, t) => carte.liens.some((l) => l.par === 'porte' && [l.de, l.vers].includes(s) && [l.de, l.vers].includes(i ? t[i - 1] : souverain.secteur)));
    return { vers, au_mieux: mieux?.minutes ?? null, sans_les_portes: pire?.minutes ?? null, par: mieux?.par || [], passe_une_porte: passe };
  };

  // ================================================================== les cinq états, pour un ensemble de quartiers
  function etats(secteurs, { horsZone = false, idsBatailles = [] } = {}) {
    const dans = new Set(secteurs);
    const ici = forces.filter((f) => dans.has(f.secteur));
    const distZone = (x, y) => Math.min(...secteurs.map((s) => distanceAuSecteur(x, y, secteur.get(s))), Infinity);
    const auDessus = (p) => dans.has(p.secteur) || (!horsZone && distZone(p.x, p.y) <= S.ciel_rayon_m);
    const obsIci = obs.filter((o) => situee(o) && dans.has(o.secteur));

    // ---------------------------------------------------------------- 1. le ciel
    const ciel = (() => {
      const nous = nosDragons.filter(auDessus), aptes = nous.filter(peutVoler), cloues = nous.filter((f) => !peutVoler(f));
      const eux = dragonsEnnemis.filter((o) => situee(o) && auDessus(o));
      const euxPerdus = dragonsEnnemis.filter((o) => !situee(o));
      const couvre = (o) => situee(o) && (dans.has(o.secteur) || (!horsZone && distZone(o.x, o.y) <= (fiche(typeObs(o)).tir?.portee_m || S.portee_scorpion_m)));
      const bat = batteries.filter(couvre), actives = bat.filter((o) => !BATTERIE_MUETTE.test(o.estimation || '')), muettes = bat.filter((o) => BATTERIE_MUETTE.test(o.estimation || ''));
      const batPerdues = batteries.filter((o) => !situee(o));
      const engins = (o) => Number(/(\d+)\s*engins/.exec(o.estimation || '')?.[1]) || null;
      const ailleurs = nosDragons.filter((f) => !auDessus(f) && peutVoler(f)).map((f) => ({ id: f.id, nom: f.nom || f.id, secteur: f.secteur, minutes_de_vol: f.x == null || !secteurs.length ? null : Math.max(1, arr((distZone(f.x, f.y) / 1000 / (fiche(f.type).vitesse_kmh || S.kmh_dragon)) * 60)) }));
      const manque = [
        ...euxPerdus.map((o) => `${o.titre || 'un dragon ennemi'} : on sait qu'il existe, on ne sait pas où il est`),
        ...(batPerdues.length ? [`${pluriel(batPerdues.length, 'batterie')} de scorpions ${batPerdues.length > 1 ? 'perdues' : 'perdue'} de vue : on ne sait pas où ${batPerdues.length > 1 ? 'elles sont' : 'elle est'}`] : []),
        ...actives.filter((o) => engins(o) == null).map((o) => `batterie « ${o.titre || o.id} » : nombre d'engins inconnu`),
      ];
      const etiquette = aptes.length && eux.length ? 'dispute'
        : eux.length ? 'inferiorite'
        : aptes.length ? (actives.length ? 'sous-scorpions' : 'superiorite')
        : euxPerdus.length ? 'inconnu' : 'vide';
      const noms = (l) => liste(l.map((f) => f.nom || f.titre || f.id));
      const queue = [
        actives.length ? `${pluriel(actives.length, 'batterie')} de scorpions ${actives.length > 1 ? 'connues couvrent' : 'connue couvre'} la zone${actives.some((o) => engins(o)) ? ` (${actives.reduce((n, o) => n + (engins(o) || 0), 0)} engins comptés)` : ''}` : (aptes.length || eux.length ? 'aucune batterie de scorpions connue en état ne la couvre' : ''),
        muettes.length ? `${pluriel(muettes.length, 'batterie')} hors d'usage` : '',
        cloues.length ? `${noms(cloues)} ne ${cloues.length > 1 ? 'peuvent' : 'peut'} pas voler (${pasDeVol(cloues[0])})` : '',
      ].filter(Boolean).join(' ; ');
      const tete = {
        dispute: `Ciel disputé : ${noms(aptes)} pour nous, ${noms(eux)} en face`,
        inferiorite: `Infériorité aérienne : ${noms(eux)} au-dessus, aucun dragon à nous ici`,
        'sous-scorpions': `Ciel à nous mais sous les scorpions : ${noms(aptes)} au-dessus, aucun dragon ennemi vu ici`,
        superiorite: `Supériorité aérienne : ${noms(aptes)} au-dessus, aucun dragon ennemi vu ici`,
        inconnu: `Ciel inconnu : aucun dragon à nous ici, et ${noms(euxPerdus)} n'${euxPerdus.length > 1 ? 'ont' : 'a'} pas de lieu connu`,
        vide: 'Ciel vide : aucun dragon connu au-dessus, ni à nous ni à eux',
      }[etiquette];
      const reserve = ailleurs.length ? ` Ailleurs, en état de voler : ${ailleurs.map((d) => `${d.nom}${d.minutes_de_vol != null ? ` (${d.minutes_de_vol} min de vol)` : ''}`).join(', ')}.` : '';
      return {
        etiquette,
        chiffres: { nos_dragons: aptes.length, en_vol: aptes.filter((f) => EN_VOL.test(f.posture || '')).length, poses: aptes.filter((f) => POSE.test(f.posture || '') && !EN_VOL.test(f.posture || '')).length, cloues_au_sol: cloues.length, dragons_ennemis: eux.length, dragons_ennemis_sans_lieu: euxPerdus.length, batteries_actives: actives.length, engins_comptes: actives.reduce((n, o) => n + (engins(o) || 0), 0), batteries_hors_d_usage: muettes.length, batteries_sans_lieu: batPerdues.length, nos_dragons_ailleurs: ailleurs },
        phrase: `${tete}${queue ? ' ; ' + queue : ''}.${reserve}`,
        appuis: [...nous.map((f) => appuiForce(f, { posture: f.posture || null })), ...eux.map((o) => appuiObs(o)), ...bat.map((o) => appuiObs(o, { engins: engins(o), hors_d_usage: BATTERIE_MUETTE.test(o.estimation || '') }))],
        manque,
      };
    })();

    // ---------------------------------------------------------------- 2. le rapport de forces
    const valeurParHomme = (type) => { const f = fiche(type); return f.melee == null ? null : (f.melee + (f.tir?.force || 0) / 2 + (f.qualite || 0)) / 2 / 100; };      // la formule du catalogue (prix_base)
    const nosTroupes = ici.filter((f) => ['troupes', 'soutiens'].includes(famille[f.type]) && f.effectif > 0);
    const forcesE = (() => {
      const debout = nosTroupes.filter((f) => !EN_DEROUTE.test(posture(f)) && !f.a_bord_de), aBord = nosTroupes.filter((f) => f.a_bord_de), enFuite = nosTroupes.filter((f) => EN_DEROUTE.test(posture(f)) && !f.a_bord_de);
      const hommes = debout.reduce((n, f) => n + f.effectif, 0);
      const troupesE = obsIci.filter(estTroupe);
      const horsCombat = troupesE.filter((o) => ENNEMI_HORS_COMBAT.test(o.estimation || '') || EN_DEROUTE.test(o.estimation || ''));
      const actives = troupesE.filter((o) => !horsCombat.includes(o));
      const lues = actives.map((o) => ({ o, f: fourchetteDeLEstimation(o.estimation, S) }));
      const comptees = lues.filter((x) => x.f), nonComptees = lues.filter((x) => !x.f);
      // la certitude : « douteux » = pas revu depuis longtemps, il a pu partir → le bas tombe à zéro
      const bas = comptees.reduce((n, x) => n + (x.o.certitude === 'douteux' ? 0 : x.f.bas), 0);
      const sansPlafond = comptees.some((x) => x.f.haut == null) || nonComptees.length > 0;
      const haut = sansPlafond ? null : comptees.reduce((n, x) => n + x.f.haut, 0);
      const ratio = { bas: haut ? hommes / haut : null, haut: bas > 0 ? hommes / bas : null };      // bas : contre l'estimation haute
      const etiq = (h, b, ht) => (!actives.length ? (h ? 'sans-ennemi-connu' : 'aucune-troupe')
        : !h ? (b > 0 || ht > 0 ? 'inferiorite' : 'inconnu')
        : b > 0 && h / b <= S.inferiorite ? 'inferiorite'
        : ht == null ? 'inconnu'
        : ht === 0 ? 'inconnu'
        : h / ht >= S.superiorite ? 'superiorite' : h / ht >= S.equilibre ? 'equilibre' : 'risque-inferiorite');
      // hors zone, par définition, personne n'est à vue de l'autre : on donne les comptes, pas un rapport
      const etiquette = horsZone && actives.length ? 'sans-contact' : etiq(hommes, bas, haut);
      // la même chose en valeur de combat (barème du catalogue), quand tous les types sont connus
      const vNous = debout.every((f) => valeurParHomme(f.type) != null) ? debout.reduce((n, f) => n + f.effectif * valeurParHomme(f.type), 0) : null;
      const vOk = vNous != null && !sansPlafond && comptees.every((x) => valeurParHomme(typeObs(x.o)) != null);
      const vBas = vOk ? comptees.reduce((n, x) => n + (x.o.certitude === 'douteux' ? 0 : x.f.bas) * valeurParHomme(typeObs(x.o)), 0) : null;
      const vHaut = vOk ? comptees.reduce((n, x) => n + x.f.haut * valeurParHomme(typeObs(x.o)), 0) : null;
      const etiquetteValeur = vOk && actives.length && hommes && !horsZone ? etiq(vNous, vBas, vHaut) : null;
      const r1 = (n) => (n == null ? null : Math.round(n * 10) / 10), fr = (n) => (n == null ? null : String(n).replace('.', ','));
      const contre = () => `${ratio.haut == null ? `${fr(r1(ratio.bas))} ou plus` : fourchette(fr(r1(ratio.bas)), fr(r1(ratio.haut)))} contre 1`;
      const manque = [
        ...nonComptees.map((x) => `${x.o.titre || x.o.id} : vu à ${nomS(x.o.secteur)}, mais pas compté`),
        ...comptees.filter((x) => x.f.haut == null).map((x) => `${x.o.titre || x.o.id} : « beaucoup », sans plafond connu`),
        ...comptees.filter((x) => x.o.certitude === 'douteux').map((x) => `${x.o.titre || x.o.id} : pas revu depuis ${duree(ageObs(x.o))}, il a pu partir (compté de 0 à ${x.f.haut})`),
        ...nosTroupes.filter((f) => !nouvellesDe(f).direct && nouvellesDe(f).age_min > 0).map((f) => `${f.nom || f.id} : effectif du ${nouvellesDe(f).texte}`),
      ];
      const eux = !actives.length ? '' : `${haut == null ? `au moins ${bas}` : fourchette(bas, haut)} ennemis estimés (${pluriel(actives.length, 'troupe')})`;
      const tete = {
        'aucune-troupe': "Aucune troupe à nous ici, aucun ennemi en état de se battre connu",
        'sans-ennemi-connu': `${hommes} hommes à nous, aucun ennemi en état de se battre connu ici`,
        'sans-contact': `Pas de contact : ${hommes} hommes à nous hors des zones ; ${eux} vus ailleurs, hors de vue des nôtres`,
        superiorite: `Supériorité de troupes : ${hommes} hommes contre ${eux}, soit ${contre()}`,
        equilibre: `Équilibre : ${hommes} hommes contre ${eux}, soit ${contre()}`,
        'risque-inferiorite': `Risque d'infériorité : ${hommes} hommes contre ${eux}, soit ${contre()}`,
        inferiorite: `Infériorité de troupes : ${hommes} hommes contre ${eux}`,
        inconnu: `Rapport de forces inconnu : ${hommes} hommes à nous, ${eux || 'ennemi non compté'}`,
      }[etiquette];
      const plus = [
        etiquetteValeur && etiquetteValeur !== etiquette ? `en valeur de combat (barème du catalogue) : ${enClair('forces', etiquetteValeur)}` : '',
        horsCombat.length ? `${pluriel(horsCombat.length, 'troupe ennemie', 'troupes ennemies')} hors de combat (désarmées, prisonnières ou en déroute) non comptées` : '',
        aBord.length ? `${aBord.reduce((n, f) => n + f.effectif, 0)} hommes à nous encore à bord, non comptés` : '',
        enFuite.length ? `${enFuite.reduce((n, f) => n + f.effectif, 0)} hommes à nous en déroute, non comptés` : '',
      ].filter(Boolean).join(' ; ');
      return {
        etiquette,
        chiffres: { nous: hommes, nous_a_bord: aBord.reduce((n, f) => n + f.effectif, 0), nous_en_deroute: enFuite.reduce((n, f) => n + f.effectif, 0), ennemi_bas: bas, ennemi_haut: haut, ratio_bas: r1(ratio.bas), ratio_haut: r1(ratio.haut), troupes_ennemies: actives.length, non_comptees: nonComptees.length, hors_combat: horsCombat.length, valeur: vOk ? { nous: r1(vNous), ennemi_bas: r1(vBas), ennemi_haut: r1(vHaut), etiquette: etiquetteValeur } : null },
        phrase: `${tete}${plus ? ' ; ' + plus : ''}.`,
        appuis: [...nosTroupes.map((f) => appuiForce(f, { effectif: f.effectif, compte: debout.includes(f) })), ...lues.map((x) => appuiObs(x.o, { estimation: x.f ? { bas: x.o.certitude === 'douteux' ? 0 : x.f.bas, haut: x.f.haut, lu: x.f.genre } : null })), ...horsCombat.map((o) => appuiObs(o, { hors_combat: true }))],
        manque,
      };
    })();

    // ---------------------------------------------------------------- 3. la fraîcheur des nouvelles
    const nouvelles = (() => {
      const nos = ici.filter((f) => famille[f.type] !== 'reseaux' && famille[f.type] !== 'personnes').map((f) => ({ f, n: nouvellesDe(f) }));
      const vus = obsIci.filter((o) => o.genre !== 'personne' && o.genre !== 'lieu' && famille[typeObs(o)] !== 'personnes');      // les personnes et le trésor : savoir d'avant la bataille, tenu par l'arbitre
      const agesNous = nos.map((x) => x.n.age_min), agesEux = vus.map(ageObs).filter((a) => a != null);
      // en direct : une de nos troupes y est sous nos yeux, ou l'ennemi y est vu ce tour-ci autrement que par un rapport porté
      const vuDeLoin = vus.filter((o) => ageObs(o) === 0 && !/^rapport/i.test(o.source || ''));
      const direct = nos.some((x) => x.n.direct) || vuDeLoin.length > 0;
      const tous = [...agesNous, ...agesEux];
      const frais = tous.length ? Math.min(...tous) : null, vieux = tous.length ? Math.max(...tous) : null;
      const etiquette = !tous.length ? 'rien' : direct ? 'direct' : frais <= S.nouvelle_recente_min ? 'rapport-recent' : frais <= S.nouvelle_perimee_min ? 'rapport-vieilli' : 'perime';
      const parTour = [...new Set(nos.filter((x) => !x.n.direct).map((x) => x.n.tour))].sort((a, b) => a - b);
      const attendus = (cav?.batailles || []).filter((b) => idsBatailles.includes(b.id));
      const manque = [
        ...(!tous.length ? ['aucune troupe à nous ici et aucune observation située : on ne sait rien de ces quartiers'] : []),
        ...nos.filter((x) => !x.n.direct && x.n.age_min > S.nouvelle_perimee_min).map((x) => `${x.f.nom || x.f.id} : dernier rapport vieux de ${duree(x.n.age_min)}`),
        ...vus.filter((o) => (ageObs(o) ?? 0) > S.nouvelle_recente_min).map((o) => `${o.titre || o.id} : pas revu depuis ${duree(ageObs(o))}`),
        ...attendus.filter((b) => b.cavalier_en_route).map((b) => `« ${b.nom} » : son cavalier est en route, le prochain rapport n'est pas arrivé`),
      ];
      const tete = {
        rien: 'Aucune nouvelle de ces quartiers',
        direct: nos.some((x) => x.n.direct) ? `Vu en direct par ${pluriel(nos.filter((x) => x.n.direct).length, 'de nos troupes', 'de nos troupes')}` : "Vu en direct, de loin : aucune troupe à nous sur place",
        'rapport-recent': `Nouvelles récentes : ${nos.length ? `rapport${parTour.length > 1 ? 's des tours' : ' du tour'} ${parTour.join(', ')}, ` : ''}vieilles de ${duree(frais)}`,
        'rapport-vieilli': `Nouvelles vieillies : ce qu'on sait de plus frais date de ${duree(frais)}`,
        perime: `Nouvelles périmées : rien de plus frais que ${duree(frais)}`,
      }[etiquette];
      const eux = agesEux.length ? `l'ennemi y a été vu il y a ${fourchette(duree(Math.min(...agesEux)), duree(Math.max(...agesEux)))}` : (tous.length ? "aucune observation de l'ennemi située ici" : '');
      const mixte = direct && nos.some((x) => !x.n.direct) ? `${pluriel(nos.filter((x) => !x.n.direct).length, 'troupe connue', 'troupes connues')} par rapport seulement (jusqu'à ${duree(Math.max(...agesNous))})` : '';
      return {
        etiquette,
        chiffres: { en_direct: nos.filter((x) => x.n.direct).length, par_rapport: nos.filter((x) => !x.n.direct).length, age_min: frais, age_max: vieux, ennemi_age_min: agesEux.length ? Math.min(...agesEux) : null, ennemi_age_max: agesEux.length ? Math.max(...agesEux) : null, observations: vus.length, rapports_des_tours: parTour, cavaliers_de_bataille_en_route: attendus.filter((b) => b.cavalier_en_route).length },
        phrase: `${[tete, mixte, eux].filter(Boolean).join(' ; ')}.`,
        appuis: [...nos.map((x) => appuiForce(x.f, { direct: x.n.direct })), ...vus.map((o) => appuiObs(o))],
        manque,
      };
    })();

    // ---------------------------------------------------------------- 4. la portée du commandement
    const commandement = (() => {
      const libres = cav ? cav.libres ?? null : null, total = cav ? cav.total ?? null : null;
      const cibles = [...new Set(ici.filter((f) => famille[f.type] !== 'reseaux' && famille[f.type] !== 'navires' && !f.a_bord_de && secteur.get(f.secteur)?.nature !== 'eau').map((f) => f.secteur))];
      const base = { souverain: souverain.siege, souverain_a: souverain.secteur, cavaliers_libres: libres, cavaliers_total: total };
      const appuis = [...(souverain.pion ? [{ quoi: 'force', id: souverain.pion, nom: `le souverain (${souverain.siege})`, secteur: souverain.secteur, de_quand: 'en direct', ou: souverain.ou }] : souverain.secteur ? [{ quoi: 'chef', id: souverain.siege, nom: `le souverain (${souverain.siege})`, secteur: souverain.secteur, de_quand: 'vue.chefs', ou: souverain.ou }] : []), ...(cav ? [{ quoi: 'cavaliers', id: 'cavaliers', nom: 'les cavaliers du souverain', de_quand: tour == null ? 'la vue' : `tour ${tour}`, libres, total, en_course: (cav.en_course || []).map((c) => ({ id: c.id, vers: c.vers, retour_prevu: c.retour_prevu ?? null })) }] : [])];
      const sansCav = [];
      if (!cibles.length) return { etiquette: 'inconnu', chiffres: { ...base, minutes: null }, phrase: "Portée inconnue : aucune troupe à nous ici à qui porter un message.", appuis, manque: ['aucune troupe à nous dans ces quartiers', ...sansCav] };
      if (!souverain.secteur) return { etiquette: 'inconnu', chiffres: { ...base, minutes: null }, phrase: `Portée inconnue : ${souverain.pourquoi}.`, appuis, manque: [souverain.pourquoi, ...sansCav] };
      const tr = cibles.map(trajet), joignables = tr.filter((t) => t.au_mieux != null);
      const mieux = joignables.length ? Math.min(...joignables.map((t) => t.au_mieux)) : null, loin = joignables.length ? Math.max(...joignables.map((t) => t.au_mieux)) : null;
      const pires = tr.map((t) => t.sans_les_portes), pire = pires.some((p) => p == null) ? null : Math.max(...pires);
      const porte = joignables.some((t) => t.passe_une_porte && t.sans_les_portes !== t.au_mieux);
      const chiffres = { ...base, minutes: mieux, minutes_au_plus_loin: loin, minutes_sans_passer_de_porte: pire, passe_une_porte: porte, trajets: tr.map((t) => ({ vers: t.vers, au_mieux: t.au_mieux, sans_les_portes: t.sans_les_portes, par: t.par })) };
      const manque = [...sansCav, ...(porte ? [`l'état des portes n'est pas dans la vue : ${duree(mieux)} si elles nous sont ouvertes, ${pire == null ? 'aucun chemin' : duree(pire)} si elles sont fermées`] : []), ...tr.filter((t) => t.au_mieux == null).map((t) => `${nomS(t.vers)} : aucun chemin à cheval depuis ${nomS(souverain.secteur)}`)];
      const cavTexte = libres == null ? '' : ` ; ${libres} cavalier${libres > 1 ? 's' : ''} libre${libres > 1 ? 's' : ''} sur ${total ?? '?'}`;
      const delai = `${mieux === loin ? duree(mieux) : `${arr(mieux)} à ${duree(loin)}`}${porte ? ` si les portes nous sont ouvertes (${pire == null ? 'aucun chemin sinon' : duree(pire) + ' sinon'})` : ''}`;
      let etiquette, tete;
      if (cav?.en_reconnaissance) { etiquette = 'souverain-absent'; tete = 'Souverain en reconnaissance : aucun message ne part ce tour'; }
      else if (mieux == null) { etiquette = 'coupe'; tete = `Coupé du souverain : aucun chemin à cheval depuis ${nomS(souverain.secteur)}`; }
      else if (mieux === 0) { etiquette = 'a-la-voix'; tete = `À la voix : le souverain est sur place (${nomS(souverain.secteur)})${loin > 0 ? `, le reste de la zone à ${duree(loin)} à cheval` : ''}`; }
      else if (libres === 0) { etiquette = 'sans-cavalier'; tete = `Aucun cavalier libre : à cheval depuis ${nomS(souverain.secteur)}, un message mettrait ${delai}, mais personne pour le porter`; }
      else if (mieux <= S.message_proche_min) { etiquette = 'proche'; tete = `Message proche : à cheval depuis ${nomS(souverain.secteur)}, ${delai}`; }
      else { etiquette = 'loin'; tete = `Message loin : à cheval depuis ${nomS(souverain.secteur)}, ${delai}`; }
      return { etiquette, chiffres, phrase: `${tete}${etiquette === 'sans-cavalier' ? '' : cavTexte}.`, appuis, manque };
    })();

    // ---------------------------------------------------------------- 5. l'état des troupes
    const troupes = (() => {
      const nos = nosTroupes;
      if (!nos.length) return { etiquette: 'aucune-troupe', chiffres: { hommes: 0 }, phrase: 'Aucune troupe à nous ici.', appuis: [], manque: [] };
      const rang = { fraiches: 0, entamees: 1, usees: 2, 'en-rupture': 3 };
      const une = (f) => {
        const depart = f.effectif_depart ?? null, pertes = depart ? Math.max(0, 1 - f.effectif / depart) : null, rupture = fiche(f.type).rupture_pct != null ? fiche(f.type).rupture_pct / 100 : null;
        const sait = f.moral != null || f.fatigue != null || pertes != null || /\S/.test(f.etat || '');
        const etat = !sait ? null
          : EN_DEROUTE.test(posture(f)) || (pertes != null && rupture != null && pertes >= rupture) || (f.fatigue ?? 0) >= S.fatigue_epuisee ? 'en-rupture'
          : /[ée]branl/i.test(posture(f)) || (f.fatigue ?? 0) >= S.fatigue_a_bout || (f.moral != null && f.moral <= S.moral_bas) || (pertes != null && rupture != null && pertes >= rupture * S.pertes_usee_part_de_rupture) ? 'usees'
          : (pertes ?? 0) > 0 || (f.fatigue ?? 0) > 0 ? 'entamees' : 'fraiches';
        return { f, etat, pertes, rupture };
      };
      const u = nos.map(une), sues = u.filter((x) => x.etat), total = nos.reduce((n, f) => n + f.effectif, 0);
      const hommesAu = (niveau) => sues.filter((x) => rang[x.etat] >= rang[niveau]).reduce((n, x) => n + x.f.effectif, 0);
      const suTotal = sues.reduce((n, x) => n + x.f.effectif, 0);
      const etiquette = !sues.length ? 'inconnu' : ['en-rupture', 'usees', 'entamees'].find((n) => hommesAu(n) >= suTotal * S.part_qui_compte) || 'fraiches';
      const dep = nos.filter((f) => f.effectif_depart).reduce((n, f) => n + f.effectif_depart, 0), act = nos.filter((f) => f.effectif_depart).reduce((n, f) => n + f.effectif, 0);
      const pertesPct = dep ? Math.round((1 - act / dep) * 100) : null;
      const moy = (cle) => { const l = nos.filter((f) => f[cle] != null); return l.length ? Math.round((l.reduce((n, f) => n + f[cle] * f.effectif, 0) / l.reduce((n, f) => n + f.effectif, 0)) * 10) / 10 : null; };
      const fatMax = Math.max(...nos.map((f) => f.fatigue ?? 0));
      const pires = sues.filter((x) => rang[x.etat] >= 2).sort((a, b) => rang[b.etat] - rang[a.etat]);
      const manque = [
        ...u.filter((x) => !x.etat).map((x) => `${x.f.nom || x.f.id} : ni moral, ni fatigue, ni pertes dans la vue`),
        ...nos.filter((f) => f.effectif_depart == null).length ? [`${pluriel(nos.filter((f) => f.effectif_depart == null).length, 'troupe')} sans effectif de départ : pertes inconnues`] : [],
        ...nos.filter((f) => !nouvellesDe(f).direct && nouvellesDe(f).age_min > 0).map((f) => `${f.nom || f.id} : état du ${nouvellesDe(f).texte}, vieux de ${duree(nouvellesDe(f).age_min)}`),
      ];
      const tete = { inconnu: 'État des troupes inconnu', fraiches: 'Troupes fraîches', entamees: 'Troupes entamées', usees: 'Troupes usées', 'en-rupture': 'Troupes en rupture' }[etiquette];
      const detail = [`${total} hommes en ${pluriel(nos.length, 'troupe')}`, pertesPct != null ? `pertes ${pertesPct} %` : '', moy('moral') != null ? `moral moyen ${String(moy('moral')).replace('.', ',')} sur 10` : '', nos.some((f) => f.fatigue != null) ? `fatigue moyenne ${String(moy('fatigue')).replace('.', ',')}, au pire ${fatMax} sur 5` : ''].filter(Boolean).join(', ');
      const pire = pires.length ? ` Au plus mal : ${pires.slice(0, 3).map((x) => `${x.f.nom || x.f.id} (${[x.pertes ? `pertes ${Math.round(x.pertes * 100)} %` : '', x.f.moral != null ? `moral ${x.f.moral}` : '', x.f.fatigue ? `fatigue ${x.f.fatigue}` : '', /\S/.test(x.f.etat || '') && !/en ordre/i.test(x.f.etat) ? x.f.etat : ''].filter(Boolean).join(', ') || enClair('troupes', x.etat)})`).join(' ; ')}.` : '';
      return {
        etiquette,
        chiffres: { hommes: total, troupes: nos.length, pertes_pct: pertesPct, moral_moyen: moy('moral'), fatigue_moyenne: moy('fatigue'), fatigue_max: fatMax, hommes_entames: hommesAu('entamees'), hommes_uses: hommesAu('usees'), hommes_en_rupture: hommesAu('en-rupture'), sans_etat_connu: u.length - sues.length },
        phrase: `${tete} : ${detail}.${pire}`,
        appuis: u.map((x) => appuiForce(x.f, { effectif: x.f.effectif, effectif_depart: x.f.effectif_depart ?? null, moral: x.f.moral ?? null, fatigue: x.f.fatigue ?? null, etat: x.f.etat ?? null, juge: x.etat })),
        manque,
      };
    })();

    return { ciel, forces: forcesE, nouvelles, commandement, troupes };
  }

  // ================================================================== l'assemblage
  const zones = z.zones.map((q) => ({ id: q.id, nom: q.nom, secteurs: q.secteurs, quartiers: q.secteurs.map(nomS), batailles: q.batailles || [], etats: etats(q.secteurs, { idsBatailles: q.batailles || [] }) }));
  // hors zone : les quartiers calmes où nous avons du monde, et ceux où se tiennent nos dragons et nos navires
  const pris = new Set(z.zones.flatMap((q) => q.secteurs));
  const calmes = [...new Set([...z.calme.secteurs, ...forces.map((f) => f.secteur), ...obs.filter(situee).map((o) => o.secteur)])].filter((s) => !pris.has(s));
  const horsZone = { id: 'hors-zone', nom: 'Hors zone', secteurs: calmes, quartiers: calmes.map(nomS), batailles: [], etats: etats(calmes, { horsZone: true, idsBatailles: batailles.filter((b) => !z.zones.some((q) => (q.batailles || []).includes(b.id))).map((b) => b.id) }) };
  const sansLieu = obs.filter((o) => !situee(o)).map((o) => appuiObs(o, { estimation: o.estimation ?? null }));
  return {
    _lisez_moi: `L'état de chaque zone de combat tel que les ${camp} peuvent le connaître, d'après leur vue seulement (outils/etats-zone.mjs). Chaque état : etiquette, chiffres, phrase, appuis (sur quoi il s'appuie), manque (ce qu'on ne sait pas). « inconnu » veut dire : le camp ne sait pas.`,
    camp, tour, minutes_par_tour: minutesParTour,
    souverain: { siege: souverain.siege, secteur: souverain.secteur, ou: souverain.ou ?? null, ...(souverain.pourquoi ? { inconnu: souverain.pourquoi } : {}) },
    manque_general: [
      ...(cav ? [] : ["la vue ne compte pas de cavaliers (ce camp ne commande pas par cavaliers, ou le compte n'est pas encore fait) : la portée du commandement ne dit que le temps de chevauchée"]),
      ...(souverain.en_vol ? [`le souverain est en vol : les temps de chevauchée partent de l'endroit où il mettrait pied à terre (${nomS(souverain.secteur)})`] : []),
      "l'état des portes et les feux ne sont pas dans la vue : les temps de chevauchée sont donnés portes ouvertes et portes fermées, sans les feux (un quartier en feu double le temps de traversée)",
      "le rapport de forces compte des hommes : ni les murs, ni les barricades, ni la qualité des troupes (la valeur de combat du catalogue est donnée à côté quand tous les types sont connus)",
    ],
    etiquettes: ETIQUETTES, seuils: S, seuils_inventes: SEUILS_INVENTES,
    zones, hors_zone: horsZone, sans_lieu: sansLieu,
  };
}

// ====================================================================== LE TABLEAU
const COLONNES = [['ciel', 'CIEL'], ['forces', 'FORCES'], ['nouvelles', 'NOUVELLES'], ['commandement', 'COMMANDEMENT'], ['troupes', 'TROUPES']];
const court = {
  ciel: (e) => `${e.chiffres.nos_dragons}↑ contre ${e.chiffres.dragons_ennemis}, ${e.chiffres.batteries_actives} batt.`,
  forces: (e) => (e.chiffres.troupes_ennemies ? `${e.chiffres.nous} c. ${e.chiffres.ennemi_haut == null ? e.chiffres.ennemi_bas + '+' : fourchette(e.chiffres.ennemi_bas, e.chiffres.ennemi_haut)}` : `${e.chiffres.nous} h.`),
  nouvelles: (e) => (e.chiffres.age_min == null ? '—' : `${duree(e.chiffres.age_min)} à ${duree(e.chiffres.age_max)}`),
  commandement: (e) => (e.chiffres.minutes == null ? '—' : `${duree(e.chiffres.minutes)}${e.chiffres.cavaliers_libres != null ? `, ${e.chiffres.cavaliers_libres} cav.` : ''}`),
  troupes: (e) => (e.chiffres.hommes ? `pertes ${e.chiffres.pertes_pct ?? '?'} %, fat. ${e.chiffres.fatigue_max}` : '—'),
};
/** Le tableau zones × états, en texte. */
export function tableau(r) {
  const lignes = [...r.zones, r.hors_zone];
  const cases = lignes.map((q) => [q.nom, ...COLONNES.map(([k]) => enClair(k, q.etats[k].etiquette))]);
  const sous = lignes.map((q) => [`${q.secteurs.length} quartier${q.secteurs.length > 1 ? 's' : ''}`, ...COLONNES.map(([k]) => court[k](q.etats[k]))]);
  const tetes = ['ZONE', ...COLONNES.map(([, t]) => t)];
  const larg = tetes.map((t, i) => Math.max(t.length, ...cases.map((c) => c[i].length), ...sous.map((c) => c[i].length)));
  const rangee = (c) => c.map((x, i) => x.padEnd(larg[i])).join(' │ ').trimEnd();
  const trait = larg.map((n) => '─'.repeat(n)).join('─┼─');
  const out = [`${r.camp.toUpperCase()} — tour ${r.tour ?? '?'} — ${r.zones.length} zone(s) de combat — souverain : ${r.souverain.siege || '?'} ${r.souverain.secteur ? `(${r.souverain.ou || r.souverain.secteur})` : '(lieu inconnu)'}`, '', rangee(tetes), trait];
  lignes.forEach((q, i) => { out.push(rangee(cases[i]), rangee(sous[i])); if (i < lignes.length - 1) out.push(trait); });
  for (const q of lignes) {
    out.push('', `■ ${q.nom} — ${q.quartiers.join(', ') || 'aucun quartier'}`);
    for (const [k, t] of COLONNES) {
      out.push(`  ${t.padEnd(12)} ${q.etats[k].phrase}`);
      for (const m of q.etats[k].manque) out.push(`  ${''.padEnd(12)}   ? ${m}`);
    }
  }
  if (r.manque_general.length) out.push('', 'Ce que ce tableau ne sait pas :', ...r.manque_general.map((m) => `  ? ${m}`));
  if (r.sans_lieu.length) out.push('', `Sans lieu connu (${r.sans_lieu.length}) : ${r.sans_lieu.map((o) => o.nom).join(', ')}`);
  return out.join('\n');
}

// ====================================================================== EN LIGNE DE COMMANDE
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : null; };
  const camp = opt('camp') || 'noirs', archive = opt('archive'), tour = opt('tour');
  const fVue = opt('vue') ? path.resolve(opt('vue')) : archive && tour ? path.resolve(ICI, archive, 'instantanes', 'ville', `apres-tour-${tour}`, 'etat', `vue-${camp}.json`) : null;
  if (!fVue || !['noirs', 'verts'].includes(camp)) { console.error('Usage : node outils/etats-zone.mjs --archive <dossier d\'archive> --tour <N> --camp <noirs|verts>   |   --vue <fichier> --camp <camp>   [--json] [--minutes-par-tour 60] [--batailles <fichier>]'); process.exit(1); }
  if (path.basename(fVue) !== `vue-${camp}.json`) { console.error(`Refusé : ce n'est pas la vue des ${camp} (attendu : vue-${camp}.json).`); process.exit(1); }
  const lire = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
  const vue = lire(fVue);
  if (vue.camp && vue.camp !== camp) { console.error(`Refusé : ce fichier est la vue des ${vue.camp}, pas des ${camp}.`); process.exit(1); }
  const bat = opt('batailles') ? lire(path.resolve(opt('batailles'))) : [];
  const r = etatsDesZones({ vue, camp, carte: lire(path.join(ICI, 'donnees', 'secteurs.json')), types: lire(path.join(ICI, 'donnees', 'types-pions.json')), cfg: lire(path.join(ICI, 'echelles', 'ville.json')), batailles: Array.isArray(bat) ? bat : bat[camp] || [], minutesParTour: Number(opt('minutes-par-tour')) || 60 });
  console.log(argv.includes('--json') ? JSON.stringify(r, null, 2) : tableau(r));
}
