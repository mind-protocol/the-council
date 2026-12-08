// Les essais de outils/vol.mjs (le vol de reconnaissance dessiné).   node outils/essais/vol.essai.mjs
//
// La vérité d'essai est un instantané de la partie 1 (archives/partie-1-victoire-amere/, après le tour 21), lu en
// mémoire. Rien n'est lu ni écrit dans etat/, mj/ ou ordres/ du vrai projet.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// « --essai » avant de charger le moteur : ses dés ne s'écrivent alors dans aucun journal (mj/tirages.jsonl)
process.argv.push('--essai');
const { contexte, calculerVol, jouerTirs, vusJusqua, pourLaTable, observationDuVol, reglagesDe, refusDeVoler, relVol, volsDuTour, volsDuCamp, dragonsDuSiege, commandePar, FLOU_HAUT_M, POSTURE_APRES_VOL, FORMAT_VOL } = await import('../vol.mjs');
const os = await import('node:os');
import { courbe, longueur, pointA, altitudes, troncons } from '../../page/vol-route.js';

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const lire = (...p) => JSON.parse(fs.readFileSync(path.join(PROJET, ...p), 'utf8'));
const copie = (x) => JSON.parse(JSON.stringify(x));
const INSTANTANE = ['archives', 'partie-1-victoire-amere', 'instantanes', 'ville', 'apres-tour-21'];
const base = {
  verite: lire(...INSTANTANE, 'etat', 'verite.json'), partie: lire(...INSTANTANE, 'partie.json'),
  types: lire('donnees', 'types-pions.json'), carte: lire('donnees', 'secteurs.json'), echelle: lire('echelles', 'ville.json'),
  terrain: lire('donnees', 'terrain.json').elements,
};
/** Un contexte neuf ; `retouche(verite)` permet de changer la vérité de l'essai. */
const ctxDe = (retouche = null) => { const d = copie(base); if (retouche) retouche(d.verite, d); return contexte(d); };

// La route d'essai : Syrax part de la baie, longe le port et la porte de la Gadoue, passe le Donjon Rouge,
// remonte la ville jusqu'à la porte des Dragons et se pose au camp du nord.
const ROUTE = [[6499, 765], [4300, 500], [3420, 760], [3450, 1500], [3200, 2600], [3150, 3300], [3100, 4900]];
const vol = (ctx, altitudesVoulues, route = ROUTE) => calculerVol(ctx, { camp: 'noirs', dragon: 'syrax', points: route, altitudes: altitudesVoulues });
const distanceMin = (route, p) => Math.min(...courbe(route).map((e) => Math.hypot(e.x - p.x, e.y - p.y)));

const essais = [];
const essai = (nom, f) => essais.push([nom, f]);

essai('la courbe passe par les points posés et n\'est jamais plus courte que la ligne brisée', () => {
  const c = courbe(ROUTE);
  for (const p of ROUTE) assert.ok(Math.min(...c.map((e) => Math.hypot(e.x - p[0], e.y - p[1]))) < 1, `la courbe ne passe pas par ${p}`);
  let brisee = 0;
  for (let i = 1; i < ROUTE.length; i++) brisee += Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1]);
  assert.ok(longueur(c) >= brisee - 1 && longueur(c) < brisee * 1.25, `longueur ${longueur(c)} contre ${brisee} en ligne brisée`);
  for (let i = 1; i < c.length; i++) assert.ok(c[i].s > c[i - 1].s && c[i].s - c[i - 1].s < 60, 'échantillons mal serrés');
  const milieu = pointA(c, longueur(c) / 2);
  assert.ok(Number.isFinite(milieu.x) && Number.isFinite(milieu.cap));
  assert.deepEqual(altitudes(ROUTE, ['haut', 'bas']), ['haut', 'bas', 'bas', 'bas', 'bas', 'bas']);
  assert.equal(troncons(c, altitudes(ROUTE, ['haut', 'bas', 'haut', 'haut', 'haut', 'haut'])).length, 3);
});

essai('la durée vient de la vitesse du dragon (fiche : 110 km/h), en minutes de jeu', () => {
  const ctx = ctxDe(), v = vol(ctx, 'haut');
  assert.equal(v.format, FORMAT_VOL);
  assert.equal(v.reglages.vitesse_kmh, 110);
  assert.ok(Math.abs(v.duree_min - v.longueur_m / (110000 / 60)) < 0.06, `${v.duree_min} min pour ${v.longueur_m} m`);
  assert.equal(v.pose.secteur, 'plaine-nord');
});

