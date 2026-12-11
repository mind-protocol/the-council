import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archives = path.join(root, 'archives');
const output = path.join(root, 'analyse', 'rythme-resultats.html');
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const directories = fs.readdirSync(archives, { withFileTypes: true })
  .filter(e => e.isDirectory() && e.name.startsWith('partie-'))
  .map(e => path.join(archives, e.name));

function turnNumber(name) {
  const m = name.match(/tour-(\d+)/i);
  return m ? Number(m[1]) : null;
}
function campFromSeat(seat, order) {
  return order.camp || (seat.includes('otto') || seat.includes('verts') ? 'verts' : 'noirs');
}
function countForces(file) {
  if (!fs.existsSync(file)) return null;
  const truth = read(file);
  const pions = truth.pions || [];
  const result = {};
  for (const camp of ['noirs', 'verts']) {
    const units = pions.filter(p => p.camp === camp && Number.isFinite(p.effectif_depart));
    if (!units.length) { result[camp] = null; continue; }
    result[camp] = {
      current: units.reduce((s, p) => s + (Number(p.effectif) || 0), 0),
      initial: units.reduce((s, p) => s + (Number(p.effectif_depart) || 0), 0),
      units: units.length
    };
  }
  return result;
}
function summarizeGame(dir) {
  const game = read(path.join(dir, 'partie.json'));
  const archiveLabel = path.basename(dir).match(/^partie-(\d+)-(.+)$/);
  const knownLabels = {
    'partie-1-victoire-amere': 'Partie 1 · Victoire amère',
    'partie-2-echec-retraite': 'Partie 2 · Échec et retraite',
    'partie-3-victoire-amere-retraite': 'Partie 3 · Victoire amère et retraite',
    'partie-4-echec-retraite': 'Partie 4 · Échec et retraite',
    'partie-5-echec': 'Partie 5 · Échec'
  };
  const orderDir = path.join(dir, 'ordres');
  const byTurn = new Map();
  const sheets = [];
  const commandMetrics = { renewed: 0, carried: 0, changed: 0, units: {} };
  const currentBySeat = new Map();
  const transmissions = { modes: {}, travelMinutes: [], late: 0, counted: 0 };
  if (fs.existsSync(orderDir)) for (const name of fs.readdirSync(orderDir)) {
    if (!name.endsWith('.json')) continue;
    const n = turnNumber(name);
    if (!n) continue;
    const order = read(path.join(orderDir, name));
    sheets.push(order);
    const entry = byTurn.get(n) || { noirs: 0, verts: 0, seats: {}, types: {}, verbs: {} };
    const camp = campFromSeat(order.joueur || name, order);
    const count = (order.ordres || []).length;
    entry[camp] += count;
    entry.seats[order.joueur || name.replace(/^tour-\d+-/, '').replace(/\.json$/, '')] = count;
    for (const item of order.ordres || []) {
      const type = item.unite?.type || 'inconnu';
      const verb = item.verbe?.libelle || item.verbe?.id || 'inconnu';
      entry.types[type] = (entry.types[type] || 0) + 1;
      entry.verbs[verb] = (entry.verbs[verb] || 0) + 1;
      const tx = item.transmission;
      if (tx?.mode) transmissions.modes[tx.mode] = (transmissions.modes[tx.mode] || 0) + 1;
      if (['messager', 'dragon'].includes(tx?.mode) && Number.isFinite(tx.duree_h)) {
        transmissions.travelMinutes.push(Math.round(tx.duree_h * 60));
        transmissions.counted++;
        if (tx.dans_le_tour === false) transmissions.late++;
      }
    }
    byTurn.set(n, entry);
  }

  const signature = o => JSON.stringify([
    o.verbe?.id || o.verbe?.libelle || '', o.lieu?.secteur?.id || o.lieu?.texte || '',
    o.cible?.id || o.cible?.nom || ''
  ]);
  sheets.sort((a,b) => a.tour-b.tour || String(a.joueur).localeCompare(String(b.joueur)));
  for (const sheet of sheets) {
    const seat = sheet.joueur || 'inconnu';
    const prior = currentBySeat.get(seat) || new Map();
    const now = new Map((sheet.ordres || []).filter(o => o.unite?.id).map(o => [o.unite.id, o]));
    for (const [unitId, old] of prior) {
      const next = now.get(unitId);
      const consecutive = sheet.tour === old.lastSheet + 1;
      const unitStats = commandMetrics.units[unitId] ||= { name: old.name, seat, carried: 0, renewed: 0, changed: 0 };
      if (!next && consecutive) { commandMetrics.carried++; unitStats.carried++; old.lastSheet = sheet.tour; }
    }
    for (const [unitId, order] of now) {
      const old = prior.get(unitId);
      const sig = signature(order);
      const unitStats = commandMetrics.units[unitId] ||= { name: order.unite.nom || unitId, seat, carried: 0, renewed: 0, changed: 0 };
      if (old && sheet.tour === old.lastSheet + 1) {
        if (sig === old.signature) { commandMetrics.renewed++; unitStats.renewed++; }
        else { commandMetrics.changed++; unitStats.changed++; }
      }
      prior.set(unitId, { name: order.unite.nom || unitId, signature: sig, lastSheet: sheet.tour });
    }
    currentBySeat.set(seat, prior);
  }

  const snapshotDir = path.join(dir, 'instantanes', 'ville');
  const snapshots = [];
  const courierById = new Map();
  if (fs.existsSync(snapshotDir)) for (const name of fs.readdirSync(snapshotDir)) {
    const n = turnNumber(name);
    const truthPath = path.join(snapshotDir, name, 'etat', 'verite.json');
    if (!n || !fs.existsSync(truthPath)) continue;
    snapshots.push({ turn: n, forces: countForces(truthPath) });
    const battleDir = path.join(snapshotDir, name, 'etat', 'batailles');
    if (fs.existsSync(battleDir)) for (const file of fs.readdirSync(battleDir).filter(x => x.startsWith('bulles-') && x.endsWith('.json'))) {
      const records = read(path.join(battleDir, file)).bulles || [];
      for (const bubble of records) if (bubble.id && !courierById.has(bubble.id)) courierById.set(bubble.id, bubble);
    }
  }
  snapshots.sort((a, b) => a.turn - b.turn);

  const turns = [...new Set([...byTurn.keys(), ...snapshots.map(s => s.turn)])].sort((a,b)=>a-b);
  const snapAt = new Map(snapshots.map(s => [s.turn, s.forces]));
  const firstCounts = snapshots.find(s => s.forces.noirs || s.forces.verts)?.forces || null;
  const points = turns.map(t => {
    const orders = byTurn.get(t) || { noirs: 0, verts: 0, seats: {}, types: {}, verbs: {} };
    const forces = snapAt.get(t) || null;
    return { turn:t, orders, forces };
  });
  const end = game.echelles?.ville?.fin;
  return {
    id: path.basename(dir),
    name: knownLabels[path.basename(dir)] || (archiveLabel ? `Partie ${archiveLabel[1]} · ${archiveLabel[2].replaceAll('-', ' ')}` : (game.nom || path.basename(dir))),
    variant: game.variante || '',
    turn: end?.tour || game.echelles?.ville?.tour || (turns.at(-1) || 0),
    result: end?.issue || (end?.vainqueur ? `Victoire ${end.vainqueur}` : 'Issue non renseignée'),
    winner: end?.vainqueur || null,
    reason: end?.raison || '',
    snapshots: snapshots.length,
    ordersAvailable: byTurn.size,
    commandMetrics,
    transmissions,
    couriers: [...courierById.values()].filter(b => Number.isFinite(b.parti_au_tour) && Number.isFinite(b.remis_au_tour)).map(b => ({
      turns: b.remis_au_tour - b.parti_au_tour, genre: b.genre || 'autre'
    })),
    firstTurn: turns[0] || null,
    lastTurn: turns.at(-1) || null,
    points,
    firstCounts
  };
}

