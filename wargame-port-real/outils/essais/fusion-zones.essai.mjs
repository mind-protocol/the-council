// Les essais de outils/fusion-zones.mjs.   node outils/essais/fusion-zones.essai.mjs
//
// Tout se passe sur une COPIE, dans le dossier temporaire du système : un instantané de la partie 1 (archives/) sert
// de vérité, les zones sont celles que calculerZones en tire, et l'on joue à la main le rôle des arbitres de zone.
// Rien n'est lu ni écrit dans etat/, mj/, ordres/ ou atelier/ du vrai projet.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculerZones, pionsDeLaVerite } from '../zones.mjs';
import { fusionner, fusionnerZones, appliquerZone, empreinte } from '../fusion-zones.mjs';

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const INSTANTANES = path.join(PROJET, 'archives', 'partie-1-victoire-amere', 'instantanes', 'ville');
const OUTIL = path.join(PROJET, 'outils', 'fusion-zones.mjs');
const lire = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const ecrire = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof o === 'string' ? o : JSON.stringify(o, null, 2) + '\n'); };
const copie = (x) => JSON.parse(JSON.stringify(x));
const carte = lire(path.join(PROJET, 'donnees', 'secteurs.json'));

// --- l'instantané : le premier qui donne au moins deux zones avec des troupes de part et d'autre
function choisir() {
  for (const d of fs.readdirSync(INSTANTANES).filter((x) => /^apres-tour-\d+$/.test(x)).sort()) {
    const f = path.join(INSTANTANES, d, 'etat', 'verite.json');
    if (!fs.existsSync(f)) continue;
    const verite = lire(f), r = calculerZones(pionsDeLaVerite(verite), carte, { combats: Object.keys(verite.combats || {}) });
    const pleines = r.zones.filter((z) => z.camps.noirs.pions.length + z.camps.verts.pions.length >= 2);
    if (pleines.length >= 2) return { nom: d, tour: Number(/\d+/.exec(d)[0]), verite, zones: r.zones, calme: r.calme };
  }
  throw new Error('aucun instantané de la partie 1 ne donne deux zones');
}
const base = choisir();
const [ZA, ZB] = base.zones;
const pionsDe = (z) => [...z.camps.noirs.pions, ...z.camps.verts.pions];
const PA = pionsDe(ZA), PB = pionsDe(ZB);
const horsZone = carte.secteurs.map((s) => s.id).find((s) => !base.zones.some((z) => z.secteurs.includes(s)));

// --- une copie du projet par essai : ce que les arbitres de zone ont fait est donné par « jouer(v, zone) »
let numero = 0;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fusion-zones-'));
function monter(jouer = {}, { avant = base.verite, projet = avant } = {}) {
  const racine = path.join(TMP, `essai-${++numero}`), dossier = path.join(racine, 'atelier', 'zones', `tour-${String(base.tour).padStart(2, '0')}`);
  ecrire(path.join(racine, 'partie.json'), { echelles: { ville: { tour: base.tour } } });
  ecrire(path.join(racine, 'etat', 'verite.json'), projet);
  ecrire(path.join(dossier, 'avant', 'etat', 'verite.json'), avant);
  ecrire(path.join(dossier, 'index.json'), { tour: base.tour, zones: base.zones.map((z) => ({ id: z.id, nom: z.nom, dossier: z.id, quartiers: z.secteurs, pions: pionsDe(z) })), calme: base.calme });
  for (const z of base.zones) {
    const v = copie(avant);
    jouer[z.id]?.(v);
    ecrire(path.join(dossier, z.id, 'zone.json'), z);
    ecrire(path.join(dossier, z.id, 'etat', 'verite.json'), v);
    ecrire(path.join(dossier, z.id, 'resultat.md'), `Récit de ${z.id}.\n`);
  }
  return { racine, dossier, verite: () => lire(path.join(racine, 'etat', 'verite.json')), fusion: () => lire(path.join(dossier, 'fusion.json')) };
}
const pion = (v, id) => v.pions.find((p) => p.id === id);
const genres = (r) => r.refus.map((x) => x.genre);

const essais = [];
const essai = (nom, f) => essais.push([nom, f]);

