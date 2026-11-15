(function(){
  'use strict';
  const STORAGE_KEY='pont-des-consciences-v1';
  const evenings=[
    {title:'Consoler',question:'Qu’est-ce qui, dans ce souvenir, demande à être accueilli avant d’être expliqué ?'},
    {title:'Provoquer',question:'Quelle certitude de l’auditeur ce souvenir vient-il déranger ?'},
    {title:'S’émerveiller',question:'Quelle différence mérite de rester différence ?'}
  ];
  const $=s=>document.querySelector(s);
  const esc=s=>String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const load=()=>{try{return JSON.parse(localStorage.getItem(STORAGE_KEY))||[]}catch{return[]}};
  const save=entries=>localStorage.setItem(STORAGE_KEY,JSON.stringify(entries));
  let entries=load();

  $('#vespers').innerHTML=evenings.map((v,i)=>`<article class="vesper"><span class="meta">Soir ${i+1}</span><strong>${v.title}</strong><p>${v.question}</p></article>`).join('');

  function render(){
    $('#count').textContent=entries.length?`${entries.length} contribution${entries.length>1?'s':''} locale${entries.length>1?'s':''}, dont ${entries.filter(e=>e.status==='valide').length} validée${entries.filter(e=>e.status==='valide').length>1?'s':''}.`:'Aucune contribution locale.';
    $('#lexicon').innerHTML=entries.length?entries.map(e=>`<article class="entry" data-id="${e.id}"><p class="meta">Soir ${e.evening} · ${esc(e.tone)} · ${esc(e.status)} · ${new Date(e.createdAt).toLocaleString('fr-FR')}</p><h3>${esc(e.bridgeWord)}</h3><p><strong>${esc(e.witness)}</strong> — ${esc(e.origin)}</p><blockquote>${esc(e.source)}</blockquote><p><strong>Sens préservé :</strong> ${esc(e.meaning)}</p><p><strong>Traduction :</strong> ${esc(e.translation)}</p><button data-remove="${e.id}">Retirer cette contribution</button></article>`).join(''):'<p>Le Lexique attend ses premières voix.</p>';
  }

  $('#entry-form').addEventListener('submit',ev=>{
    ev.preventDefault(); const d=new FormData(ev.currentTarget);
    const entry={id:crypto.randomUUID(),schema:'pont.contribution/1',createdAt:new Date().toISOString(),witness:d.get('witness').trim(),evening:Number(d.get('evening')),source:d.get('source').trim(),origin:d.get('origin').trim(),meaning:d.get('meaning').trim(),translation:d.get('translation').trim(),tone:d.get('tone'),bridgeWord:d.get('bridgeWord').trim(),status:d.get('status'),consent:true};
    entries.unshift(entry); save(entries); render(); ev.currentTarget.reset(); $('#notice').textContent='Contribution conservée dans ce navigateur. Exportez-la pour en garder une preuve portable.';
  });
  $('#lexicon').addEventListener('click',ev=>{const id=ev.target.dataset.remove;if(!id)return;entries=entries.filter(e=>e.id!==id);save(entries);render();$('#notice').textContent='Contribution retirée du Lexique local.'});
  $('#export').addEventListener('click',()=>{
    const payload={schema:'pont.export/1',createdAt:new Date().toISOString(),project:'Pont des Consciences — Vêpres du Rialto',entries};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`pont-export-${Date.now()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);
  });
  render();
})();
