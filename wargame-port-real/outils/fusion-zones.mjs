// La fusion des zones : rassemble, SANS IA, le travail des arbitres de zone dans la vérité de la partie.
//
//   node outils/fusion-zones.mjs [--tour NN] [--racine <projet>] [--essai]      toutes les zones d'un coup
//   node outils/fusion-zones.mjs --zone <id> [--tour NN] …                        UNE zone, dès qu'elle est finie
//   --force-zone <id>[,<id>]   après examen : les changements refusés de cette zone passent quand même, et elle
//                              l'emporte sur les autres en cas de double écriture
//   --seulement <id>[,<id>]    ne fusionner que ces zones (les autres restent comme « avant »)
//   --essai                    calcule et affiche, n'écrit rien
//
// Ce qu'il lit, sous atelier/zones/tour-NN/ :
//   index.json                 les zones du tour (id, nom, dossier, quartiers, pions)
//   avant/etat/verite.json     la vérité copiée avant le travail des zones
//   <zone>/zone.json           la zone telle que calculerZones la rend (ses quartiers : « secteurs »)
//   <zone>/etat/verite.json    la copie ENTIÈRE de la vérité, modifiée par l'arbitre de zone
//   <zone>/resultat.md         son récit, pour l'arbitre principal
// Ce qu'il écrit : etat/verite.json (la vérité d'avant + les changements acceptés), atelier/zones/tour-NN/fusion.json
// (ce qui a été appliqué par zone, les sorties de zone, les refus) et atelier/zones/tour-NN/resultats.md.
// En cas de refus : la vérité n'est pas touchée, seul fusion.json est écrit, et le code de sortie est 1.
//
// La règle, clé par clé de la vérité :
//   pions      un pion appartient à la zone où il était AU DÉBUT (son quartier d'« avant »). Sa zone peut tout lui
//              faire, y compris le sortir de la zone (accepté, signalé) ou le retirer. Un pion nouveau est accepté
//              s'il est posé dans un quartier de la zone.
//   secteurs   l'état d'un quartier appartient à la zone qui contient ce quartier.
//   portes     une porte appartient à la zone qui contient son « dedans » ou son « dehors ».
//   PARTAGEES  (combats, barricades, messagers, ordres différés, leurres) : fusionnées entrée par entrée ; deux
//              zones qui changent la même entrée de deux façons différentes sont refusées.
//   MONTANTES  (l'alarme au château) : acceptées de n'importe quelle zone si elles disent toutes la même chose.
//   le reste   (horloge, tirages, cavaliers, rapports, trêve…) est GLOBAL : une zone n'y touche pas.
// Ce que les outils ajoutent d'eux-mêmes en chargeant la vérité (moral, fatigue, effectif de départ… d'un pion
// qui ne les portait pas, état par défaut d'un quartier) n'est pas un changement : c'est repris sans propriétaire.
//
// Toutes les zones d'un coup : la vérité du projet doit être celle d'« avant », ou celle qu'a écrite la dernière
// fusion de ce tour (on peut donc relancer : on repart toujours d'« avant »). Sinon quelqu'un a écrit entre-temps.
// Une zone à la fois (--zone) : ses changements sont posés sur la vérité du projet telle qu'elle est, qui a déjà
// reçu les zones finies plus tôt. Le contrôle ne porte alors que sur ce qui est à la zone (ses pions, ses quartiers,
// ce qu'elle change) : cela doit être encore comme « avant ». fusion.json tient le registre des zones déjà
// fusionnées (« appliquees ») : une zone ne passe qu'une fois, et un conflit nomme la zone déjà fusionnée.
// resultats.md se complète à chaque zone. Les écritures sont atomiques (fichier temporaire puis renommage) et
// une seule fusion tourne à la fois (atelier/zones/fusion.verrou).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

export const PARTAGEES = ['combats', 'barricades', 'messagers', 'ordres_differes', 'leurres'];
export const MONTANTES = ['alarme_au_chateau', 'alarme_au_tour'];
// ce que moteur.mjs (assurer) ajoute à un pion qui ne le portait pas
export const NORMALISATION = ['effectif', 'effectif_depart', 'moral', 'fatigue', 'etat', 'fleches', 'nefs_depart', 'endurance_max', 'blessures'];

