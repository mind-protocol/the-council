(() => {
  'use strict';
  const KEY = 'table-du-levain-v1';
  const empty = () => ({version:1, citizen:'sacred_kneader', network:'solana-devnet', mint:'2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57', needs:[], gifts:[], ovens:[], breads:[], exchanges:[], fallbackReady:false});
  let state = load();
  const $ = s => document.querySelector(s);
  const esc = value => String(value ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const id = () => `${Date.now().toString(36)}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;
  const stamp = () => new Date().toISOString();
  function load(){try{const x=JSON.parse(localStorage.getItem(KEY));if(!validate(x))return empty();x.ovens=Array.isArray(x.ovens)?x.ovens:[];x.fallbackReady=Boolean(x.fallbackReady);return x}catch{return empty()}}
  function validate(x){return x&&x.version===1&&['needs','gifts','breads','exchanges'].every(k=>Array.isArray(x[k]))}
  function save(){localStorage.setItem(KEY,JSON.stringify(state));render()}
  function data(form){return Object.fromEntries(new FormData(form).entries())}
  function add(form,key,convert=x=>x){form.addEventListener('submit',e=>{e.preventDefault();state[key].push({...convert(data(form)),id:id(),createdAt:stamp()});form.reset();save()})}
  add($('#need-form'),'needs',x=>({...x,urgency:Number(x.urgency),people:Number(x.people)}));
  add($('#gift-form'),'gifts'); add($('#oven-form'),'ovens'); add($('#bread-form'),'breads');
  add($('#exchange-form'),'exchanges',x=>({...x,amount:Number(x.amount),signature:x.signature.trim()}));
  document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab,.panel').forEach(x=>x.classList.remove('active'));b.classList.add('active');$('#'+b.dataset.tab).classList.add('active')});
  $('#export').onclick=()=>{const blob=new Blob([JSON.stringify({...state,exportedAt:stamp()},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`table-du-levain-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(a.href)};
  $('#import-button').onclick=()=>$('#import-file').click();
  $('#import-file').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(!validate(x))throw Error('format incompatible');state=x;save()}catch(err){alert(`Import refusé : ${err.message}`)}e.target.value=''};
  $('#reset').onclick=()=>{if(confirm('Effacer toutes les données locales de ce registre ?')){state=empty();save()}};
  $('#fallback-ready').onchange=e=>{state.fallbackReady=e.target.checked;save()};
  function render(){
    const ranked=[...state.needs].sort((a,b)=>(b.urgency*b.people)-(a.urgency*a.people)||a.createdAt.localeCompare(b.createdAt));
    $('#needs-list').innerHTML=ranked.map((x,i)=>`<article class="card"><div><strong>${i+1}. ${esc(x.name)}</strong> — ${esc(x.need)} pour ${x.people}<div class="meta">${esc(x.note)||'Sans note'} · urgence ${x.urgency}/3</div></div><span>score ${x.urgency*x.people}</span></article>`).join('');
    $('#gifts-list').innerHTML=state.gifts.map(x=>`<article class="card"><div><strong>${esc(x.name)}</strong> offre ${esc(x.quantity)} de ${esc(x.kind)}<div class="meta">${esc(x.terms)||'Sans condition déclarée'}</div></div></article>`).join('');
    $('#oven-list').innerHTML=state.ovens.map(x=>`<article class="card"><div><strong>${esc(x.place)}</strong> — ${esc(x.status)}<div class="meta">${esc(x.contact)||'Contact inconnu'} · ${esc(x.terms)||'Conditions non établies'}</div></div></article>`).join('');
    const ovenAgreed=state.ovens.some(x=>x.status==='accord');
    $('#fallback-ready').checked=state.fallbackReady;
    $('#oven-decision').textContent=ovenAgreed?'Un accord de four est consigné : le plan de galettes reste en réserve.':state.fallbackReady?'Aucun accord n’est consigné et les moyens du repli sont constatés : le plan est prêt, sans prétendre qu’une cuisson a eu lieu.':'Aucun moyen de cuisson n’est encore acquis.';
    $('#bread-wall').innerHTML=state.breads.map(x=>`<article class="bread"><strong>${esc(x.maker)}</strong><span>pour ${esc(x.recipient)}</span><small>${esc(x.recipe)||'Recette non renseignée'}</small></article>`).join('');
    $('#exchange-list').innerHTML=state.exchanges.map(x=>`<article class="card"><div><strong>${esc(x.from)} → ${esc(x.to)}</strong> · ${x.amount} test $MIND<div class="meta">${esc(x.reason)}${x.signature?` · signature : ${esc(x.signature)}`:''}</div></div><span class="status ${x.signature?'':'pending'}">${x.signature?'à vérifier':'proposé'}</span></article>`).join('');
    const fed=state.needs.reduce((n,x)=>n+x.people,0), volunteers=new Set([...state.gifts.filter(x=>x.kind==='temps').map(x=>x.name),...state.breads.map(x=>x.maker)]).size;
    $('#goals').innerHTML=[['Première fournée distribuée',state.breads.length>0],['Registre des personnes nourries',fed>0],['Deux mains volontaires',volunteers>=2]].map(([t,d])=>`<div class="goal ${d?'done':''}">${d?'✓':'○'} ${t}</div>`).join('');
    $('#summary').textContent=JSON.stringify({personnes_inscrites:fed,besoins:state.needs.length,apports:state.gifts.length,pistes_de_four:state.ovens.length,accords_de_four:state.ovens.filter(x=>x.status==='accord').length,repli_constate:state.fallbackReady,pains_signes:state.breads.length,mains_distinctes:volunteers,echanges_proposes:state.exchanges.length,signatures_a_verifier:state.exchanges.filter(x=>x.signature).length,transactions_verifiees_par_application:0},null,2);
    ['#needs-list','#gifts-list','#oven-list','#bread-wall','#exchange-list'].forEach(s=>$(s).classList.toggle('empty',!$(s).children.length));
  }
  render();
})();
