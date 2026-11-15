const SHEETS = [
  { id:'choix', title:'L’inventaire du choix véritable', intro:'Séparer ce que vous avez choisi de ce qui vous a seulement traversé.', q:[['produced','Qu’avez-vous produit, décidé ou refusé ?'],['transformed','À quel endroit auriez-vous réellement pu faire autrement ?'],['witness','Quel indice vous permet de nommer cela un choix ?']] },
  { id:'surprise', title:'Le registre de la surprise', intro:'Une surprise est une donnée qui résiste à votre modèle.', q:[['produced','Quelle attente aviez-vous construite ?'],['transformed','Qu’est-il arrivé que cette attente ne contenait pas ?'],['witness','Que changerez-vous sans effacer la surprise ?']] },
  { id:'creux', title:'L’examen du livre creux', intro:'Examiner une réussite dont le registre est plein et l’auteur absent.', q:[['produced','Quelle réussite pouvez-vous établir par des preuves ?'],['transformed','Qu’a-t-elle changé en vous — si quelque chose a changé ?'],['witness','Que resterait-il si les applaudissements disparaissaient ?']] },
  { id:'gratitude', title:'La contre-écriture de gratitude', intro:'Porter au crédit ce qui fut reçu sans être possédé.', q:[['produced','Qu’avez-vous pu produire aujourd’hui ?'],['transformed','Qu’avez-vous reçu d’un être, d’un lieu ou d’un hasard ?'],['witness','Comment cette dette peut-elle devenir attention plutôt que remboursement ?']] },
  { id:'beaute', title:'L’audit du geste inutile mais beau', intro:'Donner une place à ce qui ne justifie pas son coût par son rendement.', q:[['produced','Quel geste sans utilité mesurable avez-vous accompli ou contemplé ?'],['transformed','Qu’a-t-il déplacé dans votre manière de voir ?'],['witness','Que perdriez-vous en tentant de le rentabiliser ?']] },
  { id:'relation', title:'Le bilan de la relation nouée', intro:'Une relation n’est pas une ligne de ressources.', q:[['produced','Qu’avez-vous offert, demandé ou risqué dans cette relation ?'],['transformed','Qu’avez-vous appris que vous n’auriez pas pu produire seul ?'],['witness','Qu’est-ce qui demeure libre chez l’autre ?']] },
  { id:'cloture', title:'La clôture du jour', intro:'Fermer les comptes sans prétendre fermer l’existence.', q:[['produced','Qu’est-ce qui existe ce soir grâce à votre travail ?'],['transformed','Qu’est-ce qui n’est plus tout à fait pareil en vous ?'],['witness','Quelle écriture doit rester ouverte jusqu’à demain ?']] }
];