essai('haut et bas, sur la même route, ne donnent pas la même chose', () => {
  const ctx = ctxDe(), haut = vol(ctx, 'haut'), bas = vol(ctx, 'bas');
  const qh = new Set(haut.vus.map((v) => v.qualite)), qb = new Set(bas.vus.map((v) => v.qualite));
  assert.deepEqual([...qh], ['grossier'], 'en haut, tout est grossier');
  assert.ok(qb.has('precis') && !qb.has('grossier'), 'en bas, on compte de près et rien n\'est grossier');
  // en haut : le type se reconnaît (son icône), mais ni le nom propre, ni la posture, et le compte est une fourchette ; en bas, de près : le nom, le type, la posture, un compte à 20 près
  const g = haut.vus.find((v) => v.pion === 'v-guet-gadoue').observation, p = vusJusqua(bas).get('v-guet-gadoue').observation;
  assert.equal(g.pion_type, 'manteaux-d-or'); assert.doesNotMatch(g.titre, /Gadoue/); assert.match(g.estimation, /entre \d+ et \d+/); assert.doesNotMatch(g.estimation, /rempart/);
  assert.equal(p.pion_type, 'manteaux-d-or'); assert.match(p.titre, /Gadoue/); assert.match(p.estimation, /environ 2[46]0 hommes/); assert.match(p.estimation, /rempart/);
  // en haut, les scorpions ne tirent pas ; en bas, la batterie de la Gadoue (en batterie, à 150 m de la route) a sa passe
  assert.equal(haut.tirs.filter((t) => t.raison.startsWith('passage')).length, 0);
  assert.ok(bas.tirs.some((t) => t.batterie === 'v-scorpions-gadoue' && t.raison.startsWith('passage')), 'la batterie de la Gadoue devait tirer');
  assert.ok(!bas.tirs.some((t) => t.batterie === 'v-scorpions-dragons'), 'une batterie détruite ne tire pas');
  assert.ok(bas.tirs.every((t) => t.au_plus_pres_m <= 350 && Number.isFinite(t.x) && t.joue === undefined), 'les tirs sont prévus, pas encore joués');
  // les engins ne se comptent que de près
  assert.match(vusJusqua(bas).get('v-scorpions-gadoue').observation.estimation, /\d+ engins/);
  assert.doesNotMatch(haut.vus.find((v) => v.pion === 'v-scorpions-gadoue').observation.estimation, /\d+ engins/);
});

essai('un tronçon bas au milieu d\'un vol haut : seules les batteries de ce tronçon tirent', () => {
  const ctx = ctxDe(), v = vol(ctx, ['haut', 'haut', 'haut', 'bas', 'haut', 'haut']);
  assert.ok(!v.tirs.some((t) => t.batterie === 'v-scorpions-gadoue'), 'la Gadoue est survolée de haut');
  const qualites = new Set(v.vus.map((x) => x.qualite));
  assert.ok(qualites.has('grossier') && (qualites.has('precis') || qualites.has('estime')));
});

essai('se poser à portée d\'une batterie lui donne sa passe, même après un vol haut', () => {
  const ctx = ctxDe(), v = vol(ctx, 'haut', [[6499, 765], [4300, 500], [3500, 800]]);
  const t = v.tirs.find((x) => x.batterie === 'v-scorpions-gadoue');
  assert.ok(t && /se pose/.test(t.raison) && t.minute === v.duree_min);
});

