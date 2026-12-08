// Fabrique les données d'exemple de la démonstration des marques (page/atouts-demo.html) à partir d'une copie d'essai
// où les atouts ont été posés : pour chaque camp, SA vue du registre (outils/atouts-vue.mjs), les pions qu'il voit,
// et ce qu'il peut désigner à l'achat. Rien de l'autre camp n'entre dans le fichier d'un camp.
//
//   node outils/atouts-exemple.mjs --racine <copie d'essai> [--vers donnees/atouts-exemple]
//
// À ne lancer que sur une copie à l'état FABRIQUÉ : ce qu'il écrit va dans donnees/, que le serveur sert à tout le monde.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { vuePour, fuites } from './atouts-vue.mjs';
import { lireContexte, ciblesPour } from './atouts.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : null; };
if (!opt('racine')) { console.error('usage : node outils/atouts-exemple.mjs --racine <copie d\'essai> [--vers donnees/atouts-exemple]'); process.exit(1); }
const racine = path.resolve(opt('racine')), vers = path.resolve(ICI, opt('vers') || 'donnees/atouts-exemple');
const lire = (rel) => JSON.parse(fs.readFileSync(path.join(racine, rel), 'utf8'));
const registre = lire('etat/atouts.json'), ctx = lireContexte(racine);
fs.mkdirSync(vers, { recursive: true });
for (const camp of ['noirs', 'verts']) {
  const f = fuites(registre, camp);
  if (f.length) { console.error(`FUITE dans la vue des ${camp} : ${f.join(' ; ')}`); process.exit(1); }
  const vue = lire(`etat/vue-${camp}.json`), autre = camp === 'noirs' ? 'verts' : 'noirs';
  const pions = [
    ...vue.forces.filter((p) => p.x != null).map((p) => ({ id: p.id, nom: p.nom, type: p.type, camp, x: p.x, y: p.y })),
    ...vue.observations.filter((o) => o.x != null).map((o) => ({ id: o.pion, nom: o.titre, type: o.pion_type, camp: autre, x: o.x, y: o.y, observe: true })),
  ];
  fs.writeFileSync(path.join(vers, `vue-${camp}.json`), JSON.stringify({ _lisez_moi: `EXEMPLE fabriqué pour page/atouts-demo.html (outils/atouts-exemple.mjs) : ce que le camp des ${camp} voit des atouts, les pions qu'il voit, ce qu'il peut désigner. Armée verte inventée.`, camp, budget: registre.comptes[camp].budget, atouts: vuePour(registre, camp), pions, cibles: ciblesPour(ctx, camp) }, null, 1) + '\n');
  console.log(`${camp} : ${vuePour(registre, camp).marques.length} marques, ${pions.length} pions vus → ${path.relative(ICI, path.join(vers, `vue-${camp}.json`))}`);
}