essai('cas simple : deux zones, changements disjoints, tout est appliqué', () => {
  const m = monter({
    [ZA.id]: (v) => { pion(v, PA[0]).effectif = 111; pion(v, PA[0]).posture = 'au contact'; v.secteurs[ZA.secteurs[0]].feu = 3; },
    [ZB.id]: (v) => { pion(v, PB[0]).moral = 2; v.secteurs[ZB.secteurs[0]].colere = 6; },
  });
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, true, r.texte);
  const v = m.verite();
  assert.equal(pion(v, PA[0]).effectif, 111);
  assert.equal(pion(v, PA[0]).posture, 'au contact');
  assert.equal(pion(v, PB[0]).moral, 2);
  assert.equal(v.secteurs[ZA.secteurs[0]].feu, 3);
  assert.equal(v.secteurs[ZB.secteurs[0]].colere, 6);
  // rien d'autre n'a bougé : on défait les quatre changements et l'on retrouve « avant »
  const d = copie(v);
  Object.assign(pion(d, PA[0]), copie(pion(base.verite, PA[0]))); Object.assign(pion(d, PB[0]), copie(pion(base.verite, PB[0])));
  d.secteurs[ZA.secteurs[0]] = base.verite.secteurs[ZA.secteurs[0]]; d.secteurs[ZB.secteurs[0]] = base.verite.secteurs[ZB.secteurs[0]];
  assert.equal(empreinte(d), empreinte(base.verite));
  assert.deepEqual(v.pions.map((p) => p.id), base.verite.pions.map((p) => p.id), "l'ordre des pions est gardé");
  const f = m.fusion();
  assert.equal(f.applique, true);
  assert.deepEqual(f.zones.find((z) => z.id === ZA.id).pions.changes.map((c) => c.pion), [PA[0]]);
  assert.deepEqual(f.zones.find((z) => z.id === ZB.id).secteurs_changes.map((c) => c.quartier), [ZB.secteurs[0]]);
  const recits = fs.readFileSync(path.join(m.dossier, 'resultats.md'), 'utf8');
  assert.ok(recits.includes(`Récit de ${ZA.id}.`) && recits.includes(`Récit de ${ZB.id}.`));
});

essai("aucune zone n'a rien changé : la vérité reste celle d'avant", () => {
  const m = monter();
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, true, r.texte);
  assert.equal(empreinte(m.verite()), empreinte(base.verite));
});

essai('refus : un même pion changé par deux zones', () => {
  const m = monter({ [ZA.id]: (v) => { pion(v, PA[0]).effectif = 10; }, [ZB.id]: (v) => { pion(v, PA[0]).effectif = 20; } });
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, false);
  assert.ok(genres(r).includes('double-ecriture') && genres(r).includes('pion-etranger'), r.texte);
  assert.equal(empreinte(m.verite()), empreinte(base.verite), 'la vérité ne doit pas être touchée');
  assert.equal(m.fusion().applique, false);
  assert.equal(fs.existsSync(path.join(m.dossier, 'resultats.md')), false);
});

essai('refus : un même quartier changé par deux zones', () => {
  const m = monter({ [ZA.id]: (v) => { v.secteurs[ZA.secteurs[0]].feu = 1; }, [ZB.id]: (v) => { v.secteurs[ZA.secteurs[0]].feu = 2; } });
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, false);
  assert.ok(r.refus.some((x) => x.genre === 'double-ecriture' && x.objet === ZA.secteurs[0]), r.texte);
  assert.equal(empreinte(m.verite()), empreinte(base.verite));
});

essai("refus : une zone change un pion qui n'est pas à elle", () => {
  const m = monter({ [ZA.id]: (v) => { pion(v, PB[0]).effectif = 1; } });
  const r = fusionnerZones({ racine: m.racine });
  assert.deepEqual(genres(r), ['pion-etranger'], r.texte);
  assert.equal(r.refus[0].zone, ZA.id);
  assert.equal(r.refus[0].objet, PB[0]);
  assert.equal(empreinte(m.verite()), empreinte(base.verite));
});

essai("refus : une zone change, retire ou ajoute un pion d'un quartier calme", () => {
  const calme = base.verite.pions.find((p) => !base.zones.some((z) => z.secteurs.includes(p.secteur)));
  const m = monter({ [ZA.id]: (v) => { v.pions = v.pions.filter((p) => p.id !== calme.id); v.pions.push({ id: 'x-nouveau', camp: 'noirs', type: 'levees', secteur: horsZone, effectif: 50 }); } });
  const r = fusionnerZones({ racine: m.racine });
  assert.deepEqual(genres(r), ['pion-etranger', 'pion-etranger'], r.texte);
  assert.equal(empreinte(m.verite()), empreinte(base.verite));
});

essai("refus : une zone change un quartier qui n'est pas à elle", () => {
  const m = monter({ [ZA.id]: (v) => { v.secteurs[horsZone].feu = 3; } });
  const r = fusionnerZones({ racine: m.racine });
  assert.deepEqual(genres(r), ['quartier-etranger'], r.texte);
  assert.equal(empreinte(m.verite()), empreinte(base.verite));
});

essai('refus : une clé globale (horloge, tirages, cavaliers) changée par une zone', () => {
  const m = monter({ [ZA.id]: (v) => { v.horloge = { jour: 2, heure: 3 }; v.tirages.vent = 'sud'; }, [ZB.id]: (v) => { v.cavaliers = { noirs: { total: 3, courses: [] } }; } });
  const r = fusionnerZones({ racine: m.racine });
  assert.deepEqual(r.refus.map((x) => `${x.zone}:${x.genre}:${x.objet}`).sort(), [`${ZA.id}:cle-globale:horloge`, `${ZA.id}:cle-globale:tirages`, `${ZB.id}:cle-globale:cavaliers`].sort(), r.texte);
  assert.equal(empreinte(m.verite()), empreinte(base.verite));
});