const games = directories.map(summarizeGame).sort((a,b)=>a.id.localeCompare(b.id, 'fr'));
const payload = JSON.stringify(games).replace(/</g, '\\u003c');
const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rythme & résultats — La prise de Port-Réal</title>
<style>
:root{color-scheme:dark;--bg:#111311;--panel:#1b1e1b;--panel2:#222622;--ink:#f0eadc;--muted:#a9aa9f;--line:#393d36;--red:#d96963;--green:#92bd8e;--gold:#d8b979;--blue:#8eafc6}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 50% -20%,#373326 0,transparent 55%),var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}main{max-width:1220px;margin:auto;padding:38px 24px 70px}header{display:flex;justify-content:space-between;align-items:end;gap:24px;margin-bottom:26px}h1{font:500 clamp(30px,5vw,48px)/1.05 Georgia,serif;letter-spacing:-.03em;margin:8px 0 12px}.eyebrow,.label{color:var(--gold);text-transform:uppercase;letter-spacing:.13em;font-size:11px;font-weight:700}.lede{max-width:720px;color:var(--muted);margin:0}.stamp{color:var(--muted);font-size:12px;text-align:right}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:24px 0}.card,.panel{background:linear-gradient(145deg,#20231f,#191c19);border:1px solid var(--line);border-radius:14px}.card{padding:17px 18px}.value{font:26px Georgia,serif;margin-top:8px}.sub{color:var(--muted);font-size:12px;margin-top:4px}.panel{padding:20px;margin:14px 0 18px}.panel-head{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:15px}h2{font:23px Georgia,serif;margin:3px 0}.controls{display:flex;align-items:center;gap:10px;color:var(--muted);font-size:13px}select{font:inherit;color:var(--ink);background:var(--panel2);border:1px solid var(--line);padding:9px 32px 9px 11px;border-radius:8px}canvas{width:100%;height:280px;display:block}.legend{display:flex;gap:18px;flex-wrap:wrap;color:var(--muted);font-size:12px;margin-top:10px}.dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}.two{display:grid;grid-template-columns:1fr 1fr;gap:14px}.smallcanvas{height:245px}table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:11px 9px;border-bottom:1px solid var(--line)}th{color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.08em}td.num{text-align:right;font-variant-numeric:tabular-nums}.tag{display:inline-block;border:1px solid var(--line);padding:3px 8px;border-radius:99px;color:var(--gold);font-size:11px}.note{color:var(--muted);font-size:12px;max-width:950px;margin:14px 2px}.empty{padding:30px;text-align:center;color:var(--muted)}.bars{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}.game{padding:14px;border:1px solid var(--line);border-radius:10px;background:#191c19}.game b{font:17px Georgia,serif}.game .meta{color:var(--muted);font-size:12px;margin-top:7px}.game .res{margin-top:12px;color:var(--gold);font-size:13px}@media(max-width:800px){.cards{grid-template-columns:repeat(2,1fr)}.two{grid-template-columns:1fr}.bars{grid-template-columns:repeat(2,1fr)}header{display:block}.stamp{text-align:left;margin-top:12px}}@media(max-width:480px){main{padding:25px 14px}.cards{gap:8px}.card{padding:13px}.panel{padding:14px}canvas{height:230px}.smallcanvas{height:215px}.panel-head{align-items:start;flex-direction:column}.controls{width:100%}select{max-width:100%}}
</style></head><body><main>
<header><div><div class="eyebrow">La prise de Port-Réal · carnet d’opérations</div><h1>Rythme & résultats</h1><p class="lede">Comparer les ordres donnés et l’évolution des forces, puis suivre chaque partie tour après tour. Les chiffres proviennent des archives locales.</p></div><div class="stamp">${games.length} parties archivées<br>Généré le ${new Date().toLocaleDateString('fr-FR')}</div></header>
<section class="cards" id="summary"></section>
<section class="panel"><div class="panel-head"><div><div class="eyebrow">Vue d’ensemble</div><h2>Un rythme différent selon les parties</h2></div></div><div class="bars" id="games"></div><p class="note">Les tours indiqués correspondent au tour de clôture lorsqu’il est consigné. Le nombre d’ordres est calculé uniquement à partir des feuilles conservées dans chaque archive : les périodes sans feuille ne sont pas interprétées comme une absence d’activité.</p></section>
<section class="panel"><div class="panel-head"><div><div class="eyebrow">Comparer</div><h2>Ordres par tour</h2></div><div class="controls">Partie <select id="gameSelect"></select></div></div><canvas id="orders"></canvas><div class="legend"><span><i class="dot" style="background:var(--red)"></i>Noirs</span><span><i class="dot" style="background:var(--green)"></i>Verts</span></div></section>
<section class="two"><div class="panel"><div class="panel-head"><div><div class="eyebrow">Courses de messagers</div><h2>Délais observés</h2></div></div><div id="delays"></div><p class="note">Écart entre le tour de départ et celui de remise, d’après les courses conservées dans les instantanés. Un tour ne correspond pas à une durée fixe selon les phases.</p></div><div class="panel"><div class="panel-head"><div><div class="eyebrow">Persistance des ordres</div><h2>Ordres reconduits</h2></div></div><div id="renewals"></div><p class="note">« Même action et destination » regroupe les ordres successifs à la même unité avec le même verbe, lieu et cible, même si les consignes détaillées changent. « Continué » signifie qu’aucun nouvel ordre n’apparaît sur la feuille suivante : l’unité poursuit le précédent. Les comparaisons portent sur des tours consécutifs avec feuille conservée.</p></div></section>
<section class="two"><div class="panel"><div class="panel-head"><div><div class="eyebrow">État des forces</div><h2>Effectifs suivis dans les instantanés</h2></div></div><canvas id="forces" class="smallcanvas"></canvas><div class="legend"><span><i class="dot" style="background:var(--red)"></i>Noirs</span><span><i class="dot" style="background:var(--green)"></i>Verts</span></div><p class="note">Effectifs des unités terrestres avec effectif renseigné, en pourcentage du premier instantané disponible pour cette partie. Le premier point n’est pas toujours le début de la partie.</p></div>
<div class="panel"><div class="panel-head"><div><div class="eyebrow">Lecture de la sélection</div><h2>Repères de la partie</h2></div></div><div id="detail"></div></div></section>
<section class="panel"><div class="panel-head"><div><div class="eyebrow">Détail</div><h2>Tour par tour</h2></div></div><div style="overflow:auto"><table><thead><tr><th>Tour</th><th>Noirs</th><th>Verts</th><th>Écart</th><th>Effectifs noirs</th><th>Effectifs verts</th></tr></thead><tbody id="rows"></tbody></table></div></section>
<p class="note">Méthode : chaque ordre inscrit compte une fois, par camp d’après la feuille. Les effectifs additionnent les unités terrestres dotées d’un effectif initial dans la vérité de l’arbitre ; dragons, navires et réseaux sont exclus. Une variation entre deux instantanés est un écart d’effectif observé, pas nécessairement un bilan complet des pertes. Les parties n’ont pas toutes la même couverture de tours.</p>
</main><script>
const G=${payload};const css=getComputedStyle(document.documentElement);const col={noirs:css.getPropertyValue('--red').trim(),verts:css.getPropertyValue('--green').trim(),grid:css.getPropertyValue('--line').trim(),muted:css.getPropertyValue('--muted').trim(),gold:css.getPropertyValue('--gold').trim()};
const fmt=n=>Number(n).toLocaleString('fr-FR');const byId=id=>document.getElementById(id);const complete=G.filter(g=>g.winner);const totalOrders=G.reduce((s,g)=>s+g.points.reduce((a,p)=>a+p.orders.noirs+p.orders.verts,0),0);const meanTurns=complete.length?Math.round(complete.reduce((s,g)=>s+g.turn,0)/complete.length):0;
byId('summary').innerHTML=[['Parties archivées',G.length,'avec des états consultables'],['Ordres conservés',fmt(totalOrders),'dans les feuilles d’ordres'],['Durée médiane',fmt([...G].sort((a,b)=>a.turn-b.turn)[Math.floor(G.length/2)]?.turn||0)+' tours','jusqu’à la clôture consignée'],['Issues consignées',complete.length+' / '+G.length,'dans partie.json']].map(x=>'<div class="card"><div class="label">'+x[0]+'</div><div class="value">'+x[1]+'</div><div class="sub">'+x[2]+'</div></div>').join('');
byId('games').innerHTML=G.map(g=>'<div class="game"><b>'+g.name.replace(/^La prise de Port-Réal\s*[-—:]?\s*/i,'')+'</b><div class="meta">'+g.turn+' tours · '+g.ordersAvailable+' tours avec feuilles · '+g.snapshots+' instantanés</div><div class="res">'+g.result+'</div></div>').join('');
const sel=byId('gameSelect');sel.innerHTML=G.map((g,i)=>'<option value="'+i+'">'+g.name+'</option>').join('');
function draw(canvas,series,{percent=false}={}){const rect=canvas.getBoundingClientRect(),dpr=devicePixelRatio||1;canvas.width=rect.width*dpr;canvas.height=rect.height*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);const W=rect.width,H=rect.height,p={l:48,r:14,t:18,b:34},w=W-p.l-p.r,h=H-p.t-p.b;ctx.clearRect(0,0,W,H);const vals=series.flatMap(s=>s.values.map(v=>v.y).filter(Number.isFinite));if(!vals.length){ctx.fillStyle=col.muted;ctx.fillText('Pas de données comparables dans les instantanés.',p.l,45);return}let min=percent?0:Math.min(0,...vals),max=percent?100:Math.max(1,...vals);if(!percent)max=Math.ceil(max*1.12);const points=series.flatMap(s=>s.values.map(v=>v.x));const xmin=Math.min(...points),xmax=Math.max(...points);const X=x=>p.l+(x-xmin)/(xmax-xmin||1)*w,Y=y=>p.t+h-(y-min)/(max-min||1)*h;ctx.font='11px system-ui';ctx.lineWidth=1;for(let i=0;i<5;i++){let v=min+(max-min)*i/4,y=Y(v);ctx.strokeStyle=col.grid;ctx.beginPath();ctx.moveTo(p.l,y);ctx.lineTo(W-p.r,y);ctx.stroke();ctx.fillStyle=col.muted;ctx.textAlign='right';ctx.fillText(percent?Math.round(v)+'%':Math.round(v),p.l-8,y+4)}ctx.textAlign='center';const ticks=Math.min(6,xmax-xmin+1);for(let i=0;i<ticks;i++){const x=xmin+(xmax-xmin)*i/(ticks-1||1);ctx.fillStyle=col.muted;ctx.fillText('T'+Math.round(x),X(x),H-8)}for(const s of series){ctx.strokeStyle=s.color;ctx.lineWidth=2.3;ctx.beginPath();let started=false;for(const v of s.values){if(!Number.isFinite(v.y)){started=false;continue}if(!started){ctx.moveTo(X(v.x),Y(v.y));started=true}else ctx.lineTo(X(v.x),Y(v.y))}ctx.stroke();for(const v of s.values)if(Number.isFinite(v.y)){ctx.fillStyle=s.color;ctx.beginPath();ctx.arc(X(v.x),Y(v.y),2.6,0,Math.PI*2);ctx.fill()}}}
function render(){const g=G[Number(sel.value)]||G[0];draw(byId('orders'),[{color:col.noirs,values:g.points.filter(p=>p.orders.noirs||p.orders.verts).map(p=>({x:p.turn,y:p.orders.noirs}))},{color:col.verts,values:g.points.filter(p=>p.orders.noirs||p.orders.verts).map(p=>({x:p.turn,y:p.orders.verts}))}]);const base=g.firstCounts;const fs=['noirs','verts'].map(c=>({color:col[c],values:g.points.filter(p=>p.forces?.[c]&&base?.[c]?.current>0).map(p=>({x:p.turn,y:100*p.forces[c].current/base[c].current}))}));draw(byId('forces'),fs,{percent:true});
const courierDelays=g.couriers.map(c=>c.turns), median=a=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y);return b[Math.floor(b.length/2)]}, bins=[0,1,2,3].map(n=>({n,count:courierDelays.filter(x=>n===3?x>=3:x===n).length}));const maxBin=Math.max(1,...bins.map(b=>b.count));const planned=g.transmissions.travelMinutes;const modeText=Object.entries(g.transmissions.modes).map(([m,n])=>m+' '+n).join(' · ')||'aucun mode consigné';byId('delays').innerHTML='<p><b>'+fmt(courierDelays.length)+'</b> courses avec tours de départ et de remise.<br><span class="sub">Médiane : '+(median(courierDelays)===null?'—':median(courierDelays)+' tour(s)')+' · remise au même tour : '+courierDelays.filter(x=>x===0).length+'</span></p>'+bins.map(b=>'<div style="display:grid;grid-template-columns:90px 1fr 42px;gap:9px;align-items:center;margin:10px 0;font-size:12px;color:var(--muted)"><span>'+(b.n===3?'3 tours ou +':b.n+' tour'+(b.n?'s':''))+'</span><span style="height:9px;border-radius:8px;background:var(--panel2);overflow:hidden"><i style="display:block;width:'+(100*b.count/maxBin)+'%;height:100%;background:var(--gold)"></i></span><b style="color:var(--ink);text-align:right">'+b.count+'</b></div>').join('')+'<p class="sub">Durée prévue des ordres transmis : '+(planned.length?('médiane '+median(planned)+' min · '+g.transmissions.late+' arrivée(s) prévues après le tour sur '+g.transmissions.counted+' avec durée'):'pas de durée chiffrée')+'.<br>Modes consignés : '+modeText+'.</p>';
const cm=g.commandMetrics,top=Object.entries(cm.units).filter(([,v])=>v.carried+v.renewed+v.changed>0).sort((a,b)=>(b[1].carried+b[1].renewed+b[1].changed)-(a[1].carried+a[1].renewed+a[1].changed)).slice(0,7);byId('renewals').innerHTML='<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0 16px">'+[['Continués',cm.carried],['Même action et destination',cm.renewed],['Action ou destination changée',cm.changed]].map(([label,n])=>'<div class="card" style="padding:11px"><div class="label">'+label+'</div><div class="value" style="font-size:21px">'+fmt(n)+'</div></div>').join('')+'</div><div style="overflow:auto"><table><thead><tr><th>Unité</th><th>Continués</th><th>Même action</th><th>Action changée</th></tr></thead><tbody>'+top.map(([id,v])=>'<tr><td>'+v.name+'<div class="sub">'+v.seat+'</div></td><td class="num">'+v.carried+'</td><td class="num">'+v.renewed+'</td><td class="num">'+v.changed+'</td></tr>').join('')+'</tbody></table></div>'+(top.length?'':'<p class="empty">Pas de comparaison consécutive exploitable.</p>');
const orders=g.points.reduce((a,p)=>({n:a.n+p.orders.noirs,v:a.v+p.orders.verts}),{n:0,v:0});const peaks=g.points.reduce((a,p)=>p.orders.noirs+p.orders.verts>a.count?{turn:p.turn,count:p.orders.noirs+p.orders.verts}:a,{turn:'—',count:0});const start=g.firstTurn;const first=g.points.find(p=>p.forces);const last=[...g.points].reverse().find(p=>p.forces);byId('detail').innerHTML='<p><span class="tag">'+g.result+'</span></p><p><b>'+g.turn+' tours</b><br><span class="sub">Couverture d’ordres : T'+(g.firstTurn??'—')+' à T'+(g.lastTurn??'—')+' · '+g.ordersAvailable+' tours avec feuilles</span></p><p>Feuilles conservées : <b style="color:'+col.noirs+'">'+fmt(orders.n)+' ordres noirs</b>, <b style="color:'+col.verts+'">'+fmt(orders.v)+' ordres verts</b>.</p><p>Tour le plus chargé : <b>T'+peaks.turn+'</b> ('+peaks.count+' ordres inscrits).</p><p>Instantanés de forces : <b>'+(first?.turn??'—')+' → '+(last?.turn??'—')+'</b> · '+g.snapshots+' relevés.</p><p class="sub">'+(g.reason||'Aucune raison de clôture détaillée dans l’archive.')+'</p>';
byId('rows').innerHTML=g.points.map(p=>{const n=p.forces?.noirs?.current,v=p.forces?.verts?.current;return '<tr><td>'+p.turn+'</td><td class="num">'+p.orders.noirs+'</td><td class="num">'+p.orders.verts+'</td><td class="num">'+(p.orders.noirs-p.orders.verts>0?'+':'')+(p.orders.noirs-p.orders.verts)+'</td><td class="num">'+(n==null?'—':fmt(n))+'</td><td class="num">'+(v==null?'—':fmt(v))+'</td></tr>'}).join('')||'<tr><td colspan="6">Aucun tour exploitable.</td></tr>'}
sel.addEventListener('change',render);new ResizeObserver(render).observe(byId('orders'));render();
</script></body></html>`;
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, html, 'utf8');
console.log(`Écrit ${path.relative(root, output)} (${games.length} parties)`);