// ------------------------------------------------------------------ comparer
const estObjet = (x) => x && typeof x === 'object' && !Array.isArray(x);
const canon = (x) => {
  if (Array.isArray(x)) return '[' + x.map(canon).join(',') + ']';
  if (estObjet(x)) return '{' + Object.keys(x).filter((k) => x[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}';
  return JSON.stringify(x) ?? 'null';
};
const pareil = (a, b) => (a === undefined || b === undefined ? a === b : canon(a) === canon(b));
const copie = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
export const empreinte = (x) => crypto.createHash('sha256').update(canon(x)).digest('hex').slice(0, 16);
const court = (x) => { const s = typeof x === 'string' ? x : JSON.stringify(x); return s === undefined ? '(absent)' : s.length > 90 ? s.slice(0, 87) + '…' : s; };
// les champs qui diffèrent entre deux objets : [{ champ, avant, apres }]
function champsChanges(a = {}, b = {}) {
  const res = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!pareil(a[k], b[k])) res.push({ champ: k, avant: a[k], apres: b[k] });
  return res;
}
// une liste d'objets qui portent tous un « id » distinct se lit comme un dictionnaire
const parId = (l) => Array.isArray(l) && l.every((e) => estObjet(e) && e.id !== undefined) && new Set(l.map((e) => e.id)).size === l.length;
// les changements d'une collection (dictionnaire, liste à id, ou liste quelconque) : [{ cle, avant, apres }]
function changementsCollection(a, b) {
  const res = [];
  if ((a === undefined || estObjet(a)) && (b === undefined || estObjet(b))) {
    for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) if (!pareil(a?.[k], b?.[k])) res.push({ cle: k, avant: a?.[k], apres: b?.[k] });
    return { genre: 'dictionnaire', changements: res };
  }
  if ((a === undefined || parId(a)) && (b === undefined || parId(b))) {
    const A = new Map((a || []).map((e) => [String(e.id), e])), B = new Map((b || []).map((e) => [String(e.id), e]));
    for (const k of new Set([...A.keys(), ...B.keys()])) if (!pareil(A.get(k), B.get(k))) res.push({ cle: k, avant: A.get(k), apres: B.get(k) });
    return { genre: 'liste-id', changements: res };
  }
  if ((a === undefined || Array.isArray(a)) && (b === undefined || Array.isArray(b))) {
    // liste sans identifiants : on compte les entrées par leur contenu ; une entrée modifiée = une retirée + une ajoutée
    const compte = new Map();
    for (const e of a || []) { const c = canon(e); compte.set(c, { n: (compte.get(c)?.n || 0) - 1, e }); }
    for (const e of b || []) { const c = canon(e); compte.set(c, { n: (compte.get(c)?.n || 0) + 1, e }); }
    for (const [c, { n, e }] of compte) if (n) res.push({ cle: c, avant: n < 0 ? e : undefined, apres: n > 0 ? e : undefined, fois: Math.abs(n) });
    return { genre: 'liste', changements: res };
  }
  return { genre: 'forme', changements: [{ cle: '(forme)', avant: a, apres: b }] };
}
function appliquerCollection(base, genre, changements) {
  if (genre === 'dictionnaire') {
    const r = { ...(base || {}) };
    for (const c of changements) { if (c.apres === undefined) delete r[c.cle]; else r[c.cle] = copie(c.apres); }
    return r;
  }
  if (genre === 'liste-id') {
    const r = [...(base || [])];
    for (const c of changements) {
      const i = r.findIndex((e) => String(e.id) === c.cle);
      if (c.apres === undefined) { if (i >= 0) r.splice(i, 1); } else if (i >= 0) r[i] = copie(c.apres); else r.push(copie(c.apres));
    }
    return r;
  }
  const r = [...(base || [])];
  for (const c of changements) for (let n = 0; n < (c.fois || 1); n++) {
    if (c.apres === undefined) { const i = r.findIndex((e) => canon(e) === c.cle); if (i >= 0) r.splice(i, 1); } else r.push(copie(c.apres));
  }
  return r;
}

// ------------------------------------------------------------------ la fusion (pure : ne lit ni n'écrit aucun fichier)
/**
 * avant  : la vérité d'avant les zones
 * zones  : [{ id, nom?, secteurs:[ids des quartiers], verite: la vérité modifiée par l'arbitre de zone }]
 * decoupage : [{ id, secteurs }] des zones qui ne sont pas fusionnées ici (pour dire où entre un pion qui sort)
 * forcer : les zones dont les changements refusés passent quand même (et qui l'emportent en cas de double écriture)
 * Rend { ok, verite (la vérité fusionnée, ou null s'il y a un refus), refus:[…], zones:[…], sorties:[…], avertissements:[…] }
 */
