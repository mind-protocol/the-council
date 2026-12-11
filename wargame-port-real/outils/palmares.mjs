// Le palmarès de fin de partie : cinq meilleurs moments illustrés, les scores, une phrase de conclusion.
//
//   node outils/palmares.mjs --partie archives/<nom>     d'une partie rangée (défaut : le dossier du jeu, partie finie)
//   … --sans-images     n'appelle pas Ideogram (texte seul)
//   … --images          ne refait que les images manquantes, à partir du palmares.json déjà écrit
//   … --pdf             ne refait que le PDF, à partir de ce qui est déjà écrit
//   … --sans-pdf        n'écrit pas le PDF
// Le PDF (palmares/palmares.pdf) est imprimé par Chrome ou Edge sans fenêtre, puis copié dans le dossier Documents.
//
// Un chroniqueur (prompts/palmares.md) lit toute la partie, brouillard tombé, et rend un objet JSON ; Ideogram peint
// chaque moment. Tout s'écrit dans <partie>/palmares/ : palmares.json, moment-N.png, et index.html, la page de fin,
// qui s'ouvre telle quelle. La clé Ideogram est lue dans ../.env ; elle n'est ni affichée ni recopiée.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { issueDesDeux, LIBELLE_POINTS } from './issue.mjs';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const apres = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const PARTIE = path.resolve(RACINE, apres('--partie') || '.');
const SORTIE = path.join(PARTIE, 'palmares');
const ENDPOINT = 'https://api.ideogram.ai/v1/ideogram-v3/generate';
const PRISE = ' Cinematic film still, photorealistic, shot on anamorphic lens, 35mm film grain, natural practical lighting,'
  + ' muted earthy colour grade, shallow depth of field, gritty late-medieval realism, worn steel and wool and leather,'
  + ' no text, no watermark, no caption.';
const NEGATIF = 'illustration, painting, cartoon, anime, 3d render, video game, glossy fantasy art, text, letters, watermark, logo, modern objects';

