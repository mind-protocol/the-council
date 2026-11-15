import { readFile } from "node:fs/promises";
const data=JSON.parse(await readFile(new URL("./data/portulan.json",import.meta.url),"utf8"));
const errors=[];
if(!data.title || !data.version || !data.motto) errors.push("Métadonnées manquantes");
if(!Array.isArray(data.places) || data.places.length<1) errors.push("Aucun repère");
const ids=new Set();
for(const p of data.places||[]){
  if(ids.has(p.id)) errors.push(`Identifiant dupliqué: ${p.id}`); ids.add(p.id);
  if(!p.source || !["atteste","repere"].includes(p.status) || !Number.isFinite(p.x) || !Number.isFinite(p.y)) errors.push(`Repère incomplet: ${p.id}`);
  if(p.x<0||p.x>100||p.y<0||p.y>100) errors.push(`Coordonnées hors planche: ${p.id}`);
}
for(const r of data.routes||[]) if(!ids.has(r.from)||!ids.has(r.to)||!r.source) errors.push(`Route invalide: ${r.id||"sans id"}`);
if(errors.length){console.error(errors.join("\n"));process.exit(1)}
console.log(`OK: ${data.places.length} repères, ${data.routes.length} routes validées, ${data.unknowns.length} inconnues explicites.`);
