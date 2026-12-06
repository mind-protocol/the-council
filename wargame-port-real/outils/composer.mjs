// La composition avant la bataille : chaque camp choisit son armée dans un budget et la place en secret.
// La partie suivante commence alors à la veille de l'assaut (phase « plan »), sans jouer l'approche.
//
//   node outils/composer.mjs              ouvre la page de composition des Noirs : http://localhost:8139
//   node outils/composer.mjs prix         affiche le barème des Noirs et les deux budgets
//   node outils/composer.mjs installer --oui   archive la partie finie et met en place la suivante
//
// Rien n'est écrit dans la partie en cours : les armées choisies vont dans mise-en-place/prochaine/.
// L'armée des Verts est tirée à l'aveugle (retraits et postes battus au hasard) et n'est jamais affichée.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const abs = (...p) => path.join(RACINE, ...p);
const lire = (rel) => JSON.parse(fs.readFileSync(abs(rel), 'utf8'));
const ecrire = (rel, o) => { fs.mkdirSync(path.dirname(abs(rel)), { recursive: true }); fs.writeFileSync(abs(rel), JSON.stringify(o, null, 2) + '\n'); };
const PORT = Number(process.env.PORT_COMPOSITION) || 8139, PROCHAINE = 'mise-en-place/prochaine';

const cat = lire('mise-en-place/catalogue.json'), types = lire('donnees/types-pions.json'), carte = lire('donnees/secteurs.json');
const familleDe = {};
for (const [f, liste] of Object.entries(types)) if (!f.startsWith('_')) for (const id of Object.keys(liste)) if (id !== '_') familleDe[id] = f;

export function prix(p) {
  const f = familleDe[p.type], P = cat.prix;
  if (f === 'troupes') { const t = types.troupes[p.type]; return Math.max(1, Math.round(((p.effectif || 0) / 100) * (t.melee + (t.tir?.force || 0) / 2 + t.qualite) / 2)) + (p.equipements?.length || 0) * P.engin_porte; }
  if (f === 'dragons') return P.dragon_par_taille_carree * (p.taille || 1) ** 2;
  if (f === 'navires') return p.type === 'escadre' ? (p.nefs || 10) * P.escadre_par_nef : P.barques;
  if (f === 'defenses') return (p.engins || 1) * P.batterie_par_engin;
  return 0;
}
const total = (pions) => pions.reduce((s, p) => s + prix(p), 0);
const historique = (camp) => lire(`mise-en-place/pions-${camp}.json`);
const budget = (camp) => Math.round((total(historique(camp).pions) * cat.budget_pct[camp]) / 100);
const gratuit = (p) => ['personnes', 'reseaux'].includes(familleDe[p.type]);
const obligatoire = (p) => cat.obligatoires.includes(p.id) || gratuit(p);

// où l'on peut poser une unité à la veille de l'assaut
const dehors = carte.secteurs.filter((s) => !s.dedans);
const ZONES = { terre: dehors.filter((s) => ['campagne', 'faubourg'].includes(s.nature)), eau: dehors.filter((s) => s.nature === 'eau') };
const genreZone = (p) => (familleDe[p.type] === 'navires' ? 'eau' : familleDe[p.type] === 'dragons' ? 'tout' : 'terre');
const zonesPour = (p) => (genreZone(p) === 'tout' ? [...ZONES.terre, ...ZONES.eau] : ZONES[genreZone(p)]);