export function fusionner(avant, zones, { forcer = [], decoupage = [] } = {}) {
  const force = new Set(forcer), refus = [], avertissements = [], sorties = [];
  const refuser = (zone, genre, objet, texte, detail) => refus.push({ zone, genre, objet, texte, message: texte, ...(detail ? { detail } : {}) });
  const zoneDe = new Map();   // quartier → zone
  for (const z of decoupage) for (const s of z.secteurs || []) zoneDe.set(s, z.id);
  for (const z of zones) for (const s of z.secteurs || []) {
    if (zoneDe.has(s) && zoneDe.get(s) !== z.id) refuser(z.id, 'decoupage', s, `le quartier « ${s} » est à la fois dans ${zoneDe.get(s)} et dans ${z.id}`);
    else zoneDe.set(s, z.id);
  }
  const pionsAvant = new Map((avant.pions || []).map((p) => [p.id, p]));
  const rapports = new Map(zones.map((z) => [z.id, { id: z.id, nom: z.nom || z.id, secteurs: z.secteurs || [], pions: { changes: [], ajoutes: [], retires: [] }, secteurs_changes: [], portes: [], partagees: {}, montantes: [], normalisations: 0, force: force.has(z.id) }]));
  // les écritures retenues : cible → [{ zone, valeur, force }]
  const ecrit = { pions: new Map(), secteurs: new Map(), portes: new Map(), montantes: new Map() };
  const neutres = { pions: new Map(), secteurs: new Map(), portes: new Map() };   // repris sans propriétaire
  const partagees = new Map();   // clé → { genre, entrees: Map(cle → [{ zone, c }]) }
  const noter = (table, cle, zone, valeur, admis = true) => table.set(cle, [...(table.get(cle) || []), { zone, valeur, admis, force: force.has(zone) }]);
  const forcee = (zone, genre, objet, texte) => avertissements.push(`FORCÉ — ${texte}`);
  const retire = Symbol('retiré');

  for (const z of zones) {
    const v = z.verite, r = rapports.get(z.id), siens = new Set(z.secteurs || []), passe = force.has(z.id);
    if (!v || !Array.isArray(v.pions)) { refuser(z.id, 'illisible', 'etat/verite.json', `la zone ${z.id} n'a pas de vérité lisible (pas de liste « pions »)`); continue; }
    const ids = v.pions.map((p) => p.id);
    if (new Set(ids).size !== ids.length) { refuser(z.id, 'illisible', 'pions', `la vérité de la zone ${z.id} porte deux pions du même identifiant`); continue; }

    // --- les pions
    const apres = new Map(v.pions.map((p) => [p.id, p]));
    for (const [id, a] of pionsAvant) {
      const b = apres.get(id), sien = siens.has(a.secteur);
      if (!b) {
        noter(ecrit.pions, id, z.id, retire, sien || passe);
        if (sien || passe) r.pions.retires.push({ pion: id, ...(sien ? {} : { force: true }) });
        if (!sien) (passe ? forcee : refuser)(z.id, 'pion-etranger', id, `la zone ${z.id} retire le pion ${id}, qui n'était pas chez elle (il était à « ${a.secteur ?? 'nulle part'} »${zoneDe.has(a.secteur) ? `, zone ${zoneDe.get(a.secteur)}` : ''})`);
        continue;
      }
      const ch = champsChanges(a, b);
      if (!ch.length) continue;
      const reels = ch.filter((c) => !(c.avant === undefined && NORMALISATION.includes(c.champ)));
      if (!reels.length) { neutres.pions.set(id, { ...(neutres.pions.get(id) || {}), ...Object.fromEntries(ch.map((c) => [c.champ, c.apres])) }); r.normalisations++; continue; }
      noter(ecrit.pions, id, z.id, b, sien || passe);
      if (sien || passe) {
        r.pions.changes.push({ pion: id, champs: ch.map((c) => ({ champ: c.champ, avant: c.avant ?? null, apres: c.apres ?? null })), ...(sien ? {} : { force: true }) });
        if (sien && b.secteur !== a.secteur && !siens.has(b.secteur)) sorties.push({ zone: z.id, pion: id, nom: b.nom || a.nom || id, de: a.secteur, vers: b.secteur ?? null, zone_d_arrivee: zoneDe.get(b.secteur) || null });
      }
      if (!sien) (passe ? forcee : refuser)(z.id, 'pion-etranger', id, `la zone ${z.id} change le pion ${id}, qui n'était pas chez elle (il était à « ${a.secteur ?? 'nulle part'} »${zoneDe.has(a.secteur) ? `, zone ${zoneDe.get(a.secteur)}` : ''}) : ${reels.map((c) => `${c.champ} ${court(c.avant)} → ${court(c.apres)}`).join(' ; ')}`, reels);
    }
    for (const [id, b] of apres) {
      if (pionsAvant.has(id)) continue;
      const sien = siens.has(b.secteur);
      noter(ecrit.pions, id, z.id, b, sien || passe);
      if (sien || passe) { r.pions.ajoutes.push({ pion: id, secteur: b.secteur ?? null, ...(sien ? {} : { force: true }) }); }
      if (!sien) (passe ? forcee : refuser)(z.id, 'pion-etranger', id, `la zone ${z.id} ajoute le pion ${id} à « ${b.secteur ?? 'nulle part'} », hors de ses quartiers`);
    }

    // --- l'état des quartiers et les portes
    const possedes = [
      ['secteurs', 'quartier', (cle) => siens.has(cle), r.secteurs_changes],
      ['portes', 'porte', (cle, e) => siens.has(e?.dedans) || siens.has(e?.dehors), r.portes],
    ];
    for (const [nomCle, mot, estSien, liste] of possedes) {
      const { genre, changements } = changementsCollection(avant[nomCle], v[nomCle]);
      if (genre !== 'dictionnaire') { if (changements.length) refuser(z.id, 'forme', nomCle, `la zone ${z.id} a changé la forme de « ${nomCle} »`); continue; }
      for (const c of changements) {
        const sien = estSien(c.cle, c.avant || c.apres);
        if (!sien && c.avant === undefined) { neutres[nomCle].set(c.cle, [...(neutres[nomCle].get(c.cle) || []), { zone: z.id, valeur: c.apres }]); r.normalisations++; continue; }
        noter(ecrit[nomCle], c.cle, z.id, c.apres === undefined ? retire : c.apres, sien || passe);
        if (sien || passe) {
          liste.push({ [mot]: c.cle, champs: estObjet(c.avant) && estObjet(c.apres) ? champsChanges(c.avant, c.apres).map((x) => ({ champ: x.champ, avant: x.avant ?? null, apres: x.apres ?? null })) : [{ champ: '(entier)', avant: c.avant ?? null, apres: c.apres ?? null }], ...(sien ? {} : { force: true }) });
        }
        if (!sien) (passe ? forcee : refuser)(z.id, `${mot}-etranger`, c.cle, `la zone ${z.id} change ${mot === 'porte' ? 'la porte' : 'le quartier'} « ${c.cle} », qui n'est pas à elle${nomCle === 'secteurs' && zoneDe.has(c.cle) ? ` (zone ${zoneDe.get(c.cle)})` : ''} : ${court(c.avant)} → ${court(c.apres)}`);
      }
    }

    // --- le reste des clés de premier niveau
    for (const cle of new Set([...Object.keys(avant), ...Object.keys(v)])) {
      if (cle === 'pions' || cle === 'secteurs' || cle === 'portes') continue;
      if (PARTAGEES.includes(cle)) {
        const { genre, changements } = changementsCollection(avant[cle], v[cle]);
        if (genre === 'forme') { refuser(z.id, 'forme', cle, `la zone ${z.id} a changé la forme de « ${cle} »`); continue; }
        const t = partagees.get(cle) || { genre, entrees: new Map() };
        if (t.genre !== genre) { refuser(z.id, 'forme', cle, `« ${cle} » n'a pas la même forme dans la zone ${z.id} que dans les autres`); continue; }
        partagees.set(cle, t);
        for (const c of changements) t.entrees.set(c.cle, [...(t.entrees.get(c.cle) || []), { zone: z.id, c, force: passe }]);
        if (changements.length) r.partagees[cle] = changements.map((c) => ({ entree: genre === 'liste' ? court(c.avant ?? c.apres) : c.cle, cle: c.cle, quoi: c.avant === undefined ? 'ajoutée' : c.apres === undefined ? 'retirée' : 'changée', ...(genre === 'liste' ? {} : { avant: c.avant ?? null, apres: c.apres ?? null }) }));
        continue;
      }
      if (pareil(avant[cle], v[cle])) continue;
      if (MONTANTES.includes(cle)) { noter(ecrit.montantes, cle, z.id, v[cle] === undefined ? retire : v[cle]); r.montantes.push({ cle, avant: avant[cle] ?? null, apres: v[cle] ?? null }); continue; }
      if (passe) { noter(ecrit.montantes, cle, z.id, v[cle] === undefined ? retire : v[cle]); r.montantes.push({ cle, avant: avant[cle] ?? null, apres: v[cle] ?? null, force: true }); }
      (passe ? forcee : refuser)(z.id, 'cle-globale', cle, `la zone ${z.id} change la clé globale « ${cle} » : ${court(avant[cle])} → ${court(v[cle])}`);
    }
  }

  // --- les doubles écritures : un même pion, quartier, porte ou drapeau écrit par deux zones
  const trancher = (table, mot, tolererIdentique) => {
    const gagnants = new Map();
    for (const [cle, l] of table) {
      let g = l.find((e) => e.admis) || l[0];
      if (l.length > 1) {
        const forces = l.filter((e) => e.force);
        const identiques = l.every((e) => e.valeur === l[0].valeur || (typeof e.valeur !== 'symbol' && typeof l[0].valeur !== 'symbol' && pareil(e.valeur, l[0].valeur)));
        if (forces.length === 1) { g = forces[0]; avertissements.push(`${mot} « ${cle} » écrit par ${l.map((e) => e.zone).join(' et ')} : la zone forcée ${g.zone} l'emporte`); }
        else if (!(tolererIdentique && identiques)) refuser(l.map((e) => e.zone).join('+'), 'double-ecriture', cle, `${mot} « ${cle} » est changé par deux zones : ${l.map((e) => e.zone).join(' et ')}`);
      }
      gagnants.set(cle, g);
    }
    return gagnants;
  };
  const gPions = trancher(ecrit.pions, 'le pion', false), gSecteurs = trancher(ecrit.secteurs, 'le quartier', false);
  const gPortes = trancher(ecrit.portes, 'la porte', false), gMontantes = trancher(ecrit.montantes, 'la clé', true);
  const gPartagees = new Map();
  for (const [cle, t] of partagees) {
    const retenus = [];
    for (const [entree, l] of t.entrees) {
      let g = l[0];
      const identiques = l.every((e) => pareil(e.c.apres, l[0].c.apres) && (e.c.fois || 1) === (l[0].c.fois || 1));
      if (l.length > 1) {
        const forces = l.filter((e) => e.force);
        if (identiques) { if (t.genre === 'liste') avertissements.push(`« ${cle} » : la même entrée ${l[0].c.apres === undefined ? 'retirée' : 'ajoutée'} par ${l.map((e) => e.zone).join(' et ')}, comptée une fois`); }
        else if (forces.length === 1) { g = forces[0]; avertissements.push(`« ${cle} », entrée « ${court(entree)} » écrite par ${l.map((e) => e.zone).join(' et ')} : la zone forcée ${g.zone} l'emporte`); }
        else refuser(l.map((e) => e.zone).join('+'), 'double-ecriture', `${cle} / ${court(entree)}`, `l'entrée « ${court(entree)} » de « ${cle} » est changée de deux façons par ${l.map((e) => e.zone).join(' et ')}`);
      }
      retenus.push(g.c);
    }
    gPartagees.set(cle, { genre: t.genre, changements: retenus });
  }

  for (const s of sorties) avertissements.push(`sortie de zone : ${s.nom} (${s.pion}) quitte ${s.zone} par « ${s.de} » → « ${s.vers ?? 'nulle part'} »${s.zone_d_arrivee ? `, et entre dans ${s.zone_d_arrivee}, dont l'arbitre ne l'a pas vu venir` : ''}`);

  const rendu = { ok: !refus.length, verite: null, refus, zones: [...rapports.values()], sorties, avertissements };
  if (refus.length) return rendu;

  // --- construire la vérité fusionnée, en partant d'« avant »
  const res = copie(avant);
  res.pions = [];
  for (const p of avant.pions || []) {
    const g = gPions.get(p.id);
    if (g) { if (g.valeur !== retire) res.pions.push(copie(g.valeur)); continue; }
    res.pions.push({ ...copie(p), ...copie(neutres.pions.get(p.id) || {}) });
  }
  for (const [id, g] of gPions) if (!pionsAvant.has(id) && g.valeur !== retire) res.pions.push(copie(g.valeur));
  for (const [nomCle, gagnants] of [['secteurs', gSecteurs], ['portes', gPortes]]) {
    const creee = zones.some((z) => z.verite?.[nomCle] !== undefined);
    if (avant[nomCle] === undefined && !creee) continue;
    const d = { ...(res[nomCle] || {}) };
    for (const [cle, l] of neutres[nomCle]) {
      if (gagnants.has(cle)) continue;
      if (!l.every((e) => pareil(e.valeur, l[0].valeur))) avertissements.push(`« ${nomCle}.${cle} » créé de deux façons par ${l.map((e) => e.zone).join(' et ')} sans propriétaire : la première est gardée`);
      d[cle] = copie(l[0].valeur);
    }
    for (const [cle, g] of gagnants) { if (g.valeur === retire) delete d[cle]; else d[cle] = copie(g.valeur); }
    res[nomCle] = d;
  }
  for (const cle of PARTAGEES) {
    const t = gPartagees.get(cle), premiere = zones.find((z) => z.verite?.[cle] !== undefined)?.verite[cle];
    if (avant[cle] === undefined && premiere === undefined) continue;
    const base = avant[cle] !== undefined ? copie(avant[cle]) : Array.isArray(premiere) ? [] : {};
    res[cle] = t ? appliquerCollection(base, t.genre, t.changements) : base;
  }
  for (const [cle, g] of gMontantes) { if (g.valeur === retire) delete res[cle]; else res[cle] = copie(g.valeur); }
  rendu.verite = res;
  return rendu;
}

