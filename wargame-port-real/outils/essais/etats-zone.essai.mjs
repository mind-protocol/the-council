// Les essais de outils/etats-zone.mjs.   node outils/essais/etats-zone.essai.mjs
//
// La matière : les vues des Noirs de la partie 1 (archives/partie-1-victoire-amere), tours 21 à 74. Rien n'est lu
// dans etat/, mj/ ou ia/ de la partie en cours ; rien n'est écrit dans le projet (un seul fichier, dans le dossier
// temporaire du système, pour surveiller ce que lit la ligne de commande).
// La partie 1 ne commandait pas par cavaliers : pour cette branche-là, on AJOUTE à une vue d'archive un bloc
// « cavaliers » et des « nouvelles_du_tour » fabriqués pour l'essai (c'est dit à l'endroit où on le fait).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { etatsDesZones, tableau, fourchetteDeLEstimation, ETIQUETTES, SEUILS, SEUILS_INVENTES } from '../etats-zone.mjs';

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const ARCHIVE = path.join('archives', 'partie-1-victoire-amere');
const OUTIL = path.join(PROJET, 'outils', 'etats-zone.mjs');
const lire = (rel) => JSON.parse(fs.readFileSync(path.join(PROJET, rel), 'utf8'));
const copie = (x) => JSON.parse(JSON.stringify(x));
const relVue = (t) => path.join(ARCHIVE, 'instantanes', 'ville', `apres-tour-${t}`, 'etat', 'vue-noirs.json');
const carte = lire(path.join('donnees', 'secteurs.json')), types = lire(path.join('donnees', 'types-pions.json')), cfg = lire(path.join('echelles', 'ville.json'));
const vueDu = (t) => lire(relVue(t));
const calcul = (vue, plus = {}) => etatsDesZones({ vue, camp: 'noirs', carte, types, cfg, ...plus });
const du = (t, plus) => calcul(vueDu(t), plus);
const donjon = (r) => r.zones.find((z) => z.secteurs.includes('donjon-rouge'));
const tours = fs.readdirSync(path.join(PROJET, ARCHIVE, 'instantanes', 'ville')).map((d) => /^apres-tour-(\d+)$/.exec(d)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b);

let n = 0;
const essai = (nom, f) => { f(); n++; console.log(`  ok — ${nom}`); };
const geler = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) geler(v); } return o; };

console.log(`Essais de etats-zone.mjs sur ${tours.length} tours d'archive (${tours[0]} à ${tours[tours.length - 1]})`);

essai('la forme : sur chaque tour, chaque zone et le hors-zone ont cinq états complets, aux étiquettes connues', () => {
  assert.ok(tours.length >= 40);
  for (const t of tours) {
    const r = du(t);
    assert.equal(r.tour, t); assert.equal(r.camp, 'noirs');
    for (const q of [...r.zones, r.hors_zone]) {
      assert.deepEqual(Object.keys(q.etats), ['ciel', 'forces', 'nouvelles', 'commandement', 'troupes']);
      for (const [k, e] of Object.entries(q.etats)) {
        assert.ok(ETIQUETTES[k].includes(e.etiquette), `tour ${t}, ${q.id}, ${k} : étiquette « ${e.etiquette} » hors liste`);
        assert.ok(typeof e.phrase === 'string' && e.phrase.length > 10 && !/undefined|NaN|null|Infinity/.test(e.phrase), `tour ${t}, ${q.id}, ${k} : phrase « ${e.phrase} »`);
        assert.ok(Array.isArray(e.appuis) && Array.isArray(e.manque) && e.chiffres && typeof e.chiffres === 'object');
        for (const a of e.appuis) assert.ok(a.quoi && a.id && 'de_quand' in a, `tour ${t}, ${q.id}, ${k} : appui sans origine`);
      }
    }
    assert.ok(tableau(r).includes('ZONE'));
  }
});

essai("le ciel : Vhagar sans lieu → inconnu ; il paraît sur le Donjon → infériorité ; nos dragons arrivent → disputé", () => {
  const a = donjon(du(29)).etats.ciel, b = donjon(du(30)).etats.ciel, c = donjon(du(31)).etats.ciel;
  assert.equal(a.etiquette, 'inconnu');
  assert.ok(a.manque.some((m) => /Vhagar/.test(m) && /ne sait pas où/.test(m)), 'le manque doit nommer le dragon sans lieu');
  assert.equal(b.etiquette, 'inferiorite'); assert.equal(b.chiffres.dragons_ennemis, 1); assert.equal(b.chiffres.nos_dragons, 0);
  assert.ok(b.appuis.some((x) => x.quoi === 'observation' && x.id === 'obs-vhagar'));
  assert.equal(c.etiquette, 'dispute'); assert.ok(c.chiffres.nos_dragons >= 1);
  assert.ok(c.appuis.some((x) => x.quoi === 'force' && /dragon|vol|pos/i.test(`${x.posture}`)));
});