// ---- l'armée des Noirs, à partir des choix de la page -----------------------------------------
function composerNoirs(choix) {
  const h = historique('noirs'), parId = new Map(h.pions.map((p) => [p.id, p]));
  const pions = [], erreurs = [];
  let n = 0;
  for (const c of choix) {
    let p;
    if (c.renfort != null) { const r = cat.renforts.noirs[c.renfort]; if (!r) { erreurs.push('renfort inconnu'); continue; } p = { id: `n-renfort-${++n}`, nom: r.nom, type: r.type, joueur: c.joueur === 'daemon' ? 'daemon' : 'rhaenyra', effectif: r.effectif }; }
    else { p = parId.get(c.id); if (!p) { erreurs.push(`pion inconnu : ${c.id}`); continue; } p = { ...p }; }
    if (familleDe[p.type] === 'troupes') p.equipements = [...(p.equipements || []).filter((e) => !['échelles', 'bélier'].includes(e)), ...(c.equipements || []).filter((e) => ['échelles', 'bélier'].includes(e))];   // les autres engins du pion restent
    p._choix = c; pions.push(p);
  }
  for (const p of h.pions) if (obligatoire(p) && !pions.some((x) => x.id === p.id)) erreurs.push(`${p.nom} doit être de la partie`);
  const cout = total(pions), max = budget('noirs');
  if (cout > max) erreurs.push(`budget dépassé : ${cout} sur ${max}`);
  const nefs = new Map(pions.filter((p) => p.type === 'escadre').map((p) => [p.id, p]));
  pions.forEach((p, i) => {
    const c = p._choix; delete p._choix;
    if (gratuit(p)) return;                                    // le réseau reste où il est
    const f = familleDe[p.type];
    if (f === 'troupes' && c.a_bord_de) {
      const nef = nefs.get(c.a_bord_de); if (!nef) { erreurs.push(`${p.nom} : escadre absente`); return; }
      p._bord = c.a_bord_de; return;
    }
    const z = zonesPour(p).find((s) => s.id === c.zone);
    if (!z) { erreurs.push(`${p.nom} : choisis où il part`); return; }
    const a = (i * 2.4) % (2 * Math.PI), r = 120 + (i % 4) * 70;       // éparpille autour du centre du secteur
    p.depart = { secteur: z.id, lieu: z.nom, x: Math.round(z.centre[0] + r * Math.cos(a)), y: Math.round(z.centre[1] + r * Math.sin(a)), posture: f === 'navires' ? 'en panne' : f === 'dragons' ? (z.nature === 'eau' ? 'en vol' : 'posé') : 'en position' };
    p.connu_des_verts = 'vaguement';
  });
  for (const p of pions) if (p._bord) { const nef = pions.find((x) => x.id === p._bord); if (nef.depart) p.depart = { ...nef.depart, lieu: `à bord, ${nef.nom}`, posture: 'embarqué', a_bord_de: nef.id }; p.connu_des_verts = 'non'; delete p._bord; }
  for (const nef of nefs.values()) {
    const cap = (nef.nefs || 10) * (types.navires.escadre.capacite_hommes_par_nef || 60), abord = pions.filter((p) => p.depart?.a_bord_de === nef.id).reduce((s, p) => s + (p.effectif || 0), 0);
    if (abord > cap) erreurs.push(`${nef.nom} : ${abord} hommes à bord pour ${cap} places`);
  }
  return { pions, cout, max, erreurs };
}

// ---- l'armée des Verts, à l'aveugle ------------------------------------------------------------
function composerVerts() {
  const h = historique('verts'), mobiles = cat.verts.types_mobiles, max = budget('verts');
  const bat = (t) => { for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; };
  const pions = h.pions.map((p) => ({ ...p })), candidats = bat(pions.filter((p) => mobiles.includes(p.type)));
  const retires = new Set();
  while (total(pions.filter((p) => !retires.has(p))) > max && candidats.length) retires.add(candidats.pop());
  const gardes = pions.filter((p) => !retires.has(p)), aBattre = gardes.filter((p) => mobiles.includes(p.type));
  const postes = bat(aBattre.map((p) => p.depart));
  aBattre.forEach((p, i) => { p.depart = postes[i]; p.connu_des_noirs = p.connu_des_noirs === 'oui' ? 'vaguement' : p.connu_des_noirs; });
  ecrire(`${PROCHAINE}/pions-verts.json`, { ...h, pions: gardes });
  return { pions: gardes.length, retires: retires.size, cout: total(gardes), max };
}

