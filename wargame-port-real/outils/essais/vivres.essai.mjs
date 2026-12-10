// Les essais des vivres (outils/vivres.mjs).   node outils/essais/vivres.essai.mjs
// Données fabriquées : rien n'est lu ni écrit dans la partie en cours.
import assert from 'node:assert/strict';
import { REGLAGES, initialiser, compteAube, requisitionner, bilan, partGratuite, pourLaVue } from '../vivres.mjs';

const R = { ...REGLAGES, donjon_rations: 1000, train_rations: 500, jours_achetes: 0, quartier_gratuit: 300 };
const carte = { donjon: { dedans: true, nature: 'chateau' }, q1: { dedans: true, nature: 'ville' }, q2: { dedans: true, nature: 'ville' }, champ: { dedans: false, nature: 'campagne' } };
const secteur = (id) => carte[id];
const RR = { ...R, enceinte: 'donjon' };
const monde = () => ({
  secteurs: { donjon: { tenu_par: 'verts' }, q1: { tenu_par: 'noirs', colere: 0 }, q2: { tenu_par: 'noirs', colere: 0 }, champ: {} },
  pions: [
    { id: 'v1', nom: 'Garde', camp: 'verts', effectif: 600, moral: 7, secteur: 'donjon' },
    { id: 'v2', nom: 'Milice', camp: 'verts', effectif: 600, moral: 6, secteur: 'donjon' },
    { id: 'n1', nom: 'Piques', camp: 'noirs', effectif: 500, moral: 7, secteur: 'q1' },
    { id: 'n2', nom: 'Archers', camp: 'noirs', effectif: 400, moral: 7, secteur: 'champ' },
    { id: 'nt', nom: 'Train', camp: 'noirs', type: 'train', effectif: 60, moral: 4, secteur: 'champ' },
  ],
});
const essais = []; const essai = (nom, f) => essais.push([nom, f]);

