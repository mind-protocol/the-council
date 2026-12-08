// Le rappel des atouts pour l'arbitre : le bloc « ATOUTS ACTIFS » du dossier de tour.
//
// Pour chaque atout qui n'est pas servi : à qui il est, sa cible, ce qu'il lui reste d'usages, ce que l'adversaire en
// sait, et sa règle. Les secrets de l'arbitre (tirages, atout déjoué) y sont : ce bloc est pour l'arbitre SEUL.
//
//   import { blocAtouts } from './atouts-dossier.mjs';
//   for (const ligne of blocAtouts(lireOuNul('etat/atouts.json'), { tour, phase: j.phase })) dire(ligne);
//
//   node outils/atouts-dossier.mjs [--tour N] [--racine <dossier>]     l'affiche seul (arbitre)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const NOM = { noirs: 'Noirs', verts: 'Verts' };

/** Où en est la durée d'un atout au tour donné : 'avant' | 'en cours' | 'passee' | 'sans' (pas de durée en tours). */
export function momentDe(entree, tour, premierTour = 1) {
  const t = entree.duree?.tours;
  if (!t) return 'sans';
  const n = tour - (premierTour - 1);
  return n < t[0] ? 'avant' : n > t[1] ? 'passee' : 'en cours';
}
/** Un atout joue-t-il à ce tour ? (actif, non déjoué, dans sa durée) */
export function joue(entree, tour, premierTour = 1) {
  return entree.etat === 'actif' && !entree.secret?.dejoue && ['sans', 'en cours'].includes(momentDe(entree, tour, premierTour));
}

/** Rend les lignes (markdown) du bloc. Tableau vide s'il n'y a pas de registre. */
export function blocAtouts(registre, { tour = 1 } = {}) {
  if (!registre?.atouts?.length) return [];
  const L = ['', '## Atouts actifs', '', '_Arbitre seul. Un atout ne se dit à l\'adversaire que lorsqu\'il joue : `node outils/atouts.mjs reveler <id>`. Quand il a servi : `node outils/atouts.mjs servir <id>` (ou `eteindre`)._'];
  const premier = registre.premier_tour || 1;
  for (const camp of ['noirs', 'verts']) {
    const liste = registre.atouts.filter((e) => e.camp === camp && e.etat === 'actif');
    L.push('', `### ${NOM[camp]} (${registre.comptes?.[camp]?.role || '?'})`);
    if (!liste.length) { L.push('Aucun atout actif.'); continue; }
    for (const e of liste) {
      const m = momentDe(e, tour, premier), t = e.duree?.tours;
      const cibles = (e.cibles || []).filter((c) => !c.servi).map((c) => c.nom || c.id);
      const tete = [`**${e.nom}** \`${e.id}\``,
        cibles.length ? `cible : ${cibles.join(' ; ')}` : null,
        e.quantite > 1 ? `${e.quantite} parts` : null,
        e.usages_restants != null ? `${e.usages_restants} usage(s) restant(s)` : null,
        t ? (t[0] === t[1] ? `tour ${t[0]}` : `tours ${t[0]} à ${t[1]}`) + (m === 'passee' ? ' — **DURÉE PASSÉE : à éteindre**' : m === 'avant' ? ' — pas encore' : ' — JOUE CE TOUR') : null,
        e.duree?.condition === 'nuit' ? 'la première nuit seulement' : null,
        e.revele ? `connu de l'adversaire${e.revele_au_tour ? ` depuis le tour ${e.revele_au_tour}` : ''}` : 'SECRET pour l\'adversaire',
      ].filter(Boolean).join(' — ');
      L.push(`- ${tete}`);
      if (e.secret?.dejoue) L.push(`  - **DÉJOUÉ à la mise en place** (${e.secret.dejoue_par}) : il ne joue pas. Son camp l'ignore et le croit en place ; il l'apprend en s'en servant.`);
      else L.push(`  - ${e.regle}`);
      const s = e.secret || {}, secrets = [];
      for (const [k, d] of Object.entries(s.des || {})) secrets.push(`${k} : ${d.formule}${d.plus ? ' + ' + d.plus : ''} → ${d.total}`);
      if (s.a_dejoue) secrets.push(`a déjoué ${s.a_dejoue}`);
      if (s.tire_au_sort?.length) secrets.push(`tiré au sort : ${s.tire_au_sort.join(', ')}`);
      if (secrets.length) L.push(`  - secret de l'arbitre — ${secrets.join(' ; ')}`);
    }
  }
  const finis = registre.atouts.filter((e) => e.etat !== 'actif');
  if (finis.length) L.push('', `Servis ou éteints : ${finis.map((e) => `${e.nom} (${NOM[e.camp]}${e.servi_au_tour != null ? ', tour ' + e.servi_au_tour : ''})`).join(' ; ')}.`);
  return L;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : null; };
  const racine = path.resolve(opt('racine') || process.env.WARGAME_RACINE || path.dirname(path.dirname(fileURLToPath(import.meta.url))));
  const lire = (rel) => { try { return JSON.parse(fs.readFileSync(path.join(racine, rel), 'utf8')); } catch { return null; } };
  const tour = Number(opt('tour')) || lire('partie.json')?.echelles?.ville?.tour || 1;
  const lignes = blocAtouts(lire('etat/atouts.json'), { tour });
  console.log(lignes.length ? lignes.join('\n') : 'Aucun atout posé dans cette partie.');
}
