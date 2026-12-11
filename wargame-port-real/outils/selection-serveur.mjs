// Les routes de la sélection et du placement (seconde partie). Module à part, sans dépendance :
// serveur.mjs pourra l'importer tel quel, et outils/essai-selection.mjs s'en sert pour l'essai.
//
//   import { creerSelection } from './outils/selection-serveur.mjs';
//   const selection = creerSelection({ racine: RACINE, sieges: () => lirePartie().sieges });
//   …dans le gestionnaire HTTP, avant les fichiers statiques :
//   if (await selection.traiter(req, res, url)) return;
//
//   GET /api/selection?joueur=<siège>   le catalogue DU CAMP de ce siège, son budget, sa zone, sa composition
//   PUT /api/selection?joueur=<siège>   { unites: […] } → vérifiée, puis écrite dans mise-en-place/v2/composition-<camp>.json
//
// Le brouillard : une composition ne sort que pour un siège de son camp. Il n'y a pas de route qui en donne deux,
// et l'arbitre n'en a pas ici (il lira les fichiers à l'installation de la partie).
import fs from 'node:fs';
import path from 'node:path';
import { catalogueDuCamp, verifier, prixDesUnites, quantiteDe, hommesDe, FAMILLES } from '../page/selection-regles.js';
import { RECO, sujetsDuCatalogue } from '../page/reconnaissance-regles.js';
import { creerRattacheur, normaliserSecteur } from '../page/geo.js';

export const FICHIERS = {
  types: 'donnees/types-pions.json', catalogue: 'mise-en-place/catalogue.json', index: 'pions/index.json',
  zones: 'donnees/zones-placement.json', secteurs: 'donnees/secteurs.json', reperes: 'donnees/reperes.json',
  // ce que la page charge elle-même pour dessiner la carte
  page: { fond: 'donnees/fond.json', bati: 'donnees/bati.json', secteurs: 'donnees/secteurs.json', reperes: 'donnees/reperes.json' },
};
export const relComposition = (camp) => `mise-en-place/v2/composition-${camp}.json`;
// LES RÉGLAGES DE LA PARTIE, choisis à l'écran de sélection tant que rien n'est scellé (mise-en-place/v2/reglages-partie.json) :
//   taille      petite / normale / grande : les DEUX camps ont 30 % de points en moins, autant, ou 30 % en plus ;
//   difficulte  facile / normale / difficile : le camp D'EN FACE de celui qui la règle (« pour ») a 30 % en moins, autant, 30 % en plus.
// Les deux se multiplient, puis chaque camp reçoit +10 %. Aux Verts, Vhagar (50 % de sa valeur) et l'avant-garde royale
// (25 % de sa valeur) sont comptés comme déjà payés et retirés de leur budget de composition.
// Rangés avec la partie à l'archivage (outils/composition.mjs, RESTES_DE_PARTIE) : la suivante repart en « normale ».
export const TAILLES = { petite: 0.7, normale: 1, grande: 1.3 }, DIFFICULTES = { facile: 0.7, normale: 1, difficile: 1.3 };
// Tous les budgets montent de 10 % à chaque réglage de taille/difficulté.
const BONUS_BUDGET = 1.1;
const coutUnite = (type, effectif) => {
  if (!type || !effectif) return 0;
  const tir = typeof type.tir === 'number' ? type.tir : Number(type.tir?.force) || 0;
  return Math.max(1, Math.round((effectif / 100) * ((Number(type.melee) || 0) + tir / 2 + (Number(type.qualite) || 0)) / 2));
};
function pointsDejaMobilises(camp, types, lotAvantGarde, prixDragonParTaille) {
  if (camp !== 'verts') return { vhagar: 0, renforts: 0, total: 0 };
  // Le Vhagar de cette partie est taille 5 (4 points par taille au carré) ; seule la moitié de sa valeur
  // compte contre le budget vert. Les renforts sont les colonnes réellement prévues dans leur lot d'arrivée.
  const vhagar = 0.5 * (Number(prixDragonParTaille) || 4) * 5 ** 2;
  const valeurRenforts = (Array.isArray(lotAvantGarde) ? lotAvantGarde : []).reduce((s, u) => s + coutUnite(types.troupes?.[u.type], u.effectif), 0);
  const renforts = 0.25 * valeurRenforts;
  const arrondi = (n) => Math.round(n);
  return { vhagar: arrondi(vhagar), renforts: arrondi(renforts), total: arrondi(vhagar + renforts) };
}
export const REL_REGLAGES = 'mise-en-place/v2/reglages-partie.json';