essai('le premier compte pose la réserve et les rations des trains', () => {
  const v = monde(); assert.equal(initialiser(v, RR), true);
  assert.equal(v.vivres.donjon.rations, 1000); assert.equal(v.pions.find((p) => p.id === 'nt').rations, 500);
  assert.equal(initialiser(v, RR), false);
});
essai('dans l enceinte on ne mange que la réserve : une garnison trop grosse a faim', () => {
  const v = monde(); const r = compteAube(v, { jour: 2, secteur, R: RR });
  assert.equal(v.vivres.donjon.rations, 0);                      // 600 pour la première, les 400 qui restent ne suffisent pas à la seconde
  assert.equal(v.pions.find((p) => p.id === 'v1').faim, undefined);
  assert.equal(v.pions.find((p) => p.id === 'v2').faim, 1); assert.equal(v.pions.find((p) => p.id === 'v2').moral, 5);
  assert.equal(r.par_camp.verts.affames, 1);
});
essai('dehors : la part gratuite des quartiers tenus d abord, puis le train', () => {
  const v = monde(); compteAube(v, { jour: 2, secteur, R: RR });
  assert.equal(v.pions.find((p) => p.id === 'nt').rations, 200);      // 900 bouches − 600 gratuits = 300 pris au train
  assert.equal(v.pions.filter((p) => p.camp === 'noirs' && p.faim).length, 0);
});
essai('la part gratuite revient chaque jour, le train ne revient pas', () => {
  const v = monde(); compteAube(v, { jour: 2, secteur, R: RR }); compteAube(v, { jour: 3, secteur, R: RR });
  assert.equal(v.pions.find((p) => p.id === 'nt').rations, 0);
  assert.equal(v.pions.find((p) => p.id === 'n2').faim, 1);      // 800 rations pour 900 bouches : la troupe hors les murs n'a pas sa part
  compteAube(v, { jour: 4, secteur, R: RR });                    // 600 gratuits, plus de train
  assert.equal(v.pions.find((p) => p.id === 'n1').faim, undefined); assert.equal(v.pions.find((p) => p.id === 'n2').faim, 2);
});
essai('la faim par paliers : moral, puis désertion au troisième jour ; manger remet à zéro', () => {
  const v = monde(); v.pions = v.pions.filter((p) => p.id === 'v2'); v.vivres = { donjon: { secteur: 'donjon', rations: 0 }, magasins: { noirs: 0, verts: 0 }, quartiers: {} };
  for (const j of [2, 3, 4]) compteAube(v, { jour: j, secteur, R: RR });
  const p = v.pions[0]; assert.equal(p.faim, 3); assert.equal(p.moral, 3); assert.equal(p.effectif, 540);
  v.vivres.donjon.rations = 5000; compteAube(v, { jour: 5, secteur, R: RR }); assert.equal(p.faim, undefined);
});
essai('réquisitionner : des rations tout de suite, la colère monte, la part gratuite est entamée, trois fois par jour au plus', () => {
  const v = monde(); initialiser(v, RR);
  const r = requisitionner(v, 'noirs', 'q1', { jour: 2, secteur, R: RR });
  assert.equal(r.ok, true); assert.equal(v.vivres.magasins.noirs, 300); assert.equal(v.secteurs.q1.colere, 1); assert.equal(v.secteurs.q1.contre, 'noirs');
  assert.equal(partGratuite(v, 'q1', RR, secteur), 200);
  requisitionner(v, 'noirs', 'q1', { jour: 2, secteur, R: RR }); requisitionner(v, 'noirs', 'q1', { jour: 2, secteur, R: RR });
  assert.ok(requisitionner(v, 'noirs', 'q1', { jour: 2, secteur, R: RR }).erreur);
  assert.ok(requisitionner(v, 'verts', 'q1', { jour: 2, secteur, R: RR }).erreur, 'on ne réquisitionne pas chez l autre');
  assert.ok(requisitionner(v, 'noirs', 'donjon', { jour: 2, secteur, R: RR }).erreur);
  compteAube(v, { jour: 3, secteur, R: RR }); assert.equal(partGratuite(v, 'q1', RR, secteur), 100);      // il se refait de 100 par jour
});
essai('un quartier embrasé ne donne rien, un quartier brûlé donne la moitié', () => {
  const v = monde(); initialiser(v, RR); v.secteurs.q1.feu = 3; v.secteurs.q2.a_brule = true;
  assert.equal(partGratuite(v, 'q1', RR, secteur), 0); assert.equal(partGratuite(v, 'q2', RR, secteur), 150);
});
essai('un faubourg ou le port donnent la moitié, la campagne rien', () => {
  const c2 = { ...carte, fb: { dedans: false, nature: 'faubourg' }, quai: { dedans: false, nature: 'port' } }, s2 = (id) => c2[id];
  const v = monde(); v.secteurs.fb = { tenu_par: 'noirs', colere: 0 }; v.secteurs.quai = { tenu_par: 'noirs', colere: 0 }; initialiser(v, RR);
  assert.equal(partGratuite(v, 'fb', RR, s2), 150); assert.equal(partGratuite(v, 'quai', RR, s2), 150); assert.equal(partGratuite(v, 'champ', RR, s2), 0);
  assert.equal(bilan(v, 'noirs', RR, s2).part_gratuite_du_jour, 900);
  const r = requisitionner(v, 'noirs', 'fb', { jour: 2, secteur: s2, R: RR });
  assert.equal(r.ok, true); assert.equal(r.rations, 150); assert.equal(v.vivres.magasins.noirs, 150); assert.equal(v.secteurs.fb.colere, 1);
  assert.equal(partGratuite(v, 'fb', RR, s2), 50);
  assert.ok(requisitionner(v, 'noirs', 'champ', { jour: 2, secteur: s2, R: RR }).erreur, 'rien à prendre dans un champ');
  assert.ok(requisitionner(v, 'noirs', 'fb', { jour: 2, secteur: s2, R: { ...RR, faubourg_requisition: 0 } }).erreur, 'réglage à 0 : refusée');
});
essai('la vue d un camp ne dit rien de l autre', () => {
  const v = monde(); initialiser(v, RR);
  const n = pourLaVue(v, 'noirs', RR, secteur), b = bilan(v, 'verts', RR, secteur);
  assert.equal(n.reserve_du_donjon, null); assert.equal(n.besoin_par_jour, 900); assert.equal(b.donjon, 1000);
  assert.ok(!JSON.stringify(n).includes('Garde'));
});
const voisins = (id) => ({ donjon: ['q1'], q1: ['donjon', 'q2'], q2: ['q1'] })[id] || [];
essai('tenir un quartier, c est y être seul : la présence l emporte sur ce que dit la fiche', () => {
  const v = monde(); initialiser(v, RR);
  v.pions.push({ id: 'v3', nom: 'Sortie', camp: 'verts', effectif: 100, moral: 6, secteur: 'q2' });      // q2 est dit aux Noirs, mais seuls des Verts y sont
  assert.equal(bilan(v, 'verts', RR, secteur, voisins).quartiers_tenus, 1); assert.equal(bilan(v, 'noirs', RR, secteur, voisins).quartiers_tenus, 1);
  compteAube(v, { jour: 2, secteur, voisins, R: RR }); v.pions = v.pions.filter((p) => p.id !== 'v3');      // elle repart : le quartier vide lui reste
  assert.equal(bilan(v, 'verts', RR, secteur, voisins).quartiers_tenus, 1);
});
essai('un quartier disputé ne nourrit personne', () => {
  const v = monde(); initialiser(v, RR);
  v.pions.push({ id: 'v3', nom: 'Sortie', camp: 'verts', effectif: 100, moral: 6, secteur: 'q1' });
  assert.equal(bilan(v, 'noirs', RR, secteur, voisins).part_gratuite_du_jour, 300); assert.equal(bilan(v, 'verts', RR, secteur, voisins).part_gratuite_du_jour, 0);      // il ne reste aux Noirs que q2
  assert.ok(requisitionner(v, 'noirs', 'q1', { jour: 2, secteur, R: RR }).erreur);
});
essai('une garnison qui tient un quartier voisin n est pas coupée : elle mange dessus, la réserve en dernier', () => {
  const v = monde(); v.pions = v.pions.filter((p) => p.camp === 'verts'); v.secteurs.q1.tenu_par = 'verts';
  compteAube(v, { jour: 2, secteur, voisins, R: RR });
  assert.equal(v.vivres.donjon.rations, 100);                    // 1200 bouches − 300 du quartier = 900 pris à la réserve
  assert.equal(v.pions.filter((p) => p.faim).length, 0);
  assert.equal(bilan(v, 'verts', RR, secteur, voisins).enceinte_coupee, false);
});
essai('le quartier voisin pris, la garnison est coupée : la réserve seule', () => {
  const v = monde(); initialiser(v, RR);
  assert.equal(bilan(v, 'verts', RR, secteur, voisins).enceinte_coupee, true);      // q1 est aux Noirs
  compteAube(v, { jour: 2, secteur, voisins, R: RR }); assert.equal(v.pions.find((p) => p.id === 'v2').faim, 1);
});
essai('avec la troupe on achète ses vivres : cinq jours par homme sur les trains de l armée du dehors', () => {
  const v = monde(); initialiser(v, { ...RR, jours_achetes: 5 });
  assert.equal(v.pions.find((p) => p.id === 'nt').rations, 4500);      // 900 bouches × 5
  assert.equal(v.vivres.magasins.verts, 0); assert.equal(v.vivres.donjon.rations, 1000);
});

let rates = 0;
for (const [nom, f] of essais) { try { f(); console.log('ok   ' + nom); } catch (e) { rates++; console.log('RATÉ ' + nom + '\n     ' + String(e?.message || e).split('\n')[0]); } }
console.log(`\n${essais.length - rates}/${essais.length} essais passent.`);
process.exit(rates ? 1 : 0);