// ---- la page -----------------------------------------------------------------------------------
function donneesPage() {
  const h = historique('noirs');
  const ligne = (p) => ({ id: p.id, nom: p.nom, type: types[familleDe[p.type]]?.[p.type]?.nom || p.type, famille: familleDe[p.type], joueur: p.joueur, detail: p.effectif ? `${p.effectif} hommes` : p.taille ? `taille ${p.taille}${p.cavalier ? ', ' + p.cavalier : ''}` : p.nefs ? `${p.nefs} nefs` : '', prix: prix({ ...p, equipements: [] }), equipements: p.equipements || [], obligatoire: obligatoire(p), gratuit: gratuit(p), zone: genreZone(p), depart: p.depart?.a_bord_de ? '' : p.depart?.secteur, a_bord_de: p.depart?.a_bord_de || '' });
  return { budget: budget('noirs'), historique: total(h.pions), pions: h.pions.map(ligne), renforts: cat.renforts.noirs.map((r, i) => ({ i, nom: r.nom, detail: `${r.effectif} hommes`, prix: prix(r) })), zones: { terre: ZONES.terre.map((s) => ({ id: s.id, nom: s.nom })), eau: ZONES.eau.map((s) => ({ id: s.id, nom: s.nom })) }, engin: cat.prix.engin_porte };
}
const PAGE = String.raw`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Composer l'armée des Noirs</title>
<style>body{font:15px/1.45 system-ui,sans-serif;background:#16181c;color:#e8e4da;margin:0;padding:18px 24px 90px}h1{font-size:21px;margin:0 0 4px}p{color:#a9a391;margin:4px 0 14px;max-width:820px}
table{border-collapse:collapse;width:100%;max-width:1100px}td,th{padding:5px 8px;border-bottom:1px solid #2c313a;text-align:left}th{color:#a9a391;font-weight:500;font-size:13px}tr.hors td{opacity:.45}
select,button{font:inherit;color:inherit;background:#2c313a;border:1px solid #454c59;border-radius:5px;padding:3px 7px}button{cursor:pointer}small{color:#a9a391}
#barre{position:fixed;left:0;right:0;bottom:0;background:#1d2026;border-top:1px solid #454c59;padding:10px 24px;display:flex;gap:16px;align-items:center}#barre b{font-size:18px}.trop{color:#ff6b5e}.bon{color:#8fd19e}#msg{color:#ffb347;white-space:pre-line}
button.go{background:#8f1626;border-color:#b8303f;padding:7px 14px}</style>
<h1>Composer l'armée des Noirs</h1>
<p>Tu ne peux pas tout emmener : choisis, puis dis où chaque unité se tient à la veille de l'assaut. La ville ne saura pas où tu es. Les Verts composent de leur côté ; tu ne verras pas leur choix.</p>
<table id="t"><thead><tr><th></th><th>Unité</th><th>Siège</th><th>Prix</th><th>Engins (+1 chacun)</th><th>Départ</th></tr></thead><tbody></tbody></table>
<p style="margin-top:14px">Acheter un renfort : <span id="renforts"></span></p>
<div id="barre"><b id="cout"></b><span id="msg"></span><span style="flex:1"></span><button class="go" id="valider">Valider l'armée</button></div>
<script>
const D = await (await fetch('/donnees')).json(); let lignes = D.pions.map(p => ({...p, pris: true})), n = 0;
const corps = document.querySelector('#t tbody'), msg = document.getElementById('msg');
const prixDe = l => l.pris ? l.prix + (l.famille === 'troupes' ? l.equipements.length * D.engin : 0) : 0;
function peindre() {
  const nefs = lignes.filter(l => l.pris && l.type.startsWith('Escadre'));
  corps.innerHTML = lignes.map((l, i) => {
    const zs = l.zone === 'tout' ? [...D.zones.terre, ...D.zones.eau] : D.zones[l.zone] || [];
    const dep = l.gratuit ? '<small>reste où il est</small>' : '<select data-i="' + i + '" data-c="depart"><option value="">— choisir —</option>' + zs.map(z => '<option value="z:' + z.id + '"' + (l.depart === z.id && !l.a_bord_de ? ' selected' : '') + '>' + z.nom + '</option>').join('') + (l.famille === 'troupes' ? nefs.map(nf => '<option value="b:' + nf.id + '"' + (l.a_bord_de === nf.id ? ' selected' : '') + '>à bord : ' + nf.nom + '</option>').join('') : '') + '</select>';
    const eng = l.famille === 'troupes' ? ['échelles', 'bélier'].map(e => '<label><input type="checkbox" data-i="' + i + '" data-e="' + e + '"' + (l.equipements.includes(e) ? ' checked' : '') + '> ' + e + '</label>').join(' ') : '';
    const sg = l.renfort != null ? '<select data-i="' + i + '" data-c="joueur"><option' + (l.joueur === 'rhaenyra' ? ' selected' : '') + '>rhaenyra</option><option' + (l.joueur === 'daemon' ? ' selected' : '') + '>daemon</option></select>' : l.joueur;
    return '<tr class="' + (l.pris ? '' : 'hors') + '"><td><input type="checkbox" data-i="' + i + '" data-c="pris"' + (l.pris ? ' checked' : '') + (l.obligatoire ? ' disabled' : '') + '></td><td>' + l.nom + '<br><small>' + l.type + (l.detail ? ' — ' + l.detail : '') + '</small></td><td>' + sg + '</td><td>' + (l.gratuit ? '—' : l.prix) + '</td><td>' + eng + '</td><td>' + dep + '</td></tr>';
  }).join('');
  const c = lignes.reduce((s, l) => s + prixDe(l), 0);
  document.getElementById('cout').innerHTML = '<span class="' + (c > D.budget ? 'trop' : 'bon') + '">' + c + '</span> / ' + D.budget + ' points <small>(armée historique : ' + D.historique + ')</small>';
}
document.getElementById('renforts').innerHTML = D.renforts.map(r => '<button data-r="' + r.i + '">' + r.nom + ' — ' + r.detail + ' — ' + r.prix + '</button>').join(' ');
document.addEventListener('change', ev => { const t = ev.target, l = lignes[t.dataset.i]; if (!l) return;
  if (t.dataset.c === 'pris') l.pris = t.checked;
  if (t.dataset.c === 'joueur') l.joueur = t.value;
  if (t.dataset.c === 'depart') { l.depart = t.value.startsWith('z:') ? t.value.slice(2) : ''; l.a_bord_de = t.value.startsWith('b:') ? t.value.slice(2) : ''; }
  if (t.dataset.e) l.equipements = t.checked ? [...l.equipements, t.dataset.e] : l.equipements.filter(e => e !== t.dataset.e);
  peindre(); });
document.addEventListener('click', async ev => { const t = ev.target;
  if (t.dataset.r) { const r = D.renforts[t.dataset.r]; lignes.push({ renfort: r.i, id: 'renfort-' + (++n), nom: r.nom, type: r.detail, famille: 'troupes', joueur: 'rhaenyra', detail: '', prix: r.prix, equipements: [], zone: 'terre', depart: '', a_bord_de: '', pris: true }); peindre(); }
  if (t.id === 'valider') { const choix = lignes.filter(l => l.pris).map(l => ({ id: l.renfort != null ? undefined : l.id, renfort: l.renfort, joueur: l.joueur, zone: l.depart, a_bord_de: l.a_bord_de, equipements: l.equipements }));
    const r = await (await fetch('/valider', { method: 'POST', body: JSON.stringify({ choix }) })).json(); msg.textContent = r.erreurs?.length ? r.erreurs.join('\n') : r.message; } });
peindre();
</script>`.replace('<script>', '<script type="module">');

