#!/usr/bin/env node
// L'itinéraire d'un lieu du château à un autre, par les liaisons du plan (plan.liens).
//
//   node outils/chemin-chateau.mjs <de> <vers> [options]
//   node outils/chemin-chateau.mjs --voisins <lieu>
//
// <de>, <vers> : l'identifiant ou le nom d'un lieu (un nom porté par plusieurs lieux est refusé : donner l'identifiant).
//
//   --camp arbitre|noirs|verts   ne passe que par les lieux que ce camp connaît (connu_de). Défaut : arbitre, qui voit
//                                TOUT, secrets compris — ne jamais montrer tel quel à un joueur.
//   --connus a,b,c               lieux connus en plus (un détachement guidé par un informateur) ; à joindre à --camp
//   --hommes N                   cherche le chemin où la troupe ENTIÈRE passe le plus vite (marche + file au goulot),
//                                et dit combien sont passés en une heure
//   --fermees a,b / --ouvertes a,b   l'état des portes pour ce calcul (sinon celui noté dans le plan : etat)
//   --eviter a,b                 lieux où l'on ne passe pas (tenus par l'ennemi, en feu)
//   --escalade                   permet les échelles de siège (liaisons d'escalade), interdites sinon
//   --minutes M                  la durée comptée pour « combien sont arrivés » (défaut 60 : une passe)
//   --sans-lumiere               sous terre sans lanternes : moitié moins vite, moitié moins de débit
//
// Une porte fermée, barrée, murée ou à la herse coupe le passage. Si tout chemin est coupé, la commande donne celui
// qu'on aurait en forçant les portes, et les nomme.
// Rien n'est précalculé : une centaine de lieux se parcourt à la demande, et rien n'est écrit qui dirait à un camp
// les passages qu'il ignore. Les chiffres viennent de regles/donjon-rouge-2.md, § 2.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lire = (rel) => JSON.parse(fs.readFileSync(path.join(RACINE, ...rel.split('/')), 'utf8'));
const norme = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^(le |la |les |l['’])/, '').trim();

const VITESSE = { surface: 70, sous: 35, echelle: 6 };      // mètres par minute, en colonne
// hommes par heure et par homme de front : une porte ou un pont de plain-pied, un escalier ou un couloir, sous terre
const DEBIT = { porte: 600, surface: 200, sous: 100, echelle: 30 };
const FERMEES = new Set(['fermee', 'barree', 'muree', 'herse']);

export function chemin(plan, de, vers, o = {}) {
  const { camp = 'arbitre', hommes = 0, connus = [], fermees = [], ouvertes = [], eviter = [], escalade = false, sansLumiere = false, minutes = 60 } = o;
  const su = new Set(connus), connu = (l) => camp === 'arbitre' || !Array.isArray(l.connu_de) || l.connu_de.includes(camp) || su.has(l.id);
  const lieux = new Map(plan.lieux.filter(connu).map((l) => [l.id, l]));
  const trouver = (nom) => {
    if (lieux.has(nom)) return lieux.get(nom);
    const t = [...lieux.values()].filter((x) => norme(x.nom) === norme(nom));
    if (t.length > 1) throw new Error(`« ${nom} » désigne ${t.length} lieux : ${t.map((x) => x.id).join(', ')}. Donner l'identifiant.`);
    return t[0];
  };
  let A, B; try { A = trouver(de); B = trouver(vers); } catch (e) { return { erreur: e.message }; }
  if (!A || !B) return { erreur: `Lieu inconnu${camp === 'arbitre' ? '' : ' de ce camp'} : ${!A ? de : vers}` };
  for (const id of [...fermees, ...ouvertes, ...eviter, ...connus]) if (!plan.lieux.some((l) => l.id === id)) return { erreur: `Lieu inconnu dans les options : ${id}` };
  const F = new Set(fermees), O = new Set(ouvertes), E = new Set(eviter), n = Math.max(0, Number(hommes) || 0), nuit = sansLumiere ? 0.5 : 1;
  const fermee = (l) => l.genre === 'porte' && !O.has(l.id) && (F.has(l.id) || FERMEES.has(l.etat));
  const debitLieu = (l) => (l.genre === 'echelle' ? DEBIT.echelle : !l.front ? Infinity : l.niveau === 'sous' ? l.front * DEBIT.sous * nuit : l.front * (l.genre === 'porte' ? DEBIT.porte : DEBIT.surface));
  const aretes = [];
  for (const x of plan.liens || []) {
    const a = lieux.get(x.de), b = lieux.get(x.vers);
    if (!a || !b || (x.escalade && !escalade)) continue;
    const sous = a.niveau === 'sous' || b.niveau === 'sous', ech = a.genre === 'echelle' || b.genre === 'echelle' || x.escalade;
    const min = x.m / (ech ? VITESSE.echelle : sous ? VITESSE.sous * nuit : VITESSE.surface);
    const debit = x.debit ?? (x.front ? x.front * (sous ? DEBIT.sous * nuit : DEBIT.surface) : Infinity);
    aretes.push({ de: a.id, vers: b.id, m: x.m, min, debit, front: x.front || null, escalade: !!x.escalade });
    if (x.sens !== 'aller') aretes.push({ de: b.id, vers: a.id, m: x.m, min, debit, front: x.front || null, escalade: false });
  }
  // le plus court en temps de marche, en n'empruntant que ce qui débite au moins `seuil` hommes à l'heure
  const chercher = (seuil, malgrePortes) => {
    const cout = new Map([[A.id, 0]]), avant = new Map(), faits = new Set();
    for (;;) {
      let u = null; for (const [id, c] of cout) if (!faits.has(id) && (u == null || c < cout.get(u))) u = id;
      if (u == null || u === B.id) break;
      faits.add(u);
      for (const e of aretes) {
        if (e.de !== u) continue;
        const l = lieux.get(e.vers);
        if (E.has(l.id) || (!malgrePortes && fermee(l)) || e.debit < seuil || (l.id !== B.id && debitLieu(l) < seuil)) continue;
        const c = cout.get(u) + e.min;
        if (c < (cout.get(e.vers) ?? Infinity)) { cout.set(e.vers, c); avant.set(e.vers, e); }
      }
    }
    if (!cout.has(B.id)) return null;
    const pas = []; for (let id = B.id; id !== A.id; id = avant.get(id).de) pas.unshift(avant.get(id));
    // indice : le rang, dans les étapes, du lieu où l'on bute (la file attend au lieu d'avant)
    // le lieu de départ ne bride pas ceux qui le quittent, sauf une échelle : on y est déjà à la file
    let debit = A.genre === 'echelle' ? debitLieu(A) : Infinity, goulot = Number.isFinite(debit) ? { nom: A.nom, front: 1, par_heure: debit, indice: 0 } : null, metres = 0;
    const voir = (d, nom, front, indice) => { if (d < debit) { debit = d; goulot = { nom, front, par_heure: d, indice }; } };
    pas.forEach((p, i) => { const l = lieux.get(p.vers); metres += p.m; voir(p.debit, (p.escalade ? 'échelles vers ' : 'passage vers ') + l.nom, p.front || 1, i + 1); voir(debitLieu(l), l.nom, l.genre === 'echelle' ? 1 : l.front, i + 1); });
    const marche = cout.get(B.id);
    return { pas, metres, marche, debit, goulot, total: marche + (n && Number.isFinite(debit) ? (n / debit) * 60 : 0) };
  };
  const meilleur = (malgrePortes) => {
    let r = chercher(0, malgrePortes); if (!r || !n) return r;
    // avec une troupe : essayer aussi chaque chemin qui évite les goulots plus étroits qu'un seuil, garder le plus rapide pour tous
    const seuils = [...new Set([...aretes.map((e) => e.debit), ...[...lieux.values()].map(debitLieu)].filter(Number.isFinite))].sort((x, y) => x - y);
    for (const sv of seuils) { const c = chercher(sv + 1e-9, malgrePortes); if (c && c.total < r.total - 0.5) r = c; }
    return r;
  };
  let r = meilleur(false), coupe = false;
  if (!r) { r = meilleur(true); coupe = !!r; }
  if (!r) return { erreur: `Aucun passage${camp === 'arbitre' ? '' : ' connu de ce camp'} de « ${A.nom} » à « ${B.nom} »${E.size ? ' sans passer par les lieux à éviter' : ''}.` };
  const etapes = [{ id: A.id, nom: A.nom, ...(A.genre === 'echelle' ? { debit: debitLieu(A), cle: A.id } : {}) }], portes = [];
  for (const p of r.pas) { const l = lieux.get(p.vers); if (fermee(l)) portes.push(`${l.nom} (${F.has(l.id) ? 'fermée' : l.etat})`);
    // min : la marche de ce pas ; debit et cle : ce qui bride ce pas (le passage ou le lieu), pour partager un goulot entre deux troupes
    const dl = debitLieu(l), dp = Math.min(p.debit, dl);
    etapes.push({ id: l.id, nom: l.nom, m: p.m, min: p.min, ...(Number.isFinite(dp) ? { debit: dp, cle: dl <= p.debit ? l.id : [p.de, p.vers].sort().join('|') } : {}), ...(l.front ? { front: l.front } : {}), ...(p.escalade ? { escalade: true } : {}), ...(l.niveau === 'sous' ? { sous: true } : {}), ...(Array.isArray(l.connu_de) ? { secret: true } : {}) }); }
  const avis = [A, B].filter((l) => l.entree).map((l) => `« ${l.nom} » désigne le bâtiment entier (murs, créneaux, toits) ; sa pièce d'entrée est ${l.entree}.`);
  const marche = Math.ceil(r.marche), fini = Number.isFinite(r.debit);
  return { de: A.nom, vers: B.nom, camp, metres: r.metres, minutes_de_marche: marche, goulot: r.goulot, etapes, avis, coupe,
    ...(n ? { hommes: n, minutes_pour_tous: Math.ceil(r.total), minutes_comptees: minutes, arrives: Math.max(0, Math.min(n, fini ? Math.floor((r.debit * Math.max(0, minutes - r.marche)) / 60) : (r.marche <= minutes ? n : 0))) } : {}),
    ...(portes.length ? { portes_fermees: portes } : {}) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (nom) => { const i = args.indexOf('--' + nom); return i < 0 ? null : args.splice(i, 2)[1]; }, drapeau = (nom) => { const i = args.indexOf('--' + nom); if (i < 0) return false; args.splice(i, 1); return true; };
  const liste = (nom) => (opt(nom) || '').split(',').map((t) => t.trim()).filter(Boolean);
  const voisinsDe = opt('voisins'), camp = opt('camp') || 'arbitre', hommes = opt('hommes') || 0;
  const o = { camp, hommes, minutes: Number(opt('minutes')) || 60, connus: liste('connus'), fermees: liste('fermees'), ouvertes: liste('ouvertes'), eviter: liste('eviter'), escalade: drapeau('escalade'), sansLumiere: drapeau('sans-lumiere') };
  const fichier = process.env.PLAN_CHATEAU || lire('echelles/ville.json').fichiers?.chateau || 'donnees/donjon.json', plan = lire(fichier);
  if (!Array.isArray(plan.liens)) { console.error(`Le plan ${fichier} n'a pas de liaisons (plan.liens) : pas d'itinéraire possible.`); process.exit(1); }
  if (voisinsDe) {
    const su = new Set(o.connus), connu = (l) => camp === 'arbitre' || !Array.isArray(l.connu_de) || l.connu_de.includes(camp) || su.has(l.id), par = new Map(plan.lieux.map((l) => [l.id, l]));
    const l = par.get(voisinsDe); if (!l || !connu(l)) { console.error('Lieu inconnu : ' + voisinsDe); process.exit(1); }
    console.log(`${l.nom} (${l.id})${l.front ? ` [front ${l.front}]` : ''}${l.etat ? ` [${l.etat}]` : ''} touche :`);
    for (const x of plan.liens) { const autre = x.de === l.id ? x.vers : x.vers === l.id ? x.de : null, v = autre && par.get(autre); if (!v || !connu(v)) continue;
      console.log(`  ${v.id.padEnd(24)} ${String(x.m).padStart(4)} m  ${v.nom}${v.front ? ` [front ${v.front}]` : ''}${x.front ? ` [passage : front ${x.front}]` : ''}${x.escalade ? ' [ESCALADE]' : ''}${x.sens === 'aller' ? (x.de === l.id ? ' [sens unique : aller]' : ' [sens unique : on ne peut qu\'en venir]') : ''}${v.etat ? ` [${v.etat}]` : ''}${Array.isArray(v.connu_de) ? ' [SECRET]' : ''}`); }
    process.exit(0);
  }
  const [de, vers] = args.filter((a) => !a.startsWith('--'));
  if (!de || !vers) { console.error('Usage : node outils/chemin-chateau.mjs <de> <vers> [--camp c] [--connus a,b] [--hommes N] [--fermees a,b] [--ouvertes a,b] [--eviter a,b] [--escalade] [--sans-lumiere]\n        node outils/chemin-chateau.mjs --voisins <lieu>'); process.exit(1); }
  const r = chemin(plan, de, vers, o);
  if (r.erreur) { console.error(r.erreur); process.exit(1); }
  console.log(`${r.de} → ${r.vers}   (vu par : ${camp}${o.connus.length ? ' + ' + o.connus.length + ' lieux connus du détachement' : ''})`);
  for (const a of r.avis) console.log('  note : ' + a);
  if (r.coupe) console.log(`  PASSAGE COUPÉ par : ${r.portes_fermees.join(', ')} — voici le chemin si on les ouvre ou les force.`);
  r.etapes.forEach((e, i) => console.log(`  ${String(i).padStart(2)}. ${e.nom}${e.m ? `  (+${e.m} m)` : ''}${e.front ? `  [front ${e.front}]` : ''}${e.escalade ? '  [ESCALADE]' : ''}${e.sous ? '  [sous terre]' : ''}${e.secret ? '  [SECRET]' : ''}`));
  console.log(`  distance : ${r.metres} m — tête de colonne : ${r.minutes_de_marche} min`);
  console.log(r.goulot ? `  goulot : ${r.goulot.nom} (front ${r.goulot.front}) — ${r.goulot.par_heure} hommes à l'heure, sans combat` : '  aucun goulot : passage large');
  if (r.hommes) console.log(`  ${r.hommes} hommes : tous passés en ${r.minutes_pour_tous} min environ ; ${r.arrives} arrivés au bout de ${r.minutes_comptees} min`);
}