function cle() {
  for (const ligne of fs.readFileSync(path.join(RACINE, '..', '.env'), 'utf8').split(/\r?\n/))
    if (ligne.startsWith('IDEOGRAM_API_KEY=')) return ligne.slice('IDEOGRAM_API_KEY='.length).trim().replace(/^["']|["']$/g, '');
  throw new Error('IDEOGRAM_API_KEY introuvable dans ../.env');
}
function dossierDuChroniqueur() {
  const fichiers = [
    'partie.json',
    ...fs.readdirSync(path.join(PARTIE, 'comptes-rendus')).filter((n) => /^tour-\d+-(noirs|verts)\.md$/.test(n)).sort().map((n) => path.join('comptes-rendus', n)),
    'mj/journal.md',
  ];
  return fichiers.map((nom) => {
    const fichier = path.join(PARTIE, nom);
    return `\n\n===== SOURCE : ${nom} =====\n${fs.readFileSync(fichier, 'utf8')}`;
  }).join('');
}
function chroniqueur() {
  return new Promise((ok, ko) => {
    const prompt = fs.readFileSync(path.join(RACINE, 'prompts', 'palmares.md'), 'utf8');
    const sources = dossierDuChroniqueur();
    let lanceur = {};
    try { lanceur = JSON.parse(fs.readFileSync(path.join(RACINE, 'lanceur.json'), 'utf8')); } catch { /* réglage par défaut */ }
    const fournisseur = lanceur.fournisseur === 'codex' ? 'codex' : 'claude';
    const options = lanceur.codex || {};
    if (fournisseur === 'codex') {
      const modele = options.modele || 'gpt-6-astra';
      const sortieTemp = path.join(os.tmpdir(), `palmares-${process.pid}-${Date.now()}.txt`);
      const args = ['exec', '--ignore-user-config', '--json', '--sandbox', options.sandbox || 'read-only', '--config', 'approval_policy="never"', '--skip-git-repo-check', '--model', modele];
      if (options.effort) args.push('--config', `model_reasoning_effort=${JSON.stringify(options.effort)}`);
      args.push('--output-last-message', sortieTemp, '-');
      const p = spawn(options.commande || 'codex', args, { cwd: PARTIE, windowsHide: true });
      let err = '';
      const garde = setTimeout(() => { p.kill(); ko(new Error('le chroniqueur a dépassé 20 minutes')); }, 20 * 60000);
      p.stderr.on('data', (d) => { err += d.toString(); });
      p.on('error', (e) => { clearTimeout(garde); try { fs.rmSync(sortieTemp, { force: true }); } catch { /* rien */ } ko(e); });
      p.on('close', (code) => {
        clearTimeout(garde);
        let texte = '';
        try { texte = fs.readFileSync(sortieTemp, 'utf8'); } catch { /* la sortie explique l'échec */ }
        try { fs.rmSync(sortieTemp, { force: true }); } catch { /* rien */ }
        if (code === 0) ok(texte);
        else ko(new Error(`Codex chroniqueur : code ${code} ${(err || texte || 'aucun détail fourni').trim().slice(-1000)}`));
      });
      p.stdin.end(`${prompt}\n\nLes sources requises sont copiées ci-dessous dans le même ordre que la liste ci-dessus. Tu n'as pas besoin d'ouvrir de fichiers ni d'exécuter de commandes.\nRÈGLE DE SORTIE : l'exemple ci-dessus est un schéma, pas le contenu à recopier. Rends exactement cinq moments distincts, tous appuyés sur ces sources, et un objet conforme au schéma. N'omets aucun champ.\n${sources}`);
      return;
    }
    const args = ['-p', '--model', 'claude-fable-5-2', '--tools', 'Read,Glob,Grep', '--allowedTools', 'Read(./**)', 'Glob', 'Grep', '--strict-mcp-config', '--setting-sources', '', '--output-format', 'text'];
    const win = process.platform === 'win32';
    // sous Windows la commande passe par l'invite : chaque argument est mis entre guillemets (un argument vide disparaîtrait)
    const p = spawn('claude', win ? args.map((x) => '"' + x + '"') : args, { cwd: PARTIE, shell: win, windowsHide: true });
    let sortie = '', err = '';
    const garde = setTimeout(() => { p.kill(); ko(new Error('le chroniqueur a dépassé 20 minutes')); }, 20 * 60000);
    p.stdout.on('data', (d) => { sortie += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', (e) => { clearTimeout(garde); ko(e); });
    p.on('close', (code) => { clearTimeout(garde); code === 0 ? ok(sortie) : ko(new Error(`Claude chroniqueur : code ${code} ${(err || sortie || 'aucun détail fourni').trim().slice(-1000)}`)); });
    p.stdin.end(`${prompt}\n\nLes sources requises sont copiées ci-dessous dans le même ordre que la liste ci-dessus. Tu n'as pas besoin d'ouvrir de fichiers.\nRÈGLE DE SORTIE : l'exemple ci-dessus est un schéma, pas le contenu à recopier. Rends exactement cinq moments distincts, tous appuyés sur ces sources, et un objet conforme au schéma. N'omets aucun champ.\n${sources}`);
  });
}
function lireObjet(sortie) {
  const a = sortie.indexOf('{'), b = sortie.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('le chroniqueur n\'a pas rendu d\'objet JSON');
  return JSON.parse(sortie.slice(a, b + 1));
}
async function peindre(k, m) {
  const fichier = path.join(SORTIE, `moment-${m.rang}.png`);
  if (fs.existsSync(fichier)) return;
  const corps = new FormData();
  corps.set('prompt', String(m.image).slice(0, 1400) + PRISE);
  corps.set('negative_prompt', NEGATIF);
  corps.set('aspect_ratio', '16x9');
  corps.set('rendering_speed', 'DEFAULT');
  corps.set('style_type', 'REALISTIC');
  corps.set('magic_prompt', 'OFF');
  const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Api-Key': k }, body: corps });
  if (!r.ok) throw new Error(`moment ${m.rang} : ${r.status} ${(await r.text()).slice(0, 300)}`);
  const url = (await r.json()).data[0].url;
  fs.writeFileSync(fichier, Buffer.from(await (await fetch(url)).arrayBuffer()));
  console.log(`  image du moment ${m.rang} peinte`);
}
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// LES IMAGES DE LA TRIBUNE. Si le commentateur a été actif, chacune de ses prises de parole d'après-tour a pu laisser une
// image peinte et sa légende (chat/commentaire.jsonl, champ « image » ; les fichiers sont dans tribune/). On les recopie
// dans palmares/ pour que la page s'ouvre telle quelle, et on les montre toutes, dans l'ordre des tours.
function imagesDeLaTribune() {
  let lignes = [];
  try { lignes = fs.readFileSync(path.join(PARTIE, 'chat', 'commentaire.jsonl'), 'utf8').split(String.fromCharCode(10)).filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; }
  const vues = new Set(), liste = [];
  for (const l of lignes) {
    const url = l.de === 'commentateur' && l.image && typeof l.image.url === 'string' ? l.image.url : null;
    if (!url || vues.has(url)) continue;
    vues.add(url);
    const source = path.normalize(path.join(PARTIE, url)), nom = 'tribune-' + path.basename(url);
    if (!source.startsWith(path.join(PARTIE, 'tribune')) || !fs.existsSync(source)) continue;
    try { if (!fs.existsSync(path.join(SORTIE, nom))) fs.copyFileSync(source, path.join(SORTIE, nom)); } catch { continue; }
    liste.push({ tour: l.tour, fichier: nom, legende: String(l.image.legende || '').trim() });
  }
  return liste.sort((a, b) => (Number(a.tour) || 0) - (Number(b.tour) || 0));
}

function page(P) {
  const tribune = imagesDeLaTribune();
  const moments = [...P.moments].sort((a, b) => b.rang - a.rang);
  const img = (m) => (fs.existsSync(path.join(SORTIE, `moment-${m.rang}.png`)) ? `<img src="moment-${m.rang}.png" alt="">` : '<div class="sans-image"></div>');
  const signe = (n) => (n > 0 ? '+' + n : String(n));
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(P.titre)} — fin de partie</title>
<style>
  /* pour le PDF : les fonds sombres et les images s'impriment, sans marge blanche ; un moment ne se coupe pas entre deux pages */
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  @page { size: A4; margin: 0; }
  @media print { .moment, .paire, blockquote, .tribune figure { break-inside: avoid; } }
  :root { --fond: #14110f; --encre: #efe6d6; --pale: #a89c88; --or: #c9a24a; --rouge: #a3182b; --vert: #2f6b45; }
  * { box-sizing: border-box; margin: 0; }
  body { background: var(--fond); color: var(--encre); font: 18px/1.55 Georgia, 'Times New Roman', serif; }
  header { min-height: 92vh; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 6vh 6vw;
    background: radial-gradient(ellipse at 50% 30%, #2a211a 0%, var(--fond) 70%); }
  .fin { letter-spacing: .5em; text-transform: uppercase; color: var(--pale); font-size: .8rem; }
  h1 { font-size: clamp(2.6rem, 8vw, 7rem); line-height: 1.02; font-weight: 400; margin: 2vh 0; text-wrap: balance; }
  .issue { font-size: clamp(1.4rem, 3.4vw, 2.6rem); color: var(--or); letter-spacing: .12em; text-transform: uppercase; }
  .sous { color: var(--pale); max-width: 46rem; margin-top: 2vh; font-style: italic; text-wrap: balance; }
  .points { font-size: clamp(3rem, 9vw, 7rem); color: var(--or); line-height: 1; margin-top: 4vh; }
  .points small { display: block; font-size: .9rem; letter-spacing: .3em; text-transform: uppercase; color: var(--pale); margin-top: .6rem; }
  main { max-width: 1180px; margin: 0 auto; padding: 0 5vw 12vh; }
  h2 { font-weight: 400; font-size: .85rem; letter-spacing: .45em; text-transform: uppercase; color: var(--pale); text-align: center; margin: 10vh 0 5vh; }
  .moment { display: grid; grid-template-columns: 1.35fr 1fr; gap: 3rem; align-items: center; margin-bottom: 9vh; }
  .moment:nth-child(even) { grid-template-columns: 1fr 1.35fr; } .moment:nth-child(even) .vue { order: 2; }
  .vue img, .sans-image { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; border: 1px solid #3a2f25; background: #1d1814; }
  .rang { font-size: clamp(4rem, 9vw, 7.5rem); line-height: .85; color: var(--or); }
  .rang sup { font-size: .22em; letter-spacing: .3em; color: var(--pale); vertical-align: top; margin-left: .5em; text-transform: uppercase; }
  .moment h3 { font-weight: 400; font-size: clamp(1.5rem, 3vw, 2.3rem); line-height: 1.15; margin: 1rem 0 .9rem; text-wrap: balance; }
  .camp { font-size: .72rem; letter-spacing: .3em; text-transform: uppercase; color: var(--pale); }
  .camp.noirs { color: #d9727f; } .camp.verts { color: #7fc29a; }
  .premier { display: block; } .premier .vue { margin-bottom: 2.5rem; } .premier .dit { text-align: center; max-width: 48rem; margin: 0 auto; }
  table { margin: 0 auto; border-collapse: collapse; min-width: min(36rem, 100%); }
  td { padding: .55rem 1rem; border-bottom: 1px solid #2c241d; } td:last-child { text-align: right; font-variant-numeric: tabular-nums; color: var(--or); white-space: nowrap; }
  tr.total td { border-top: 2px solid var(--or); border-bottom: 0; font-size: 1.4rem; padding-top: 1rem; }
  .paire { display: grid; grid-template-columns: 1fr 1fr; gap: 3rem; margin-top: 8vh; }
  .paire h4 { font-weight: 400; font-size: .75rem; letter-spacing: .35em; text-transform: uppercase; color: var(--pale); margin-bottom: .6rem; }
  .paire strong { display: block; font-weight: 400; font-size: 1.5rem; color: var(--or); margin-bottom: .4rem; }
  blockquote { margin: 14vh auto 0; max-width: 52rem; text-align: center; font-size: clamp(1.5rem, 3.6vw, 2.7rem); line-height: 1.3; font-style: italic; text-wrap: balance; }
  .tribune { display: grid; grid-template-columns: 1fr 1fr; gap: 2.4rem 2rem; }
  .tribune figure { margin: 0; } .tribune img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; border: 1px solid #3a2f25; background: #1d1814; }
  .tribune figcaption { margin-top: .7rem; font-size: .95rem; line-height: 1.45; color: var(--encre); }
  .tribune figcaption b { display: block; font-weight: 400; font-size: .72rem; letter-spacing: .3em; text-transform: uppercase; color: var(--or); margin-bottom: .25rem; }
  @media (max-width: 800px) { .tribune, .moment, .moment:nth-child(even), .paire { grid-template-columns: 1fr; gap: 1.5rem; } .moment:nth-child(even) .vue { order: 0; } }
</style></head><body>
<header>
  <p class="fin">Fin de la partie</p>
  <h1>${esc(P.titre)}</h1>
  <p class="issue">${esc(P.scores?.issue ? issueDesDeux(P.scores) : '')}</p>
  <p class="sous">${esc(P.sous_titre)}</p>
  <p class="points">${esc(signe(Number(P.scores?.total ?? 0)))}<small>${esc(LIBELLE_POINTS)}</small></p>
</header>
<main>
  <h2>Les cinq moments de la partie</h2>
  ${moments.map((m) => `<section class="moment${m.rang === 1 ? ' premier' : ''}">
    <div class="vue">${img(m)}</div>
    <div class="dit"><p class="rang">${m.rang}<sup>tour ${esc(m.tour)}</sup></p><h3>${esc(m.titre)}</h3><p class="camp ${esc(m.camp)}">${esc(m.camp)}</p><p>${esc(m.recit)}</p></div>
  </section>`).join('\n  ')}
  <h2>Le compte de l'arbitre</h2>
  <table>${(P.scores?.lignes || []).map((l) => `<tr><td>${esc(l.element)}</td><td>${esc(signe(Number(l.points)))}</td></tr>`).join('')}
    <tr class="total"><td>${esc(P.scores?.issue ? `${P.scores.issue} (${LIBELLE_POINTS})` : 'Total')}</td><td>${esc(signe(Number(P.scores?.total ?? 0)))}</td></tr></table>
  <div class="paire">
    <div><h4>Le héros de la partie</h4><strong>${esc(P.heros?.nom)}</strong><p>${esc(P.heros?.raison)}</p></div>
    <div><h4>La décision la plus chère</h4><strong>${esc(P.decision_la_plus_chere?.auteur)}</strong><p>${esc(P.decision_la_plus_chere?.quoi)}</p></div>
  </div>
  ${tribune.length ? `<h2>La partie vue de la tribune</h2>
  <div class="tribune">${tribune.map((i) => `<figure><img src="${esc(i.fichier)}" alt="" loading="lazy"><figcaption><b>Tour ${esc(i.tour)}</b>${esc(i.legende)}</figcaption></figure>`).join('')}</div>` : ''}
  <blockquote>${esc(P.conclusion)}</blockquote>
</main></body></html>
`;
}

async function main() {
fs.mkdirSync(SORTIE, { recursive: true });
const fichier = path.join(SORTIE, 'palmares.json');
let P;
if ((process.argv.includes('--images') || process.argv.includes('--pdf')) && fs.existsSync(fichier)) P = JSON.parse(fs.readFileSync(fichier, 'utf8'));
else {
  console.log(`  le chroniqueur relit la partie (${path.relative(RACINE, PARTIE) || '.'}) …`);
  const texte = await chroniqueur();
  P = lireObjet(texte);
  if (!Array.isArray(P.moments) || P.moments.length !== 5) throw new Error(`palmarès incomplet (${Array.isArray(P.moments) ? P.moments.length : 'moments absents'}) : ${JSON.stringify(P).slice(0, 1200)}`);
  fs.writeFileSync(fichier, JSON.stringify(P, null, 2) + '\n');
  console.log(`  palmarès écrit : ${P.moments.length} moments`);
}
if (!process.argv.includes('--sans-images') && !process.argv.includes('--pdf')) {
  const k = cle();
  for (const m of P.moments) { try { await peindre(k, m); } catch (e) { console.error(`  ${e.message}`); } }
}
fs.writeFileSync(path.join(SORTIE, 'index.html'), page(P));
console.log(`  page de fin : ${path.join(SORTIE, 'index.html')}`);
// Le PDF : la page de fin imprimée telle quelle (fonds et images compris), gardée dans palmares/ et copiée dans Documents.
function navigateur() {
  const racines = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  for (const r of racines) for (const rel of [['Google', 'Chrome', 'Application', 'chrome.exe'], ['Microsoft', 'Edge', 'Application', 'msedge.exe']]) { const p = path.join(r, ...rel); if (fs.existsSync(p)) return p; }
  return null;
}
function dossierDocuments() {
  try { const r = spawnSync('powershell', ['-NoProfile', '-Command', "[Environment]::GetFolderPath('MyDocuments')"], { encoding: 'utf8', windowsHide: true }); const d = String(r.stdout || '').trim(); if (d && fs.existsSync(d)) return d; } catch { /* repli */ }
  return path.join(os.homedir(), 'Documents');
}
if (!process.argv.includes('--sans-pdf')) {
  try {
    const exe = navigateur();
    if (!exe) throw new Error('ni Chrome ni Edge trouvé');
    const pdf = path.join(SORTIE, 'palmares.pdf'), profil = fs.mkdtempSync(path.join(os.tmpdir(), 'palmares-pdf-'));
    const r = spawnSync(exe, ['--headless=new', '--disable-gpu', `--user-data-dir=${profil}`, '--no-pdf-header-footer', '--virtual-time-budget=8000', `--print-to-pdf=${pdf}`, pathToFileURL(path.join(SORTIE, 'index.html')).href], { windowsHide: true, timeout: 90000 });
    try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* rien */ }
    if (!fs.existsSync(pdf) || fs.statSync(pdf).size < 2000) throw new Error(`impression manquée (code ${r.status})`);
    const partie = (() => { try { return JSON.parse(fs.readFileSync(path.join(PARTIE, 'partie.json'), 'utf8')); } catch { return {}; } })();
    const propre = (t) => String(t || '').replace(/[^\p{L}\p{N} ,'’-]+/gu, ' ').replace(/ +/g, ' ').trim().slice(0, 80);
    const nom = `Palmarès — ${propre(partie.nom || partie.id || 'wargame')} — ${propre(P.titre)} (${new Date().toISOString().slice(0, 10)}).pdf`;
    const copie = path.join(dossierDocuments(), nom);
    fs.copyFileSync(pdf, copie);
    console.log(`  PDF : ${pdf} ; copie dans ${copie}`);
  } catch (e) { console.error(`  PDF non écrit : ${e.message}`); }
}
}

main().catch((e) => { console.error(e?.message || String(e)); process.exitCode = 1; });