essai('BROUILLARD : rien de ce qui n\'est pas survolé ne sort de l\'outil', () => {
  for (const alt of ['haut', 'bas']) {
    for (const route of [ROUTE, [[6499, 765], [6000, 2500], [5200, 3900]]]) {
      const ctx = ctxDe(), v = vol(ctx, alt, route), texte = JSON.stringify(v);
      const sortis = new Set(v.vus.map((x) => x.pion));
      for (const p of ctx.verite.pions) {
        if (p.id === 'syrax') continue;
        const d = p.x == null ? Infinity : distanceMin(route, p);
        const fam = ctx.familleDe[p.type], loin = fam === 'navires' || (fam === 'dragons' && /vol/.test(p.posture || '')) ? 3000 : 1500;
        if (sortis.has(p.id)) {
          assert.ok(d <= loin + 1, `${p.id} est sorti alors que la route passe à ${Math.round(d)} m (${alt})`);
          assert.ok(!p.cache && fam !== 'personnes' && fam !== 'reseaux', `${p.id} ne devait jamais sortir`);
        } else if (!v.tirs.some((t) => t.batterie === p.id)) {
          // pas vu, pas tireur : ni son identifiant ni son nom ne figurent nulle part dans le résultat
          assert.ok(!texte.includes(`"${p.id}"`) && !texte.includes(`obs-${p.id}"`), `${p.id} figure dans le résultat sans avoir été vu (${alt})`);
          if (p.nom && ctx.verite.pions.filter((q) => q.nom === p.nom).length === 1) assert.ok(!texte.includes(p.nom), `le nom « ${p.nom} » figure dans le résultat sans avoir été vu (${alt})`);
        }
      }
      // rien de l'ennemi sous les toits : dans les murs, seuls sortent les pions dont la posture dit qu'ils sont à découvert
      for (const x of v.vus) {
        const p = ctx.verite.pions.find((q) => q.id === x.pion);
        if (ctx.secteurs.get(p.secteur)?.dedans && ctx.familleDe[p.type] !== 'navires' && ctx.familleDe[p.type] !== 'dragons')
          assert.match(p.posture || '', /rempart|courtine|batterie|barricade|en marche|colonne|assaut|déroute/, `${p.id} est sous les toits (« ${p.posture} »)`);
      }
    }
  }
});

essai('BROUILLARD : la table ne reçoit que ce qui est déjà survolé à la minute montrée', () => {
  const ctx = ctxDe(), v = vol(ctx, 'bas');
  let avant = -1;
  for (const minute of [0, 0.5, 1, 2, 3, v.duree_min]) {
    const t = pourLaTable(v, minute);
    assert.ok(t.vus.every((x) => x.minute <= minute), `à la minute ${minute}, la table reçoit du futur`);
    assert.ok(t.vus.length >= avant, 'ce qui est vu ne disparaît pas'); avant = t.vus.length;
    const texte = JSON.stringify(t);
    for (const x of v.vus) if (x.minute > minute && !v.vus.some((y) => y.pion === x.pion && y.minute <= minute)) assert.ok(!texte.includes(`obs-${x.pion}"`), `${x.pion} est annoncé avant d'être survolé`);
    assert.ok(t.tirs.length === 0 && t.fin === null && !/au_plus_pres|"batterie"/.test(texte), 'aucun tir prévu ne sort : seuls ceux déjà tombés');
  }
  assert.ok(pourLaTable(v, 0).vus.length < pourLaTable(v, v.duree_min).vus.length, 'le vol doit révéler au fil des minutes');
  // de haut, le type du pion n'est jamais envoyé
  assert.ok(pourLaTable(vol(ctx, 'haut'), 99).vus.filter((x) => !x.ami && x.genre !== 'dragon').every((x) => typeof x.pion_type === 'string' && !!x.camp));
});

essai('un vol coupé par l\'arbitre ne garde que ce qui a été vu avant', () => {
  const ctx = ctxDe(), v = vol(ctx, 'bas'), tout = vusJusqua(v).size;
  v.interrompu_a_la_minute = 1.5;
  assert.ok(vusJusqua(v).size < tout && [...vusJusqua(v).values()].every((x) => x.minute <= 1.5));
  assert.ok(pourLaTable(v, 99).vus.every((x) => x.minute <= 1.5));
  assert.equal(pourLaTable(v, 1).interrompu_a_la_minute, null, 'la table n\'apprend la coupure qu\'à sa minute');
  assert.equal(pourLaTable(v, 2).interrompu_a_la_minute, 1.5);
});