essai('le ciel : tant que des batteries connues couvrent le Donjon, « sous les scorpions » ; quand elles sont tombées, supériorité', () => {
  const a = donjon(du(72)).etats.ciel, b = donjon(du(73)).etats.ciel;
  assert.equal(a.etiquette, 'sous-scorpions'); assert.ok(a.chiffres.batteries_actives >= 1);
  assert.equal(b.etiquette, 'superiorite'); assert.equal(b.chiffres.batteries_actives, 0);
});

essai('les forces : fourchette lue dans les estimations ; un ennemi vu mais pas compté → inconnu, jamais un nombre supposé', () => {
  const a = donjon(du(30)).etats.forces;
  assert.equal(a.etiquette, 'equilibre');
  assert.equal(a.chiffres.nous, 769); assert.equal(a.chiffres.ennemi_bas, 570); assert.equal(a.chiffres.ennemi_haut, 630);
  assert.ok(a.chiffres.ratio_bas <= a.chiffres.ratio_haut);
  const b = donjon(du(40)).etats.forces;
  assert.equal(b.etiquette, 'inconnu'); assert.equal(b.chiffres.ennemi_haut, null);
  assert.ok(b.manque.some((m) => /pas compté|sans plafond/.test(m)));
  const c = donjon(du(44)).etats.forces;
  assert.equal(c.etiquette, 'superiorite'); assert.ok(c.chiffres.ratio_bas >= SEUILS.superiorite);
  // les prisonniers et les désarmés sont vus, pas comptés comme une force
  const mer = du(30).zones.find((z) => z.secteurs.includes('quartier-mer')).etats.forces;
  assert.equal(mer.etiquette, 'sans-ennemi-connu'); assert.ok(mer.chiffres.hors_combat >= 1);
});

essai("les forces : ôter une observation de la vue change l'état — l'outil ne sait que ce que la vue dit", () => {
  const vue = vueDu(30), sans = copie(vue);
  sans.observations = sans.observations.filter((o) => o.secteur !== 'donjon-rouge');
  const r = calcul(sans);
  const z = [...r.zones, r.hors_zone].find((q) => q.secteurs.includes('donjon-rouge'));
  assert.equal(z.etats.forces.etiquette, 'sans-ennemi-connu');
  assert.equal(z.etats.forces.chiffres.ennemi_haut, 0);
  assert.notEqual(z.etats.ciel.etiquette, 'inferiorite');
  const rien = copie(vue); rien.observations = [];
  const v = calcul(rien);
  assert.equal(v.zones.length, 0, 'sans observation, aucune zone de combat : on ne devine aucun ennemi');
  assert.equal(v.hors_zone.etats.forces.etiquette, 'sans-ennemi-connu');
});

essai('les nouvelles : une observation non revue vieillit de tour en tour, et le manque le dit', () => {
  const ages = [38, 39, 40, 41, 42].map((t) => donjon(du(t)).etats.nouvelles.chiffres.ennemi_age_max);
  assert.deepEqual(ages, [0, 60, 120, 240, 360]);
  const e = donjon(du(42)).etats.nouvelles;
  assert.equal(e.etiquette, 'direct');      // nos troupes y sont : on voit la zone, mais pas tout
  assert.ok(e.manque.some((m) => /pas revu depuis 6 h/.test(m)));
  assert.ok(e.appuis.some((x) => x.quoi === 'observation' && x.age_min === 360));
});

essai('les troupes : des pertes font passer le Donjon de « entamées » à « usées »', () => {
  const a = donjon(du(32)).etats.troupes, b = donjon(du(33)).etats.troupes;
  assert.equal(a.etiquette, 'entamees'); assert.equal(b.etiquette, 'usees');
  assert.ok(b.chiffres.pertes_pct > a.chiffres.pertes_pct);
  assert.ok(b.chiffres.hommes < a.chiffres.hommes);
  assert.ok(b.appuis.every((x) => x.quoi === 'force' && 'moral' in x && 'fatigue' in x));
});

essai('le commandement : le souverain se rapproche, puis il est sur place', () => {
  const a = donjon(du(34)).etats.commandement, b = donjon(du(57)).etats.commandement, c = donjon(du(59)).etats.commandement;
  assert.equal(a.etiquette, 'loin'); assert.equal(b.etiquette, 'proche'); assert.equal(c.etiquette, 'a-la-voix');
  assert.ok(a.chiffres.minutes > b.chiffres.minutes && c.chiffres.minutes === 0);
  assert.equal(a.chiffres.cavaliers_libres, null, "la vue d'archive ne compte pas de cavaliers : on ne les invente pas");
  assert.ok(du(34).manque_general.some((m) => /cavaliers/.test(m)));
  // sans lieu connu pour le souverain : inconnu, et on dit ce qui manque
  const vue = copie(vueDu(34)); vue.chefs = {}; for (const f of vue.forces) { delete f.joueur; delete f.cavalier; }
  const d = donjon(calcul(vue)).etats.commandement;
  assert.equal(d.etiquette, 'inconnu'); assert.ok(d.manque.length >= 1);
});