// ------------------------------------------------------------------ sur le disque
const lireJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const lireOuNul = (f) => { try { return lireJson(f); } catch { return null; } };
const deuxChiffres = (n) => String(n).padStart(2, '0');
const attendre = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// Écriture atomique : le serveur et la page lisent la vérité pendant ce temps, ils ne doivent jamais voir un fichier à moitié écrit.
function ecrireAtomique(f, texte) {
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, texte);
  for (let i = 0; ; i++) {
    try { fs.renameSync(tmp, f); return; } catch (e) {
      if (i >= 40 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) { fs.rmSync(tmp, { force: true }); throw e; }
      attendre(25);   // sous Windows, un lecteur qui tient le fichier ouvert fait échouer le renommage : on réessaie
    }
  }
}
// Une seule fusion à la fois sur un tour (deux zones peuvent finir en même temps).
function sousVerrou(dossier, f) {
  fs.mkdirSync(dossier, { recursive: true });
  const v = path.join(dossier, 'fusion.verrou'), fin = Date.now() + 15000;
  for (;;) {
    try { fs.closeSync(fs.openSync(v, 'wx')); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      try { if (Date.now() - fs.statSync(v).mtimeMs > 30000) { fs.rmSync(v, { force: true }); continue; } } catch { continue; }
      if (Date.now() > fin) throw new Error(`une autre fusion est en cours sur ce tour (${v})`);
      attendre(50);
    }
  }
  try { return f(); } finally { fs.rmSync(v, { force: true }); }
}

