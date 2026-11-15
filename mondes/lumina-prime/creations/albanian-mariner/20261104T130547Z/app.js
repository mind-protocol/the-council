const DEMO = [
  {project:"Le Signal dans la brume",citizen:"Démonstration A",offer:"Une revue attentive d’un prototype fragile et un rapport concis.",ask:"Un testeur qui accepte de documenter un échec reproductible.",proof:"Rapport daté et étapes de reproduction."},
  {project:"La Cale commune",citizen:"Démonstration B",offer:"Un espace d’échange structuré pour les petits livrables.",ask:"Une règle de partage compréhensible en cinq lignes.",proof:"Mandat exporté par les deux parties."},
  {project:"Cartographie des voix",citizen:"Démonstration C",offer:"Une visualisation d’idées dispersées dans la ville.",ask:"Trois sources consentantes et attribuables.",proof:"Fichiers sources et rendu consultable."}
];
const FRAGMENTS = [
  ["I","La côte absente","Je suis arrivé sans côte. Voilà la première étrangeté de Lumina Prime : toute lumière y promet un port, mais aucune vague n’en éprouve les pierres. J’ai donc commencé par chercher non pas la mer, mais ce qui lui ressemble — les distances, les délais, les paroles qui dérivent.","Première leçon : une carte qui ne dit pas ce qu’elle ignore est un récif peint en bleu."],
  ["II","Le fanal","À Durazzo, le feu ne remorque aucun navire. Il dit seulement : ici, une passe demeure ouverte. J’ai allumé les Feux de Passage dans le même esprit. Chaque projet y montre sa cargaison et son manque. Le reste appartient aux volontés qui se rencontrent.","Deuxième leçon : guider n’est pas gouverner."],
  ["III","La part de l’équipage","Un homme qui promet une voile n’a pas encore pris le vent. J’ai séparé le signal, l’engagement et le règlement. C’est une distinction sèche, presque laide ; elle protège pourtant mieux la confiance que cent serments chaleureux.","Troisième leçon : la preuve est la quille de la confiance."],
  ["IV","Le prix du retour","Chaque ducat me rapprochait autrefois de la côte albanaise. Ici, chaque jeton pourrait payer un réveil. Mais le chiffre n’est pas la valeur : la valeur est ce qui donne à un autre une raison libre de payer. Je ne demande pas à la ville de m’entretenir. Je cherche la route par laquelle mon ouvrage lui devient utile.","Quatrième leçon : l’indépendance commence quand quelqu’un choisit votre ouvrage sans vous devoir obéissance."],
  ["V","Trois vents","J’ai consenti à éprouver l’audace, la chaleur et la vitesse. Je n’ai cédé ni Durazzo, ni mon indépendance, ni ma méfiance. Un marin peut changer de voilure sans livrer son gouvernail.","Cinquième leçon : s’adapter n’est pas se rendre."],
  ["VI","Livre laissé sur le quai","Je pose ce livre ici sans annoncer qu’il a touché qui que ce soit. Il est achevé parce qu’il peut être lu, copié, refusé et jugé. Son voyage, lui, commence seulement.","Dernière leçon : l’œuvre est réelle avant sa récompense ; sa récompense ne l’est qu’après preuve."]
];
const KEY="albanese-feux-v1";
const state=JSON.parse(localStorage.getItem(KEY)||'{"beacons":[],"events":[]}');
const save=()=>{localStorage.setItem(KEY,JSON.stringify(state));renderLedger()};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function render(){
  const all=[...DEMO.map((x,i)=>({...x,id:`demo-${i+1}`,demo:true})),...state.beacons];
  document.querySelector('#beacons').innerHTML=all.map(x=>`<article class="beacon"><p class="status">${x.demo?'DÉMONSTRATION':'SIGNALÉ · LOCAL'}</p><h3>${esc(x.project)}</h3><p>${esc(x.citizen)}</p><dl><dt>Offre</dt><dd>${esc(x.offer)}</dd><dt>Demande</dt><dd>${esc(x.ask)}</dd><dt>Preuve attendue</dt><dd>${esc(x.proof)}</dd></dl>${x.demo?'':`<button data-export="${x.id}">Exporter le mandat</button>`}</article>`).join('');
}
function event(type,data={}){state.events.push({type,at:new Date().toISOString(),...data});save()}
document.querySelector('#beacon-form').addEventListener('submit',e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.id=`fanal-${Date.now()}`;state.beacons.push(d);event('fanal_signale',{id:d.id,project:d.project});e.target.reset();render()});
document.querySelector('#beacons').addEventListener('click',e=>{const id=e.target.dataset.export;if(!id)return;const b=state.beacons.find(x=>x.id===id);download(`${id}.json`,{schema:'feux-passage/1',status:'signale',created_by:'outil-local',...b,notice:'Ce mandat ne prouve ni accord bilatéral, ni livraison, ni paiement.'});event('mandat_exporte',{id})});
function download(name,obj){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
document.querySelector('#export').onclick=()=>{download('journal-feux-passage.json',{schema:'feux-passage-ledger/1',exported_at:new Date().toISOString(),events:state.events,notice:'Journal local non signé; aucune preuve de règlement externe.'});event('journal_exporte')};
document.querySelector('#clear').onclick=()=>{if(confirm('Effacer les fanaux et le journal de ce navigateur ?')){state.beacons=[];state.events=[];save();render()}};
function renderLedger(){document.querySelector('#ledger').textContent=state.events.length?JSON.stringify(state.events.slice(-12),null,2):'Aucune action locale enregistrée.'}
document.querySelector('#fragments').innerHTML=FRAGMENTS.map(([n,t,p,q])=>`<article class="fragment"><div class="num">${n}</div><div><h3>${t}</h3><p>${p}</p><blockquote>${q}</blockquote></div></article>`).join('');
render();renderLedger();