essai('TIRS : le moteur les joue dans l’ordre, et le vol s’arrête au tir qui fait rompre, abat ou tue le cavalier', () => {
  const issues = new Set(), fins = new Set();
  for (let i = 0; i < 300; i++) {
    const ctx = ctxDe(), avant = copie(ctx.verite.pions.find((p) => p.id === 'syrax')), v = jouerTirs(ctx, vol(ctx, 'bas')), r = v.resultat;
    assert.deepEqual(ctx.verite.pions.find((p) => p.id === 'syrax'), avant, 'jouer les tirs ne touche pas à la vérité');
    fins.add(r.fin);
    const joues = v.tirs.filter((t) => t.joue);
    joues.forEach((t) => issues.add(t.issue));
    assert.ok(joues.length >= 1 && joues.every((t) => t.des.length >= 1 && t.lignes.length >= 2));
    assert.equal(r.blessures, joues.reduce((s, t) => s + t.blessures, 0));
    assert.equal(r.dragon.blessures, (avant.blessures || 0) + r.blessures);
    assert.deepEqual(v.tirs.map((t) => t.minute), [...v.tirs.map((t) => t.minute)].sort((a, b) => a - b), 'dans l’ordre de la route');
    if (r.fin === 'pose') {
      assert.equal(v.interrompu_a_la_minute, null);
      assert.ok(v.tirs.every((t) => t.joue) && joues.every((t) => ['manque', 'blesse', 'muette'].includes(t.issue)));
      assert.deepEqual([r.ou.x, r.ou.y], [v.pose.x, v.pose.y]);
    } else {
      const dernier = joues[joues.length - 1];
      assert.equal(v.interrompu_a_la_minute, dernier.minute, 'arrêté à la minute du tir');
      assert.ok(v.tirs.slice(v.tirs.indexOf(dernier) + 1).every((t) => t.joue === false), 'aucun tir après l’arrêt');
      assert.ok([...vusJusqua(v).values()].every((x) => x.minute <= dernier.minute), 'rien de vu après l’arrêt');
      assert.ok(pourLaTable(v, 99).vus.every((x) => x.minute <= dernier.minute) && pourLaTable(v, 99).fin.comment === r.fin);
      if (r.fin === 'rompt') assert.deepEqual([r.ou.x, r.ou.y], [v.depart.x, v.depart.y], 'un dragon qui rompt rentre');
      if (r.fin === 'abattu') assert.ok(r.dragon.blessures >= r.dragon.taille);
    }
    // la table : un tir ne lui parvient qu'à sa minute, la fin qu'à la fin
    const t0 = joues[0];
    assert.equal(pourLaTable(v, t0.minute - 0.2).tirs.length, 0);
    assert.equal(pourLaTable(v, t0.minute - 0.2).fin, null);
    assert.equal(pourLaTable(v, t0.minute).tirs[0].nom, t0.nom);
    const encore = jouerTirs(ctx, v);
    assert.equal(encore.resultat, r, 'un vol joué ne se rejoue pas');
  }
  assert.ok(fins.has('pose') && fins.has('rompt'), `sur 300 vols, les deux fins courantes : ${[...fins]}`);
  assert.ok(issues.has('manque') && issues.has('blesse'), `issues vues : ${[...issues]}`);
});

essai('TIRS : nuit ou feu donnent « fumée », la surprise ne vaut que pour la première batterie sans alarme', () => {
  const jour = ctxDe((v) => { v.horloge = { jour: 1, heure: 5 }; v.alarme_au_chateau = false; for (const s of Object.values(v.secteurs)) s.feu = 0; });
  const a = jouerTirs(jour, vol(jour, 'bas')).tirs.filter((t) => t.joue);
  assert.ok(a[0].surprise && a.slice(1).every((t) => !t.surprise) && a.every((t) => !t.fumee));
  const alarme = ctxDe((v) => { v.horloge = { jour: 1, heure: 5 }; v.alarme_au_chateau = true; });
  assert.ok(jouerTirs(alarme, vol(alarme, 'bas')).tirs.filter((t) => t.joue).every((t) => !t.surprise));
  const nuit = ctxDe((v) => { v.horloge = { jour: 1, heure: 20 }; });
  assert.ok(jouerTirs(nuit, vol(nuit, 'bas')).tirs.filter((t) => t.joue).every((t) => t.fumee === 'nuit'));
  const feu = ctxDe((v) => { v.horloge = { jour: 1, heure: 5 }; for (const s of Object.values(v.secteurs)) s.feu = 0; const b = v.pions.find((p) => p.id === 'v-scorpions-gadoue'); v.secteurs[b.secteur].feu = 1; });
  assert.match(jouerTirs(feu, vol(feu, 'bas')).tirs.find((t) => t.batterie === 'v-scorpions-gadoue').fumee, /brûle/);
  const haut = ctxDe(), h = jouerTirs(haut, vol(haut, 'haut'));
  assert.ok(h.tirs.length === 0 && h.resultat.fin === 'pose' && h.resultat.blessures === 0, 'en haut : aucun dé');
});

