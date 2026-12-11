// La PHASE DE COMPOSITION, avant le tour 1 : chaque camp compose et place son armée en secret (page/selection.html,
// outils/selection-serveur.mjs), la SCELLE, et quand tous les camps ont scellé la partie s'installe d'elle-même
// (outils/installer-partie.mjs --compositions). Tant que la phase est ouverte, la table renvoie vers la sélection.
// Entre le sceau et l'installation : LA RECONNAISSANCE (outils/reconnaissance.mjs) — prises, rapports, redéploiement.
//
// Dans serveur.mjs :
//   import { creerComposition } from './outils/composition.mjs';
//   const composition = creerComposition({ racine: RACINE, lirePartie, selection, estHumain, lancer, atelier: ATELIER, consigneLecons });
//   …dans le gestionnaire HTTP, avant selection.traiter :   if (await composition.traiter(req, res, url)) return;
//   …en tête de suivreLeTour :                              if (composition.suivre()) return;
//
//   GET  /api/composition[?joueur=<siège>]        où en est la phase : ouverte ou non, qui a scellé. AUCUN contenu.
//   POST /api/composition/sceller?joueur=<siège>  le siège qui compose scelle l'armée de son camp : elle ne change plus.
//
// À la main :
//   node outils/composition.mjs ouvrir [--veille] [--force]   ouvre la phase pour une partie neuve (efface les compositions)
//   node outils/composition.mjs etat                          qui a scellé (sans rien montrer des armées)
//   node outils/composition.mjs secours <camp>                tire au hasard une armée valide pour ce camp et la scelle
//   node outils/composition.mjs rouvrir <camp>                lève le sceau d'un camp (tant que la partie n'est pas installée)
//
// Le brouillard : une composition n'est lue ici que pour être vérifiée, scellée ou installée. Aucune route ne la donne
// à l'autre camp, et l'état public de la phase ne dit que « scellée » ou « pas encore ».
// Un camp tenu par l'IA compose lui-même : un lancement dédié (prompts/composition.md), dans un bac fermé où il n'y a
// que son catalogue, sa zone, la carte et les règles ; ce qu'il rend passe par la même vérification que la page.
// Une feuille refusée lui est rendue avec toutes les erreurs, pour qu'elle la corrige (trois tentatives en tout) ;
// après le dernier refus seulement, un tirage au hasard valide prend sa place (« secours »), et le journal le dit.
import { lieutenantsEffectifs } from './sieges.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { prixDe, quantiteDe, coutDe, refusDePose, refusDEmbarquer, refusDAttacher, verifier, surEau, dansZone } from '../page/selection-regles.js';
import { dansPolygone } from '../page/geo.js';
import { creerReconnaissance } from './reconnaissance.mjs';

// Ce qui, dans mise-en-place/v2/, appartient à UNE partie et n'est pas une composition en cours : le fil et la session du
// conseil de placement de chaque camp (outils/conseil-placement.mjs), les armées mises de côté (« recomposer »).
// outils/archiver-partie.mjs les range avec la partie ; « ouvrir » met de côté ce qui en resterait.
export const RESTES_DE_PARTIE = /^(conseil-[\w-]+\.jsonl|conseil-session-[\w-]+\.json|composition-[\w-]+\.ecartee-\d+\.json|reglages-partie\.json)$/;

const hasard = (n) => crypto.randomInt(0, n);
const auSort = (liste) => liste[hasard(liste.length)];

// Des endroits où poser, calculés une fois par camp : une grille de la zone, chaque point dit s'il est sur l'eau,
// dans les murs, et dans quel secteur. C'est ce qu'on donne à l'IA pour qu'elle n'ait pas à calculer des polygones,
// et c'est là que pioche le tirage de secours.
export function pointsDePose(selection, c, pas = 200) {
  const rattacher = selection.rattacheur(c), [x0, y0, x1, y1] = c.zones.emprise, points = [];
  const dedans = (x, y) => !!c.zones.enceinte && dansPolygone(x, y, c.zones.enceinte);
  for (let x = Math.ceil(x0 / pas) * pas; x <= x1; x += pas) for (let y = Math.ceil(y0 / pas) * pas; y <= y1; y += pas) {
    if (!dansZone(c.zones, x, y)) continue;
    const l = rattacher(x, y);
    points.push({ x, y, sol: surEau(c.zones, x, y) ? 'eau' : 'terre', dans_les_murs: dedans(x, y), secteur: l?.secteur?.id || null, lieu: l?.texte || '' });
  }
  return points;
}

