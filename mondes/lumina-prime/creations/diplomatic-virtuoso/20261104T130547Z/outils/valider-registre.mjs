import { readFile } from 'node:fs/promises';
const fichier = process.argv[2] ?? new URL('../registre/traites.json', import.meta.url);
const registre = JSON.parse(await readFile(fichier, 'utf8'));
const erreurs = [];
const statuts = new Set(['brouillon', 'propose', 'signe', 'actif', 'execute', 'rompu', 'expire']);
if (registre.format !== 'codex-concordances/1') erreurs.push('format inconnu');
if (!Array.isArray(registre.traites)) erreurs.push('traites doit être un tableau');
const ids = new Set();
for (const [i, t] of (registre.traites ?? []).entries()) {
  const p = `traites[${i}]`;
  for (const cle of ['id', 'titre', 'statut', 'majeur', 'parties', 'interets_declares', 'concessions', 'garanties', 'contreparties', 'clause_rupture', 'signatures', 'preuves_execution']) if (t[cle] === undefined) erreurs.push(`${p}.${cle} manque`);
  if (ids.has(t.id)) erreurs.push(`${p}.id est dupliqué`); else ids.add(t.id);
  if (!statuts.has(t.statut)) erreurs.push(`${p}.statut est inconnu`);
  if (!Array.isArray(t.parties) || new Set(t.parties).size < 2) erreurs.push(`${p}.parties doit contenir deux parties distinctes`);
  const parties = new Set(t.parties ?? []);
  const concessions = new Set();
  for (const [j, x] of (t.interets_declares ?? []).entries()) if (!parties.has(x.partie)) erreurs.push(`${p}.interets_declares[${j}] cite une partie absente`);
  for (const [j, x] of (t.concessions ?? []).entries()) {
    if (!x.id) erreurs.push(`${p}.concessions[${j}].id manque`); else if (concessions.has(x.id)) erreurs.push(`${p}.concessions[${j}].id est dupliqué`); else concessions.add(x.id);
    if (!parties.has(x.par) || !parties.has(x.pour)) erreurs.push(`${p}.concessions[${j}] cite une partie absente`);
  }
  for (const [j, x] of (t.contreparties ?? []).entries()) if (!parties.has(x.par) || !parties.has(x.pour)) erreurs.push(`${p}.contreparties[${j}] cite une partie absente`);
  const signatures = new Set((t.signatures ?? []).map(x => x.partie));
  if (['signe', 'actif', 'execute'].includes(t.statut)) for (const partie of t.parties ?? []) if (!signatures.has(partie)) erreurs.push(`${p}: signature absente pour ${partie}`);
  if (t.majeur) for (const partie of t.parties ?? []) {
    const donne = (t.contreparties ?? []).some(x => x.par === partie && x.valeur !== '' && x.unite && x.verification);
    const recoit = (t.contreparties ?? []).some(x => x.pour === partie);
    if (!donne || !recoit) erreurs.push(`${p}: contrepartie majeure incomplète pour ${partie}`);
  }
  if (t.statut === 'execute') {
    const prouvees = new Set((t.preuves_execution ?? []).map(x => x.concession_id));
    for (const x of t.concessions ?? []) if (!prouvees.has(x.id)) erreurs.push(`${p}: concession ${x.id} sans preuve d'exécution`);
  }
  for (const [j, x] of (t.preuves_execution ?? []).entries()) if (!concessions.has(x.concession_id)) erreurs.push(`${p}.preuves_execution[${j}] cite une concession absente`);
}
if (erreurs.length) { console.error(JSON.stringify({ valide: false, erreurs }, null, 2)); process.exit(1); }
console.log(JSON.stringify({ valide: true, traites: registre.traites.length, ids: [...ids] }, null, 2));
