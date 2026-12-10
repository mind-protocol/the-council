// Les essais de la boucle par événements (outils/horloge-boucle.mjs).   node outils/essais/horloge-boucle.essai.mjs
// Matière d'essai : l'archive de la partie 1, rejouée en mémoire. Rien n'est lu ni écrit dans la partie en cours.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rejouerArchive } from '../horloge.mjs';
import { tourParEvenements } from '../horloge-boucle.mjs';
import { enJson, deJson } from '../horloge-tour.mjs';      // la mémoire passe par le même chemin que dans la partie

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const ARCHIVE = path.join(PROJET, 'archives', 'partie-1-victoire-amere');
const jouer = (opts = {}) => rejouerArchive(ARCHIVE, { de: 30, a: 45, moteur: (args) => tourParEvenements(args, opts) }).map((T) => T.r);

const essais = [];
const essai = (nom, f) => essais.push([nom, f]);
let premiere;

essai('chaque tour va jusqu\'au bout, et chaque arrêt fait avancer la boucle', () => {
  premiere = jouer();
  assert.ok(premiere.length >= 10);
  for (const r of premiere) { assert.equal(r.fini, true); assert.equal(r.etapes, r.arrets.length + 1); }
  assert.ok(premiere.some((r) => r.arrets.length > 0), 'aucun arrêt sur ces tours : la reprise n\'est pas exercée');
});
essai('les minutes des arrêts ne reculent jamais et restent dans le tour', () => {
  for (const r of premiere) { let m = 0; for (const a of r.arrets) { assert.ok(a.minute >= m && a.minute >= 0); m = a.minute; } }
});
essai('rejouée, la boucle rend exactement la même chose', () => {
  const seconde = jouer();
  assert.deepEqual(seconde.map((r) => [r.etapes, r.arrets, r.journal]), premiere.map((r) => [r.etapes, r.arrets, r.journal]));
});
essai('la réponse est demandée une fois par question, arrêt ou non', () => {
  let appels = 0, bloquants = 0;
  const rs = jouer({ repondre: (v, t, minute, { asynchrone }) => { appels++; if (!asynchrone) bloquants++; assert.ok(v.pions && t.type && minute >= 0); } });
  assert.equal(appels, rs.reduce((n, r) => n + r.arrets.length + r.asynchrones.length, 0));
  assert.equal(bloquants, rs.reduce((n, r) => n + r.arrets.length, 0));
});
essai('une réponse écrite dans la vérité est gardée par la suite du tour', () => {
  const rs = jouer({ repondre: (v, t, minute, { asynchrone }) => { if (!asynchrone) v.marque_d_essai = (v.marque_d_essai || 0) + 1; } });
  for (const r of rs) assert.equal(r.verite.marque_d_essai || 0, r.arrets.length);
});
essai('reprise après chaque arrêt, mémoire passée par un fichier : le même tour que sans interruption', () => {
  const parMorceaux = (args) => {
    const tout = { arrets: [], journal: [] }; let reprise = null, ordres = args.ordres, r;
    for (let i = 0; i < 80; i++) {
      r = tourParEvenements({ ...args, ordres }, { reprise, unArret: true });
      tout.arrets.push(...r.arrets); tout.journal.push(...r.journal);
      if (r.fini) break;
      const e = JSON.parse(JSON.stringify(enJson(r.etat)));
      reprise = { minute: r.minute, etat: deJson(e) }; ordres = JSON.parse(JSON.stringify(r.ordres));
    }
    return { ...r, arrets: tout.arrets, journal: tout.journal };
  };
  const rs = rejouerArchive(ARCHIVE, { de: 30, a: 45, moteur: parMorceaux }).map((T) => T.r);
  for (const r of rs) assert.equal(r.fini, true);
  assert.equal(JSON.stringify(rs.map((r) => [r.arrets, r.journal])), JSON.stringify(premiere.map((r) => [r.arrets, r.journal])));
});

let rates = 0;
for (const [nom, f] of essais) { try { f(); console.log('ok   ' + nom); } catch (e) { rates++; console.log('RATÉ ' + nom + '\n     ' + String(e?.message || e).split('\n')[0]); } }
console.log(`\n${essais.length - rates}/${essais.length} essais passent.`);
process.exit(rates ? 1 : 0);
