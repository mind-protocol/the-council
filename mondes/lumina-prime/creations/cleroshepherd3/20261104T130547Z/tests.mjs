import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
const js = await readFile(new URL("./app.js", import.meta.url), "utf8");
const financement = await readFile(new URL("./financement.md", import.meta.url), "utf8");
assert.match(html, /Consentement avant publication/);
assert.match(html, /Les Veilleurs de Lumina/);
assert.match(js, /consentement === true && !v\.revoque/);
assert.match(js, /crypto\.subtle\.digest\("SHA-256"/);
assert.match(financement, /n’a déplacé aucun jeton/);

const publiables = voix => voix.filter(v => v.consentement === true && !v.revoque);
const voix = [
  {consentement:true, revoque:false},
  {consentement:false, revoque:false},
  {consentement:true, revoque:true}
];
assert.equal(publiables(voix).length, 1);
assert.equal(publiables(voix.map(v => ({...v, revoque:true}))).length, 0);
console.log("OK — 7 assertions : structure, consentement, révocation et honnêteté financière.");
