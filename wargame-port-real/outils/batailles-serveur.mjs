// Les batailles composées À LA MAIN par le joueur (page/batailles.html) : quelles troupes sous quel chef, sous quel nom.
//
//   import { creerBataillesServeur } from './outils/batailles-serveur.mjs';
//   const bataillesServeur = creerBataillesServeur({ racine: RACINE, lirePartie, selection, preparation: () => composition.ouverte(), tour: () => etatDuTour(lirePartie(), 'ville') });
//   …dans le gestionnaire HTTP :   if (await bataillesServeur.traiter(req, res, url)) return;
//
//   GET /api/batailles?joueur=<siège>   les troupes du camp, ses batailles, combien il peut en former, et s'il peut encore les changer
//   PUT /api/batailles?joueur=<siège>   { batailles: [ { nom, chef: <pion>, membres: [<pion>…] } ] } — remplace les batailles du camp
//
// Deux moments, la même page :
// - PENDANT LA PRÉPARATION (composition ouverte) : les batailles s'écrivent dans la composition du camp
//   (mise-en-place/v2/composition-<camp>.json, champ `batailles`), tant qu'elle n'est pas scellée. L'installation les pose
//   telles quelles (outils/installer-partie.mjs) ; un camp qui n'en a pas composé est rangé d'office (batailles.mjs auto).
// - AU PREMIER TOUR, tant que le joueur n'a pas rendu sa feuille et que l'arbitre n'a pas commencé : elles s'écrivent dans
//   etat/batailles.json. Ensuite, réorganiser redevient un ordre de la feuille (livret, « Les batailles »).
// Le brouillard : un camp ne lit et n'écrit que les siennes. Un lieutenant les voit, il ne les change pas.
import fs from 'node:fs';
import path from 'node:path';