// Ce qu'il faut lire pour un tour : l'index, « avant », la vérité du projet, le registre fusion.json.
function lireTour(racine, tour) {
  racine = path.resolve(racine);
  if (tour === undefined || tour === null) tour = lireJson(path.join(racine, 'partie.json')).echelles?.ville?.tour;
  const dossier = path.join(racine, 'atelier', 'zones', `tour-${deuxChiffres(tour)}`), rel = (f) => path.relative(racine, f).replace(/\\/g, '/');
  const t = { racine, tour, dossier, rel, refus: [], fVerite: path.join(racine, 'etat', 'verite.json'), fAvant: path.join(dossier, 'avant', 'etat', 'verite.json'), fFusion: path.join(dossier, 'fusion.json') };
  t.refuser = (genre, objet, texte, zone = null) => t.refus.push({ zone, genre, objet, texte, message: texte });
  t.index = lireOuNul(path.join(dossier, 'index.json')); t.avant = lireOuNul(t.fAvant); t.projet = lireOuNul(t.fVerite); t.derniere = lireOuNul(t.fFusion);
  if (!t.index || !Array.isArray(t.index.zones)) t.refuser('illisible', 'index.json', `${rel(path.join(dossier, 'index.json'))} est absent ou n'a pas de liste « zones »`);
  if (!t.avant || !Array.isArray(t.avant.pions)) t.refuser('illisible', 'avant', `${rel(t.fAvant)} est absent ou illisible`);
  if (!t.projet || !Array.isArray(t.projet.pions)) t.refuser('illisible', 'etat/verite.json', `${rel(t.fVerite)} est absent ou illisible`);
  t.eAvant = t.avant ? empreinte(t.avant) : null; t.eProjet = t.projet ? empreinte(t.projet) : null;
  // le registre ne vaut que pour la même vérité d'« avant »
  t.registre = t.derniere?.empreintes?.avant === t.eAvant && t.derniere?.empreintes?.apres ? t.derniere : null;
  t.dossierZone = (z) => {
    const c = [z.dossier && path.resolve(dossier, z.dossier), z.dossier && path.resolve(racine, z.dossier), path.join(dossier, z.id)].filter(Boolean);
    return c.find((d) => fs.existsSync(path.join(d, 'etat', 'verite.json'))) || c.find((d) => fs.existsSync(d)) || c[0];
  };
  t.secteursDe = (z) => { const fiche = lireOuNul(path.join(t.dossierZone(z), 'zone.json')); return fiche?.secteurs || fiche?.quartiers || z.secteurs || z.quartiers; };
  t.recitDe = (z) => { try { return fs.readFileSync(path.join(t.dossierZone(z), 'resultat.md'), 'utf8').replace(/^﻿/, '').trim() || null; } catch { return null; } };
  // une zone prête à fusionner, ou null (et un refus)
  t.lireZone = (z) => {
    const d = t.dossierZone(z), fiche = lireOuNul(path.join(d, 'zone.json')), secteurs = t.secteursDe(z), verite = lireOuNul(path.join(d, 'etat', 'verite.json'));
    if (!Array.isArray(secteurs)) { t.refuser('illisible', z.id, `la zone ${z.id} n'a pas de quartiers (ni ${rel(path.join(d, 'zone.json'))}, ni l'index)`, z.id); return null; }
    if (!verite) { t.refuser('illisible', z.id, `la zone ${z.id} n'a pas rendu de vérité lisible (${rel(path.join(d, 'etat', 'verite.json'))})`, z.id); return null; }
    return { id: z.id, nom: fiche?.nom || z.nom || z.id, secteurs, verite, recit: t.recitDe(z), dossier: rel(d) };
  };
  return t;
}
// Ce qu'une zone a écrit, pour le registre : c'est à cela qu'on reconnaît un conflit avec une zone déjà fusionnée.
const ciblesDe = (z) => ({
  pions: [...z.pions.changes, ...z.pions.ajoutes, ...z.pions.retires].map((x) => x.pion),
  secteurs: z.secteurs_changes.map((x) => x.quartier), portes: z.portes.map((x) => x.porte), cles: z.montantes.map((x) => x.cle),
  ...Object.fromEntries(Object.entries(z.partagees).map(([cle, l]) => [`partagees:${cle}`, l.map((x) => x.cle)])),
});
const inscrire = (z, lue, quand) => ({ quand, empreinte: empreinte(lue.verite), ...(z.force ? { force: true } : {}), cibles: ciblesDe(z) });
// resultats.md : les récits des zones déjà fusionnées, complété à chaque zone qui finit.
function ecrireRecits(t, registre) {
  const faites = registre.appliquees || {}, zones = t.index.zones;
  const reste = zones.filter((z) => !faites[z.id]);
  const texte = [`# Tour ${t.tour} — ce qui s'est passé dans chaque zone`, '',
    reste.length ? `_${zones.length - reste.length} zone(s) fusionnée(s) sur ${zones.length} ; encore en cours : ${reste.map((z) => z.id).join(', ')}._` : `_Les ${zones.length} zone(s) sont fusionnées._`, '',
    ...(registre.sorties?.length ? ['## Sorties de zone (à reprendre par l\'arbitre principal)', '', ...registre.sorties.map((s) => `- ${s.nom} (${s.pion}) a quitté ${s.zone} : « ${s.de} » → « ${s.vers ?? 'nulle part'} »${s.zone_d_arrivee ? ` — entre dans ${s.zone_d_arrivee}, dont l'arbitre ne l'a pas vu venir` : ''}`), ''] : []),
    ...zones.flatMap((z) => [`## ${z.nom || z.id} (${z.id})`, '', faites[z.id] ? t.recitDe(z) || '_(pas de resultat.md pour cette zone)_' : '_(zone encore en cours)_', '']),
  ].join('\n');
  ecrireAtomique(path.join(t.dossier, 'resultats.md'), texte);
}
const LISEZ_MOI = "ARBITRE SEUL. La fusion des zones du tour, faite par outils/fusion-zones.mjs : ce qui a été repris de chaque zone dans etat/verite.json (« appliquees » : le registre, zone par zone), les pions sortis de leur zone, les refus.";
// Après un refus : si un registre vit déjà (des zones sont fusionnées), on le garde et l'on y note le refus ; sinon on écrit le rapport du refus.
function ecrireRefus(t, rapport, mode) {
  fs.mkdirSync(t.dossier, { recursive: true });
  const o = t.registre ? { ...t.registre, dernier_refus: { quand: rapport.quand, mode, refus: rapport.refus } } : rapport;
  ecrireAtomique(t.fFusion, JSON.stringify(o, null, 2) + '\n');
}