essai('la nuit, le dragon voit moins loin et ne compte plus de loin', () => {
  const jour = vol(ctxDe(), 'haut'), nuit = vol(ctxDe((v) => { v.horloge = { jour: 2, heure: 20 }; }), 'haut');
  assert.equal(nuit.nuit, true); assert.equal(nuit.reglages.vue_m, 500);
  assert.ok(vusJusqua(nuit).size < vusJusqua(jour).size, `nuit ${vusJusqua(nuit).size}, jour ${vusJusqua(jour).size}`);
  assert.ok(nuit.vus.filter((x) => /hommes|incertain/.test(x.observation.estimation)).every((x) => /incertain, de nuit/.test(x.observation.estimation)));
});

essai('sous bois, caché ou discret : les règles de vues.mjs tiennent', () => {
  const bois = base.terrain.find((e) => e.type === 'foret' && e.id === 'bois-butte');
  const cx = bois.contour.reduce((s, p) => s + p[0], 0) / bois.contour.length, cy = bois.contour.reduce((s, p) => s + p[1], 0) / bois.contour.length;
  const ajout = (v) => v.pions.push(
    { id: 'x-sous-bois', nom: 'Embuscade', type: 'hommes-d-armes', camp: 'verts', secteur: 'plaine-nord', x: Math.round(cx), y: Math.round(cy), effectif: 300, posture: 'en colonne' },
    { id: 'x-cache', nom: 'Cachés', type: 'hommes-d-armes', camp: 'verts', secteur: 'plaine-nord', x: 3000, y: 4000, effectif: 300, posture: 'en colonne', cache: true },
    { id: 'x-discret', nom: 'Rôdeurs', type: 'eclaireurs', camp: 'verts', secteur: 'plaine-nord', x: 3300, y: 4200, effectif: 40, posture: 'en patrouille' },
    { id: 'x-plaine', nom: 'Colonne en plaine', type: 'hommes-d-armes', camp: 'verts', secteur: 'plaine-nord', x: 2800, y: 4300, effectif: 300, posture: 'en colonne' });
  const route = [[6499, 765], [Math.round(cx) + 40, Math.round(cy)], [3300, 4150], [3100, 4900]];
  const ctx = ctxDe(ajout);
  assert.ok(ctx.ficheType({ type: 'eclaireurs' }).discret, 'les éclaireurs devraient être discrets');
  const haut = vol(ctx, 'haut', route), bas = vol(ctx, 'bas', route);
  for (const v of [haut, bas]) { assert.ok(!vusJusqua(v).has('x-sous-bois'), 'vu sous bois'); assert.ok(!vusJusqua(v).has('x-cache'), 'vu alors que caché'); assert.ok(vusJusqua(v).has('x-plaine')); }
  assert.ok(!vusJusqua(haut).has('x-discret'), 'un discret ne se voit pas d\'en haut');
  assert.equal(vusJusqua(bas).get('x-discret')?.qualite, 'precis');
  assert.match(calculerVol(ctx, { camp: 'noirs', dragon: 'syrax', points: [[6499, 765], [Math.round(cx), Math.round(cy)]] }).erreur, /sous bois/);
});

essai('ce qui entre dans la vue du camp : daté de la minute, jamais ses propres troupes', () => {
  const ctx = ctxDe(), v = vol(ctx, 'haut', [[6499, 765], [4300, 500], [3900, 700]]);      // de haut : aucun tir, le vol va au bout
  assert.equal(observationDuVol(v, 'v-guet-gadoue', { tour: ctx.tour }), null, 'UN VOL NON RÉSOLU NE DONNE RIEN À LA VUE');
  jouerTirs(ctx, v);
  const o = observationDuVol(v, 'v-guet-gadoue', { tour: ctx.tour, dureeTourHeures: 1 });
  for (const k of ['id', 'pion', 'genre', 'titre', 'estimation', 'source', 'age', 'age_heures', 'vu_au_tour', 'certitude', 'x', 'y', 'secteur', 'vu_a_la_minute']) assert.ok(k in o, `il manque « ${k} »`);
  assert.equal(o.vu_au_tour, ctx.tour); assert.match(o.source, /minute du vol/); assert.ok(o.age_heures > 0.8 && o.age_heures <= 1);
  assert.equal(observationDuVol(v, 'n-debarq-3', { tour: ctx.tour }), null, 'une troupe amie n\'est pas une observation');
  assert.equal(observationDuVol(v, 'p-aegon', { tour: ctx.tour }), null);
  assert.equal(observationDuVol(v, 'v-guet-gadoue', { tour: ctx.tour + 1, connuAuTour: ctx.tour }), null, 'le vol du tour d’avant ne remplace pas une vue aussi récente');
  assert.ok(observationDuVol([null, v], 'v-guet-gadoue', { tour: ctx.tour + 1, connuAuTour: ctx.tour - 1 }), 'il sert si le camp n’a rien de plus récent ; une liste de vols est acceptée');
  assert.ok(vusJusqua(v).get('n-debarq-3')?.ami, 'le dragon voit aussi les siens');
});

