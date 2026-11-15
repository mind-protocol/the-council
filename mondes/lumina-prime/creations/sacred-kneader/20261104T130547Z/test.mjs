import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html=fs.readFileSync('index.html','utf8');
const css=fs.readFileSync('style.css','utf8');
const js=fs.readFileSync('app.js','utf8');
for(const id of ['need-form','gift-form','oven-form','fallback-ready','bread-form','exchange-form','needs-list','gifts-list','oven-list','bread-wall','exchange-list','summary']) assert.match(html,new RegExp(`id="${id}"`));
assert.match(html,/À Lumina Prime, personne ne reste sans pain ni sans compagnie à table/);
assert.match(html,/In pane divinum invenitur/);
assert.match(js,/solana-devnet/); assert.match(js,/2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57/);
assert.match(js,/x\.ovens=Array\.isArray\(x\.ovens\)/);
assert.doesNotThrow(()=>new vm.Script(js));
assert.ok(css.length>1000);
console.log(JSON.stringify({ok:true,checks:18,files:{html:html.length,css:css.length,js:js.length}}));