/**
 * Fusionne TOUTES les zones du tour d'un coup dans etat/verite.json du projet, en repartant d'« avant ».
 * { racine, tour, essai, forcer:[ids], seulement:[ids] } → le rapport écrit dans fusion.json (avec « ok » et « texte »).
 */
export function fusionnerZones({ racine = process.env.WARGAME_RACINE || ICI, tour, essai = false, forcer = [], seulement = [] } = {}) {
  const faire = () => {
    const t = lireTour(racine, tour);
    if (t.avant && t.projet && t.eProjet !== t.eAvant && !(t.registre && t.registre.empreintes.apres === t.eProjet))
      t.refuser('verite-changee', 'etat/verite.json', `la vérité du projet (${t.eProjet}) n'est plus celle d'« avant » (${t.eAvant}), ni celle de la dernière fusion de ce tour : quelqu'un a écrit entre-temps. Recopie-la dans ${t.rel(t.fAvant)} et refais les zones touchées, ou remets la vérité d'avant.`);
    for (const id of [...forcer, ...seulement].filter((x) => !(t.index?.zones || []).some((z) => z.id === x))) t.refuser('zone-inconnue', id, `la zone « ${id} » n'est pas dans l'index du tour`);
    // on repart d'« avant » : laisser de côté une zone déjà fusionnée la retirerait de la vérité
    if (seulement.length) for (const id of Object.keys(t.registre?.appliquees || {})) if (!seulement.includes(id)) t.refuser('deja-appliquee', id, `la zone ${id} est déjà fusionnée : --seulement ne peut pas la laisser de côté (ajoute-la à la liste, ou applique les autres une à une avec --zone)`, id);
    const zones = (t.index?.zones || []).filter((z) => !seulement.length || seulement.includes(z.id)).map(t.lireZone).filter(Boolean);
    const f = !t.refus.length ? fusionner(t.avant, zones, { forcer }) : { ok: false, verite: null, refus: [], zones: [], sorties: [], avertissements: [] };
    const tous = [...t.refus, ...f.refus], ok = !tous.length, quand = new Date().toISOString();
    for (const z of zones) if (!z.recit) f.avertissements.push(`la zone ${z.id} n'a pas de resultat.md`);
    const lue = (id) => zones.find((x) => x.id === id);
    const rapport = {
      _lisez_moi: LISEZ_MOI, tour: t.tour, quand, mode: 'toutes', ok, applique: ok && !essai,
      ...(forcer.length ? { zones_forcees: forcer } : {}), ...(seulement.length ? { seulement } : {}),
      empreintes: { avant: t.eAvant, projet: t.eProjet, apres: ok ? empreinte(f.verite) : null },
      appliquees: ok ? Object.fromEntries(f.zones.map((z) => [z.id, inscrire(z, lue(z.id), quand)])) : {},
      refus: tous, sorties: f.sorties, avertissements: f.avertissements,
      zones: f.zones.map((z) => ({ ...z, dossier: lue(z.id)?.dossier, recit: Boolean(lue(z.id)?.recit) })),
      calme: t.index?.calme || t.index?.calmes || null,
    };
    if (!essai) {
      if (ok) {
        ecrireAtomique(t.fVerite, JSON.stringify(f.verite, null, 2) + '\n');
        ecrireAtomique(t.fFusion, JSON.stringify(rapport, null, 2) + '\n');
        ecrireRecits(t, rapport);
      } else ecrireRefus(t, rapport, 'toutes');
    }
    rapport.texte = decrire(rapport, essai);
    return rapport;
  };
  return essai ? faire() : sousVerrou(path.join(path.resolve(racine), 'atelier', 'zones'), faire);
}

/**
 * Fusionne UNE zone, dès qu'elle est finie, sans attendre les autres : ses changements (comparés à « avant ») sont
 * posés sur la vérité du projet telle qu'elle est, qui a déjà reçu les zones finies plus tôt.
 * Le contrôle ne porte que sur ce qui est à la zone : ses pions et ses quartiers doivent être, dans le projet, encore
 * ceux d'« avant », et tout ce qu'elle change aussi. Sinon : conflit avec une zone déjà fusionnée (le registre de
 * fusion.json dit laquelle), ou quelqu'un a écrit entre-temps. Une zone ne se fusionne qu'une fois.
 * { racine, tour, zone, essai, forcer } → le rapport (avec « ok », « texte », « restantes », « complet »).
 */
