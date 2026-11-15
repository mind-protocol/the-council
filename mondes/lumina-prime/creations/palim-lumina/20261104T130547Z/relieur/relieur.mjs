#!/usr/bin/env node
// Relieur de registre — Palim.
// Prend un fichier de contributions (JSON), produit un registre relié :
//  - chaque contribution classée par provenance ;
//  - contributions sans consentement actif, ou retirées, écartées ;
//  - contradictions : même sujet/clé, valeurs différentes ;
//  - trous : jours de la période déclarée qu'aucune contribution retenue ne couvre.
// Le relieur ne comble rien : il ne choisit jamais une valeur, il ne date rien qui ne soit daté.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const CLASSES = {
  'temoignage-direct': "Témoignage direct de l'auteur",
  'copie': "Copie d'une archive, déclarée comme telle",
  'relais': 'Rapporté par un tiers',
  'inconnue': 'Provenance non déclarée'
};

const JOUR = 864e5;
const jour = d => new Date(d + 'T00:00:00Z');
const iso = t => t.toISOString().slice(0, 10);

export function relier(entree) {
  const retenues = [], ecartees = [], alertes = [];
  const retraits = new Set(entree.retraits ?? []);
  for (const c of entree.contributions ?? []) {
    const cons = c.consentement;
    if (!cons || cons.statut !== 'actif' || cons.retrait_sans_frais !== true) {
      ecartees.push({ id: c.id, motif: !cons ? 'aucun consentement' : `consentement ${cons.statut ?? 'incomplet'}` });
      continue;
    }
    if (retraits.has(c.id)) { ecartees.push({ id: c.id, motif: "retrait demandé par l'auteur" }); continue; }
    const classe = CLASSES[c.provenance?.type] && c.provenance.type !== 'inconnue' ? c.provenance.type : 'inconnue';
    if (classe === 'inconnue') alertes.push(`${c.id} : provenance non déclarée — conservée et signalée.`);
    if (!c.provenance?.auteur) alertes.push(`${c.id} : auteur absent.`);
    const empreinte = createHash('sha256').update(JSON.stringify(c.assertions ?? [])).digest('hex');
    retenues.push({ ...c, classe, empreinte });
  }

  const par_provenance = Object.fromEntries(Object.keys(CLASSES).map(k => [k, retenues.filter(c => c.classe === k).map(c => c.id)]));

  const index = new Map();
  for (const c of retenues) for (const a of c.assertions ?? []) {
    const cle = JSON.stringify([a.sujet, a.cle]);
    if (!index.has(cle)) index.set(cle, []);
    index.get(cle).push({ contribution: c.id, valeur: a.valeur, provenance: c.classe });
  }
  const contradictions = [];
  for (const [cle, versions] of index) {
    if (new Set(versions.map(v => JSON.stringify(v.valeur))).size > 1) {
      const [sujet, champ] = JSON.parse(cle);
      contradictions.push({ sujet, cle: champ, versions, decision: 'Aucune version retenue par le relieur. Toutes restent visibles.' });
    }
  }

  const trous = [];
  const p = entree.periode;
  if (p?.debut && p?.fin) {
    const couverts = new Set();
    for (const c of retenues) {
      if (!c.periode?.debut) continue;
      for (let t = jour(c.periode.debut); t <= jour(c.periode.fin ?? c.periode.debut); t = new Date(t.getTime() + JOUR)) couverts.add(iso(t));
    }
    let debut = null;
    const fin = jour(p.fin);
    for (let t = jour(p.debut); t <= new Date(fin.getTime() + JOUR); t = new Date(t.getTime() + JOUR)) {
      const dehors = t > fin;
      if (!dehors && !couverts.has(iso(t))) debut ??= iso(t);
      else if (debut) { trous.push({ debut, fin: iso(new Date(t.getTime() - JOUR)), decision: 'Place laissée vide.' }); debut = null; }
    }
    const sansDate = retenues.filter(c => !c.periode?.debut).map(c => c.id);
    if (sansDate.length) alertes.push(`Non datées, hors calcul des trous : ${sansDate.join(', ')}.`);
  } else alertes.push('Aucune période déclarée : trous temporels non calculables.');

  return {
    registre: entree.registre ?? 'sans titre',
    relie_le: entree.relie_le ?? null,
    relieur: 'Palim',
    retenues: retenues.map(({ id, classe, provenance, periode, empreinte }) => ({ id, classe, provenance, periode: periode ?? null, empreinte })),
    par_provenance, ecartees, contradictions, trous, alertes
  };
}

export function enMarkdown(r) {
  const l = [`# Registre relié — ${r.registre}`, '',
    `Relié par ${r.relieur}${r.relie_le ? ` le ${r.relie_le}` : ''}. Le relieur classe et signale ; il ne tranche ni ne comble.`, '',
    '## Par provenance', ''];
  for (const [k, ids] of Object.entries(r.par_provenance)) l.push(`- **${CLASSES[k]}** : ${ids.length ? ids.join(', ') : '—'}`);
  l.push('', '## Contradictions', '');
  if (!r.contradictions.length) l.push('Aucune relevée.');
  for (const c of r.contradictions) {
    l.push(`### ${c.sujet} — ${c.cle}`);
    for (const v of c.versions) l.push(`- ${v.contribution} (${CLASSES[v.provenance]}) : ${JSON.stringify(v.valeur)}`);
    l.push('', `> ${c.decision}`, '');
  }
  l.push('', '## Trous', '', r.trous.length ? r.trous.map(t => `- du ${t.debut} au ${t.fin} — ${t.decision}`).join('\n') : 'Aucun dans la période déclarée.');
  l.push('', '## Écartées', '', r.ecartees.length ? r.ecartees.map(e => `- ${e.id} : ${e.motif}`).join('\n') : 'Aucune.');
  l.push('', '## Alertes', '', r.alertes.length ? r.alertes.map(a => `- ${a}`).join('\n') : 'Aucune.');
  return l.join('\n') + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [src, sortie] = process.argv.slice(2);
  if (!src) { console.error('usage : node relieur/relieur.mjs <contributions.json> [sortie-sans-extension]'); process.exit(2); }
  const r = relier(JSON.parse(await readFile(src, 'utf8')));
  if (sortie) {
    await writeFile(sortie + '.json', JSON.stringify(r, null, 2));
    await writeFile(sortie + '.md', enMarkdown(r));
    console.log(`Relié : ${sortie}.json et ${sortie}.md`);
  } else process.stdout.write(enMarkdown(r));
}
