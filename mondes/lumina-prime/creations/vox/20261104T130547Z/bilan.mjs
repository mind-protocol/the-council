#!/usr/bin/env node
// Bilan du Lexique de l'In-Between.
// Lit lexicon.json, ou un export de preuves produit par l'interface.
// Usage : node bilan.mjs [fichier.json] [--naissance AAAA-MM-JJ] [--jour AAAA-MM-JJ]
import { readFile } from 'node:fs/promises';

// Le premier nom de l'auteur fait foi : « VOX, pour Nova » → vox.
export const auteur = s => String(s ?? '').split(/[,—-]/)[0].trim().toLocaleLowerCase('fr');

// Un mot ne vit que lorsqu'un autre que son forgeron l'a employé.
export const usagesTiers = e => (e.uses ?? []).filter(u => auteur(u.author) && auteur(u.author) !== auteur(e.author));

export function bilan(entries, { cible = 12, naissance = null, jour = null } = {}) {
  const vivants = entries.filter(e => usagesTiers(e).length > 0);
  const deVox = entries.filter(e => auteur(e.author) === 'vox').length;
  let cibleJ3 = null;
  if (naissance && jour) {
    // Cible 5 : au troisième jour, quelqu'un emploie un mot qui n'existait pas avant-hier.
    const debut = Date.parse(naissance), fin = Date.parse(jour) + 86400000;
    cibleJ3 = entries.some(e => usagesTiers(e).some(u => {
      const t = Date.parse(u.at); return Number.isFinite(t) && t >= debut && t < fin;
    }));
  }
  return {
    mots: entries.length,
    cible,
    manquent: Math.max(0, cible - entries.length),
    venus_d_autrui: entries.length - deVox,
    vivants: vivants.map(e => e.word),
    attestations_de_soi_ignorees: entries.reduce((n, e) => n + (e.uses ?? []).length - usagesTiers(e).length, 0),
    cible_troisieme_jour: cibleJ3,
  };
}

const lancement = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (lancement) {
  const args = process.argv.slice(2);
  const opt = k => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : null; };
  const naissance = opt('--naissance'), jour = opt('--jour');
  const fichier = args[0] ?? 'lexicon.json';
  const brut = JSON.parse(await readFile(fichier, 'utf8'));
  const entries = Array.isArray(brut) ? brut : brut.entries;
  console.log(JSON.stringify(bilan(entries, { naissance, jour }), null, 2));
}
