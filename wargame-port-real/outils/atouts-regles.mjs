// Régénère regles/atouts.md depuis donnees/atouts.json. À lancer depuis la racine du projet : node outils/atouts-regles.mjs
import fs from 'node:fs';
const c = JSON.parse(fs.readFileSync('donnees/atouts.json', 'utf8'));
const camp = (a) => a.camps.length === 2 ? 'les deux camps' : a.camps[0] === 'attaquant' ? "l'attaquant" : 'le défenseur';
const duree = (d) => d.permanent ? 'toute la partie' : d.tours ? (d.tours[0] === d.tours[1] ? `le tour ${d.tours[0]} seulement` : `les tours ${d.tours[0]} à ${d.tours[1]}`) : d.usages_par_cible ? 'une fois par cible' : d.usages_par_part ? 'une fois par part achetée' : d.usages ? (d.usages === 1 ? `une fois${d.condition === 'nuit' ? ' (la première nuit)' : ''}` : `${d.usages} fois`) : '—';
const connu = { depart: "l'adversaire le sait dès la mise en place", jeu: "l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`)", jamais: "l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle" };
const cible = { pion: 'sur le pion', porte: 'sur la porte', lieu: 'sur le lieu', rue: 'sur la rue', camp: 'dans le bandeau du camp (pas de place sur la carte)' };
const qui = (v) => (v || []).map((x) => ({ acheteur: 'son camp', adversaire: "l'adversaire", 'adversaire-si-revele': "l'adversaire une fois révélé" }[x] || x)).join(', ');
const L = [];
L.push(`# Les atouts — La prise de Port-Réal, seconde partie

Ce chapitre complète \`regles/livret.md\`. Le catalogue qui fait foi est \`donnees/atouts.json\` : si un chiffre diffère, c'est le catalogue qui a raison, et ce fichier se corrige.

## 1. Ce qu'est un atout

Un atout est une **situation de départ**, achetée sur le budget de l'armée et tenue secrète. Ce n'est jamais un pion : c'est une fiche à trois champs.

- \`depart\` : ce que l'atout change à l'état avant le premier tour (une porte affaiblie, un otage, un secteur en feu). \`outils/atouts.mjs\` l'applique.
- \`regle\` : ce que l'arbitre applique pendant la partie. Le dossier de chaque tour la lui rappelle (bloc « Atouts actifs »).
- \`marque\` : le sceau à six pans que la carte pose sur la cible, et qui le voit.

Un handicap est un atout à prix négatif : il rend des points à l'armée.

## 2. Les règles communes

1. **Un exemplaire de chaque**, sauf mention (l'or des banquiers : trois parts).
2. **${c.regles_communes.plafond_points} points d'atouts au plus** par camp, quel que soit le budget (\`plafond_points\` du catalogue). Repère : 400 hommes d'armes valent 14 points.
3. **Deux handicaps au plus** par camp. Les points rendus vont à l'armée ; ils ne comptent pas dans le plafond des atouts et ne le relèvent pas.
4. **Le secret.** Un atout ne se révèle à l'adversaire que lorsqu'il joue. Chaque fiche dit quand : dès le départ, en jouant, ou jamais. L'arbitre le marque par \`node outils/atouts.mjs reveler <id>\` ; la table ne montre alors à l'adversaire que le nom, la cible et la règle, jamais les tirages.
5. **L'ordre d'application.** Le défenseur d'abord, l'attaquant ensuite : une porte murée (16 points) puis fêlée tombe à 11 — la fêlure n'entame que le bois (5 au lieu de 10), pas les 6 points du mur.
6. **Les cibles qu'on ne connaît pas se tirent au sort.** Un atout qui vise un pion adverse que l'acheteur ne peut pas désigner (une bande du guet, un otage de maison) reçoit sa cible d'un tirage secret à la mise en place.
7. **Une tranche de colère vaut 2 points.**
8. **Les durées en tours** se comptent depuis le premier tour joué de la partie (\`premier_tour\` du registre).
9. **Les dés.** Les tirages de mise en place (contre-espionnage, tour du rappel de Vhagar, cibles tirées) sont jetés par \`outils/atouts.mjs\` et rangés dans le champ \`secret\` du registre. Les jets de partie passent par \`node outils/de.mjs\`, comme tous les autres.

## 3. Tenir les atouts pendant la partie

| Quand | Geste de l'arbitre |
|---|---|
| Mise en place, après les tirages | \`node outils/atouts.mjs appliquer --achats <fichier>\` (refuse tout si un achat est invalide) |
| Début de chaque tour, avant les vues | \`node outils/atouts-info.mjs tour [--nuit]\` puis \`node outils/vues.mjs\` |
| Un atout joue devant l'adversaire | \`node outils/atouts.mjs reveler <id>\` |
| Un usage est dépensé | \`node outils/atouts.mjs servir <id> [--cible <id>]\` |
| Sa durée est passée, ou sa condition est tombée | \`node outils/atouts.mjs eteindre <id>\` |
| Un doute | \`node outils/atouts.mjs registre arbitre\` (ou \`noirs\`, \`verts\` : ce que le camp en voit) |

Un atout **déjoué** par le contre-espionnage porte \`secret.dejoue\` : il ne joue pas, son camp le croit en place, et l'apprend le jour où il s'en sert.

## 4. Les fiches
`);
for (const [fam, nom] of Object.entries(c.familles)) {
  L.push(`### ${nom}\n`);
  for (const a of c.atouts.filter((x) => x.famille === fam)) {
    L.push(`#### ${a.nom} — ${a.prix < 0 ? `rend ${-a.prix} points` : `${a.prix} points`}\n`);
    L.push(`*${a.resume}*\n`);
    L.push(`- **Pour** : ${camp(a)}${a.max > 1 ? ` — jusqu'à ${a.max} parts` : ''}.`);
    if (a.choix?.length) L.push(`- **À désigner à l'achat** : ${a.choix.map((x) => `${x.libelle.replace(/\.$/, '')}${x.facultatif && !/sort/.test(x.libelle) ? ' (facultatif : tiré au sort sinon)' : ''}`).join(' ; ')}.`);
    L.push(`- **Dure** : ${duree(a.duree)}.`);
    L.push(`- **Secret** : ${connu[a.connu]}.`);
    L.push(`- **Marque** : \`pions/atouts/${a.marque.icone}.svg\`, ${cible[a.marque.cible]} ; vue par ${qui(a.marque.vue_par)}.`);
    L.push(`- **Règle** : ${a.regle}\n`);
  }
}
fs.writeFileSync('regles/atouts.md', L.join('\n'));
console.log(L.length, 'lignes');