// lieutenants : () => { <siège lieutenant>: <siège chef> } — un lieutenant voit la composition de son camp, il ne la change pas.
// coutAtouts : (camp, achats) => points que les atouts achetés retirent du budget de l'armée (négatif si des handicaps
//   en rendent). C'est la session des atouts qui le fournit (outils/atouts.mjs) ; sans lui, les atouts ne coûtent rien ici.
export function creerSelection({ racine, sieges, lieutenants = () => ({}), coutAtouts = () => 0, estHumain = () => true, ouverte = () => true }) {
  const abs = (rel) => path.join(racine, ...rel.split('/'));
  const lire = (rel) => JSON.parse(fs.readFileSync(abs(rel), 'utf8'));
  const lireOuNul = (rel) => { try { return lire(rel); } catch { return null; } };
  const repondre = (res, code, corps) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(corps)); };
  const corpsDe = (req) => new Promise((ok, ko) => {
    let s = '';
    req.on('data', (d) => { s += d; if (s.length > 400000) { ko(new Error('Corps trop long.')); req.destroy(); } });
    req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { ko(new Error('JSON illisible.')); } });
    req.on('error', ko);
  });

  function reglages() {
    const r = lireOuNul(REL_REGLAGES) || {};
    return { taille: Object.hasOwn(TAILLES, r.taille) ? r.taille : 'normale', difficulte: Object.hasOwn(DIFFICULTES, r.difficulte) ? r.difficulte : 'normale', mode_mj: r.mode_mj === 'rp' ? 'rp' : 'classique', pour: r.pour || null, par: r.par || null, maj: r.maj || null };
  }
  function enregistrerReglages(partiels) {
    const r = { ...reglages(), ...(lireOuNul(REL_REGLAGES) || {}), ...partiels, maj: new Date().toISOString() };
    fs.mkdirSync(path.dirname(abs(REL_REGLAGES)), { recursive: true });
    fs.writeFileSync(abs(REL_REGLAGES), JSON.stringify({ _: "Réglages de préparation, dont le mode du MJ.", ...r }, null, 1) + '\n');
    return r;
  }
  const facteur = (camp, r = reglages()) => BONUS_BUDGET * TAILLES[r.taille] * (r.pour && r.pour !== camp ? DIFFICULTES[r.difficulte] : 1);
  // Tout ce qui dépend du camp, relu à chaque requête : on règle les fichiers sans relancer le serveur.
  function contexte(camp) {
    const types = lire(FICHIERS.types), catalogue = lire(FICHIERS.catalogue), index = lire(FICHIERS.index), z = lire(FICHIERS.zones);
    const role = Object.entries(z.roles).find(([, c]) => c === camp)?.[0];
    if (!role) throw new Error(`Le camp ${camp} n'a pas de zone de placement.`);
    const liste = catalogueDuCamp(types, catalogue, index, camp);
    const autre = Object.values(z.roles).find((c) => c !== camp);
    const sujets = { a_espionner: autre ? sujetsDuCatalogue(catalogueDuCamp(types, catalogue, index, autre)) : [], a_garder: sujetsDuCatalogue(liste) };
    const zones = { role, bande_m: z.bande_m, attaquant_m: z.attaquant_m ?? z.bande_m, emprise: z.emprise, zone: z.zones[role], eau: z.eau, enceinte: z.enceinte };
    const base = catalogue.budget[camp] - (Number(catalogue.budget.fortifications?.[camp]) || 0);
    const mobilises = pointsDejaMobilises(camp, types, lireOuNul('donnees/lot-avant-garde-royale.json'), catalogue.prix?.dragon_par_taille_carree);
    const budgetSansReglage = Math.round(base * BONUS_BUDGET - mobilises.total);
    const budget = Math.round(base * facteur(camp) - mobilises.total);
    return { liste, entrees: new Map(liste.map((e) => [e.ref, e])), zones,
      budget, budget_de_base: budgetSansReglage, points_mobilises: mobilises,
      atouts: catalogue.atouts?.[camp] || [], sujets };
  }

  // Ce qu'un camp peut désigner en achetant un atout, AVANT que la partie soit installée (il n'y a pas encore de vérité).
  // Rien de secret : la carte, et les noms des personnes et des dragons, que tout le monde connaît. Les troupes n'ont pas
  // encore d'identifiant : pas de liste (saisie libre côté page, tirage au sort côté outil pour les troupes adverses).
  function ciblesAtouts(camp) {
    const carte = lire(FICHIERS.carte || 'donnees/secteurs.json'), adv = camp === 'noirs' ? 'verts' : 'noirs';
    const nomSecteur = (id) => carte.secteurs.find((s) => s.id === id)?.nom || id;
    const fixes = (c, type) => (lireOuNul(`mise-en-place/pions-${c}.json`)?.pions || []).filter((p) => p.type === type).map((p) => ({ id: p.id, nom: p.nom }));
    const chefs = Object.keys(sieges());
    const sansChef = (l) => l.filter((p) => !chefs.some((s) => new RegExp(`(^|[^a-zà-ÿ])${s}([^a-zà-ÿ]|$)`, 'i').test(`${p.nom} ${p.id}`)));
    return {
      portes: (carte.portes || []).map((p) => p.nom),
      secteurs: carte.secteurs.map((s) => ({ id: s.id, nom: s.nom, dedans: !!s.dedans })),
      rues: carte.liens.filter((l) => ['rue', 'artere', 'ruelle'].includes(l.par)).map((l) => ({ id: `${l.de}>${l.vers}`, nom: `${nomSecteur(l.de)} — ${nomSecteur(l.vers)}${l.axes?.[0] ? ` (${l.axes[0]})` : ''}` })),
      personnes_adverses: sansChef(fixes(adv, 'personne')), personnes_amies: sansChef(fixes(camp, 'personne')),
      troupes_adverses: [], dragons_adverses: fixes(adv, 'dragon'),
      types_de_troupe: Object.entries(lire(FICHIERS.types).troupes || {}).filter(([id]) => id !== '_').map(([id, t]) => ({ id, nom: t.nom })),
    };
  }

  // La composition de départ : les pions qu'on ne peut pas laisser, à leur place d'origine.
  const initiale = (c) => c.liste.filter((e) => e.obligatoire).map((e) => ({ id: e.ref.replace(':', '-'), ref: e.ref, quantite: 1, x: e.depart?.x ?? null, y: e.depart?.y ?? null, joueur: e.joueur }));

  // siege (facultatif) : à plusieurs souverains, la part de ce siège seulement (ses unités, ses atouts, son sceau).
  function compositionDe(camp, c, siege = null) {
    const f = lireOuNul(relComposition(camp));
    if (siege && aPlusieurs(camp)) {
      const tout = compositionDe(camp, contexte(camp)), cs = contexteSiege(camp, siege, c), premier = compositeur(camp);
      const miennes = tout.unites.filter((u) => proprietaire(camp, u) === siege && cs.entrees.has(u.ref)).map((u) => ({ ...u, joueur: siege }));
      const allies = tout.unites.filter((u) => proprietaire(camp, u) !== siege).map((u) => { const e = c.entrees.get(u.ref) || contexte(camp).entrees.get(u.ref); return { id: u.id, ref: u.ref, quantite: u.quantite, x: u.x, y: u.y, a_bord_de: u.a_bord_de, attache_a: u.attache_a, joueur: proprietaire(camp, u), nom: e?.nom || u.ref, dessin: e?.dessin || null, mode: e?.mode || 'pion', famille: e?.famille || null }; });
      return { unites: miennes, allies, maj: f?.maj || null, enregistree: !!f, scellee: !!(f?.scellee || f?.scelles?.[siege]), camp_scelle: !!f?.scellee,
        achats: (f?.achats || []).filter((a) => (a.siege || premier) === siege), reserve_atouts: f?.reserves?.[siege] ?? (siege === premier ? f?.reserve_atouts || 0 : 0) };
    }
    const unites = (f?.unites || initiale(c)).map((u) => ({ id: u.id, ref: u.ref, quantite: u.quantite ?? 1, x: u.x ?? null, y: u.y ?? null, a_bord_de: u.a_bord_de || null, attache_a: u.attache_a || null, joueur: u.joueur || null, sujet: u.sujet || null }));
    return { unites, maj: f?.maj || null, enregistree: !!f, scellee: !!f?.scellee, achats: f?.achats || [], reserve_atouts: f?.reserve_atouts || 0 };
  }
  // Qui compose pour un camp : ses sièges qui ne sont le lieutenant de personne (ses souverains). D'ordinaire un seul.
  // À plusieurs (deux attaquants humains), chacun compose SA part de l'armée : ses unités portent son nom (« joueur »),
  // il a sa part du budget, il scelle pour lui ; le fichier du camp reste un seul fichier, qui réunit les parts.
  const compositeurs = (camp) => { const l = lieutenants(); return Object.entries(sieges()).filter(([id, x]) => x.camp === camp && !l[id]).map(([id]) => id); };
  const compositeur = (camp) => compositeurs(camp)[0] || null;
  const aPlusieurs = (camp) => compositeurs(camp).length > 1;
  // La part de budget d'un souverain : mise-en-place/catalogue.json → « budget_par_siege » : { camp: { siège: points } },
  // sinon le budget du camp partagé à parts égales.
  function partDe(camp, siege, budgetCamp) {
    const fixe = lireOuNul(FICHIERS.catalogue)?.budget_par_siege?.[camp]?.[siege];
    if (Number.isFinite(Number(fixe))) return Number(fixe);
    const n = compositeurs(camp).length || 1, i = compositeurs(camp).indexOf(siege);
    const part = Math.floor(budgetCamp / n);
    return i === 0 ? budgetCamp - part * (n - 1) : part;      // le reste de la division va au premier
  }
  // Le contexte d'UN souverain quand ils sont plusieurs : sa part du budget, et un catalogue sans les pions obligatoires
  // des autres (on n'achète pas la monture de son allié, et on n'est pas tenu de l'avoir).
  function contexteSiege(camp, siege, c = contexte(camp)) {
    if (!aPlusieurs(camp) || !compositeurs(camp).includes(siege)) return c;
    const premier = compositeur(camp);
    const liste = c.liste.filter((e) => !(e.obligatoire && (e.joueur || premier) !== siege));
    return { ...c, liste, entrees: new Map(liste.map((e) => [e.ref, e])), budget: partDe(camp, siege, c.budget), budget_du_camp: c.budget, siege };
  }
  const proprietaire = (camp, u) => (u.joueur && compositeurs(camp).includes(u.joueur) ? u.joueur : compositeur(camp));

  // extras : { achats } — les atouts achetés (page/selection-atouts.js, `lireAchats()`), gardés tels quels dans le fichier ;
  // absent, on garde ceux qui y sont déjà (le chef des armées change les unités sans toucher aux atouts).
  function enregistrer(camp, siege, c, recues, extras = null) {
    if (!Array.isArray(recues) || recues.length > 400) return [400, { erreur: 'Composition illisible.' }];
    const avant = lireOuNul(relComposition(camp));
    if (avant?.scellee) return [409, { erreur: 'Cette composition est scellée : elle ne change plus.' }];
    // À plusieurs souverains : on ne retient de ce qui est reçu que la part de ce siège, jugée sur SA part du budget ;
    // les unités, les atouts et le sceau des autres restent tels qu'ils sont dans le fichier.
    const plusieurs = aPlusieurs(camp) && compositeurs(camp).includes(siege), premier = compositeur(camp);
    let autres = [], achatsDesAutres = [];
    if (plusieurs) {
      if (avant?.scelles?.[siege] && !extras?.sceau) return [409, { erreur: 'Votre part de l\'armée est scellée : elle ne change plus.' }];
      const campEntier = c.budget_du_camp != null ? null : c;
      c = contexteSiege(camp, siege, campEntier || contexte(camp));
      autres = (avant?.unites || initiale(contexte(camp)).map((u) => ({ ...u, joueur: u.joueur || premier }))).filter((u) => proprietaire(camp, u) !== siege);
      const idsDesAutres = new Set(autres.map((u) => u.id));
      recues = recues.filter((u) => !idsDesAutres.has(String(u.id || '')) && (!u.joueur || u.joueur === siege || !compositeurs(camp).includes(u.joueur))).map((u) => ({ ...u, joueur: siege }));
      achatsDesAutres = (avant?.achats || []).filter((a) => (a.siege || premier) !== siege);
    }
    const achatsAvant = plusieurs ? (avant?.achats || []).filter((a) => (a.siege || premier) === siege) : avant?.achats || [];
    const achats = (Array.isArray(extras?.achats) ? extras.achats.slice(0, 80) : achatsAvant).map((a) => (plusieurs ? { ...a, siege } : a));
    let reserve = 0;
    try { reserve = Number(coutAtouts(camp, achats)) || 0; } catch (e) { return [422, { erreur: 'Atouts : ' + e.message, erreurs: ['Atouts : ' + e.message] }]; }
    c = { ...c, budget: Math.round((c.budget - reserve) * 10) / 10 };
    const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.round(Number(v)) : null);
    const lesSieges = sieges(), duCamp = (s) => lesSieges[s]?.camp === camp;
    const unites = recues.map((u) => {
      const e = c.entrees.get(String(u.ref));
      return { id: String(u.id || '').slice(0, 60), ref: String(u.ref), quantite: e ? quantiteDe(e, u.quantite) : 1,
        x: u.a_bord_de || u.attache_a ? null : num(u.x), y: u.a_bord_de || u.attache_a ? null : num(u.y),
        a_bord_de: u.a_bord_de ? String(u.a_bord_de) : null, attache_a: u.attache_a ? String(u.attache_a) : null,
        joueur: duCamp(u.joueur) ? u.joueur : e?.joueur && duCamp(e.joueur) ? e.joueur : siege,
        sujet: e?.reco === 'espion' || e?.reco === 'chasseur' ? String(u.sujet || '').slice(0, 30) : null };
    });
    const { cout, erreurs } = verifier(unites, c);
    for (const u of unites) {
      const e = c.entrees.get(u.ref), permis = e?.reco === 'espion' ? c.sujets.a_espionner : e?.reco === 'chasseur' ? c.sujets.a_garder : null;
      if (permis && u.sujet && !permis.some((x) => x.id === u.sujet)) erreurs.push(`${e.nom} : ce sujet n'est pas ${e.reco === 'espion' ? "dans ce que l'adversaire peut acheter" : 'dans ce que votre camp peut acheter'}.`);
    }
    const prix = prixDesUnites(unites, c.entrees);
    if (erreurs.length) return [422, { erreur: erreurs[0], erreurs }];
    // Le fichier dit tout ce qu'il faut à qui installera la partie, sans avoir à relire le catalogue.
    const rattacher = creerRattacheur({ secteurs: lire(FICHIERS.secteurs).secteurs.map(normaliserSecteur), reperes: lire(FICHIERS.reperes).reperes, anneau: c.zones.enceinte, eau: c.zones.eau });
    const parId = new Map(unites.map((u) => [u.id, u]));
    const tousLesIds = new Set([...unites.map((u) => u.id), ...autres.map((u) => u.id)]);
    const maj = new Date().toISOString();
    const fichier = {
      _lisez_moi: `La composition des ${camp} pour la seconde partie, choisie et placée dans page/selection.html. Écrit par outils/selection-serveur.mjs à chaque changement. SECRET : ne se montre jamais à l'autre camp.`,
      camp, role: c.zones.role, budget: c.budget, cout, reste: Math.round((c.budget - cout) * 10) / 10, maj, par: siege,
      achats, reserve_atouts: reserve,
      batailles: (avant?.batailles || []).map((b) => { const membres = (b.membres || []).filter((id) => tousLesIds.has(id)); return { ...b, membres, chef: membres.includes(b.chef?.pion) ? b.chef : { ...b.chef, pion: membres[0] } }; }).filter((b) => b.membres.length),
      unites: unites.map((u) => {
        const e = c.entrees.get(u.ref), hote = parId.get(u.a_bord_de || u.attache_a), lieu = u.x != null ? rattacher(u.x, u.y) : null;
        return { id: u.id, ref: u.ref, type: u.ref.startsWith('dragon:') ? 'dragon' : u.ref, famille: e.famille, nom: e.nom, joueur: u.joueur,
          quantite: e.unite ? u.quantite : undefined, unite: e.unite?.nom, effectif: hommesDe(e, u.quantite) || undefined, prix: prix.get(u.id),
          reco: e.reco || undefined, sujet: u.sujet || undefined, discret: e.discret || undefined,
          x: u.x ?? undefined, y: u.y ?? undefined, secteur: lieu?.secteur?.id, lieu: lieu?.texte ?? (hote ? `${u.a_bord_de ? 'à bord' : 'avec'} : ${c.entrees.get(hote.ref).nom}` : undefined),
          a_bord_de: u.a_bord_de || undefined, attache_a: u.attache_a || undefined };
      }),
    };
    if (plusieurs) {
      // le fichier du camp réunit les parts : les unités des autres d'abord, telles qu'elles étaient, puis celles de ce siège
      const budgetCamp = c.budget_du_camp ?? contexte(camp).budget, coutMien = cout, resteMien = fichier.reste;
      const reserves = { ...(avant?.reserves || (avant?.reserve_atouts ? { [premier]: avant.reserve_atouts } : {})), [siege]: reserve };
      const partage = { ...(avant?.partage || {}), [siege]: { budget: c.budget, cout: coutMien, reste: resteMien, maj } };
      const coutTotal = Math.round(Object.values(partage).reduce((n, p) => n + (Number(p.cout) || 0), 0) * 10) / 10;
      const reserveTotale = Math.round(Object.values(reserves).reduce((n, r) => n + (Number(r) || 0), 0) * 10) / 10;
      Object.assign(fichier, {
        _lisez_moi: fichier._lisez_moi + ' Composée à plusieurs : chaque unité dit son « joueur » ; « partage » donne la part de budget et le coût de chacun, « scelles » qui a scellé sa part.',
        budget: Math.round((budgetCamp - reserveTotale) * 10) / 10, cout: coutTotal, reste: Math.round((budgetCamp - reserveTotale - coutTotal) * 10) / 10,
        par: avant?.par || siege, partage, reserves, reserve_atouts: reserveTotale, scelles: avant?.scelles || {},
        achats: [...achatsDesAutres, ...achats], unites: [...autres, ...fichier.unites],
      });
    }
    fs.mkdirSync(path.dirname(abs(relComposition(camp))), { recursive: true });
    const tmp = abs(relComposition(camp)) + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(fichier, null, 1) + '\n');
    fs.renameSync(tmp, abs(relComposition(camp)));
    return [200, { ok: true, cout, budget: c.budget, maj }];
  }

  // Ce que la page montre des réglages, et si ce siège peut encore les changer.
  const autreCamp = (camp) => [...new Set(Object.values(sieges()).map((x) => x.camp))].find((c) => c && c !== camp) || null;
  const scelleeDe = (camp) => { const f = lireOuNul(relComposition(camp)); return !!(f?.scellee || Object.keys(f?.scelles || {}).length); };
  const humainDe = (camp) => { const chef = compositeur(camp); try { return chef ? !!estHumain(chef) : false; } catch { return false; } };
  function reglagesPour(camp, siege) {
    const r = reglages(), adv = autreCamp(camp), enFaceHumain = adv ? humainDe(adv) : false;
    const raison = !ouverte() ? 'La partie est installée : ses réglages ne changent plus.'
      : !compositeurs(camp).includes(siege) ? 'Seul celui qui compose l\'armée règle la partie.'
      : scelleeDe(camp) ? 'Votre armée est scellée : les réglages ne changent plus.'
      : adv && enFaceHumain && scelleeDe(adv) ? 'L\'autre camp a scellé son armée : les réglages ne changent plus.' : null;
    return { ...r, tailles: TAILLES, difficultes: DIFFICULTES, modifiable: !raison, mode_modifiable: ouverte(), raison, en_face: adv, en_face_humain: enFaceHumain,
      difficulte_reglable: !enFaceHumain, difficulte_des_autres: !!(r.pour && r.pour !== camp && r.difficulte !== 'normale') };
  }
  function reglerPartie(camp, siege, corps) {
    const vu = reglagesPour(camp, siege);
    const changeBudget = corps?.taille != null || corps?.difficulte != null;
    if (changeBudget && !vu.modifiable) return [409, { erreur: vu.raison }];
    if (corps?.mode_mj != null && !['classique', 'rp'].includes(corps.mode_mj)) return [400, { erreur: 'Mode du MJ inconnu.' }];
    if (corps?.mode_mj != null && !ouverte()) return [409, { erreur: 'La partie est installée : le mode du MJ ne change plus.' }];
    if (!changeBudget) {
      if (corps?.mode_mj == null) return [400, { erreur: 'Aucun réglage fourni.' }];
      enregistrerReglages({ mode_mj: corps.mode_mj });
      return [200, { ok: true, reglages: reglagesPour(camp, siege) }];
    }
    const taille = corps?.taille ?? vu.taille, difficulte = corps?.difficulte ?? (vu.pour === camp ? vu.difficulte : 'normale');
    if (!Object.hasOwn(TAILLES, taille) || !Object.hasOwn(DIFFICULTES, difficulte)) return [400, { erreur: 'Réglage inconnu.' }];
    if (difficulte !== 'normale' && vu.en_face_humain) return [409, { erreur: 'La difficulté ne se règle que contre un camp tenu par l\'IA.' }];
    if (vu.difficulte_des_autres && corps?.difficulte != null) return [409, { erreur: 'La difficulté a déjà été réglée par l\'autre camp.' }];
    const camps = [camp, vu.en_face].filter(Boolean), avant = Object.fromEntries(camps.map((c) => [c, contexte(c).budget]));
    const garde = vu.difficulte_des_autres ? { difficulte: vu.difficulte, pour: vu.pour } : { difficulte, pour: difficulte === 'normale' ? null : camp };
    enregistrerReglages({ ...(changeBudget ? { taille, ...garde, par: siege } : {}), ...(corps?.mode_mj != null ? { mode_mj: corps.mode_mj } : {}) });
    // un camp tenu par l'IA dont le budget vient de changer refait son armée (outils/composition.mjs lit ce témoin)
    const refaits = [];
    for (const c of camps) if (contexte(c).budget !== avant[c] && !humainDe(c)) { fs.writeFileSync(abs(`mise-en-place/v2/recomposer-${c}`), ''); refaits.push(c); }
    return [200, { ok: true, reglages: reglagesPour(camp, siege), budget: contexte(camp).budget, refaits }];
  }

  // SANS SIÈGE (l'écran où l'on choisit son siège, le spectateur) : on voit les réglages et on change la taille, qui vaut pour
  // les deux camps. La difficulté demande un camp d'en face : elle se règle en prenant un siège ; ici on ne peut que la lever.
  function reglagesSansSiege() {
    const camps = [...new Set(Object.values(sieges()).map((x) => x.camp))].filter(Boolean);
    const raison = !ouverte() ? 'La partie est installée : ses réglages ne changent plus.'
      : camps.some((c) => humainDe(c) && scelleeDe(c)) ? 'Une armée est scellée : les réglages ne changent plus.' : null;
    return { ...reglages(), tailles: TAILLES, difficultes: DIFFICULTES, modifiable: !raison, mode_modifiable: ouverte(), raison, sans_siege: true };
  }
  function reglerSansSiege(corps) {
    const vu = reglagesSansSiege();
    const changeBudget = corps?.taille != null || corps?.difficulte != null;
    if (changeBudget && !vu.modifiable) return [409, { erreur: vu.raison }];
    if (corps?.mode_mj != null && !['classique', 'rp'].includes(corps.mode_mj)) return [400, { erreur: 'Mode du MJ inconnu.' }];
    if (corps?.mode_mj != null && !ouverte()) return [409, { erreur: 'La partie est installée : le mode du MJ ne change plus.' }];
    if (!changeBudget) {
      if (corps?.mode_mj == null) return [400, { erreur: 'Aucun réglage fourni.' }];
      enregistrerReglages({ mode_mj: corps.mode_mj });
      return [200, { ok: true, reglages: reglagesSansSiege() }];
    }
    const taille = corps?.taille ?? vu.taille;
    if (!Object.hasOwn(TAILLES, taille)) return [400, { erreur: 'Réglage inconnu.' }];
    if (corps?.difficulte != null && corps.difficulte !== 'normale') return [409, { erreur: 'La difficulté se règle en prenant un siège : elle vaut pour le camp d\'en face.' }];
    const garde = corps?.difficulte === 'normale' ? { difficulte: 'normale', pour: null } : { difficulte: vu.difficulte, pour: vu.pour };
    const camps = [...new Set(Object.values(sieges()).map((x) => x.camp))].filter(Boolean), avant = Object.fromEntries(camps.map((c) => [c, contexte(c).budget]));
    enregistrerReglages({ ...(changeBudget ? { taille, ...garde, par: null } : {}), ...(corps?.mode_mj != null ? { mode_mj: corps.mode_mj } : {}) });
    const refaits = [];
    for (const c of camps) if (contexte(c).budget !== avant[c] && !humainDe(c)) { fs.writeFileSync(abs(`mise-en-place/v2/recomposer-${c}`), ''); refaits.push(c); }
    return [200, { ok: true, reglages: reglagesSansSiege(), budgets: Object.fromEntries(camps.map((c) => [c, contexte(c).budget])), refaits }];
  }

  async function traiter(req, res, url) {
    if (url.pathname === '/api/selection/reglages') {
      try {
        const siege = (url.searchParams.get('joueur') || '').toLowerCase(), s = sieges()[siege];
        if (!s && (siege === '' || siege === 'spectateur')) {
          if (req.method === 'GET') repondre(res, 200, reglagesSansSiege());
          else if (req.method === 'POST') repondre(res, ...reglerSansSiege(await corpsDe(req)));
          else repondre(res, 405, { erreur: 'Méthode non permise.' });
          return true;
        }
        if (!s) { repondre(res, 400, { erreur: 'Siège inconnu.' }); return true; }
        if (req.method === 'GET') repondre(res, 200, reglagesPour(s.camp, siege));
        else if (req.method === 'POST') repondre(res, ...reglerPartie(s.camp, siege, await corpsDe(req)));
        else repondre(res, 405, { erreur: 'Méthode non permise.' });
      } catch (e) { repondre(res, 500, { erreur: 'Réglages : ' + e.message }); }
      return true;
    }
    if (url.pathname !== '/api/selection') return false;
    try {
      const siege = (url.searchParams.get('joueur') || '').toLowerCase();
      const lesSieges = sieges(), s = lesSieges[siege];
      if (!s) { repondre(res, siege === 'arbitre' ? 403 : 400, { erreur: siege === 'arbitre' ? "L'arbitre ne lit pas les compositions ici." : 'Siège inconnu.', sieges: Object.fromEntries(Object.entries(lesSieges).map(([id, x]) => [id, { nom: x.nom, camp: x.camp, role: x.role }])) }); return true; }
      const camp = s.camp, compose = compositeurs(camp).includes(siege), plusieurs = aPlusieurs(camp) && compose;
      const c = plusieurs ? contexteSiege(camp, siege) : contexte(camp), chef = compose ? siege : compositeur(camp);
      const comp = compositionDe(camp, c, plusieurs ? siege : null);
      if (req.method === 'GET') {
        repondre(res, 200, {
          siege: { id: siege, nom: s.nom, camp, couleur: s.couleur },
          allies: Object.fromEntries(Object.entries(lesSieges).filter(([, x]) => x.camp === camp).map(([id, x]) => [id, { nom: x.nom, couleur: x.couleur }])),
          camp, role: c.zones.role, budget: c.budget, familles: FAMILLES, catalogue: c.liste, atouts: c.atouts,
          reglages: reglagesPour(camp, siege), budget_de_base: contexte(camp).budget_de_base,
          zones: { role: c.zones.role, bande_m: c.zones.bande_m, attaquant_m: c.zones.attaquant_m, emprise: c.zones.emprise, zone: c.zones.zone, eau: c.zones.eau },
          fichiers: FICHIERS.page, composition: comp,
          // à plusieurs souverains : ce que l'allié a déjà posé (à regarder, pas à toucher) et le partage du budget
          plusieurs, allies_unites: comp.allies || [], budget_du_camp: c.budget_du_camp ?? c.budget,
          partage: plusieurs ? Object.fromEntries(compositeurs(camp).map((x) => [x, { nom: lesSieges[x]?.nom || x, budget: partDe(camp, x, c.budget_du_camp ?? c.budget), cout: lireOuNul(relComposition(camp))?.partage?.[x]?.cout ?? null, scellee: !!lireOuNul(relComposition(camp))?.scelles?.[x] }])) : null,
          atouts_catalogue: lireOuNul('donnees/atouts.json'), atouts_cibles: ciblesAtouts(camp),
          sujets: c.sujets, reco: RECO,
          compose_par: chef, lecture_seule: siege !== chef,
        });
      } else if (req.method === 'PUT') {
        if (siege !== chef) { repondre(res, 403, { erreur: `C'est ${lesSieges[chef]?.nom || chef} qui compose l'armée de votre camp.` }); return true; }
        const corps = await corpsDe(req);
        repondre(res, ...enregistrer(camp, siege, c, corps.unites, corps));
      } else repondre(res, 405, { erreur: 'Méthode non permise.' });
    } catch (e) {
      repondre(res, 500, { erreur: 'Sélection : ' + e.message });
    }
    return true;
  }

  // contexte, compositionDe, enregistrer : pour outils/conseil-placement.mjs (le chef des armées achète et pose par les mêmes règles)
  // compositeur, rattacheur : pour outils/composition.mjs (la phase de composition : sceau, IA, installation)
  const rattacheur = (c) => creerRattacheur({ secteurs: lire(FICHIERS.secteurs).secteurs.map(normaliserSecteur), reperes: lire(FICHIERS.reperes).reperes, anneau: c.zones.enceinte, eau: c.zones.eau });
  return { traiter, reglages, reglagesPour, reglerPartie, fichiers: FICHIERS, relComposition, contexte, contexteSiege, compositionDe, enregistrer, compositeur, compositeurs, aPlusieurs, partDe, rattacheur, ciblesAtouts, coutAtouts };
}
