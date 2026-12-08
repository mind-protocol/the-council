// Le chef des armées pendant la composition et le placement (seconde partie) : une conversation de stratégie,
// et le pouvoir d'acheter, de poser, de déplacer et de revendre. Module à part, comme outils/selection-serveur.mjs.
//
//   import { creerSelection } from './outils/selection-serveur.mjs';
//   import { creerConseilPlacement } from './outils/conseil-placement.mjs';
//   const selection = creerSelection({ racine: RACINE, sieges });
//   const conseilPlacement = creerConseilPlacement({ racine: RACINE, sieges, selection });
//   …dans le gestionnaire HTTP, AVANT selection.traiter :
//   if (await conseilPlacement.traiter(req, res, url)) return;
//
//   GET  /api/selection/conseil?joueur=<siège>   le fil du camp, le plan retenu, et si le chef réfléchit
//   POST /api/selection/conseil?joueur=<siège>   { texte } → la réponse du chef ; ses gestes sont déjà appliqués
//        à la composition (mise-en-place/v2/composition-<camp>.json) : la page recharge `unites`.
//
// Le brouillard : un fil par camp (mise-en-place/v2/conseil-<camp>.jsonl), un dossier de travail fermé par camp,
// où il n'y a que le catalogue, la zone et la composition DE CE CAMP. Les consignes : prompts/conseiller-placement.md.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { verifier, prixDe, quantiteDe, hommesDe, coutDe, refusDePose, refusDEmbarquer, refusDAttacher, surEau, dansZone } from '../page/selection-regles.js';
import { creerRattacheur, normaliserSecteur } from '../page/geo.js';

export const relFil = (camp) => `mise-en-place/v2/conseil-${camp}.jsonl`;
export const relSession = (camp) => `mise-en-place/v2/conseil-session-${camp}.json`;
const ECART_M = 45;          // deux pions ne se posent pas l'un sur l'autre
const PAS_M = 50, RAYON_MAX_M = 2500;

