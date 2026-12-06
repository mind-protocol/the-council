// Ce que chaque camp voit — calculé depuis la vérité, selon le chapitre 13 de regles/livret.md.
//
//   node outils/vues.mjs            recalcule etat/vue-noirs.json et etat/vue-verts.json
//   node outils/vues.mjs --essai    calcule et dit ce qui changerait, sans rien écrire
//
// Le MJ le lance après avoir écrit la vérité du tour. Il n'affiche que des comptes, jamais un secret.
//
// LE MJ GARDE LA MAIN, de trois façons :
//   1. etat/vision.json (MJ seul) — les réglages (portées, délais d'oubli) et la liste « retouches » :
//      forcer qu'un camp voie, voie vaguement ou ne voie pas un pion, jusqu'à un tour donné.
//   2. Dans les vues elles-mêmes — toute observation portant "mj": true lui appartient : le script ne la
//      recalcule pas, ne la vieillit pas, ne l'efface pas. C'est là qu'il écrit ce que disent le réseau,
//      les habitants, les rumeurs, les faux renseignements.
//   3. Dans la vérité — sur un pion : "cache": true (vu seulement au contact), "reconnait": ["secteur", …]
//      sur un dragon ou un réseau (ces secteurs sont fouillés ce tour, toits compris pour un réseau).
//      Un champ de pion dont le nom commence par « _ » n'est jamais recopié dans une vue.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = process.env.WARGAME_RACINE || path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const essai = process.argv.includes('--essai');
const lire = (rel) => JSON.parse(fs.readFileSync(path.join(RACINE, rel), 'utf8'));
const lireOuNul = (rel) => { try { return lire(rel); } catch { return null; } };
const ecrire = (rel, o) => { if (!essai) fs.writeFileSync(path.join(RACINE, rel), JSON.stringify(o, null, 2) + '\n'); };

const REGLAGES = {
  _: "Portées en mètres, délais en heures de jeu. Le MJ peut les changer ; le script les relit à chaque lancement.",
  a_vue_m: 500,                 // une troupe voit ce qui est à découvert à cette distance (un type peut dire mieux : vue_m)
  voisin_m: 1000,               // d'un secteur au secteur voisin, on voit ce qui est à découvert jusqu'à cette distance
  discret_m: 250,               // un pion discret (éclaireurs, barques) n'est repéré qu'à cette distance
  dragon_en_vol_m: 1500,        // un dragon en vol voit ce qui est à découvert dans ce rayon (environ trois secteurs)
  visible_de_loin_m: 3000,      // un dragon en vol ou une escadre se voient de cette distance
  erreur_estimation: 0.3,       // un effectif vu de loin est faux de plus ou moins 30 %
  oubli_position_heures: 6,     // sans nouvelle pendant ce temps, on ne sait plus où est le pion
};

const verite = lire('etat/verite.json');
const partie = lire('partie.json');
const types = lire('donnees/types-pions.json');
const carte = lire('donnees/secteurs.json');
const echelle = lireOuNul('echelles/ville.json') || {};
const tour = partie.echelles.ville.tour;
const phase = partie.echelles.ville.phase;
const dureeTour = echelle.phases?.[phase]?.duree_tour_heures ?? (phase === 'assaut' ? 1 : 12);

const vision = lireOuNul('etat/vision.json') || {};
vision._lisez_moi ??= "MJ SEUL. Réglages et retouches de la vision ; lu et tenu par outils/vues.mjs. « retouches » : [{camp: noirs|verts, pion: id, voir: oui|vague|non, jusqu_au_tour: N (facultatif), raison}]. « facteurs » : l'erreur d'estimation tirée une fois par camp et par pion, pour qu'un effectif vu de loin ne change pas à chaque tour ; ne pas les montrer.";
vision.reglages = { ...REGLAGES, ...(vision.reglages || {}) };
vision.retouches ??= [];
vision.facteurs ??= { noirs: {}, verts: {} };
const R = vision.reglages;

// ------------------------------------------------------------------ la carte
const secteurs = new Map(carte.secteurs.map((s) => [s.id, s]));
const voisins = new Map(carte.secteurs.map((s) => [s.id, new Set()]));
for (const l of carte.liens) { voisins.get(l.de)?.add(l.vers); voisins.get(l.vers)?.add(l.de); }
const familleDe = {};
for (const [f, liste] of Object.entries(types)) if (!f.startsWith('_')) for (const id of Object.keys(liste)) familleDe[id] = f;
const ficheType = (p) => types[familleDe[p.type]]?.[p.type] || {};
const nomType = (p) => ficheType(p).nom || p.type;

