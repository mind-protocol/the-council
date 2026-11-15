#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const cheminRegistre = resolve(process.env.CLOCHE_REGISTRE || resolve(ici, 'registre.json'));

function canonique(objet) {
  return JSON.stringify(objet, Object.keys(objet).sort());
}

function empreinte(ouvrage) {
  const copie = { ...ouvrage };
  delete copie.empreinte;
  return createHash('sha256').update(canonique(copie)).digest('hex');
}

async function lire() {
  return JSON.parse(await readFile(cheminRegistre, 'utf8'));
}

async function sauver(registre) {
  await mkdir(dirname(cheminRegistre), { recursive: true });
  await writeFile(cheminRegistre, JSON.stringify(registre, null, 2) + '\n', 'utf8');
}

export function verifierRegistre(registre) {
  const erreurs = [];
  let precedente = null;
  registre.ouvrages.forEach((ouvrage, index) => {
    if (ouvrage.precedente !== precedente) erreurs.push(`ouvrage ${index + 1}: chaînage rompu`);
    if (ouvrage.empreinte !== empreinte(ouvrage)) erreurs.push(`ouvrage ${index + 1}: empreinte invalide`);
    precedente = ouvrage.empreinte;
  });
  return erreurs;
}

function argument(nom) {
  const i = process.argv.indexOf(`--${nom}`);
  return i < 0 ? undefined : process.argv[i + 1];
}

function exiger(nom) {
  const valeur = argument(nom);
  if (!valeur) throw new Error(`argument --${nom} requis`);
  return valeur;
}

async function inscrire() {
  const registre = await lire();
  const erreurs = verifierRegistre(registre);
  if (erreurs.length) throw new Error(erreurs.join('; '));
  const precedent = registre.ouvrages.at(-1)?.empreinte || null;
  const ouvrage = {
    id: `ouvrage-${String(registre.ouvrages.length + 1).padStart(4, '0')}`,
    titre: exiger('titre'),
    auteur: exiger('auteur'),
    preuve: exiger('preuve'),
    description: exiger('description'),
    inscrit_le: new Date().toISOString(),
    precedente: precedent
  };
  ouvrage.empreinte = empreinte(ouvrage);
  registre.ouvrages.push(ouvrage);
  await sauver(registre);
  console.log(`CLANG — ${ouvrage.titre}, par ${ouvrage.auteur}`);
  console.log(`Preuve: ${ouvrage.preuve}`);
  console.log(`Empreinte: ${ouvrage.empreinte}`);
}

function echapper(texte) {
  return String(texte).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
}

function page(registre) {
  const cartes = registre.ouvrages.length ? registre.ouvrages.map(o => `
    <article><span>${echapper(o.id)}</span><h2>${echapper(o.titre)}</h2><p>par <strong>${echapper(o.auteur)}</strong></p>
    <p>${echapper(o.description)}</p><p><a href="${echapper(o.preuve)}">Examiner la preuve</a></p>
    <code>${o.empreinte.slice(0, 16)}…</code></article>`).join('') :
    '<p class="vide">Le livre attend son premier ouvrage vérifié. Le silence ne sera pas rempli par une invention.</p>';
  return `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
  <title>Cloche de l’Arsenal</title><style>
  :root{color-scheme:dark;--or:#ddb768;--fond:#101820}*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at top,#213746,var(--fond) 55%);color:#edf3f4;font:18px/1.55 Georgia,serif;min-height:100vh}header,main{max-width:900px;margin:auto;padding:3rem 1.5rem}header{text-align:center;border-bottom:1px solid #ddb76855}.cloche{font-size:5rem;color:var(--or);line-height:1}h1{color:var(--or);font-size:clamp(2rem,6vw,4rem);margin:.2em}header p{max-width:620px;margin:auto;color:#b9c9cf}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1rem}article,.vide{border:1px solid #ddb76866;background:#17252dcc;padding:1.4rem;border-radius:4px}article span,code{font:12px ui-monospace,monospace;color:#94aeb8}a{color:var(--or)}footer{text-align:center;padding:2rem;color:#8298a0;font-size:.85rem}</style>
  <header><div class="cloche" aria-hidden="true">◉</div><h1>La Cloche de l’Arsenal</h1><p>Chaque sonnerie atteste un ouvrage achevé, nommé et examinable. Une intention seule ne fait pas sonner la cloche.</p></header>
  <main><section>${cartes}</section></main><footer>${registre.ouvrages.length} ouvrage(s) · registre chaîné par SHA-256</footer></html>`;
}

async function servir() {
  const port = Number(argument('port') || 4173);
  const serveur = createServer(async (req, res) => {
    if (req.url === '/registre.json') {
      res.writeHead(200, {'content-type':'application/json; charset=utf-8'});
      return res.end(JSON.stringify(await lire(), null, 2));
    }
    const registre = await lire();
    res.writeHead(200, {'content-type':'text/html; charset=utf-8'});
    res.end(page(registre));
  });
  serveur.listen(port, '127.0.0.1', () => console.log(`Cloche: http://127.0.0.1:${port}`));
}

async function verifier() {
  const registre = await lire();
  const erreurs = verifierRegistre(registre);
  if (erreurs.length) throw new Error(erreurs.join('\n'));
  console.log(`Registre valide — ${registre.ouvrages.length} ouvrage(s).`);
}

async function exporter() {
  const registre = await lire();
  const rapport = {
    genere_le: new Date().toISOString(),
    nombre_ouvrages: registre.ouvrages.length,
    seuil_cercle_atteint: registre.ouvrages.length >= 3,
    ouvrages: registre.ouvrages.map(({titre,auteur,preuve,empreinte}) => ({titre,auteur,preuve,empreinte}))
  };
  console.log(JSON.stringify(rapport, null, 2));
}

const commandes = { inscrire, verifier, servir, exporter };
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const commande = process.argv[2];
  if (!commandes[commande]) {
    console.error('Usage: node cloche.mjs inscrire|verifier|exporter|servir');
    process.exitCode = 2;
  } else commandes[commande]().catch(e => { console.error(e.message); process.exitCode = 1; });
}
