// Les batailles (etat/batailles.json) : des troupes rangées sous un chef nommé, qui reçoivent UN ordre pour toutes.
// Une troupe reste un pion à part (effectif, moral, fatigue, place) : la bataille n'est qu'un lien de commandement.
// Les dragons, les personnes et les trésors n'entrent dans aucune bataille. Une troupe qui n'est pas dans le secteur
// de la troupe du chef est DÉTACHÉE : elle garde son dernier ordre et ne reçoit les nouveaux que par messager.
//
//   node outils/batailles.mjs                         liste toutes les batailles (arbitre)
//   node outils/batailles.mjs liste <camp>            celles d'un camp
//   node outils/batailles.mjs auto <camp> [--ecrire]  propose un rangement (par siège et par secteur) ; --ecrire l'enregistre
//   node outils/batailles.mjs former <camp> <id> --nom "L'Est" --chef <pion> [--chef-nom "lord Celtigar"] --membres a,b,c
//   node outils/batailles.mjs rattacher <id> <pion>   la troupe entre dans la bataille (et quitte la sienne)
//   node outils/batailles.mjs detacher <pion>         la troupe sort de sa bataille et se commande seule
//   node outils/batailles.mjs chef <id> <pion> [--chef-nom "…"]   le chef passe à une autre troupe de la bataille
//   node outils/batailles.mjs dissoudre <id>          chef tué ou pris : ses troupes agissent d'elles-mêmes (initiative)
// Tout changement est consigné dans mj/calculs.jsonl.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const abs = (...p) => path.join(RACINE, ...p);
const lireOuNul = (...p) => { try { return JSON.parse(fs.readFileSync(abs(...p), 'utf8')); } catch { return null; } };
const fin = (m) => { console.error(m); process.exit(1); };
const HORS = new Set(['dragon', 'dragon-enchaine', 'personne', 'tresor', 'reseau']);
const CAMPS = ['noirs', 'verts'];
const REL = ['etat', 'batailles.json'];
const LISEZ = "Les batailles de chaque camp : un chef, la troupe avec laquelle il se tient (chef.pion), les troupes rangées sous lui (membres, la troupe du chef comprise). Tenu par outils/batailles.mjs ; l'arbitre l'applique (rattacher, detacher, dissoudre) quand un ordre de réorganisation a pris effet. Une troupe hors du secteur de la troupe du chef est détachée.";

const verite = lireOuNul('etat', 'verite.json');
if (!verite) fin('etat/verite.json est introuvable.');
const pions = new Map(verite.pions.map((p) => [p.id, p]));
const etat = lireOuNul(...REL) || { _lisez_moi: LISEZ, noirs: [], verts: [] };
for (const c of CAMPS) etat[c] ||= [];
const toutes = () => CAMPS.flatMap((c) => etat[c].map((b) => ({ ...b, camp: c })));
const trouver = (id) => { for (const c of CAMPS) { const b = etat[c].find((x) => x.id === id); if (b) return [c, b]; } return fin(`Bataille « ${id} » inconnue.`); };
const batailleDe = (idPion) => { for (const c of CAMPS) for (const b of etat[c]) if (b.membres.includes(idPion)) return [c, b]; return null; };
const pion = (id, camp) => {
  const p = pions.get(id);
  if (!p) fin(`Pion « ${id} » inconnu.`);
  if (camp && p.camp !== camp) fin(`${p.nom} n'est pas du camp des ${camp}.`);
  if (HORS.has(p.type)) fin(`${p.nom} (${p.type}) n'entre dans aucune bataille.`);
  return p;
};
const opt = (args, nom) => { const i = args.indexOf('--' + nom); return i >= 0 ? args[i + 1] : null; };
const slug = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function decrire(b) {
  const chef = pions.get(b.chef?.pion);
  const lignes = [`${b.id} — ${b.nom} (${b.camp}, siège ${b.siege || '?'}) ; chef : ${b.chef?.nom || '?'}, avec ${chef?.nom || '?'} (${chef?.secteur || 'secteur ?'})`];
  for (const id of b.membres) {
    const p = pions.get(id);
    if (!p) { lignes.push(`   ? ${id} (pion disparu)`); continue; }
    const loin = chef && p.secteur !== chef.secteur;
    lignes.push(`   ${loin ? 'DÉTACHÉE' : 'en ligne '}  ${p.nom} [${p.id}] ${p.effectif ?? ''} — ${p.secteur || '?'}${p.etat ? ', ' + p.etat : ''}`);
  }
  return lignes;
}
function consigner(commande, changements) {
  fs.writeFileSync(abs(...REL), JSON.stringify(etat, null, 2) + '\n');
  const tour = lireOuNul('partie.json')?.echelles?.ville?.tour ?? null;
  fs.mkdirSync(abs('mj'), { recursive: true });
  fs.appendFileSync(abs('mj', 'calculs.jsonl'), JSON.stringify({ quand: new Date().toISOString(), tour, commande: 'batailles ' + commande, lignes: changements, des: [], changements, suite: [] }) + '\n');
  for (const l of changements) console.log(l);
}
// le chef d'une troupe : son champ `chef`, sinon « le capitaine de … »
const nomChef = (p) => p.chef || p.commandant || `le capitaine des ${p.nom}`;

