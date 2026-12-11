import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archives = path.join(root, 'archives');
const output = path.join(root, 'analyse', 'hotspots-presence-tirs-combats.html');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const gamesDir = fs.readdirSync(archives, { withFileTypes: true }).filter(x => x.isDirectory() && x.name.startsWith('partie-')).map(x => path.join(archives, x.name));
const fond = read(path.join(root, 'donnees', 'fond.json'));
const sectors = read(path.join(root, 'donnees', 'secteurs.json'));
const bounds = [-1100, -900, 6000, 4400];
const cellSize = 160;
const cells = new Map(), shots = [], fights = [];
let rawPresence = 0, missingShotPoints = 0, fightUnlocated = [];

function addPresence(p) {
  if (!['noirs', 'verts'].includes(p.camp) || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
  if (p.x < bounds[0] || p.x > bounds[2] || p.y < bounds[1] || p.y > bounds[3]) return;
  rawPresence++;
  const ix = Math.floor(p.x / cellSize), iy = Math.floor(p.y / cellSize), key = `${p.camp}:${ix}:${iy}`;
  const c = cells.get(key) || { camp: p.camp, x: (ix + .5) * cellSize, y: (iy + .5) * cellSize, count: 0 };
  c.count++; cells.set(key, c);
}
function parseFlag(text, flag) {
  return text.match(new RegExp(`--${flag}\\s+(.+?)(?=\\s+--[\\w-]+|$)`))?.[1]?.trim() || '';
}
function snapshotCatalog(dir) {
  const out = [];
  const base = path.join(dir, 'instantanes', 'ville');
  if (!fs.existsSync(base)) return out;
  for (const name of fs.readdirSync(base)) {
    if (!name.startsWith('apres-tour-')) continue;
    const m = name.match(/(\d+)/), file = path.join(base, name, 'etat', 'verite.json');
    if (!m || !fs.existsSync(file)) continue;
    const truth = read(file), positions = new Map();
    for (const p of truth.pions || []) {
      addPresence(p);
      if (p.id && Number.isFinite(p.x) && Number.isFinite(p.y)) positions.set(p.id, p);
    }
    out.push({ turn: Number(m[1]), positions });
  }
  out.sort((a,b) => a.turn-b.turn);
  return out;
}
function nearestSnapshot(snaps, turn) {
  let best = null;
  for (const s of snaps) if (s.turn <= turn) best = s; else break;
  return best || snaps.find(s => s.turn >= turn) || null;
}

for (const dir of gamesDir) {
  const id = path.basename(dir), snaps = snapshotCatalog(dir);
  const log = path.join(dir, 'mj', 'calculs.jsonl');
  if (!fs.existsSync(log)) continue;
  const records = fs.readFileSync(log, 'utf8').split(/\r?\n/).filter(Boolean).map(line => { try { return JSON.parse(line); } catch { return null; } }).filter(Boolean);
  for (const record of records) {
    const command = record.commande || '';
    const match = command.match(/^(tir|combat)\s/);
    if (!match) continue;
    const snap = nearestSnapshot(snaps, Number(record.tour) || 0);
    if (match[1] === 'tir') {
      const shooterId = parseFlag(command, 'tireur'), targetId = parseFlag(command, 'cible');
      const shooter = snap?.positions.get(shooterId), target = snap?.positions.get(targetId);
      if (!shooter) { missingShotPoints++; continue; }
      shots.push({ game: id, turn: record.tour, camp: shooter.camp || 'noirs', x1: shooter.x, y1: shooter.y,
        x2: target?.x ?? null, y2: target?.y ?? null, target: target?.nom || targetId });
    } else {
      const location = parseFlag(command, 'lieu'), sectorId = parseFlag(command, 'secteur');
      const attackers = parseFlag(command, 'attaquants').split(',').map(x => x.trim()).filter(Boolean);
      const camp = attackers.map(a => snap?.positions.get(a)?.camp).find(Boolean) || 'noirs';
      fights.push({ game: id, turn: record.tour, location, sectorId, attackers, camp });
    }
  }
}

const repereData = read(path.join(root, 'donnees', 'reperes.json')).reperes || [];
const locationIndex = [];
for (const p of repereData) if (Number.isFinite(p.x) && Number.isFinite(p.y)) locationIndex.push({ name: p.nom, x: p.x, y: p.y, rank: 3 });
for (const p of sectors.secteurs || []) if (p.centre) locationIndex.push({ name: p.nom, x: p.centre[0], y: p.centre[1], rank: 1 });
for (const p of sectors.portes || []) locationIndex.push({ name: p.nom, x: p.x, y: p.y, rank: 4 });
for (const planFile of ['donjon.json', 'septuaire.json']) {
  const plan = read(path.join(root, 'donnees', planFile)), [ox, oy] = plan.monde.origine, scale = plan.monde.echelle;
  for (const place of plan.lieux || []) {
    let local = place.monde || null;
    const form = place.forme || {};
    if (!local && form.rect) { const [x,y,w,h] = form.rect; local = [x+w/2, y+h/2]; }
    if (!local && form.poly) local = [form.poly.reduce((s,p)=>s+p[0],0)/form.poly.length, form.poly.reduce((s,p)=>s+p[1],0)/form.poly.length];
    if (!local && form.cercle) local = [form.cercle[0], form.cercle[1]];
    if (local) locationIndex.push({ name: place.nom, x: ox+scale*local[0], y: oy-scale*local[1], rank: 2 });
  }
}
const sectorById = new Map((sectors.secteurs || []).map(s => [s.id,s]));
function placeFight(f) {
  const query = norm(f.location), candidates = locationIndex.filter(p => {
    const n = norm(p.name); return n.length >= 5 && query.includes(n);
  }).sort((a,b) => norm(b.name).length - norm(a.name).length || b.rank-a.rank);
  if (candidates.length) return { x:candidates[0].x, y:candidates[0].y, precision:'lieu', label:f.location };
  const sector = sectorById.get(f.sectorId);
  if (sector?.centre) return { x:sector.centre[0], y:sector.centre[1], precision:'secteur', label:f.location || sector.nom };
  return null;
}
const placedFights = [];
for (const f of fights) {
  const point = placeFight(f);
  if (!point) { fightUnlocated.push(f.location || f.sectorId); continue; }
  placedFights.push({ ...point, camp:f.camp, game:f.game, turn:f.turn });
}

const shape = {
  water: fond.region.eau,
  coast: fond.cote,
  woods: fond.region.bois,
  boroughs: fond.region.bourgs,
  fields: (read(path.join(root,'donnees','terrain-dessin.json')).dessin.champs),
  terrain: fond.region.terrains.map(x => ({ d:x.d, kind:x.genre })),
  roads: [...(fond.region.routes||[]), ...(fond.region.chemins||[])].map(x => x.d),
  streets: Object.values(fond.voies),
  axes: (fond.axes||[]).map(x => ({ d:x.d, name:x.nom })),
  wall: fond.rempart.courtine,
  districts: fond.quartiers.map(q => ({ name:q.nom, x:q.x, y:q.y })),
  sectors: (sectors.secteurs||[]).filter(s=>s.dedans&&s.contour).map(s=>({ name:s.nom, points:s.contour }))
};
const data = {
  games:gamesDir.map(x=>path.basename(x)), cells:[...cells.values()], shots, fights:placedFights, rawPresence,
  report:{games:gamesDir.length,shots:shots.length,shotsWithTarget:shots.filter(s=>Number.isFinite(s.x2)&&Number.isFinite(s.y2)).length,shotWithoutPosition:missingShotPoints,combats:fights.length,combatsLocated:placedFights.length,combatsApproximate:placedFights.filter(f=>f.precision==='secteur').length,combatsUnlocated:fightUnlocated.length,unlocatedExamples:[...new Set(fightUnlocated)].slice(0,12)},
  shape, bounds
};

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Présences & combats — Port-Réal</title><style>
:root{color-scheme:dark;--bg:#111311;--panel:#1b1e1b;--ink:#f0eadc;--muted:#a9aa9f;--line:#393d36;--red:#d96963;--green:#92bd8e;--gold:#d8b979}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 50% -20%,#373326 0,transparent 55%),var(--bg);color:var(--ink);font:15px/1.5 system-ui,sans-serif}main{max-width:1450px;margin:auto;padding:30px 22px 50px}header{display:flex;justify-content:space-between;align-items:end;gap:20px;margin-bottom:16px}.eyebrow{color:var(--gold);text-transform:uppercase;letter-spacing:.13em;font-size:11px;font-weight:700}h1{font:500 clamp(30px,5vw,46px)/1.05 Georgia,serif;margin:8px 0}.lede{color:var(--muted);max-width:750px;margin:0}.stats{color:var(--muted);font-size:12px;text-align:right}.layout{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:14px}.mapbox,.side{border:1px solid var(--line);border-radius:14px;background:linear-gradient(145deg,#20231f,#191c19);overflow:hidden}.mapbox{position:relative;min-height:600px}.map-tools{position:absolute;z-index:2;top:12px;left:12px;display:flex;gap:8px}.btn{border:1px solid #625a44;background:#1a1d1ac9;color:var(--ink);border-radius:8px;padding:8px 11px;cursor:pointer}.btn:hover{background:#35372f}.map{width:100%;height:min(78vh,900px);min-height:600px;display:block;background:#e8e1cf}.side{padding:17px}.side h2{font:21px Georgia,serif;margin:4px 0 14px}.check{display:flex;gap:10px;align-items:start;padding:10px 0;border-bottom:1px solid var(--line);color:var(--ink);font-size:14px}.check input{margin-top:5px;accent-color:var(--gold)}.check small{display:block;color:var(--muted);font-size:11px}.swatch{width:11px;height:11px;border-radius:50%;display:inline-block;margin:4px 0 0}.key{display:grid;grid-template-columns:16px 1fr;gap:5px 8px;color:var(--muted);font-size:12px;margin:18px 0}.dot{width:10px;height:10px;border-radius:50%;display:inline-block}.linekey{width:15px;border-top:2px solid var(--gold);margin-top:6px}.cross{font-size:15px;color:var(--gold)}.method{font-size:12px;color:var(--muted);border-top:1px solid var(--line);padding-top:13px;margin-top:14px}.pill{display:inline-block;border:1px solid var(--line);border-radius:20px;padding:3px 8px;margin:3px 4px 3px 0;color:var(--muted);font-size:11px}.tip{position:absolute;pointer-events:none;display:none;background:#171916ed;border:1px solid #686354;border-radius:8px;padding:8px 10px;font-size:12px;max-width:250px;z-index:3;box-shadow:0 6px 24px #0008}.missing{color:var(--gold)}@media(max-width:900px){.layout{grid-template-columns:1fr}.side{display:grid;grid-template-columns:repeat(2,1fr);gap:0 18px}.side h2,.key,.method{grid-column:1/-1}.mapbox{min-height:450px}.map{height:65vh;min-height:450px}}@media(max-width:540px){main{padding:22px 10px}.side{display:block}.map-tools{top:7px;left:7px}.btn{padding:7px 9px}.map{height:58vh;min-height:390px}}
</style></head><body><main><header><div><div class="eyebrow">La prise de Port-Réal · archives agrégées</div><h1>Présences, tirs & combats</h1><p class="lede">Carte cumulée des positions relevées dans les parties archivées et des tirs et combats consignés par le MJ.</p></div><div class="stats" id="stats"></div></header><div class="layout"><div class="mapbox"><div class="map-tools"><button class="btn" id="zoomIn">＋</button><button class="btn" id="zoomOut">−</button><button class="btn" id="reset">Recentrer</button></div><svg class="map" id="map" role="img" aria-label="Carte des présences et combats de Port-Réal"></svg><div class="tip" id="tip"></div></div><aside class="side"><h2>Calques</h2><label class="check"><input type="checkbox" id="noirs" checked><span class="swatch" style="background:var(--red)"></span><span>Présence des Noirs<small id="countNoirs"></small></span></label><label class="check"><input type="checkbox" id="verts" checked><span class="swatch" style="background:var(--green)"></span><span>Présence des Verts<small id="countVerts"></small></span></label><label class="check"><input type="checkbox" id="shots" checked><span class="linekey" style="border-color:#f0bd62"></span><span>Tirs consignés<small id="countShots"></small></span></label><label class="check"><input type="checkbox" id="fights" checked><span class="cross">✚</span><span>Combats consignés<small id="countFights"></small></span></label><div class="key"><span class="dot" style="background:var(--red)"></span><span>Chaleur rouge : observations cumulées des Noirs</span><span class="dot" style="background:var(--green)"></span><span>Chaleur verte : observations cumulées des Verts</span><span class="linekey"></span><span>Trait doré : ligne entre tireur et cible au relevé de fin de tour</span><span class="cross">✚</span><span>Marqueur doré : combat, placé au lieu ou au centre du secteur</span></div><div class="method"><b>Couverture</b><div id="coverage"></div><p>Chaque apparition d’un pion dans un instantané compte comme une présence. La chaleur mesure donc les observations cumulées, pas le nombre de soldats. Une partie longue pèse davantage.</p><p>Un tir est placé d’après les positions du tireur et de la cible au relevé disponible du tour. Les combats reprennent le lieu indiqué dans le calcul du MJ ; quand seul le secteur est localisable, le marqueur est approximatif.</p><p id="missing" class="missing"></p></div></aside></div></main><script>
const D=${JSON.stringify(data).replace(/</g,'\\u003c')};const NS='http://www.w3.org/2000/svg',svg=document.getElementById('map'),tip=document.getElementById('tip');const minX=D.bounds[0],minY=D.bounds[1],maxX=D.bounds[2],maxY=D.bounds[3],W=maxX-minX,H=maxY-minY;svg.setAttribute('viewBox',\`0 0 \${W} \${H}\`);const E=(tag,attrs={},parent=svg)=>{const e=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);parent.appendChild(e);return e};const title=(el,t)=>{const x=document.createElementNS(NS,'title');x.textContent=t;el.appendChild(x)};const world=E('g',{transform:\`translate(\${-minX} \${maxY}) scale(1 -1)\`});const bg=E('g',{},world);E('rect',{x:minX,y:minY,width:W,height:H,fill:'#e8e1cf'},bg);
for(const t of D.shape.terrain)E('path',{d:t.d,fill:t.kind==='bois'?'#d1d8b7':t.kind==='marais'?'#d5d9bd':'#e2d9b8',stroke:'none'},bg);E('path',{d:D.shape.water,fill:'#bdd0d3',stroke:'#9db6bb','stroke-width':12},bg);E('path',{d:D.shape.woods,fill:'#bac8a4',opacity:.8},bg);E('path',{d:D.shape.boroughs,fill:'#d9c8a9',stroke:'#b89f7b','stroke-width':8},bg);E('path',{d:D.shape.fields,fill:'#e5dcb5',opacity:.65},bg);for(const d of D.shape.roads)E('path',{d,fill:'none',stroke:'#ad9369','stroke-width':10,'stroke-linecap':'round'},bg);for(const d of D.shape.streets)E('path',{d,fill:'none',stroke:'#cbb990','stroke-width':6,'stroke-linecap':'round'},bg);for(const a of D.shape.axes)E('path',{d:a.d,fill:'none',stroke:'#a78a5f','stroke-width':19,'stroke-linecap':'round',opacity:.65},bg);for(const s of D.shape.sectors){const d='M'+s.points.map(p=>p.join(' ')).join('L')+'Z';E('path',{d,fill:'none',stroke:'#9a8463','stroke-width':7,opacity:.24},bg)}E('path',{d:D.shape.coast,fill:'none',stroke:'#8ba9ac','stroke-width':20},bg);E('path',{d:D.shape.wall,fill:'none',stroke:'#544a3e','stroke-width':28,'stroke-linejoin':'round'},bg);
const labels=E('g');for(const q of D.shape.districts){const t=E('text',{x:q.x-minX,y:maxY-q.y,'text-anchor':'middle','font-size':62,'font-family':'Georgia,serif',fill:'#786b54',opacity:.85},labels);t.textContent=q.name}
const presence=E('g',{},world),shotLayer=E('g',{},world),fightLayer=E('g',{},world);const colors={noirs:'#bd3b3e',verts:'#347c58'};for(const camp of ['noirs','verts']){const group=E('g',{'data-camp':camp},presence),own=D.cells.filter(c=>c.camp===camp),max=Math.max(1,...own.map(c=>c.count));for(const c of own){const opacity=.06+.44*Math.sqrt(c.count/max);const dot=E('circle',{cx:c.x,cy:c.y,r:125,fill:colors[camp],opacity},group);title(dot,\`\${camp==='noirs'?'Noirs':'Verts'} · \${c.count} présence(s) relevée(s)\`);}}
for(const s of D.shots){const color=s.camp==='verts'?'#287655':'#b6373a';if(Number.isFinite(s.x2)&&Number.isFinite(s.y2)){const l=E('line',{x1:s.x1,y1:s.y1,x2:s.x2,y2:s.y2,stroke:'#e0a847','stroke-width':18,opacity:.38,'stroke-linecap':'round'},shotLayer);title(l,\`T\${s.turn} · \${s.game} · tir \${s.camp} vers \${s.target}\`)}else{const c=E('circle',{cx:s.x1,cy:s.y1,r:40,fill:color,stroke:'#f2cf89','stroke-width':12,opacity:.8},shotLayer);title(c,\`T\${s.turn} · tir \${s.camp} · cible non localisée\`)}}
const fightCounts=new Map();for(const f of D.fights){const k=\`\${Math.round(f.x/45)*45}:\${Math.round(f.y/45)*45}\`;const a=fightCounts.get(k)||{...f,count:0,locations:[]};a.count++;a.locations.push(f.label);fightCounts.set(k,a)}for(const f of fightCounts.values()){const g=E('g',{},fightLayer),r=38+Math.min(50,f.count*7);E('circle',{cx:f.x,cy:f.y,r:r+20,fill:'#f0c05e',opacity:.34},g);E('path',{d:\`M\${f.x-r} \${f.y}H\${f.x+r}M\${f.x} \${f.y-r}V\${f.y+r}\`,stroke:'#875d13','stroke-width':18,'stroke-linecap':'round'},g);title(g,\`\${f.count} combat(s) · \${f.label}\${f.precision==='secteur'?' (centre du secteur)':''}\`)}
const report=D.report;document.getElementById('stats').textContent=\`\${report.games} parties · \${D.cells.reduce((s,c)=>s+c.count,0).toLocaleString('fr-FR')} présences · \${report.shots} tirs · \${report.combats} combats\`;document.getElementById('countNoirs').textContent=\`\${D.cells.filter(c=>c.camp==='noirs').reduce((s,c)=>s+c.count,0).toLocaleString('fr-FR')} relevés\`;document.getElementById('countVerts').textContent=\`\${D.cells.filter(c=>c.camp==='verts').reduce((s,c)=>s+c.count,0).toLocaleString('fr-FR')} relevés\`;document.getElementById('countShots').textContent=\`\${report.shots} tirs · \${report.shotsWithTarget} avec tireur et cible localisés\${report.shotWithoutPosition?\` · \${report.shotWithoutPosition} sans tireur placé\`:''}\`;document.getElementById('countFights').textContent=\`\${report.combatsLocated-report.combatsApproximate} au lieu · \${report.combatsApproximate} au centre du secteur · \${report.combatsUnlocated} introuvables\`;document.getElementById('coverage').innerHTML=D.games.map(x=>\`<span class="pill">\${x.replace(/^partie-\d+-/,'').replaceAll('-',' ')}</span>\`).join('');document.getElementById('missing').textContent=report.combatsUnlocated?\`\${report.combatsUnlocated} combat(s) non placés : \${report.unlocatedExamples.join(' · ')}\`:'';
for(const id of ['noirs','verts','shots','fights'])document.getElementById(id).addEventListener('change',()=>{const group=id==='shots'?shotLayer:id==='fights'?fightLayer:presence.querySelector(\`[data-camp="\${id}"]\`);if(id==='noirs'||id==='verts')group.style.display=document.getElementById(id).checked?'':'none';else group.style.display=document.getElementById(id).checked?'':'none'});
let zoom=1,pan={x:0,y:0};function setView(){const w=W/zoom,h=H/zoom;svg.setAttribute('viewBox',\`\${pan.x} \${pan.y} \${w} \${h}\`)}document.getElementById('zoomIn').onclick=()=>{zoom=Math.min(5,zoom*1.35);setView()};document.getElementById('zoomOut').onclick=()=>{zoom=Math.max(1,zoom/1.35);setView()};document.getElementById('reset').onclick=()=>{zoom=1;pan={x:0,y:0};setView()};
let dragging=null;svg.addEventListener('pointerdown',e=>{dragging=[e.clientX,e.clientY,pan.x,pan.y];svg.setPointerCapture(e.pointerId)});svg.addEventListener('pointermove',e=>{if(dragging){const r=svg.getBoundingClientRect();pan.x=dragging[2]-(e.clientX-dragging[0])*W/r.width/zoom;pan.y=dragging[3]-(e.clientY-dragging[1])*H/r.height/zoom;setView();return}const el=e.target.closest('circle,line,g');const t=el?.querySelector('title')?.textContent;if(t){tip.textContent=t;tip.style.display='block';const r=svg.getBoundingClientRect();tip.style.left=Math.min(e.clientX-r.left+12,r.width-260)+'px';tip.style.top=Math.max(8,e.clientY-r.top+12)+'px'}else tip.style.display='none'});svg.addEventListener('pointerup',()=>dragging=null);</script></body></html>`;
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, html, 'utf8');
console.log(`Écrit ${path.relative(root, output)} · ${data.cells.length} cellules, ${shots.length} tirs, ${fights.length} combats (${placedFights.length} placés)`);