const HORS = new Set(['dragon', 'dragon-enchaine', 'personne', 'tresor', 'reseau']);
const slug = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function creerBataillesServeur({ racine, lirePartie, selection, preparation, tour }) {
  const abs = (...p) => path.join(racine, ...p);
  const lireOuNul = (...p) => { try { return JSON.parse(fs.readFileSync(abs(...p), 'utf8')); } catch { return null; } };
  const ecrire = (rel, o, marge = 2) => { const f = abs(...rel.split('/')); fs.writeFileSync(f + '.tmp', JSON.stringify(o, null, marge) + '\n'); fs.renameSync(f + '.tmp', f); };
  const repondre = (res, code, corps) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(corps)); };
  const corpsDe = (req) => new Promise((ok, ko) => {
    let s = '';
    req.on('data', (d) => { s += d; if (s.length > 100000) { ko(new Error('Corps trop long.')); req.destroy(); } });
    req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { ko(new Error('JSON illisible.')); } });
    req.on('error', ko);
  });
  const cfg = () => lireOuNul('echelles', 'ville.json') || {};
  const limite = (camp, commandants) => { const c = cfg().commandants || {}; return (c.camps || []).includes(camp) ? Math.min((c.batailles_gratuites ?? 2) + commandants, c.batailles_max ?? Infinity) : 5; };      // batailles_max : le plafond, commandants achetés compris
  // l étendue d une bataille : une troupe hors du secteur du chef reste en ligne si elle est à cette distance de sa troupe (0 = même secteur seulement)
  const etendue = () => Number(cfg().commandants?.etendue_bataille_m) || 0;
  const nomChef = (t) => t.chef || `le capitaine des ${t.nom}`;

  // Ce que le camp peut ranger, et ses batailles du moment, selon la phase.
  function lecture(camp, siege) {
    const lieutenant = !!cfg().lieutenants?.[siege];
    if (preparation()) {
      const f = lireOuNul(...selection.relComposition(camp).split('/'));
      const unites = f?.unites || [];
      const entrees = selection.contexte(camp).entrees;
      const troupes = unites.filter((u) => (u.x != null || u.a_bord_de) && !u.reco && u.type !== 'dragon' && !/dragon/.test(u.famille || '') && !HORS.has(u.type))
        // le secteur d'une troupe embarquée ou attachée est celui de ce qui la porte (livret : « en ligne ou détachée »)
        .map((u) => { const e = entrees.get(u.ref); return { id: u.id, ref: u.ref, dessin: e?.dessin || null, nom: u.nom || e?.nom || u.ref, effectif: u.effectif ?? null, quantite: u.quantite ?? null, lieu: u.lieu || '', joueur: u.joueur, secteur: u.secteur || unites.find((h) => h.id === (u.a_bord_de || u.attache_a))?.secteur || null, x: u.x ?? unites.find((h) => h.id === (u.a_bord_de || u.attache_a))?.x ?? null, y: u.y ?? unites.find((h) => h.id === (u.a_bord_de || u.attache_a))?.y ?? null }; });
      // Les anciennes colonnes de préparation n'avaient pas toujours d'identifiant.
      // Sans lui, l'API des commandants ne peut pas rattacher durablement le choix du joueur.
      if (f && !f.scellee && Array.isArray(f.batailles) && f.batailles.some((b) => !b.id)) {
        const normalisees = verifier(camp, siege, f.batailles, { phase: 'preparation', troupes, batailles: f.batailles, limite: Infinity });
        if (!normalisees.erreur) { f.batailles = normalisees.batailles; ecrire(selection.relComposition(camp), f, 1); }
      }
      const commandants = unites.filter((u) => u.ref === 'commandant').reduce((n, u) => n + (Number(u.quantite) || 1), 0);
      const raison = !f ? "Composez d'abord votre armée." : f.scellee ? 'Votre armée est scellée : les colonnes ne changent plus avant le premier tour.' : lieutenant ? "C'est votre chef qui range les colonnes." : null;
      return { phase: 'preparation', troupes, batailles: f?.batailles || [], limite: limite(camp, commandants), raison };
    }
    const vue = lireOuNul('etat', `vue-${camp}.json`);
    const entrees = selection.contexte(camp).entrees;
    const troupes = (vue?.forces || []).filter((p) => !HORS.has(p.type)).map((p) => {
      const e = entrees.get(p.ref || p.type);
      return { id: p.id, ref: p.ref || p.type, dessin: p.dessin || e?.dessin || null, nom: p.nom || e?.nom || p.type, effectif: p.effectif ?? null, lieu: p.lieu || p.secteur || '', joueur: p.joueur, chef: p.chef, secteur: p.secteur || null, x: p.x ?? null, y: p.y ?? null };
    });
    const commandants = (vue?.soutiens || []).filter((x) => x.type === 'commandant').reduce((n, x) => n + (Number(x.quantite) || 1), 0);
    let raison = null;
    try {
      const t = tour(), partie = lirePartie();
      if (lieutenant) raison = "C'est votre chef qui range les colonnes.";
      else if (!vue) raison = "La partie n'est pas installée.";
      else if ((partie.echelles?.ville?.tour ?? 1) !== 1 || t.etape !== 'ordres' || t.en_cours?.quoi === 'mj') raison = 'La partie est engagée : réorganiser une bataille est maintenant un ordre de votre feuille.';
      else if (t.rendues?.[siege]) raison = 'Votre feuille du premier tour est rendue : les batailles ne changent plus librement.';
    } catch (e) { raison = e.message; }
    return { phase: 'partie', troupes, batailles: lireOuNul('etat', 'batailles.json')?.[camp] || [], limite: limite(camp, commandants), raison };
  }

  function verifier(camp, siege, recues, L) {
    if (!Array.isArray(recues) || recues.length > 12) return { erreur: 'Colonnes illisibles.' };
    const parId = new Map(L.troupes.map((t) => [t.id, t])), prises = new Set(), ids = new Set(), sortie = [];
    const anciennes = L.batailles;
    for (const b of recues) {
      const membres = [...new Set((Array.isArray(b?.membres) ? b.membres : []).map(String))];
      if (!membres.length) continue;
      const nom = String(b.nom ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 40) || `Colonne ${sortie.length + 1}`;
      for (const m of membres) {
        if (!parId.has(m)) return { erreur: `${nom} : « ${m} » n'est pas une troupe de votre camp à ranger dans une colonne.` };
        if (prises.has(m)) return { erreur: `${parId.get(m).nom} est dans deux colonnes.` };
        prises.add(m);
      }
      const chef = membres.includes(String(b.chef)) ? String(b.chef) : [...membres].sort((x, y) => (parId.get(y).effectif || 0) - (parId.get(x).effectif || 0))[0];
      // une bataille qui garde son chef garde son identifiant : les ordres déjà écrits pour elle tiennent
      let id = (typeof b?.id === 'string' && anciennes.some((a) => a.id === b.id) && !ids.has(b.id) ? b.id : null)
        || anciennes.find((a) => a.chef?.pion === chef && !ids.has(a.id))?.id || slug(`${parId.get(chef).joueur || siege}-${nom}`) || `bataille-${sortie.length + 1}`;
      for (let n = 2; ids.has(id); n++) id = `${id.replace(/-\d+$/, '')}-${n}`;
      ids.add(id);
      sortie.push({ id, nom, siege: parId.get(chef).joueur || siege, chef: { nom: nomChef(parId.get(chef)), pion: chef }, membres });
    }
    if (sortie.length > L.limite) return { erreur: `${sortie.length} colonnes : vous pouvez en former ${L.limite} au plus.` };
    return { batailles: sortie };
  }

  function enregistrer(camp, siege, L, batailles) {
    if (L.phase === 'preparation') {
      const rel = selection.relComposition(camp), f = lireOuNul(...rel.split('/'));
      if (!f || f.scellee) return 'La composition ne peut plus changer.';
      f.batailles = batailles;
      ecrire(rel, f, 1);
      return null;
    }
    const tout = lireOuNul('etat', 'batailles.json') || { noirs: [], verts: [] };
    tout[camp] = batailles;
    ecrire('etat/batailles.json', tout);
    try {
      fs.mkdirSync(abs('mj'), { recursive: true });
      const ligne = `Batailles des ${camp} rangées par ${siege} avant le premier tour : ${batailles.map((b) => `${b.nom} [${b.id}] (${b.membres.length} troupes, chef avec ${b.chef.pion})`).join(' ; ') || 'aucune'}`;
      fs.appendFileSync(abs('mj', 'calculs.jsonl'), JSON.stringify({ quand: new Date().toISOString(), tour: 1, commande: `batailles (page) ${camp}`, lignes: [ligne], des: [], changements: [ligne], suite: [] }) + '\n');
    } catch { /* le journal n'empêche rien */ }
    return null;
  }

  async function traiter(req, res, url) {
    if (url.pathname !== '/api/batailles') return false;
    try {
      const siege = (url.searchParams.get('joueur') || '').toLowerCase(), s = lirePartie().sieges[siege];
      if (!s) { repondre(res, 400, { erreur: 'Siège inconnu.' }); return true; }
      const L = lecture(s.camp, siege);
      const etat = (l) => ({ siege: { id: siege, nom: s.nom, camp: s.camp }, phase: l.phase, modifiable: !l.raison, raison: l.raison, limite: l.limite, etendue_m: etendue(), troupes: l.troupes, batailles: l.batailles });
      if (req.method === 'GET') { repondre(res, 200, etat(L)); return true; }
      if (req.method !== 'PUT') { repondre(res, 405, { erreur: 'Méthode non permise.' }); return true; }
      if (L.raison) { repondre(res, 409, { erreur: L.raison }); return true; }
      const v = verifier(s.camp, siege, (await corpsDe(req)).batailles, L);
      if (v.erreur) { repondre(res, 422, { erreur: v.erreur }); return true; }
      const refus = enregistrer(s.camp, siege, L, v.batailles);
      if (refus) { repondre(res, 409, { erreur: refus }); return true; }
      repondre(res, 200, { ok: true, ...etat(lecture(s.camp, siege)) });
    } catch (e) { repondre(res, 500, { erreur: 'Batailles : ' + e.message }); }
    return true;
  }
  /**
   * Les colonnes qu'un siège tenu par l'IA range dans sa feuille (champ interne `batailles`) : [{ nom, chef: <id>, membres: [<id>…] }].
   * Même vérification et même fichier que pour un humain (la composition du camp, pas encore scellée).
   * Rend { erreur } ou { batailles: n, limite, hors: nombre de troupes laissées hors colonne }.
   */
  function rangerPourIA(camp, siege, recues) {
    const L = lecture(camp, siege);
    if (L.phase !== 'preparation') return { erreur: 'La composition est close.' };
    if (L.raison && !/lieutenant|chef qui range/.test(L.raison)) return { erreur: L.raison };
    const v = verifier(camp, siege, Array.isArray(recues) ? recues : [], { ...L, batailles: [] });
    if (v.erreur) return { erreur: v.erreur, limite: L.limite };
    const refus = enregistrer(camp, siege, L, v.batailles);
    if (refus) return { erreur: refus };
    const rangees = new Set(v.batailles.flatMap((b) => b.membres));
    // « en ligne ou détachée » (livret) : une troupe qui n'est pas dans le secteur de la troupe de son chef commence détachée
    const sect = new Map(L.troupes.map((t) => [t.id, t.secteur])), ou = new Map(L.troupes.map((t) => [t.id, t])), E = etendue();
    const pres = (a, b) => { const A = ou.get(a), B = ou.get(b); return !!A && !!B && A.x != null && B.x != null && Math.hypot(A.x - B.x, A.y - B.y) <= E; };
    const detachees = v.batailles.map((b) => ({ b, loin: b.membres.filter((m) => sect.get(m) && sect.get(b.chef.pion) && sect.get(m) !== sect.get(b.chef.pion) && !pres(m, b.chef.pion)) })).filter((x) => x.loin.length)
      .map(({ b, loin }) => `bataille « ${b.nom} » : ${loin.join(', ')} ${loin.length > 1 ? 'ne sont pas' : "n'est pas"} dans le même secteur que la troupe du chef (${b.chef.pion}, secteur ${sect.get(b.chef.pion)})${E ? `, ni à ${E} m d elle` : ''}`);
    return { batailles: v.batailles.length, limite: L.limite, hors: L.troupes.filter((t) => !rangees.has(t.id)).length, troupes: L.troupes.length, detachees };
  }
  return { traiter, lecture, rangerPourIA };
}