// Une armée valide tirée au hasard : les obligatoires à leur place, puis des achats au sort tant qu'il reste des points.
export function tirerAuHasard(selection, camp, siege) {
  const c = selection.contexte(camp), points = pointsDePose(selection, c);
  const defenseur = c.zones.role === 'defenseur';
  const terre = points.filter((p) => p.sol === 'terre'), eau = points.filter((p) => p.sol === 'eau');
  const terreVoulue = defenseur && terre.some((p) => p.dans_les_murs) ? terre.filter((p) => p.dans_les_murs) : terre;
  const unites = c.liste.filter((e) => e.obligatoire).map((e) => ({ id: e.ref.replace(':', '-'), ref: e.ref, quantite: 1, x: e.depart?.x ?? null, y: e.depart?.y ?? null, a_bord_de: null, attache_a: null, joueur: e.joueur || siege }));
  // un obligatoire dont la place de départ est refusée (un dragon donné au large : il ne se pose plus sur l'eau) va à terre
  for (const u of unites) {
    const e = c.entrees.get(u.ref);
    if (!e || e.mode !== 'pion' || u.x == null || !refusDePose(e, u.x, u.y, c.zones)) continue;
    const libres = (e.sol === 'eau' ? eau : terre).filter((p) => !refusDePose(e, p.x, p.y, c.zones));
    if (libres.length) { const p = auSort(libres); u.x = p.x; u.y = p.y; }
  }
  const poids = { troupes: 7, engins: 1, soutiens: 1, bateaux: defenseur ? 0.5 : 2, dragons: defenseur ? 0 : 1.5 };
  const choix = c.liste.filter((e) => e.mode === 'pion' && !e.obligatoire).flatMap((e) => Array(Math.round((poids[e.famille] || 0) * 2)).fill(e));
  let n = 0;
  for (let essai = 0; essai < 600 && choix.length; essai++) {
    const e = auSort(choix), q = e.unite ? quantiteDe(e, e.unite.defaut) : 1;
    const reste = c.budget - coutDe(unites, c.entrees);
    if (reste < 1) break;
    if (prixDe(e, q) > reste + 1e-9 || (e.unique && unites.some((u) => u.ref === e.ref))) continue;
    const liste = e.sol === 'eau' ? eau : e.sol === 'tout' ? terre : terreVoulue;
    if (!liste.length) continue;
    const p = auSort(liste), x = p.x + hasard(121) - 60, y = p.y + hasard(121) - 60;
    const [px, py] = refusDePose(e, x, y, c.zones) ? [p.x, p.y] : [x, y];
    if (refusDePose(e, px, py, c.zones)) continue;
    unites.push({ id: `${camp[0]}2-${e.ref.replace(':', '-')}-${++n}`, ref: e.ref, quantite: q, x: px, y: py, a_bord_de: null, attache_a: null, joueur: e.joueur || siege });
  }
  const { erreurs } = verifier(unites, c);
  if (erreurs.length) throw new Error('tirage de secours invalide : ' + erreurs[0]);
  return unites;
}