essai("refus : la vérité du projet n'est plus celle d'« avant »", () => {
  const projet = copie(base.verite);
  projet.pions[0].notes = 'quelqu\'un a écrit entre-temps';
  const m = monter({ [ZA.id]: (v) => { pion(v, PA[0]).effectif = 111; } }, { projet });
  const r = fusionnerZones({ racine: m.racine });
  assert.deepEqual(genres(r), ['verite-changee'], r.texte);
  assert.equal(empreinte(m.verite()), empreinte(projet));
});

essai('refus : une zone sans vérité rendue', () => {
  const m = monter();
  fs.rmSync(path.join(m.dossier, ZB.id, 'etat', 'verite.json'));
  const r = fusionnerZones({ racine: m.racine });
  assert.deepEqual(genres(r), ['illisible'], r.texte);
  // … mais on peut fusionner les autres seulement
  const r2 = fusionnerZones({ racine: m.racine, seulement: base.zones.filter((z) => z.id !== ZB.id).map((z) => z.id) });
  assert.equal(r2.ok, true, r2.texte);
});

essai('--force-zone : la zone forcée passe quand même, et elle seule', () => {
  const jouer = { [ZA.id]: (v) => { pion(v, PB[0]).effectif = 1; v.horloge = { jour: 2, heure: 3 }; }, [ZB.id]: (v) => { pion(v, PB[1] || PB[0]).fatigue = 5; } };
  const m = monter(jouer);
  assert.equal(fusionnerZones({ racine: m.racine }).ok, false);
  if (PB[1]) {
    const r = fusionnerZones({ racine: m.racine, forcer: [ZA.id] });
    assert.equal(r.ok, true, r.texte);
    const v = m.verite();
    assert.equal(pion(v, PB[0]).effectif, 1);
    assert.deepEqual(v.horloge, { jour: 2, heure: 3 });
    assert.equal(pion(v, PB[1]).fatigue, 5);
    assert.ok(r.avertissements.filter((a) => a.startsWith('FORCÉ')).length === 2, r.texte);
    assert.equal(m.fusion().zones.find((z) => z.id === ZA.id).pions.changes[0].force, true);
  }
  // forcer l'autre zone ne lave pas la première
  const m2 = monter(jouer);
  assert.equal(fusionnerZones({ racine: m2.racine, forcer: [ZB.id] }).ok, false);
});

essai('--force-zone : en cas de double écriture, la zone forcée l\'emporte', () => {
  const m = monter({ [ZA.id]: (v) => { pion(v, PB[0]).effectif = 7; }, [ZB.id]: (v) => { pion(v, PB[0]).effectif = 9; } });
  const r = fusionnerZones({ racine: m.racine, forcer: [ZA.id] });
  assert.equal(r.ok, true, r.texte);
  assert.equal(pion(m.verite(), PB[0]).effectif, 7);
});

essai('sortie de zone : acceptée et signalée', () => {
  const m = monter({ [ZA.id]: (v) => { pion(v, PA[0]).secteur = horsZone; }, [ZB.id]: (v) => { pion(v, PB[0]).secteur = ZA.secteurs[0]; } });
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, true, r.texte);
  const v = m.verite();
  assert.equal(pion(v, PA[0]).secteur, horsZone);
  assert.equal(pion(v, PB[0]).secteur, ZA.secteurs[0]);
  assert.deepEqual(r.sorties.map((s) => [s.zone, s.pion, s.vers, s.zone_d_arrivee]), [[ZA.id, PA[0], horsZone, null], [ZB.id, PB[0], ZA.secteurs[0], ZA.id]]);
  assert.equal(m.fusion().sorties.length, 2);
  assert.ok(fs.readFileSync(path.join(m.dossier, 'resultats.md'), 'utf8').includes('Sorties de zone'));
  // un déplacement à l'intérieur de la zone n'est pas une sortie
  if (ZA.secteurs[1]) {
    const m2 = monter({ [ZA.id]: (v) => { pion(v, PA[0]).secteur = ZA.secteurs.find((s) => s !== pion(base.verite, PA[0]).secteur); } });
    assert.equal(fusionnerZones({ racine: m2.racine }).sorties.length, 0);
  }
});

essai('pions ajoutés et retirés par leur zone', () => {
  const m = monter({ [ZA.id]: (v) => { v.pions = v.pions.filter((p) => p.id !== PA[0]); }, [ZB.id]: (v) => { v.pions.push({ id: 'x-fuyards', camp: 'verts', type: 'levees', secteur: ZB.secteurs[0], effectif: 40 }); } });
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, true, r.texte);
  const v = m.verite();
  assert.equal(pion(v, PA[0]), undefined);
  assert.equal(pion(v, 'x-fuyards').effectif, 40);
  assert.equal(v.pions.length, base.verite.pions.length);
});