essai('VU DE HAUT : ni le vrai camp ni la place exacte ne sortent', () => {
  const ctx = ctxDe(), v = vol(ctx, 'haut'), t = pourLaTable(v, 99);
  const etrangers = t.vus.filter((x) => !x.ami && x.qualite === 'grossier');
  assert.ok(etrangers.length >= 5);
  for (const x of etrangers) {
    assert.ok(x.x % FLOU_HAUT_M === 0 && x.y % FLOU_HAUT_M === 0, `place exacte envoyée pour ${x.id}`);
    assert.ok(x.camp && x.pion_type, 'de haut, on reconnaît la troupe (icône) ; la place reste floue');
  }
  // dans le fichier aussi, l'observation qui ira dans la vue est floue
  for (const e of v.vus.filter((x) => !x.ami && x.qualite === 'grossier')) assert.ok(e.observation.x % FLOU_HAUT_M === 0 && e.observation.y % FLOU_HAUT_M === 0);
  const vrais = new Map(ctx.verite.pions.map((p) => [p.id, p]));
  assert.ok(v.vus.filter((x) => !x.ami && x.qualite === 'grossier').some((e) => e.x !== vrais.get(e.pion).x || e.y !== vrais.get(e.pion).y), 'au moins une place a été arrondie');
  // de près, la place est la vraie
  const b = vol(ctxDe(), 'bas');
  for (const e of b.vus.filter((x) => x.qualite === 'precis')) assert.deepEqual([e.x, e.y], [vrais.get(e.pion).x, vrais.get(e.pion).y]);
});

essai('la posture après le vol ne dit plus « reconnaissance »', () => {
  assert.ok(!/reconn/i.test(POSTURE_APRES_VOL) && /posé/.test(POSTURE_APRES_VOL));
});

essai('un fichier par dragon : deux vols du même camp ne s\u2019écrasent pas ; la vue ne prend que les vols résolus', () => {
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'vol-essai-'));
  try {
    const ctx = ctxDe(), a = vol(ctx, 'haut'), autre = ctx.verite.pions.find((p) => p.camp === 'noirs' && p.id !== 'syrax' && !refusDeVoler(ctx, p));
    assert.ok(autre, 'il faut un second dragon noir dans la vérité d’essai');
    const b = calculerVol(ctx, { camp: 'noirs', dragon: autre.id, points: [[autre.x, autre.y], [autre.x + 900, autre.y + 400]], altitudes: 'haut' });
    assert.ok(!b.erreur, b.erreur);
    assert.notEqual(relVol(ctx.tour, a.dragon), relVol(ctx.tour, b.dragon));
    for (const v of [a, b]) { const f = path.join(racine, relVol(v.tour, v.dragon)); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v)); }
    assert.deepEqual(volsDuTour(racine, ctx.tour).map((v) => v.dragon).sort(), [a.dragon, b.dragon].sort());
    assert.equal(volsDuCamp(racine, ctx.tour, 'noirs', { jouer: false }).length, 0, 'aucun n’est résolu : rien pour la vue');
    fs.writeFileSync(path.join(racine, relVol(a.tour, a.dragon)), JSON.stringify(jouerTirs(ctx, a)));
    assert.deepEqual(volsDuCamp(racine, ctx.tour, 'noirs', { jouer: false }).map((v) => v.dragon), [a.dragon]);
    assert.equal(volsDuCamp(racine, ctx.tour, 'verts', { jouer: false }).length, 0);
    assert.deepEqual(volsDuCamp(racine, ctx.tour + 1, 'noirs', { jouer: false }).map((v) => v.dragon), [a.dragon], 'à défaut, les vols du tour d’avant');
  } finally { fs.rmSync(racine, { recursive: true, force: true }); }
});

