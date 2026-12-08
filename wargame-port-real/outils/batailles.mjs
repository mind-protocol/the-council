// Les batailles (etat/batailles.json) : des troupes rangées sous un chef nommé, qui reçoivent UN ordre pour toutes.
// Une troupe reste un pion à part (effectif, moral, fatigue, place) : la bataille n'est qu'un lien de commandement.
// Les dragons, les personnes et les trésors n'entrent dans aucune bataille. Une troupe qui n'est pas dans le secteur
// de la troupe du chef est DÉTACHÉE : elle garde son dernier ordre et ne reçoit les nouveaux que par messager.
//
//   node outils/batailles.mjs                         liste toutes les batailles (arbitre)
//   node outils/batailles.mjs liste <camp>            celles d'un camp
//   node outils/batailles.mjs auto <camp> [--ecrire] [--max N]  propose un rangement (par siège et par secteur) ; --ecrire l'enregistre ;
//                                                     --max N : N batailles au plus, les plus petites rejoignent la plus proche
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
const SUD_EN_HAUT = false;      // sur la carte de la ville, y croît vers le nord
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
  // Dans un même secteur, des troupes posées en paquets distincts font des batailles distinctes : on relie ce qui est à
  // moins de SEUIL mètres, puis une troupe restée seule rejoint le paquet le plus proche. Les navires d'un siège font
  // une flotte à eux, quel que soit leur secteur.
  const SEUIL = Number(opt(args, 'seuil')) || 250;
  const NAVIRES = new Set(Object.keys(lireOuNul('donnees', 'types-pions.json')?.navires || {}));
  const dist = (p, q) => Math.hypot((p.x ?? 0) - (q.x ?? 0), (p.y ?? 0) - (q.y ?? 0));
  const paquets = (liste) => {
    let ps = liste.map((p) => [p]);
    for (let fusion = true; fusion;) {
      fusion = false;
      for (let i = 0; i < ps.length && !fusion; i++) for (let j = i + 1; j < ps.length && !fusion; j++)
        if (ps[i].some((p) => ps[j].some((q) => dist(p, q) <= SEUIL))) { ps[i].push(...ps.splice(j, 1)[0]); fusion = true; }
    }
    while (ps.length > 1 && ps.some((g) => g.length === 1)) {
      const seul = ps.find((g) => g.length === 1), autres = ps.filter((g) => g !== seul);
      autres.sort((g, h) => Math.min(...g.map((q) => dist(seul[0], q))) - Math.min(...h.map((q) => dist(seul[0], q))))[0].push(seul[0]);
      ps = autres;
    }
    return ps;
  };
  const centre = (l) => [l.reduce((n, p) => n + (p.x ?? 0), 0) / l.length, l.reduce((n, p) => n + (p.y ?? 0), 0) / l.length];
  const propose = [], flottes = new Map();
  for (const [cle, liste] of [...groupes]) {
    const [siege] = cle.split('|'), nefs = liste.filter((p) => NAVIRES.has(p.type));
    if (!nefs.length) continue;
    flottes.set(siege, [...(flottes.get(siege) || []), ...nefs]);
    groupes.set(cle, liste.filter((p) => !NAVIRES.has(p.type)));
  }
  for (const [cle, liste] of groupes) {
    if (liste.length < 2) continue;
    const [siege, secteur] = cle.split('|'), ps = paquets(liste), [cx, cy] = centre(liste);
    const pris = new Set();
    for (const g of ps.sort((x, y) => y.length - x.length)) {
      const tete = [...g].sort((a, b) => (b.effectif || 0) - (a.effectif || 0))[0];
      let cote = '';
      if (ps.length > 1) {
        const [gx, gy] = centre(g), dx = gx - cx, dy = gy - cy;      // y croît vers le nord sur cette carte ? non : on nomme par le plus grand écart
        const choix = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? ['est', 'nord', 'sud', 'ouest'] : ['ouest', 'sud', 'nord', 'est']) : (dy >= 0 ? [SUD_EN_HAUT ? 'sud' : 'nord', 'est', 'ouest'] : [SUD_EN_HAUT ? 'nord' : 'sud', 'ouest', 'est']);
        cote = choix.find((c) => !pris.has(c)) || String(pris.size + 1); pris.add(cote);
      }
      // le plus gros paquet garde l'identifiant simple du secteur : les ordres déjà donnés à « siège-secteur » tiennent
      const premier = g === ps[0];
      propose.push({ id: slug(`${siege}-${secteur}${premier || !cote ? '' : '-' + cote}`), nom: `Bataille de ${secteur}${cote ? ' (' + cote + ')' : ''}`, siege, chef: { nom: nomChef(tete), pion: tete.id }, membres: g.map((p) => p.id) });
    }
  }
  const lesFlottes = [];
  for (const [siege, nefs] of flottes) {
    if (nefs.length < 2) continue;
    const tete = [...nefs].sort((a, b) => (b.effectif || b.nombre || 0) - (a.effectif || a.nombre || 0))[0];
    lesFlottes.push({ id: slug(`${siege}-flotte`), nom: 'La flotte', siege, chef: { nom: nomChef(tete), pion: tete.id }, membres: nefs.map((p) => p.id) });
  }
  // Autant de batailles que de commandants, ni plus ni moins. --max N : pour tout le camp ; --max-par-siege a=4,b=3 :
  // pour chaque souverain (deux attaquants humains : chacun a les siennes, on ne fond jamais celles de l'un dans celles
  // de l'autre). En trop : la plus petite rejoint la plus proche, ses troupes y sont détachées. En moins (toute l'armée
  // posée au même endroit) : la plus nombreuse est coupée en deux par armes, jusqu'à ce que chaque commandant ait la sienne.
  const max = Number(opt(args, 'max')) || 0, ou = (b) => { const p = pions.get(b.chef.pion); return [p?.x ?? 0, p?.y ?? 0]; };
  const parSiege = Object.fromEntries(String(opt(args, 'max-par-siege') || '').split(',').map((x) => x.split('=')).filter(([s, n]) => s && Number(n) > 0).map(([s, n]) => [s, Number(n)]));
  const poids = (b) => b.membres.reduce((n, id) => n + (pions.get(id)?.effectif || 0), 0);
  const nomArme = (id) => String(pions.get(id)?.nom || pions.get(id)?.type || '?').replace(/\s*\(\d+\)\s*$/, '');
  const ajuster = (lot, plafond, flottesDuLot) => {      // lot : les batailles concernées (toutes, ou celles d'un siège) ; rend la liste ajustée
    while (plafond > 0 && lot.length > plafond) {
      const petite = [...lot].sort((a, b) => poids(a) - poids(b))[0], [x, y] = ou(petite);
      const proche = lot.filter((b) => b !== petite).sort((a, b) => Math.hypot(ou(a)[0] - x, ou(a)[1] - y) - Math.hypot(ou(b)[0] - x, ou(b)[1] - y))[0];
      proche.membres.push(...petite.membres);
      lot.splice(lot.indexOf(petite), 1);
    }
    for (const fl of flottesDuLot) if (!plafond || lot.length < plafond) lot.push(fl);
    for (let garde = 0; plafond > 0 && lot.length < plafond && garde < 40; garde++) {
      const grosse = [...lot].filter((b) => b.membres.length >= 2 && b.nom !== 'La flotte').sort((a, b) => b.membres.length - a.membres.length || poids(b) - poids(a))[0];
      if (!grosse) break;
      // par armes : les armes les plus nombreuses d'abord, chacune va au côté le moins chargé ; une seule arme : on coupe en deux
      const armes = new Map();
      for (const id of grosse.membres) armes.set(nomArme(id), [...(armes.get(nomArme(id)) || []), id]);
      let ici = [], la = [];
      if (armes.size >= 2) for (const g of [...armes.values()].sort((a, b) => b.length - a.length)) (ici.length <= la.length ? ici : la).push(...g);
      else { const tous = [...grosse.membres]; ici = tous.slice(0, Math.ceil(tous.length / 2)); la = tous.slice(ici.length); }
      if (!ici.includes(grosse.chef.pion)) [ici, la] = [la, ici];      // le chef garde sa bataille et son identifiant
      const tete = la.map((id) => pions.get(id)).sort((a, b) => (b.effectif || 0) - (a.effectif || 0))[0];
      const armesDe = (ids) => [...new Set(ids.map(nomArme))];
      let n = 2; while (lot.some((b) => b.id === `${grosse.id}-${n}`) || propose.some((b) => b.id === `${grosse.id}-${n}`)) n++;
      grosse.membres = ici;
      lot.push({ id: `${grosse.id}-${n}`, nom: armesDe(la).length === 1 ? `Les ${armesDe(la)[0]}` : `${grosse.nom} (${n})`, siege: grosse.siege, chef: { nom: nomChef(tete), pion: tete.id }, membres: la });
    }
    return lot;
  };
  if (Object.keys(parSiege).length) {
    const sieges = [...new Set([...propose, ...lesFlottes].map((b) => b.siege))], tout = [];
    for (const s of sieges) tout.push(...ajuster(propose.filter((b) => b.siege === s), parSiege[s] || 0, lesFlottes.filter((b) => b.siege === s)));
    propose.length = 0; propose.push(...tout);
  } else ajuster(propose, max, lesFlottes);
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