essai('combats : fusion entrée par entrée (dictionnaire)', () => {
  const avant = copie(base.verite);
  avant.combats = { 'vieille brèche': { crans: 1, attaquant: 'noirs', tour: base.tour - 1 }, 'pont': { crans: 2, attaquant: 'verts', tour: base.tour - 1 } };
  const m = monter({
    [ZA.id]: (v) => { v.combats['rempart A'] = { crans: 1, attaquant: 'noirs', tour: base.tour }; v.combats['vieille brèche'].crans = 2; },
    [ZB.id]: (v) => { v.combats['rue B'] = { crans: 0, attaquant: 'verts', tour: base.tour }; delete v.combats.pont; },
  }, { avant });
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, true, r.texte);
  assert.deepEqual(m.verite().combats, {
    'vieille brèche': { crans: 2, attaquant: 'noirs', tour: base.tour - 1 },
    'rempart A': { crans: 1, attaquant: 'noirs', tour: base.tour },
    'rue B': { crans: 0, attaquant: 'verts', tour: base.tour },
  });
  assert.deepEqual(m.fusion().zones.find((z) => z.id === ZB.id).partagees.combats.map((c) => `${c.entree}:${c.quoi}`).sort(), ['pont:retirée', 'rue B:ajoutée']);
});

essai('combats : la même entrée changée de deux façons est refusée ; de la même façon, acceptée', () => {
  const avant = copie(base.verite);
  avant.combats = { pont: { crans: 1, attaquant: 'verts', tour: base.tour - 1 } };
  const m = monter({ [ZA.id]: (v) => { v.combats.pont.crans = 2; }, [ZB.id]: (v) => { delete v.combats.pont; } }, { avant });
  const r = fusionnerZones({ racine: m.racine });
  assert.deepEqual(genres(r), ['double-ecriture'], r.texte);
  assert.equal(empreinte(m.verite()), empreinte(avant));
  const m2 = monter({ [ZA.id]: (v) => { v.combats.pont.crans = 2; }, [ZB.id]: (v) => { v.combats.pont.crans = 2; } }, { avant });
  assert.equal(fusionnerZones({ racine: m2.racine }).ok, true);
  assert.equal(m2.verite().combats.pont.crans, 2);
});

essai('messagers : fusion entrée par entrée (liste à identifiants)', () => {
  const [m1, m2] = base.verite.messagers;
  const m = monter({
    [ZA.id]: (v) => { v.messagers.find((x) => x.id === m1.id).sort = 'perdu'; },
    [ZB.id]: (v) => { v.messagers.find((x) => x.id === m2.id).note = 'vu en zone B'; v.messagers.push({ id: 'm-essai', camp: 'verts', sort: 'en route' }); },
  });
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, true, r.texte);
  const l = m.verite().messagers;
  assert.equal(l.length, base.verite.messagers.length + 1);
  assert.equal(l[0].sort, 'perdu');
  assert.equal(l[1].note, 'vu en zone B');
  assert.equal(l.at(-1).id, 'm-essai');
});

essai('barricades créées par une zone alors que la clé n\'existait pas', () => {
  const m = monter({ [ZA.id]: (v) => { v.barricades = { 'rue A': { tour: base.tour, par: PA[0] } }; } });
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, true, r.texte);
  assert.deepEqual(m.verite().barricades, { 'rue A': { tour: base.tour, par: PA[0] } });
});

essai("ce que les outils ajoutent d'eux-mêmes en chargeant la vérité n'est pas un changement", () => {
  const avant = copie(base.verite);
  for (const p of avant.pions) { delete p.fatigue; delete p.effectif_depart; }
  const etranger = PB[0], normaliser = (v) => { for (const p of v.pions) { p.fatigue ??= 0; p.effectif_depart ??= p.effectif; } };
  const m = monter({ [ZA.id]: (v) => { normaliser(v); pion(v, PA[0]).fatigue = 4; }, [ZB.id]: () => {} }, { avant });
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, true, r.texte);
  const v = m.verite();
  assert.equal(pion(v, PA[0]).fatigue, 4);
  assert.equal(pion(v, etranger).fatigue, 0);
  // et un état de quartier créé par défaut hors de la zone non plus
  const sansSecteurs = copie(base.verite);
  delete sansSecteurs.secteurs[horsZone];
  const m2 = monter({ [ZA.id]: (v) => { v.secteurs[horsZone] = { feu: 0, colere: 0, contre: null, tenu_par: null }; } }, { avant: sansSecteurs });
  assert.equal(fusionnerZones({ racine: m2.racine }).ok, true);
  assert.deepEqual(m2.verite().secteurs[horsZone], { feu: 0, colere: 0, contre: null, tenu_par: null });
});

essai("l'alarme au château : acceptée d'une zone, ou de deux qui disent la même chose", () => {
  const avant = copie(base.verite);
  delete avant.alarme_au_chateau; delete avant.alarme_au_tour;
  const sonner = (v) => { v.alarme_au_chateau = true; v.alarme_au_tour = base.tour; };
  const m = monter({ [ZA.id]: sonner, [ZB.id]: sonner }, { avant });
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, true, r.texte);
  assert.equal(m.verite().alarme_au_chateau, true);
  assert.equal(m.verite().alarme_au_tour, base.tour);
});

