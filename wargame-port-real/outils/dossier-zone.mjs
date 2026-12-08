// Les dossiers des arbitres de zone — ce qui prépare le travail en parallèle, une zone de combat par arbitre.
//
//   node outils/dossier-zone.mjs                 prépare atelier/zones/tour-NN/ pour le tour en cours
//   --tour 31            un autre tour             --racine <dossier>   une autre copie du projet (ou WARGAME_RACINE)
//   --essai              n'écrit rien dans le projet : dit seulement ce qu'il ferait
//   --refaire            recommence même si un arbitre de zone a déjà rendu son resultat.md
//   --contact            zones plus petites (voir outils/zones.mjs)
//
// Ce qu'il écrit, sous atelier/zones/tour-NN/ :
//   avant/etat/verite.json      la vérité telle qu'elle était avant les zones (la fusion compare à elle)
//   index.json                  la liste des zones (id, nom, dossier, quartiers, pions) et les quartiers calmes
//   <zone-id>/                  le dossier de travail d'UN arbitre de zone, une petite copie du projet :
//       zone.json               la zone telle que calculerZones la rend (+ tour, voisins, pions au début)
//       dossier.md              le dossier du tour RESTREINT à la zone
//       etat/verite.json        copie ENTIÈRE de la vérité, que l'arbitre de zone modifie
//       outils/, page/, donnees/, regles/, echelles/, partie.json…   ce qu'il faut aux outils du MJ pour tourner ICI
//       resultat.md             (écrit par l'arbitre de zone à la fin)
//
// Les outils du MJ ne savent pas tous travailler ailleurs que chez eux (de.mjs, batailles.mjs, chateau.mjs… prennent
// pour racine le dossier où ils sont). On COPIE donc outils/ dans chaque dossier de zone : lancés de là
// (« node outils/resoudre.mjs … », répertoire courant = le dossier de zone, WARGAME_RACINE absente ou égale à ce
// dossier), tous lisent et écrivent la copie, jamais le vrai projet.
//
// Le dossier restreint ne recalcule rien : il fait tourner outils/preparer.mjs sur une copie jetable (dossier
// temporaire) et n'en garde que ce qui touche la zone. Tout pion qui n'est pas de la zone et qu'il faut quand
// même nommer (voisin, renfort, cible) est suivi de la marque [HORS ZONE]. Si atelier/zones/tour-NN/principal.md
// existe (ce que l'arbitre principal a tranché : dragons, atouts, feux), il est recopié en tête de chaque dossier.
// Il ne décide rien et ne touche ni à etat/, ni à mj/, ni à ordres/ du projet.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { calculerZones, pionsDeLaVerite } from './zones.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const MARQUE = '[HORS ZONE]';
const POIDS_MAX = 300 * 1024;                       // donnees/ : on ne copie pas les gros fichiers de dessin (bâti, rues, relief)
const ETAT_UTILE = ['verite.json', 'batailles.json', 'atouts.json', 'vision.json', 'zones.json', 'chateau-noirs.json', 'chateau-verts.json'];
const lireJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const lireOuNul = (f) => { try { return lireJson(f); } catch { return null; } };
const ecrireJson = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 2) + '\n'); };
const echapper = (t) => String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ------------------------------------------------------------------ une petite copie du projet, où les outils du MJ tournent
// avecOrdres : le tour dont on copie les feuilles (pour la copie jetable de preparer.mjs seulement)
export function copierProjet(racine, dest, { avecOrdres = null } = {}) {
  const copier = (rel) => { const s = path.join(racine, rel); if (!fs.existsSync(s)) return false; fs.mkdirSync(path.dirname(path.join(dest, rel)), { recursive: true }); fs.cpSync(s, path.join(dest, rel), { recursive: true }); return true; };
  const fichiers = (rel, garde) => { try { return fs.readdirSync(path.join(racine, rel), { withFileTypes: true }).filter((e) => e.isFile() && garde(e.name)).map((e) => e.name); } catch { return []; } };
  for (const f of ['package.json', 'partie.json', 'regles.json', 'regles']) copier(f);
  for (const f of fichiers('echelles', (n) => n.endsWith('.json'))) copier(`echelles/${f}`);
  const outils = fichiers('outils', (n) => n.endsWith('.mjs'));
  const pages = new Set();
  for (const f of outils) {
    copier(`outils/${f}`);
    for (const m of fs.readFileSync(path.join(racine, 'outils', f), 'utf8').matchAll(/from\s+['"]\.\.\/page\/([\w.-]+)['"]/g)) pages.add(m[1]);
  }
  for (const f of pages) copier(`page/${f}`);
  for (const f of fichiers('donnees', (n) => /\.(json|md)$/.test(n) && !/\.avant-/.test(n))) if (fs.statSync(path.join(racine, 'donnees', f)).size <= POIDS_MAX) copier(`donnees/${f}`);
  for (const f of ETAT_UTILE) copier(`etat/${f}`);
  fs.mkdirSync(path.join(dest, 'mj'), { recursive: true });
  if (avecOrdres != null) for (const f of fichiers('ordres', (n) => n.startsWith(`tour-${String(avecOrdres).padStart(2, '0')}-`) && n.endsWith('.json'))) copier(`ordres/${f}`);
}

// Le dossier complet du tour, tel que preparer.mjs l'écrit, calculé sur une copie jetable : rien du projet n'est touché.
export function dossierComplet(racine, tour) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dossier-zone-'));
  try {
    copierProjet(racine, tmp, { avecOrdres: tour });
    const env = { ...process.env }; delete env.WARGAME_RACINE;
    return execFileSync(process.execPath, [path.join(tmp, 'outils', 'preparer.mjs'), '--tour', String(tour)], { cwd: tmp, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

// ------------------------------------------------------------------ qui est de la zone, qui n'en est pas
// Les pions de la zone : tous ceux qui se trouvent dans ses quartiers au début (dragons, personnes, rendus compris),
// et ceux qui sont à bord d'un pion de la zone. C'est la liste que la fusion accepte de voir changer.
export function pionsDeLaZone(verite, zone) {
  const dans = new Set(zone.secteurs), ids = new Set();
  for (const p of verite.pions || []) if (p.secteur && dans.has(p.secteur)) ids.add(p.id);
  for (let bouge = true; bouge;) { bouge = false; for (const p of verite.pions || []) if (!ids.has(p.id) && p.a_bord_de && ids.has(p.a_bord_de)) { ids.add(p.id); bouge = true; } }
  return ids;
}

// Marque tout pion hors zone cité dans un texte : son nom ou son identifiant est suivi de [HORS ZONE].
// Un nom porté aussi par un pion de la zone n'est pas marqué (on ne peut pas savoir duquel on parle) : seul l'identifiant l'est.
export function creerMarqueur(verite, idsZone) {
  const dedans = (verite.pions || []).filter((p) => idsZone.has(p.id)), dehors = (verite.pions || []).filter((p) => !idsZone.has(p.id));
  const nomsDedans = new Set(dedans.map((p) => p.nom).filter(Boolean));
  const hors = new Set(), tous = new Set(), ambigus = [];
  for (const p of dehors) { hors.add(p.id); hors.add(`obs-${p.id}`); if (p.nom && nomsDedans.has(p.nom)) ambigus.push(p.nom); else if (p.nom && p.nom.length >= 3) hors.add(p.nom); }
  for (const p of dedans) { tous.add(p.id); tous.add(`obs-${p.id}`); if (p.nom) tous.add(p.nom); }
  for (const t of hors) tous.add(t);
  const mots = [...tous].sort((a, b) => b.length - a.length).map(echapper);
  const motif = mots.length ? new RegExp(`(?<![\\wÀ-ÿ-])(${mots.join('|')})(?![\\wÀ-ÿ-])`, 'g') : null;
  const suivi = (tout, fin) => tout.startsWith(' ' + MARQUE, fin) || tout.startsWith('` ' + MARQUE, fin);   // « nom [HORS ZONE] » ou « `id` [HORS ZONE] »
  const marquer = (texte) => (motif ? String(texte).replace(motif, (m, _g, i, tout) => (hors.has(m) && !suivi(tout, i + m.length) ? `${m} ${MARQUE}` : m)) : String(texte));
  // les citations d'un pion hors zone qui ne portent pas la marque (il ne doit pas y en avoir)
  const fuites = (texte) => { const f = []; if (motif) String(texte).split('\n').forEach((l, n) => { for (const m of l.matchAll(motif)) if (hors.has(m[1]) && !suivi(l, m.index + m[1].length)) f.push({ ligne: n + 1, pion: m[1] }); }); return f; };
  return { marquer, fuites, ambigus: [...new Set(ambigus)] };
}

// ------------------------------------------------------------------ découper le dossier complet de preparer.mjs
function decouper(texte) {
  const lignes = texte.replace(/\r/g, '').split('\n');
  const sections = [{ titre: null, lignes: [] }];
  for (const l of lignes) { if (/^## /.test(l)) sections.push({ titre: l.slice(3).trim(), lignes: [] }); else sections[sections.length - 1].lignes.push(l); }
  for (const s of sections) {                       // dans une section : un chapeau, puis des blocs « ### … »
    s.chapeau = []; s.blocs = [];
    for (const l of s.lignes) { if (/^### /.test(l)) s.blocs.push({ titre: l.slice(4).trim(), lignes: [] }); else if (s.blocs.length) s.blocs[s.blocs.length - 1].lignes.push(l); else s.chapeau.push(l); }
  }
  return sections;
}
const sansVides = (ls) => { const r = [...ls]; while (r.length && !r[0].trim()) r.shift(); while (r.length && !r[r.length - 1].trim()) r.pop(); return r; };

// ------------------------------------------------------------------ ce que l'arbitre principal a tranché pour une zone
// principal.md peut être d'un seul tenant (on le recopie entier) ou découpé par « ## <id ou nom de zone> » : on ne garde
// alors que le chapeau, les sections de la zone et celles qui valent pour tous (« toutes », « partout », « général », « ciel »).
export function partDuPrincipal(texte, zone, toutes) {
  if (!texte || !texte.trim()) return null;
  const sections = decouper(texte), norme = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const parle = (titre, z) => { const t = norme(titre); return t.includes(norme(z.id)) || (z.nom && t.includes(norme(z.nom))); };
  // pas de section pour cette zone (fichier d'un seul tenant, ou identifiants changés depuis que le principal a écrit) : le fichier entier
  if (!sections.some((s) => s.titre && parle(s.titre, zone))) return texte.trim().replace(/^(#{2,5}) /gm, '#$1 ');   // les titres descendent d'un cran, pour rester sous celui du dossier
  const garde = sections.filter((s) => !s.titre || parle(s.titre, zone) || (/tout|partout|general|ciel|ensemble/.test(norme(s.titre)) && !toutes.some((z) => z.id !== zone.id && parle(s.titre, z))));
  return garde.map((s) => [s.titre ? `### ${s.titre}` : null, ...s.lignes.map((l) => l.replace(/^### /, '#### '))].filter((l) => l !== null).join('\n')).join('\n').trim() || null;
}

// ------------------------------------------------------------------ le dossier d'une zone
function etatDuPion(p) {
  return [p.effectif !== undefined ? `${p.effectif} hommes` : null, p.nefs ? `${p.nefs} nefs` : null, p.engins ? `${p.engins} engins` : null, p.moral !== undefined ? `moral ${p.moral}` : null, p.fatigue ? `fatigue ${p.fatigue}` : null,
    p.etat && p.etat !== 'en ordre' ? p.etat : null, p.endurance !== undefined ? `endurance ${p.endurance}/${p.endurance_max}` : null, p.blessures ? `blessures ${p.blessures}` : null,
    p.posture ? `posture : ${p.posture}` : null, p.a_bord_de ? `à bord de ${p.a_bord_de}` : null].filter(Boolean).join(', ');
}
const etatDuQuartier = (s) => Object.entries(s || {}).filter(([k, v]) => !k.startsWith('_') && v !== null && v !== 0 && v !== false && v !== '' && typeof v !== 'object').map(([k, v]) => `${k} : ${v}`).join(' ; ');
const SANS_POIDS = new Set(['dragon', 'dragon-enchaine', 'personne', 'tresor', 'reseau']);

/**
 * ctx : { verite, carte, batailles:{noirs,verts}, partie, tour, complet (texte de preparer.mjs), principal (texte ou null), zones (toutes), calme }
 * rend { texte, pions:[ids], voisins:[ids de quartiers], fuites, ambigus }
 */
export function dossierDeZone(zone, ctx) {
  const { verite, carte, tour } = ctx, deux = String(tour).padStart(2, '0');
  const dans = new Set(zone.secteurs), ids = pionsDeLaZone(verite, zone), M = creerMarqueur(verite, ids);
  const fiche = new Map(carte.secteurs.map((s) => [s.id, s])), nomQ = (id) => `${fiche.get(id)?.nom || id} (\`${id}\`)`;
  const parId = new Map((verite.pions || []).map((p) => [p.id, p]));
  const batDe = new Map(); for (const c of ['noirs', 'verts']) for (const b of ctx.batailles?.[c] || []) for (const m of b.membres || []) batDe.set(m, b);
  const hors = (p) => (p.nom ? `${p.nom} ${MARQUE} (\`${p.id}\` ${MARQUE})` : `\`${p.id}\` ${MARQUE}`);
  const L = [], dire = (t = '') => L.push(t);
  const sections = decouper(ctx.complet || '');
  const tete = (sections[0]?.lignes || []).find((l) => /^# /.test(l)) || '';
  const duree = /phase .*$/.exec(tete)?.[0] || `phase ${ctx.partie?.echelles?.ville?.phase || '?'}`;

  dire(`# Dossier de la zone « ${zone.nom} » (\`${zone.id}\`) — tour ${deux}, ${duree}`);
  dire('');
  dire('**Tu n\'arbitres que cette zone.** Ne touche à aucun pion ni quartier hors des listes ci-dessous : la fusion rejette tout changement fait ailleurs. Les dragons, les atouts et les feux sont déjà tranchés par l\'arbitre principal ; voici ce qu\'il a décidé pour ta zone.');
  dire('');
  dire(`_Pour l'arbitre seul : ce dossier contient les ordres des deux camps. Tout pion suivi de ${MARQUE} n'est pas à toi : tu peux le lire, pas le changer._`);
  dire('');
  dire('## Ce que l\'arbitre principal a déjà tranché pour ta zone');
  dire('');
  dire('<!-- principal:debut -->');
  const part = partDuPrincipal(ctx.principal, zone, ctx.zones || [zone]);
  dire(part ? M.marquer(part) : `_Rien encore : atelier/zones/tour-${deux}/principal.md n'existait pas quand ce dossier a été préparé._`);
  dire('<!-- principal:fin -->');

  // ---- les quartiers
  dire(''); dire(`## Les quartiers de ta zone (${zone.secteurs.length})`); dire('');
  for (const s of zone.secteurs) {
    const f = fiche.get(s), e = etatDuQuartier(verite.secteurs?.[s]);
    dire(`- **${f?.nom || s}** \`${s}\`${zone.coeur.includes(s) ? ' — au contact' : ' — soutien'}${f?.nature ? `, ${f.nature}` : ''}${f?.dedans === true ? ', dans les murs' : f?.dedans === false ? ', hors les murs' : ''}${e ? ` — ${e}` : ''}`);
  }
  const liensDe = carte.liens.filter((l) => dans.has(l.de) || dans.has(l.vers));
  const internes = liensDe.filter((l) => dans.has(l.de) && dans.has(l.vers));
  if (internes.length) { dire(''); dire('Passages entre eux : ' + internes.map((l) => `${l.de} ↔ ${l.vers} (${l.par}, ${l.distance_m} m)`).join(' ; ') + '.'); }
  const portes = Object.entries(verite.portes || {}).filter(([, x]) => dans.has(x.dedans) || dans.has(x.dehors));
  if (portes.length) { dire(''); dire('Portes :'); for (const [n, x] of portes) dire(`- ${n} (${x.dedans} ↔ ${x.dehors}) : ${x.etat}, ${x.points} points${dans.has(x.dedans) && dans.has(x.dehors) ? '' : ' — elle donne sur un quartier hors de ta zone'}`); }

  // ---- les voisins immédiats
  const voisins = new Map();   // quartier hors zone → liens vers la zone
  for (const l of liensDe) { const [d, h] = dans.has(l.de) ? [l.de, l.vers] : [l.vers, l.de]; if (!dans.has(h)) voisins.set(h, [...(voisins.get(h) || []), { vers: d, par: l.par, m: l.distance_m }]); }
  dire(''); dire(`## Les voisins immédiats — HORS ZONE (${voisins.size})`); dire('');
  dire('_Pour savoir d\'où peut arriver un renfort ou par où l\'on sort. Rien de ce qui s\'y trouve n\'est à toi._'); dire('');
  for (const [h, ls] of voisins) {
    const autre = (ctx.zones || []).find((z) => z.id !== zone.id && z.secteurs.includes(h));
    const la = (verite.pions || []).filter((p) => p.secteur === h && p.camp && !ids.has(p.id));
    const parCamp = ['noirs', 'verts'].map((c) => { const ps = la.filter((p) => p.camp === c); return ps.length ? `${c} : ${ps.map((p) => `${hors(p)}${p.effectif ? ` (${p.effectif})` : ''}`).join(', ')}` : null; }).filter(Boolean);
    dire(`- **${fiche.get(h)?.nom || h}** \`${h}\` — ${autre ? `dans la zone « ${autre.nom} » (\`${autre.id}\`), qu'un autre arbitre tient` : 'calme'} ; touche ${ls.map((x) => `${x.vers} (${x.par}, ${x.m} m)`).join(', ')}${parCamp.length ? ' — ' + parCamp.join(' ; ') : ' — personne'}`);
  }
  if (!voisins.size) dire('Aucun.');

  // ---- les pions
  const miens = (verite.pions || []).filter((p) => ids.has(p.id));
  dire(''); dire(`## Les pions de ta zone (${miens.length})`);
  for (const c of ['noirs', 'verts', null]) {
    const ps = miens.filter((p) => (c ? p.camp === c : !['noirs', 'verts'].includes(p.camp)));
    if (!ps.length) continue;
    dire(''); dire(`### ${c ? `Les ${c}` : 'Sans camp'} — ${ps.length} pion(s), ${ps.reduce((n, p) => n + (p.effectif || 0), 0)} hommes`);
    for (const p of ps) {
      const b = batDe.get(p.id), e = etatDuPion(p);
      dire(`- **${p.nom || p.id}** \`${p.id}\` (${p.type}) à ${p.secteur || '?'}${e ? ' — ' + e : ''}${b ? ` — bataille « ${b.nom} » (\`${b.id}\`)` : ''}${p.joueur ? ` — siège ${p.joueur}` : ''}${/^dragon/.test(p.type || '') ? ' — **dragon : déjà tranché par l\'arbitre principal, tu ne le rejoues pas**' : ''}`);
      if (p.lieu) dire(`  - lieu : ${p.lieu}`);
    }
  }

  // ---- les batailles
  const bats = ['noirs', 'verts'].flatMap((c) => (ctx.batailles?.[c] || []).filter((b) => (b.membres || []).some((m) => ids.has(m))).map((b) => ({ ...b, camp: c })));
  dire(''); dire(`## Les batailles de ta zone (${bats.length})`); dire('');
  if (!bats.length) dire('Aucune bataille rangée ici : chaque troupe se commande seule.');
  for (const b of bats) {
    const chef = parId.get(b.chef?.pion);
    dire(`- **${b.nom}** \`${b.id}\` (${b.camp}, siège ${b.siege || '?'}) — chef : ${b.chef?.nom || '?'}, avec ${chef ? (ids.has(chef.id) ? `${chef.nom} à ${chef.secteur}` : hors(chef)) : '?'}`);
    for (const m of b.membres || []) { const p = parId.get(m); if (!p) dire(`  - ? \`${m}\` (pion disparu)`); else dire(`  - ${chef && p.secteur !== chef.secteur ? 'DÉTACHÉE' : 'en ligne'} : ${ids.has(m) ? `${p.nom} \`${m}\`` : hors(p)}${p.effectif !== undefined ? ` — ${p.effectif}` : ''}${ids.has(m) ? ` — ${p.secteur}` : ''}`); }
  }

  // ---- les ordres, repris du dossier complet (preparer.mjs)
  const idsDuTitre = (t) => { const m = /^Ordre \d+ — (.*?) : /.exec(t); return m ? m[1].split(',').map((x) => x.trim()).filter((x) => x && x !== '?') : []; };
  const destDuTitre = (t) => / → (\S+)$/.exec(t)?.[1] || null;
  const viseLaZone = (b) => dans.has(destDuTitre(b.titre)) || b.lignes.some((l) => { const m = /^- cible : (.+)$/.exec(l); return m && [...ids].some((id) => m[1] === id || m[1] === `obs-${id}` || m[1] === parId.get(id)?.nom); });
  const duDehors = [], autres = [];
  const sieges = sections.filter((s) => s.titre && (s.blocs.some((b) => /^Ordre \d+ — /.test(b.titre)) || s.chapeau.some((l) => /^Pas de feuille rendue|^Celui qui ordonne/.test(l))));
  dire(''); dire('## Les ordres de ce tour pour les pions de ta zone');
  dire(''); dire('_Tirés du dossier du tour (outils/preparer.mjs) : trajets, délais de commandement et obstacles y sont déjà comptés. Le numéro de l\'ordre est celui de la feuille du siège._');
  for (const s of sieges) {
    const miensB = s.blocs.filter((b) => idsDuTitre(b.titre).some((id) => ids.has(id)));
    for (const b of s.blocs) if (!miensB.includes(b) && viseLaZone(b)) duDehors.push({ siege: s.titre, b });
    dire(''); dire(`### ${s.titre}`);
    for (const l of sansVides(s.chapeau)) dire(M.marquer(l));
    if (!miensB.length) { if (s.blocs.length) dire(`Aucun de ses ${s.blocs.length} ordre(s) ne commande un pion de ta zone.`); continue; }
    for (const b of miensB) { dire(''); dire(`#### ${M.marquer(b.titre)}`); for (const l of sansVides(b.lignes)) dire(M.marquer(l)); }
  }
  if (!sieges.length) { dire(''); dire('Aucune feuille d\'ordres lue pour ce tour.'); }
  dire(''); dire(`## Les ordres du dehors qui visent ta zone (${duDehors.length})`); dire('');
  dire('_Des pions qui ne sont PAS à toi et dont l\'ordre mène dans tes quartiers ou vise un de tes pions. Tu ne les déplaces pas et tu ne changes pas leur état ; s\'ils pèsent sur tes combats, dis dans resultat.md ce que tu as supposé d\'eux._');
  for (const { siege, b } of duDehors) { dire(''); dire(`#### ${siege} — ${M.marquer(b.titre)}`); for (const l of sansVides(b.lignes)) dire(M.marquer(l)); }
  if (!duDehors.length) dire('Aucun.');

  // ---- rencontres, combats engagés, cavaliers
  for (const s of sections) {
    if (!s.titre || sieges.includes(s)) continue;
    if (/^Rencontres probables/.test(s.titre)) {
      const b = s.blocs.filter((x) => dans.has(x.titre));
      dire(''); dire(`## Rencontres probables dans ta zone (${b.length})`);
      if (!b.length) { dire(''); dire('Aucune arrivée ce tour dans un de tes quartiers tenu par l\'autre camp. (Les combats déjà engagés continuent.)'); }
      for (const x of b) { dire(''); dire(`### ${x.titre}`); for (const l of sansVides(x.lignes)) dire(M.marquer(l)); }
    } else if (/^Combats déjà engagés/.test(s.titre)) { /* repris de la vérité, plus bas */ }
    else if (/^Cavaliers des /.test(s.titre)) {
      const gardees = [], idsB = new Set(bats.map((b) => b.id));
      let nArrives = 0;
      for (const l of sansVides(s.chapeau)) {
        const m = /^- parti au tour \d+, pour (?:la bataille (\S+)|(.+?)) : /.exec(l);
        if (!m) { gardees.push(l); continue; }
        if ((m[1] && idsB.has(m[1])) || (m[2] && ids.has(m[2]))) { gardees.push(l); nArrives++; }
      }
      dire(''); dire(`## ${s.titre}`); dire('');
      for (const l of gardees) dire(M.marquer(l));
      if (!nArrives && gardees.some((l) => /ORDRES ARRIVÉS PAR CAVALIER/.test(l))) dire('- (aucun de ces ordres n\'est pour une bataille ou un pion de ta zone)');
    } else if (/^Atouts actifs/.test(s.titre)) autres.push(`${s.titre} — tranchés par l'arbitre principal`);
    else autres.push(s.titre);
  }
  const jetons = (cle) => String(cle).split(/[|>:,\s]+/);
  const combats = Object.entries(verite.combats || {}).filter(([cle]) => jetons(cle).some((t) => dans.has(t) || ids.has(t)));
  // une clé qui ne nomme aucun quartier de la carte ni aucun pion est un nom de lieu : le script ne sait pas où il est
  const libres = Object.entries(verite.combats || {}).filter(([cle]) => !jetons(cle).some((t) => fiche.has(t) || parId.has(t)));
  dire(''); dire(`## Combats déjà engagés dans ta zone (${combats.length})`); dire('');
  for (const [cle, c] of combats) dire(`- « ${cle} » : ${c.crans} cran(s) sur 3 pour les ${c.attaquant} (dernier combat au tour ${c.tour})`);
  if (!combats.length) dire('Aucun dont la clé nomme un de tes quartiers ou de tes pions.');
  if (libres.length) { dire(''); dire('Combats engagés dont la clé est un nom de lieu (le script ne sait pas dans quel quartier) — à toi seulement si ce lieu est dans ta zone :'); for (const [cle, c] of libres) dire(`- « ${cle} » : ${c.crans} cran(s) sur 3 pour les ${c.attaquant} (dernier combat au tour ${c.tour})`); }
  if (autres.length) { dire(''); dire(`_Parties du dossier complet laissées de côté : ${autres.join(' ; ')}._`); }

  // ---- comment travailler
  dire(''); dire('## Travailler dans ce dossier'); dire('');
  dire('- Ce dossier est une petite copie du projet. Lance les outils D\'ICI, par leur chemin relatif (`node outils/resoudre.mjs …`, `node outils/de.mjs …`) et jamais par le chemin du vrai projet : `de.mjs`, `batailles.mjs`, `chateau.mjs` écrivent là où ils se trouvent. Ceux d\'ici lisent et écrivent `etat/verite.json` de ce dossier, qui est une copie ENTIÈRE de la vérité, et tiennent leur journal dans `mj/` de ce dossier.');
  dire('- Seuls comptent tes changements sur les pions et les quartiers listés plus haut : la fusion ignore le reste.');
  dire('- Ce qui porte sur toute la carte reste à l\'arbitre principal : `preparer.mjs`, `executer.mjs`, `vues.mjs`, `atouts.mjs`, `resoudre.mjs fin-de-tour` et `score`.');
  dire('- À la fin, écris `resultat.md` ici : le récit de ce qui s\'est passé dans ta zone, pour l\'arbitre principal — combats et leurs dés, pertes, qui tient quoi, ce qui sort de la zone ou y entre, ce que tu as supposé des pions hors zone.');
  // dernière passe sur tout le texte : les champs libres de la vérité (posture, lieu, notes d'un quartier) nomment parfois un pion d'ailleurs
  const texte = M.marquer(L.join('\n')) + '\n';
  return { texte, pions: [...ids], voisins: [...voisins.keys()], fuites: M.fuites(texte), ambigus: M.ambigus };
}

// ------------------------------------------------------------------ tout préparer pour un tour
export function preparerZones(racine, { tour = null, essai = false, refaire = false, contact = false } = {}) {
  const abs = (...p) => path.join(racine, ...p);
  const partie = lireJson(abs('partie.json'));
  tour = tour ?? partie.echelles?.ville?.tour ?? 0;
  const deux = String(tour).padStart(2, '0'), base = abs('atelier', 'zones', `tour-${deux}`), rel = (f) => path.relative(racine, f).replaceAll('\\', '/');
  const brut = fs.readFileSync(abs('etat', 'verite.json'), 'utf8'), verite = JSON.parse(brut);
  const carte = lireJson(abs('donnees', 'secteurs.json')), bat = lireOuNul(abs('etat', 'batailles.json')) || {};
  const batailles = Object.fromEntries(['noirs', 'verts'].map((c) => [c, Array.isArray(bat[c]) ? bat[c] : []]));
  const avertissements = [];
  if (!fs.existsSync(abs('mj', `dossier-tour-${deux}.md`))) avertissements.push(`mj/dossier-tour-${deux}.md n'existe pas : outils/preparer.mjs n'a pas encore tourné sur le projet pour ce tour (les cavaliers du tour ne sont pas partis dans la vérité).`);
  const r = calculerZones(pionsDeLaVerite(verite), carte, {
    combats: Object.keys(verite.combats || {}), aVue: !contact, avant: lireOuNul(abs('etat', 'zones.json'))?.zones || [],
    batailles: ['noirs', 'verts'].flatMap((c) => batailles[c].map((x) => ({ id: x.id, camp: c, membres: x.membres || [] }))),
  });
  const complet = dossierComplet(racine, tour);
  let principal = null; try { principal = fs.readFileSync(path.join(base, 'principal.md'), 'utf8'); } catch { /* pas encore écrit */ }
  // on ne défait pas le travail d'un arbitre de zone qui a déjà rendu
  if (!essai && fs.existsSync(base)) {
    const rendus = fs.readdirSync(base, { withFileTypes: true }).filter((e) => e.isDirectory() && fs.existsSync(path.join(base, e.name, 'resultat.md'))).map((e) => e.name);
    if (rendus.length && !refaire) throw new Error(`Des arbitres de zone ont déjà rendu leur résultat pour le tour ${deux} (${rendus.join(', ')}). Ajoute --refaire pour tout recommencer.`);
    for (const e of fs.readdirSync(base, { withFileTypes: true })) if (e.isDirectory()) fs.rmSync(path.join(base, e.name), { recursive: true, force: true });
  }
  if (!essai) { fs.mkdirSync(path.join(base, 'avant', 'etat'), { recursive: true }); fs.writeFileSync(path.join(base, 'avant', 'etat', 'verite.json'), brut); }
  const ctx = { verite, carte, batailles, partie, tour, complet, principal, zones: r.zones, calme: r.calme };
  const index = {
    _lisez_moi: "ARBITRE SEUL. Les zones de combat du tour, une par arbitre de zone, préparées par outils/dossier-zone.mjs. « pions » : tous les pions qui étaient dans les quartiers de la zone au début — les seuls dont la fusion accepte les changements venant de cette zone.",
    tour, prepare_le: new Date().toISOString(), avant: rel(path.join(base, 'avant', 'etat', 'verite.json')), principal: principal ? rel(path.join(base, 'principal.md')) : null, zones: [], calme: null, avertissements,
  };
  const pris = new Set();
  for (const zone of r.zones) {
    const d = dossierDeZone(zone, ctx), dir = path.join(base, zone.id);
    for (const f of d.fuites) avertissements.push(`${zone.id}/dossier.md, ligne ${f.ligne} : « ${f.pion} » est cité sans la marque ${MARQUE}.`);
    for (const n of d.ambigus) avertissements.push(`${zone.id} : le nom « ${n} » est porté à la fois par un pion de la zone et par un pion hors zone ; seul l'identifiant distingue.`);
    for (const id of d.pions) pris.add(id);
    const parCamp = (c) => d.pions.filter((id) => verite.pions.find((p) => p.id === id)?.camp === c);
    if (!essai) {
      copierProjet(racine, dir);
      fs.writeFileSync(path.join(dir, 'etat', 'verite.json'), brut);
      ecrireJson(path.join(dir, 'zone.json'), { ...zone, tour, voisins: d.voisins, pions_au_debut: d.pions });
      fs.writeFileSync(path.join(dir, 'dossier.md'), d.texte);
    }
    index.zones.push({ id: zone.id, nom: zone.nom, dossier: rel(dir), quartiers: zone.secteurs, coeur: zone.coeur, voisins: d.voisins, batailles: zone.batailles, pions: d.pions,
      camps: { noirs: { pions: parCamp('noirs'), hommes: zone.camps.noirs.hommes }, verts: { pions: parCamp('verts'), hommes: zone.camps.verts.hommes } }, lignes_du_dossier: d.texte.split('\n').length });
  }
  // le calme : les quartiers avec des troupes qui ne sont d'aucune zone, et tous les pions qui ne sont d'aucune zone
  index.calme = { quartiers: r.calme.secteurs, pions: (verite.pions || []).filter((p) => !pris.has(p.id)).map((p) => p.id), pions_qui_pesent: r.calme.pions };
  if (!essai) ecrireJson(path.join(base, 'index.json'), index);
  return { index, base, dossiers: r.zones.map((z) => z.id) };
}

// ------------------------------------------------------------------ en ligne de commande
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : null; };
  const racine = path.resolve(opt('racine') || process.env.WARGAME_RACINE || ICI), essai = argv.includes('--essai');
  try {
    const { index, base } = preparerZones(racine, { tour: opt('tour') != null ? Number(opt('tour')) : null, essai, refaire: argv.includes('--refaire'), contact: argv.includes('--contact') });
    console.log(`${essai ? 'ESSAI (rien d\'écrit) — ' : ''}Tour ${index.tour} : ${index.zones.length} zone(s) de combat → ${path.relative(racine, base).replaceAll('\\', '/')}/`);
    for (const z of index.zones) console.log(`  ${z.id} — « ${z.nom} » : ${z.quartiers.length} quartier(s) [${z.quartiers.join(', ')}], ${z.pions.length} pion(s) (noirs ${z.camps.noirs.pions.length}, verts ${z.camps.verts.pions.length}), ${z.voisins.length} voisin(s), dossier de ${z.lignes_du_dossier} lignes`);
    console.log(`  calme : ${index.calme.quartiers.length} quartier(s) avec des troupes, ${index.calme.pions.length} pion(s) hors de toute zone`);
    console.log(`  décisions de l'arbitre principal : ${index.principal ? 'recopiées de ' + index.principal : 'aucune (principal.md absent)'}`);
    for (const a of index.avertissements) console.log(`  ATTENTION : ${a}`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
