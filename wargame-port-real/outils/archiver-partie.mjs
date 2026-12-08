// Range la partie qui vient de finir dans archives/, et laisse la table prête pour la suivante.
//
//   node outils/archiver-partie.mjs                  range, puis refait une partie neuve (tour 1) par installer-partie.mjs --tout
//   node outils/archiver-partie.mjs --sans-installer range seulement : il restera à installer la partie suivante
//   node outils/archiver-partie.mjs --essai          dit ce qui serait rangé, sans rien toucher
//   … --nom <nom>                                    nom du dossier d'archive (défaut : partie-<date>-<heure>)
//   … --meme-en-cours                                range même si l'arbitre n'a pas déclaré la fin
//
// À lancer SERVEUR ARRÊTÉ : il refuse de travailler tant que le port de la table répond.
// Tout ce qui appartient à la partie est DÉPLACÉ tel quel, sans être lu : l'état, les ordres, les comptes rendus,
// les fils, le journal et les sessions de l'arbitre, les carnets des IA, les sessions du chef des armées, les
// brouillons, les instantanés, et dans mise-en-place/v2/ le conseil de placement de chaque camp et les armées écartées
// (rangés sous mise-en-place-v2/). Les règles, les données, les prompts, la page et la mise en place ne bougent pas.
// partie.json est COPIÉ dans l'archive, puis réécrit par l'installation (qui en garde les sièges et le mode).
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { RESTES_DE_PARTIE } from './composition.mjs';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const abs = (...p) => path.join(RACINE, ...p);
const arg = (n) => process.argv.includes(n);
const apres = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const essai = arg('--essai');
const PORT = Number(process.env.PORT || 8137);

// ce qui appartient à UNE partie
const DOSSIERS = ['etat', 'ordres', 'comptes-rendus', 'chat', 'mj', 'ia', 'conseil', 'brouillons', 'instantanes', 'journal-serveur'];

const portOuvert = () => new Promise((ok) => {
  const s = net.connect({ port: PORT, host: '127.0.0.1' });
  s.setTimeout(800);
  s.on('connect', () => { s.destroy(); ok(true); });
  s.on('error', () => ok(false));
  s.on('timeout', () => { s.destroy(); ok(false); });
});
const compter = (d) => {
  let n = 0;
  const voir = (p) => { for (const e of fs.readdirSync(p, { withFileTypes: true })) { if (e.isDirectory()) voir(path.join(p, e.name)); else n++; } };
  if (fs.existsSync(d)) voir(d);
  return n;
};

const partie = fs.existsSync(abs('partie.json')) ? JSON.parse(fs.readFileSync(abs('partie.json'), 'utf8')) : null;
if (!partie) { console.error('  pas de partie.json : rien à ranger.'); process.exit(1); }
const ech = partie.echelle, E = partie.echelles?.[ech] || {};
if (!E.fin && !arg('--meme-en-cours')) {
  console.error(`  La partie n'est pas déclarée finie (partie.json, echelles.${ech}.fin absent ; tour ${E.tour}).`);
  console.error('  Pour la ranger quand même : --meme-en-cours');
  process.exit(1);
}
if (!essai && await portOuvert()) {
  console.error(`  La table tourne encore (port ${PORT}) : arrête le serveur avant de ranger la partie.`);
  process.exit(1);
}

const d = new Date(), deux = (n) => String(n).padStart(2, '0');
const nom = apres('--nom') || `partie-${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}-${deux(d.getHours())}h${deux(d.getMinutes())}`;
const dest = abs('archives', nom);
if (fs.existsSync(dest)) { console.error(`  archives/${nom} existe déjà : choisis un autre --nom.`); process.exit(1); }