essai("on peut relancer la fusion : elle repart d'« avant » et rend la même vérité", () => {
  const m = monter({ [ZA.id]: (v) => { pion(v, PA[0]).effectif = 111; } });
  assert.equal(fusionnerZones({ racine: m.racine }).ok, true);
  const une = empreinte(m.verite());
  const r = fusionnerZones({ racine: m.racine });
  assert.equal(r.ok, true, r.texte);
  assert.equal(empreinte(m.verite()), une);
  // un refus entre deux ne casse pas la relance
  ecrire(path.join(m.dossier, ZB.id, 'etat', 'verite.json'), { ...copie(base.verite), horloge: { jour: 9, heure: 9 } });
  assert.equal(fusionnerZones({ racine: m.racine }).ok, false);
  assert.equal(empreinte(m.verite()), une);
  ecrire(path.join(m.dossier, ZB.id, 'etat', 'verite.json'), base.verite);
  assert.equal(fusionnerZones({ racine: m.racine }).ok, true);
  // mais une vérité retouchée à la main après la fusion est refusée
  const v = m.verite(); v.pions[0].notes = 'retouche'; ecrire(path.join(m.racine, 'etat', 'verite.json'), v);
  assert.deepEqual(genres(fusionnerZones({ racine: m.racine })), ['verite-changee']);
});

essai("--essai n'écrit rien", () => {
  const m = monter({ [ZA.id]: (v) => { pion(v, PA[0]).effectif = 111; } });
  const r = fusionnerZones({ racine: m.racine, essai: true });
  assert.equal(r.ok, true, r.texte);
  assert.equal(empreinte(m.verite()), empreinte(base.verite));
  assert.equal(fs.existsSync(path.join(m.dossier, 'fusion.json')), false);
  assert.equal(fs.existsSync(path.join(m.dossier, 'resultats.md')), false);
});

