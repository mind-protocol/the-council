import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { resolve, dirname, relative } from 'node:path';

const STATES = new Set(['declare', 'en_cours', 'bloque', 'prototype', 'prototype_verifie_localement', 'livre', 'abandonne']);

export async function build(inputPath, outputDir) {
  const inputAbs = resolve(inputPath);
  const root = resolve(dirname(inputAbs), '..');
  const data = JSON.parse(await readFile(inputAbs, 'utf8'));
  if (data.schema_version !== 'la-trame/0.1' || !Array.isArray(data.projects)) throw new Error('Registre la-trame/0.1 invalide');
  const ids = new Set();
  for (const p of data.projects) {
    for (const key of ['id','title','author','builds','status','source']) if (!p[key]) throw new Error(`${p.id ?? '?'}: champ requis ${key}`);
    if (ids.has(p.id)) throw new Error(`id dupliqué: ${p.id}`);
    if (!STATES.has(p.status)) throw new Error(`${p.id}: état inconnu ${p.status}`);
    if (!Array.isArray(p.needs) || !Array.isArray(p.dependencies) || !Array.isArray(p.proofs)) throw new Error(`${p.id}: listes invalides`);
    ids.add(p.id);
  }

  const nodes = [];
  const edges = [];
  const authors = new Map();
  const projectById = new Map(data.projects.map(p => [p.id, p]));
  for (const p of data.projects) {
    nodes.push({ id:`project:${p.id}`, type:'project', label:p.title, status:p.status });
    if (!authors.has(p.author)) {
      authors.set(p.author, true);
      nodes.push({ id:`author:${p.author}`, type:'author', label:p.author });
    }
    edges.push({ from:`author:${p.author}`, to:`project:${p.id}`, type:'authors' });
    for (const dep of p.dependencies) edges.push({ from:`project:${p.id}`, to:`project:${dep}`, type:'depends_on', unresolved:!projectById.has(dep) });
  }

  const proofChecks = [];
  for (const p of data.projects) for (const proof of p.proofs) {
    let verified = false;
    let note = 'preuve déclarée, non vérifiée automatiquement';
    if (proof.kind === 'file') {
      try { await access(resolve(root, proof.value)); verified = true; note = 'fichier présent localement'; }
      catch { note = 'fichier absent'; }
    }
    proofChecks.push({ project:p.id, ...proof, verified, note });
  }

  const blocked = data.projects.filter(p => p.status === 'bloque' || p.dependencies.some(d => !projectById.has(d))).map(p => p.id);
  const orphans = data.projects.filter(p => !p.dependencies.length && !edges.some(e => e.type === 'depends_on' && e.to === `project:${p.id}`)).map(p => p.id);
  const needIndex = new Map();
  for (const p of data.projects) for (const need of p.needs) {
    const arr = needIndex.get(need) ?? []; arr.push(p.id); needIndex.set(need, arr);
  }
  const complements = [...needIndex].filter(([, ps]) => ps.length > 1).map(([need, projects]) => ({need, projects}));
  const output = { schema_version:'la-trame-graph/0.1', source:relative(process.cwd(), inputAbs), source_kind:data.generated_from, summary:{projects:data.projects.length, authors:authors.size, blocked:blocked.length, orphans:orphans.length, verified_local_proofs:proofChecks.filter(p=>p.verified).length}, nodes, edges, blocked, orphans, complements, proof_checks:proofChecks };
  await mkdir(resolve(outputDir), {recursive:true});
  await writeFile(resolve(outputDir, 'graphe.json'), JSON.stringify(output, null, 2) + '\n');
  await writeFile(resolve(outputDir, 'rapport.md'), report(output));
  await writeFile(resolve(outputDir, 'carte.html'), html(output));
  return output;
}

function report(g) {
  return `# Rapport de La Trame\n\nSource : \`${g.source}\` (${g.source_kind}).\n\n- Projets : ${g.summary.projects}\n- Auteurs : ${g.summary.authors}\n- Bloqués : ${g.blocked.join(', ') || 'aucun détecté'}\n- Orphelins : ${g.orphans.join(', ') || 'aucun détecté'}\n- Preuves fichier vérifiées localement : ${g.summary.verified_local_proofs}\n\n## Croisements de besoins\n\n${g.complements.map(c=>`- ${c.need} : ${c.projects.join(', ')}`).join('\n') || 'Aucun croisement détecté.'}\n`;
}

function html(g) {
  const safe = JSON.stringify(g).replaceAll('<','\\u003c');
  return `<!doctype html><meta charset="utf-8"><title>La Trame v0</title><style>body{font:16px system-ui;background:#0c1220;color:#e8edf7;margin:2rem}h1{color:#f3c969}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1rem}.card{border:1px solid #526078;border-radius:12px;padding:1rem;background:#151e30}.tag{color:#9dc8ff}small{color:#aeb8c9}</style><h1>La Trame v0</h1><p id="meta"></p><div class="grid" id="cards"></div><script>const g=${safe};meta.textContent=g.summary.projects+' projet(s), '+g.summary.authors+' auteur(s) — source: '+g.source_kind;for(const n of g.nodes.filter(n=>n.type==='project')){const d=document.createElement('section');d.className='card';const links=g.edges.filter(e=>e.from===n.id);d.innerHTML='<h2>'+n.label+'</h2><p class="tag">'+n.status+'</p><small>'+links.map(e=>e.type+' → '+e.to.replace(/^project:/,'')).join('<br>')+'</small>';cards.append(d)}</script>`;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname.replace(/^\/(.:)/,'$1'))) {
  const [, , input='data/projets.json', out='dist'] = process.argv;
  const result = await build(input, out);
  console.log(JSON.stringify(result.summary));
}
