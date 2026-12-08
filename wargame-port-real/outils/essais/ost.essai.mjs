// Les essais de l'annonce de l'ost du roi (outils/auto.mjs, livret chapitre 14 bis) : vague de loin, sûre de près.
//   node outils/essais/ost.essai.mjs
// Aucun fichier n'est lu ni écrit : le drapeau --essai est posé avant de charger le moteur, qui n'inscrit alors aucun tirage.
import assert from 'node:assert/strict';
process.argv.push('--essai');
const { ost } = await import('../auto.mjs');

// l'avant-garde arrive à l'aube du jour 5 ; `moment` : le jour et le moment où l'on prend les nouvelles
const dire = (jour, quoi, plus = {}) => { const j = { tour: 1, lignes: [], changements: [], suite: [], des: [], verite: { tirages: { ost: { jour_avant_garde: 5, demi_journee: 'aube', ...plus } } } }; ost(j, { jour, quoi }); return j; };
const essais = [], essai = (nom, f) => essais.push([nom, f]);

essai('à quatre jours : une rumeur, à deux jours près, donnée pour peu sûre', () => {
  const j = dire(1, 'aube'), t = j.lignes.join(' ');
  assert.match(t, /rien de sûr/); const m = /à (\d) ou (\d) jours/.exec(t);
  assert.ok(m && Number(m[2]) - Number(m[1]) === 2 && Number(m[1]) <= 4 && Number(m[2]) >= 4, t);
});
essai('à deux jours : une fourchette d une demi-journée', () => {
  const t = dire(3, 'aube').lignes.join(' ');
  assert.match(t, /jour\(s\) de marche/); assert.doesNotMatch(t, /rien de sûr/);
});
essai('le matin du dernier jour, quand elle arrive le soir : ses coureurs sont en vue', () => {
  const t = dire(4, 'aube', { demi_journee: 'soir', jour_avant_garde: 4 }).lignes.join(' ');
  assert.match(t, /coureurs.*en vue.*ce soir/);
});
essai('la veille au soir, quand elle arrive à l aube : ses feux sont en vue', () => {
  const t = dire(4, 'soir').lignes.join(' ');
  assert.match(t, /feux.*à l'aube/);
});
essai('un soir ordinaire : pas de nouvelle', () => { assert.equal(dire(2, 'soir').lignes.length, 0); });
essai('le jour venu : l ost arrive', () => { const j = dire(5, 'aube'); assert.match(j.changements.join(' '), /OST DU ROI ARRIVE/); assert.equal(j.verite.tirages.ost.arrivee_au_jour, 5); });

let rates = 0;
for (const [nom, f] of essais) { try { f(); console.log('ok   ' + nom); } catch (e) { rates++; console.log('RATÉ ' + nom + '\n     ' + String(e?.message || e).split('\n')[0]); } }
console.log(`\n${essais.length - rates}/${essais.length} essais passent.`);
process.exit(rates ? 1 : 0);