essai('avec des cavaliers (bloc FABRIQUÉ pour l\'essai, ajouté à la vue du tour 40) : rapports qui vieillissent, cavaliers libres ou non', () => {
  const base = vueDu(40);
  const fabrique = (retard, cav) => {
    const v = copie(base);
    for (const f of v.forces) if (f.secteur === 'donjon-rouge') { f.nouvelles_du_tour = v.tour - retard; if (retard) f.nouvelles = `d'après le rapport du capitaine, au tour ${v.tour - retard}`; }
    // ce que la bataille voyait de l'ennemi arrive avec le même rapport : même âge, même source
    v.observations = v.observations.map((o) => (o.secteur === 'donjon-rouge' ? { ...o, source: `rapport du capitaine (tour ${v.tour - retard})`, age_heures: Math.max(o.age_heures || 0, retard) } : o));
    v.cavaliers = { total: 2, libres: 2, en_course: [], en_reconnaissance: false, batailles: [{ id: 'b1', nom: 'Le centre', chef: 'le capitaine', rapport_du_tour: v.tour - retard, cavalier_en_route: true }], ...cav };
    return v;
  };
  const bat = [{ id: 'b1', nom: 'Le centre', membres: base.forces.filter((f) => f.secteur === 'donjon-rouge').map((f) => f.id) }];
  const de = (retard, cav = {}, plus = {}) => donjon(calcul(fabrique(retard, cav), { batailles: bat, ...plus })).etats;
  const e1 = de(1), e3 = de(3), e4 = de(4);
  assert.equal(e1.nouvelles.etiquette, 'rapport-recent'); assert.equal(e1.nouvelles.chiffres.age_min, 60);
  assert.equal(e3.nouvelles.etiquette, 'rapport-vieilli'); assert.equal(e3.nouvelles.chiffres.age_min, 180);
  assert.equal(e4.nouvelles.etiquette, 'perime'); assert.ok(e4.nouvelles.manque.some((m) => /dernier rapport vieux de 4 h/.test(m)));
  assert.ok(de(2, {}, { minutesParTour: 120 }).troupes.manque.some((m) => /vieux de 4 h/.test(m)), 'la durée du tour compte : deux tours de deux heures');
  assert.ok(e3.nouvelles.manque.some((m) => /cavalier est en route/.test(m)));
  assert.ok(e3.troupes.manque.some((m) => /rapport/.test(m)), "l'état des troupes dit qu'il date du rapport");
  assert.equal(e1.commandement.chiffres.cavaliers_libres, 2);
  assert.ok(['proche', 'loin'].includes(e1.commandement.etiquette));
  assert.equal(de(1, { libres: 0 }).commandement.etiquette, 'sans-cavalier');
  assert.equal(de(1, { en_reconnaissance: true }).commandement.etiquette, 'souverain-absent');
});

essai("la lecture d'une estimation : près, loin, habitants, pas de nombre", () => {
  assert.deepEqual(fourchetteDeLEstimation("Garde de maison — environ 300 hommes — Le Donjon Rouge"), { bas: 290, haut: 310, genre: 'de près' });
  const loin = fourchetteDeLEstimation('Levées — peut-être 400 hommes — La plaine');
  assert.equal(loin.genre, 'de loin'); assert.ok(loin.bas < 300 && loin.haut > 600, 'une estimation de loin est large : ± 30 % et un arrondi à 50');
  assert.deepEqual(fourchetteDeLEstimation("Milice urbaine — beaucoup d'hommes, au dire des habitants"), { bas: 400, haut: null, genre: 'habitants' });
  assert.equal(fourchetteDeLEstimation('Milice urbaine — nombre incertain, de nuit'), null);
  assert.equal(fourchetteDeLEstimation('Milice urbaine : perdu de vue'), null);
});

essai('les seuils : nommés, et ceux qui sont inventés sont dits', () => {
  for (const k of SEUILS_INVENTES) assert.ok(k in SEUILS, k);
  assert.ok(SEUILS_INVENTES.includes('superiorite') && SEUILS_INVENTES.includes('nouvelle_recente_min'));
  const r = du(30, { seuils: { superiorite: 1.2 } });
  assert.equal(donjon(r).etats.forces.etiquette, 'superiorite', 'un seuil surchargé change l\'étiquette');
  assert.equal(r.seuils.superiorite, 1.2);
});