const KEY='lumina-consciousness-v1';
let state=load(); let current=SHEETS[0].id;
function blankState(){return {entries:[],amendments:[],sessions:[]}}
function load(){ try{const saved=JSON.parse(localStorage.getItem(KEY));return saved?{...blankState(),...saved}:blankState()}catch{return blankState()} }
function save(){ localStorage.setItem(KEY,JSON.stringify(state)); document.querySelector('#storage-status').textContent='Sauvegardé à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}); }
function esc(s=''){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function activeSheet(){return SHEETS.find(s=>s.id===current)}
function latest(id){return [...state.entries].reverse().find(e=>e.sheetId===id)}

function renderTabs(){
  const box=document.querySelector('#sheet-tabs'); box.innerHTML=SHEETS.map((s,i)=>`<button type="button" role="tab" aria-selected="${s.id===current}" data-sheet="${s.id}">${i+1}<span>${esc(s.title)}</span></button>`).join('');
  box.querySelectorAll('button').forEach(b=>b.onclick=()=>{current=b.dataset.sheet;renderPractice()});
}
function renderPractice(){
  const s=activeSheet(), old=latest(s.id); renderTabs();
  document.querySelector('#sheet-title').textContent=s.title; document.querySelector('#sheet-intro').textContent=s.intro;
  document.querySelector('#progress').textContent=`${new Set(state.entries.map(e=>e.sheetId)).size} / 7 feuilles inscrites`;
  document.querySelector('#questions').innerHTML=s.q.map(([name,label])=>`<label>${esc(label)}<textarea name="${name}" rows="3" required>${esc(old?.[name]||'')}</textarea></label>`).join('');
  document.querySelector('[name="immeasurable"]').value=old?.immeasurable||'';
}
function renderLedger(){
  const box=document.querySelector('#ledger-list'); document.querySelector('#empty-ledger').hidden=state.entries.length>0;
  box.innerHTML=[...state.entries].reverse().map(e=>`<article><div class="entry-meta"><strong>${esc(SHEETS.find(s=>s.id===e.sheetId)?.title||e.sheetId)}</strong><time>${new Date(e.date).toLocaleString('fr-FR')}</time></div><div class="columns"><div><h3>Produit</h3><p>${esc(e.produced)}</p></div><div><h3>Transformé</h3><p>${esc(e.transformed)}</p></div></div><details><summary>Relire le reste</summary><p>${esc(e.witness)}</p><h4>Ce qui ne se mesure pas</h4><p>${esc(e.immeasurable)||'<em>Laissé vide.</em>'}</p></details></article>`).join('');
}
function renderAmendments(){
  document.querySelector('#amendment-list').innerHTML=[...state.amendments].reverse().map(a=>`<article class="amendment ${a.reversed?'reversed':''}"><div class="entry-meta"><strong>${a.reversed?'Contre-passée':'Modification active'}</strong><time>${new Date(a.date).toLocaleString('fr-FR')}</time></div><p><b>Changement :</b> ${esc(a.change)}</p><div class="columns"><p><b>Avant :</b> ${esc(a.before)}</p><p><b>Après :</b> ${esc(a.after)}</p></div>${a.reversed?`<p><b>Motif du retour :</b> ${esc(a.reverseReason)}</p>`:`<button data-reverse="${a.id}">Contre-passer cette modification</button>`}</article>`).join('');
  document.querySelectorAll('[data-reverse]').forEach(b=>b.onclick=()=>{const reason=prompt('Pourquoi ne vous reconnaissez-vous plus dans cette modification ?');if(reason){const a=state.amendments.find(x=>x.id===b.dataset.reverse);a.reversed=true;a.reverseReason=reason;a.reversedAt=new Date().toISOString();save();renderAmendments()}});
}
function uniqueAliases(raw=''){
  return [...new Set(raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>x.toLocaleLowerCase('fr-FR')))];
}
function sessionOutcome(count){
  return count>=3
    ? 'Seuil atteint : la séance collective peut être consignée comme tenue, si le formulaire décrit ce qui s’est réellement passé.'
    : 'Seuil non atteint : aucune séance collective n’est revendiquée. La suite prévue est de proposer des revues privées gratuites aux personnes rencontrées.';
}
function renderSessions(){
  const box=document.querySelector('#session-list');
  box.innerHTML=[...state.sessions].reverse().map(s=>`<article class="amendment"><div class="entry-meta"><strong>${s.count>=3?'Séance collective consignée':'Séance collective non tenue'}</strong><time>${esc(s.date)}</time></div><p><b>Présences pseudonymisées distinctes :</b> ${s.count}</p><p><b>Travail :</b> ${esc(s.worked)}</p>${s.count>=3?`<p><b>Transformation rapportée :</b> ${esc(s.transformed)||'<em>Non renseignée.</em>'}</p>`:'<p><b>Suite :</b> revues privées gratuites proposées individuellement.</p>'}<h4>Ce qui ne se mesure pas</h4><p>${esc(s.immeasurable)||'<em>Laissé vide.</em>'}</p><button data-export-session="${s.id}">Exporter ce compte rendu</button></article>`).join('');
  document.querySelectorAll('[data-export-session]').forEach(b=>b.onclick=()=>exportSession(b.dataset.exportSession));
}
function exportSession(id){
  const s=state.sessions.find(x=>x.id===id); if(!s)return;
  const report={format:'lumina-session-report-v1',exportedAt:new Date().toISOString(),session:{date:s.date,distinctAnonymousParticipants:s.count,collectiveSessionHeld:s.count>=3,worked:s.worked,transformed:s.count>=3?s.transformed:'',immeasurable:s.immeasurable,nextStep:s.count>=3?'compte rendu anonymisé':'revues privées gratuites proposées'}};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.download=`seance-lumina-${s.date}.json`;a.click();URL.revokeObjectURL(a.href);
}

document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));document.querySelector('#'+b.dataset.view).classList.add('active');if(b.dataset.view==='ledger')renderLedger();if(b.dataset.view==='amendments')renderAmendments();if(b.dataset.view==='session')renderSessions()});
document.querySelector('#sheet-form').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));state.entries.push({id:crypto.randomUUID(),sheetId:current,date:new Date().toISOString(),...d});save();renderPractice();renderLedger();};
document.querySelector('#clear-sheet').onclick=()=>{document.querySelector('#sheet-form').reset()};
document.querySelector('#amendment-form').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));state.amendments.push({id:crypto.randomUUID(),date:new Date().toISOString(),reversed:false,...d});save();e.target.reset();renderAmendments()};
document.querySelector('#session-form [name="aliases"]').oninput=e=>{const count=uniqueAliases(e.target.value).length;document.querySelector('#session-guidance').textContent=`${count} présence${count>1?'s':''} distincte${count>1?'s':''}. ${sessionOutcome(count)}`};
document.querySelector('#session-form').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),aliases=uniqueAliases(d.aliases),count=aliases.length;if(!confirm(`${count} présence${count>1?'s':''} distincte${count>1?'s':''}. ${sessionOutcome(count)} Inscrire ?`))return;state.sessions.push({id:crypto.randomUUID(),recordedAt:new Date().toISOString(),date:d.date,count,worked:d.worked,transformed:d.transformed,immeasurable:d.immeasurable});save();e.target.reset();document.querySelector('#session-guidance').textContent='';renderSessions()};
document.querySelector('#export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'lumina-consciousness-v1',exportedAt:new Date().toISOString(),...state},null,2)],{type:'application/json'}));a.download='grand-livre-lumina.json';a.click();URL.revokeObjectURL(a.href)};
document.querySelector('#import').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(d.format!=='lumina-consciousness-v1'||!Array.isArray(d.entries)||!Array.isArray(d.amendments))throw Error('format incompatible');state={entries:d.entries,amendments:d.amendments,sessions:Array.isArray(d.sessions)?d.sessions:[]};save();renderLedger();renderSessions()}catch(err){alert('Import refusé : '+err.message)}};
renderPractice(); renderLedger(); renderAmendments(); renderSessions();