const [cmd = 'liste', ...args] = process.argv.slice(2);
if (cmd === 'liste') {
  const camp = args[0];
  const l = toutes().filter((b) => !camp || b.camp === camp);
  if (!l.length) console.log('Aucune bataille.');
  for (const b of l) console.log(decrire(b).join('\n'));
  const libres = [...pions.values()].filter((p) => (!camp || p.camp === camp) && CAMPS.includes(p.camp) && !HORS.has(p.type) && !batailleDe(p.id));
  if (libres.length) console.log('Hors bataille : ' + libres.map((p) => `${p.nom} [${p.id}]`).join(' ; '));
} else if (cmd === 'auto') {
  const camp = args[0];
  if (!CAMPS.includes(camp)) fin('auto <noirs|verts> [--ecrire]');
  // un rangement par siège et par secteur ; les troupes rendues, détruites ou en déroute restent hors bataille
  const groupes = new Map();
  for (const p of pions.values()) {
    if (p.camp !== camp || HORS.has(p.type) || /rendu|d[ée]truit|d[ée]route|abattu/i.test(p.etat || '')) continue;
    const cle = (p.joueur || camp) + '|' + (p.secteur || '?');
    groupes.set(cle, [...(groupes.get(cle) || []), p]);
  }
  const propose = [];
  for (const [cle, liste] of groupes) {
    if (liste.length < 2) continue;
    const [siege, secteur] = cle.split('|');
    const tete = [...liste].sort((a, b) => (b.effectif || 0) - (a.effectif || 0))[0];
    propose.push({ id: slug(`${siege}-${secteur}`), nom: `Bataille de ${secteur}`, siege, chef: { nom: nomChef(tete), pion: tete.id }, membres: liste.map((p) => p.id) });
  }
  for (const b of propose) console.log(decrire({ ...b, camp }).join('\n'));
  if (args.includes('--ecrire')) { etat[camp] = propose; consigner(`auto ${camp}`, [`Batailles des ${camp} rangées : ${propose.map((b) => `${b.nom} (${b.membres.length})`).join(' ; ') || 'aucune'}`]); }
  else console.log('\n(rien d\'écrit : ajouter --ecrire)');
} else if (cmd === 'former') {
  const [camp, id] = args;
  if (!CAMPS.includes(camp) || !id) fin('former <camp> <id> --nom … --chef <pion> --membres a,b,c');
  if (toutes().some((b) => b.id === id)) fin(`La bataille « ${id} » existe déjà.`);
  const membres = String(opt(args, 'membres') || '').split(',').map((s) => s.trim()).filter(Boolean);
  const chefPion = opt(args, 'chef') || membres[0];
  if (!chefPion) fin('Il faut au moins --chef <pion>.');
  if (!membres.includes(chefPion)) membres.unshift(chefPion);
  const ps = membres.map((m) => pion(m, camp));
  const changements = [];
  for (const p of ps) { const d = batailleDe(p.id); if (d) { d[1].membres = d[1].membres.filter((x) => x !== p.id); changements.push(`${p.nom} quitte ${d[1].nom}`); } }
  const tete = pions.get(chefPion);
  const b = { id, nom: opt(args, 'nom') || id, siege: opt(args, 'siege') || tete.joueur || null, chef: { nom: opt(args, 'chef-nom') || nomChef(tete), pion: chefPion }, membres };
  etat[camp].push(b);
  consigner(`former ${camp} ${id}`, [...changements, `Bataille formée : ${b.nom}, chef ${b.chef.nom} (avec ${tete.nom}), ${membres.length} troupes : ${ps.map((p) => p.nom).join(', ')}`]);
} else if (cmd === 'rattacher') {
  const [id, idPion] = args;
  const [camp, b] = trouver(id);
  const p = pion(idPion, camp);
  if (b.membres.includes(p.id)) fin(`${p.nom} est déjà dans ${b.nom}.`);
  const changements = [];
  const d = batailleDe(p.id);
  if (d) {
    if (d[1].chef?.pion === p.id) fin(`${p.nom} porte le chef de ${d[1].nom} : changer de chef (chef) ou dissoudre d'abord.`);
    d[1].membres = d[1].membres.filter((x) => x !== p.id); changements.push(`${p.nom} quitte ${d[1].nom}`);
  }
  b.membres.push(p.id);
  const chef = pions.get(b.chef.pion);
  consigner(`rattacher ${id} ${idPion}`, [...changements, `${p.nom} entre dans ${b.nom}${chef && chef.secteur !== p.secteur ? ` — DÉTACHÉE tant qu'elle n'a pas rejoint ${chef.secteur}` : ''}`]);
} else if (cmd === 'detacher') {
  const p = pion(args[0]);
  const d = batailleDe(p.id);
  if (!d) fin(`${p.nom} n'est dans aucune bataille.`);
  if (d[1].chef?.pion === p.id) fin(`${p.nom} porte le chef de ${d[1].nom} : changer de chef (chef) ou dissoudre d'abord.`);
  d[1].membres = d[1].membres.filter((x) => x !== p.id);
  consigner(`detacher ${p.id}`, [`${p.nom} sort de ${d[1].nom} et se commande seule`]);
} else if (cmd === 'chef') {
  const [id, idPion] = args;
  const [camp, b] = trouver(id);
  const p = pion(idPion, camp);
  if (!b.membres.includes(p.id)) fin(`${p.nom} n'est pas dans ${b.nom}.`);
  b.chef = { nom: opt(args, 'chef-nom') || nomChef(p), pion: p.id };
  consigner(`chef ${id} ${idPion}`, [`${b.nom} : le chef est désormais ${b.chef.nom}, avec ${p.nom}`]);
} else if (cmd === 'dissoudre') {
  const [camp, b] = trouver(args[0]);
  etat[camp] = etat[camp].filter((x) => x !== b);
  consigner(`dissoudre ${b.id}`, [`${b.nom} est dissoute : ${b.membres.map((m) => pions.get(m)?.nom || m).join(', ')} agissent d'elles-mêmes (initiative des capitaines) jusqu'à ce qu'un ordre les rattache`]);
} else fin('Commande inconnue. Voir l\'en-tête de outils/batailles.mjs.');