essai("la fonction est pure : elle n'ouvre aucun fichier et ne touche pas à ce qu'on lui passe", () => {
  const vue = geler(vueDu(40)), c = geler(copie(carte)), ty = geler(copie(types)), cf = geler(copie(cfg));
  const noms = ['readFileSync', 'readFile', 'openSync', 'open', 'existsSync', 'readdirSync', 'statSync', 'writeFileSync', 'createReadStream'];
  const vrais = Object.fromEntries(noms.map((k) => [k, fs[k]])), appels = [];
  for (const k of noms) fs[k] = (...a) => { appels.push(`${k} ${a[0]}`); return vrais[k](...a); };
  let r1, r2;
  try { r1 = etatsDesZones({ vue, camp: 'noirs', carte: c, types: ty, cfg: cf }); r2 = etatsDesZones({ vue, camp: 'noirs', carte: c, types: ty, cfg: cf }); }
  finally { for (const k of noms) fs[k] = vrais[k]; }
  assert.deepEqual(appels, [], 'aucun accès au disque pendant le calcul');
  assert.deepEqual(r1, r2, 'même entrée, même sortie');
});

essai('la ligne de commande : ne lit que la vue demandée, la carte, les types et la configuration ; refuse la vue de l\'autre camp', () => {
  const temoin = path.join(os.tmpdir(), `etats-zone-essai-${process.pid}`);
  const espion = temoin + '.mjs', journal = temoin + '.txt';
  fs.writeFileSync(espion, `import fs from 'node:fs';\nconst vrai = fs.readFileSync, note = fs.appendFileSync;\nfor (const k of ['readFileSync', 'openSync', 'readdirSync']) { const v = fs[k]; fs[k] = (...a) => { note(${JSON.stringify(journal)}, String(a[0]) + '\\n'); return v(...a); }; }\n`);
  try {
    fs.writeFileSync(journal, '');
    const r = spawnSync(process.execPath, ['--import', pathToFileURL(espion).href, OUTIL, '--archive', ARCHIVE, '--tour', '30', '--camp', 'noirs'], { cwd: PROJET, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /ZONE\s+│ CIEL/); assert.match(r.stdout, /Le Donjon Rouge\s+│ infériorité aérienne/);
    const tout = fs.readFileSync(journal, 'utf8').split('\n').filter(Boolean).map((f) => path.relative(PROJET, /^file:/.test(f) ? fileURLToPath(f) : path.resolve(PROJET, f)).split(path.sep).join('/'));
    // le code que Node charge (l'outil et ce qu'il importe) n'est pas une donnée de la partie : on le compte à part
    const code = [...new Set(tout.filter((f) => /^outils\/[^/]+\.mjs$/.test(f)))].sort(), lus = tout.filter((f) => !code.includes(f));
    assert.deepEqual(code, ['outils/cavaliers.mjs', 'outils/etats-zone-seuils.mjs', 'outils/etats-zone.mjs', 'outils/rapports.mjs', 'outils/zones.mjs'], "le code chargé : l'outil, ses seuils, les zones, les cavaliers (et rapports.mjs, que cavaliers.mjs importe)");
    const permis = [relVue(30), 'donnees/secteurs.json', 'donnees/types-pions.json', 'echelles/ville.json'].map((f) => f.split(path.sep).join('/'));
    assert.deepEqual([...new Set(lus)].sort(), [...permis].sort(), 'fichiers lus par la ligne de commande');
    assert.ok(!lus.some((f) => /verite|vue-verts|(^|\/)mj\/|(^|\/)ia\/|composition/.test(f)));
    const j = spawnSync(process.execPath, [OUTIL, '--archive', ARCHIVE, '--tour', '30', '--camp', 'noirs', '--json'], { cwd: PROJET, encoding: 'utf8' });
    assert.equal(JSON.parse(j.stdout).zones.length, 5);
    // la vue de l'autre camp : refusée sur son nom, avant toute lecture (le fichier n'existe même pas)
    fs.writeFileSync(journal, '');
    const x = spawnSync(process.execPath, ['--import', pathToFileURL(espion).href, OUTIL, '--vue', path.join(os.tmpdir(), 'nulle-part', 'vue-verts.json'), '--camp', 'noirs'], { cwd: PROJET, encoding: 'utf8' });
    assert.equal(x.status, 1); assert.match(x.stderr, /Refusé/);
    assert.deepEqual(fs.readFileSync(journal, 'utf8').split('\n').filter((f) => f && !/outils[\\/][^\\/]+\.mjs$/.test(f)), [], 'refusé sans rien lire');
  } finally { fs.rmSync(espion, { force: true }); fs.rmSync(journal, { force: true }); }
});

console.log(`${n} essais passés.`);
