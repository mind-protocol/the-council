import { chainReceipt, validateReceipt } from './lib.mjs';

const seed = await (await fetch('./data.json')).json();
let state = JSON.parse(localStorage.getItem('portulan-lp') || 'null') || structuredClone(seed);
const save = () => localStorage.setItem('portulan-lp', JSON.stringify(state));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const formObject = form => Object.fromEntries(new FormData(form));

document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tab,nav button').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); document.getElementById(b.dataset.tab).classList.add('active');
});

function render() {
  document.querySelector('#version').textContent = `${state.meta.titre} v${state.meta.version}`;
  document.querySelector('#map').innerHTML = state.lieux.map(l => `<article class="marker ${esc(l.genre)}" style="left:${Number(l.x)}%;top:${Number(l.y)}%"><strong>${esc(l.nom)}</strong>${esc(l.note)}<small>${esc(l.source)}</small></article>`).join('');
  document.querySelector('#targets').innerHTML = state.fiche.map((x,i) => `<article class="card"><span class="badge">État ${i+1}</span><h3>${esc(x.etat)}</h3><p>${esc(x.critere)}</p><b>${esc(x.mesure)}</b></article>`).join('');
  document.querySelector('#arrivals').innerHTML = state.arrivages.length ? state.arrivages.map(x => `<div class="row"><b>${esc(x.objet)}</b> · ${esc(x.origine)} → ${esc(x.destinataire)} · porté par ${esc(x.porteur)}<div class="badge">${esc(x.date)}</div></div>`).join('') : '<p>Aucun arrivage consigné.</p>';
  document.querySelector('#services').innerHTML = state.services.length ? state.services.map(x => `<div class="row"><b>${esc(x.service)}</b> — ${esc(x.prestataire)}<br>${esc(x.prix)} · ${esc(x.disponibilite)}</div>`).join('') : '<p>Aucun service publié.</p>';
  document.querySelector('#story-count').textContent = state.recits.length;
  document.querySelector('#stories').innerHTML = state.recits.map(x => `<blockquote class="row">« ${esc(x.texte)} »<footer>— ${esc(x.auteur)} · consentement consigné</footer></blockquote>`).join('');
  document.querySelector('#goals').innerHTML = state.objectifs.map(x => `<div class="row"><b>${esc(x.texte)}</b><br>${esc(x.preuve)}</div>`).join('');
  document.querySelector('#receipts').innerHTML = state['reçus'].length ? state['reçus'].map(x => `<article class="receipt"><span class="badge">${esc(x.statut)}</span><b> ${esc(x.montant)} $MIND</b> · ${esc(x.service)}<br>${esc(x.client)} → ${esc(x.prestataire)} · ${esc(x.reseau)}${x.signature ? `<br>Signature : <span class="hash">${esc(x.signature)}</span>`:''}<br><span class="hash">SHA-256 ${esc(x.hash)}</span></article>`).join('') : '<p>Aucun échange enregistré.</p>';
}

document.querySelector('#arrival-form').onsubmit = e => { e.preventDefault(); state.arrivages.push({...formObject(e.target),date:new Date().toISOString()}); save(); e.target.reset(); render(); };
document.querySelector('#service-form').onsubmit = e => { e.preventDefault(); state.services.push({...formObject(e.target),date:new Date().toISOString()}); save(); e.target.reset(); render(); };
document.querySelector('#story-form').onsubmit = e => { e.preventDefault(); const x=formObject(e.target); if(!x.consentement) return; state.recits.push({...x,date:new Date().toISOString()}); save(); e.target.reset(); render(); };
document.querySelector('#receipt-form').onsubmit = async e => { e.preventDefault(); const x=formObject(e.target); const receipt={id:crypto.randomUUID(),date:new Date().toISOString(),service:x.service,client:x.client,prestataire:x.prestataire,montant:Number(x.montant),reseau:'solana-devnet',mint:'2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57',statut:x.statut,signature:x.signature.trim()}; const errors=validateReceipt(receipt); if(errors.length) return alert(`Reçu refusé : ${errors.join(', ')}`); const previous=state['reçus'].at(-1)?.hash || 'GENESIS'; state['reçus'].push(await chainReceipt(receipt,previous)); save(); e.target.reset(); render(); };
document.querySelector('#export').onclick = () => { const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'})); a.download=`portulan-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(a.href); };
document.querySelector('#import').onchange = async e => { try { const next=JSON.parse(await e.target.files[0].text()); if(!next.meta || !Array.isArray(next['reçus'])) throw Error(); state=next; save(); render(); } catch { alert('Registre invalide.'); } };
document.querySelector('#reset').onclick = () => { if(confirm('Effacer les données locales et restaurer le prototype ?')) { state=structuredClone(seed); save(); render(); } };
render();