essai('en ligne de commande : code 0 si appliqué, 1 et une liste lisible si refusé', () => {
  const m = monter({ [ZA.id]: (v) => { pion(v, PA[0]).effectif = 111; } });
  const ok = spawnSync(process.execPath, [OUTIL, '--racine', m.racine, '--tour', String(base.tour)], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.equal(pion(m.verite(), PA[0]).effectif, 111);
  const m2 = monter({ [ZA.id]: (v) => { pion(v, PB[0]).effectif = 1; } });
  const non = spawnSync(process.execPath, [OUTIL, '--racine', m2.racine], { encoding: 'utf8' });
  assert.equal(non.status, 1, non.stdout + non.stderr);
  assert.match(non.stdout, /FUSION REFUSÉE/);
  assert.match(non.stdout, new RegExp(`--force-zone ${ZA.id}`));
  const force = spawnSync(process.execPath, [OUTIL, '--racine', m2.racine, '--force-zone', ZA.id], { encoding: 'utf8' });
  assert.equal(force.status, 0, force.stdout + force.stderr);
  assert.equal(pion(m2.verite(), PB[0]).effectif, 1);
});

essai('la fonction pure « fusionner » refuse un découpage où un quartier est dans deux zones', () => {
  const r = fusionner(base.verite, [{ id: 'a', secteurs: ['x', 'y'], verite: copie(base.verite) }, { id: 'b', secteurs: ['y'], verite: copie(base.verite) }]);
  assert.deepEqual(r.refus.map((x) => x.genre), ['decoupage']);
});

// ------------------------------------------------------------------ une zone à la fois (appliquerZone)
const autres = base.zones.slice(2).map((z) => z.id);
const jeuSimple = {
  [ZA.id]: (v) => { pion(v, PA[0]).effectif = 111; v.secteurs[ZA.secteurs[0]].feu = 3; },
  [ZB.id]: (v) => { pion(v, PB[0]).moral = 2; v.secteurs[ZB.secteurs[0]].colere = 6; },
};

essai('zone par zone : une zone finie est appliquée sans attendre les autres', () => {
  const m = monter(jeuSimple);
  fs.rmSync(path.join(m.dossier, ZB.id, 'etat', 'verite.json'));   // la zone B n'a encore rien rendu
  const r = appliquerZone({ racine: m.racine, zone: ZA.id });
  assert.equal(r.ok, true, r.texte);
  let v = m.verite();
  assert.equal(pion(v, PA[0]).effectif, 111);
  assert.equal(v.secteurs[ZA.secteurs[0]].feu, 3);
  assert.equal(pion(v, PB[0]).moral, pion(base.verite, PB[0]).moral, 'la zone B est encore comme avant');
  assert.deepEqual(r.restantes, [ZB.id, ...autres]);
  assert.equal(r.complet, false);
  let f = m.fusion();
  assert.deepEqual(Object.keys(f.appliquees), [ZA.id]);
  assert.deepEqual(f.appliquees[ZA.id].cibles.pions, [PA[0]]);
  let recits = fs.readFileSync(path.join(m.dossier, 'resultats.md'), 'utf8');
  assert.ok(recits.includes(`Récit de ${ZA.id}.`) && !recits.includes(`Récit de ${ZB.id}.`) && recits.includes('zone encore en cours'));
  // la zone B finit plus tard
  const vb = copie(base.verite); jeuSimple[ZB.id](vb);
  ecrire(path.join(m.dossier, ZB.id, 'etat', 'verite.json'), vb);
  const r2 = appliquerZone({ racine: m.racine, zone: ZB.id });
  assert.equal(r2.ok, true, r2.texte);
  v = m.verite();
  assert.equal(pion(v, PA[0]).effectif, 111);
  assert.equal(pion(v, PB[0]).moral, 2);
  assert.equal(v.secteurs[ZB.secteurs[0]].colere, 6);
  for (const id of autres) assert.equal(appliquerZone({ racine: m.racine, zone: id }).ok, true);
  f = m.fusion();
  assert.deepEqual(Object.keys(f.appliquees), [ZA.id, ZB.id, ...autres]);
  assert.equal(f.zones.length, base.zones.length);
  recits = fs.readFileSync(path.join(m.dossier, 'resultats.md'), 'utf8');
  assert.ok(recits.includes(`Récit de ${ZA.id}.`) && recits.includes(`Récit de ${ZB.id}.`) && !recits.includes('zone encore en cours'));
  // même vérité que la fusion de toutes les zones d'un coup
  const m2 = monter(jeuSimple);
  assert.equal(fusionnerZones({ racine: m2.racine }).ok, true);
  assert.equal(empreinte(v), empreinte(m2.verite()));
  assert.deepEqual(v.pions.map((p) => p.id), m2.verite().pions.map((p) => p.id));
});

essai('zone par zone : la dernière zone dit que le tour est complet', () => {
  const m = monter(jeuSimple);
  const l = base.zones.map((z) => appliquerZone({ racine: m.racine, zone: z.id }));
  assert.deepEqual(l.map((r) => r.complet), base.zones.map((_, i) => i === base.zones.length - 1));
});

essai('zone par zone : une zone ne s\'applique pas deux fois', () => {
  const m = monter(jeuSimple);
  assert.equal(appliquerZone({ racine: m.racine, zone: ZA.id }).ok, true);
  const une = empreinte(m.verite());
  const r = appliquerZone({ racine: m.racine, zone: ZA.id });
  assert.deepEqual(genres(r), ['deja-appliquee'], r.texte);
  assert.equal(empreinte(m.verite()), une);
  const f = m.fusion();
  assert.deepEqual(Object.keys(f.appliquees), [ZA.id], 'le registre est gardé après un refus');
  assert.equal(f.dernier_refus.refus[0].genre, 'deja-appliquee');
  // et l'on peut continuer
  assert.equal(appliquerZone({ racine: m.racine, zone: ZB.id }).ok, true);
  assert.equal(m.fusion().dernier_refus, undefined);
});

essai('zone par zone : ce qui a bougé AILLEURS dans la vérité du projet ne gêne pas, et reste', () => {
  const m = monter(jeuSimple);
  const calme = base.verite.pions.find((p) => !base.zones.some((z) => z.secteurs.includes(p.secteur)));
  const v = m.verite();
  pion(v, calme.id).notes = 'retouché par l\'arbitre principal'; v.secteurs[horsZone].feu = 2; v.horloge = { jour: 1, heure: 4 };
  ecrire(path.join(m.racine, 'etat', 'verite.json'), v);
  const r = appliquerZone({ racine: m.racine, zone: ZA.id });
  assert.equal(r.ok, true, r.texte);
  const w = m.verite();
  assert.equal(pion(w, PA[0]).effectif, 111);
  assert.equal(pion(w, calme.id).notes, 'retouché par l\'arbitre principal');
  assert.equal(w.secteurs[horsZone].feu, 2);
  assert.deepEqual(w.horloge, { jour: 1, heure: 4 });
});

essai('zone par zone, refus : un pion ou un quartier DE LA ZONE a changé dans le projet entre-temps', () => {
  const m = monter(jeuSimple);
  const v = m.verite();
  pion(v, PA[1] || PA[0]).effectif = 5;   // même un pion de la zone que l'arbitre de zone n'a pas touché
  ecrire(path.join(m.racine, 'etat', 'verite.json'), v);
  const r = appliquerZone({ racine: m.racine, zone: ZA.id });
  assert.deepEqual(r.refus.map((x) => `${x.genre}:${x.objet}`), [`verite-changee:${PA[1] || PA[0]}`], r.texte);
  assert.equal(empreinte(m.verite()), empreinte(v));
  const m2 = monter(jeuSimple);
  const v2 = m2.verite(); v2.secteurs[ZA.secteurs.at(-1)].colere = 5;
  ecrire(path.join(m2.racine, 'etat', 'verite.json'), v2);
  assert.deepEqual(genres(appliquerZone({ racine: m2.racine, zone: ZA.id })), ['verite-changee']);
  // l'autre zone, elle, passe
  assert.equal(appliquerZone({ racine: m2.racine, zone: ZB.id }).ok, true);
});

essai('zone par zone, refus : conflit avec une zone déjà fusionnée (pion)', () => {
  const m = monter({ [ZA.id]: (v) => { pion(v, PB[0]).effectif = 7; }, [ZB.id]: (v) => { pion(v, PB[0]).effectif = 9; } });
  assert.deepEqual(genres(appliquerZone({ racine: m.racine, zone: ZA.id })), ['pion-etranger']);
  const r = appliquerZone({ racine: m.racine, zone: ZA.id, forcer: true });   // forcée après examen
  assert.equal(r.ok, true, r.texte);
  assert.equal(pion(m.verite(), PB[0]).effectif, 7);
  const r2 = appliquerZone({ racine: m.racine, zone: ZB.id });
  assert.deepEqual(r2.refus.map((x) => `${x.genre}:${x.objet}`), [`conflit-zone-appliquee:${PB[0]}`], r2.texte);
  assert.match(r2.refus[0].texte, new RegExp(`zone ${ZA.id}, fusionnée plus tôt`));
  assert.equal(pion(m.verite(), PB[0]).effectif, 7);
  // forcée à son tour, la zone B l'emporte
  const r3 = appliquerZone({ racine: m.racine, zone: ZB.id, forcer: true });
  assert.equal(r3.ok, true, r3.texte);
  assert.equal(pion(m.verite(), PB[0]).effectif, 9);
});

essai('zone par zone : combats fusionnés entrée par entrée, et conflit sur la même entrée', () => {
  const avant = copie(base.verite);
  avant.combats = { pont: { crans: 1, attaquant: 'verts', tour: base.tour - 1 }, gue: { crans: 1, attaquant: 'noirs', tour: base.tour - 1 } };
  const m = monter({
    [ZA.id]: (v) => { v.combats['rempart A'] = { crans: 1, attaquant: 'noirs', tour: base.tour }; v.combats.pont.crans = 2; },
    [ZB.id]: (v) => { v.combats['rue B'] = { crans: 0, attaquant: 'verts', tour: base.tour }; delete v.combats.gue; },
  }, { avant });
  assert.equal(appliquerZone({ racine: m.racine, zone: ZB.id }).ok, true);
  assert.deepEqual(Object.keys(m.verite().combats).sort(), ['pont', 'rue B']);
  assert.equal(appliquerZone({ racine: m.racine, zone: ZA.id }).ok, true);
  assert.deepEqual(m.verite().combats, { pont: { crans: 2, attaquant: 'verts', tour: base.tour - 1 }, 'rue B': { crans: 0, attaquant: 'verts', tour: base.tour }, 'rempart A': { crans: 1, attaquant: 'noirs', tour: base.tour } });
  const m2 = monter({ [ZA.id]: (v) => { v.combats.pont.crans = 2; }, [ZB.id]: (v) => { delete v.combats.pont; } }, { avant });
  assert.equal(appliquerZone({ racine: m2.racine, zone: ZA.id }).ok, true);
  const r = appliquerZone({ racine: m2.racine, zone: ZB.id });
  assert.deepEqual(r.refus.map((x) => `${x.genre}:${x.objet}`), ['conflit-zone-appliquee:pont'], r.texte);
  assert.equal(m2.verite().combats.pont.crans, 2);
});

essai('zone par zone : sortie de zone signalée, avec la zone où le pion entre', () => {
  const m = monter({ [ZB.id]: (v) => { pion(v, PB[0]).secteur = ZA.secteurs[0]; } });
  const r = appliquerZone({ racine: m.racine, zone: ZB.id });
  assert.equal(r.ok, true, r.texte);
  assert.deepEqual(r.sorties.map((s) => [s.pion, s.vers, s.zone_d_arrivee]), [[PB[0], ZA.secteurs[0], ZA.id]]);
  assert.equal(pion(m.verite(), PB[0]).secteur, ZA.secteurs[0]);
  // la zone A, où il est entré, peut encore être fusionnée : il n'était pas à elle au début
  assert.equal(appliquerZone({ racine: m.racine, zone: ZA.id }).ok, true);
  assert.equal(m.fusion().sorties.length, 1);
  assert.ok(fs.readFileSync(path.join(m.dossier, 'resultats.md'), 'utf8').includes('Sorties de zone'));
});

essai("zone par zone : ce que les outils ajoutent d'eux-mêmes ne fait pas un conflit entre zones", () => {
  const avant = copie(base.verite);
  for (const p of avant.pions) { delete p.fatigue; delete p.effectif_depart; }
  const normaliser = (v) => { for (const p of v.pions) { p.fatigue ??= 0; p.effectif_depart ??= p.effectif; } };
  const m = monter({ [ZA.id]: (v) => { normaliser(v); pion(v, PA[0]).fatigue = 4; }, [ZB.id]: (v) => { normaliser(v); pion(v, PB[0]).moral = 1; } }, { avant });
  assert.equal(appliquerZone({ racine: m.racine, zone: ZA.id }).ok, true);
  assert.equal(pion(m.verite(), PB[0]).fatigue, 0, 'repris sans propriétaire');
  const r = appliquerZone({ racine: m.racine, zone: ZB.id });
  assert.equal(r.ok, true, r.texte);
  assert.equal(pion(m.verite(), PB[0]).moral, 1);
  assert.equal(pion(m.verite(), PA[0]).fatigue, 4);
});

essai("zone par zone : l'alarme sonnée par deux zones l'une après l'autre", () => {
  const avant = copie(base.verite);
  delete avant.alarme_au_chateau; delete avant.alarme_au_tour;
  const sonner = (v) => { v.alarme_au_chateau = true; v.alarme_au_tour = base.tour; };
  const m = monter({ [ZA.id]: sonner, [ZB.id]: sonner }, { avant });
  assert.equal(appliquerZone({ racine: m.racine, zone: ZA.id }).ok, true);
  assert.equal(m.verite().alarme_au_chateau, true);
  assert.equal(appliquerZone({ racine: m.racine, zone: ZB.id }).ok, true);
});

essai('zone par zone puis toutes d\'un coup : même vérité ; --seulement ne peut pas écarter une zone déjà fusionnée', () => {
  const m = monter(jeuSimple);
  assert.equal(appliquerZone({ racine: m.racine, zone: ZA.id }).ok, true);
  const r = fusionnerZones({ racine: m.racine, seulement: [ZB.id] });
  assert.deepEqual(genres(r), ['deja-appliquee'], r.texte);
  assert.equal(pion(m.verite(), PA[0]).effectif, 111);
  const r2 = fusionnerZones({ racine: m.racine });
  assert.equal(r2.ok, true, r2.texte);
  assert.equal(pion(m.verite(), PB[0]).moral, 2);
  assert.deepEqual(Object.keys(m.fusion().appliquees), base.zones.map((z) => z.id));
  assert.deepEqual(genres(appliquerZone({ racine: m.racine, zone: ZB.id })), ['deja-appliquee']);
});

essai('zone par zone : écriture atomique (ni fichier temporaire ni verrou laissés), --essai n\'écrit rien, zone inconnue refusée', () => {
  const m = monter(jeuSimple);
  const r0 = appliquerZone({ racine: m.racine, zone: ZA.id, essai: true });
  assert.equal(r0.ok, true, r0.texte);
  assert.equal(empreinte(m.verite()), empreinte(base.verite));
  assert.equal(fs.existsSync(path.join(m.dossier, 'fusion.json')), false);
  assert.deepEqual(genres(appliquerZone({ racine: m.racine, zone: 'zone-qui-n-existe-pas', essai: true })), ['zone-inconnue']);
  assert.equal(appliquerZone({ racine: m.racine, zone: ZA.id }).ok, true);
  const traine = (d) => fs.readdirSync(d).filter((f) => /\.tmp$|verrou/.test(f));
  assert.deepEqual([...traine(path.join(m.racine, 'etat')), ...traine(m.dossier), ...traine(path.dirname(m.dossier))], []);
  JSON.parse(fs.readFileSync(path.join(m.racine, 'etat', 'verite.json'), 'utf8'));
});

essai('zone par zone : un verrou tenu par une autre fusion fait attendre, un verrou périmé est repris', () => {
  const m = monter(jeuSimple), v = path.join(path.dirname(m.dossier), 'fusion.verrou');
  fs.writeFileSync(v, '');
  const vieux = new Date(Date.now() - 60000);
  fs.utimesSync(v, vieux, vieux);
  assert.equal(appliquerZone({ racine: m.racine, zone: ZA.id }).ok, true);
  assert.equal(fs.existsSync(v), false);
});

essai('zone par zone, en ligne de commande : --zone, codes 0 et 1, --force-zone', () => {
  const m = monter({ [ZA.id]: (v) => { pion(v, PA[0]).effectif = 111; }, [ZB.id]: (v) => { pion(v, PA[1] || PA[0]).effectif = 1; } });
  const lancer = (...a) => spawnSync(process.execPath, [OUTIL, '--racine', m.racine, ...a], { encoding: 'utf8' });
  const ok = lancer('--zone', ZA.id);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /encore en cours/);
  assert.equal(pion(m.verite(), PA[0]).effectif, 111);
  const deux = lancer('--zone', ZA.id);
  assert.equal(deux.status, 1);
  assert.match(deux.stdout, /déjà fusionnée/);
  const non = lancer('--zone', ZB.id);
  assert.equal(non.status, 1, non.stdout + non.stderr);
  assert.match(non.stdout, new RegExp(`--zone ${ZB.id} --force-zone ${ZB.id}`));
  if (PA[1]) {
    const force = lancer('--zone', ZB.id, '--force-zone', ZB.id);
    assert.equal(force.status, 0, force.stdout + force.stderr);
    assert.equal(pion(m.verite(), PA[1]).effectif, 1);
  }
});

// --- lancer
let rates = 0;
console.log(`Instantané : ${base.nom} — zones ${base.zones.map((z) => `${z.id} (${pionsDe(z).length} pions)`).join(', ')} ; copies sous ${TMP}`);
for (const [nom, f] of essais) {
  try { f(); console.log(`  ok   ${nom}`); } catch (e) { rates++; console.log(`  RATÉ ${nom}\n       ${String(e.message).split('\n').join('\n       ')}`); }
}
if (!process.argv.includes('--garder')) fs.rmSync(TMP, { recursive: true, force: true });
console.log(rates ? `${rates} essai(s) raté(s) sur ${essais.length}` : `${essais.length} essais réussis`);
process.exitCode = rates ? 1 : 0;