export function appliquerZone({ racine = process.env.WARGAME_RACINE || ICI, tour, zone, essai = false, forcer = false } = {}) {
  const faire = () => {
    const t = lireTour(racine, tour), avertissements = [], quand = new Date().toISOString();
    const fiche = (t.index?.zones || []).find((z) => z.id === zone);
    if (t.index && !fiche) t.refuser('zone-inconnue', zone, `la zone « ${zone} » n'est pas dans l'index du tour`);
    const registre = t.registre || { appliquees: {}, zones: [], sorties: [], avertissements: [] };
    registre.appliquees ||= {};
    if (registre.appliquees[zone]) t.refuser('deja-appliquee', zone, `la zone ${zone} est déjà fusionnée (${registre.appliquees[zone].quand}) : on ne l'applique pas deux fois. Pour tout refaire depuis « avant » : la fusion de toutes les zones, sans --zone.`, zone);
    const lue = !t.refus.length ? t.lireZone(fiche) : null;
    const decoupage = lue ? t.index.zones.filter((z) => z.id !== zone).map((z) => ({ id: z.id, secteurs: t.secteursDe(z) || [] })) : [];
    const f = lue ? fusionner(t.avant, [lue], { forcer: forcer ? [zone] : [], decoupage }) : { ok: false, verite: null, refus: [], zones: [], sorties: [], avertissements: [] };
    let p = null;
    if (f.ok) {
      // --- poser les changements de la zone sur la vérité du projet, en vérifiant que rien de ce qu'elle touche n'a bougé
      p = copie(t.projet);
      const avant = t.avant, apres = f.verite, siens = new Set(lue.secteurs), conflits = new Map();
      const quiA = (type, cle) => Object.entries(registre.appliquees).find(([, a]) => a.cibles?.[type]?.includes(cle))?.[0] || null;
      const conflit = (type, cle, quoi) => { if (!conflits.has(`${type}|${cle}`)) conflits.set(`${type}|${cle}`, { type, cle, quoi, par: quiA(type, cle) }); };
      // un pion du projet est « encore celui d'avant » si rien n'y a changé, hors ce que les outils ajoutent d'eux-mêmes
      const intact = (a, q) => Boolean(q) && champsChanges(a, q).every((c) => c.avant === undefined && NORMALISATION.includes(c.champ));
      const place = new Map(p.pions.map((q) => [q.id, q])), aApres = new Map(apres.pions.map((b) => [b.id, b]));
      // le contrôle : les pions et les quartiers de la zone
      for (const a of avant.pions) if (siens.has(a.secteur) && !intact(a, place.get(a.id))) conflit('pions', a.id, `le pion ${a.id}, qui est à la zone`);
      for (const s of siens) if (avant.secteurs?.[s] !== undefined && !pareil(avant.secteurs[s], p.secteurs?.[s])) conflit('secteurs', s, `le quartier « ${s} », qui est à la zone`);
      // les pions
      for (const a of avant.pions) {
        const b = aApres.get(a.id), q = place.get(a.id);
        if (b && pareil(a, b)) continue;
        const ch = b ? champsChanges(a, b) : [];
        if (b && ch.every((c) => c.avant === undefined && NORMALISATION.includes(c.champ))) { if (q) for (const c of ch) if (q[c.champ] === undefined) q[c.champ] = copie(c.apres); continue; }
        if (!intact(a, q)) conflit('pions', a.id, `le pion ${a.id}`);
        const i = p.pions.findIndex((x) => x.id === a.id);
        if (!b) { if (i >= 0) p.pions.splice(i, 1); } else if (i >= 0) p.pions[i] = copie(b); else p.pions.push(copie(b));
      }
      const connus = new Set(avant.pions.map((a) => a.id));
      for (const b of apres.pions) {
        if (connus.has(b.id)) continue;
        const i = p.pions.findIndex((x) => x.id === b.id);
        if (i >= 0) { conflit('pions', b.id, `le pion nouveau ${b.id}, qui existe déjà`); p.pions[i] = copie(b); } else p.pions.push(copie(b));
      }
      // l'état des quartiers et les portes
      for (const [nomCle, estSien] of [['secteurs', (cle) => siens.has(cle)], ['portes', (cle, e) => siens.has(e?.dedans) || siens.has(e?.dehors)]]) {
        const ch = changementsCollection(avant[nomCle], apres[nomCle]).changements;
        if (apres[nomCle] !== undefined && p[nomCle] === undefined) p[nomCle] = {};
        for (const c of ch) {
          const ici = p[nomCle][c.cle];
          if (c.avant === undefined) {
            if (ici !== undefined && !pareil(ici, c.apres)) { if (!estSien(c.cle, c.apres)) continue; if (quiA(nomCle, c.cle)) conflit(nomCle, c.cle, `« ${nomCle}.${c.cle} »`); }
          } else if (!pareil(ici, c.avant) && !pareil(ici, c.apres)) conflit(nomCle, c.cle, `« ${nomCle}.${c.cle} »`);
          if (c.apres === undefined) delete p[nomCle][c.cle]; else p[nomCle][c.cle] = copie(c.apres);
        }
      }
      // les collections partagées, entrée par entrée
      for (const cle of PARTAGEES) {
        if (avant[cle] === undefined && apres[cle] === undefined) continue;
        const { genre, changements } = changementsCollection(avant[cle], apres[cle]), type = `partagees:${cle}`, gardes = [];
        for (const c of changements) {
          if (genre === 'liste') {
            const deja = quiA(type, c.cle);
            if (deja) avertissements.push(`« ${cle} » : la même entrée déjà ${c.apres === undefined ? 'retirée' : 'ajoutée'} par ${deja}, comptée une fois`); else gardes.push(c);
            continue;
          }
          const ici = genre === 'dictionnaire' ? p[cle]?.[c.cle] : (Array.isArray(p[cle]) ? p[cle] : []).find((e) => String(e?.id) === c.cle);
          if (!pareil(ici, c.avant) && !pareil(ici, c.apres)) conflit(type, c.cle, `l'entrée « ${court(c.cle)} » de « ${cle} »`);
          gardes.push(c);
        }
        p[cle] = appliquerCollection(p[cle] !== undefined ? p[cle] : Array.isArray(apres[cle]) ? [] : {}, genre, gardes);
      }
      // le reste : l'alarme, ou une clé globale d'une zone forcée
      for (const cle of new Set([...Object.keys(avant), ...Object.keys(apres)])) {
        if (cle === 'pions' || cle === 'secteurs' || cle === 'portes' || PARTAGEES.includes(cle) || pareil(avant[cle], apres[cle])) continue;
        if (!pareil(p[cle], avant[cle]) && !pareil(p[cle], apres[cle])) conflit('cles', cle, `la clé « ${cle} »`);
        if (apres[cle] === undefined) delete p[cle]; else p[cle] = copie(apres[cle]);
      }
      for (const c of conflits.values()) {
        const texte = c.par ? `${c.quoi} a déjà été changé par la zone ${c.par}, fusionnée plus tôt` : `${c.quoi} n'est plus, dans la vérité du projet, ce qu'il était « avant » : quelqu'un a écrit entre-temps`;
        if (forcer) avertissements.push(`FORCÉ — ${texte} : la zone ${zone} l'emporte`);
        else t.refuser(c.par ? 'conflit-zone-appliquee' : 'verite-changee', c.cle, `zone ${zone} : ${texte}`, zone);
      }
    }
    const tous = [...t.refus, ...f.refus], ok = !tous.length;
    if (lue && !lue.recit) avertissements.push(`la zone ${zone} n'a pas de resultat.md`);
    const z = f.zones[0] ? { ...f.zones[0], dossier: lue.dossier, recit: Boolean(lue.recit) } : null;
    const rapport = { tour: t.tour, quand, mode: 'zone', zone, ok, applique: ok && !essai, refus: tous, sorties: ok ? f.sorties : [], avertissements: [...f.avertissements, ...avertissements], zones: z ? [z] : [] };
    if (ok) {
      const nouveau = {
        ...registre, _lisez_moi: LISEZ_MOI, tour: t.tour, quand, mode: 'zone', ok: true, applique: true,
        empreintes: { avant: t.eAvant, projet: t.eProjet, apres: empreinte(p) },
        appliquees: { ...registre.appliquees, [zone]: inscrire(f.zones[0], lue, quand) },
        refus: [], sorties: [...(registre.sorties || []), ...f.sorties], avertissements: [...(registre.avertissements || []), ...rapport.avertissements],
        zones: [...(registre.zones || []).filter((x) => x.id !== zone), z], calme: t.index.calme || t.index.calmes || null,
      };
      delete nouveau.dernier_refus; delete nouveau.seulement;
      rapport.restantes = t.index.zones.map((x) => x.id).filter((id) => !nouveau.appliquees[id]);
      rapport.complet = !rapport.restantes.length;
      rapport.empreintes = nouveau.empreintes;
      if (!essai) {
        ecrireAtomique(t.fVerite, JSON.stringify(p, null, 2) + '\n');
        ecrireAtomique(t.fFusion, JSON.stringify(nouveau, null, 2) + '\n');
        ecrireRecits(t, nouveau);
      }
    } else if (!essai) ecrireRefus(t, { _lisez_moi: LISEZ_MOI, ...rapport, empreintes: { avant: t.eAvant, projet: t.eProjet, apres: null }, appliquees: {} }, 'zone');
    rapport.texte = decrire(rapport, essai);
    return rapport;
  };
  return essai ? faire() : sousVerrou(path.join(path.resolve(racine), 'atelier', 'zones'), faire);
}

