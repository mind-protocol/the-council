// Le plan du château (donnees/donjon.json) : ses lieux, leurs coordonnées sur la carte, et de quoi y poster les troupes.
//
//   node outils/chateau.mjs                      liste tous les lieux, avec leur point (X, Y) sur la carte  (arbitre)
//   node outils/chateau.mjs noirs                ceux que ce camp connaît
//   node outils/chateau.mjs poster <pion> <lieu>[:effectif][:melee|tir][:vu] [<lieu>…]
//        écrit les `postes` du pion dans etat/verite.json et pose son x, y au point de son poste le plus nombreux.
//        Exemple : node outils/chateau.mjs poster n-debarq-4 escalier-est:200:melee premier-bout:100 gadoue:80
//        `vu` (pour un pion des Verts) : les Noirs voient ce détachement. Sans lieu : retire les postes du pion.
//   node outils/chateau.mjs porte <lieu> <etat> [--su-de noirs,verts]
//        l'état d'une porte : ouverte, fermee, barree, muree, feu, enfoncee, herse (ou « rien » pour l'effacer).
//        Écrit dans le plan (la vérité) ; avec --su-de, aussi dans ce que ces camps en savent (etat/chateau-<camp>.json).
//   node outils/chateau.mjs battre <lieu> <fraction> [--sape] [--su-de noirs,verts]
//        compte les points d'une porte ou d'une courtine battue (regles/donjon-rouge-2.md, « Enfoncer une porte ») : la fraction de la
//        passe, lue au tableau (1/2, 1/3, 0.25…), s'ajoute à ce qui est déjà noté ; à 1 elle cède (état « enfoncee » ; avec --sape,
//        en brèche : la herse n'y fait rien, les maçons ne la referment pas). « battre <lieu> 0 » dit où elle en est.
//   node outils/chateau.mjs connaitre <camp> <n>   ce camp apprend le trajet secret n, en entier (plans qui ont des trajets)
//   node outils/chateau.mjs lot <fichier>        PLUSIEURS COMMANDES EN UN APPEL : le fichier porte une commande par ligne, sans « node outils/chateau.mjs »
//        devant (poster …, porte …, connaitre …). Chemin relatif au projet. Elles sont faites dans l'ordre ; une ligne refusée est dite, les autres passent.
//        Exemple de fichier :   poster n-debarq-4 escalier-est:200:melee premier-bout:100
//                               porte porte-de-bronze enfoncee --su-de noirs,verts
//   Une image du château : node outils/photo-chateau.mjs <siège|arbitre>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const abs = (...p) => path.join(RACINE, ...p);
const lire = (...p) => JSON.parse(fs.readFileSync(abs(...p), 'utf8'));
const ecrire = (o, ...p) => fs.writeFileSync(abs(...p), JSON.stringify(o, null, 2) + '\n');
// le plan de la partie : echelles/ville.json, fichiers.chateau (variable PLAN_CHATEAU pour en lire un autre)
const FICHIER_PLAN = (process.env.PLAN_CHATEAU || lire('echelles', 'ville.json').fichiers?.chateau || 'donnees/donjon.json').split('/');
const plan = lire(...FICHIER_PLAN);
const moy = (pts) => [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];
export function pointLieu(l) {
  if (Array.isArray(l.monde)) return l.monde;
  if (l.ailleurs || !plan.monde) return null;
  const f = l.forme || {};
  const q = l.au_point || (f.rect ? [f.rect[0] + f.rect[2] / 2, f.rect[1] + f.rect[3] / 2] : f.cercle ? [f.cercle[0], f.cercle[1]] : f.poly ? moy(f.poly) : f.ligne ? moy(f.ligne) : null);
  return q ? [Math.round(plan.monde.origine[0] + plan.monde.echelle * q[0]), Math.round(plan.monde.origine[1] - plan.monde.echelle * q[1])] : null;
}
const ETATS = ['ouverte', 'fermee', 'barree', 'muree', 'feu', 'enfoncee', 'herse'];
const norme = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^(le |la |les |l')/, '').trim();
const trouver = (nom) => plan.lieux.find((l) => l.id === nom) || plan.lieux.find((l) => norme(l.nom) === norme(nom));
const fin = (m) => { console.error(m); process.exit(1); };

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'lot') {
  const { execFileSync } = await import('node:child_process');
  if (!args[0]) fin('usage : node outils/chateau.mjs lot <fichier> — une commande par ligne (poster …, porte …, connaitre …)');
  let lignes;
  try { lignes = fs.readFileSync(path.isAbsolute(args[0]) ? args[0] : abs(args[0]), 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')); } catch (e) { fin(`lot : fichier illisible (${e.message})`); }
  let refus = 0;
  for (const l of lignes) {
    const mots = (l.replace(/^node\s+\S*chateau\.mjs\s+/, '').match(/"[^"]*"|\S+/g) || []).map((m) => m.replace(/^"|"$/g, ''));
    if (!['poster', 'porte', 'battre', 'connaitre'].includes(mots[0])) { refus++; console.log(`REFUSÉ — ${l} : une ligne commence par poster, porte, battre ou connaitre`); continue; }
    try { process.stdout.write(execFileSync(process.execPath, [fileURLToPath(import.meta.url), ...mots], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })); }
    catch (e) { refus++; console.log(`REFUSÉ — ${l} : ${String(e.stderr || e.message).trim().split(/\r?\n/)[0]}`); }
  }
  console.log(`${lignes.length - refus} commande(s) faite(s) sur ${lignes.length}${refus ? `, ${refus} refusée(s) : corrige-les et relance-les seules` : ''}.`);
} else if (cmd === 'poster') {
  const [idPion, ...specs] = args;
  if (!idPion) fin('usage : node outils/chateau.mjs poster <pion> <lieu>[:effectif][:melee|tir][:vu] …');
  const verite = lire('etat', 'verite.json');
  const pion = verite.pions.find((p) => p.id === idPion);
  if (!pion) fin(`pion « ${idPion} » inconnu dans etat/verite.json`);
  const postes = specs.map((s) => {
    const [nom, ...opts] = s.split(':');
    const l = trouver(nom);
    if (!l) fin(`lieu « ${nom} » inconnu du plan. Lieux : ${plan.lieux.filter((x) => !x.sans_nom).map((x) => x.id).join(', ')}`);
    const p = { lieu: l.id };
    for (const o of opts) {
      if (/^\d+$/.test(o)) p.effectif = Number(o);
      else if (o === 'melee' || o === 'tir') p.engage = o;
      else if (o === 'vu') p.vu = true;
      else if (o) p.note = o;
    }
    const ancien = (pion.postes || []).find((q) => q.lieu === l.id);
    if (ancien?.note && !p.note) p.note = ancien.note;
    return p;
  });
  if (!postes.length) { delete pion.postes; ecrire(verite, 'etat', 'verite.json'); console.log(`${idPion} : postes retirés`); process.exit(0); }
  pion.postes = postes;
  const places = postes.map((p) => ({ p, pt: pointLieu(trouver(p.lieu)) })).filter((x) => x.pt);
  if (places.length) { const chef = places.reduce((a, b) => ((b.p.effectif || 0) > (a.p.effectif || 0) ? b : a)); pion.x = chef.pt[0]; pion.y = chef.pt[1]; }
  ecrire(verite, 'etat', 'verite.json');
  console.log(`${idPion} : ${postes.map((p) => `${p.lieu}${p.effectif ? ' ' + p.effectif : ''}${p.engage ? ' (' + p.engage + ')' : ''}${p.vu ? ' [vu]' : ''}`).join(' ; ')} — pion posé en ${pion.x}, ${pion.y}`);
} else if (cmd === 'porte') {
  const [nom, etat, ...reste] = args;
  const l = nom && trouver(nom);
  if (!l || !etat) fin('usage : node outils/chateau.mjs porte <lieu> <ouverte|fermee|barree|muree|feu|enfoncee|herse|rien> [--su-de noirs,verts]');
  if (etat !== 'rien' && !ETATS.includes(etat)) fin(`état « ${etat} » inconnu : ${ETATS.join(', ')}, ou rien`);
  if (etat === 'rien') delete l.etat; else l.etat = etat;
  ecrire(plan, ...FICHIER_PLAN);
  const i = reste.indexOf('--su-de'), camps = i >= 0 ? String(reste[i + 1] || '').split(',').filter(Boolean) : [];
  for (const camp of camps) {
    const f = ['etat', `chateau-${camp}.json`], su = fs.existsSync(abs(...f)) ? lire(...f) : { lieux: {} };
    su.lieux ||= {}; su.lieux[l.id] ||= {};
    if (etat === 'rien') delete su.lieux[l.id].etat; else su.lieux[l.id].etat = etat;
    ecrire(su, ...f);
  }
  console.log(`${l.id} (${l.nom}) : ${etat}${camps.length ? ' — su de ' + camps.join(', ') : ''}`);
} else if (cmd === 'battre') {
  // les points d'une porte battue : bélier, haches ou sape, à la fraction que donne le tableau pour la passe
  const [nom, brut, ...reste] = args;
  const l = nom && trouver(nom);
  const m = /^(\d+(?:[.,]\d+)?)(?:\/(\d+(?:[.,]\d+)?))?$/.exec(String(brut ?? ''));
  const num = (s) => Number(String(s).replace(',', '.'));
  const part = m ? num(m[1]) / (m[2] ? num(m[2]) : 1) : NaN;
  if (!l || !Number.isFinite(part) || part < 0 || part > 1) fin('usage : node outils/chateau.mjs battre <lieu> <fraction de la passe : 1/2, 1/3, 0.25, ou 0 pour lire> [--sape] [--su-de noirs,verts]');
  if (l.etat === 'enfoncee') fin(`${l.id} (${l.nom}) est déjà enfoncée${l.breche ? ' (en brèche)' : ''}.`);
  const sape = reste.includes('--sape');
  const avant = Number(l.points_battus) || 0, apres = Math.min(1, Math.round((avant + part) * 1000) / 1000);
  const cede = apres >= 0.999;
  if (part > 0) {
    l.points_battus = cede ? 1 : apres;
    if (sape) l.sapee = true;
    if (cede) { l.etat = 'enfoncee'; if (l.sapee) l.breche = true; }
    ecrire(plan, ...FICHIER_PLAN);
    const i = reste.indexOf('--su-de'), camps = cede && i >= 0 ? String(reste[i + 1] || '').split(',').filter(Boolean) : [];
    for (const camp of camps) {
      const f = ['etat', `chateau-${camp}.json`], su = fs.existsSync(abs(...f)) ? lire(...f) : { lieux: {} };
      su.lieux ||= {}; su.lieux[l.id] ||= {}; su.lieux[l.id].etat = 'enfoncee';
      ecrire(su, ...f);
    }
  }
  const pc = (x) => Math.round(x * 100) + ' %';
  console.log(`${l.id} (${l.nom}) : ${part > 0 ? `+${pc(part)}${sape ? ' par la sape' : ''}, ` : ''}${pc(part > 0 ? (cede ? 1 : apres) : avant)} du chemin${cede && part > 0 ? ` — ELLE CÈDE${l.breche ? ', en brèche : la herse n\'y fait rien, les maçons ne la referment pas' : ''}` : part > 0 ? ` ; il reste ${pc(1 - apres)}` : ''}`);
} else if (cmd === 'connaitre') {
  // un camp apprend un trajet secret entier (plan.lieux[].trajets) : node outils/chateau.mjs connaitre verts 4
  const [camp, n] = args, t = Number(n), ids = plan.lieux.filter((l) => Array.isArray(l.trajets) && l.trajets.includes(t));
  if (!camp || !ids.length) fin('usage : node outils/chateau.mjs connaitre <noirs|verts> <numéro de trajet> — trajets du plan : ' + ([...new Set(plan.lieux.flatMap((l) => l.trajets || []))].sort((a, b) => a - b).join(', ') || 'aucun'));
  for (const l of ids) l.connu_de = [...new Set([...(Array.isArray(l.connu_de) ? l.connu_de : []), camp])];
  ecrire(plan, ...FICHIER_PLAN);
  console.log(`${camp} connaît le trajet ${t} : ${ids.map((l) => l.id).join(', ')}`);
} else {
  const camp = cmd || null;
  for (const l of plan.lieux) {
    if (camp && Array.isArray(l.connu_de) && !l.connu_de.includes(camp)) continue;
    const p = pointLieu(l);
    console.log(`${l.id.padEnd(20)} ${(p ? p.join(', ') : 'sans place fixe').padEnd(16)} ${l.genre.padEnd(10)} ${l.nom}${l.etat ? ' [' + l.etat + ']' : ''}${Array.isArray(l.connu_de) && !l.connu_de.includes('noirs') ? '   [caché aux Noirs]' : ''}`);
  }
}