function dansContour(x, y, contour) {
  let dedans = false;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [xi, yi] = contour[i], [xj, yj] = contour[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}
/** Distance d'un point au bord d'un contour : un pion posté sur le rempart est à la limite de son secteur. */
function auBord(x, y, contour) {
  let m = Infinity;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [ax, ay] = contour[j], [bx, by] = contour[i];
    const l2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2)) : 0;
    m = Math.min(m, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
  }
  return m;
}
const dansSecteur = (x, y, s) => (s.contour ? dansContour(x, y, s.contour) || auBord(x, y, s.contour) <= 40 : Math.hypot(x - s.centre[0], y - s.centre[1]) <= (s.rayon_m || 0) * 1.5);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Un pion dont la position ne tombe pas dans le secteur que dit la vérité est recalé au centre de ce secteur :
// le MJ peut ainsi déplacer un pion en ne changeant que son « secteur ».
const recales = [];
for (const p of verite.pions) {
  const s = secteurs.get(p.secteur);
  if (!s) continue;
  if (p.x == null || p.y == null || !dansSecteur(p.x, p.y, s)) {
    const h = crypto.createHash('md5').update(p.id).digest();
    const r = s.contour ? 60 : Math.min(200, (s.rayon_m || 100) * 0.4);
    p.x = Math.round(s.centre[0] + ((h[0] / 255) * 2 - 1) * r);
    p.y = Math.round(s.centre[1] + ((h[1] / 255) * 2 - 1) * r);
    recales.push(p.id);
  }
}

// ------------------------------------------------------------- qui voit quoi
const horsJeu = (p) => p.x == null || p.y == null || !p.secteur || /absent|détruit|mort|hors jeu/.test(`${p.posture || ''} ${p.etat || ''}`);
const enVol = (p) => familleDe[p.type] === 'dragons' && /vol/.test(p.posture || '');
/** À découvert : hors les murs, sur un rempart, en batterie, en vol, ou sur l'eau. Sous les toits sinon. */
const aDecouvert = (p) => !secteurs.get(p.secteur)?.dedans || enVol(p) || familleDe[p.type] === 'navires'
  || /rempart|courtine|batterie|barricade|en marche|colonne|assaut|déroute/.test(p.posture || '');
const invisible = (p) => p.a_bord_de || (familleDe[p.type] === 'reseaux' && !p.decouvert);
const jamaisCalcule = (p) => familleDe[p.type] === 'personnes';   // personnes et trésor : le MJ seul dit ce qu'on en sait

/** Rend null, ou { niveau: 'contact' | 'vue', par: pion observateur }. */
function observe(camp, cible) {
  if (horsJeu(cible) || invisible(cible)) return null;
  let meilleur = null;
  for (const o of verite.pions) {
    if (o.camp !== camp || horsJeu(o) || o.a_bord_de || /déroute|rendu/.test(o.etat || '')) continue;
    const fam = familleDe[o.type];
    if (fam === 'personnes' || fam === 'dragons' && /chaîne/.test(o.posture || '')) continue;
    const d = dist(o, cible);
    const fouille = Array.isArray(o.reconnait) && o.reconnait.includes(cible.secteur);
    // Au contact : même secteur, et l'observateur est au sol (un dragon en vol ne compte pas les hommes sous les toits).
    const discret = !!ficheType(cible).discret;
    const portee = ficheType(o).vue_m || R.a_vue_m;
    if (o.secteur === cible.secteur && !enVol(o)) {
      if (!(cible.cache || discret) || d <= (discret ? R.discret_m : R.a_vue_m)) return { niveau: 'contact', par: o };
    }
    if (cible.cache || (discret && d > R.discret_m)) continue;
    let vu = false;
    if (fam === 'reseaux' && fouille) vu = true;                                    // le réseau voit sous les toits
    else if (aDecouvert(cible)) {
      if (d <= portee) vu = true;
      else if (voisins.get(o.secteur)?.has(cible.secteur) && d <= Math.max(portee, R.voisin_m)) vu = true;
      else if (enVol(o) && (d <= R.dragon_en_vol_m || fouille)) vu = true;
      else if ((enVol(cible) || familleDe[cible.type] === 'navires') && d <= R.visible_de_loin_m) vu = true;
    }
    // Des éclaireurs (un type qui a « vue_m ») comptent juste : leur rapport prime sur celui d'une troupe ordinaire.
    if (vu && (!meilleur || (ficheType(o).vue_m && !ficheType(meilleur.par).vue_m))) meilleur = { niveau: 'vue', par: o };
  }
  return meilleur;
}