export function creerComposition({ racine, lirePartie, selection, estHumain = () => true, lancer = null, atelier = null, consigneLecons = () => '', journal = console.log, rangerBatailles = null, souffleur = null }) {
  const abs = (rel) => path.join(racine, ...rel.split('/'));
  const lireOuNul = (rel) => { try { return JSON.parse(fs.readFileSync(abs(rel), 'utf8')); } catch { return null; } };
  const ecrire = (rel, objet) => { fs.mkdirSync(path.dirname(abs(rel)), { recursive: true }); const tmp = abs(rel) + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(objet, null, 1) + '\n'); fs.renameSync(tmp, abs(rel)); };
  const repondre = (res, code, corps) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(corps)); };

  const ouverte = () => { try { return !!lirePartie().composition?.ouverte; } catch { return false; } };
  const camps = () => [...new Set(Object.values(lirePartie().sieges).map((s) => s.camp))];
  const fichierDe = (camp) => lireOuNul(selection.relComposition(camp));
  const scellee = (camp) => !!fichierDe(camp)?.scellee;
  const enCours = new Map();      // camp → date de départ de l'IA qui compose
  let installation = null;        // { erreur } quand l'installation a échoué : on ne la retente pas en boucle
  // la reconnaissance : elle commence quand toutes les armées sont scellées, et la partie ne s'installe qu'après elle
  const reco = creerReconnaissance({ racine, lirePartie, selection, estHumain, lancer, atelier, journal });

  // L'état PUBLIC de la phase : jamais rien d'une armée.
  function etat(siege = null) {
    const partie = lirePartie(), actif = !!(lireOuNul('lanceur.json') || {}).actif;
    const parCamp = {};
    for (const camp of camps()) {
      const chef = selection.compositeur(camp), humain = chef ? estHumain(partie, chef) : true;
      parCamp[camp] = { compose_par: chef, nom: partie.sieges[chef]?.nom || chef, tenu_par: humain ? 'humain' : 'ia', scellee: scellee(camp), en_cours: enCours.has(camp), attend_le_lanceur: !humain && !scellee(camp) && !actif };
    }
    const s = siege && partie.sieges[siege];
    return { ouverte: !!partie.composition?.ouverte, choix: partie.composition?.choix ? { spectateur: !!partie.composition.choix.spectateur, souffleur: !!souffleur?.actif?.() } : null, camps: parCamp, toutes_scellees: Object.values(parCamp).every((x) => x.scellee),
      installation: installation?.erreur ? { erreur: installation.erreur } : null,
      reconnaissance: reco.etatPublic(),
      moi: s ? { siege, camp: s.camp, compose: selection.compositeurs(s.camp).includes(siege), scellee: scellee(s.camp) || !!fichierDe(s.camp)?.scelles?.[siege],
        // à plusieurs souverains : qui a scellé sa part, dans mon camp seulement
        parts: selection.aPlusieurs(s.camp) ? Object.fromEntries(selection.compositeurs(s.camp).map((x) => [x, { nom: partie.sieges[x]?.nom || x, scellee: scellee(s.camp) || !!fichierDe(s.camp)?.scelles?.[x] }])) : null } : null };
  }

  // Sceller : la composition enregistrée est revérifiée en entier, puis marquée ; elle ne change plus.
  function sceller(camp, siege, marques = {}) {
    // à plusieurs souverains, chacun scelle SA part ; l'armée du camp n'est scellée que quand tous l'ont fait
    const plusieurs = selection.aPlusieurs(camp) && selection.compositeurs(camp).includes(siege);
    const c = plusieurs ? selection.contexteSiege(camp, siege) : selection.contexte(camp), f = fichierDe(camp);
    if (f?.scellee || (plusieurs && f?.scelles?.[siege])) return [409, { erreur: 'Déjà scellée.' }];
    const unites = selection.compositionDe(camp, c, plusieurs ? siege : null).unites;
    const [code, r] = selection.enregistrer(camp, siege, c, unites);
    if (code !== 200) return [code, r];
    if (plusieurs) {
      const g = fichierDe(camp), scelles = { ...(g.scelles || {}), [siege]: new Date().toISOString() };
      const tous = selection.compositeurs(camp).every((x) => scelles[x]);
      ecrire(selection.relComposition(camp), { ...g, scelles, ...(tous ? { scellee: true, scellee_le: new Date().toISOString(), scellee_par: siege, ...marques } : {}) });
      journal(`  composition : ${siege} a scellé sa part de l'armée des ${camp}${tous ? ' — toute l\'armée est scellée' : ''}`);
      return [200, { ok: true, scellee: tous, part_scellee: true }];
    }
    ecrire(selection.relComposition(camp), { ...fichierDe(camp), scellee: true, scellee_le: new Date().toISOString(), scellee_par: siege, ...marques });
    journal(`  composition : les ${camp} ont scellé leur armée (${siege})`);
    return [200, { ok: true, scellee: true }];
  }

  // ------------------------------------------------------------------ le camp tenu par l'IA
  function remplirBac(camp, siege) {
    const c = selection.contexte(camp), bac = path.join(atelier, `bac-${siege}`);      // le MÊME dossier que ses tours : sa session y est reprise (serveur.mjs, lancerPhaseSouverain)
    fs.rmSync(bac, { recursive: true, force: true });
    fs.mkdirSync(bac, { recursive: true });
    const poser = (nom, objet) => fs.writeFileSync(path.join(bac, nom), typeof objet === 'string' ? objet : JSON.stringify(objet, null, 1) + '\n');
    const copier = (rel) => { if (fs.existsSync(abs(rel))) { fs.mkdirSync(path.dirname(path.join(bac, rel)), { recursive: true }); fs.copyFileSync(abs(rel), path.join(bac, rel)); } };
    poser('catalogue.json', { _: "Ce que ton camp peut acheter. `ref` : ce qu'on écrit dans la composition. `mode` : pion (se pose à x, y) · attache (se pose sur une troupe : `attache_a`) · sans-pion (s'achète, ne se pose pas). `sol` : terre · eau · tout. `unite` : quand le prix se compte à la nef, à l'engin, à la charge ou au niveau (`quantite` entre min et max). `prix_unitaire` : en points.",
      camp, role: c.zones.role, budget: c.budget, catalogue: c.liste.filter((e) => !e.reco) });
    poser('zone.json', { _: 'Ta zone de placement. `contour` : des anneaux de points [x, y] en mètres (le premier est le bord, les suivants des trous). Tout ce que tu poses doit être dedans ; un bateau sur l\'eau, une troupe à terre.', role: c.zones.role, bande_m: c.zones.bande_m, emprise: c.zones.emprise, nom: c.zones.zone.nom, description: c.zones.zone.description, contour: c.zones.zone.contour });
    poser('points-de-pose.json', { _: 'Des endroits VALIDES de ta zone, tous les 200 m : prends tes x, y ici (tu peux t\'en écarter de quelques dizaines de mètres). `sol` : terre ou eau. `dans_les_murs` : à l\'intérieur de l\'enceinte. `secteur` : le secteur de ce point — les troupes d’une même bataille se posent dans le MÊME secteur que leur chef. `lieu` : le repère le plus proche.', points: pointsDePose(selection, c) });
    // les atouts : ce que son rôle peut acheter, et ce qu'on peut désigner avant que la partie existe (rien de secret)
    const catA = lireOuNul('donnees/atouts.json');
    if (catA) {
      const RC = catA.regles_communes || {};
      poser('atouts.json', { _: "Les atouts que ton camp peut acheter EN PLUS de l'armée, sur le même budget. `prix` négatif : un handicap, qui te rend des points. `max` : exemplaires au plus (1 si absent). `choix` : ce qu'il faut désigner en l'achetant ; prends les valeurs dans `cibles`. Les règles de chaque atout : regles/atouts.md.",
        plafond_points: RC.plafond_points ?? 30, handicaps_max: RC.handicaps_max ?? 2,
        atouts: catA.atouts.filter((a) => a.camps.includes(c.zones.role)).map((a) => ({ id: a.id, nom: a.nom, famille: a.famille, prix: a.prix, max: a.max, choix: a.choix, regle: a.regle })),
        cibles: selection.ciblesAtouts(camp) });
      copier('regles/atouts.md');
    }
    poser('composition-de-depart.json', { _: 'Ce que ton camp a déjà, et qu\'il doit garder (les obligatoires).', unites: selection.compositionDe(camp, c).unites });
    const roster = lireOuNul('donnees', 'commandants.json')?.[camp] || [];
    poser('commandants-nommes.json', { _: 'Les commandants nommés de ton camp. Organise tes unités en colonnes sous eux. Après installation, nommer explicitement un personnage dans le nom de la colonne l’y affecte ; sinon, le moteur choisit le meilleur accord entre le rôle de la colonne et ses affinités.', commandants: roster.map(({ id, nom, titre, affinites, maniere }) => ({ id, nom, titre, affinites, maniere })) });
    for (const rel of [selection.fichiers.secteurs, selection.fichiers.reperes, selection.fichiers.types, 'donnees/relief-ville.json', 'donnees/fiches-terrain.json', 'regles/livret.md']) copier(rel);
    return { bac, c };
  }
  function lireRendu(bac, camp, siege, c) {
    let corps;
    try { corps = JSON.parse(fs.readFileSync(path.join(bac, 'feuille.json'), 'utf8')); } catch { throw new Error("pas de feuille.json lisible dans le bac"); }
    const recues = (Array.isArray(corps) ? corps : corps.unites)?.filter?.((u) => !c.entrees.get(String(u?.ref))?.reco);
    if (!Array.isArray(recues) || !recues.length) throw new Error('feuille.json ne porte pas de liste « unites »');
    const vus = new Set();
    const unites = recues.map((u, i) => {
      let id = String(u.id || '').replace(/[^\w:-]/g, '').slice(0, 50) || `${camp[0]}2-${String(u.ref).replace(':', '-')}-${i + 1}`;
      while (vus.has(id)) id += 'b';
      vus.add(id);
      return { ...u, id };
    });
    // les obligatoires oubliés reprennent leur place : l'IA n'a pas à les recopier
    for (const o of selection.compositionDe(camp, { ...c, liste: c.liste }).unites) if (c.entrees.get(o.ref)?.obligatoire && !unites.some((u) => u.ref === o.ref)) unites.push(o);
    const achats = (Array.isArray(corps.atouts) ? corps.atouts : []).filter((a) => a && typeof a.atout === 'string').slice(0, 40)
      .map((a) => ({ atout: a.atout, ...(a.quantite != null ? { quantite: Number(a.quantite) } : {}), ...(a.choix && typeof a.choix === 'object' ? { choix: a.choix } : {}) }));
    const calendrier = (Array.isArray(corps.calendrier) ? corps.calendrier : []).slice(0, 8).map((b) => ({
      dans_h: Number(b?.dans_h), but: String(b?.but || '').trim().slice(0, 240), actions: String(b?.actions || '').trim().slice(0, 500),
      si: String(b?.si || '').trim().slice(0, 300), repli: String(b?.repli || '').trim().slice(0, 300),
    })).filter((b) => Number.isInteger(b.dans_h) && b.dans_h >= 0 && b.dans_h <= 42 && b.dans_h % 6 === 0 && b.but && b.actions)
      .sort((a, b) => a.dans_h - b.dans_h).filter((b, i, a) => i === 0 || b.dans_h !== a[i - 1].dans_h);
    if (calendrier.length < 4 || calendrier.slice(0, 4).some((b, i) => b.dans_h !== i * 6)) {
      throw new Error('calendrier : rends au moins quatre blocs complets et successifs aux heures H+0, H+6, H+12 et H+18');
    }
    return { unites, achats, note: typeof corps.plan === 'string' ? corps.plan.slice(0, 2400) : '', calendrier, batailles: Array.isArray(corps.batailles) ? corps.batailles.slice(0, 12) : null };
  }
  // Les fautes unité par unité, avec l'`id` que l'IA a donné : le validateur nomme le type, pas l'unité, et deux
  // troupes du même type ne se distinguent pas dans ses messages.
  function fautesParUnite(recues, c) {
    const parId = new Map(recues.map((u) => [String(u.id), u])), lignes = [];
    const unites = recues.map((u) => ({ ...u, x: u.x == null ? null : Number(u.x), y: u.y == null ? null : Number(u.y), quantite: c.entrees.get(String(u.ref)) ? quantiteDe(c.entrees.get(String(u.ref)), u.quantite) : 1 }));
    for (const u of unites) {
      const e = c.entrees.get(String(u.ref));
      if (!e) { lignes.push(`${u.id} : « ${u.ref} » n'est pas dans ton catalogue.`); continue; }
      if (e.mode === 'sans-pion') continue;
      let r = null;
      if (e.mode === 'attache') { const h = parId.get(String(u.attache_a)); r = h ? refusDAttacher(e, h, unites, c.entrees, u.id) : `attache_a « ${u.attache_a ?? ''} » ne désigne aucune de tes troupes.`; }
      else if (u.a_bord_de) { const n = unites.find((x) => String(x.id) === String(u.a_bord_de)); r = n ? refusDEmbarquer(e, u.quantite, n, unites, c.entrees, u.id) : `a_bord_de « ${u.a_bord_de} » ne désigne aucune de tes nefs.`; }
      else if (!Number.isFinite(u.x) || !Number.isFinite(u.y)) r = 'il lui faut x et y (ou a_bord_de).';
      else r = refusDePose(e, u.x, u.y, c.zones);
      if (r) lignes.push(`${u.id} (${u.ref}${Number.isFinite(u.x) ? `, x ${u.x}, y ${u.y}` : ''}) : ${r}`);
    }
    return lignes;
  }
  // L'IA compose ; si sa feuille est refusée, on la lui rend avec TOUTES les erreurs et elle corrige, TENTATIVES fois
  // au plus. Le tirage au hasard ne vient qu'en dernier recours. Le journal du serveur ne dit que des comptes (il est
  // sous les yeux du joueur d'en face) ; le détail ne va qu'à l'IA, dans son bac.
  const TENTATIVES = 3;
  async function composerIA(camp, siege) {
    const lanceur = lireOuNul('lanceur.json') || {};
    const reglesBatailles = lireOuNul('echelles', 'ville.json')?.commandants || {};
    let raison = '', bac = null, c = null, retour = '';
    try { ({ bac, c } = remplirBac(camp, siege)); } catch (e) { raison = e.message.slice(0, 400); }
    const base = c ? fs.readFileSync(abs('prompts/composition.md'), 'utf8')
      .replaceAll('{{camp}}', camp).replaceAll('{{joueur}}', siege).replaceAll('{{role}}', c.zones.role === 'defenseur' ? 'défenseur' : 'attaquant').replaceAll('{{budget}}', String(c.budget)).replaceAll('{{plafond_atouts}}', String(lireOuNul('donnees/atouts.json')?.regles_communes?.plafond_points ?? 30)).replaceAll('{{batailles_gratuites}}', String(reglesBatailles.batailles_gratuites ?? 2)).replaceAll('{{batailles_max}}', String(reglesBatailles.batailles_max ?? 5))
      + consigneLecons(siege) : '';
    for (let n = 1; c && n <= TENTATIVES; n++) {
      let brut = '';
      try {
        journal(`  composition : ${siege} compose l'armée des ${camp} dans ${bac}${n > 1 ? ` (tentative ${n} sur ${TENTATIVES}, après refus)` : ''}`);
        await lancer(lanceur.ia, base + retour, bac, { projet: racine.replaceAll('\\', '/'), bac: bac.replaceAll('\\', '/') });
        try { brut = fs.readFileSync(path.join(bac, 'feuille.json'), 'utf8'); } catch { brut = ''; }
        const { unites, achats, note, calendrier, batailles } = lireRendu(bac, camp, siege, c);
        let [code, r] = selection.enregistrer(camp, siege, c, unites, { achats }), lesErreurs = code === 200 ? [] : r.erreurs || [r.erreur];
        if (code !== 200 && achats.length) {
          // les atouts refusés : l'armée sans eux dit ses propres fautes (un atout faux masque celles des unités)
          const [codeSans, rSans] = selection.enregistrer(camp, siege, c, unites, { achats: [] });
          if (codeSans !== 200) lesErreurs = [...lesErreurs, ...(rSans.erreurs || [rSans.erreur])];
          // à la dernière tentative, des atouts mal comptés ne coûtent pas l'armée : on les écarte et on garde les unités
          if (codeSans === 200 && n === TENTATIVES) { journal(`  composition : atouts de ${siege} écartés (refusés par la vérification)`); [code, r] = [codeSans, rSans]; }
        }
        if (code !== 200) {
          const erreurs = [...new Set([...lesErreurs, ...fautesParUnite(unites, c)])].filter(Boolean);
          const e = new Error(`composition refusée : ${erreurs.slice(0, 4).join(' ; ')}`); e.erreurs = erreurs; throw e;
        }
        // LES BATAILLES SE RANGENT À LA COMPOSITION : l'IA les donne dans sa feuille (« batailles »), vérifiées comme
        // celles d'un humain (outils/batailles-serveur.mjs). Absentes ou fausses, la feuille lui est rendue ; à la
        // dernière tentative seulement, l'armée est gardée sans elles et l'installation les range d'office.
        if (rangerBatailles) {
          const rb = batailles?.length ? rangerBatailles(camp, siege, batailles) : { erreur: "ta feuille ne place pas tes unités en colonnes : ajoute le champ technique « batailles » (voir « Les colonnes de commandants » dans tes consignes)" };
          const fautes = rb.erreur ? [`colonnes : ${rb.erreur}${rb.limite ? ` (tu peux former ${rb.limite} colonnes au plus)` : ''}`]
            : rb.troupes && rb.hors > 4 ? [`colonnes : ${rb.hors} de tes ${rb.troupes} troupes ne sont sous aucun commandant — range-les, tu ne commandes en personne que quelques pions`]
            : rb.detachees?.length ? [...rb.detachees.map((x) => `colonnes : ${x}`), "colonnes : une troupe hors du secteur de la troupe où se tient son commandant commence DÉTACHÉE (ses ordres n'arrivent que par messager) — pose-la dans le secteur du commandant (voir le champ `secteur` de `points-de-pose.json` ou le lieu rendu), ou range-la dans une autre colonne"] : [];
          if (fautes.length && n < TENTATIVES) { const e = new Error(`composition refusée : ${fautes[0]}`); e.erreurs = fautes; throw e; }
          if (fautes.length) { rangerBatailles(camp, siege, []); journal(`  composition : colonnes de ${siege} non rangées par l'IA — l'installation les rangera d'office`); }
          else journal(`  composition : ${siege} a rangé ${rb.batailles} colonne(s) sur ${rb.limite} possibles, ${rb.hors} troupe(s) hors colonne`);
        }
        const [code2, r2] = sceller(camp, siege, { par_ia: true, plan_ia: note || undefined, calendrier_ia: calendrier, ...(n > 1 ? { tentatives_ia: n } : {}) });
        if (code2 !== 200) throw new Error(r2.erreur);
        if (n > 1) journal(`  composition : l'armée des ${camp} est valide à la tentative ${n}`);
        return;
      } catch (e) {
        raison = e.message.slice(0, 400);
        const erreurs = e.erreurs || [e.message];
        journal(`  composition : tentative ${n} de ${siege} refusée (${erreurs.length} erreur(s))${n < TENTATIVES ? ' — on la lui rend à corriger' : ''}`);
        // la feuille refusée reste dans le bac, sous un autre nom : une feuille.json périmée ne sera pas relue
        try { if (brut) fs.writeFileSync(path.join(bac, `feuille-refusee-${n}.json`), brut); fs.rmSync(path.join(bac, 'feuille.json'), { force: true }); } catch { /* le bac a disparu : la relance le dira */ }
        retour = `\n\n---\nTENTATIVE ${n + 1} SUR ${TENTATIVES}. Ta feuille précédente a été REFUSÉE par la vérification`
          + (brut ? ` (elle est gardée dans \`feuille-refusee-${n}.json\`, et recopiée plus bas)` : '') + `. Voici TOUTES les erreurs :\n- ${erreurs.join('\n- ')}\n\n`
          + "Corrige chacune d'elles, refais l'addition des prix (unités et atouts), vérifie chaque x, y contre `points-de-pose.json`, puis écris de nouveau `feuille.json` EN ENTIER."
          + (n + 1 === TENTATIVES ? ' C\'est ta dernière chance : après, une armée tirée au hasard prendra ta place.' : '')
          + (brut ? `\n\nTa feuille refusée, telle que tu l'as rendue :\n${brut.slice(0, 40000)}\n` : '\n');
      }
    }
    journal(`  composition : l'IA de ${siege} n'a pas rendu d'armée valide en ${TENTATIVES} tentatives — tirage de secours, en dernier recours`);
    secours(camp, siege, raison);
  }
  function secours(camp, siege, raison = '') {
    const c = selection.contexte(camp);
    const [code, r] = selection.enregistrer(camp, siege, c, tirerAuHasard(selection, camp, siege));
    if (code !== 200) throw new Error('secours refusé : ' + r.erreur);
    const [code2, r2] = sceller(camp, siege, { par_secours: true, raison_du_secours: raison || undefined });
    if (code2 !== 200) throw new Error(r2.erreur);
  }

  // ------------------------------------------------------------------ l'installation
  function installer() {
    const partie = lirePartie();
    const args = [abs('outils/installer-partie.mjs'), '--tout', '--compositions', ...(partie.composition?.veille ? ['--veille'] : [])];
    journal('  composition : toutes les armées sont scellées — installation de la partie');
    const r = spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8', windowsHide: true });
    if (r.status !== 0) { installation = { erreur: (r.stderr || r.stdout || 'échec').trim().slice(-600) }; journal(`  composition : installation ÉCHOUÉE : ${installation.erreur}`); return false; }
    installation = null;
    journal(r.stdout.trim().split('\n').slice(-1)[0]);
    // Le souffleur reçoit la main avant le premier tour. La reprise repartira
    // ensuite avec une pause après chaque tour.
    if (souffleur?.actif?.()) {
      const l = lireOuNul('lanceur.json') || {};
      ecrire('lanceur.json', { ...l, actif: false });
    }
    return true;
  }

  // Appelé par le serveur à chaque passage de suivi. Rend true tant que la phase est ouverte (rien d'autre ne se joue).
  function suivre() {
    if (!ouverte()) return false;
    const partie = lirePartie(), actif = !!(lireOuNul('lanceur.json') || {}).actif;
    if (souffleur?.actif?.() && souffleur.phaseAutorisee() !== souffleur.phaseCourante()) return true;
    // « mise-en-place/v2/recomposer-<camp> » : l'armée scellée d'un camp tenu par l'IA est mise de côté (sans être lue)
    // et l'IA en compose une autre. Jamais pour un camp composé par un humain.
    for (const camp of camps()) {
      const temoin = abs(`mise-en-place/v2/recomposer-${camp}`);
      if (!fs.existsSync(temoin) || enCours.has(camp)) continue;
      const chef = selection.compositeur(camp), rel = abs(selection.relComposition(camp));
      if (chef && !estHumain(partie, chef) && actif && lancer && atelier) {
        if (fs.existsSync(rel)) fs.renameSync(rel, rel.replace(/\.json$/, `.ecartee-${Date.now()}.json`));
        journal(`  composition : l'armée des ${camp} est à refaire (demande : recomposer-${camp})`);
        fs.rmSync(temoin, { force: true });
      }
    }
    for (const camp of camps()) {
      if (scellee(camp) || enCours.has(camp)) continue;
      const chef = selection.compositeur(camp);
      if (!chef || estHumain(partie, chef) || !actif || !lancer || !atelier) continue;
      enCours.set(camp, new Date().toISOString());
      composerIA(camp, chef).catch((e) => journal(`  composition : ${camp} : ${e.message}`)).finally(() => { enCours.delete(camp); try { suivre(); } catch (e) { journal(e.message); } });
    }
    // un sceau levé efface la reconnaissance : elle repartira de zéro quand tout sera scellé de nouveau
    if (!camps().every(scellee)) reco.effacer();
    else if (souffleur?.actif?.() && souffleur.phaseAutorisee() !== souffleur.phaseCourante()) return true;
    else if (reco.suivre(() => suivre()) && !installation?.erreur) {
      if (souffleur?.actif?.() && souffleur.phaseAutorisee() !== souffleur.phaseCourante()) return true;
      installer();
    }
    return ouverte();
  }

  async function traiter(req, res, url) {
    if (url.pathname.startsWith('/api/reconnaissance')) {
      if (!ouverte()) { repondre(res, 409, { erreur: 'La partie est commencée.' }); return true; }
      return reco.traiter(req, res, url, () => { try { suivre(); } catch (e) { journal(e.message); } });
    }
    if (url.pathname !== '/api/composition' && url.pathname !== '/api/composition/sceller') return false;
    try {
      const siege = (url.searchParams.get('joueur') || '').toLowerCase(), partie = lirePartie();
      if (url.pathname === '/api/composition') {
        if (req.method !== 'GET') { repondre(res, 405, { erreur: 'Méthode non permise.' }); return true; }
        repondre(res, 200, etat(siege));
        return true;
      }
      if (req.method !== 'POST') { repondre(res, 405, { erreur: 'Méthode non permise.' }); return true; }
      const s = partie.sieges[siege];
      if (!s) { repondre(res, 400, { erreur: 'Siège inconnu.' }); return true; }
      if (!ouverte()) { repondre(res, 409, { erreur: 'La composition est close : la partie est commencée.' }); return true; }
      if (!selection.compositeurs(s.camp).includes(siege)) { repondre(res, 403, { erreur: `C'est ${partie.sieges[selection.compositeur(s.camp)]?.nom} qui compose et scelle l'armée de votre camp.` }); return true; }
      const [code, r] = sceller(s.camp, siege);
      if (code === 200) { installation = null; try { suivre(); } catch (e) { journal(e.message); } }
      repondre(res, code, code === 200 ? { ...r, ...etat(siege) } : r);
    } catch (e) { repondre(res, 500, { erreur: 'Composition : ' + e.message }); }
    return true;
  }

  return { ouverte, etat, traiter, suivre, sceller, secours, scellee, composerIA, reconnaissance: reco };
}

