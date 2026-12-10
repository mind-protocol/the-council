// Essaie les entretiens et les paroles données : qui accepte quoi, et si la parole tient au vote.
//   node essais/paroles.mjs
import { donnees, nouvellePartie } from '../outils/partie.mjs';
import { decider } from '../outils/entretien.mjs';
import { cloreSemaine } from '../outils/semaine.mjs';

const D = donnees(), P = nouvellePartie(D, 'paroles');
for (let i = 0; i < 3; i++) await cloreSemaine(P, D);      // on arrive en semaine 4 : le Sénat et les esclaves sont ouverts
console.log('Semaine', P.semaine, '— on cherche des voix pour « Sénat selon la population »');
const il = { question: 'senat', option: 'population' };
let accords = 0;
for (const d of D.delegues.filter((x) => !x.absent && x.etat !== 'va')) {
  for (const vous of [null, { question: 'esclaves', option: 'entier' }, { question: 'esclaves', option: 'non' }, { question: 'esclaves', option: 'trois-cinquiemes' }]) {
    const copie = JSON.parse(JSON.stringify(P));
    const { decision } = decider(copie, D, d.id, { offre: { il, vous } });
    if (decision.type === 'accord') { accords++; console.log(`  ${d.nom} (${d.etat}) accepte${vous ? ' contre ' + vous.question + '=' + vous.option : ' sur une simple prière'}`); break; }
  }
}
console.log(accords, 'délégués peuvent être gagnés par une de ces trois approches.');
// une parole, puis le vote
const cible = D.delegues.find((d) => !d.absent && d.etat !== 'va' && decider(JSON.parse(JSON.stringify(P)), D, d.id, { offre: { il, vous: { question: 'esclaves', option: 'entier' } } }).decision.type === 'accord');
if (cible) {
  const r = decider(P, D, cible.id, { offre: { il, vous: { question: 'esclaves', option: 'entier' } } });
  console.log('\nParole prise :', r.decision.dit);
  P.feuille.ligne.esclaves = 'entier';
  P.feuille.motions = [{ type: 'adopter', elements: [il] }, { type: 'adopter', elements: [{ question: 'esclaves', option: 'entier' }] }];
  const film = await cloreSemaine(P, D);
  for (const v of film.votes) if (v.paroles.length || v.vos_paroles.length) console.log(`  ${v.titre} : ${v.pour}-${v.contre}-${v.partages}`, JSON.stringify(v.paroles), JSON.stringify(v.vos_paroles));
  console.log('  engagement :', JSON.stringify(P.engagements[0]));
}
