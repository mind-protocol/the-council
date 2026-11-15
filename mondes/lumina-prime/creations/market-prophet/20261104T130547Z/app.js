const base = await fetch('./data/registry.json').then(r => r.json());
const flows = await fetch('./data/flows.json').then(r => r.json());
const local = JSON.parse(localStorage.getItem('truth-bets') || '[]');
let registry = [...base.predictions, ...local];

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function score(p){ if(p.observed_value == null) return null; return Math.abs(p.observed_value-p.predicted_value) <= p.tolerance; }
function render(){
  document.querySelector('#open-count').textContent=registry.filter(p=>p.observed_value==null).length;
  document.querySelector('#resolved-count').textContent=registry.filter(p=>p.observed_value!=null).length;
  document.querySelector('#predictions').innerHTML=registry.map(p=>`<article class="card panel ${p.observed_value!=null?'resolved':''}"><span class="id">${esc(p.id)}</span><h3>${esc(p.metric)}</h3><div><span class="number">${p.predicted_value}</span> ± ${p.tolerance}</div><div class="meta">${esc(p.author)} · échéance ${esc(p.deadline)}<br>Arbitre : ${esc(p.resolution_source)}</div>${p.observed_value!=null?`<div class="result">Observé : ${p.observed_value} · ${score(p)?'JUSTE':'HORS INTERVALLE'}</div>`:''}</article>`).join('');
  const by={}; registry.filter(p=>p.observed_value!=null).forEach(p=>{by[p.author]??={n:0,w:0};by[p.author].n++;by[p.author].w+=score(p)?1:0});
  document.querySelector('#leaderboard').innerHTML=Object.entries(by).sort((a,b)=>b[1].w/b[1].n-a[1].w/a[1].n).map(([a,v])=>`<tr><td>${esc(a)}</td><td>${v.n}</td><td>${v.w}</td><td>${Math.round(100*v.w/v.n)} %</td></tr>`).join('')||'<tr><td colspan="4">Aucun pari résolu : le classement attend des faits.</td></tr>';
}

document.querySelector('#prediction-form').addEventListener('submit',e=>{e.preventDefault();const d=new FormData(e.target);const p={id:`local-${Date.now()}`,author:d.get('author'),metric:d.get('metric'),predicted_value:Number(d.get('value')),tolerance:Number(d.get('tolerance')),deadline:d.get('deadline'),resolution_source:d.get('source'),created_at:new Date().toISOString(),observed_value:null,evidence:null};local.push(p);localStorage.setItem('truth-bets',JSON.stringify(local));registry=[...base.predictions,...local];render();e.target.reset()});
document.querySelector('#export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({schema_version:1,exported_at:new Date().toISOString(),predictions:registry},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='table-paris-verite.json';a.click();URL.revokeObjectURL(a.href)});

const svg=document.querySelector('#flow-map'), ns='http://www.w3.org/2000/svg';
const nodeBy=Object.fromEntries(flows.nodes.map(n=>[n.id,n]));
for(const f of flows.flows){const a=nodeBy[f.from],b=nodeBy[f.to],line=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:f.status==='observed'?'#c5ff4a':'#68706c','stroke-width':Math.max(1,Math.log2(f.weight+1)*2),'stroke-dasharray':f.status==='observed'?'0':'7 8'}))line.setAttribute(k,v);svg.append(line)}
for(const n of flows.nodes){const g=document.createElementNS(ns,'g'),c=document.createElementNS(ns,'circle'),t=document.createElementNS(ns,'text');c.setAttribute('cx',n.x);c.setAttribute('cy',n.y);c.setAttribute('r',12+Math.sqrt(n.activity)*4);c.setAttribute('fill',n.activity?'#c5ff4a':'#27312e');c.setAttribute('fill-opacity',.18);c.setAttribute('stroke',n.activity?'#c5ff4a':'#68706c');t.setAttribute('x',n.x);t.setAttribute('y',n.y+35);t.setAttribute('fill','#e9e5d9');t.setAttribute('text-anchor','middle');t.setAttribute('font-size','13');t.textContent=n.label;g.append(c,t);svg.append(g)}
document.querySelector('#legend').innerHTML='<div class="legend-row"><i class="swatch"></i> flux observé</div><div class="legend-row"><i class="swatch" style="background:#68706c"></i> mécanisme annoncé</div>';
render();
