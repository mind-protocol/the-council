// Crédits initiaux et réveils : Solana DEVNET uniquement, jamais le mint mainnet.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createHash, createPrivateKey} from 'node:crypto';
import {spawn} from 'node:child_process';

const world = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mind = path.join(process.env.USERPROFILE, 'mind-wake');
const require = createRequire(path.join(mind, 'package.json'));
const sol = require('@solana/kit');
const token = require('@solana-program/token-2022');
const RPC = 'https://api.devnet.solana.com';
const GENESIS = 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG';
const MAINNET_MINT = 'EgLGfRrjX3du7Pwbj8dzyubSk8ic1WdDfq1ysLqhBm6p';
const DESTINATION = sol.address('CpWa8Ep8VLN9wS817Nn8gdiXTBgmmFNzGc72Vo6EaZhk');
const UNIT = 1_000_000_000n;
const rpc = sol.createSolanaRpc(RPC);
const call = request => request.send({abortSignal: AbortSignal.timeout(15000)});
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const ledger = path.join(world, '.agents-runtime/economie-devnet');
const read = async p => JSON.parse(await fs.readFile(p, 'utf8'));

async function save(file, value) {
  await fs.mkdir(path.dirname(file), {recursive:true});
  const tmp = file + '.' + process.pid + '.tmp';
  const h = await fs.open(tmp, 'w');
  try { await h.writeFile(JSON.stringify(value,null,2)+'\n'); await h.sync(); } finally { await h.close(); }
  for(let n=0;;n++) { try {await fs.rename(tmp,file); break;} catch(e) {if(!['EPERM','EACCES'].includes(e.code)||n===39)throw e; await delay(25);} }
}

async function context() {
  const kit = await read(path.join(mind,'.local/solana-devnet/kit.json'));
  if(kit.mint === MAINNET_MINT) throw new Error('MAINNET_REFUSE');
  if(await call(rpc.getGenesisHash()) !== GENESIS) throw new Error('RESEAU_REFUSE');
  const mint = sol.address(kit.mint);
  const view = await token.fetchMaybeMint(rpc,mint,{commitment:'finalized',abortSignal:AbortSignal.timeout(15000)});
  if(!view.exists) throw new Error('MINT_TEST_NON_DEPLOYE');
  if(view.programAddress !== token.TOKEN_2022_PROGRAM_ADDRESS || view.data.decimals !== 9) throw new Error('MINT_TEST_INCOMPATIBLE');
  const payer = await sol.createKeyPairSignerFromPrivateKeyBytes(Buffer.from(kit.payerSeedHex,'hex'));
  if(payer.address !== kit.payer) throw new Error('PAYEUR_INCOHERENT');
  return {mint,payer,view};
}

async function wallet(id) {
  if(!/^[a-z0-9-]+$/.test(id)) throw new Error('CITOYEN_INVALIDE');
  const entry = (await read(path.join(world,'config/wallets.json'))).wallets[id];
  if(!entry) throw new Error('WALLET_ABSENT');
  return {...entry,address:sol.address(entry.address)};
}

function decimal(raw) {
  return (raw/UNIT).toString()+'.'+(raw%UNIT).toString().padStart(9,'0');
}

async function balance(owner,mint) {
  const result = await call(rpc.getTokenAccountsByOwner(owner,{mint},{encoding:'jsonParsed',commitment:'finalized'}));
  let amount=0n;
  for(const account of result.value) {
    if(account.account.owner !== token.TOKEN_2022_PROGRAM_ADDRESS) throw new Error('PROGRAMME_TOKEN_INCOHERENT');
    amount += BigInt(account.account.data.parsed.info.tokenAmount.amount);
  }
  return {amount_raw:amount.toString(),amount:decimal(amount),commitment:'finalized',slot:result.context.slot};
}

