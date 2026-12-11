// Le vol de reconnaissance dessiné, côté serveur : la table trace une route, le serveur calcule sur la vérité
// (outils/vol.mjs) et ne rend à la table, minute après minute, que ce que le dragon a déjà survolé.
//
//   import { creerVolServeur } from './outils/vol-serveur.mjs';
//   const volServeur = creerVolServeur({ racine: RACINE, lirePartie, tour: () => etatDuTour(lirePartie(), 'ville'), estHumain });
//   …dans le gestionnaire HTTP :   if (await volServeur.traiter(req, res, url)) return;
//
//   GET    /api/vol?joueur=<siège>[&dragon=<id>]   le dragon demandé (par défaut celui que monte le chef du siège), ce que
//                                     la règle lui permet, son vol du tour ; et « dragons » : TOUS les dragons de ce siège
//                                     (vol.mjs, dragonsDuSiege), chacun avec son vol du tour, filtré par pourLaTable
//   POST   /api/vol?joueur=<siège>[&dragon=<id>]   { points: [[x, y]…], altitudes: ['haut' | 'bas'…], rompre_au_premier_tir?: boolean } — trace (ou retrace) son vol
//   DELETE /api/vol?joueur=<siège>[&dragon=<id>]   renonce à ce vol, tant qu'il n'est pas parti
// Un vol par dragon et par tour. Seul le vol du dragon MONTÉ par le chef du siège (« monte ») le met en reconnaissance
// (outils/cavaliers.mjs, volTrace) ; un autre dragon qui vole ne fait rien d'autre ce tour, et le souverain commande.
// Un dragon qui n'est pas à ce siège : 403, en lecture comme en tracé.
//
// QUAND PART LE VOL. Il est tracé pendant les ordres ; il part quand le tour quitte l'étape « ordres » (toutes les
// feuilles humaines sont rendues). À ce moment le MOTEUR joue les tirs de scorpions (outils/vol.mjs, partir) : le vol
// est entièrement résolu, sans attendre l'arbitre. L'animation va d'une traite, à vitesse fixe : VITESSE_ECRAN_M_S
// mètres de carte par seconde réelle, entre DUREE_MINI_S et DUREE_MAXI_S secondes pour tout le vol.
// Variable d'environnement VOL_DEPART=aussitot : il part dès qu'il est tracé (essais).
// Réglage de la partie « vol.depart »: "aussitot" (echelles/ville.json) : il part dès qu'il est tracé, pendant les ordres ; le
// souverain voit donc ce que son dragon rapporte AVANT d'écrire ses ordres. Un seul vol par tour, qui ne se retrace plus.
//
// SANS LA PAGE. Un vol tracé est résolu par le serveur même si personne ne le regarde : une veille (toutes les
// VEILLE_S secondes) joue les tirs de tout vol du tour dès que l'étape « ordres » est passée.
//
// QUI PEUT VOLER. Seul un siège tenu par un HUMAIN DESSINE un vol : pour un siège joué par l'IA, l'API ne montre aucun
// dragon et refuse tout tracé. L'IA, elle, CHOISIT une route toute faite (donnees/routes-de-vol.json, outils/routes-vol.mjs)
// dans sa feuille : « vols »: [{ dragon, route, altitude, rompre_au_premier_tir? }] ; le serveur la trace pour elle (tracerPourIA) une fois la
// feuille enregistrée. Le vol est ensuite le même que celui d'un humain : mêmes tirs, même entrée dans la vue du camp. Un vol par dragon (un fichier par dragon) : deux sièges ne s'écrasent jamais.
//
// LE BROUILLARD. Le fichier du vol (etat/vols/tour-NN-<dragon>.json) porte tout ce que le dragon verra : il ne sort
// jamais tel quel. Chaque réponse est filtrée par `pourLaTable(vol, minute)` avec la minute du serveur — la page ne
// peut pas demander plus loin que l'instant montré. Un siège ne lit que le vol de son propre dragon.
//
// L'ORDRE DE VOL EST UN ORDRE À PART : il n'est pas dans la feuille, il est ce fichier. `volDuSiege(tour, siège)` rend
// le vol enregistré de ce siège à ce tour (ou null) : il dit si un siège vole ce tour — c'est ce qu'il faut interroger pour appliquer « voler ou commander ».

import fs from 'node:fs';
import path from 'node:path';
import { lireRoutes, trouverRoute, routePour } from './routes-vol.mjs';
import { charger, calculerVol, partir, volsDuTour, pourLaTable, reglagesDe, refusDeVoler, dragonDuSiege, dragonsDuSiege, relVol, FORMAT_VOL } from './vol.mjs';