function facteur(camp, id) {
  const f = (vision.facteurs[camp] ??= {});
  if (f[id] == null) f[id] = Math.round((1 + (crypto.randomInt(0, 2001) / 1000 - 1) * R.erreur_estimation) * 100) / 100;
  return f[id];
}
const arrondi = (n, pas) => Math.max(pas, Math.round(n / pas) * pas);
const texteAge = (h) => (h <= 0 ? "à l'instant" : h < 1.5 ? 'une heure' : h < 24 ? `${Math.round(h)} heures` : h < 48 ? '1 jour' : `${Math.round(h / 24)} jours`);
const genreDe = (p) => ({ dragons: 'dragon', personnes: p.type === 'tresor' ? 'lieu' : 'personne', navires: 'navires', defenses: 'engin' }[familleDe[p.type]] || 'troupe');

function combien(camp, p, niveau, par) {
  const juste = niveau === 'contact' || !!(par && ficheType(par).vue_m);
  const fam = familleDe[p.type];
  if (fam === 'navires') return p.nefs ? `${p.nefs} nefs` : null;
  if (fam === 'defenses') return juste && p.engins ? `${p.engins} engins` : null;
  if (fam !== 'troupes' || !p.effectif) return null;
  if (niveau === 'contact') return `environ ${arrondi(p.effectif, 10)} hommes`;
  return juste ? `environ ${arrondi(p.effectif, 20)} hommes` : `peut-être ${arrondi(p.effectif * facteur(camp, p.id), 50)} hommes`;
}

function observation(camp, p, vu, ancienne) {
  const s = secteurs.get(p.secteur);
  const contact = vu.niveau === 'contact';
  const identifie = contact || familleDe[p.type] === 'dragons' || (ancienne && ancienne.titre === p.nom);
  return {
    id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p), titre: identifie ? p.nom : nomType(p),
    estimation: [nomType(p), combien(camp, p, vu.niveau, vu.par), s?.nom, p.posture].filter(Boolean).join(' — '),
    source: `${contact ? 'au contact' : 'vu par'} : ${vu.par.nom}`,
    age: texteAge(0), age_heures: 0, vu_au_tour: tour,
    certitude: contact ? 'confirmé' : 'probable',
    x: p.x, y: p.y, secteur: p.secteur,
    // le détail au château : seuls les postes que l'arbitre a marqués « vu » passent à l'autre camp, sans leur note
    ...(Array.isArray(p.postes) && p.postes.some((q) => q.vu) ? { postes: p.postes.filter((q) => q.vu).map((q) => ({ lieu: q.lieu, effectif: q.effectif ?? null, ...(q.engage ? { engage: q.engage } : {}) })) } : {}),
    ...(p.engage ? { engage: p.engage } : {}),      // au combat (« melee ») ou au tir (« tir ») : cela se voit
  };
}

function vieillir(o) {
  const age = (o.age_heures || 0) + dureeTour;
  const v = { ...o, age_heures: age, age: texteAge(age) };
  delete v.engage;      // on ne sait plus si une troupe perdue de vue se bat encore
  delete v.postes;      // le détail au château ne vaut qu'à l'instant où on le voit
  if (o.vu_au_tour == null) return v;            // savoir d'avant la bataille : il vieillit, sans plus
  if (v.certitude === 'confirmé') v.certitude = 'probable';
  const sansNouvelle = o.vu_au_tour == null ? null : age;
  if (v.x != null && sansNouvelle != null && sansNouvelle > R.oubli_position_heures) {
    Object.assign(v, { x: null, y: null, secteur: null, certitude: 'rumeur', estimation: `${String(o.estimation).split(' — ')[0]} : perdu de vue` });
  } else if (v.x != null && v.certitude === 'probable' && age > R.oubli_position_heures / 2) v.certitude = 'douteux';
  return v;
}

