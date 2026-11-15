// Vérifications de la Fougère d'ombre — node test-fougere.js
const assert = require('assert');
const fs = require('fs');
const F = require('./fougere.js');
let n = 0; const ok = m => { n++; console.log('ok', n, '-', m); };

const pub = JSON.parse(fs.readFileSync(__dirname + '/parametres.json', 'utf8'));
assert.deepStrictEqual(pub.parametres, JSON.parse(JSON.stringify(F.PARAMETRES)));
ok('parametres.json correspond au code');

const base = { allumee: true, retiree: false, croissance: 0.6, secondesSansPresence: 0 };
assert.strictEqual(F.PARAMETRES.allumee_par_defaut, false); ok('éteinte par défaut');

for (const [nom, e] of [['retrait', { ...base, retiree: true }], ['eteinte', { ...base, allumee: false }],
  ['repos', { ...base, secondesSansPresence: F.PARAMETRES.seuil_repos_s }]]) {
  const r = F.segments(42, 12, e, 800, 600);
  assert.strictEqual(r.mode, nom); assert.strictEqual(r.segments.length, 0);
  ok(`mode ${nom} : aucun segment dessiné`);
}
assert.strictEqual(F.segments(42, 12, { ...base, retiree: true, allumee: true }, 800, 600).mode, 'retrait');
ok('le retrait prime sur l\'allumage');

const a = F.segments(42, 12, base, 800, 600), b = F.segments(42, 12, base, 800, 600);
assert.deepStrictEqual(a, b); ok(`même graine → même fougère (${a.segments.length} segments)`);
assert.ok(a.segments.length > 0 && a.segments.length < 20000); ok('nombre de segments borné');

const c = F.segments(43, 12, base, 800, 600);
assert.notDeepStrictEqual(a.segments, c.segments); ok('autre visite → autre fougère');

const petit = F.segments(42, 12, { ...base, croissance: 0.2 }, 800, 600);
assert.strictEqual(petit.segments.length, a.segments.length);
assert.ok(Math.hypot(petit.segments[5].x2 - petit.segments[5].x1, petit.segments[5].y2 - petit.segments[5].y1) <
  Math.hypot(a.segments[5].x2 - a.segments[5].x1, a.segments[5].y2 - a.segments[5].y1));
ok('la croissance allonge sans changer la forme');

assert.ok(a.segments.every(s => s.alpha >= 0 && s.alpha <= F.PARAMETRES.luminosite_max));
ok('luminosité jamais au-delà du plafond');

const teintes = new Set([3, 7, 12, 18, 23].map(h => F.teinteSelonHeure(h).nom));
assert.ok(teintes.size >= 4); ok('la teinte change avec l\'heure : ' + [...teintes].join(', '));

let e = { ...base, croissance: 0 };
e = F.avancer(e, 5, true); assert.ok(e.croissance > 0);
e = F.avancer(e, 60, false); assert.strictEqual(F.modeCourant(e), 'repos');
ok('présence fait pousser ; absence prolongée mène au repos');

let cachees = 0; for (let g = 1; g <= 2000; g++) if (F.segments(g, 12, base, 400, 300).cachee) cachees++;
assert.ok(cachees > 100 && cachees < 400); ok(`part non montrée présente dans ${cachees}/2000 tirages`);

const src = fs.readFileSync(__dirname + '/fougere.js', 'utf8') + fs.readFileSync(__dirname + '/index.html', 'utf8');
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(src)); ok('aucun appel réseau dans le code');
console.log(`\n${n} vérifications passées.`);
