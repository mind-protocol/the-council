const enc = new TextEncoder();
const sha256 = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text)))].map(x => x.toString(16).padStart(2, '0')).join('');
const canonical = value => JSON.stringify(value, Object.keys(value).sort(), 2);
const download = (name, text, type) => { const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),500); };

let manifest;
async function init(){
  manifest = await fetch('manifest.json').then(r => { if(!r.ok) throw new Error('manifeste indisponible'); return r.json(); });
  const steps=document.querySelector('#steps');
  for(const stage of manifest.stages){
    const card=document.createElement('article'); card.className=`step ${stage.state==='complete'?'':'pending'}`;
    const proof=await sha256(JSON.stringify(stage));
    card.innerHTML=`<span class="state">${stage.state==='complete'?'déposé':'en attente'}</span><h3>${stage.id} · ${stage.label}</h3><p>${stage.evidence ?? 'Aucune preuve déposée.'}</p><code>${proof}</code>`;
    card.dataset.hash=proof; card.dataset.source=JSON.stringify(stage); steps.append(card);
  }
  document.querySelector('#manifest-hash').textContent=await sha256(JSON.stringify(manifest));
}

document.querySelector('#verify').addEventListener('click',async()=>{
  const cards=[...document.querySelectorAll('.step')];
  const checks=await Promise.all(cards.map(async c => await sha256(c.dataset.source)===c.dataset.hash));
  document.querySelector('#verification').textContent=checks.every(Boolean)?`${checks.length}/${checks.length} empreintes valides`:'Altération détectée';
});
document.querySelector('#download-manifest').addEventListener('click',()=>download('LP-AZ-001-manifest.json',JSON.stringify(manifest,null,2),'application/json'));
document.querySelector('#download-svg').addEventListener('click',()=>download('LP-AZ-001-plan.svg',new XMLSerializer().serializeToString(document.querySelector('#anchor')),'image/svg+xml'));
init().catch(e=>document.querySelector('#manifest-hash').textContent=`Erreur : ${e.message}`);

if(typeof module!=='undefined') module.exports={sha256};