const force1 = (p) => Object.fromEntries(Object.entries(p).filter(([k]) => !k.startsWith('_') && !['depart', 'connu_des_noirs', 'connu_des_verts', 'camp', 'cache', 'reconnait'].includes(k)));
const retoucheDe = (camp, id) => vision.retouches.find((r) => r.camp === camp && r.pion === id && (r.jusqu_au_tour == null || tour <= r.jusqu_au_tour));

const bilan = {};
for (const camp of ['noirs', 'verts']) {
  const rel = `etat/vue-${camp}.json`;
  const vue = lireOuNul(rel) || { camp, observations: [] };
  const anciennes = new Map((vue.observations || []).map((o) => [o.pion ?? o.id, o]));
  const sorties = [];
  const n = { vus: 0, vieillis: 0, mj: 0, retouches: 0, perdus: 0 };
  const traites = new Set();
  for (const p of verite.pions) {
    if (p.camp === camp) continue;
    traites.add(p.id);
    const ancienne = anciennes.get(p.id);
    if (ancienne?.mj) { sorties.push(ancienne); n.mj++; continue; }          // au MJ : on n'y touche pas
    const r = retoucheDe(camp, p.id);
    if (r) {
      n.retouches++;
      if (r.voir === 'non') continue;
      if (r.voir === 'vague') { sorties.push({ id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p), titre: nomType(p), estimation: `${nomType(p)} : on sait qu'il existe, ni où ni combien`, source: r.source || 'bruits', age: texteAge(0), age_heures: 0, vu_au_tour: tour, certitude: 'rumeur', x: null, y: null, secteur: null }); continue; }
      if (!horsJeu(p)) { sorties.push(observation(camp, p, { niveau: 'contact', par: { nom: r.source || 'rapport sûr' } }, ancienne)); continue; }
    }
    const vu = jamaisCalcule(p) ? null : observe(camp, p);
    if (vu) { sorties.push(observation(camp, p, vu, ancienne)); n.vus++; }
    else if (ancienne) {
      const v = jamaisCalcule(p) ? { ...ancienne, age_heures: (ancienne.age_heures || 0) + dureeTour, age: texteAge((ancienne.age_heures || 0) + dureeTour) } : vieillir(ancienne);
      if (ancienne.x != null && v.x == null) n.perdus++;
      sorties.push(v); n.vieillis++;
    }
  }
  // Les observations qui ne visent aucun pion de la vérité (rumeurs, leurres, lieux) restent : elles sont au MJ.
  for (const [cle, o] of anciennes) if (!traites.has(cle)) { sorties.push(o.mj ? o : { ...o, age_heures: (o.age_heures || 0) + dureeTour, age: texteAge((o.age_heures || 0) + dureeTour) }); n.mj++; }
  vue.camp = camp;
  vue.tour = tour;
  vue._lisez_moi = `Ce que le camp des ${camp === 'noirs' ? 'Noirs' : 'Verts'} voit et sait. forces : les pions du camp, recopiés de la vérité. observations : ce que le camp croit savoir de l'autre (certitude : confirmé | probable | douteux | rumeur ; x, y null = sans lieu). RECALCULÉ à chaque tour par outils/vues.mjs ; une observation portant "mj": true appartient au MJ et n'est jamais recalculée.`;
  vue.forces = verite.pions.filter((p) => p.camp === camp).map(force1);
  vue.observations = sorties;
  ecrire(rel, vue);
  bilan[camp] = n;
}
ecrire('etat/vision.json', vision);
if (recales.length) ecrire('etat/verite.json', verite);

const dire = (c) => `${bilan[c].vus} vus ce tour, ${bilan[c].vieillis} qui vieillissent (${bilan[c].perdus} perdus de vue), ${bilan[c].mj} tenus par le MJ, ${bilan[c].retouches} retouches`;
console.log(`${essai ? 'ESSAI, rien écrit — ' : ''}Vues du tour ${tour} (${phase}, ${dureeTour} h).`);
console.log(`  Noirs : ${dire('noirs')}`);
console.log(`  Verts : ${dire('verts')}`);
if (recales.length) console.log(`  ${recales.length} pion(s) recalé(s) au centre de leur secteur.`);
