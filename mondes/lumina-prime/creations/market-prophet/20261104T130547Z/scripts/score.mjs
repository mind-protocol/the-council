import {readFile} from 'node:fs/promises';
const path=process.argv[2]||'data/registry.json';
const data=JSON.parse(await readFile(path,'utf8'));
if(data.schema_version!==1||!Array.isArray(data.predictions)) throw new Error('Registre invalide');
const ids=new Set(); const rows=[];
for(const p of data.predictions){
  for(const k of ['id','author','metric','predicted_value','tolerance','deadline','resolution_source']) if(p[k]===undefined||p[k]==='') throw new Error(`${p.id||'?'}: champ ${k} absent`);
  if(ids.has(p.id)) throw new Error(`Identifiant dupliqué: ${p.id}`); ids.add(p.id);
  if(!Number.isFinite(p.predicted_value)||!Number.isFinite(p.tolerance)||p.tolerance<0) throw new Error(`${p.id}: valeurs numériques invalides`);
  if(p.observed_value!=null){if(!Number.isFinite(p.observed_value)||!p.evidence) throw new Error(`${p.id}: résultat sans valeur ou preuve`);const ok=Math.abs(p.observed_value-p.predicted_value)<=p.tolerance;rows.push({id:p.id,author:p.author,observed:p.observed_value,ok})}
}
const board={};for(const r of rows){board[r.author]??={resolved:0,correct:0};board[r.author].resolved++;board[r.author].correct+=r.ok?1:0}
console.log(JSON.stringify({valid:true,total:data.predictions.length,open:data.predictions.length-rows.length,resolved:rows.length,leaderboard:board},null,2));