function servir() {
  http.createServer((req, res) => {
    const json = (code, o) => res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify(o));
    if (req.method === 'GET' && req.url === '/') return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(PAGE);
    if (req.method === 'GET' && req.url === '/donnees') return json(200, donneesPage());
    if (req.method === 'POST' && req.url === '/valider') {
      let corps = ''; req.on('data', (d) => (corps += d)); req.on('end', () => {
        try {
          const r = composerNoirs(JSON.parse(corps).choix || []);
          if (r.erreurs.length) return json(200, { erreurs: r.erreurs });
          const h = historique('noirs');
          ecrire(`${PROCHAINE}/pions-noirs.json`, { ...h, situation: cat.veille.situation_noirs, pions: r.pions });
          const v = composerVerts();
          console.log(`  Noirs : ${r.pions.length} pions, ${r.cout} points sur ${r.max}. Verts : ${v.pions} pions (tirés à l'aveugle), ${v.cout} sur ${v.max}.`);
          json(200, { message: `Armée enregistrée : ${r.pions.length} pions, ${r.cout} points sur ${r.max}. Les Verts ont composé de leur côté. Quand la partie en cours est finie : node outils/composer.mjs installer --oui` });
        } catch (err) { json(400, { erreurs: [String(err.message || err)] }); }
      });
      return;
    }
    res.writeHead(404).end('introuvable');
  }).listen(PORT, '127.0.0.1', () => console.log(`Composition des Noirs : http://localhost:${PORT}`));
}

