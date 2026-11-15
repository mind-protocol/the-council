// Réemploie le coffre DPAPI de MIND Wake, sans modifier MIND Wake ni son wallet.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const world = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const helper = path.join(process.env.USERPROFILE, 'mind-wake/scripts/wallet-solana/wallet.mjs');
const {initWallet, showWallet, defaultHome, NETWORK, MINT, TOKEN_PROGRAM} = await import(pathToFileURL(helper).href);
let active = {network:NETWORK,mint:MINT};
try { active = JSON.parse(await fs.readFile(path.join(world,'config/economie.json'),'utf8')); }
catch(e) { if(e.code!=='ENOENT')throw e; }
const roster = JSON.parse(await fs.readFile(path.join(world, 'etat/joueurs.json'), 'utf8'));
const ids = roster.filter(x => x.tags?.includes('pnjpj')).map(x => x.personnage_id);
if (ids.length !== 52 || new Set(ids).size !== 52 || ids.some(x => !/^[a-z0-9-]+$/.test(x)))
  throw new Error('Le roster attendu est celui des 52 PNJPJ de Lumina Prime.');
let mindWake;
try { mindWake = {status: 'adresse_relue', address: (await showWallet(defaultHome())).address}; }
catch (e) { mindWake = {status: 'non_lu', code: e.code ?? 'WALLET_READ_FAILED'}; }
const base = path.join(process.env.LOCALAPPDATA, 'le-conseil2/credentials/lumina-prime');
const manifestPath = path.join(world, 'config/wallets.json');
let existing = {};
try { existing = JSON.parse(await fs.readFile(manifestPath, 'utf8')).wallets ?? {}; }
catch (e) { if (e.code !== 'ENOENT') throw e; }
const wallets = {};
let next = 0;
async function worker() {
  while (next < ids.length) {
    const id = ids[next++];
    const home = path.join(base, id);
    const created = await initWallet(home);
    const reopened = await showWallet(home);
    if (created.address !== reopened.address || (existing[id] && existing[id].address !== reopened.address))
      throw new Error('Identité du wallet incohérente : ' + id);
    wallets[id] = {address: reopened.address, network: active.network, mint: active.mint,
      token_program: TOKEN_PROGRAM, balance: null, status: 'adresse_verifiee_localement_solde_non_interroge'};
    const file = path.join(world, 'chambres', id, 'joueur.md');
    let text = await fs.readFile(file, 'utf8');
    text = text.replace(/\n*<!-- WALLET-PNJPJ -->[\s\S]*?<!-- FIN-WALLET-PNJPJ -->\n*/g, '\n');
    const block = `\n\n<!-- WALLET-PNJPJ -->\n# Ton wallet personnel\n\nAdresse publique Solana : ${reopened.address}\nRéseau : ${NETWORK}\nToken $MIND (mint exact) : ${MINT}\nProgramme : ${TOKEN_PROGRAM}\n\nCette adresse est la tienne pour recevoir des récompenses. Sa clé privée est conservée dans un coffre Windows chiffré hors du dépôt ; elle n'est pas dans ton prompt. Aucun solde, attribution ou versement n'est établi par sa création. Les soldes n'ont pas été interrogés. Ne confonds pas une récompense promise avec des fonds reçus.\n<!-- FIN-WALLET-PNJPJ -->\n`;
    const activeBlock = block.replace(`Réseau : ${NETWORK}`,`Réseau d'activité : ${active.network}`)
      .replace(`Token $MIND (mint exact) : ${MINT}`,`Jeton d'activité $MIND de test (mint exact) : ${active.mint}`);
    await fs.writeFile(file, text.trimEnd() + activeBlock, 'utf8');
  }
}
await Promise.all(Array.from({length: 4}, () => worker()));
if (new Set(Object.values(wallets).map(x => x.address)).size !== ids.length)
  throw new Error('Deux citoyens ne doivent pas partager un wallet.');
await fs.mkdir(path.dirname(manifestPath), {recursive: true});
await fs.writeFile(manifestPath, JSON.stringify({version: 1, world: 'lumina-prime',
  helper_source: helper, mind_wake_reference: mindWake,
  wallets: Object.fromEntries(Object.entries(wallets).sort(([a],[b]) => a.localeCompare(b)))}, null, 2) + '\n');
console.log(JSON.stringify({citoyens: ids.length, wallets_distincts: 52, prompts_mis_a_jour: 52,
  mind_wake: mindWake.status, manifest: manifestPath, solde: 'non_interroge', versements: 0}));
