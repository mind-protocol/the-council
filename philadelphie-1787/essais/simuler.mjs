// Joue les six semaines sans joueur (la Virginie garde sa ligne et ne dépose rien) et affiche les votes.
//   node essais/simuler.mjs [graine]
// Sert à régler la règle de vote : avec des fiches à peu près justes, on doit retrouver l'allure de l'été 1787.
import { donnees, nouvellePartie } from '../outils/partie.mjs';
import { cloreSemaine } from '../outils/semaine.mjs';

const D = donnees(), P = nouvellePartie(D, process.argv[2] || 'essai');
const ordre = D.etats.map((e) => e.id);
while (P.phase !== 'fini') {
  const film = await cloreSemaine(P, D);
  console.log(`\n=== Semaine ${film.semaine} ===`);
  for (const d of film.discours) console.log(`  discours : ${d.orateur} sur ${d.question}=${d.option} (${d.ebranles} ébranlés)`);
  for (const n of film.notes) console.log('  note : ' + n.slice(0, 110));
  for (const v of film.votes) {
    const ligne = ordre.filter((e) => v.parEtat[e]).map((e) => `${e}:${{ pour: '+', contre: '-', partage: '=' }[v.parEtat[e].resultat]}`).join(' ');
    console.log(`  ${v.adopte ? 'ADOPTÉ' : 'rejeté'} ${v.pour}-${v.contre}-${v.partages}  ${v.titre}  [${v.auteurs.join(', ')}]\n      ${ligne}   (pointage ${v.pointage.pour}-${v.pointage.contre}-${v.pointage.partages}${v.surprises.length ? ', surprises : ' + v.surprises.join(' ') : ''})`);
    if (v.comite_forme) console.log('      comité : ' + v.comite_forme.membres.join(', '));
  }
  console.log('  dispositions : ' + ordre.filter((e) => e in film.dispositions).map((e) => `${e} ${film.dispositions[e]}`).join(' · '));
}
console.log('\n=== Bilan ===');
for (const t of P.bilan.texte) console.log(`  ${t.nom} — ${t.texte}`);
console.log(`  signataires : ${P.bilan.signataires.length} ; partants : ${P.bilan.partants.join(', ') || 'aucun'} ; objectifs atteints : ${P.bilan.atteints}/3`);