// lecons : (siège) => le texte des leçons du chef des armées aux parties passées (memoire/lecons-chef-<siège>.md), ou ''.
export function creerConseilPlacement({ racine, sieges, selection, lancer = null, lecons = null }) {
  const abs = (rel) => path.join(racine, ...rel.split('/'));
  const lire = (rel) => JSON.parse(fs.readFileSync(abs(rel), 'utf8'));
  const lireOuNul = (rel) => { try { return lire(rel); } catch { return null; } };
  const existe = (rel) => fs.existsSync(abs(rel));
  const repondre = (res, code, corps) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(corps)); };
  const corpsDe = (req) => new Promise((ok, ko) => {
    let s = '';
    req.on('data', (d) => { s += d; if (s.length > 20000) { ko(new Error('Message trop long.')); req.destroy(); } });
    req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { ko(new Error('JSON illisible.')); } });
    req.on('error', ko);
  });
  const texte = (v, n) => String(v ?? '').replace(/\u0000/g, '').trim().slice(0, n);
  const sansAccents = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  // ---------------------------------------------------------------- le fil
  const lireFil = (camp) => { try { return fs.readFileSync(abs(relFil(camp)), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
  function ajouterAuFil(camp, message) {
    fs.mkdirSync(path.dirname(abs(relFil(camp))), { recursive: true });
    const ligne = { quand: new Date().toISOString(), ...message };
    fs.appendFileSync(abs(relFil(camp)), JSON.stringify(ligne) + '\n');
    return ligne;
  }
  const planDe = (fil) => [...fil].reverse().find((m) => m.de === 'conseiller' && typeof m.plan === 'string' && m.plan)?.plan || '';

  // ---------------------------------------------------------------- les lieux
  function outilsDeLieu(c) {
    const secteurs = lire(selection.fichiers.secteurs).secteurs.map(normaliserSecteur), reperes = lire(selection.fichiers.reperes).reperes;
    const rattacher = creerRattacheur({ secteurs, reperes, anneau: c.zones.enceinte, eau: c.zones.eau });
    const parNom = new Map(reperes.map((r) => [sansAccents(r.nom), r]));
    for (const r of reperes) if (r.id) parNom.set(sansAccents(r.id), r);
    const parSecteur = new Map();
    for (const s of secteurs) { parSecteur.set(sansAccents(s.id), s); parSecteur.set(sansAccents(s.nom), s); }
    function resoudre(lieu) {
      if (!lieu || typeof lieu !== 'object') return null;
      if (Number.isFinite(Number(lieu.x)) && Number.isFinite(Number(lieu.y)) && lieu.x !== null && lieu.y !== null) return { x: Number(lieu.x), y: Number(lieu.y), dit: null };
      if (lieu.repere != null) {
        const cle = sansAccents(lieu.repere);
        const mots = cle.split(' ').filter((m) => m.length > 3);
        const r = parNom.get(cle) || reperes.find((x) => sansAccents(x.nom).includes(cle) || cle.includes(sansAccents(x.nom)))
          || (mots.length ? reperes.find((x) => { const n = sansAccents(x.nom); return mots.every((m) => n.includes(m)); }) : null);
        if (r) return { x: r.x, y: r.y, dit: r.nom };
        const s = parSecteur.get(cle);
        if (s?.centre) return { x: s.centre[0], y: s.centre[1], dit: s.nom };
      }
      if (lieu.secteur != null) {
        const s = parSecteur.get(sansAccents(lieu.secteur));
        if (s?.centre) return { x: s.centre[0], y: s.centre[1], dit: s.nom };
      }
      return null;
    }
    return { secteurs, reperes, rattacher, resoudre };
  }

  // Le point permis le plus proche de (x, y) pour cette entrée, libre de tout autre pion : en spirale.
  function auPlusPres(e, x, y, zones, unites, saufId = null) {
    const libre = (px, py) => !unites.some((u) => u.id !== saufId && u.x != null && Math.hypot(u.x - px, u.y - py) < ECART_M);
    const bon = (px, py) => !refusDePose(e, px, py, zones) && libre(px, py);
    if (bon(x, y)) return { x: Math.round(x), y: Math.round(y), ecart: 0 };
    for (let r = PAS_M; r <= RAYON_MAX_M; r += PAS_M) {
      const n = Math.max(8, Math.round((2 * Math.PI * r) / PAS_M));
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n, px = x + r * Math.cos(a), py = y + r * Math.sin(a);
        if (bon(px, py)) return { x: Math.round(px), y: Math.round(py), ecart: r };
      }
    }
    return null;
  }

  // ---------------------------------------------------------------- les gestes du chef
  // Chaque geste est essayé sur une copie : il n'entre que si la composition entière reste valable.
  function appliquerGestes(camp, siege, c, d) {
    const lesSieges = sieges(), duCamp = (s) => lesSieges[s]?.camp === camp;
    const L = outilsDeLieu(c);
    let unites = selection.compositionDe(camp, c).unites.map((u) => ({ ...u }));
    const faits = [], rejets = [], alias = new Map();
    const nomDe = (u) => c.entrees.get(u.ref)?.nom || u.ref;
    // les atouts : ils se paient sur le budget de l'armée, qui se vérifie donc toujours atouts déduits
    const catA = lireOuNul('donnees/atouts.json'), cibles = catA ? selection.ciblesAtouts(camp) : {};
    let achats = (selection.compositionDe(camp, c).achats || []).map((a) => ({ ...a }));
    const coutA = (l) => Number(selection.coutAtouts(camp, l)) || 0;
    let reserve = 0; try { reserve = coutA(achats); } catch { reserve = 0; }
    const armee = (r = reserve) => ({ ...c, budget: Math.round((c.budget - r) * 10) / 10 });
    const valable = (essai) => verifier(essai, armee()).erreurs;
    const lieuTexte = (u) => (u.x != null ? L.rattacher(u.x, u.y)?.texte || `${u.x}, ${u.y}` : null);
    const idDe = (v) => alias.get(String(v)) || String(v ?? '');
    const nouvelId = (e, liste) => {
      const base = `${camp[0]}2-${e.ref.replace(':', '-')}`;
      let n = 1; while (liste.some((u) => u.id === `${base}-${n}`)) n++;
      return `${base}-${n}`;
    };
    const liste = (v) => (Array.isArray(v) ? v.slice(0, 40) : []);

    for (const id of liste(d.revendre)) {
      const u = unites.find((x) => x.id === idDe(id));
      if (!u) { rejets.push(`revendre « ${id} » : cette unité n'est pas dans la composition`); continue; }
      const e = c.entrees.get(u.ref);
      if (e?.obligatoire) { rejets.push(`${nomDe(u)} est obligatoire : on ne le revend pas`); continue; }
      if (unites.some((x) => x.a_bord_de === u.id)) { rejets.push(`${nomDe(u)} : il faut d'abord débarquer ce qui est à bord`); continue; }
      const avec = unites.filter((x) => x.attache_a === u.id);
      const rendu = [u, ...avec].reduce((s, x) => s + prixDe(c.entrees.get(x.ref), x.quantite), 0);
      unites = unites.filter((x) => x !== u && !avec.includes(x));
      faits.push({ geste: 'revendu', id: u.id, nom: nomDe(u), prix: rendu });
    }

    // ---- les atouts : rendre, puis prendre (avant les troupes : ce qu'ils coûtent ne peut plus aller à l'armée)
    const LISTES = { porte: 'portes', secteur: 'secteurs', rue: 'rues', 'personne-adverse': 'personnes_adverses', 'personne-amie': 'personnes_amies', 'troupe-adverse': 'troupes_adverses', 'dragon-adverse': 'dragons_adverses' };
    const fiche = (v) => catA?.atouts.find((x) => x.id === String(v ?? '') || sansAccents(x.nom) === sansAccents(v));
    for (const v of liste(d.atouts_rendre)) {
      const f = fiche(v?.atout ?? v);
      if (!f || !achats.some((x) => x.atout === f.id)) { rejets.push(`rendre l'atout « ${v?.atout ?? v} » : notre camp ne l'a pas`); continue; }
      achats = achats.filter((x) => x.atout !== f.id);
      reserve = coutA(achats);
      faits.push({ geste: 'atout rendu', id: '', nom: f.nom, prix: f.prix });
    }
    for (const a of liste(d.atouts_prendre)) {
      const f = fiche(a?.atout);
      if (!f) { rejets.push(`atout « ${a?.atout} » : il n'est pas au catalogue`); continue; }
      const choix = {}, dits = [];
      let refus = '';
      for (const ch of f.choix || []) {
        const n = ch.nombre || 1, donne = a.choix?.[ch.cle], l = cibles[LISTES[ch.genre]];
        const vals = (n > 1 ? [].concat(donne ?? []) : [donne]).filter((x) => x != null && x !== '');
        if (vals.length < n) { if (ch.facultatif && !vals.length) continue; refus = `il faut désigner ${String(ch.libelle || ch.cle).toLowerCase()} (\`choix.${ch.cle}\`${n > 1 ? `, ${n} valeurs` : ''})`; break; }
        const resolus = vals.slice(0, n).map((x) => {
          if (typeof x === 'object' || ch.genre === 'troupe-amie' || !l?.length) return ch.genre === 'troupe-amie' ? idDe(x) : x;
          const t = l.find((y) => (typeof y === 'string' ? sansAccents(y) === sansAccents(x) : y.id === String(x) || sansAccents(y.nom) === sansAccents(x)));
          return t === undefined ? undefined : typeof t === 'string' ? t : t.id;
        });
        if (resolus.includes(undefined)) { refus = `${String(ch.libelle || ch.cle).toLowerCase()} : « ${vals[resolus.indexOf(undefined)]} » n'est pas dans \`cibles.${LISTES[ch.genre]}\``; break; }
        if (ch.genre === 'troupe-amie' && resolus.some((x) => !unites.some((u) => u.id === x))) { refus = `${String(ch.libelle || ch.cle).toLowerCase()} : il faut l'\`id\` d'une de nos troupes`; break; }
        choix[ch.cle] = n > 1 ? resolus : resolus[0];
        dits.push(resolus.map((x) => (typeof x === 'object' ? JSON.stringify(x) : (l || []).find((y) => y.id === x)?.nom || x)).join(', '));
      }
      if (refus) { rejets.push(`${f.nom} : ${refus}`); continue; }
      const q = (f.max ?? 1) > 1 ? Math.max(1, Math.round(Number(a.quantite) || 1)) : 1;
      const essai = [...achats.filter((x) => x.atout !== f.id), { atout: f.id, ...((f.max ?? 1) > 1 ? { quantite: q } : {}), ...(Object.keys(choix).length ? { choix } : {}) }];
      let r2;
      try { r2 = coutA(essai); } catch (e) { rejets.push(e.message); continue; }
      const manque = verifier(unites, armee(r2)).erreurs;
      if (manque.length) { rejets.push(`${f.nom} (${f.prix} pts) : l'armée déjà achetée ne tient plus dans le budget — ${manque[0]}`); continue; }
      achats = essai; reserve = r2;
      faits.push({ geste: f.prix < 0 ? 'handicap pris' : 'atout pris', id: '', nom: f.nom, quantite: q > 1 ? q : undefined, prix: f.prix * q, lieu: dits.join(' ; ') || undefined, pourquoi: texte(a.pourquoi, 200) || undefined });
    }

    for (const a of liste(d.acheter)) {
      const e = c.entrees.get(String(a?.ref));
      if (!e) { rejets.push(`acheter « ${a?.ref} » : ce n'est pas au catalogue de notre camp`); continue; }
      const q = quantiteDe(e, a.quantite);
      const u = { id: nouvelId(e, unites), ref: e.ref, quantite: e.unite ? q : 1, x: null, y: null, a_bord_de: null, attache_a: null,
        joueur: duCamp(a.joueur) ? a.joueur : e.joueur && duCamp(e.joueur) ? e.joueur : siege,
        sujet: e.reco === 'espion' || e.reco === 'chasseur' ? String(a.sujet || '') : null };      // un espion, un chasseur : leur sujet
      let ou = '';
      if (e.mode === 'attache') {
        const cible = unites.find((x) => x.id === idDe(a.attache_a));
        const r = cible ? refusDAttacher(e, cible, unites, c.entrees, u.id) : 'il faut dire à quelle troupe l\'attacher (`attache_a`)';
        if (r) { rejets.push(`${e.nom} : ${r}`); continue; }
        u.attache_a = cible.id; ou = `avec ${nomDe(cible)}`;
      } else if (e.mode === 'pion' && a.a_bord_de) {
        const nef = unites.find((x) => x.id === idDe(a.a_bord_de));
        const r = nef ? refusDEmbarquer(e, q, nef, unites, c.entrees, u.id) : 'la nef demandée n\'existe pas';
        if (r) { rejets.push(`${e.nom} à bord : ${r}`); continue; }
        u.a_bord_de = nef.id; ou = `à bord de ${nomDe(nef)}`;
      } else if (e.mode === 'pion') {
        const p = L.resoudre(a.lieu);
        if (!p) { rejets.push(`${e.nom} : lieu inconnu (${JSON.stringify(a.lieu ?? null)})`); continue; }
        const pose = auPlusPres(e, p.x, p.y, c.zones, unites);
        if (!pose) { rejets.push(`${e.nom} : aucun endroit permis à moins de ${RAYON_MAX_M} m de ${p.dit || 'ce point'}`); continue; }
        u.x = pose.x; u.y = pose.y;
        ou = (L.rattacher(u.x, u.y)?.texte || `${u.x}, ${u.y}`) + (pose.ecart > 150 && p.dit ? ` (au plus près de ${p.dit} qui nous est interdit : à ${pose.ecart} m)` : '');
      }
      const essai = [...unites, u], erreurs = valable(essai);
      if (erreurs.length) { rejets.push(`${e.nom} : ${erreurs[0]}`); continue; }
      unites = essai;
      if (a.alias) alias.set(String(a.alias), u.id);
      faits.push({ geste: 'acheté', id: u.id, nom: e.nom, quantite: e.unite ? q : undefined, unite: e.unite?.nom, effectif: hommesDe(e, q) || undefined, prix: prixDe(e, q), lieu: ou || undefined, pourquoi: texte(a.pourquoi, 200) || undefined });
    }

    for (const m of liste(d.deplacer)) {
      const u = unites.find((x) => x.id === idDe(m?.id));
      if (!u) { rejets.push(`déplacer « ${m?.id} » : cette unité n'est pas dans la composition`); continue; }
      const e = c.entrees.get(u.ref), copie = { ...u };
      let ou = '';
      if (m.a_bord_de) {
        const nef = unites.find((x) => x.id === idDe(m.a_bord_de));
        const r = nef ? refusDEmbarquer(e, u.quantite, nef, unites, c.entrees, u.id) : 'la nef demandée n\'existe pas';
        if (r) { rejets.push(`${nomDe(u)} à bord : ${r}`); continue; }
        Object.assign(copie, { x: null, y: null, a_bord_de: nef.id }); ou = `à bord de ${nomDe(nef)}`;
      } else if (m.attache_a) {
        const cible = unites.find((x) => x.id === idDe(m.attache_a));
        const r = cible ? refusDAttacher(e, cible, unites, c.entrees, u.id) : 'la troupe demandée n\'existe pas';
        if (r) { rejets.push(`${nomDe(u)} : ${r}`); continue; }
        Object.assign(copie, { attache_a: cible.id }); ou = `avec ${nomDe(cible)}`;
      } else {
        const p = L.resoudre(m.lieu);
        if (!p) { rejets.push(`${nomDe(u)} : lieu inconnu (${JSON.stringify(m.lieu ?? null)})`); continue; }
        const pose = auPlusPres(e, p.x, p.y, c.zones, unites, u.id);
        if (!pose) { rejets.push(`${nomDe(u)} : aucun endroit permis près de ${p.dit || 'ce point'}`); continue; }
        Object.assign(copie, { x: pose.x, y: pose.y, a_bord_de: null });
        ou = (L.rattacher(copie.x, copie.y)?.texte || `${copie.x}, ${copie.y}`) + (pose.ecart > 150 && p.dit ? ` (au plus près de ${p.dit} : à ${pose.ecart} m)` : '');
      }
      const essai = unites.map((x) => (x === u ? copie : x)), erreurs = valable(essai);
      if (erreurs.length) { rejets.push(`${nomDe(u)} : ${erreurs[0]}`); continue; }
      unites = essai;
      faits.push({ geste: 'déplacé', id: u.id, nom: nomDe(u), lieu: ou });
    }

    const montrer = liste(d.montrer).map((l) => { const p = L.resoudre(l); return p ? { x: Math.round(p.x), y: Math.round(p.y), nom: p.dit || L.rattacher(p.x, p.y)?.texte || '' } : null; }).filter(Boolean).slice(0, 12);
    let enregistre = null;
    if (faits.length) {
      const [code, r] = selection.enregistrer(camp, siege, c, unites, { achats });
      if (code !== 200) { rejets.push(`rien n'a été enregistré : ${r.erreur}`); return { faits: [], rejets, montrer, unites: null }; }
      enregistre = r;
    }
    return { faits, rejets, montrer, unites: faits.length ? unites : null, achats: faits.length ? achats : null, reserve_atouts: reserve, cout: enregistre?.cout ?? coutDe(unites, c.entrees), lieuTexte };
  }

  // ---------------------------------------------------------------- le dossier de travail du chef
  const ATELIER = path.join(os.tmpdir(), 'wargame-port-real', crypto.createHash('sha1').update(racine).digest('hex').slice(0, 10));
  function remplirBac(camp, c) {
    const bac = path.join(ATELIER, `conseil-placement-${camp}`);
    fs.mkdirSync(bac, { recursive: true });
    for (const f of fs.readdirSync(bac)) fs.rmSync(path.join(bac, f), { recursive: true, force: true });
    const ecrire = (rel, contenu) => { const p = path.join(bac, ...rel.split('/')); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof contenu === 'string' ? contenu : JSON.stringify(contenu, null, 1)); };
    const copier = (rel, vers = rel) => { if (existe(rel)) { const p = path.join(bac, ...vers.split('/')); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.cpSync(abs(rel), p, { recursive: true }); } };
    const L = outilsDeLieu(c), comp = selection.compositionDe(camp, c), cout = coutDe(comp.unites, c.entrees);
    const parId = new Map(comp.unites.map((u) => [u.id, u]));
    ecrire('placement/catalogue.json', { _: "Ce que notre camp peut acheter. `ref` se reprend tel quel dans `acheter`. Famille « reco » : la reconnaissance d'avant la bataille (livret, chapitre 13). Éclaireurs avancés : `lieu` n'importe où sur la carte, même chez l'ennemi. Piquets : `lieu` dans notre zone. Espion et chasseur d'espions : pas de lieu, un `sujet` pris dans `sujets` (a_espionner pour l'espion, a_garder pour le chasseur). Le premier parti d'éclaireurs et le premier piquet sont gratuits.", sujets: c.sujets, budget: c.budget, catalogue: c.liste.map(({ dessin, ...e }) => e) });
    ecrire('placement/composition.json', {
      _: "L'armée telle qu'elle est maintenant. `id` se reprend tel quel dans `deplacer`, `revendre`, `a_bord_de`, `attache_a`.",
      budget: c.budget, depense: Math.round(cout * 10) / 10, reste: Math.round((c.budget - cout) * 10) / 10,
      unites: comp.unites.map((u) => {
        const e = c.entrees.get(u.ref), hote = parId.get(u.a_bord_de || u.attache_a);
        return { id: u.id, ref: u.ref, nom: e?.nom, famille: e?.famille, quantite: e?.unite ? u.quantite : undefined, unite: e?.unite?.nom, effectif: e ? hommesDe(e, u.quantite) || undefined : undefined,
          prix: e ? prixDe(e, u.quantite) : undefined, obligatoire: e?.obligatoire || undefined, joueur: u.joueur, x: u.x ?? undefined, y: u.y ?? undefined,
          lieu: u.x != null ? L.rattacher(u.x, u.y)?.texte : hote ? `${u.a_bord_de ? 'à bord de' : 'avec'} ${c.entrees.get(hote.ref)?.nom} (${hote.id})` : 'pas encore posé' };
      }),
    });
    const permis = (x, y) => dansZone(c.zones, x, y);
    // pour chaque porte et chaque grand repère qui nous est interdit : le point permis le plus proche, à terre et sur l'eau
    const TERRE = { mode: 'pion', sol: 'terre' }, EAU = { mode: 'pion', sol: 'eau' };
    const approche = (r, e) => { const p = auPlusPres(e, r.x, r.y, c.zones, []); return p && p.ecart <= 1500 ? { x: p.x, y: p.y, a_m: p.ecart, lieu: L.rattacher(p.x, p.y)?.texte } : undefined; };
    ecrire('placement/zone.json', {
      _: "Où notre camp a le droit de poser. Un lieu `permis: false` nous est interdit : si tu le demandes, la table pose au plus près, dans notre zone.",
      role: c.zones.role, nom: c.zones.zone.nom, description: c.zones.zone.description, bande_m: c.zones.bande_m, emprise: c.zones.emprise,
      reperes: L.reperes.map((r) => {
        const ok = permis(r.x, r.y), grand = r.genre === 'porte' || (r.importance || 1) >= 3;
        return { nom: r.nom, genre: r.genre, importance: r.importance, x: r.x, y: r.y, permis: ok, eau: surEau(c.zones, r.x, r.y),
          ...(!ok && grand ? { au_plus_pres_a_terre: approche(r, TERRE), au_plus_pres_sur_l_eau: approche(r, EAU) } : {}) };
      }),
      secteurs: L.secteurs.filter((s) => s.centre).map((s) => ({ id: s.id, nom: s.nom, dedans: s.dedans, x: s.centre[0], y: s.centre[1], permis: permis(s.centre[0], s.centre[1]) })),
    });
    {
      const catA = lireOuNul('donnees/atouts.json'), RC = catA?.regles_communes || {};
      const achetes = (comp.achats || []).map((a) => { const f = catA?.atouts.find((x) => x.id === a.atout); return { ...a, nom: f?.nom, prix: f?.prix }; });
      ecrire('placement/atouts.json', {
        _: "Les atouts : des situations de départ secrètes, achetées sur le même budget que l'armée (le joueur par l'onglet « Atouts » de la page, toi par `atouts_prendre` et `atouts_rendre`). `achetes` : ceux que notre camp a pris. `disponibles` : ceux que notre rôle peut prendre, avec pour chacun ses `choix` à désigner (`cle`, `genre`). `cibles` : ce qu'on peut désigner, genre par genre ; une liste vide ou absente = texte libre. Règles : regles/atouts.md.",
        plafond_points: RC.plafond_points ?? 30, handicaps_max: RC.handicaps_max ?? 2, points_reserves: comp.reserve_atouts || 0, achetes, cibles: catA ? selection.ciblesAtouts(camp) : {},
        disponibles: (catA?.atouts || []).filter((a) => a.camps.includes(c.zones.role)).map((a) => ({ id: a.id, nom: a.nom, famille: a.famille, prix: a.prix, max: a.max, choix: a.choix, regle: a.regle })),
      });
      copier('regles/atouts.md');
    }
    ecrire('placement/fil.jsonl', lireFil(camp).map((m) => JSON.stringify(m)).join('\n'));
    for (const f of [selection.fichiers.secteurs, selection.fichiers.reperes, selection.fichiers.types, 'donnees/savoir-capitaine.md', 'donnees/fiches-terrain.json']) copier(f);
    if (existe('regles/livret.md')) copier('regles/livret.md');
    // la partie précédente, vue de notre camp : les comptes rendus restés en place, sinon ceux de la dernière archive
    const sources = ['comptes-rendus', ...(existe('archives') ? fs.readdirSync(abs('archives')).sort().reverse().map((a) => `archives/${a}/comptes-rendus`) : [])];
    for (const d of sources) {
      if (!existe(d)) continue;
      const miens = fs.readdirSync(abs(d)).filter((f) => f.endsWith(`-${camp}.md`)).sort();
      if (!miens.length) continue;
      for (const f of miens.slice(-12)) copier(`${d}/${f}`, `premiere-partie/${f}`);
      break;
    }
    return bac;
  }

  // ---------------------------------------------------------------- lancer le chef
  function lancerDefaut(conf, prompt, cwd, marques) {
    return new Promise((ok, ko) => {
      const args = (conf.arguments || []).map((a) => a.replace(/\{(\w+)\}/g, (m, k) => (k in marques ? marques[k] : m)));
      const win = process.platform === 'win32';
      const p = win ? spawn([conf.commande, ...args.map((a) => `"${a.replaceAll('"', '\\"')}"`)].join(' '), { cwd, shell: true, windowsHide: true }) : spawn(conf.commande, args, { cwd });
      let sortie = '', err = '';
      const garde = setTimeout(() => {
        try { if (win) spawnSync('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true }); else p.kill(); } catch { /* déjà mort */ }
        ko(new Error(`délai dépassé (${conf.minutes || 8} min)`));
      }, (conf.minutes || 8) * 60000);
      p.stdout.on('data', (x) => { sortie += x; });
      p.stderr.on('data', (x) => { err += x; });
      p.on('error', (e) => { clearTimeout(garde); ko(e); });
      p.on('close', (code) => { clearTimeout(garde); if (code === 0) ok(sortie.trim()); else ko(new Error(`la commande s'est arrêtée avec le code ${code} : ${(err || sortie).trim().slice(-300)}`)); });
      p.stdin.end(prompt);
    });
  }

  const enCours = new Map();      // camp -> depuis quand le chef réfléchit (une seule reprise de session à la fois)
  async function demander(camp, siege, question) {
    const conf = (lireOuNul('lanceur.json') || {}).conseiller;
    if (!conf) throw new Error('lanceur.json ne dit pas comment lancer le conseiller.');
    const s = sieges()[siege], c = selection.contexte(camp);
    const consignes = fs.readFileSync(abs('prompts/conseiller-placement.md'), 'utf8');
    const empreinte = crypto.createHash('sha1').update(consignes).digest('hex').slice(0, 12);
    const ancienne = lireOuNul(relSession(camp));
    const connue = ancienne && ancienne.consignes === empreinte ? ancienne : null;
    const session = connue || { id: crypto.randomUUID(), cree_le: new Date().toISOString(), consignes: empreinte };
    const role = c.zones.role === 'defenseur' ? 'le DÉFENSEUR : nous tenons la ville' : "l'ATTAQUANT : nous venons prendre la ville";
    const base = consignes.replaceAll('{{camp}}', camp).replaceAll('{{joueur}}', siege).replaceAll('{{joueur_nom}}', s.nom).replaceAll('{{role}}', role).replaceAll('{{budget}}', String(c.budget));
    const fil = lireFil(camp), cout = coutDe(selection.compositionDe(camp, c).unites, c.entrees);
    const dernier = [...fil].reverse().find((m) => m.de === 'conseiller');
    const suite = `\n\n---\nBudget : ${c.budget} points ; dépensé : ${Math.round(cout * 10) / 10} ; reste : ${Math.round((c.budget - cout) * 10) / 10}. La composition à jour est dans \`placement/composition.json\` (ton souverain a pu bouger des pions de sa main depuis ta dernière réponse : relis-la avant d'agir).`
      + `\nLe plan retenu jusqu'ici : ${planDe(fil) || '(rien de décidé encore)'}`
      + (dernier?.rejets?.length ? `\nCE QUE LA TABLE A REFUSÉ de tes derniers gestes :\n- ${dernier.rejets.join('\n- ')}` : '')
      + `\n\nTON SOUVERAIN TE PARLE (${s.nom}, siège « ${siege} ») :\n${question}\n`;
    const bac = remplirBac(camp, c);
    // ses leçons des parties passées : une fois par session (avec la consigne entière, ou au premier message d'une session déjà ouverte)
    let notes = ''; try { notes = lecons ? String(lecons(siege) || '') : ''; } catch { notes = ''; }
    const aDonner = notes && !(connue && connue.lecons) ? notes : '';
    const sortie = await (lancer || lancerDefaut)(conf, (connue ? "Rappel : tu es le chef des armées des " + camp + ", au conseil de guerre d'avant la partie ; tu réponds par l'objet JSON (texte, plan, montrer, acheter, deplacer, revendre, atouts_prendre, atouts_rendre)." : base) + aDonner + suite,
      bac, { projet: racine.replaceAll('\\', '/'), bac: bac.replaceAll('\\', '/'), session: session.id, reprise: connue ? '--resume' : '--session-id' });
    if (!connue || aDonner) { fs.mkdirSync(path.dirname(abs(relSession(camp))), { recursive: true }); fs.writeFileSync(abs(relSession(camp)), JSON.stringify({ ...session, ...(notes ? { lecons: true } : {}) }, null, 1)); }
    const i = sortie.indexOf('{'), j = sortie.lastIndexOf('}');
    let d = null;
    if (i >= 0 && j > i) { try { d = JSON.parse(sortie.slice(i, j + 1)); } catch { d = null; } }
    if (!d || typeof d !== 'object') d = { texte: sortie };
    const r = appliquerGestes(camp, siege, selection.contexte(camp), d);
    const message = ajouterAuFil(camp, { de: 'conseiller', pour: siege, texte: texte(typeof d.texte === 'string' ? d.texte : '', 4000), plan: texte(typeof d.plan === 'string' ? d.plan : planDe(fil), 800), faits: r.faits, rejets: r.rejets, montrer: r.montrer });
    return { message, unites: r.unites, achats: r.achats, reserve_atouts: r.reserve_atouts };
  }

  function etat(camp, c) {
    const fil = lireFil(camp);
    return { fil: fil.slice(-80), plan: planDe(fil), en_cours: enCours.get(camp) || null, composition: selection.compositionDe(camp, c) };
  }

  async function traiter(req, res, url) {
    if (url.pathname !== '/api/selection/conseil') return false;
    try {
      const siege = (url.searchParams.get('joueur') || '').toLowerCase();
      const s = sieges()[siege];
      if (!s) { repondre(res, 400, { erreur: 'Siège inconnu.' }); return true; }
      const camp = s.camp, c = selection.contexte(camp);
      if (req.method === 'GET') { repondre(res, 200, etat(camp, c)); return true; }
      if (req.method !== 'POST') { repondre(res, 405, { erreur: 'Méthode non permise.' }); return true; }
      const corps = await corpsDe(req), question = texte(corps.texte, 3000);
      if (!question) { repondre(res, 400, { erreur: 'Message vide.' }); return true; }
      if (enCours.has(camp)) { repondre(res, 409, { erreur: 'Le chef des armées répond déjà : un instant.' }); return true; }
      enCours.set(camp, new Date().toISOString());
      ajouterAuFil(camp, { de: siege, texte: question });
      try {
        const r = await demander(camp, siege, question);
        enCours.delete(camp);
        repondre(res, 200, { ...etat(camp, selection.contexte(camp)), message: r.message, unites: r.unites, achats: r.achats, reserve_atouts: r.reserve_atouts });
      } catch (e) {
        enCours.delete(camp);
        const message = ajouterAuFil(camp, { de: 'table', texte: `Le chef des armées n'a pas pu répondre : ${e.message.slice(0, 200)}` });
        repondre(res, 502, { erreur: message.texte, ...etat(camp, c) });
      }
    } catch (e) {
      repondre(res, 500, { erreur: 'Conseil de placement : ' + e.message });
    }
    return true;
  }

  return { traiter, appliquerGestes, remplirBac, relFil, relSession };
}