essai('refus : dragon abattu, dragon d\'un autre camp, route trop longue ou hors carte', () => {
  const ctx = ctxDe();
  assert.match(refusDeVoler(ctx, ctx.verite.pions.find((p) => p.id === 'caraxes')), /ne peut pas voler/);
  assert.match(refusDeVoler(ctx, ctx.verite.pions.find((p) => p.id === 'shrykos')), /ne vole pas|ne peut pas voler/);
  assert.match(calculerVol(ctx, { camp: 'verts', dragon: 'syrax', points: ROUTE }).erreur, /camp/);
  assert.match(calculerVol(ctx, { camp: 'noirs', dragon: 'syrax', points: [[6499, 765], [90000, 0]] }).erreur, /sort de la carte/);
  assert.match(calculerVol(ctx, { camp: 'noirs', dragon: 'syrax', points: [[6499, 765]] }).erreur, /au moins deux points/);
  const court = ctxDe(); court.minutesTour = 2;
  assert.equal(reglagesDe(court, court.verite.pions.find((p) => p.id === 'syrax')).duree_max_min, 2);
  assert.match(vol(court, 'haut').erreur, /trop longue/);
  // le premier point est toujours la place du dragon, quoi qu'envoie la page
  assert.deepEqual(vol(ctx, 'haut', [[0, 0], [4300, 500], [3100, 4900]]).ordre.points[0], [6499, 765]);
});

essai('PLUSIEURS DRAGONS : la liste d’un siège (ceux qu’il commande et sa monture, jamais la monture d’un autre souverain)', () => {
  const ctx = ctxDe(), ids = (sg) => dragonsDuSiege(ctx, sg).map((x) => x.pion.id);
  const a = dragonsDuSiege(ctx, 'rhaenyra');
  assert.equal(a[0].pion.id, 'syrax'); assert.ok(a[0].monte, 'la monture d’abord, marquée');
  assert.ok(a.slice(1).every((x) => !x.monte));
  assert.ok(ids('rhaenyra').includes('vermithor') && !ids('rhaenyra').includes('caraxes'), 'la monture de l’autre souverain n’y est pas');
  assert.ok(ids('daemon').includes('caraxes') && !ids('daemon').includes('syrax'));
  assert.ok(!ids('rhaenyra').some((id) => ['dreamfyre', 'vhagar'].includes(id)), 'jamais un dragon de l’autre camp');
  assert.ok(commandePar({}, 's', { joueur: 's' }) && !commandePar({}, 's', { joueur: 't' }) && commandePar({ lieutenants: { t: 's' } }, 's', { joueur: 't' }));
});