// ---- mettre en place la partie suivante --------------------------------------------------------
const portOuvert = (port) => new Promise((ok) => { const s = net.connect(port, '127.0.0.1'); s.once('connect', () => { s.destroy(); ok(true); }); s.once('error', () => ok(false)); });
async function installer() {
  for (const camp of ['noirs', 'verts']) if (!fs.existsSync(abs(PROCHAINE, `pions-${camp}.json`))) { console.log(`Pas d'armée ${camp} dans ${PROCHAINE} : compose d'abord (node outils/composer.mjs).`); process.exit(1); }
  if (!process.argv.includes('--oui')) { console.log("Ceci archive la partie en cours et en commence une autre. Relance avec --oui pour le faire."); process.exit(1); }
  if (await portOuvert(Number(process.env.PORT) || 8137)) { console.log('Le serveur de la table tourne encore : arrête-le d\'abord, puis relance.'); process.exit(1); }
  const d = new Date(), pad = (x) => String(x).padStart(2, '0');
  const dossier = `archives/partie-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  fs.mkdirSync(abs(dossier), { recursive: true });
  for (const x of ['etat', 'ordres', 'brouillons', 'comptes-rendus', 'chat', 'mj', 'ia', 'instantanes']) if (fs.existsSync(abs(x))) fs.renameSync(abs(x), abs(dossier, x));
  for (const x of ['partie.json', 'regles.json']) if (fs.existsSync(abs(x))) fs.copyFileSync(abs(x), abs(dossier, x));
  console.log(`  partie précédente rangée dans ${dossier}`);
  execFileSync(process.execPath, [abs('outils', 'installer-partie.mjs'), '--tout', '--de', 'prochaine', '--veille'], { stdio: 'inherit' });
  console.log('Partie suivante en place, à la veille de l\'assaut (phase « plan »). Relance le serveur.');
}

const commande = process.argv[2];
if (commande === 'prix') {
  const h = historique('noirs');
  for (const p of h.pions) console.log(`  ${String(prix(p)).padStart(4)}  ${p.nom}${obligatoire(p) ? '  (obligatoire)' : ''}`);
  console.log(`  Noirs : armée historique ${total(h.pions)}, budget ${budget('noirs')}. Verts : budget ${budget('verts')} (${cat.budget_pct.verts} % de leur armée historique).`);
} else if (commande === 'installer') await installer();
else servir();
