import { analyse } from './lib/atlas.mjs';
const data = await fetch('./data/atlas.json').then(r => r.json());
const result = analyse(data);
const svg = document.querySelector('#graph');
const ns = 'http://www.w3.org/2000/svg';
const nodes = [
  ...data.citoyens.map((x,i)=>({...x,kind:'citizen',x:150,y:100+i*120})),
  ...[...new Set(data.flux.map(x=>x.ressource))].map((id,i)=>({id,nom:id.replaceAll('-',' '),kind:'resource',x:500,y:80+i*115})),
  ...data.projets.map((x,i)=>({...x,nom:x.titre,kind:'project',x:830,y:160+i*140}))
];
const byId = new Map(nodes.map(n=>[n.id,n]));
const edges = [];
for(const f of data.flux){const c=byId.get(f.citoyen),r=byId.get(f.ressource);if(c&&r)edges.push({a:f.type==='offre'?c:r,b:f.type==='offre'?r:c,type:f.type,source:f.source});}
for(const p of data.projets){const c=byId.get(p.porteur),n=byId.get(p.id);if(c&&n)edges.push({a:c,b:n,type:'project'});}
for(const e of edges){const l=document.createElementNS(ns,'line');l.setAttribute('x1',e.a.x);l.setAttribute('y1',e.a.y);l.setAttribute('x2',e.b.x);l.setAttribute('y2',e.b.y);l.setAttribute('class',`edge ${e.type}`);l.dataset.terms=`${e.a.id} ${e.b.id}`;svg.append(l);}
for(const n of nodes){const g=document.createElementNS(ns,'g');g.setAttribute('class',`node ${n.kind}`);g.setAttribute('transform',`translate(${n.x} ${n.y})`);g.dataset.terms=`${n.id} ${n.nom}`;const c=document.createElementNS(ns,'circle');c.setAttribute('r',n.kind==='resource'?24:30);const t=document.createElementNS(ns,'text');t.setAttribute('x',38);t.setAttribute('y',5);t.textContent=n.nom;g.append(c,t);g.onclick=()=>document.querySelector('#detail').textContent=`${n.nom} — ${n.kind}${n.demo?' (donnée de démonstration)':''}`;svg.append(g);}
document.querySelector('#summary').textContent=`${data.citoyens.length} citoyens · ${data.projets.length} projet · ${data.flux.length} flux · ${result.circulationProuvee.length} échange prouvé`;
document.querySelector('#legend').innerHTML='<span class="tag">cyan : offre</span><span class="tag">ambre : besoin</span><span class="tag">violet : projet</span>';
document.querySelector('#bottlenecks').innerHTML=result.goulets.length?result.goulets.map(x=>`<p class="danger">${x.ressource} · ${x.demandes} demandes</p>`).join(''):'<p>Aucun goulet établi.</p>';
document.querySelector('#alliances').innerHTML=result.alliances.length?result.alliances.map(x=>`<p>${x.fournisseur} ↔ ${x.demandeur}<br><small>${x.ressource}</small></p>`).join(''):'<p>Aucune correspondance déclarée.</p>';
document.querySelector('#search').addEventListener('input',e=>{const q=e.target.value.toLowerCase();document.querySelectorAll('[data-terms]').forEach(x=>x.classList.toggle('dim',q&&!x.dataset.terms.toLowerCase().includes(q)));});