// ---------------------------------------------------------------------- à la main
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const rel = (...p) => path.join(RACINE, ...p);
  const lireJson = (...p) => JSON.parse(fs.readFileSync(rel(...p), 'utf8'));
  const lirePartie = () => lireJson('partie.json');
  const { creerSelection } = await import('./selection-serveur.mjs');
  const selection = creerSelection({ racine: RACINE, sieges: () => lirePartie().sieges, lieutenants: () => lieutenantsEffectifs(lirePartie(), lireJson('echelles', 'ville.json')) });
  const composition = creerComposition({ racine: RACINE, lirePartie, selection, estHumain: (partie, s) => partie.mode !== 'ia' || partie.sieges[s].tenu_par !== 'ia' });
  const [commande, camp] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const drapeau = (n) => process.argv.includes('--' + n);
  const fin = (m) => { console.error(m); process.exit(1); };
  const campsConnus = [...new Set(Object.values(lirePartie().sieges).map((s) => s.camp))];
  if (commande === 'ouvrir') {
    if (fs.existsSync(rel('etat', 'verite.json')) && !drapeau('force')) fin("etat/verite.json existe : une partie est installée. Archivez-la d'abord (outils/archiver-partie.mjs), ou ajoutez --force.");
    for (const c of campsConnus) fs.rmSync(rel(...selection.relComposition(c).split('/')), { force: true });
    fs.rmSync(rel('mise-en-place', 'v2', 'reconnaissance.json'), { force: true });
    // les restes de la partie d'avant (fils et sessions du conseil de placement, armées écartées), s'ils n'ont pas été
    // rangés par outils/archiver-partie.mjs : mis de côté dans archives/, sans être lus ni détruits
    const v2 = rel('mise-en-place', 'v2'), restes = fs.existsSync(v2) ? fs.readdirSync(v2).filter((f) => RESTES_DE_PARTIE.test(f)) : [];
    if (restes.length) {
      const d = new Date(), deux = (n) => String(n).padStart(2, '0');
      const vers = rel('archives', `restes-placement-${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}-${deux(d.getHours())}h${deux(d.getMinutes())}${deux(d.getSeconds())}`);
      fs.mkdirSync(vers, { recursive: true });
      for (const f of restes) fs.renameSync(path.join(v2, f), path.join(vers, f));
      console.log(`${restes.length} reste(s) de la partie d'avant (conseil de placement, armées écartées) mis de côté dans ${path.relative(RACINE, vers)}.`);
    }
    const partie = lirePartie();
    partie.composition = { ouverte: true, veille: drapeau('veille'), depuis: new Date().toISOString() };
    for (const e of Object.values(partie.echelles || {})) delete e.fin;
    if (partie.echelles?.ville) Object.assign(partie.echelles.ville, { tour: 1, phase: 'composition', moment: 'Avant la partie : chaque camp compose son armée' });
    delete partie.auto;
    fs.writeFileSync(rel('partie.json'), JSON.stringify(partie, null, 2) + '\n');
    console.log(`Composition ouverte${drapeau('veille') ? " (la partie commencera à la veille de l'assaut)" : ''}. Chaque camp compose sur /page/selection.html?joueur=<siège>.`);
  } else if (commande === 'etat') {
    const e = composition.etat();
    console.log(`Composition ${e.ouverte ? 'OUVERTE' : 'close'}.`);
    for (const [c, x] of Object.entries(e.camps)) console.log(`  ${c.padEnd(6)} compose : ${x.nom} (${x.tenu_par}) — ${x.scellee ? 'SCELLÉE' : 'pas encore scellée'}`);
  } else if (commande === 'secours') {
    if (!campsConnus.includes(camp)) fin(`Camp inconnu. Camps : ${campsConnus.join(', ')}.`);
    composition.secours(camp, selection.compositeur(camp), 'demandé à la main');
    console.log(`Armée des ${camp} tirée au hasard et scellée (non affichée).`);
  } else if (commande === 'rouvrir') {
    if (!campsConnus.includes(camp)) fin(`Camp inconnu. Camps : ${campsConnus.join(', ')}.`);
    if (!composition.ouverte()) fin('La composition est close : la partie est installée.');
    const f = selection.relComposition(camp), o = JSON.parse(fs.readFileSync(rel(...f.split('/')), 'utf8'));
    for (const k of ['scellee', 'scellee_le', 'scellee_par', 'par_ia', 'par_secours', 'raison_du_secours', 'reco_prete', 'consignes_prises']) delete o[k];
    fs.rmSync(rel('mise-en-place', 'v2', 'reconnaissance.json'), { force: true });
    fs.writeFileSync(rel(...f.split('/')), JSON.stringify(o, null, 1) + '\n');
    console.log(`Sceau des ${camp} levé.`);
  } else fin('Usage : node outils/composition.mjs ouvrir [--veille] [--force] | etat | secours <camp> | rouvrir <camp>');
}
