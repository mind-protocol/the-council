// Essais automatiques : des parties entières, attaquant automatique contre défenseur automatique.
// On vérifie à chaque action que la prévision est exactement ce qui s'applique, et que le plateau reste cohérent.
// node essais.mjs [nombre de parties]
import fs from 'node:fs';
import { creerMoteur, hasard } from './regles.mjs';
import { creerIA, ARCHETYPES } from './ia.mjs';

const lire = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
const R = lire('./reglages.json'), m = creerMoteur(lire('./carte.json'), R), ia = creerIA(m);
const N = Number(process.argv[2]) || 200;
let erreurs = 0, combats = 0, actions = 0;
const faute = (g, msg) => { erreurs++; if (erreurs <= 15) console.log(`  ✗ partie ${g} : ${msg}`); };

function coherent(e, g) {
  const sol = new Map(), ciel = new Map();
  for (const u of e.unites) {
    const h = m.par.get(u.hex), t = m.type(u);
    if (u.pv <= 0) faute(g, `${u.id} à ${u.pv}`);
    if (t.vol) { if (ciel.has(u.hex)) faute(g, `deux dragons en ${u.hex}`); ciel.set(u.hex, u); continue; }
    if (t.nef) { if (h.terrain !== 'eau') faute(g, `nef à terre ${u.hex}`); continue; }
    if (u.aBord) { const n = m.unite(e, u.aBord); if (!n || n.hex !== u.hex) faute(g, `${u.id} à bord d'une nef absente`); continue; }
    if (h.terrain === 'eau') faute(g, `${u.id} dans l'eau`);
    if (t.monte && h.terrain === 'rempart') faute(g, `cavalerie sur le rempart ${u.hex}`);
    if (sol.has(u.hex)) faute(g, `deux unités à terre en ${u.hex}`); sol.set(u.hex, u);
  }
}
// enveloppe le moteur : chaque action est prévue, appliquée, puis comparée
const brut = m.executer;
m.executer = (e, id, mode, cible) => {
  const u = m.unite(e, id), prev = mode === 'retrancher' ? null : m.actions(e, u)[mode]?.get(cible);
  const avant = prev && mode !== 'belier' ? { c: { ...m.unite(e, prev.cible) }, u: { ...u } } : null;
  const r = brut(e, id, mode, cible); actions++;
  if (mode === 'attaquer' && r) {
    combats++;
    if (JSON.stringify(r) !== JSON.stringify(prev)) faute(e.graine, 'la prévision a changé entre le calcul et l\'application');
    const c = m.unite(e, prev.cible), u2 = m.unite(e, id);
    if ((c ? c.pv : 0) !== prev.pvCible) faute(e.graine, `cible : ${c ? c.pv : 0} au lieu de ${prev.pvCible}`);
    if ((u2 ? u2.pv : 0) !== avant.u.pv - prev.pertesAtt) faute(e.graine, `attaquant : ${u2 ? u2.pv : 0} au lieu de ${avant.u.pv - prev.pertesAtt}`);
    if (c && prev.recul && c.hex !== prev.recul) faute(e.graine, 'recul ailleurs que prévu');
    if (c && !prev.recul && c.hex !== avant.c.hex) faute(e.graine, 'recul non prévu');
    if (u2 && (u2.hex === avant.c.hex) !== prev.avance) faute(e.graine, `avance ${u2.hex === avant.c.hex} au lieu de ${prev.avance}`);
  }
  if ((mode === 'tirer' || mode === 'bruler') && r) { const c = m.unite(e, prev.cible); if ((c ? c.pv : 0) !== Math.max(0, avant.c.pv - prev.degats)) faute(e.graine, `${mode} : pertes différentes de la prévision`); }
  coherent(e, e.graine);
  return r;
};

const bilan = {};
for (let g = 1; g <= N; g++) {
  const rng = hasard(g), e = m.nouvelEtat(g);
  const arch = ia.placerDefense(e, rng);
  ia.placerAttaque(e, ia.ARMEE_ESSAI, rng);
  if (m.armeeValide('att', ia.ARMEE_ESSAI)) faute(g, m.armeeValide('att', ia.ARMEE_ESSAI));
  if (m.armeeValide('def', ARCHETYPES[arch].unites.map((x) => x[0]))) faute(g, arch + ' : ' + m.armeeValide('def', ARCHETYPES[arch].unites.map((x) => x[0])));
  m.commencer(e); coherent(e, g);
  let garde = 0;
  while (e.phase === 'jeu' && garde++ < 100) { if (e.camp === 'att') ia.jouerAttaque(e); else ia.jouerDefense(e); m.finDeTour(e); coherent(e, g); }
  if (e.phase !== 'fin') faute(g, 'la partie ne finit pas');
  const b = (bilan[arch] ||= { parties: 0, att: 0, tours: 0 }); b.parties++; if (e.vainqueur === 'att') { b.att++; b.tours += e.tour; }
  if (process.argv.includes('--journal') && g === 1) for (const l of e.journal) console.log(`  t${l.tour} ${l.camp} ${l.texte}`);
}
console.log(`${N} parties, ${actions} actions dont ${combats} combats, ${erreurs} écart(s).`);
for (const [a, b] of Object.entries(bilan)) console.log(`  ${ARCHETYPES[a].nom.padEnd(20)} ${b.parties} parties, l'attaquant automatique gagne ${Math.round((100 * b.att) / b.parties)} %` + (b.att ? ` (tour ${(b.tours / b.att).toFixed(1)} en moyenne)` : ''));
process.exit(erreurs ? 1 : 0);