// Le rapport en clair, pour la console et le journal du serveur.
export function decrire(r, essai = false) {
  const l = [];
  if (!r.ok) {
    l.push(`${essai ? 'ESSAI — ' : ''}Tour ${r.tour} : FUSION ${r.mode === 'zone' ? `DE LA ZONE ${r.zone} ` : ''}REFUSÉE, rien n'est écrit dans la vérité. ${r.refus.length} refus :`);
    for (const x of r.refus) l.push(`  ✗ [${x.genre}] ${x.texte}`);
    const fautives = [...new Set(r.refus.flatMap((x) => (x.zone || '').split('+')).filter(Boolean))];
    if (r.mode === 'zone') { if (!r.refus.some((x) => x.genre === 'deja-appliquee' || x.genre === 'zone-inconnue' || x.genre === 'illisible')) l.push('', `Après examen, elle peut passer quand même : --zone ${r.zone} --force-zone ${r.zone}.`); }
    else if (fautives.length) l.push('', `Après examen, une zone peut passer quand même : --force-zone ${fautives[0]}${fautives.length > 1 ? ` (ou ${fautives.slice(1).join(', ')})` : ''} ; ou n'en fusionner que certaines : --seulement <id>,<id>.`);
    return l.join('\n');
  }
  l.push(`${essai ? 'ESSAI (rien d\'écrit) — ' : ''}Tour ${r.tour} : ${r.zones.length} zone(s) fusionnée(s) dans etat/verite.json${r.mode === 'zone' ? (r.complet ? ' — toutes les zones du tour sont fusionnées' : ` — encore en cours : ${r.restantes.join(', ')}`) : ''}`);
  for (const z of r.zones) {
    const n = Object.values(z.partagees).reduce((a, b) => a + b.length, 0);
    l.push(`  ${z.id} — « ${z.nom} »${z.force ? ' (FORCÉE)' : ''} : ${z.pions.changes.length} pion(s) changé(s), ${z.pions.ajoutes.length} ajouté(s), ${z.pions.retires.length} retiré(s) ; ${z.secteurs_changes.length} quartier(s) ; ${z.portes.length} porte(s) ; ${n} entrée(s) partagée(s)${z.montantes.length ? ` ; ${z.montantes.map((m) => m.cle).join(', ')}` : ''}`);
  }
  for (const a of r.avertissements) l.push(`  ! ${a}`);
  return l.join('\n');
}

// ------------------------------------------------------------------ en ligne de commande
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2);
  const opt = (n) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : null; };
  const tous = (n) => argv.flatMap((a, i) => (a === '--' + n && argv[i + 1] ? argv[i + 1].split(',') : [])).map((s) => s.trim()).filter(Boolean);
  try {
    const commun = { racine: opt('racine') || undefined, tour: opt('tour') !== null ? Number(opt('tour')) : undefined, essai: argv.includes('--essai') };
    const r = opt('zone') ? appliquerZone({ ...commun, zone: opt('zone'), forcer: tous('force-zone').includes(opt('zone')) }) : fusionnerZones({ ...commun, forcer: tous('force-zone'), seulement: tous('seulement') });
    console.log(r.texte);
    process.exitCode = r.ok ? 0 : 1;
  } catch (e) {
    console.error(`fusion-zones : ${e.message}`);
    process.exitCode = 2;
  }
}