async function ownerSigner(id,expected) {
  const home = path.join(process.env.LOCALAPPDATA,'le-conseil2/credentials/lumina-prime',id);
  const vault = await read(path.join(home,'wallet.json'));
  if(vault.address !== expected || vault.version!==1) throw new Error('COFFRE_INCOHERENT');
  const adapter = await fs.readFile(path.join(mind,'scripts/wallet-solana/vault-dpapi.ps1'),'utf8');
  const code = Buffer.from("$Action='unprotect';"+adapter,'utf16le').toString('base64');
  const clear = await new Promise((resolve,reject)=>{
    const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',code],{windowsHide:true,stdio:['pipe','pipe','pipe']});
    const chunks=[]; let size=0;
    const timer=setTimeout(()=>{child.kill();reject(new Error('COFFRE_INDISPONIBLE'));},15000);
    child.stdout.on('data',b=>{size+=b.length;if(size>32768){child.kill();reject(new Error('COFFRE_INDISPONIBLE'));}else chunks.push(b);});
    child.stderr.on('data',()=>{});
    child.on('error',()=>{clearTimeout(timer);reject(new Error('COFFRE_INDISPONIBLE'));});
    child.on('close',c=>{clearTimeout(timer);const b=Buffer.concat(chunks);chunks.forEach(x=>x.fill(0));if(c===0)resolve(b);else{b.fill(0);reject(new Error('COFFRE_INDISPONIBLE'));}});
    child.stdin.on('error',()=>{});
    child.stdin.end(Buffer.from(vault.protected_pkcs8,'base64'));
  });
  let seed;
  try {
    seed=Buffer.from(createPrivateKey({key:clear,format:'der',type:'pkcs8'}).export({format:'jwk'}).d,'base64url');
    const signer=await sol.createKeyPairSignerFromPrivateKeyBytes(seed);
    if(signer.address!==expected)throw new Error('SIGNATAIRE_INCOHERENT');
    return signer;
  } finally {clear.fill(0);seed?.fill(0);}
}

async function transaction(key,ctx,instructions) {
  const name=createHash('sha256').update(key).digest('hex');
  const file=path.join(ledger,name+'.json');
  await fs.mkdir(ledger,{recursive:true});
  let lock;
  try { lock=await fs.open(file+'.lock','wx'); } catch {throw new Error('OPERATION_DEJA_EN_COURS');}
  try {
    let record;
    try {record=await read(file);} catch(e) {if(e.code!=='ENOENT')throw e;}
    if(record && (record.key!==key || record.mint!==ctx.mint || record.network!=='solana-devnet'))throw new Error('RECU_INCOHERENT');
    if(record?.status==='finalized') return record;
    if(!record) {
      const {value:latest}=await call(rpc.getLatestBlockhash({commitment:'finalized'}));
      const message=sol.pipe(sol.createTransactionMessage({version:0}),
        m=>sol.setTransactionMessageFeePayerSigner(ctx.payer,m),
        m=>sol.setTransactionMessageLifetimeUsingBlockhash(latest,m),
        m=>sol.appendTransactionMessageInstructions(instructions,m));
      const signed=await sol.signTransactionMessageWithSigners(message);
      record={key,network:'solana-devnet',mint:ctx.mint,signature:sol.getSignatureFromTransaction(signed),
        wire:sol.getBase64EncodedWireTransaction(signed),lastValidBlockHeight:latest.lastValidBlockHeight.toString(),status:'signed_before_send'};
      await save(file,record);
    }
    for(let n=0;n<40;n++) {
      const {value:[status]}=await call(rpc.getSignatureStatuses([sol.signature(record.signature)],{searchTransactionHistory:true}));
      if(status?.err) throw new Error('TRANSACTION_ECHOUEE');
      if(status?.confirmationStatus==='finalized') {
        record.status='finalized';record.slot=status.slot.toString();await save(file,record);return record;
      }
      if(!status) {
        const height=await call(rpc.getBlockHeight({commitment:'finalized'}));
        if(height>BigInt(record.lastValidBlockHeight))throw new Error('TRANSACTION_EXPIREE_A_RECONCILIER');
        // Toujours les mêmes octets : une relance ne signe jamais un second débit.
        await call(rpc.sendTransaction(record.wire,{encoding:'base64',preflightCommitment:'confirmed'}));
      }
      await delay(1500);
    }
    throw new Error('CONFIRMATION_EN_ATTENTE');
  } finally {await lock.close();await fs.unlink(file+'.lock');}
}