const VITESSE_ECRAN_M_S = 150;      // le dragon parcourt tant de mètres de carte par seconde réelle
const VEILLE_S = 3;                 // le serveur résout de lui-même un vol tracé, tant de secondes au plus après la fin des ordres
const DUREE_MINI_S = 20, DUREE_MAXI_S = 60;      // tout le vol tient en une minute réelle au plus, vingt secondes au moins

export function creerVolServeur({ racine, lirePartie, tour, estHumain = null }) {
  /** Ce siège est-il tenu par un humain ? La règle du serveur si elle est passée, sinon : tout siège qui n'est pas à l'IA. */
  const humain = (partie, siege) => (estHumain ? !!estHumain(partie, siege) : !(partie.mode === 'ia' && partie.sieges?.[siege]?.tenu_par === 'ia'));
  const abs = (rel) => path.join(racine, ...rel.split('/'));
  const lireOuNul = (rel) => { try { return JSON.parse(fs.readFileSync(abs(rel), 'utf8')); } catch { return null; } };
  const ecrire = (rel, o) => { const f = abs(rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o, null, 2) + '\n'); fs.renameSync(f + '.tmp', f); };
  const repondre = (res, code, corps) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(corps)); };
  const corpsDe = (req) => new Promise((ok, ko) => {
    let s = '';
    req.on('data', (d) => { s += d; if (s.length > 20000) { ko(new Error('Corps trop long.')); req.destroy(); } });
    req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { ko(new Error('JSON illisible.')); } });
    req.on('error', ko);
  });
  const etape = () => { try { return tour(); } catch { return { etape: 'ordres', rendues: {} }; } };
  // Départ immédiat : la variable d'environnement (essais : la route se retrace à volonté) ou le réglage de la partie
  // (echelles/ville.json, « vol.depart »: "aussitot" : le vol part dès qu'il est tracé, UNE fois par tour, et ne se retrace plus).
  const essaiAussitot = () => process.env.VOL_DEPART === 'aussitot';
  const aussitot = () => essaiAussitot() || lireOuNul('echelles/ville.json')?.vol?.depart === 'aussitot';

  /** Le vol de ce siège à ce tour, tel qu'il est enregistré (ARBITRE SEUL), ou null. */
  function volDuSiege(n, siege) {
    const dragon = lirePartie().sieges?.[siege]?.chef?.pion;      // un fichier par dragon : celui que monte le chef du siège
    const vol = dragon ? lireOuNul(relVol(n, dragon)) : null;
    return vol && vol.format === FORMAT_VOL && vol.siege === siege ? vol : null;
  }

  const secondesParMinute = (vol) => Math.min(DUREE_MAXI_S, Math.max(DUREE_MINI_S, vol.longueur_m / VITESSE_ECRAN_M_S)) / Math.max(0.1, vol.duree_min);
  /** La minute du vol que la table a le droit de voir, à l'instant présent. */
  function minuteMontree(vol) {
    if (!vol.lance_le) return 0;
    return Math.max(0, Math.min(vol.duree_min, (Date.now() - Date.parse(vol.lance_le)) / 1000 / secondesParMinute(vol)));
  }
  /** Fait partir le vol s'il est temps. */
  function faireVivre(vol, t) {
    if (vol.lance_le || !(aussitot() || t.etape !== 'ordres')) return vol;
    // le moteur joue les tirs (une seule fois, même si l'arbitre le demande au même instant), puis l'horloge de la table part
    const joue = partir(racine, vol.tour, vol.dragon) || vol;
    joue.lance_le = new Date().toISOString();
    ecrire(relVol(joue.tour, joue.dragon), joue);
    console.log(`  vol de reconnaissance parti : ${joue.dragon_nom}, ${joue.tirs.filter((x) => x.joue).length} tir(s) joué(s), fin « ${joue.resultat?.fin} »`);
    return joue;
  }
  // La veille : sans page ouverte, les vols du tour sont quand même résolus (tirs joués) dès que les ordres sont clos.
  // Elle ne fait pas partir l'horloge de la table : celle-ci démarre quand la page regarde.
  const veille = setInterval(() => {
    try {
      if (!aussitot() && etape().etape === 'ordres') return;
      const n = lirePartie().echelles?.ville?.tour;
      for (const v of volsDuTour(racine, n)) if (!v.resultat) { const j = partir(racine, n, v.dragon); if (j?.resultat) console.log(`  vol de reconnaissance résolu sans la table : ${j.dragon_nom}, fin « ${j.resultat.fin} »`); }
    } catch { /* partie en cours d'installation : on réessaiera */ }
  }, VEILLE_S * 1000);
  veille.unref?.();

  /** Le vol enregistré de ce dragon à ce tour, s'il a été tracé par un siège qui le commande (ARBITRE SEUL), ou null. */
  function volDuDragon(n, dragon, sieges) {
    const vol = lireOuNul(relVol(n, dragon));
    return vol && vol.format === FORMAT_VOL && vol.dragon === dragon && sieges.includes(vol.siege) ? vol : null;
  }
  /** Ce que la table reçoit d'un vol : filtré par pourLaTable à la minute du serveur, rien d'autre. */
  const volPourLaTable = (vol) => {
    const minute = minuteMontree(vol);
    return { ...pourLaTable(vol, minute), parti: !!vol.lance_le, minute: Math.round(minute * 100) / 100, fini: !!vol.lance_le && minute >= Math.min(vol.duree_min, vol.interrompu_a_la_minute ?? Infinity), secondes_par_minute: Math.round(secondesParMinute(vol) * 100) / 100 };
  };

  // `voulu` : l'id du dragon demandé (?dragon=…) ; sans lui, la monture du chef du siège, comme avant.
  function lecture(siege, voulu = null) {
    const partie = lirePartie(), s = partie.sieges?.[siege];
    if (!s) return [400, { erreur: 'Siège inconnu.' }];
    // un siège joué par l'IA ne trace pas de vol : la page n'y montre ni dragon ni bouton
    if (!humain(partie, siege)) return [200, { tour: partie.echelles?.ville?.tour ?? null, siege, camp: s.camp, dragon: null, dragons: [], possible: false, raison: "Ce siège est tenu par l'IA : il ne trace pas de vol.", fige: null, vol: null }];
    const ctx = charger(racine), t = etape(), miens = dragonsDuSiege(ctx, siege);
    // les sièges dont un vol compte pour ce dragon : celui qui l'a tracé doit le commander lui aussi
    const siegesDe = (p) => Object.keys(partie.sieges || {}).filter((sg) => partie.sieges[sg]?.camp === s.camp && dragonsDuSiege(ctx, sg).some((x) => x.pion.id === p.id));
    if (voulu && !miens.some((x) => x.pion.id === voulu)) return [403, { erreur: "Ce dragon n'est pas à vous." }];
    // Au rechargement, retrouver d'abord le dragon dont le vol existe déjà ; sinon la monture
    // est sélectionnée et le joueur ne voit ni la route ni le bilan de son autre dragon.
    const choisi = voulu ? miens.find((x) => x.pion.id === voulu) : miens.find((x) => volDuDragon(ctx.tour, x.pion.id, siegesDe(x.pion))) || miens.find((x) => x.monte) || null;
    const dragon = choisi?.pion || null;
    const fige = (vol) => (t.etape !== 'ordres' ? "Le tour se résout : la route ne se change plus." : t.rendues?.[siege] ? 'Votre feuille est rendue : la route ne se change plus.' : vol?.lance_le && !essaiAussitot() ? 'Le dragon est parti : un seul vol par tour.' : null);
    // chaque dragon à moi : sa place (son camp la connaît), s'il peut voler, et son vol du tour, filtré
    const dragons = miens.map(({ pion: p, monte }) => {
      const v0 = volDuDragon(ctx.tour, p.id, siegesDe(p)), v = v0 ? faireVivre(v0, t) : null, refus = refusDeVoler(ctx, p);
      return { id: p.id, nom: p.nom, x: p.x, y: p.y, posture: p.posture || '', monte, possible: !refus, raison: refus, fige: fige(v), vol: v ? volPourLaTable(v) : null };
    });
    const ici = dragon ? dragons.find((x) => x.id === dragon.id) : null;
    const refus = !dragon ? 'Votre chef ne monte pas de dragon.' : ici.raison;
    return [200, {
      tour: ctx.tour, siege, camp: s.camp, etape: t.etape,
      dragon: dragon ? { id: dragon.id, nom: dragon.nom, x: dragon.x, y: dragon.y, posture: dragon.posture || '' } : null,
      monte: !!choisi?.monte,
      possible: !refus, raison: refus, fige: ici ? ici.fige : fige(null),
      reglages: reglagesDe(ctx, dragon),
      vol: ici?.vol || null,
      dragons,
    }];
  }

  function tracer(siege, corps, voulu = null) {
    const [code, L] = lecture(siege, voulu);
    if (code !== 200) return [code, L];
    if (!L.dragon) return [403, { erreur: L.raison || 'Ce siège ne trace pas de vol.' }];
    if (!L.possible) return [409, { erreur: L.raison }];
    if (L.fige) return [409, { erreur: L.fige }];
    const ctx = charger(racine);
    const vol = calculerVol(ctx, { camp: L.camp, dragon: L.dragon.id, points: corps?.points, altitudes: corps?.altitudes, rompre_au_premier_tir: corps?.rompre_au_premier_tir === true });
    if (vol.erreur) return [400, { erreur: vol.erreur }];
    vol.siege = siege; vol.monte = L.monte; vol.donne_le = new Date().toISOString(); vol.lance_le = null;
    ecrire(relVol(vol.tour, vol.dragon), vol);
    console.log(`  vol de reconnaissance tracé : ${relVol(vol.tour, vol.dragon)} (${vol.dragon_nom}, ${vol.longueur_m} m, ${vol.duree_min} min)`);
    return lecture(siege, voulu);
  }

  function renoncer(siege, voulu = null) {
    const [code, L] = lecture(siege, voulu);
    if (code !== 200) return [code, L];
    if (!L.dragon) return [403, { erreur: L.raison || 'Ce siège ne trace pas de vol.' }];
    if (L.fige) return [409, { erreur: L.fige }];
    if (L.vol) fs.rmSync(abs(relVol(L.tour, L.dragon.id)), { force: true });
    return lecture(siege, voulu);
  }

  /** LA TRIBUNE : les vols du tour et du tour d'avant, avec leur route. Pour l'arbitre seul (il voit déjà tout). */
  function volsPourLaTribune() {
    let tourN = null;
    try { tourN = charger(racine).tour; } catch { return { tour: null, vols: [] }; }
    const vols = [];
    for (const n of [tourN, tourN - 1]) for (const v of volsDuTour(racine, n)) vols.push({
      tour: v.tour, dragon: v.dragon, dragon_nom: v.dragon_nom, camp: v.camp, siege: v.siege || null, route: v.route || null,
      points: v.ordre?.points || [], altitudes: v.ordre?.altitudes || [], rompre_au_premier_tir: v.ordre?.rompre_au_premier_tir === true, longueur_m: v.longueur_m, duree_min: v.duree_min,
      fin: v.resultat?.fin || null, minute: v.resultat?.minute ?? null, vus: (v.vus || []).length, tirs: (v.tirs || []).filter((t) => t.joue).length,
    });
    return { tour: tourN, vols };
  }

  async function traiter(req, res, url) {
    if (decodeURIComponent(url.pathname) === '/api/vols') {
      const qui = (url.searchParams.get('joueur') || '').toLowerCase();
      try {
        if (qui !== 'arbitre') repondre(res, 403, { erreur: "Les vols de tous les camps ne se montrent qu'à l'arbitre." });
        else if (req.method !== 'GET') repondre(res, 405, { erreur: 'Méthode non permise.' });
        else repondre(res, 200, volsPourLaTribune());
      } catch (e) { repondre(res, 500, { erreur: 'Vols : ' + e.message }); }
      return true;
    }
    if (decodeURIComponent(url.pathname) !== '/api/vol') return false;
    const siege = (url.searchParams.get('joueur') || '').toLowerCase(), voulu = url.searchParams.get('dragon') || null;
    try {
      if (req.method === 'GET') repondre(res, ...lecture(siege, voulu));
      else if (req.method === 'POST') repondre(res, ...tracer(siege, await corpsDe(req), voulu));
      else if (req.method === 'DELETE') repondre(res, ...renoncer(siege, voulu));
      else repondre(res, 405, { erreur: 'Méthode non permise.' });
    } catch (e) { repondre(res, 500, { erreur: 'Vol : ' + e.message }); }
    return true;
  }

  /**
   * Les vols qu'un siège tenu par l'IA demande dans sa feuille : [{ dragon (id ou nom), route (id ou nom), altitude }].
   * Chacun est tracé le long d'une route toute faite. Rend une ligne par demande, en clair ; ne lève jamais.
   */
  function tracerPourIA(siege, demandes) {
    const dit = [];
    if (!Array.isArray(demandes) || !demandes.length) return dit;
    let ctx, partie;
    try { partie = lirePartie(); ctx = charger(racine); } catch (e) { return [`vols de ${siege} non tracés : ${e.message}`]; }
    const s = partie.sieges?.[siege];
    if (!s) return [`vols : siège « ${siege} » inconnu`];
    const routes = lireRoutes(racine), miens = dragonsDuSiege(ctx, siege), vus = new Set();
    const net = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '');
    for (const d of demandes.slice(0, 6)) {
      try {
        const m = miens.find((x) => x.pion.id === d?.dragon) || miens.find((x) => net(x.pion.nom) === net(d?.dragon) || net(x.pion.id) === net(d?.dragon));
        if (!m) { dit.push(`vol refusé : « ${d?.dragon} » n'est pas un dragon de ${siege}`); continue; }
        const p = m.pion;
        if (vus.has(p.id)) { dit.push(`vol refusé : ${p.nom} a déjà un vol ce tour`); continue; }
        const route = trouverRoute(routes, d?.route);
        if (!route) { dit.push(`vol refusé : route « ${d?.route} » inconnue (${routes.map((r) => r.id).join(', ')})`); continue; }
        const refus = refusDeVoler(ctx, p);
        if (refus) { dit.push(`vol refusé : ${refus}`); continue; }
        const deja = lireOuNul(relVol(ctx.tour, p.id));
        if (deja?.lance_le || deja?.resultat) { dit.push(`vol refusé : ${p.nom} est déjà parti ce tour`); continue; }
        const vol = calculerVol(ctx, { camp: s.camp, dragon: p.id, ...routePour(route, p, d?.altitude), rompre_au_premier_tir: d?.rompre_au_premier_tir === true });
        if (vol.erreur) { dit.push(`vol refusé (${p.nom}, ${route.id}) : ${vol.erreur}`); continue; }
        vol.siege = siege; vol.monte = m.monte; vol.route = route.id; vol.donne_le = new Date().toISOString(); vol.lance_le = null;
        ecrire(relVol(vol.tour, vol.dragon), vol);
        vus.add(p.id);
        dit.push(`vol de reconnaissance tracé pour l'IA : ${relVol(vol.tour, vol.dragon)} (${p.nom}, route « ${route.id} », ${vol.longueur_m} m, ${vol.duree_min} min)`);
      } catch (e) { dit.push(`vol refusé : ${e.message}`); }
    }
    return dit;
  }

  /** Ce qu'il faut dire à un siège tenu par l'IA pour qu'il demande un vol : ses dragons, les routes. '' s'il n'a pas de dragon. */
  function consigneIA(siege) {
    try {
      const ctx = charger(racine), routes = lireRoutes(racine);
      const miens = dragonsDuSiege(ctx, siege).filter((x) => !refusDeVoler(ctx, x.pion));
      if (!miens.length || !routes.length) return '';
      const NL = String.fromCharCode(10);
      return [
        '', '---', 'LES VOLS DE RECONNAISSANCE.',
        "- Un de tes dragons peut partir en reconnaissance le long d'une route toute faite : il part d'où il est, suit la route, revient se poser d'où il est parti, dans le tour. Ce qu'il a vu entre dans ta vue au tour suivant.",
        '- Pour le demander, ajoute à ta feuille, à côté de tes ordres : `"vols": [ { "dragon": "<identifiant du dragon>", "route": "<identifiant de la route>", "altitude": "bas", "rompre_au_premier_tir": true } ]`. Un vol par dragon et par tour.',
        "- `altitude` : `haut` (hors de portée des scorpions, mais les troupes ne sont que des taches) ou `bas` (on compte et on reconnaît, mais toute batterie à portée tire). L'aller et le retour se font toujours de haut.",
        "- Si tu choisis `rompre_au_premier_tir: true`, le premier tir réel est résolu entièrement, puis ton dragon rentre si son état le permet. Il ne voit rien après ce tir ; une batterie muette ne déclenche pas la rupture.",
        "- Un dragon qui vole en reconnaissance ne fait rien d'autre ce tour : ne lui donne pas d'autre ordre. Si c'est le dragon que tu montes, tu es en l'air avec lui.",
        `- Tes dragons qui peuvent voler : ${miens.map((x) => `${x.pion.nom} (\`${x.pion.id}\`)${x.monte ? ', ta monture' : ''}`).join(' ; ')}.`,
        '- Les routes :',
        ...routes.map((r) => `  - \`${r.id}\` — ${r.nom} : ${r.dit || ''}`),
        '',
      ].join(NL);
    } catch { return ''; }
  }

  return { traiter, volDuSiege, tracerPourIA, consigneIA };
}
