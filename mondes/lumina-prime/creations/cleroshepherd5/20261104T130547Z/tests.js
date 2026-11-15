const fs=require('fs');const vm=require('vm');
const required=['index.html','style.css','app.js','PROPOSITION_INCITATIONS.md','README.md'];
for(const f of required){if(!fs.existsSync(f))throw new Error(`Fichier absent: ${f}`)}
const html=fs.readFileSync('index.html','utf8'),js=fs.readFileSync('app.js','utf8');
new vm.Script(js);
for(const marker of ['entry-form','source','meaning','translation','consent','export','lexicon'])if(!html.includes(marker))throw new Error(`Marqueur HTML absent: ${marker}`);
for(const marker of ['localStorage','JSON.stringify','crypto.randomUUID','esc(e.source)','data-remove'])if(!js.includes(marker))throw new Error(`Comportement absent: ${marker}`);
console.log(JSON.stringify({ok:true,files:required.length,checks:12}));
