const STORAGE_KEY = 'carte-honnete-planche-i';
let state;

const normalize = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 2);
const overlap = (a, b) => {
  const left = new Set(normalize(Array.isArray(a) ? a.join(' ') : a));
  return [...new Set(normalize(Array.isArray(b) ? b.join(' ') : b))].filter(x => left.has(x));
};
function suggestRoutes(entries) {
  const routes = [];
  for (let i=0;i<entries.length;i++) for (let j=i+1;j<entries.length;j++) {
    const ab = overlap(entries[i].offers, entries[j].needs);
    const ba = overlap(entries[j].offers, entries[i].needs);
    if (ab.length || ba.length) routes.push({from:entries[i].id,to:entries[j].id,status:'proposee',matches:[...ab,...ba]});
  }
  return routes;
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const list = value => Array.isArray(value) ? value : String(value).split(',').map(x=>x.trim()).filter(Boolean);

async function load() {
  const saved = localStorage.getItem(STORAGE_KEY);
  state = saved ? JSON.parse(saved) : await fetch('data/planche-i.json').then(r => r.json());
  render();
}
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); render(); }
function allRoutes(){ return [...state.routes, ...suggestRoutes(state.entries).filter(s => !state.routes.some(r => r.from===s.from && r.to===s.to))]; }
function render(){ renderEntries(); renderSea(); document.querySelector('#status').textContent = `${state.entries.length} ports · ${state.routes.filter(r=>r.status==='active').length} routes actives prouvées`; }
function renderEntries(){ document.querySelector('#entries').innerHTML = state.entries.map(e => `<article class="entry"><span class="badge ${esc(e.confidence)}">${esc(e.confidence)}</span><h3>${esc(e.project)}</h3><p>${esc(e.actor)}</p><p><b>Offre :</b> ${esc(list(e.offers).join(', '))}</p><p><b>Besoin :</b> ${esc(list(e.needs).join(', '))}</p><p><b>Preuve :</b> ${e.proof ? esc(e.proof) : 'aucune — déclaration seulement'}</p></article>`).join(''); }
function renderSea(){
  const sea=document.querySelector('#sea'); sea.innerHTML='';
  const byId=Object.fromEntries(state.entries.map(e=>[e.id,e]));
  allRoutes().forEach(r=>{ const a=byId[r.from],b=byId[r.to]; if(!a||!b)return; const dx=b.x-a.x,dy=b.y-a.y; const line=document.createElement('div'); line.className=`route ${r.status==='active'?'active':''}`; line.style.cssText=`left:${a.x}%;top:${a.y}%;width:${Math.hypot(dx,dy)}%;transform:rotate(${Math.atan2(dy,dx)*180/Math.PI}deg)`; line.onclick=()=>showRoute(r,a,b); sea.append(line); });
  state.entries.forEach(e=>{ const el=document.createElement('button'); el.className='port'; el.dataset.confidence=e.confidence; el.style.left=`${e.x}%`; el.style.top=`${e.y}%`; el.innerHTML=`<strong>${esc(e.project)}</strong><small>${esc(e.actor)}</small>`; el.onclick=()=>showEntry(e); sea.append(el); });
}
function showEntry(e){ document.querySelector('#details').innerHTML=`<h2>${esc(e.project)}</h2><p>${esc(e.actor)}</p><p><b>Offre :</b> ${esc(list(e.offers).join(', '))}</p><p><b>Récif :</b> ${esc(list(e.needs).join(', '))}</p><p><b>Statut :</b> ${esc(e.confidence)}. ${e.proof?'Preuve : '+esc(e.proof):'Aucune preuve fournie.'}</p>`; }
function showRoute(r,a,b){ document.querySelector('#details').innerHTML=`<h2>${r.status==='active'?'Courant actif':'Courant possible'}</h2><p>${esc(a.project)} ↔ ${esc(b.project)}</p><p>Correspondances : ${esc((r.matches||[]).join(', ')||'consignées manuellement')}</p><p>${r.status==='active'?'Preuve : '+esc(r.proof||'manquante'):'Suggestion algorithmique ; aucun accord acquis.'}</p>`; }

document.querySelector('nav').onclick=e=>{ if(!e.target.dataset.view)return; document.querySelectorAll('.view').forEach(v=>v.classList.toggle('hidden',v.id!==e.target.dataset.view)); };
document.querySelector('#entry-form').onsubmit=e=>{ e.preventDefault(); const f=new FormData(e.target); const proof=f.get('proof').trim(); const n=state.entries.length; state.entries.push({id:`port-${Date.now()}`,actor:f.get('actor').trim(),project:f.get('project').trim(),offers:list(f.get('offers')),needs:list(f.get('needs')),proof,confidence:proof?'declare':'declare',x:15+(n*23)%70,y:20+(n*31)%65}); e.target.reset(); save(); };
document.querySelector('#export').onclick=()=>{ const blob=new Blob([JSON.stringify({...state,suggested_routes:suggestRoutes(state.entries)},null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='registre-carte-honnete.json'; a.click(); URL.revokeObjectURL(a.href); };
document.querySelector('#reset').onclick=()=>{ localStorage.removeItem(STORAGE_KEY); location.reload(); };
load();
if (typeof module !== 'undefined') module.exports={normalize,overlap,suggestRoutes};