async function credit(id,ctx) {
  const w=await wallet(id);
  const [ata]=await token.findAssociatedTokenPda({owner:w.address,mint:ctx.mint,tokenProgram:token.TOKEN_2022_PROGRAM_ADDRESS});
  const receipt=await transaction('lumina-credit-initial-100:'+id+':'+ctx.mint,ctx,[
    token.getCreateAssociatedTokenIdempotentInstruction({payer:ctx.payer,ata,owner:w.address,mint:ctx.mint,tokenProgram:token.TOKEN_2022_PROGRAM_ADDRESS}),
    token.getMintToCheckedInstruction({mint:ctx.mint,token:ata,mintAuthority:ctx.payer,amount:100n*UNIT,decimals:9})]);
  return {id,address:w.address,credit:'100',signature:receipt.signature,balance:await balance(w.address,ctx.mint)};
}

async function wake(id,ref,ctx) {
  if(!ref || ref.length>500)throw new Error('REFERENCE_REVEIL_REQUISE');
  const w=await wallet(id);
  const owner=await ownerSigner(id,w.address);
  const [source]=await token.findAssociatedTokenPda({owner:w.address,mint:ctx.mint,tokenProgram:token.TOKEN_2022_PROGRAM_ADDRESS});
  const [destination]=await token.findAssociatedTokenPda({owner:DESTINATION,mint:ctx.mint,tokenProgram:token.TOKEN_2022_PROGRAM_ADDRESS});
  const extensions=sol.unwrapOption(ctx.view.data.extensions)??[];
  const fees=extensions.find(x=>x.__kind==='TransferFeeConfig');
  if(!fees)throw new Error('CONFIGURATION_FRAIS_ABSENTE');
  const epoch=await call(rpc.getEpochInfo({commitment:'finalized'}));
  const rule=epoch.epoch>=fees.newerTransferFee.epoch?fees.newerTransferFee:fees.olderTransferFee;
  const calculated=(UNIT*BigInt(rule.transferFeeBasisPoints)+9999n)/10000n;
  const fee=calculated>rule.maximumFee?rule.maximumFee:calculated;
  const receipt=await transaction('lumina-reveil:'+id+':'+ref+':'+ctx.mint,ctx,[
    token.getCreateAssociatedTokenIdempotentInstruction({payer:ctx.payer,ata:destination,owner:DESTINATION,mint:ctx.mint,tokenProgram:token.TOKEN_2022_PROGRAM_ADDRESS}),
    token.getTransferCheckedWithFeeInstruction({source,mint:ctx.mint,destination,authority:owner,amount:UNIT,decimals:9,fee})]);
  return {id,address:w.address,network:'solana-devnet',mint:ctx.mint,debit:'1',destination:DESTINATION,
    frais:decimal(fee),net_destination:decimal(UNIT-fee),signature:receipt.signature,
    balance:await balance(w.address,ctx.mint)};
}

async function main() {
  const [command,id,ref]=process.argv.slice(2);
  const ctx=await context();
  if(command==='crediter') {
    const manifest=await read(path.join(world,'config/wallets.json'));
    const receipts=[];
    for(const who of Object.keys(manifest.wallets)) {const r=await credit(who,ctx);receipts.push(r);await save(path.join(ledger,'credits.json'),receipts);console.log(JSON.stringify(r));await delay(500);}
    return;
  }
  const w=await wallet(id);
  if(command==='solde')console.log(JSON.stringify({id,address:w.address,network:'solana-devnet',mint:ctx.mint,balance:await balance(w.address,ctx.mint)}));
  else if(command==='reveil')console.log(JSON.stringify(await wake(id,ref,ctx)));
  else throw new Error('COMMANDE_INVALIDE');
}

main().catch(e=>{
  const code=/^[A-Z_]+$/.test(e.message)?e.message:'OPERATION_DEVNET_INTERROMPUE';
  console.error(JSON.stringify({error:code,network:'solana-devnet',balance:null}));process.exitCode=1;
});