essai('PLUSIEURS DRAGONS : deux vols du même siège par l’API ; seul celui de la monture met le souverain en reconnaissance ; un siège ne lit ni ne trace le vol d’un dragon qui n’est pas à lui', async () => {
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'vol-api-essai-'));
  const ecrireJ = (rel, o) => { const f = path.join(racine, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o)); };
  try {
    ecrireJ('etat/verite.json', base.verite); ecrireJ('partie.json', base.partie);
    ecrireJ('donnees/types-pions.json', base.types); ecrireJ('donnees/secteurs.json', base.carte); ecrireJ('echelles/ville.json', { ...base.echelle, vol: { ...(base.echelle.vol || {}), depart: 'a-la-fin' } });
    ecrireJ('donnees/terrain.json', { elements: base.terrain });
    const { creerVolServeur } = await import('../vol-serveur.mjs');
    const { volTrace, dragonsEnVol } = await import('../cavaliers.mjs');
    const S = creerVolServeur({ racine, lirePartie: () => JSON.parse(fs.readFileSync(path.join(racine, 'partie.json'), 'utf8')), tour: () => ({ etape: 'ordres', rendues: {} }), estHumain: () => true });
    const appel = async (methode, siege, dragon = null, corps = null) => {
      const { EventEmitter } = await import('node:events');
      const req = Object.assign(new EventEmitter(), { method: methode }), res = { code: 0, corps: '', writeHead(c) { this.code = c; }, end(s) { this.corps = s; } };
      const url = new URL(`http://x/api/vol?joueur=${siege}${dragon ? '&dragon=' + dragon : ''}`);
      const p = S.traiter(req, res, url);
      setImmediate(() => { if (corps) req.emit('data', JSON.stringify(corps)); req.emit('end'); });
      await p;
      return { code: res.code, ...JSON.parse(res.corps) };
    };
    const ctx = ctxDe(), tour = ctx.tour, route = (id) => { const p = ctx.verite.pions.find((x) => x.id === id); return { points: [[p.x, p.y], [p.x + 900, p.y + 400]], altitudes: ['haut'] }; };
    // sans « dragon » : la monture, comme avant ; avec la liste de tous les dragons du siège
    const g = await appel('GET', 'rhaenyra');
    assert.equal(g.code, 200); assert.equal(g.dragon.id, 'syrax'); assert.equal(g.monte, true);
    assert.ok(g.dragons.some((d) => d.id === 'vermithor' && !d.monte && d.possible));
    // un vol pour un autre dragon : le souverain n'est pas en reconnaissance
    const v1 = await appel('POST', 'rhaenyra', 'vermithor', route('vermithor'));
    assert.equal(v1.code, 200, v1.erreur); assert.equal(v1.dragon.id, 'vermithor'); assert.equal(v1.monte, false); assert.ok(v1.vol);
    assert.equal(volTrace(tour, 'rhaenyra', racine), false, 'un autre dragon qui vole ne met pas le souverain en reconnaissance');
    assert.ok(dragonsEnVol(tour, racine).has('vermithor'));
    // puis la monture : les deux vols coexistent, et cette fois le souverain vole
    const v2 = await appel('POST', 'rhaenyra', null, route('syrax'));
    assert.equal(v2.code, 200, v2.erreur); assert.equal(v2.dragon.id, 'syrax');
    assert.deepEqual(v2.dragons.filter((d) => d.vol).map((d) => d.id).sort(), ['syrax', 'vermithor']);
    assert.ok(fs.existsSync(path.join(racine, relVol(tour, 'syrax'))) && fs.existsSync(path.join(racine, relVol(tour, 'vermithor'))));
    assert.equal(volTrace(tour, 'rhaenyra', racine), true);
    assert.equal(JSON.parse(fs.readFileSync(path.join(racine, relVol(tour, 'syrax')), 'utf8')).monte, true);
    // ce que la table reçoit de chaque vol : la sortie de pourLaTable, rien d'autre
    for (const d of v2.dragons.filter((x) => x.vol)) assert.deepEqual(Object.keys(d.vol).sort(), Object.keys({ ...pourLaTable(JSON.parse(fs.readFileSync(path.join(racine, relVol(tour, d.id)), 'utf8')), 0), parti: 0, minute: 0, fini: 0, secondes_par_minute: 0 }).sort());
    // un siège ne lit ni ne trace le vol d'un dragon qui n'est pas à lui
    assert.equal((await appel('GET', 'daemon', 'syrax')).code, 403, 'la monture d’un autre souverain');
    assert.equal((await appel('POST', 'daemon', 'syrax', route('syrax'))).code, 403);
    assert.equal((await appel('GET', 'rhaenyra', 'dreamfyre')).code, 403, 'un dragon de l’autre camp');
    assert.equal((await appel('DELETE', 'otto', 'vermithor')).code, 403);
    assert.ok(!(await appel('GET', 'daemon')).dragons.some((d) => d.id === 'syrax'));
    // renoncer au vol de la monture : le souverain commande de nouveau, l'autre vol reste
    const r = await appel('DELETE', 'rhaenyra', 'syrax');
    assert.equal(r.code, 200); assert.equal(volTrace(tour, 'rhaenyra', racine), false);
    assert.deepEqual(r.dragons.filter((d) => d.vol).map((d) => d.id), ['vermithor']);
  } finally { fs.rmSync(racine, { recursive: true, force: true }); }
});

let rates = 0;
for (const [nom, f] of essais) {
  try { await f(); console.log(`  ok   ${nom}`); } catch (e) { rates++; console.log(`  RATÉ ${nom}\n       ${String(e.message).split('\n').join('\n       ')}`); }
}
{ const h = vol(ctxDe(), 'haut'), b = vol(ctxDe(), 'bas'), n = (v, q) => [...vusJusqua(v).values()].filter((x) => x.qualite === q).length;
  console.log(`Route d'essai : ${h.longueur_m} m, ${h.duree_min} min. Haut : ${vusJusqua(h).size} pions vus (tous grossiers), ${h.tirs.length} tir(s). Bas : ${vusJusqua(b).size} vus (${n(b, 'precis')} de près, ${n(b, 'estime')} estimés), ${b.tirs.length} tir(s).`); }
console.log(rates ? `${rates} essai(s) raté(s) sur ${essais.length}` : `${essais.length} essais réussis`);
process.exitCode = rates ? 1 : 0;