console.log(`  ${essai ? 'ESSAI — rien ne sera touché. ' : ''}Partie « ${partie.nom || partie.id} », ${ech}, tour ${E.tour}${E.fin ? `, finie (${E.fin.issue || E.fin.raison || 'fin déclarée'})` : ', EN COURS'}`);
console.log(`  vers archives/${nom}/`);
let total = 0;
const presents = DOSSIERS.filter((x) => fs.existsSync(abs(x)));
for (const x of presents) { const n = compter(abs(x)); total += n; console.log(`    ${x}/`.padEnd(24) + `${n} fichier(s)`); }
// dans mise-en-place/v2/ : le conseil de placement de chaque camp et les armées écartées appartiennent à la partie (noms seuls, rien n'est lu)
const V2 = abs('mise-en-place', 'v2'), restes = fs.existsSync(V2) ? fs.readdirSync(V2).filter((f) => RESTES_DE_PARTIE.test(f)) : [];
if (restes.length) console.log('    mise-en-place/v2/'.padEnd(24) + `${restes.length} fichier(s) du conseil de placement et armées écartées`);
console.log('    partie.json'.padEnd(24) + 'copié');
if (essai) { console.log(`  ${total + restes.length} fichier(s) seraient déplacés.`); process.exit(0); }

fs.mkdirSync(dest, { recursive: true });
fs.copyFileSync(abs('partie.json'), path.join(dest, 'partie.json'));
// déplacés AVANT la copie des règles du moment : ils n'y sont pas recopiés, et la partie suivante repart sans eux
if (restes.length) {
  fs.mkdirSync(path.join(dest, 'mise-en-place-v2'), { recursive: true });
  for (const f of restes) fs.renameSync(path.join(V2, f), path.join(dest, 'mise-en-place-v2', f));
  console.log(`  ${restes.length} fichier(s) de mise-en-place/v2/ rangés dans archives/${nom}/mise-en-place-v2/`);
}
// les consignes et les règles telles qu'elles étaient jouées : une copie, pour relire la partie plus tard
for (const x of ['prompts', 'regles', 'echelles', 'mise-en-place']) if (fs.existsSync(abs(x))) fs.cpSync(abs(x), path.join(dest, '_regles-du-moment', x), { recursive: true });
for (const x of ['regles.json', 'lanceur.json']) if (fs.existsSync(abs(x))) fs.copyFileSync(abs(x), path.join(dest, '_regles-du-moment', x));
for (const x of presents) {
  fs.renameSync(abs(x), path.join(dest, x));
  fs.mkdirSync(abs(x), { recursive: true });
}
const range = presents.reduce((s, x) => s + compter(path.join(dest, x)), 0);
if (range !== total) { console.error(`  ATTENTION : ${total} fichiers comptés, ${range} retrouvés dans l'archive. Vérifie archives/${nom}/ avant d'aller plus loin.`); process.exit(1); }
fs.writeFileSync(path.join(dest, 'LISEZ-MOI.md'),
  `# ${partie.nom || partie.id} — partie rangée le ${d.toISOString()}\n\n`
  + `Échelle ${ech}, arrêtée au tour ${E.tour}.\n\n`
  + (E.fin ? `Fin déclarée par l'arbitre : ${JSON.stringify(E.fin)}\n\n` : `Rangée sans fin déclarée.\n\n`)
  + `Le dossier contient tout ce qui appartenait à la partie (état, ordres, comptes rendus, fils, journal de l'arbitre, carnets des IA, sessions), déplacé tel quel,\n`
  + `et sous \`_regles-du-moment/\` une copie des règles, consignes et réglages tels qu'ils étaient joués.\n`);
console.log(`  ${range} fichier(s) rangés dans archives/${nom}/`);

if (arg('--sans-installer')) {
  console.log("  Les dossiers de la partie sont vides. Il reste à installer la suivante : node outils/installer-partie.mjs --tout");
} else {
  console.log('  Installation d\'une partie neuve (tour 1) :');
  execFileSync(process.execPath, [abs('outils', 'installer-partie.mjs'), '--tout'], { cwd: RACINE, stdio: 'inherit' });
  console.log('  Prêt. Relance la table quand tu veux commencer.');
}
