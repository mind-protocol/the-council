import { normalizeListing, createTrade, confirmTrade, honorTrade, digestTrade } from './core.js';

const KEY = 'bourse-des-marees-v1';
let state = JSON.parse(localStorage.getItem(KEY) || '{"listings":[],"trades":[]}');
const $ = s => document.querySelector(s);
const save = () => { localStorage.setItem(KEY, JSON.stringify(state)); render(); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button,.view').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); $('#' + b.dataset.view).classList.add('active');
});

$('#listing-form').onsubmit = e => {
  e.preventDefault();
  try { state.listings.unshift(normalizeListing(Object.fromEntries(new FormData(e.target)))); e.target.reset(); e.target.unit.value='MIND-devnet'; save(); }
  catch (err) { alert(err.message); }
};

const dialog = $('#trade-dialog');
$('#trade-form').onsubmit = e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  try {
    const listing = state.listings.find(x => x.id === data.listingId);
    state.trades.unshift(createTrade({ listing, counterparty: data.counterparty, guarantee: data.guarantee === 'on' }));
    listing.status = 'engagee'; dialog.close(); save();
  } catch (err) { alert(err.message); }
};

function download(name, value) {
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([value],{type:'application/json'})); a.download=name; a.click(); URL.revokeObjectURL(a.href);
}

async function exportTrade(t) { download(`maree-${t.id}.json`, JSON.stringify({ trade:t, sha256:await digestTrade(t) },null,2)); }

function render() {
  const open=state.listings.filter(x=>x.status==='ouverte');
  $('#listings').innerHTML=open.length?open.map(x=>`<article class="card"><div class="listing-head"><div><span class="tag">${esc(x.kind)}</span><h3>${esc(x.title)}</h3></div><strong>${x.amount} ${esc(x.unit)}</strong></div><p>${esc(x.description||'Sans précision.')}</p><small>par ${esc(x.citizen)}</small><div class="actions"><button data-open="${x.id}">Proposer un échange</button></div></article>`).join(''):'<p class="muted">Aucune marée ouverte.</p>';
  $('#trades').innerHTML=state.trades.filter(t=>t.status!=='honore').map(tradeCard).join('')||'<p class="muted">Aucun échange en cours.</p>';
  const done=state.trades.filter(t=>t.status==='honore');
  $('#honored').innerHTML=done.map(tradeCard).join('')||'<p class="muted">Aucun échange honoré vérifié dans ce navigateur.</p>';
  document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{ $('#trade-form').reset(); $('#trade-form [name=listingId]').value=b.dataset.open; dialog.showModal(); });
  document.querySelectorAll('[data-confirm]').forEach(b=>b.onclick=()=>{ const [id,role]=b.dataset.confirm.split(':'); try{confirmTrade(state.trades.find(t=>t.id===id),role);save()}catch(e){alert(e.message)} });
  document.querySelectorAll('[data-honor]').forEach(b=>b.onclick=()=>{ const proof=prompt('Preuve (URL, identifiant de transaction ou reçu signé) :'); if(proof)try{honorTrade(state.trades.find(t=>t.id===b.dataset.honor),proof);save()}catch(e){alert(e.message)} });
  document.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>exportTrade(state.trades.find(t=>t.id===b.dataset.export)));
}

function tradeCard(t) {
  const controls=t.status==='propose'?`<button data-confirm="${t.id}:seller">Confirmer vendeur</button><button data-confirm="${t.id}:buyer">Confirmer acheteur</button>`:t.status==='accepte'?`<button data-honor="${t.id}">Déposer preuve et honorer</button>`:`<button data-export="${t.id}">Exporter la preuve</button>`;
  return `<article class="card"><div class="trade-head"><div><span class="tag">${esc(t.status)}</span><h3>${esc(t.title)}</h3></div><strong>${t.gross} ${esc(t.unit)}</strong></div><p>${esc(t.seller)} → ${esc(t.buyer)}</p><p class="status">Commission acquise : ${t.commission} ${esc(t.unit)}</p>${t.guaranteedByMarco?'<small>Garantie Marco sollicitée — exécution non prouvée par ce marqueur.</small>':''}${t.evidence.length?`<p><small>Preuve déclarée : ${esc(t.evidence.join(', '))}</small></p>`:''}<div class="actions">${controls}</div></article>`;
}

$('#export-ledger').onclick=()=>download('registre-bourse-des-marees.json',JSON.stringify({exportedAt:new Date().toISOString(),network:'solana-devnet',mint:'2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57',trades:state.trades.filter(t=>t.status==='honore')},null,2));
render();
