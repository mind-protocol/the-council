// LA RECONNAISSANCE, entre le sceau des armées et le premier tour (livret, chapitre 13).
//
// Chaque camp a posé pendant la composition ses éclaireurs et ses piquets (sur la carte), ses espions et ses chasseurs
// d'espions (sur un sujet). Quand les deux armées sont scellées, tout se résout ici, SANS ARBITRE :
//
//   1. « pieces »         un camp tenu par l'IA pose ses pièces (un lancement court : prompts/reconnaissance.md)
//   2. « prises »         qui a pris quoi. Chaque camp décide de ses prises : tuer, ou retourner avec un faux rapport
//   3. « redeploiement »  chaque camp lit son rapport et déplace au plus un tiers de ses pions, puis se dit prêt
//   4. « close »          la partie s'installe (outils/installer-partie.mjs lit les rapports et en fait des observations)
//
//   GET  /api/reconnaissance?joueur=<siège>             où en est l'étape, et ce qui regarde CE camp (prises, rapport)
//   POST /api/reconnaissance/prises?joueur=<siège>      { decisions: { <id de prise>: { sort: 'tuer' | 'retourner', … } } }
//   PUT  /api/reconnaissance/redeployer?joueur=<siège>  { positions: [{ id, x, y }] }
//   POST /api/reconnaissance/pret?joueur=<siège>        le camp a fini son redéploiement
//
// Le brouillard : l'état (mise-en-place/v2/reconnaissance.json) porte les deux camps, il est SECRET et ne sort que par
// morceaux, chacun pour son camp. Le rapport d'une pièce retournée est rendu exactement comme un vrai.
import fs from 'node:fs';
import path from 'node:path';
import { refusDePose, detailDe } from '../page/selection-regles.js';
import { RECO, SUJETS, sujetDe, voit, prend, deplacementsPermis } from '../page/reconnaissance-regles.js';

export const REL_ETAT = 'mise-en-place/v2/reconnaissance.json';
const GENRE = { bateaux: 'navires', dragons: 'dragon', engins: 'engin' };
const sansSecret = (o) => (Array.isArray(o) ? o.map(sansSecret) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('_') && k !== 'pion').map(([k, v]) => [k, sansSecret(v)])) : o);

export function creerReconnaissance({ racine, lirePartie, selection, estHumain = () => true, lancer = null, atelier = null, journal = console.log }) {
  const abs = (rel) => path.join(racine, ...rel.split('/'));
  const lireOuNul = (rel) => { try { return JSON.parse(fs.readFileSync(abs(rel), 'utf8')); } catch { return null; } };
  const ecrire = (rel, objet) => { fs.mkdirSync(path.dirname(abs(rel)), { recursive: true }); const tmp = abs(rel) + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(objet, null, 1) + '\n'); fs.renameSync(tmp, abs(rel)); };
  const repondre = (res, code, corps) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(corps)); };
  const corpsDe = (req) => new Promise((ok, ko) => {
    let s = '';
    req.on('data', (d) => { s += d; if (s.length > 200000) { ko(new Error('Corps trop long.')); req.destroy(); } });
    req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { ko(new Error('JSON illisible.')); } });
    req.on('error', ko);
  });
  const camps = () => [...new Set(Object.values(lirePartie().sieges).map((s) => s.camp))];
  const autre = (camp) => camps().find((c) => c !== camp);
  const lireEtat = () => lireOuNul(REL_ETAT);
  const ecrireEtat = (st) => ecrire(REL_ETAT, st);
  const enCours = new Map();      // camp → ce que son IA est en train de faire

  // Un camp, sa composition scellée et de quoi la lire.
  function camp_(camp) {
    const c = selection.contexte(camp), f = lireOuNul(selection.relComposition(camp)) || { unites: [] };
    const E = (u) => c.entrees.get(u.ref);
    const de = (genre) => f.unites.filter((u) => E(u)?.reco === genre && (genre === 'eclaireur' || genre === 'piquet' ? u.x != null : true));
    return { camp, c, f, E, enceinte: c.zones.enceinte, rattacher: selection.rattacheur(c),
      eclaireurs: de('eclaireur'), piquets: de('piquet'), espions: de('espion'), chasseurs: de('chasseur'),
      // ce qu'un éclaireur peut voir : ce qui est posé sur la carte (ni à bord, ni attaché, ni pièce de reconnaissance)
      visibles: f.unites.filter((u) => u.x != null && E(u) && !E(u).reco) };
  }
  const fiche = (K, u) => { const e = K.E(u); return { pion: u.id, ref: u.ref, type: u.type, genre: GENRE[e.famille] || 'troupe', nom: e.nom, detail: detailDe(e, u.quantite), x: u.x, y: u.y, secteur: u.secteur || null, lieu: u.lieu || '' }; };
  const vuPar = (ecl, K) => K.visibles.filter((u) => voit(ecl, { x: u.x, y: u.y, discret: !!K.E(u).discret }, K.enceinte)).map((u) => fiche(K, u));
  // Ce qu'un camp a acheté sur un sujet : une ligne par type, comptée. Les troupes à bord et les engins attachés comptent.
  function reponse(K, idSujet) {
    const s = sujetDe(idSujet), parRef = new Map();
    for (const u of K.f.unites) { const e = K.E(u); if (!e || !s?.de(e)) continue; const l = parRef.get(u.ref) || { ref: u.ref, nom: e.nom, nombre: 0, _unites: [] }; l.nombre++; l._unites.push(detailDe(e, u.quantite)); parRef.set(u.ref, l); }
    return [...parRef.values()].map((l) => ({ ref: l.ref, nom: l.nom, nombre: l.nombre, detail: detailDeLigne(l._unites) }));
  }
  // « 200 hommes chacun » quand toutes les unités se valent, sinon le détail de chacune
  function detailDeLigne(details) { const d = details.filter(Boolean); if (!d.length) return ''; return d.every((x) => x === d[0]) ? (d.length > 1 ? `${d[0]} chacun` : d[0]) : d.join(' + '); }
  const texteReponse = (lignes) => (lignes.length ? lignes.map((l) => `${l.nombre} × ${l.nom}${l.detail ? ` (${l.detail})` : ''}`).join(' ; ') : 'Rien de tel dans leur armée.');

  // ------------------------------------------------------------------ les prises
  function calculerPrises() {
    const parCamp = {};
    for (const camp of camps()) {
      const moi = camp_(camp), eux = camp_(autre(camp)), prises = [];
      for (const e of eux.eclaireurs) {
        const p = moi.piquets.filter((q) => prend(q, e, moi.enceinte)).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
        if (p) prises.push({ id: `prise-${prises.length + 1}`, genre: 'eclaireur', _piece: e.id, x: e.x, y: e.y, lieu: moi.rattacher(e.x, e.y)?.texte || '', par: p.id, par_lieu: p.lieu || '', en_vue: vuPar(e, moi), decision: null });
      }
      for (const s of eux.espions) {
        const ch = moi.chasseurs.find((q) => q.sujet === s.sujet);
        if (ch) prises.push({ id: `prise-${prises.length + 1}`, genre: 'espion', _piece: s.id, sujet: s.sujet, sujet_nom: sujetDe(s.sujet)?.nom || s.sujet, par: ch.id, vrai: reponse(moi, s.sujet), decision: null });
      }
      parCamp[camp] = prises;
    }
    return parCamp;
  }

  // Les fausses troupes d'un éclaireur retourné : posées près du piquet, là où une vraie troupe pourrait se tenir et où
  // l'éclaireur aurait pu la voir. Leur identifiant ressemble à ceux du camp.
  function poserFausses(K, prise, demandes) {
    const piquet = K.f.unites.find((u) => u.id === prise.par) || { x: prise.x, y: prise.y }, sorties = [];
    const libres = [];
    for (const r of [140, 280, 420, 560]) for (let a = 0; a < 8; a++) libres.push({ x: Math.round(piquet.x + r * Math.cos((a * Math.PI) / 4 + r)), y: Math.round(piquet.y + r * Math.sin((a * Math.PI) / 4 + r)) });
    for (const d of demandes.slice(0, RECO.fausses_troupes_max)) {
      const e = K.c.entrees.get(String(d.ref));
      if (!e || e.mode !== 'pion' || e.reco || e.famille === 'dragons') continue;
      const voulu = Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.y)) ? [{ x: Math.round(Number(d.x)), y: Math.round(Number(d.y)) }] : [];
      const ou = [...voulu, ...libres].find((p) => !refusDePose(e, p.x, p.y, K.c.zones) && voit({ x: prise.x, y: prise.y }, { x: p.x, y: p.y, discret: false }, K.enceinte) && !sorties.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 100));
      if (!ou) continue;
      const modele = K.f.unites.filter((u) => u.ref === e.ref).map((u) => u.id).pop();
      // le numéro suivant de ce type, sans jamais reprendre l'identifiant d'un vrai pion
      const pris = new Set([...K.f.unites.map((u) => u.id), ...sorties.map((s) => s.pion)]);
      let n = K.f.unites.filter((u) => u.ref === e.ref).length + 1, id;
      do { id = modele && /\d+$/.test(modele) ? modele.replace(/\d+$/, String(n)) : `${K.camp[0]}2-${e.ref}-${n}`; n++; } while (pris.has(id));
      const l = K.rattacher(ou.x, ou.y), q = e.unite?.defaut;
      sorties.push({ pion: id, _faux: true, ref: e.ref, type: e.ref, genre: GENRE[e.famille] || 'troupe', nom: e.nom, detail: detailDe(e, q), x: ou.x, y: ou.y, secteur: l?.secteur?.id || null, lieu: l?.texte || '' });
    }
    return sorties;
  }

  // Une décision telle que la page (ou l'IA) la donne → telle qu'on la garde. Lève une erreur en clair si elle ne tient pas.
  function validerDecision(K, prise, d, dejaRetourne) {
    if (!d || d.sort === 'tuer') return { sort: 'tuer' };
    if (d.sort !== 'retourner') throw new Error('Décision illisible : tuer ou retourner.');
    if (dejaRetourne.has(prise.par)) throw new Error(prise.genre === 'eclaireur' ? 'Ce piquet a déjà retourné un éclaireur : les autres sont tués.' : 'Ce chasseur a déjà retourné un espion : les autres sont tués.');
    dejaRetourne.add(prise.par);
    if (prise.genre === 'eclaireur') {
      const montre = (Array.isArray(d.montre) ? d.montre : []).map(String).filter((id) => prise.en_vue.some((v) => v.pion === id));
      return { sort: 'retourner', montre, fausses: poserFausses(K, prise, Array.isArray(d.fausses) ? d.fausses : []) };
    }
    const s = sujetDe(prise.sujet);
    const faux = (Array.isArray(d.faux) ? d.faux : []).map((l) => ({ e: K.c.entrees.get(String(l.ref)), n: Math.max(0, Math.min(9, Math.round(Number(l.nombre) || 0))) })).filter((l) => l.e && s.de(l.e) && l.n > 0)
      .map((l) => { const n = l.e.unique ? 1 : l.n; return { ref: l.e.ref, nom: l.e.nom, nombre: n, detail: detailDeLigne(Array(n).fill(detailDe(l.e, l.e.unite?.defaut))) }; });
    return { sort: 'retourner', faux };
  }

  // Les consignes qu'un camp tenu par l'IA a laissées pour ses prises (prompts/reconnaissance.md) → des décisions.
  function deciderPourIA(K, prises, consignes = {}) {
    const deja = new Set();
    for (const p of prises) {
      const c = p.genre === 'eclaireur' ? consignes.eclaireur : consignes.espion;
      let d = { sort: 'tuer' };
      if (!deja.has(p.par)) {
        if (p.genre === 'eclaireur' && c === 'rien-vu') d = { sort: 'retourner' };
        if (p.genre === 'eclaireur' && c === 'fausses-troupes') { const t = [...K.c.entrees.values()].find((e) => e.mode === 'pion' && e.famille === 'troupes' && !e.reco && K.f.unites.some((u) => u.ref === e.ref)) || [...K.c.entrees.values()].find((e) => e.mode === 'pion' && e.famille === 'troupes'); d = { sort: 'retourner', fausses: t ? [{ ref: t.ref }, { ref: t.ref }] : [] }; }
        // mentir à un espion : lui dire l'inverse de la vérité
        if (p.genre === 'espion' && (c === 'rien' || c === 'fausse-reponse')) { const t = [...K.c.entrees.values()].find((e) => sujetDe(p.sujet).de(e)); d = { sort: 'retourner', faux: c === 'fausse-reponse' && !p.vrai.length && t ? [{ ref: t.ref, nombre: 2 }] : [] }; }
      }
      p.decision = validerDecision(K, p, d, deja);
    }
  }

  // ------------------------------------------------------------------ les rapports
  function calculerRapports(st) {
    for (const camp of camps()) {
      const moi = camp_(camp), eux = camp_(autre(camp)), prisesAdverses = st.camps[autre(camp)].prises;
      const sort = (id) => prisesAdverses.find((p) => p._piece === id)?.decision || null;
      const eclaireurs = moi.eclaireurs.map((e, i) => {
        const d = sort(e.id), base = { id: e.id, nom: `Éclaireurs ${i + 1}`, x: e.x, y: e.y, lieu: e.lieu || '' };
        if (d?.sort === 'tuer') return { ...base, rentre: false, vus: [] };
        if (d?.sort === 'retourner') { const p = prisesAdverses.find((q) => q._piece === e.id); return { ...base, rentre: true, _retourne: true, vus: [...p.en_vue.filter((v) => d.montre.includes(v.pion)), ...d.fausses] }; }
        return { ...base, rentre: true, vus: vuPar(e, eux) };
      });
      const espions = moi.espions.map((s, i) => {
        const d = sort(s.id), base = { id: s.id, nom: `Espion ${i + 1}`, sujet: s.sujet, sujet_nom: sujetDe(s.sujet)?.nom || s.sujet, question: sujetDe(s.sujet)?.question || '' };
        if (d?.sort === 'tuer') return { ...base, rentre: false, lignes: [], texte: '' };
        const lignes = d?.sort === 'retourner' ? d.faux : reponse(eux, s.sujet);
        return { ...base, rentre: true, ...(d ? { _retourne: true } : {}), lignes, texte: texteReponse(lignes) };
      });
      st.camps[camp].rapport = { eclaireurs, espions };
      st.camps[camp].redeploiement = { max: deplacementsPermis(moi.f.unites, moi.c.entrees), origine: Object.fromEntries(moi.f.unites.filter((u) => u.x != null && !moi.E(u)?.reco).map((u) => [u.id, [u.x, u.y]])), deplaces: [], pret: false };
    }
  }

  // ------------------------------------------------------------------ le redéploiement
  // positions : [{ id, x, y }]. Tout est vérifié contre les positions d'origine : on peut revenir sur un déplacement.
  function redeployer(st, camp, positions) {
    const K = camp_(camp), R = st.camps[camp].redeploiement;
    if (R.pret) return [409, { erreur: 'Votre redéploiement est clos.' }];
    if (!Array.isArray(positions)) return [400, { erreur: 'Positions illisibles.' }];
    const voulu = new Map();
    for (const p of positions) {
      const o = R.origine[String(p.id)], x = Math.round(Number(p.x)), y = Math.round(Number(p.y));
      if (!o || !Number.isFinite(x) || !Number.isFinite(y)) continue;
      if (x !== o[0] || y !== o[1]) voulu.set(String(p.id), [x, y]);
    }
    if (voulu.size > R.max) return [422, { erreur: `Vous ne pouvez déplacer que ${R.max} pions (un tiers de l'armée) ; vous en demandez ${voulu.size}.` }];
    for (const [id, [x, y]] of voulu) {
      const u = K.f.unites.find((v) => v.id === id), r = refusDePose(K.E(u), x, y, K.c.zones);
      if (r) return [422, { erreur: `${u.nom} : ${r}` }];
    }
    for (const u of K.f.unites) {
      const o = R.origine[u.id]; if (!o) continue;
      const [x, y] = voulu.get(u.id) || o, l = K.rattacher(x, y);
      Object.assign(u, { x, y, secteur: l?.secteur?.id, lieu: l?.texte });
    }
    ecrire(selection.relComposition(camp), { ...K.f, redeployee_le: new Date().toISOString() });
    R.deplaces = [...voulu.keys()];
    ecrireEtat(st);
    return [200, { ok: true, deplaces: R.deplaces, max: R.max }];
  }

  // ------------------------------------------------------------------ le camp tenu par l'IA
  const lanceurActif = () => !!(lireOuNul('lanceur.json') || {}).actif;
  const iaPossible = () => !!lancer && !!atelier && lanceurActif();
  function ouvrirBac(nom, K, fichiers) {
    const bac = path.join(atelier, nom);
    fs.rmSync(bac, { recursive: true, force: true }); fs.mkdirSync(bac, { recursive: true });
    for (const [n, o] of Object.entries(fichiers)) fs.writeFileSync(path.join(bac, n), JSON.stringify(o, null, 1) + '\n');
    for (const rel of [selection.fichiers.secteurs, selection.fichiers.reperes]) { fs.mkdirSync(path.dirname(path.join(bac, rel)), { recursive: true }); fs.copyFileSync(abs(rel), path.join(bac, rel)); }
    return bac;
  }
  const monArmee = (K) => K.f.unites.filter((u) => !K.E(u)?.reco).map((u) => ({ id: u.id, nom: u.nom, type: u.type, detail: detailDe(K.E(u), u.quantite), x: u.x, y: u.y, lieu: u.lieu, a_bord_de: u.a_bord_de, attache_a: u.attache_a }));
  const zoneDe = (K) => ({ role: K.c.zones.role, emprise: K.c.zones.emprise, nom: K.c.zones.zone.nom, description: K.c.zones.zone.description, contour: K.c.zones.zone.contour });
  const promptDe = (rel, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{{${k}}}`, String(v)), fs.readFileSync(abs(rel), 'utf8'));

  // Réécrit une composition SCELLÉE par la voie ordinaire (mêmes vérifications que la page), puis repose le sceau.
  function recomposerScellee(camp, siege, unites, marques) {
    const rel = selection.relComposition(camp), avant = lireOuNul(rel);
    const { scellee, scellee_le, scellee_par, ...ouvert } = avant;
    ecrire(rel, ouvert);
    let r;
    try { r = selection.enregistrer(camp, siege, selection.contexte(camp), unites); } catch (e) { r = [500, { erreur: e.message }]; }
    if (r[0] !== 200) { ecrire(rel, avant); return r; }
    ecrire(rel, { ...lireOuNul(rel), ...Object.fromEntries(Object.entries(avant).filter(([k]) => ['par_ia', 'plan_ia', 'calendrier_ia', 'par_secours', 'raison_du_secours'].includes(k))), scellee, scellee_le, scellee_par, ...marques });
    return r;
  }

  async function poserIA(camp, siege) {
    const K = camp_(camp), sansReco = selection.compositionDe(camp, K.c).unites.filter((u) => !K.c.entrees.get(u.ref)?.reco);
    let consignes = {}, pieces = [], raison = '';
    try {
      const reste = Math.round((K.c.budget - (K.f.reserve_atouts || 0) - K.f.unites.filter((u) => !K.E(u)?.reco).reduce((s, u) => s + (u.prix || 0), 0)) * 10) / 10;
      const bac = ouvrirBac(`bac-${siege}`, K, {      // le même dossier que ses tours : sa session y est reprise
        'mon-armee.json': { _: 'Ton armée scellée : elle ne change pas ici.', unites: monArmee(K) },
        'pieces.json': { _: "Ce que tu peux poser. `gratuits` : les premiers exemplaires ne coûtent rien. `exemplaires_max` : au plus. Les autres se paient sur `points_restants`.", points_restants: reste, portees_m: RECO,
          pieces: [...K.c.entrees.values()].filter((e) => e.reco).map((e) => ({ ref: e.ref, nom: e.nom, genre: e.reco, prix: e.prix_unitaire, gratuits: e.gratuits, exemplaires_max: e.exemplaires_max, se_pose: e.mode === 'pion' ? (e.partout ? "n'importe où sur la carte (dans `emprise`)" : 'dans ta zone') : 'non : il lui faut un `sujet`', regle: e.capacite })),
          sujets_a_espionner: K.c.sujets.a_espionner, sujets_a_garder: K.c.sujets.a_garder },
        'zone.json': zoneDe(K),
      });
      journal(`  reconnaissance : ${siege} pose ses éclaireurs et ses piquets dans ${bac}`);
      await lancer((lireOuNul('lanceur.json') || {}).ia, promptDe('prompts/reconnaissance.md', { camp, joueur: siege, role: K.c.zones.role === 'defenseur' ? 'défenseur' : 'attaquant', points: reste }), bac, { projet: racine.replaceAll('\\', '/'), bac: bac.replaceAll('\\', '/') });
      const rendu = JSON.parse(fs.readFileSync(path.join(bac, 'feuille.json'), 'utf8'));
      pieces = (Array.isArray(rendu.pieces) ? rendu.pieces : []).filter((p) => K.c.entrees.get(String(p.ref))?.reco).slice(0, 12);
      consignes = { eclaireur: String(rendu.si_je_prends?.eclaireur || 'tuer'), espion: String(rendu.si_je_prends?.espion || 'tuer') };
    } catch (e) { raison = e.message.slice(0, 300); journal(`  reconnaissance : ${siege} n'a pas rendu ses pièces (${raison})`); }
    const enUnites = (liste) => liste.map((p, i) => ({ id: `${camp[0]}2-${p.ref}-r${i + 1}`, ref: String(p.ref), quantite: 1, x: p.x ?? null, y: p.y ?? null, a_bord_de: null, attache_a: null, joueur: siege, sujet: p.sujet || null }));
    // Les pièces sont posées une à une : une pièce refusée (hors zone, trop chère, sujet inconnu) n'emporte pas les autres.
    // Le premier passage, sans aucune pièce, retire aussi les éclaireurs « par niveau » de l'ancienne règle.
    const marques = { reco_prete: true, consignes_prises: consignes, ...(raison ? { reco_raison: raison } : {}) };
    const gardees = [];
    let [code, r] = recomposerScellee(camp, siege, sansReco, marques);
    if (code === 200) for (const p of pieces) {
      [code, r] = recomposerScellee(camp, siege, [...sansReco, ...enUnites([...gardees, p])], marques);
      if (code === 200) gardees.push(p); else journal(`  reconnaissance : une pièce de ${siege} est refusée (${String(r.erreur).slice(0, 140)})`);
    } else journal(`  reconnaissance : la composition de ${siege} ne se réécrit pas (${String(r.erreur).slice(0, 140)})`);
    // même sans pièce, le camp est prêt : la partie ne reste pas bloquée
    ecrire(selection.relComposition(camp), { ...lireOuNul(selection.relComposition(camp)), ...marques });
    journal(`  reconnaissance : les ${camp} ont posé ${gardees.length} pièce(s)`);
  }

  async function redeployerIA(camp, siege) {
    const st0 = lireEtat(), K = camp_(camp), moi = st0.camps[camp];
    let positions = [];
    try {
      const bac = ouvrirBac(`bac-${siege}`, K, {      // le même dossier que ses tours : sa session y est reprise
        'mon-armee.json': { _: 'Ton armée, là où elle est posée.', unites: monArmee(K) },
        'rapport.json': { _: "Ce que tes éclaireurs et tes espions rapportent. `rentre: false` : la pièce n'est pas rentrée, l'ennemi garde cet endroit ou ce sujet. Un rapport peut être faux si la pièce a été prise et retournée : rien ne le signale.", ...sansSecret(moi.rapport) },
        'mes-prises.json': { _: "Ce que tes piquets et tes chasseurs ont pris : l'ennemi regardait là, ou s'intéressait à ce sujet.", prises: sansSecret(moi.prises).map((p) => ({ genre: p.genre, lieu: p.lieu, x: p.x, y: p.y, sujet: p.sujet_nom, sort: p.decision?.sort })) },
        'zone.json': zoneDe(K),
      });
      journal(`  reconnaissance : ${siege} lit son rapport et redéploie dans ${bac}`);
      await lancer((lireOuNul('lanceur.json') || {}).ia, promptDe('prompts/redeploiement.md', { camp, joueur: siege, role: K.c.zones.role === 'defenseur' ? 'défenseur' : 'attaquant', max: moi.redeploiement.max }), bac, { projet: racine.replaceAll('\\', '/'), bac: bac.replaceAll('\\', '/') });
      const rendu = JSON.parse(fs.readFileSync(path.join(bac, 'feuille.json'), 'utf8'));
      positions = (Array.isArray(rendu.deplacements) ? rendu.deplacements : []).slice(0, moi.redeploiement.max);
    } catch (e) { journal(`  reconnaissance : ${siege} ne redéploie pas (${e.message.slice(0, 200)})`); }
    const st = lireEtat();
    // un déplacement refusé n'emporte pas les autres : on les pose un par un
    const bons = [];
    for (const p of positions) { const [code] = redeployer(st, camp, [...bons, p]); if (code === 200) bons.push(p); }
    st.camps[camp].redeploiement.pret = true;
    ecrireEtat(st);
    journal(`  reconnaissance : les ${camp} ont déplacé ${st.camps[camp].redeploiement.deplaces.length} pion(s) et sont prêts`);
  }

  // ------------------------------------------------------------------ le suivi : rend true quand tout est fini
  const chefDe = (camp) => selection.compositeur(camp);
  const humain = (camp) => { const chef = chefDe(camp); return chef ? estHumain(lirePartie(), chef) : true; };
  const piecesPretes = (camp) => humain(camp) || !!lireOuNul(selection.relComposition(camp))?.reco_prete;
  function suivre(relance = () => {}) {
    let st = lireEtat();
    if (!st) { st = { _lisez_moi: "SECRET. La reconnaissance d'avant la bataille (outils/reconnaissance.mjs) : les prises, les décisions et les rapports des DEUX camps. Ne se montre à personne en entier.", etape: 'pieces', depuis: new Date().toISOString(), camps: Object.fromEntries(camps().map((c) => [c, { prises: [], prises_decidees: false, rapport: null, redeploiement: null }])) }; ecrireEtat(st); }
    const lancerIA = (camp, quoi, f) => { if (enCours.has(camp)) return; enCours.set(camp, quoi); f(camp, chefDe(camp)).catch((e) => journal(`  reconnaissance : ${camp} : ${e.message}`)).finally(() => { enCours.delete(camp); try { relance(); } catch (e) { journal(e.message); } }); };
    if (st.etape === 'pieces') {
      for (const camp of camps()) {
        if (piecesPretes(camp)) continue;
        if (iaPossible()) lancerIA(camp, 'pose ses pièces', poserIA);
        else if (!lancer || !atelier) ecrire(selection.relComposition(camp), { ...lireOuNul(selection.relComposition(camp)), reco_prete: true });      // hors serveur : pas d'IA, pas de pièce
      }
      if (!camps().every(piecesPretes)) return false;
      const prises = calculerPrises();
      for (const camp of camps()) {
        st.camps[camp].prises = prises[camp];
        if (!humain(camp)) deciderPourIA(camp_(camp), prises[camp], lireOuNul(selection.relComposition(camp))?.consignes_prises);
        st.camps[camp].prises_decidees = prises[camp].every((p) => p.decision);
      }
      st.etape = 'prises'; ecrireEtat(st);
      journal(`  reconnaissance : ${camps().map((c) => `les ${c} ont pris ${prises[c].length} pièce(s)`).join(', ')}`);
    }
    if (st.etape === 'prises') {
      if (!camps().every((c) => st.camps[c].prises_decidees)) return false;
      calculerRapports(st);
      st.etape = 'redeploiement'; ecrireEtat(st);
      journal('  reconnaissance : les rapports sont rendus, chaque camp peut redéployer');
    }
    if (st.etape === 'redeploiement') {
      for (const camp of camps()) {
        if (st.camps[camp].redeploiement.pret || humain(camp)) continue;
        if (iaPossible()) lancerIA(camp, 'redéploie', redeployerIA);
        else if (!lancer || !atelier) { st.camps[camp].redeploiement.pret = true; ecrireEtat(st); }
      }
      st = lireEtat();
      if (!camps().every((c) => st.camps[c].redeploiement.pret)) return false;
      st.etape = 'close'; st.close_le = new Date().toISOString(); ecrireEtat(st);
      journal('  reconnaissance : les deux camps sont prêts');
    }
    return st.etape === 'close';
  }

  // Ce que tout le monde peut savoir : l'étape, et qui en est où. Rien d'un rapport.
  function etatPublic() {
    const st = lireEtat();
    if (!st) return null;
    return { etape: st.etape, camps: Object.fromEntries(camps().map((c) => [c, { prises_decidees: !!st.camps[c].prises_decidees, pret: !!st.camps[c].redeploiement?.pret, en_cours: enCours.get(c) || null }])) };
  }
  // Ce qu'un camp voit de sa reconnaissance.
  function pourCamp(camp) {
    const st = lireEtat();
    if (!st) return { etape: null };
    const moi = st.camps[camp], K = camp_(camp), E = [...K.c.entrees.values()];
    const troupes = E.filter((e) => e.mode === 'pion' && !e.reco && e.famille !== 'dragons').map((e) => ({ ref: e.ref, nom: e.nom, detail: detailDe(e, e.unite?.defaut) }));
    return {
      etape: st.etape, public: etatPublic(),
      prises: moi.prises.map((p) => ({ ...sansSecret({ ...p, en_vue: undefined }), en_vue: (p.en_vue || []).map((v) => ({ id: v.pion, nom: v.nom, detail: v.detail, lieu: v.lieu })),
        choix: p.genre === 'espion' ? E.filter((e) => sujetDe(p.sujet).de(e)).map((e) => ({ ref: e.ref, nom: e.nom })) : troupes,
        decision: p.decision ? { sort: p.decision.sort, montre: p.decision.montre, fausses: (p.decision.fausses || []).map((f) => ({ nom: f.nom, lieu: f.lieu })), faux: p.decision.faux } : null })),
      prises_decidees: moi.prises_decidees,
      rapport: ['redeploiement', 'close'].includes(st.etape) ? sansSecret(moi.rapport) : null,
      redeploiement: moi.redeploiement ? { max: moi.redeploiement.max, deplaces: moi.redeploiement.deplaces, pret: moi.redeploiement.pret, origine: moi.redeploiement.origine } : null,
      fausses_max: RECO.fausses_troupes_max,
    };
  }

  async function traiter(req, res, url, relance = () => {}) {
    if (!url.pathname.startsWith('/api/reconnaissance')) return false;
    try {
      const siege = (url.searchParams.get('joueur') || '').toLowerCase(), s = lirePartie().sieges[siege];
      if (!s) { repondre(res, 400, { erreur: 'Siège inconnu.' }); return true; }
      const camp = s.camp, action = url.pathname.slice('/api/reconnaissance'.length).replace(/^\//, '');
      if (!action) { if (req.method !== 'GET') { repondre(res, 405, { erreur: 'Méthode non permise.' }); return true; } repondre(res, 200, { ...pourCamp(camp), decide: chefDe(camp) === siege }); return true; }
      if (chefDe(camp) !== siege) { repondre(res, 403, { erreur: "C'est le chef de votre camp qui décide de la reconnaissance." }); return true; }
      const st = lireEtat();
      if (!st) { repondre(res, 409, { erreur: "La reconnaissance n'a pas commencé : les deux armées ne sont pas scellées." }); return true; }
      const moi = st.camps[camp];
      if (action === 'prises' && req.method === 'POST') {
        if (st.etape !== 'prises' || moi.prises_decidees) { repondre(res, 409, { erreur: 'Vos prises sont déjà décidées.' }); return true; }
        const { decisions = {} } = await corpsDe(req), K = camp_(camp), deja = new Set(), neuves = [];
        try { for (const p of moi.prises) neuves.push(validerDecision(K, p, decisions[p.id], deja)); } catch (e) { repondre(res, 422, { erreur: e.message }); return true; }
        moi.prises.forEach((p, i) => { p.decision = neuves[i]; });
        moi.prises_decidees = true; ecrireEtat(st);
        relance();
        repondre(res, 200, { ok: true, ...pourCamp(camp) });
      } else if (action === 'redeployer' && req.method === 'PUT') {
        if (st.etape !== 'redeploiement') { repondre(res, 409, { erreur: "Ce n'est pas le moment de redéployer." }); return true; }
        repondre(res, ...redeployer(st, camp, (await corpsDe(req)).positions));
      } else if (action === 'pret' && req.method === 'POST') {
        if (st.etape !== 'redeploiement') { repondre(res, 409, { erreur: "Ce n'est pas le moment." }); return true; }
        moi.redeploiement.pret = true; ecrireEtat(st);
        journal(`  reconnaissance : les ${camp} sont prêts (${siege})`);
        relance();
        repondre(res, 200, { ok: true, ...pourCamp(camp) });
      } else repondre(res, 405, { erreur: 'Méthode non permise.' });
    } catch (e) { repondre(res, 500, { erreur: 'Reconnaissance : ' + e.message }); }
    return true;
  }

  const effacer = () => fs.rmSync(abs(REL_ETAT), { force: true });
  return { suivre, traiter, etatPublic, pourCamp, effacer, calculerPrises, lireEtat };
}
