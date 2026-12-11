// Table de jeu : pions, gestes, feuille d'ordres, fil du MJ. Vaut pour toute « échelle »
// (la ville, le théâtre) : tout ce qui change d'une carte à l'autre vient de echelles/<id>.json.
// Rien n'est résolu ici : la page aide à rédiger, le serveur écrit sur disque.

import { Carte, svg } from './carte.js';
import { Reseau, ReseauLiaisons } from './trajets.js';
import { TerrainChemin, profilDe } from './terrain-chemin.js';
import { creerRattacheur, texteLieu, dureeEnTexte, normaliserSecteur } from './geo.js';
import { traduire, rendreHtml } from './etats.js';
import { poserChateau, pointLieu } from './chateau.js';
import { poserFeux } from './feu.js';
import { creerPrevision } from './prevision.js';
import { FORMATIONS, rangerBatailles, faceVers } from './formation.js';
import { chargerTours, tourProche, poserTours, nomTour, accrocheMur, surLeRempart } from './tours-rempart.js';
import { creerMessagesPage } from './messages.js';
import { creerRapportsPage } from './rapports.js';
import { creerHypothesePage } from './hypothese.js';
import { creerDeclencheurPage } from './declencheur.js';
import { creerBatailleRoyaume } from './bataille-royaume.js';
import { creerMaisonsRoyaume } from './maisons-royaume.js';
import { creerFilmPage } from './film.js';
import { creerPlisTribune, creerCalendrierSouverain } from './plis-tribune.js';
import { creerVolsTribune } from './vols-tribune.js';
import { creerReponsesPage } from './reponses.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);
const siege = (params.get('joueur') || '').toLowerCase();
const adresse = (j, e) => `/?joueur=${encodeURIComponent(j)}${e ? `&echelle=${encodeURIComponent(e)}` : ''}`;

const lire = async (url, options) => {
  const r = await fetch(url, { cache: 'no-cache', ...options });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erreur || `Erreur ${r.status}`);
  return j;
};
// ?photo=chateau : la page sert à prendre une image (outils/photo-chateau.mjs) : la carte seule, cadrée sur le château,
// tous les noms affichés, et rien n'est écrit au serveur.
const PHOTO = params.get('photo') || '';
if (PHOTO) document.documentElement.classList.add('photo');
const envoyer = (url, methode, corps) => PHOTO ? Promise.resolve({}) : lire(url, { method: methode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
const signaler = (e) => $('accueil').insertAdjacentHTML('beforeend', `<p class="manque">${esc(e.message)}</p>`);

if (!siege) accueil().catch((e) => { $('accueil').hidden = false; signaler(e); });
else demarrer().catch((e) => { console.error(e); $('table').hidden = true; accueil().then(() => signaler(e)); });

// ------------------------------------------------------------------ accueil
async function accueil() {
  const partie = await lire('/api/partie');
  $('accueil').hidden = false;
  const dessiner = () => {
    $('liste-sieges').innerHTML = Object.entries(partie.sieges).map(([id, s]) => {
      const ia = partie.mode === 'ia' && s.tenu_par === 'ia';
      return `<a href="${adresse(id)}" style="border-left-color:${esc(s.couleur)}"><strong>${esc(s.nom)}${ia ? " — tenu par l'IA" : ''}</strong><span>${esc(s.role)} · camp des ${esc(s.camp)}</span></a>`;
    }).join('') + '<a href="/?joueur=arbitre" class="arbitre"><strong>L\'arbitre</strong><span>Voit tout, n\'ordonne rien</span></a>';
    for (const r of document.querySelectorAll('input[name=mode]')) r.checked = r.value === partie.mode;
    $('sieges-ia').hidden = partie.mode !== 'ia';
    $('sieges-ia').innerHTML = "Sièges joués par l'IA : " + Object.entries(partie.sieges).map(([id, s]) =>
      `<label style="display:inline"><input type="checkbox" data-siege="${esc(id)}" ${s.tenu_par === 'ia' ? 'checked' : ''}> ${esc(s.nom)}</label>`).join(' ');
  };
  dessiner();
  $('choix-mode').addEventListener('change', async (e) => {
    const corps = e.target.name === 'mode' ? { mode: e.target.value } : { siege: e.target.dataset.siege, tenu_par: e.target.checked ? 'ia' : 'humain' };
    const r = await envoyer('/api/partie', 'POST', corps);
    partie.mode = r.mode; partie.sieges = r.sieges;
    dessiner();
  });
}

async function demarrer() {
  const echDemandee = params.get('echelle') || '';
  const api = (chemin) => `/api/${chemin}?joueur=${encodeURIComponent(siege)}${echDemandee ? `&echelle=${encodeURIComponent(echDemandee)}` : ''}`;
  const etat = await lire(api('etat'));
  let brut = structuredClone(etat);      // l'état tel que le serveur l'a donné : sert à voir ce qui change en cours de tour (« appliquerEtat »)
  $('table').hidden = false;
  const cfg = etat.echelle, partie = etat.partie, arbitre = etat.arbitre;
  const km = cfg.unites.distance === 'km';
  const F = cfg.fichiers;
  const [fond, bati, dReperes, dSecteurs, graphe, types] = await Promise.all(
    [F.fond, F.bati, F.reperes, F.secteurs, F.graphe, F.types].map((f) => (f ? lire('/' + f) : null)));
  // L'état d'un pion se dit en mots (« Épuisés », « Moral bas »…), pas en chiffres : page/etats.js.
  const mots = (f) => { try { return f.fiche && types ? traduire(f.fiche, types) : null; } catch { return null; } };
  const reperes = dReperes.reperes || dReperes.lieux;
  const secteurs = dSecteurs.secteurs.map(normaliserSecteur);
  const bornes = cfg.bornes || dSecteurs.bornes;
  const phase = cfg.phases[partie.phase] || Object.values(cfg.phases)[0];
  const dureeTour = km ? phase.duree_tour_jours : phase.duree_tour_heures;
  // La limite d'ordres se lit par phase ; 0 = sans plafond (le plan d'assaut : un ordre par unité).
  const limitePhase = (phase.limite_ordres ?? cfg.limite_ordres ?? 5) ? (etat.limite_ordres < 80 ? etat.limite_ordres : phase.limite_ordres ?? cfg.limite_ordres ?? 5) : 0;      // le serveur donne la limite de ce siège (un siège sans lieutenant en a moitié plus)
  const limite = limitePhase || Infinity;
  const enAssaut = partie.phase === 'assaut', enPlan = partie.phase === 'plan';
  // &plan=<nom> : aperçu d'un autre plan du château (donnees/<nom>.json), sans état ni troupes — pour préparer la prochaine partie.
  const planEssai = (/^[a-z0-9-]+$/.exec(params.get('plan') || '') || [])[0];
  if (planEssai) document.documentElement.dataset.planEssai = planEssai;      // l'aperçu masque les pions de la partie en cours (style.css)
  let dChateau = km ? null : planEssai ? await lire(`/donnees/${planEssai}.json`).then((plan) => ({ plan, lieux: {}, troupes: [] })).catch(() => null) : await lire(api('chateau')).catch(() => null);
  for (const l of dChateau?.plan?.lieux || []) l.point ??= pointLieu(dChateau.plan, l);
  const rattacher = creerRattacheur({ secteurs, reperes: [...reperes, ...(dChateau?.plan?.monde ? dChateau.plan.lieux : []).filter((l) => l.point && !l.sans_nom && !l.ailleurs).map((l) => ({ nom: l.nom, x: l.point[0], y: l.point[1], genre: 'chateau', importance: 1, id: null }))], anneau: fond.rempart?.anneau || null, eau: fond.region?.eau_polygones || null, unite: cfg.unites.distance });
  const reseau = cfg.genre_graphe === 'liaisons' ? new ReseauLiaisons(graphe, reperes, cfg) : new Reseau(graphe, fond, cfg);
  // le Donjon Rouge barre les rues : on n'y entre que par les portes de son enceinte (trajets.js)
  if (reseau.avecChateau && dChateau?.plan?.monde) { try { reseau.avecChateau(dChateau.plan); } catch (e) { console.warn('château hors du calcul des marches', e); } }
  // hors les murs, les marches suivent le terrain (routes, bois, marais, eau) : livret, chapitre 5 bis
  if (reseau.avecTerrain) {
    const dTerrain = await lire('/donnees/terrain.json').catch(() => null);
    if (dTerrain?.elements) { try { reseau.avecTerrain(new TerrainChemin(dTerrain, fond), profilDe); } catch (e) { console.warn('terrain des marches non chargé', e); } }
  }
  const carte = new Carte($('carte'), { fond, bati, bornes, genre: cfg.genre_fond, zoomMax: cfg.zoom_max || 8, graphe, taillePionMin: cfg.taille_pion_min });
  if (cfg.genre_fond === 'ville' && cfg.cadre_ville) carte.cadrer(...cfg.cadre_ville, 24);
  const Z = cfg.facteur_zoom || 1;   // les seuils d'affichage sont écrits pour la ville (pixels par mètre)
  const couleurDe = (j) => etat.sieges[j]?.couleur || '#555';
  // Le plan du château est posé sur la carte (page/chateau.js) : une troupe qui y a des « postes » se tient au point
  // de son poste principal (le plus nombreux) ; ses autres détachements ont chacun leur pion, visible de près.
  const postesDe = new Map();      // id du pion ou de l'observation -> { chef, autres }
  const forces = new Map(), observations = new Map(), mesForces = [];
  // Ce qui se lit dans l'état reçu du serveur. Rejoué quand l'état change en cours de tour (voir « appliquerEtat », en fin de fichier).
  function preparerEtat() {
    // Certains types ont une catégorie à eux (éclaireurs, barques) : verbes, groupe et forme en dépendent.
    for (const f of etat.forces) if (cfg.categorie_des_types?.[f.type]) f.categorie = cfg.categorie_des_types[f.type];
    postesDe.clear();
    const lieuxCh = new Map((dChateau?.plan?.lieux || []).map((l) => [l.id, l]));
    for (const t of dChateau?.plan?.monde ? dChateau.troupes || [] : []) {
      const cible = t.genre === 'force' ? etat.forces.find((f) => f.id === t.id) : etat.observations.find((o) => o.id === t.id);
      if (!cible || cible.a_bord_de || cible.x == null) continue;
      const places = t.postes.map((p) => ({ ...p, nom_lieu: lieuxCh.get(p.lieu)?.nom || p.lieu, niveau: lieuxCh.get(p.lieu)?.niveau || 'surface', point: lieuxCh.get(p.lieu)?.point || [cible.x, cible.y] }));
      if (!places.length) continue;
      const chef = places.reduce((a, b) => ((b.effectif || 0) > (a.effectif || 0) ? b : a));
      cible.x = chef.point[0]; cible.y = chef.point[1];
      postesDe.set(cible.id, { chef, autres: places.filter((p) => p !== chef) });
    }
    forces.clear(); for (const f of etat.forces) forces.set(f.id, f);
    mesForces.length = 0; mesForces.push(...etat.forces.filter((f) => f.a_moi));
    observations.clear(); for (const o of etat.observations) observations.set(o.id, o);
  }
  preparerEtat();
  const campAdverse = etat.camp === 'noirs' ? 'verts' : 'noirs';
  // Les batailles (etat/batailles.json, servies par /api/etat) : des troupes rangées sous un chef, qui reçoivent UN ordre
  // pour toutes. Tableau vide : la partie se joue sans batailles, et rien de ce qui suit ne se montre.
  const batailles = [];
  const batParId = new Map();
  const batDe = new Map();      // id du pion -> sa bataille
  // LES COMMANDANTS NOMMÉS (outils/commandants-nommes.mjs, page/commandants.html) : bataille -> personnage. Son écu
  // (page/icones-commandants/<id>.svg) remplace le fanion sur la troupe du chef et sur son jeton. Sans personnage, ou si
  // le serveur ne connaît pas la route, le fanion reste.
  const cmdNommes = new Map();
  const ecuCmd = (p) => `/page/icones-commandants/${encodeURIComponent(p.id)}.svg`;
  async function chargerCommandants() {
    try {
      const r = await fetch(`/api/commandants?joueur=${encodeURIComponent(siege)}`, { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json(), avant = JSON.stringify([...cmdNommes].map(([b, p]) => [b, p.id]));
      cmdNommes.clear();
      for (const c of d.camps || []) for (const p of c.personnages || []) if (p.bataille) cmdNommes.set(p.bataille, p);
      if (avant !== JSON.stringify([...cmdNommes].map(([b, p]) => [b, p.id]))) { try { poserPions(); poserSuite(); msgCmd?.rafraichir?.(); rapCav?.dessiner?.(); } catch { /* la carte n'est pas encore posée : elle lira le registre en se posant */ } }
    } catch { /* sans réseau : les fanions restent */ }
  }
  chargerCommandants(); setInterval(chargerCommandants, 60000);
  // une teinte stable par bataille : tirée de son identifiant (la suivante de libre si elle est prise)
  const TEINTES_BATAILLE = ['#2f5f95', '#6a5a9e', '#2f7f84', '#96702c', '#93506c'];      // des tons sourds, voisins : on distingue les batailles sans bariolage
  function preparerBatailles() {      // rejoué quand l'état change en cours de tour
    batailles.length = 0; batailles.push(...(Array.isArray(etat.batailles) ? etat.batailles : []));
    batParId.clear(); batDe.clear();
    for (const b of batailles) { batParId.set(b.id, b); for (const m of b.membres || []) if (!batDe.has(m.id)) batDe.set(m.id, b); }
    const prises = new Set();
    for (const b of batailles) {
      let h = 0; for (const ch of String(b.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      let i = h % TEINTES_BATAILLE.length;
      for (let k = 0; k < TEINTES_BATAILLE.length && prises.has(i); k++) i = (i + 1) % TEINTES_BATAILLE.length;
      prises.add(i); b.teinte = TEINTES_BATAILLE[i];
    }
  }
  preparerBatailles();
  const avecBatailles = batailles.length > 0;
  const enLigne = (b) => (b?.membres || []).filter((m) => !m.detachee);
  const titreBataille = (b) => (/^bataille\b/i.test(b?.nom || '') ? `« ${b.nom} »` : `Bataille « ${b?.nom || '?'} »`);
  const HORS_BATAILLE = new Set(['dragon', 'dragon-enchaine', 'personne', 'tresor', 'reseau']);      // comme dans serveur.mjs
  // une bataille que ce siège peut ordonner : il commande la troupe de son chef
  const bataillePour = (id) => { const b = batParId.get(id); return b?.a_moi && forces.get(b.chef?.pion)?.a_moi ? b : null; };
  // un ordre de bataille (pas une réorganisation) ; ce qu'un ordre vise : sa bataille, sa troupe, ou la troupe qu'il réorganise
  const ordreDeBataille = (o, id) => !!o.bataille && !o.reorganisation && (id == null || o.bataille === id);
  const cleOrdre = (o) => (o.reorganisation ? 'r:' + o.reorganisation.troupe : o.bataille ? 'b:' + o.bataille : 'u:' + o.unite);
  const suiteDe = (o) => o.suite || { verbe: '', lieu: null, si: '' };
  // les pions qu'une liste d'ordres du brouillon couvre : la troupe d'un ordre direct, les troupes en ligne d'une bataille
  const couvertesPar = (liste) => {
    const s = new Set();
    for (const o of liste) { if (o.reorganisation) continue; s.add(o.unite); if (o.bataille) for (const m of enLigne(batParId.get(o.bataille))) s.add(m.id); }
    return s;
  };
  // un ordre du brouillon que la page peut reprendre : sa troupe est à nous, sa bataille existe encore
  const gardeOrdre = (o) => !!forces.get(o.unite)?.a_moi && (!o.bataille || !!bataillePour(o.bataille)) && (!o.reorganisation || !!forces.get(o.reorganisation.troupe)?.a_moi);
  const couleurAdverse = Object.values(etat.sieges).find((s) => s.camp === campAdverse)?.couleur || '#2f6b45';

  // ------------------------------------------------------------ bandeau
  const racine = document.documentElement.style;
  racine.setProperty('--moi', arbitre ? '#555' : couleurDe(siege));
  racine.setProperty('--ennemi', couleurAdverse);
  // le chiffre d'effectif est légèrement teinté au camp : rouge pour les Noirs, vert pour les Verts
  racine.setProperty('--chiffre-obs', campAdverse === 'verts' ? '#b9f0c4' : '#ffb9b0');
  racine.setProperty('--vert', couleurAdverse);
  // Les vivres du camp : l'urgence et les jours de tenue d'abord, puis les sources du ravitaillement.
  function majVivres() {
    const v = arbitre ? null : etat.vivres;
    let bloc = $('bloc-vivres');
    if (!v) { if (bloc) bloc.hidden = true; return; }
    if (!bloc) {
      bloc = Object.assign(document.createElement('details'), { id: 'bloc-vivres', open: true });
      bloc.innerHTML = '<summary>Vivres</summary><div id="vivres"></div>';
      $('bloc-observations').before(bloc);
    }
    const n = (x) => (Number(x) || 0).toLocaleString('fr-FR');
    const faim = Array.isArray(v.affamees) ? v.affamees : [];
    const groupes = [
      { nom: 'Dans le Donjon', besoin: Number(v.dans_l_enceinte) || 0, jours: v.jours_dans_l_enceinte },
      { nom: 'Hors enceinte', besoin: Number(v.hors_de_l_enceinte) || 0, jours: v.jours_hors_de_l_enceinte },
    ].filter((g) => g.besoin > 0);
    const limites = groupes.filter((g) => g.jours != null && Number.isFinite(Number(g.jours))).sort((a, b) => Number(a.jours) - Number(b.jours));
    const plusCourt = limites[0] || null;
    const classe = faim.length || (plusCourt && Number(plusCourt.jours) <= 1) ? 'critique' : plusCourt && Number(plusCourt.jours) <= 3 ? 'tendu' : 'favorable';
    const valeurJours = (j) => Number(j) <= 0 ? 'moins d’un jour' : `${n(j)} jour${Number(j) > 1 ? 's' : ''}`;
    let titre, sousTitre;
    if (faim.length) {
      titre = `${faim.length} troupe${faim.length > 1 ? 's ont' : ' a'} faim`;
      sousTitre = faim.slice(0, 3).map((t) => t.nom || t.id).filter(Boolean).join(' · ') + (faim.length > 3 ? ` · +${faim.length - 3}` : '');
    } else if (plusCourt) {
      titre = valeurJours(plusCourt.jours);
      sousTitre = `Tenue estimée · ${plusCourt.nom.toLowerCase()}`;
    } else if (Number(v.besoin_par_jour) > 0) {
      titre = 'Approvisionnement assuré';
      sousTitre = 'Les quartiers tenus couvrent le besoin quotidien';
    } else {
      titre = 'Aucune troupe à nourrir';
      sousTitre = 'Aucun besoin quotidien recensé';
    }
    bloc.hidden = false;
    bloc.classList.toggle('alerte', classe === 'critique');
    const nomCampVivres = etat.camp === 'noirs' ? 'Noirs' : 'Verts';
    const resumeSummary = faim.length ? '' : plusCourt ? `${valeurJours(plusCourt.jours)} · ${plusCourt.nom}` : Number(v.besoin_par_jour) > 0 ? 'approvisionnement assuré' : 'aucune troupe à nourrir';
    bloc.querySelector('summary').innerHTML = `Vivres des ${nomCampVivres}${resumeSummary ? ` <span class="resume-summary-vivres">${esc(resumeSummary)}</span>` : ''}${faim.length ? ` <span class="badge-vivres">${faim.length} affamée${faim.length > 1 ? 's' : ''}</span>` : ''}`;
    const tenue = groupes.map((g) => `<span class="tenue-vivres"><span>${esc(g.nom)}</span><b>${g.jours == null ? 'couvert' : valeurJours(g.jours)}</b></span>`).join('');
    const faimHtml = faim.length ? `<div class="faim-vivres"><b>À nourrir</b><span>${faim.map((t) => `${esc(t.nom || t.id)} <small>· ${Number(t.jours) || 1} j</small>`).join(' ; ')}</span></div>` : '';
    $('vivres').innerHTML = `<div class="resume-vivres ${classe}"><span class="icone-vivres" aria-hidden="true">${classe === 'critique' ? '⚠' : classe === 'tendu' ? '◷' : '✓'}</span><span class="resume-texte"><b>${esc(titre)}</b><small>${esc(sousTitre)}</small></span></div>`
      + (tenue ? `<div class="tenues-vivres">${tenue}</div>` : '')
      + `<div class="sources-vivres"><span><small>Besoin / jour</small><b>${n(v.besoin_par_jour)} rations</b></span><span><small>Trains</small><b>${n(v.rations_des_trains)} rations</b></span><span><small>Quartiers · ${n(v.quartiers_tenus)}</small><b>+${n(v.part_gratuite_par_jour)} / j</b></span><span><small>Magasins</small><b>${n(v.magasins)} rations</b></span></div>`
      + (v.reserve_du_donjon != null ? `<div class="reserve-vivres"><span>Réserve du Donjon</span><b>${n(v.reserve_du_donjon)}${v.enceinte_coupee ? ' · isolée' : ''}</b></div>` : '')
      + faimHtml
      + `<p class="note-vivres" title="${esc(v._ || '')}">Une ration nourrit un homme pour une journée.</p>`;
  }
  majVivres();
  // la carte se teinte selon l'heure (style.css : #carte::before) ; de nuit, toute la page passe en sombre (html[data-ciel="nuit"])
  const poserCiel = (c) => { $('carte').dataset.ciel = document.documentElement.dataset.ciel = c || 'jour'; };
  poserCiel(partie.ciel);
  // le temps qu'il fait et le vent (outils/meteo.mjs) : une pastille sur la carte, un voile de pluie ou de brouillard
  let marqueVentCarte = null;
  const directionsVent = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
  const poserVentSurCarte = (vent) => {
    if (cfg.genre_fond !== 'ville') { if (marqueVentCarte) carte.retirerMarque(marqueVentCarte); marqueVentCarte = null; return; }
    if (!vent) { if (marqueVentCarte) carte.retirerMarque(marqueVentCarte); marqueVentCarte = null; return; }
    const baie = secteurs.find((s) => s.id === 'baie');
    if (!baie?.centre) return;
    if (!marqueVentCarte) marqueVentCarte = carte.marque(carte.gDessus, baie.centre[0], baie.centre[1]);
    const g = marqueVentCarte.el; g.replaceChildren();
    const fort = Math.max(0, Math.min(3, Number(vent.force) || 0));
    const vers = (Math.round((((Number(vent.de) || 0) + 180) % 360) / 45) % 8);
    const nomForce = ['Calme plat', 'Brise', 'Vent établi', 'Grand vent'][fort];
    g.setAttribute('class', 'indicateur-vent'); g.setAttribute('role', 'img');
    g.setAttribute('aria-label', fort ? `${nomForce}, vers le ${directionsVent[vers]}` : 'Calme plat');
    const bulle = svg('g', { class: 'vent-bulle' }, g);
    svg('circle', { class: 'vent-halo', cx: 0, cy: 0, r: 27 }, bulle);
    if (fort) {
      const fleche = svg('g', { class: 'vent-fleche', transform: `rotate(${vers * 45})` }, bulle);
      svg('path', { class: 'vent-trait', d: 'M0 17 L0 -11 M0 -22 L10 -7 L0 -12 L-10 -7 Z' }, fleche);
    } else {
      svg('circle', { class: 'vent-calme', cx: 0, cy: 0, r: 8 }, bulle);
    }
    svg('rect', { class: 'vent-cartouche', x: -71, y: 33, width: 142, height: 31, rx: 9 }, g);
    svg('text', { class: 'vent-valeur', x: 0, y: 46, 'text-anchor': 'middle' }, g).textContent = fort ? `${nomForce} · vers ${directionsVent[vers]}` : nomForce;
    const jauge = svg('g', { class: 'vent-jauge' }, g);
    for (let i = 0; i < 3; i++) svg('rect', { x: -15 + i * 15, y: 53, width: 10, height: 3, rx: 1.5, class: i < fort ? 'active' : '' }, jauge);
  };
  const poserMeteo = (m) => {
    const carteEl = $('carte'); let b = document.getElementById('meteo');
    if (!m) { b?.remove(); delete carteEl.dataset.temps; poserVentSurCarte(null); return; }
    poserVentSurCarte(m.vent);
    if (!b) { b = Object.assign(document.createElement('div'), { id: 'meteo' }); carteEl.appendChild(b); }
    carteEl.dataset.temps = m.brouillard ? 'brouillard' : m.pluie ? 'pluie' : m.chaleur ? 'chaleur' : 'clair';
    const icone = m.brouillard ? '🌫️' : m.pluie >= 2 ? '⛈️' : m.pluie ? '🌧️' : m.chaleur ? '🥵' : carteEl.dataset.ciel === 'nuit' ? '🌙' : '☀️';
    const fleche = m.vent.force > 0 ? `<svg viewBox="-12 -12 24 24" style="transform:rotate(${m.vent.de + 180}deg)"><path d="M0 -10 L6 7 L0 3 L-6 7 Z"/></svg>` : '';
    b.innerHTML = `<span class="temps">${icone} ${m.texte}</span><span class="vent">${fleche}${m.vent.texte}</span>`;
    b.title = [`${m.saison}${m.date ? ', ' + m.date : ''}`, m.effets.length ? 'Ce temps : ' + m.effets.join(' ; ') + '.' : 'Rien ne gêne la marche, la vue ni le tir.',
      m.vent.force > 0 ? `La flèche montre où va le vent. Voiliers : pleine vitesse vent de travers ou portant, un quart à peine droit contre lui ; les galères vont à la rame.` : 'Calme plat : les voiliers ne bougent qu\'à la rame, les cogues restent où elles sont.'].join('\n');
  };
  poserMeteo(partie.meteo);
  $('nom-partie').textContent = partie.nom;
  const ecrireTour = () => { $('phase').textContent = `${cfg.nom} — ${phase.nom}, tour ${partie.tour} (${phase.duree_tour_texte}) — ${partie.moment || ''}`; };
  ecrireTour();
  $('choix-siege').innerHTML = Object.entries(etat.sieges).map(([id, s]) =>
    `<option value="${esc(id)}">${esc(s.nom)} (${esc(s.camp)})${partie.mode === 'ia' && s.tenu_par === 'ia' ? ' — IA' : ''}</option>`).join('')
    + '<option value="arbitre">L\'arbitre (voit tout)</option>';
  $('choix-siege').value = siege;
  $('choix-siege').addEventListener('change', (e) => { location.href = adresse(e.target.value, cfg.id); });
  $('choix-echelle').innerHTML = etat.echelles.map((e) => `<a href="${adresse(siege, e.id)}" ${e.id === cfg.id ? 'aria-current="true"' : ''}>${esc(e.bouton)}</a>`).join('');
  $('choix-echelle').hidden = etat.echelles.length < 2;
  { const bcv = $('bouton-cadre-ville'); if (bcv) bcv.textContent = km ? 'Port-Réal' : 'Ville'; }      // le bouton a quitté la barre de la carte
  document.title = `${arbitre ? "L'arbitre" : etat.sieges[siege].nom} — ${partie.nom}`;

  // -------------------------------------------------------------- état
  const cleNeuve = () => Math.random().toString(36).slice(2, 10);
  const vide = () => ({ cle: cleNeuve(), porte: null, unite: null, verbe: '', verbeLibre: '', lieu: null, cible: null, axe: null, quand: '0', quandLibre: '', declencheur: [], but: '', condition: '', bataille: null, formation: null, roles: '', suite: null, arret: '', modif: null });
  let ordres = [];
  let signaux = [];            // les signaux convenus, écrits avec le plan d'assaut
  let cours = vide();
  let verrou = etat.feuille; // la feuille rendue, s'il y en a une
  const tenuParIA = !arbitre && (!!etat.tour_etat?.auto || (partie.mode === 'ia' && etat.sieges[siege].tenu_par === 'ia'));
  const lectureSeule = () => arbitre || !!verrou || tenuParIA;
  if (!lectureSeule() && etat.brouillon) {
    ordres = (etat.brouillon.ordres || []).filter(gardeOrdre).slice(0, limitePhase || 80);
    signaux = Array.isArray(etat.brouillon.signaux) ? etat.brouillon.signaux : [];
    const c = etat.brouillon.cours;
    if (c && (!c.unite || forces.get(c.unite)?.a_moi)) cours = { ...vide(), ...c, modif: null };
    if (cours.bataille && !bataillePour(cours.bataille)) cours.bataille = null;
  }
  // Tout ce que le joueur fait est écrit sur disque (brouillons/), pas seulement gardé par la page.
  let minuterieSauver = 0;
  let synchro = JSON.stringify(ordres);      // la feuille telle que le serveur l'a : sert à reprendre ce qu'une autre page du même siège y a mis
  const sauver = () => {
    if (lectureSeule()) return;
    clearTimeout(minuterieSauver);
    minuterieSauver = setTimeout(() => { const par_chef = silenceChef, envoi = JSON.stringify(ordres); silenceChef = false; envoyer(api('brouillon'), 'PUT', { ordres, cours, signaux, par_chef }).then(() => { synchro = envoi; }).catch(() => {}); }, 500);
  };

  // =================================================================
  //                            LA CARTE
  // =================================================================
  const tracesSecteur = new Map(), nomsQuartiersDiscrets = [];      // sur le plan de la ville, le nom d'un quartier ne paraît qu'au survol (50 px)
  for (const s of secteurs) {
    let el;
    if (s.contour) {
      const d = s.contour.map((an) => 'M' + an.map((p) => p.join(' ')).join('L') + 'Z').join('');
      el = svg('path', { d, 'fill-rule': 'evenodd' }, carte.gSecteurs);
    } else el = svg('circle', { cx: s.centre[0], cy: s.centre[1], r: s.rayon }, carte.gSecteurs);
    if (s.eau) el.setAttribute('class', 'eau');
    // LA FOSSE AUX DRAGONS (nature « fosse ») : un bâtiment — mur de pierre épais, sol sombre, et l'arène au milieu
    else if (s.nature === 'fosse') {
      el.setAttribute('class', 'fosse');
      // un calque à part, remonté au-dessus de la teinte des camps (gPuissance, plus bas) : le bâtiment ne se laisse pas teinter
      carte.gFosse ||= svg('g', { class: 'secteurs fosse-bati' }, carte.gMonde);
      carte.gFosse.appendChild(el);
      const k = 0.62, c = s.centre;
      if (c && s.contour) svg('path', { class: 'fosse-arene', d: s.contour.map((an) => 'M' + an.map(([x, y]) => `${c[0] + (x - c[0]) * k} ${c[1] + (y - c[1]) * k}`).join('L') + 'Z').join('') }, carte.gFosse);
      // sa porte (donnees/secteurs.json, portes : celle dont le dedans est la Fosse), dessinée dans le mur : deux tours et le vantail
      for (const P of (dSecteurs.portes || []).filter((x) => x.dedans === s.id && Number.isFinite(x.x) && Number.isFinite(x.y))) {
        const a = c ? (Math.atan2(P.y - c[1], P.x - c[0]) * 180) / Math.PI : 0;
        const g = svg('g', { class: 'fosse-porte', transform: `translate(${P.x} ${P.y}) rotate(${a})` }, carte.gFosse);
        svg('rect', { class: 'vantail', x: -7, y: -10, width: 14, height: 20 }, g);
        svg('line', { class: 'battant', x1: -7, y1: 0, x2: 7, y2: 0 }, g);
        for (const dy of [-13, 13]) svg('circle', { class: 'tour', cx: 0, cy: dy, r: 6 }, g);
      }
    }
    tracesSecteur.set(s.id, el);
    const court = s.nom_court ?? (s.dedans && /porte/i.test(s.nom) ? '' : s.nom.replace(/^(Le |La |Les |L')/, ''));
    if (!court || !s.centre) continue;
    const m = carte.marque(carte.gEtiquettes, s.centre[0], s.centre[1], (k) => k / Z < 1.1);
    m.el.setAttribute('class', 'nom-secteur' + (s.eau ? ' eau' : ''));
    const t = svg('text', {}, m.el);
    couper(court.toUpperCase(), 16).forEach((ligne, i, tous) => svg('tspan', { x: 0, dy: i ? 13 : -(tous.length - 1) * 6.5 }, t).textContent = ligne);
    if (!km && !PHOTO) { t.style.display = 'none'; nomsQuartiersDiscrets.push({ m, nomR: t, pres: false }); }
  }
  function couper(texte, max) {
    const lignes = [''];
    for (const mot of texte.split(' ')) {
      const l = lignes[lignes.length - 1];
      if (l && (l + ' ' + mot).length > max) lignes.push(mot); else lignes[lignes.length - 1] = l ? l + ' ' + mot : mot;
    }
    return lignes;
  }

  // Les tours nommées du mur de la ville (page/tours-rempart.js) : on y poste une troupe, on les nomme dans un ordre.
  const toursRempart = km ? [] : await chargerTours(lire);
  poserTours({ carte, svg, tours: toursRempart, Z });
  const tourDe = (id) => (id ? toursRempart.find((t) => t.id === id) || null : null);
  const murProche = (x, y, rayon) => (km ? null : accrocheMur(fond.rempart?.anneau, x, y, rayon));      // l'aimant léger du mur de la ville (25 m)
  const surRempart = (f) => !!(f.sur_rempart || f.fiche?.sur_rempart), tourTenue = (f) => tourDe(f.tour || f.fiche?.tour);      // écrits par le moteur sur le pion (outils/remparts.mjs)

  // Les lieux précis (fourches, carrefours, croisées, petites places : importance 1 et 2) ne montrent que leur point ;
  // leur nom paraît quand le pointeur passe à moins de 50 pixels.
  const reperesDiscrets = [...nomsQuartiersDiscrets], bourgsMarques = new Map();
  for (const r of reperes) {
    if (r.genre === 'mer' || r.genre === 'sortie') continue;
    const porte = r.genre === 'porte', bourg = r.genre === 'bourg', imp = r.importance ?? 1;      // un bourg hors les murs se voit à tout zoom
    const seuil = porte || bourg ? 0 : km ? (imp >= 3 ? 0 : imp === 2 ? 0.2 : 0.4) : imp >= 3 ? 0.17 : imp === 2 ? 0.5 : 0.85;
    const m = carte.marque(carte.gEtiquettes, r.x, r.y, (k) => k / Z >= seuil);
    m.el.setAttribute('class', `repere i${imp}${porte ? ' porte' : ''}${bourg ? ' bourg' : ''}`);
    if (porte) svg('rect', { x: -5, y: -5, width: 10, height: 10, transform: 'rotate(45)' }, m.el);
    else if (bourg) { svg('path', { d: 'M-7.5 0.5 L0 -6.5 L7.5 0.5 L5.5 0.5 L5.5 7 L-5.5 7 L-5.5 0.5 Z' }, m.el); bourgsMarques.set(r.terrain || r.id, svg('title', {}, m.el)); }
    else svg('circle', { r: imp >= 3 ? 3.5 : 2.5 }, m.el);
    const nomR = svg('text', { x: bourg ? 11 : 9, y: 4 }, m.el);
    nomR.textContent = r.nom;
    if (((!porte && imp < (km ? 2 : 3)) || bourg) && !PHOTO) { nomR.style.display = 'none'; reperesDiscrets.push({ m, nomR, pres: false }); }      // sur la carte du royaume, les places de rang 2 gardent leur nom
  }
  // ce qu'un bourg offre (donnees/terrain.json), dit au survol de sa marque
  if (bourgsMarques.size) lire('/donnees/terrain.json').then((d) => { for (const e of d.elements || []) { const t = bourgsMarques.get(e.id); if (t) t.textContent = `${e.nom} — bourg de ${e.habitants} habitants. On s'y abrite sous les toits, on s'y barricade${e.point_eau ? ", on s'y repose deux fois plus vite (point d'eau)" : ''}${e.relais ? ' ; relais : les messagers y changent de cheval' : ''}. ${e.note || ''}`; } }).catch(() => {});
  if (cfg.genre_fond === 'theatre') creerMaisonsRoyaume({ carte, svg, reperes, bornes });      // qui tient quoi, et les royaumes hors carte (page/maisons-royaume.js)

  // ------------------------------------------------------------- pions
  // Dessin : le SVG de pions/ quand il existe, sinon une forme simple.
  const FORMES = {
    colonne: '<rect class="corps" x="-17" y="-12" width="34" height="24" rx="2"/><path class="signe" d="M-17-12L17 12M-17 12L17-12"/>',
    cavalerie: '<rect class="corps" x="-17" y="-12" width="34" height="24" rx="2"/><path class="signe" d="M-17 12L17-12"/>',
    navires: '<rect class="corps" x="-17" y="-12" width="34" height="24" rx="12"/><path class="signe" d="M-10 1H10L6 7H-6ZM0 1V-8M0-8L6-3H0"/>',
    dragon: '<path class="corps" d="M0-17L20 0L0 17L-20 0Z"/><path class="signe" d="M-11 3Q-6-8 0 1Q6-8 11 3M0 1V7"/>',
    agents: '<circle class="corps" r="13"/><path class="signe" d="M-8 0Q0-8 8 0Q0 8-8 0Z"/><circle class="signe plein" r="2.6"/>',
    defense: '<path class="corps" d="M0-14L15 11H-15Z"/><path class="signe" d="M0-5V5M-4 1H4"/>',
    personne: '<circle class="corps" r="12"/><circle class="signe plein" cy="-3" r="3.2"/><path class="signe" d="M-6 7Q0-2 6 7"/>',
    lieu: '<rect class="corps" x="-11" y="-11" width="22" height="22"/><circle class="signe plein" r="3"/>',
  };
  FORMES.troupe = FORMES.colonne; FORMES.engin = FORMES.defense;
  FORMES.eclaireurs = '<rect class="corps" x="-17" y="-12" width="34" height="24" rx="2"/><path class="signe" d="M-17 12L17-12"/><circle class="signe plein" cx="-8" cy="-5" r="3"/>';
  FORMES.barques = '<rect class="corps" x="-17" y="-12" width="34" height="24" rx="12"/><path class="signe" d="M-9 2H9L6 7H-6Z"/><circle class="signe plein" cy="-5" r="3"/>';
  const T = 40; // côté d'un pion dessiné, en pixels
  // Une troupe au sol (ni dragon ni personne) : c'est elle qui porte la teinte de son siège.
  const troupeDe = (f) => !!f.joueur && !!f.dessin && !/^(dragons|personnes)[/]/.test(f.dessin);
  const corpsPion = (o, forme) => (o.dessin
    ? `<rect x="${-T / 2}" y="${-T / 2}" width="${T}" height="${T}" fill="transparent"/><image href="/pions/${esc(o.dessin)}" x="${-T / 2}" y="${-T / 2}" width="${T}" height="${T}"/>`
    : FORMES[forme] || FORMES.colonne);
  const HALO = `<rect class="halo" x="${-T / 2 - 4}" y="${-T / 2 - 4}" width="${T + 8}" height="${T + 8}" rx="6"/><rect class="halo2" x="${-T / 2 - 4}" y="${-T / 2 - 4}" width="${T + 8}" height="${T + 8}" rx="6"/>`;
  const abrege = (n) => (n >= 1000 ? `${Math.round(n / 100) / 10}k`.replace('.', ',') : String(n));

  // L'équipement d'un pion (échelles, bélier, grappins, fascines) : décrit dans echelles/<id>.json.
  const EQUIP = cfg.equipements || {};
  const sansAccent = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const ficheEquip = (nom) => {
    const n = sansAccent(nom);
    const cle = Object.keys(EQUIP).find((k) => n.startsWith(sansAccent(k)) || sansAccent(k).startsWith(n));
    return { nom, cle: cle || null, emoji: (cle && EQUIP[cle].emoji) || '🧰', permet: (cle && EQUIP[cle].permet) || '' };
  };
  const equipDe = (f) => (f.equipements || []).map(ficheEquip);
  const aEngin = (f, cle) => equipDe(f).some((e) => e.cle === cle);
  const texteEquip = (f) => equipDe(f).map((e) => `${e.emoji} ${e.nom}${e.permet ? ' (' + e.permet + ')' : ''}`).join(' · ');
  const porteEngins = (f) => ['colonne', 'cavalerie'].includes(f.categorie);

  // Bulle de survol : le nom et le type du pion, son chef, son effectif, sa posture ;
  // pour un pion ennemi, ce que la vue en dit et rien de plus.
  const bulle = document.createElement('div');
  bulle.id = 'bulle'; bulle.hidden = true; bulle.setAttribute('role', 'tooltip');
  $('zone-carte').appendChild(bulle);
  const placerBulle = (e) => {
    const r = $('zone-carte').getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    bulle.style.left = Math.min(x + 16, r.width - bulle.offsetWidth - 8) + 'px';
    bulle.style.top = (y + 18 + bulle.offsetHeight > r.height ? y - bulle.offsetHeight - 12 : y + 18) + 'px';
  };
  function brancherBulle(el, html) {
    el.addEventListener('pointerenter', (e) => {
      if (e.buttons) return;
      // le pion survolé passe au premier plan : toute son icône répond, même s'il en chevauche un autre
      if (el.parentNode.lastElementChild !== el) el.parentNode.appendChild(el);
      bulle.innerHTML = html(); bulle.hidden = false; placerBulle(e);
    });
    el.addEventListener('pointermove', (e) => { if (e.buttons) bulle.hidden = true; else if (!bulle.hidden) placerBulle(e); });
    el.addEventListener('pointerleave', () => { bulle.hidden = true; });
    el.addEventListener('pointerdown', () => { bulle.hidden = true; });
  }
  // Ce qu'un type a de particulier (vue longue, discrétion), lu dans donnees/types-pions.json.
  const ficheType = (type) => { for (const fam of Object.values(types || {})) if (fam && typeof fam === 'object' && fam[type]?.nom) return fam[type]; return null; };
  const particularites = (f) => {
    const t = ficheType(f.type); if (!t) return '';
    return [t.vue_m ? `voit à ${t.vue_m.toLocaleString('fr-FR')} m` : '', t.discret ? 'difficile à repérer' : ''].filter(Boolean).join(', ');
  };
  const bulleForce = (f) => {
    const tr = mots(f);
    const bord = (passagers.get(f.id) || []).map((p) => `${p.nom} (${p.effectif_texte})`).join(' ; ');
    // sa bataille, à la teinte de son liseré : dit aussi si la troupe en est le chef ou en est détachée
    const bat = batDe.get(f.id), enBat = bat?.membres.find((x) => x.id === f.id);
    const ligneBat = bat ? `<span class="bat" style="--bat:${bat.teinte}">Bataille : ${esc(bat.nom)}${bat.chef?.pion === f.id ? ' — son chef marche avec elle' : ''}${enBat?.detachee ? ' <i class="note">(détachée)</i>' : ''}</span>` : '';
    return `<strong>${esc(f.nom)}</strong><span class="type">${esc(f.type_nom)}</span>` + ligneBat
      + [f.commandant, f.effectif_texte, f.etat].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('')
      + (f.nouvelles ? `<span class="note">Nouvelles datées : ${esc(f.nouvelles)}. Elle a pu bouger, se battre ou fondre depuis.</span>` : '')
      + (f.combat ? `<span class="combat">${MOT_COMBAT[f.combat]}</span>` : '')
      + (surRempart(f) ? `<span>🏰 Sur le rempart${tourTenue(f) ? ' : ' + esc(tourTenue(f).nom) : ''}</span>` : '')
      + ((f.consigne || f.fiche?.consigne)?.libelle ? `<span title="Personne ne lui a rien ordonné : elle applique sa consigne permanente. Tout ordre la remplace.">📜 Sans ordre : ${esc((f.consigne || f.fiche.consigne).libelle)}</span>` : '')
      + (bord ? `<span>À bord : ${esc(bord)}</span>` : '')
      + (particularites(f) ? `<span>👁️ ${esc(particularites(f))}</span>` : '')
      + (equipDe(f).length ? `<span>${esc(texteEquip(f))}</span>` : porteEngins(f) ? '<span class="note">sans engin de siège</span>' : '')
      + (tr?.etat?.length ? `<span class="pastilles">${rendreHtml(tr.etat)}</span>` : '')
      + (f.a_moi || arbitre ? '' : `<span class="note">Aux ordres de ${esc(etat.sieges[f.joueur]?.nom || f.joueur || '—')}</span>`);
  };
  // La bulle d'une bataille (au survol du fanion) : son nom, son chef, ses troupes.
  const bulleBataille = (b) => `<strong>${esc(b.nom)}</strong><span class="type">Bataille${b.siege && etat.sieges[b.siege] ? ' — ' + esc(etat.sieges[b.siege].nom) : ''}</span>`
    + `<span>${cmdNommes.get(b.id) ? 'Commandant : ' + esc(cmdNommes.get(b.id).nom) + ' <i class="note">(' + esc(cmdNommes.get(b.id).titre) + ')</i>' : 'Chef : ' + esc(b.chef?.nom || '—')}${forces.get(b.chef?.pion) ? ', avec ' + esc(forces.get(b.chef.pion).nom) : ''}</span>`
    + (b.membres || []).map((m) => `<span>· ${esc(m.nom)}${m.detachee ? ' <i class="note">(détachée)</i>' : ''}</span>`).join('')
    + (bataillePour(b.id) && !lectureSeule() ? '<span class="note">Cliquer le fanion : un ordre pour toute la bataille</span>' : '');
  const bulleObs = (o) => `<strong>${esc(o.titre)}</strong><span class="type">Observation — ${esc(o.certitude)}${o.vu_au_tour != null && o.age_heures ? `, vue il y a ${esc(o.age)}` : ''}</span>`
    + `<span>${esc(o.estimation)}</span><span class="note">${esc(o.source)}${o.age ? ', il y a ' + esc(o.age) : ''}</span>`;

  // Au combat : l'arbitre l'écrit sur le pion (`engage` : « melee » ou « tir »), ou sur un de ses postes au château.
  // À défaut, on le lit dans la posture. Seules ces unités clignotent en rouge sur la carte.
  const POSTURE_COMBAT = /(^|[^a-zà-ÿ])(au contact|aux prises|en mêlée|au combat|à l'assaut|donne l'assaut|sous le tir|sous les traits|tire|tirent|charge|chargent)(?![a-zà-ÿ])/i;
  const engageDe = (o, posture) => {
    const e = String(o?.engage || '').toLowerCase();
    const texte = String(posture ?? o?.posture ?? '').toLowerCase();
    // Une posture explicitement calme prime sur un ancien marqueur de combat.
    if (/\bau repos\b|\ben repos\b|\bretir[ée]e?\b/.test(texte)) return null;
    const traces = [o?.combat_au_tour, o?.combat_arbitre_au_tour].filter(Number.isFinite);
    if (e && traces.length && Math.max(...traces) < Number(partie.tour)) return null;
    if (e) return /tir/.test(e) ? 'tir' : 'melee';
    if ((posture || '').length > 90) return null;      // un long récit cite des combats passés ou voisins : on ne devine pas
    const m = POSTURE_COMBAT.exec(posture || '');
    return m ? (/tir|trait/i.test(m[2]) ? 'tir' : 'melee') : null;
  };
  const MOT_COMBAT = { melee: '⚔️ Au combat', tir: '🏹 Au tir' };
  function marquerCombat(el, genre) { if (genre) el.classList.add('au-combat', 'combat-' + genre); }
  // La taille d'un pion dit ce qu'il est : un personnage est nettement plus petit qu'une troupe, un dragon un peu plus gros.
  const ECHELLE_PION = { personne: 0.62, agents: 0.8, dragon: 1.22 };
  const REDUCTION_PION = 0.92;      // tous les pions sont un peu plus petits sur la carte (leur icône, elle, a grossi dans pions/generer.py)
  const echellePion = (genre) => REDUCTION_PION * (ECHELLE_PION[genre] || 1);
  const aNom = new Set();      // les marques dont le nom ne paraît qu'au survol
  const pions = new Map();
  const passagers = new Map(); // navire -> pions à son bord
  // (les pions sont posés par des fonctions : « appliquerEtat » les rejoue quand l'état change en cours de tour)
  function poserPions() {
    for (const m of pions.values()) { aNom.delete(m); carte.retirerMarque(m); }
    pions.clear(); passagers.clear();
    for (const f of etat.forces) if (f.a_bord_de) passagers.set(f.a_bord_de, [...(passagers.get(f.a_bord_de) || []), f]);
    for (const f of etat.forces) poserPion(f);
  }
  function poserPion(f) {
    if (!f.lieu || f.a_bord_de || ['détruite', 'détruit', 'hors jeu'].includes(String(f.etat || '').toLowerCase())) return; // une épave reste dans la vérité, pas comme unité active sur la carte
    const m = carte.marque(carte.gPions, f.x, f.y);
    m.ecart = true; m.ancre = f.id; m.echelle = echellePion(f.categorie);
    m.el.setAttribute('class', `pion ${f.a_moi ? 'mien' : 'autre'}${(f.camp || etat.camp) === 'verts' ? ' camp-verts' : ''}`);      // camp-verts : chiffre d'effectif vert (rouge pour les Noirs)
    if (troupeDe(f)) m.el.setAttribute('data-siege', f.joueur);      // les troupes d'un siège se reconnaissent à leur teinte (style.css)
    m.el.setAttribute('data-prise', '1');
    m.el.setAttribute('tabindex', '0');
    m.el.setAttribute('role', 'button');
    m.el.setAttribute('aria-label', `${f.nom}${f.commandant ? ', ' + f.commandant : ''}`);
    m.el.style.setProperty('--c', couleurDe(f.joueur));
    const aBord = passagers.get(f.id)?.length;
    const tr = mots(f);
    // sa bataille : un liseré à la teinte de la bataille autour du pion (en pointillé si la troupe est détachée), et un fanion sur la troupe du chef
    const bat = batDe.get(f.id), detachee = !!bat?.membres.find((x) => x.id === f.id)?.detachee;
    if (bat) { m.el.classList.add('en-bataille'); m.el.style.setProperty('--bat', bat.teinte); }
    const L = T / 2 + 8;
    const rL = (cl) => `<rect class="${cl}" x="${-T / 2 - 5.5}" y="${-T / 2 - 5.5}" width="${T + 11}" height="${T + 11}" rx="6"/>`;
    const lisere = bat ? rL('lisere-fond') + rL('lisere' + (detachee ? ' detachee' : '')) : '';
    const nomme = bat ? cmdNommes.get(bat.id) : null;      // un commandant nommé : son écu à la place du fanion (même prise, même clic)
    const fanion = bat && bat.chef?.pion === f.id ? (nomme
      ? `<g class="fanion nomme" transform="translate(${L + 4},10)"><rect class="prise" x="-5" y="-25" width="26" height="31"/><image href="${ecuCmd(nomme)}" x="-4" y="-24" width="24" height="28"/></g>`
      : `<g class="fanion" transform="translate(${L + 4},10)"><rect class="prise" x="-4" y="-22" width="20" height="26"/><path class="hampe" d="M0 2V-19"/><path class="toile" d="M0-19L14-14.5L0-10Z"/></g>`) : '';
    const bord = tr?.etat?.length && tr.pire && !['bon', 'neutre'].includes(tr.pire) && tr.couleur_pire
      ? `<rect x="${-T / 2 - 1.5}" y="${-T / 2 - 1.5}" width="${T + 3}" height="${T + 3}" rx="4" fill="none" stroke="${esc(tr.couleur_pire)}" stroke-width="3"/>` : '';
    // les cavaliers du souverain : un cheval et leur nombre, sur le pion avec lequel il se tient
    const cavMain = etat.cavaliers && etat.chef?.pion === f.id
      ? `<g class="cavaliers-main" transform="translate(${-L - 2},${-L + 4})"><title>${etat.cavaliers.libres} cavalier(s) libre(s) sur ${etat.cavaliers.total} auprès de vous${etat.cavaliers.en_course?.length ? ` ; ${etat.cavaliers.en_course.length} en course` : ''}</title><rect x="-13" y="-10" width="30" height="19" rx="9"/><image href="/pions/${etat.camp}/eclaireurs.svg" x="-12" y="-9" width="14" height="17"/><text class="n" x="10" y="4">${etat.cavaliers.libres}</text></g>` : '';
    m.el.innerHTML = HALO + lisere + corpsPion(f, f.categorie) + bord + fanion
      + (f.effectif ? `<g class="effectif" transform="translate(0,${T / 2 - 3})"><rect x="-15" y="-7" width="30" height="13" rx="3"/><text y="3.5">${abrege(f.effectif)}</text></g>` : '')
      + (aBord ? `<g class="a-bord" transform="translate(${-T / 2 + 2},${-T / 2 + 2})"><circle r="8"/><text y="3.5">+${aBord}</text></g>` : '')
      + (surRempart(f) ? `<g class="sur-rempart" transform="translate(${T / 2 - 3},${T / 2 - 4})"><title>Sur le rempart${tourTenue(f) ? ' : ' + esc(tourTenue(f).nom) : ''}</title><rect x="-9" y="-8" width="18" height="15" rx="3"/><path d="M-6 4V-4H-3.5V-1.5H-1.2V-4H1.2V-1.5H3.5V-4H6V4Z"/></g>` : '')
      + equipDe(f).map((e, i) => `<g class="engin" transform="translate(${-T / 2 - 9},${-T / 2 + 9 + i * 17})"><title>${esc(e.nom + (e.permet ? ' : ' + e.permet : ''))}</title><circle r="8.5"/><text y="4">${esc(e.emoji)}</text></g>`).join('')
      + `<text class="nom" y="${T / 2 + 22}">${esc(f.nom)}</text><g class="ordres-donnes" transform="translate(${T / 2 - 2},${-T / 2 + 2})"></g>`;
    const nom = m.el.querySelector('text.nom');
    carte.nomDerriere(m, 'de-pion');
    // le nom ne se montre qu'au survol (le pointeur à moins d'une trentaine de pixels du pion : voir « nomsAuSurvol ») ou quand le pion est choisi
    m.nomVisible = () => { nom.style.display = m.el.classList.contains('choisi') || m.survol ? '' : 'none'; };
    aNom.add(m);
    m.el.addEventListener('pointerenter', () => { m.survol = true; m.nomVisible(carte.vue.k); });
    // (la sortie du pion ne cache pas le nom : c'est la distance au pointeur qui décide, voir nomsAuSurvol)
    // un pion qui a des postes au château : c'est le poste qui dit s'il se bat, quand l'arbitre l'a précisé
    { const pd = postesDe.get(f.id), parPoste = pd && [pd.chef, ...pd.autres].some((p) => p.engage);
      f.combat = parPoste ? engageDe(pd.chef) || null : engageDe(f.fiche, f.etat);
      marquerCombat(m.el, f.combat); }
    pions.set(f.id, m);
    m.classeBase = m.el.getAttribute('class');      // ce que la pose donne ; le reste (désigné, allumé…) est repris si le pion est reposé
    brancherPion(m.el, f);
    brancherBulle(m.el, () => bulleForce(f));
    const elFanion = m.el.querySelector('.fanion');
    if (elFanion) {
      // la bulle dit la bataille tant que le pointeur est sur le fanion, puis redit la troupe
      elFanion.addEventListener('pointerenter', (e) => { if (e.buttons) return; bulle.innerHTML = bulleBataille(bat); bulle.hidden = false; placerBulle(e); });
      elFanion.addEventListener('pointerleave', () => { if (!bulle.hidden) bulle.innerHTML = bulleForce(f); });
    }
  }
  poserPions();
  const marquesObs = new Map();
  // ------------------------------------------------ l'aplat de puissance
  // Chaque troupe occupe une surface exactement proportionnelle à sa puissance (effectif × mêlée du type), et aucune
  // surface n'en recouvre une autre. Toutes les troupes s'étendent ensemble, à la même vitesse, case par case sur une
  // grille : chacune prend les cases libres les plus proches d'elle jusqu'à avoir son compte. Deux troupes amies qui
  // se touchent se fondent en une tache ; là où une tache rencontre l'ennemi, elle s'arrête : c'est le front.
  let peindrePuissance = () => {};      // repeint l'aplat (rejoué quand l'état change en cours de tour)
  if (!km) {
    const PAS = 10, M2_PAR_POINT = 125;          // mètres par case ; mètres carrés par point de puissance
    const melee = (type) => types?.troupes?.[type]?.melee || 2;
    // Deux batailles, deux calques : le sol (les troupes), et le ciel (les dragons et ce qui les abat, les batteries
    // de scorpions). Chacun a ses taches et ses fronts, dans une teinte voisine de celle du camp.
    const DRAGON = (taille) => 80 * taille ** 2, BATTERIE = (engins) => 250 * engins;
    const sources = () => {
    const sol = [], ciel = [];
    for (const p of etat.forces) {
      if (p.x == null || p.a_bord_de || /abattu|rendu|déroute|détruit/i.test(p.etat || '')) continue;
      const camp = p.camp === 'verts' ? 1 : 0;
      if (p.categorie === 'dragon') ciel.push({ x: p.x, y: p.y, camp, force: DRAGON(p.fiche?.taille || 3) });
      else if (p.fiche?.engins) ciel.push({ x: p.x, y: p.y, camp, force: BATTERIE(p.fiche.engins) });
      else if (p.effectif) sol.push({ x: p.x, y: p.y, camp, force: p.effectif * melee(p.type) });
    }
    for (const o of etat.observations) {
      if (o.x == null || !o.lieu) continue;
      const adverse = etat.camp === 'verts' ? 0 : 1;
      if (o.genre === 'engin') {
        const e = /(\d+)\s*engins/i.exec(o.estimation || '');
        if (e && !/hors d'usage|abandonn|détruit/i.test(o.estimation)) ciel.push({ x: o.x, y: o.y, camp: adverse, force: BATTERIE(Number(e[1])) });
        continue;
      }
      if (o.genre === 'dragon') { if (!/sans cavalier|abattu/i.test(o.estimation || '')) ciel.push({ x: o.x, y: o.y, camp: adverse, force: DRAGON(3) }); continue; }
      const est = /(\d[\d\s]*)\s*hommes/i.exec(o.estimation || '');
      const n = est ? Number(est[1].replace(/\D/g, '')) : 0;
      if (!n || /désarmés|rendu/i.test(o.estimation)) continue;
      const type = (/\/([a-z0-9-]+)\.svg$/.exec(o.dessin || '') || [])[1];
      sol.push({ x: o.x, y: o.y, camp: adverse, force: n * melee(type) });
    }
    return { sol, ciel };
    };
    const gPuissance = svg('g', { class: 'puissance' }, carte.gMonde);
    carte.gMonde.insertBefore(gPuissance, carte.gTraces);
    if (carte.gFosse) carte.gMonde.insertBefore(carte.gFosse, carte.gTraces);      // la Fosse aux Dragons, au-dessus de la teinte des camps
    const peindre = (sources, teintes, classe) => {
      if (!sources.length) return;
      const MARGE = 600;
      const x0 = Math.min(...sources.map((u) => u.x)) - MARGE, y0 = Math.min(...sources.map((u) => u.y)) - MARGE;
      const L = Math.ceil((Math.max(...sources.map((u) => u.x)) + MARGE - x0) / PAS), H = Math.ceil((Math.max(...sources.map((u) => u.y)) + MARGE - y0) / PAS);
      const a_qui = new Int16Array(L * H).fill(-1);
      // un tas binaire de (distance, case, troupe) : la plus petite distance sort la première, donc tout le monde avance de front
      const tas = [];
      const pousser = (d, c, u) => { let i = tas.length; tas.push([d, c, u]); while (i) { const p = (i - 1) >> 1; if (tas[p][0] <= d) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } };
      const tirer = () => {
        const tete = tas[0], dernier = tas.pop();
        if (tas.length) { tas[0] = dernier; let i = 0; for (;;) { let k = i; const g = 2 * i + 1, dr = g + 1; if (g < tas.length && tas[g][0] < tas[k][0]) k = g; if (dr < tas.length && tas[dr][0] < tas[k][0]) k = dr; if (k === i) break; [tas[k], tas[i]] = [tas[i], tas[k]]; i = k; } }
        return tete;
      };
      sources.forEach((u, i) => {
        u.reste = Math.max(1, Math.round((u.force * M2_PAR_POINT) / (PAS * PAS)));
        u.vu = new Uint8Array(L * H);
        u.cx = (u.x - x0) / PAS; u.cy = (u.y - y0) / PAS;
        const c = Math.floor(u.cy) * L + Math.floor(u.cx);
        u.vu[c] = 1; pousser(0, c, i);
      });
      while (tas.length) {
        const [, c, i] = tirer(), u = sources[i];
        if (!u.reste) continue;
        const occupant = a_qui[c];
        if (occupant === -1) { a_qui[c] = i; u.reste--; }
        else if (sources[occupant].camp !== u.camp) continue;        // l'ennemi tient la case : on ne passe pas
        const cx = c % L, cy = (c - cx) / L;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= L || ny >= H) continue;
          const n = ny * L + nx;
          if (u.vu[n]) continue;
          u.vu[n] = 1;
          pousser(Math.hypot(nx + 0.5 - u.cx, ny + 0.5 - u.cy), n, i);
        }
      }
      for (const u of sources) u.vu = null;
      // le tracé : on adoucit la grille (trois flous), puis on en tire des contours vectoriels, nets à tout zoom.
      // Un point est rouge si le rouge y domine le vert et le vide, vert de même : les deux contours se confondent
      // le long du front, sans trou ni recouvrement.
      const flou = (src) => {
        let a = src;
        for (let passe = 0; passe < 3; passe++) {
          const h = new Float32Array(L * H), v = new Float32Array(L * H);
          for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { const c = y * L + x; h[c] = (a[c] + a[x > 0 ? c - 1 : c] + a[x < L - 1 ? c + 1 : c]) / 3; }
          for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { const c = y * L + x; v[c] = (h[c] + h[y > 0 ? c - L : c] + h[y < H - 1 ? c + L : c]) / 3; }
          a = v;
        }
        return a;
      };
      const plein = [new Float32Array(L * H), new Float32Array(L * H)];
      for (let c = 0; c < L * H; c++) if (a_qui[c] !== -1) plein[sources[a_qui[c]].camp][c] = 1;
      const doux = plein.map(flou);
      const contour = (k) => {
        const moi = doux[k], autre = doux[1 - k];
        const phi = (c) => moi[c] - Math.max(autre[c], 1 - moi[c] - autre[c]);
        const points = new Map(), liens = new Map();
        const lier = (a, b) => { (liens.get(a) || liens.set(a, []).get(a)).push(b); (liens.get(b) || liens.set(b, []).get(b)).push(a); };
        const monde = (gx, gy) => [x0 + (gx + 0.5) * PAS, y0 + (gy + 0.5) * PAS];
        for (let y = 0; y < H - 1; y++) for (let x = 0; x < L - 1; x++) {
          const c = y * L + x, hg = phi(c), hd = phi(c + 1), bd = phi(c + L + 1), bg = phi(c + L);
          const cas = (hg > 0 ? 8 : 0) | (hd > 0 ? 4 : 0) | (bd > 0 ? 2 : 0) | (bg > 0 ? 1 : 0);
          if (cas === 0 || cas === 15) continue;
          const T = c * 2, B = (c + L) * 2, G = c * 2 + 1, D = (c + 1) * 2 + 1;
          if (!points.has(T) && (hg > 0) !== (hd > 0)) points.set(T, monde(x + hg / (hg - hd), y));
          if (!points.has(B) && (bg > 0) !== (bd > 0)) points.set(B, monde(x + bg / (bg - bd), y + 1));
          if (!points.has(G) && (hg > 0) !== (bg > 0)) points.set(G, monde(x, y + hg / (hg - bg)));
          if (!points.has(D) && (hd > 0) !== (bd > 0)) points.set(D, monde(x + 1, y + hd / (hd - bd)));
          for (const [a, b] of { 1: [[G, B]], 2: [[B, D]], 3: [[G, D]], 4: [[T, D]], 5: [[T, D], [G, B]], 6: [[T, B]], 7: [[T, G]], 8: [[T, G]], 9: [[T, B]], 10: [[T, G], [B, D]], 11: [[T, D]], 12: [[G, D]], 13: [[B, D]], 14: [[G, B]] }[cas]) lier(a, b);
        }
        // on enchaîne les segments en boucles, puis on arrondit chaque boucle (deux passes de Chaikin)
        const vus = new Set(); let d = '';
        for (const depart of liens.keys()) {
          if (vus.has(depart)) continue;
          let boucle = [], avant = -1, ici = depart;
          while (ici !== undefined && !vus.has(ici)) { vus.add(ici); boucle.push(points.get(ici)); const suite = liens.get(ici).find((n) => n !== avant && !vus.has(n)); avant = ici; ici = suite; }
          if (boucle.length < 4) continue;
          for (let passe = 0; passe < 2; passe++) {
            const n = boucle.length, lisse = [];
            for (let i = 0; i < n; i++) { const p = boucle[i], q = boucle[(i + 1) % n]; lisse.push([0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]], [0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]]); }
            boucle = lisse;
          }
          d += 'M' + boucle.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
        }
        return d;
      };
      teintes.forEach((teinte, k) => { const d = contour(k); if (d) svg('path', { class: 'tache ' + classe, d, fill: teinte, stroke: teinte, 'fill-rule': 'evenodd' }, gPuissance); });
    };
    peindrePuissance = () => {
      const { sol, ciel } = sources();
      gPuissance.replaceChildren();
      peindre(sol, ['#8f1626', '#2f6b45'], 'sol');
      peindre(ciel, ['#c2408f', '#1c86a8'], 'ciel');
    };
    peindrePuissance();
  }

  function poserObservations() {
    for (const m of marquesObs.values()) { aNom.delete(m); carte.retirerMarque(m); }
    marquesObs.clear();
    for (const o of etat.observations) poserObservation(o);
  }
  function poserObservation(o) {
    if (!o.lieu) return;
    const m = carte.marque(carte.gObservations, o.x, o.y);
    m.ecart = true; m.ancre = o.id; m.echelle = echellePion(o.genre);
    const certitude = o.certitude.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase();
    // hors de combat : l'arbitre l'écrit dans la posture (prisonniers, déroute, engins abandonnés ou détruits)
    const horsCombat = /prisonnier|désarmé|rendu|déroute|dispersé|abandonn|hors d'usage|détruit/i.test(o.estimation || '');
    // vue ce tour (pas un souvenir ni un rapport daté) : le pion se montre plein, même sans contact ; l'estompage ne dit que l'ancienneté ou le doute (vu_au_tour quand le serveur le donne, sinon l'âge)
    m.el.setAttribute('class', `obs ${certitude}${(o.vu_au_tour != null ? o.vu_au_tour === etat.partie?.tour : !(o.age_heures > 0)) ? ' du-tour' : ''}${horsCombat ? ' hors-combat' : ''}`);
    m.el.setAttribute('data-prise', '1');
    m.el.setAttribute('tabindex', '0');
    m.el.setAttribute('role', 'button');
    m.el.setAttribute('aria-label', `Observation : ${o.titre}, ${o.certitude}`);
    const doute = o.certitude === 'douteux' || o.certitude === 'rumeur' ? `<text class="doute" x="${T / 2 - 4}" y="${-T / 2 + 6}">?</text>` : '';
    // l'effectif estimé, lu dans l'estimation (« environ 260 hommes », « 6 engins ») : ~ quand ce n'est pas un compte sûr
    const est = /(environ\s+)?(\d[\d\s]*)\s*(hommes|engins|nefs)/i.exec(o.estimation || '');
    const nEst = est ? Number(est[2].replace(/\D/g, '')) : 0;
    const flou = est && (est[1] || o.certitude !== 'confirmé');
    const effectifObs = nEst ? `<g class="effectif" transform="translate(0,${T / 2 - 3})"><rect x="-17" y="-7" width="34" height="13" rx="3"/><text y="3.5">${est[3].toLowerCase() === 'hommes' ? '' : '×'}${flou ? '~' : ''}${abrege(nEst)}</text></g>` : '';
    m.el.innerHTML = (o.dessin ? `<rect class="voile" x="${-T / 2 - 2}" y="${-T / 2 - 2}" width="${T + 4}" height="${T + 4}" rx="5"/>` : '')
      + corpsPion(o, o.genre) + effectifObs + doute + (horsCombat ? `<g class="drapeau" transform="translate(${-T / 2 + 2},${-T / 2 + 2})"><title>Hors de combat</title><circle r="7"/><path d="M-2.5 4V-4H3.5L2 -1.5L3.5 1H-2.5"/></g>` : '') + `<text class="nom" y="${T / 2 + 14}">${esc(o.titre)}</text>`;
    const nom = m.el.querySelector('text.nom');
    carte.nomDerriere(m, 'de-obs' + (horsCombat ? ' hors-combat' : ''));
    m.afficherNom = (oui) => { nom.style.display = oui ? '' : 'none'; };
    m.nomVisible = () => m.afficherNom(!!m.survol);
    aNom.add(m);
    m.afficherNom(false);
    { const pd = postesDe.get(o.id), parPoste = pd && [pd.chef, ...pd.autres].some((p) => p.engage);
      o.combat = horsCombat ? null : parPoste ? engageDe(pd.chef) : engageDe(o, (o.estimation || '').split(' — ').pop());
      marquerCombat(m.el, o.combat); }
    marquesObs.set(o.id, m);
    m.classeBase = m.el.getAttribute('class');
    brancherBulle(m.el, () => bulleObs(o));
    m.el.addEventListener('click', () => choisirObservation(o));
    m.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choisirObservation(o); } });
    m.el.addEventListener('pointerenter', () => { m.survol = true; m.afficherNom(true); });
  }
  poserObservations();
  // ------------------------------------------------ d'où vient chaque pion : la trace de son déplacement du tour d'avant
  // Un trait fin, de la place du pion au début du tour d'avant jusqu'à sa place d'aujourd'hui. Les places du
  // début du tour d'avant viennent du serveur : `etat.avant` ({ tour, forces: { id: [x, y] }, observations: { id: [x, y] } }),
  // tiré d'un instantané. S'il manque, la page se rabat sur ce qu'elle a noté elle-même au début de chaque tour
  // (stockage du navigateur) ; elle note aussi le début du tour en cours, pour les zones publiées en cours de tour.
  const gVenues = svg('g', { class: 'venues' }, carte.gTraces);
  const cleVenues = `venues-${etat.partie?.id || ''}-${etat.echelle?.id || ''}-${siege}`;
  const placesDuJour = () => {
    const p = {};
    for (const [id, f] of forces) if (f.x != null && f.y != null && !f.a_bord_de) p['f:' + id] = [Math.round(f.x), Math.round(f.y)];
    for (const [id, o] of observations) if (o.x != null && o.y != null) p['o:' + id] = [Math.round(o.x), Math.round(o.y)];
    return p;
  };
  const calculerVenues = () => {
    let m = null;
    try { m = JSON.parse(localStorage.getItem(cleVenues) || 'null'); } catch { /* stockage refusé */ }
    // ce que le serveur sait du début du tour d'avant (un instantané) passe devant la mémoire du navigateur
    let duServeur = null;
    if (etat.avant?.tour === partie.tour - 1) {
      duServeur = {};
      for (const [id, q] of Object.entries(etat.avant.forces || {})) duServeur['f:' + id] = q;
      for (const [id, q] of Object.entries(etat.avant.observations || {})) duServeur['o:' + id] = q;
    }
    if (m?.tour === partie.tour) return duServeur ? { ...m, avant: duServeur } : m;      // même tour : on garde les places notées à son début
    const neuf = { tour: partie.tour, debut: placesDuJour(), avant: duServeur || (m?.tour === partie.tour - 1 ? m.debut : null) };
    try { localStorage.setItem(cleVenues, JSON.stringify(neuf)); } catch { /* stockage refusé */ }
    return neuf;
  };
  let memoireVenues = calculerVenues(), venuesARefaire = false;      // refaite sur place quand le tour change (changerDeTour)
  function poserVenues() {
    gVenues.replaceChildren();
    const seuil = km ? 1 : 25;
    for (const [cle, q] of Object.entries(placesDuJour())) {
      const loin = (a) => Array.isArray(a) && Math.hypot(a[0] - q[0], a[1] - q[1]) > seuil;
      // d'abord ce qui a bougé depuis le début de ce tour (une zone publiée en cours de tour), sinon pendant le tour d'avant
      const d = loin(memoireVenues.debut?.[cle]) ? memoireVenues.debut[cle] : loin(memoireVenues.avant?.[cle]) ? memoireVenues.avant[cle] : null;
      if (!d) continue;
      // la trace prend la teinte de la bataille de la troupe (sur un fond clair, pour rester lisible de nuit)
      const teinte = cle.startsWith('f:') ? batDe.get(cle.slice(2))?.teinte : null;
      const classe = 'venue' + (cle.startsWith('o:') ? ' obs' : '') + (teinte ? ' de-bataille' : '');
      svg('path', { class: classe + ' fond', d: `M${d[0]} ${d[1]}L${q[0]} ${q[1]}` }, gVenues);
      svg('path', { class: classe, d: `M${d[0]} ${d[1]}L${q[0]} ${q[1]}`, ...(teinte ? { style: `stroke:${teinte}` } : {}) }, gVenues);
    }
  }
  poserVenues();
  // ------------------------------------------------ le château : son plan, et les détachements à leurs postes
  const SEUIL_POSTES = 0.9;      // pixels par mètre à partir desquels chaque détachement a son pion
  const majPostes = [];
  const marquesPostes = [];      // les pions des détachements
  let planChateau = null;
  if (dChateau?.plan?.monde) planChateau = poserChateau({ carte, svg, d: dChateau, Z });
  // LE VIEUX SEPTUAIRE (donnees/septuaire.json) : un second plan, dessiné comme le château, avec son bouton (touche S)
  if (!km) lire('/donnees/septuaire.json').then((plan) => {
    for (const l of plan?.lieux || []) l.point ??= pointLieu(plan, l);
    poserChateau({ carte, svg, d: { plan, lieux: {}, troupes: [] }, Z, bouton: { id: 'bouton-septuaire', texte: '✶ Septuaire', titre: 'Zoomer sur le vieux septuaire, sur la colline de Visenya (touche S)', touche: 's' } });
  }).catch(() => {});
  function poserPostes() {
    for (const m of marquesPostes) { aNom.delete(m); carte.retirerMarque(m); }
    marquesPostes.length = 0;
    majPostes.length = 0;
    if (!dChateau?.plan?.monde) return;
    for (const [id, pd] of postesDe) {
      const f = forces.get(id), o = f ? null : observations.get(id), parent = f ? pions.get(id) : marquesObs.get(id);
      if (!parent) continue;
      parent.el.dataset.niveau = pd.chef.niveau;      // le niveau où se tient le pion : la vue de l'autre niveau l'estompe (style.css)
      pd.autres.forEach((p, i) => {
        const m = carte.marque(f ? carte.gPions : carte.gObservations, p.point[0], p.point[1], (k) => k / Z >= SEUIL_POSTES);
        marquesPostes.push(m);
        m.ecart = true; m.ancre = `${id}#${i}`; m.echelle = echellePion(f ? f.categorie : o.genre);
        m.el.setAttribute('class', (f ? `pion ${f.a_moi ? 'mien' : 'autre'}${(f.camp || etat.camp) === 'verts' ? ' camp-verts' : ''}` : parent.el.getAttribute('class')) + ' detachement');
        if (f && troupeDe(f)) m.el.setAttribute('data-siege', f.joueur);
        m.el.setAttribute('data-prise', '1'); m.el.dataset.niveau = p.niveau;
        if (f) m.el.style.setProperty('--c', couleurDe(f.joueur));
        m.el.innerHTML = (o?.dessin ? `<rect class="voile" x="${-T / 2 - 2}" y="${-T / 2 - 2}" width="${T + 4}" height="${T + 4}" rx="5"/>` : '') + corpsPion(f || o, f ? f.categorie : o.genre)
          + (p.effectif ? `<g class="effectif" transform="translate(0,${T / 2 - 3})"><rect x="-15" y="-7" width="30" height="13" rx="3"/><text y="3.5">${abrege(p.effectif)}</text></g>` : '')
          + `<text class="nom" y="${T / 2 + (f ? 22 : 14)}">${esc(f ? f.nom : o.titre)}</text>`;
        { const nomD = m.el.querySelector('text.nom'); m.nomVisible = () => { nomD.style.display = m.survol ? '' : 'none'; }; m.nomVisible(); aNom.add(m); }
        carte.nomDerriere(m, f ? 'de-pion' : 'de-obs');
        brancherBulle(m.el, () => (f ? bulleForce(f) : bulleObs(o)) + `<span class="note">Détachement${p.effectif ? ' de ' + p.effectif : ''} : ${esc(p.nom_lieu)}${p.note ? ' — ' + esc(p.note) : ''}</span>`);
        m.el.addEventListener('click', () => { if (o) choisirObservation(o); else if (f.a_moi) choisirUnite(id); });
        marquerCombat(m.el, [pd.chef, ...pd.autres].some((q) => q.engage) ? engageDe(p) : (f || o).combat);
      });
      // de près, le pion principal ne compte que les hommes de son poste ; de loin, toute la troupe
      const t = f && pd.autres.length && pd.chef.effectif ? parent.el.querySelector('.effectif text') : null;
      if (t) majPostes.push((pres) => { t.textContent = abrege(pres ? pd.chef.effectif : f.effectif); });
    }
  }
  poserPostes();
  // Le fil rouge : chaque troupe engagée est reliée à l'ennemi engagé le plus proche, s'il est à portée (mêlée : 260 m ;
  // tir : 700 m). De près, le fil part du détachement qui se bat ; de loin, du pion de la troupe.
  const gFils = svg('g', { class: 'fils-combat' }, carte.gTraces);
  const PORTEE_FIL = { melee: 260, tir: 700 };
  function tracerFils(pres) {
    gFils.replaceChildren();
    const pts = [];
    const ajouter = (c, cote) => {
      if (c.x == null || c.a_bord_de) return;
      const pd = postesDe.get(c.id), places = pd ? [pd.chef, ...pd.autres] : [], parPoste = places.some((q) => q.engage);
      if (pres && pd) { for (const p of places) { const g = parPoste ? engageDe(p) : c.combat; if (g) pts.push({ x: p.point[0], y: p.point[1], cote, genre: g }); } }
      else { const g = c.combat || (parPoste ? engageDe(places.find((q) => q.engage)) : null); if (g) pts.push({ x: c.x, y: c.y, cote, genre: g }); }
    };
    for (const f of etat.forces) ajouter(f, f.camp || etat.camp || 'nous');
    for (const o of etat.observations) ajouter(o, campAdverse);
    const faits = new Set();
    for (const a of pts) {
      let b = null, dm = Infinity;
      for (const q of pts) {
        if (q.cote === a.cote) continue;
        const d = Math.hypot(q.x - a.x, q.y - a.y);
        if (d < dm && d <= Math.max(PORTEE_FIL[a.genre], PORTEE_FIL[q.genre])) { dm = d; b = q; }
      }
      if (!b || dm < 2) continue;
      const cle = [[a.x, a.y].join(','), [b.x, b.y].join(',')].sort().join('|');
      if (faits.has(cle)) continue;
      faits.add(cle);
      const tir = a.genre === 'tir' && b.genre === 'tir';
      svg('line', { class: 'fil-combat' + (tir ? ' fil-tir' : ''), x1: a.x, y1: a.y, x2: b.x, y2: b.y }, gFils);
    }
  }
  majPostes.push(tracerFils); tracerFils(false);
  // Les noms au survol : celui de chaque pion dont le pointeur est à moins de RAYON_NOM pixels du bord.
  const RAYON_NOM = 50, RAYON_DETAIL = 50;
  const nomsAuSurvol = (sx, sy) => {
    for (const m of aNom) {
      let pres = false;
      if (sx != null && m.el.style.display !== 'none') {
        const [px, py] = carte.versEcran(m.x, m.y), d = m.ancre != null ? carte.decalages.get(String(m.ancre)) : null;
        const demi = (T / 2) * (m.ecart ? carte.taillePion : 1) * (m.echelle || 1);
        pres = Math.hypot(sx - px - (d ? d[0] : 0), sy - py - (d ? d[1] : 0)) <= demi + RAYON_NOM;
      }
      if (pres !== !!m.survol) { m.survol = pres; m.nomVisible(); }
    }
  };
  // de même le détail d'un lieu du château (« des caves à la tour, porte du haut murée ») : à moins de RAYON_DETAIL pixels de son nom
  const detailsAuSurvol = (sx, sy) => {
    // le nom d'un lieu et son détail ne paraissent que si le pointeur est à moins de RAYON_DETAIL pixels du lieu ou de son étiquette
    for (const m of planChateau?.noms || []) {
      let pres = false;
      if (sx != null && m.el.style.display !== 'none') {
        const [px, py] = carte.versEcran(m.x, m.y), [lx, ly] = carte.versEcran(m.ptLieu[0], m.ptLieu[1]);
        pres = Math.min(Math.hypot(sx - px, sy - py), Math.hypot(sx - lx, sy - ly)) <= RAYON_DETAIL;
      }
      if (pres !== !!m.detail) { m.detail = pres; for (const t of m.el.querySelectorAll('text')) t.style.display = pres ? '' : 'none'; }
    }
  };
  const reperesAuSurvol = (sx, sy) => {
    for (const d of reperesDiscrets) {
      let pres = false;
      if (sx != null && d.m.el.style.display !== 'none') { const [px, py] = carte.versEcran(d.m.x, d.m.y); pres = Math.hypot(sx - px, sy - py) <= RAYON_DETAIL; }
      if (pres !== d.pres) { d.pres = pres; d.nomR.style.display = pres ? '' : 'none'; }
    }
  };
  carte.on('survol', (x, y) => { const p = carte.versEcran(x, y); nomsAuSurvol(...p); detailsAuSurvol(...p); reperesAuSurvol(...p); });
  // Le pointeur a quitté la carte (vers un panneau, la barre d'outils posée dessus, ou hors de la fenêtre) : plus rien n'est survolé.
  // On le constate sur le document entier : la sortie de #carte seule ne se déclenche pas toujours (outils et bulles posés par-dessus).
  const finSurvol = () => { nomsAuSurvol(null, null); detailsAuSurvol(null, null); reperesAuSurvol(null, null); bulle.hidden = true; };
  $('carte').addEventListener('pointerleave', finSurvol);
  document.addEventListener('pointermove', (e) => {
    const r = $('carte').getBoundingClientRect();
    const dehors = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom || !(e.target instanceof Element && e.target.closest('#carte'));
    if (dehors) finSurvol();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', finSurvol);
  window.addEventListener('blur', finSurvol);
  // Un personnage ne sort pas de la salle où il se tient : en s'écartant de ses voisins, son pion reste entre ses murs.
  let majEnclos = () => {};
  if (dChateau?.plan?.monde) majEnclos = () => {
    const [ox, oy] = dChateau.plan.monde.origine, sc = dChateau.plan.monde.echelle;
    const salles = dChateau.plan.lieux.filter((l) => l.forme?.rect && !l.hors_plan && ['batiment', 'cour', 'cave'].includes(l.genre))
      .map((l) => { const [x, y, w, h] = l.forme.rect; return { id: l.id, c: [ox + sc * x, oy - sc * (y + h), ox + sc * (x + w), oy - sc * y] }; });
    const salleDe = (m, poste) => {
      const parPoste = poste && salles.find((s) => s.id === poste);
      if (parPoste) return parPoste.c;
      let mieux = null, dMin = 45;      // dans une salle, ou à moins de 45 m de son mur
      for (const s of salles) {
        const dx = Math.max(s.c[0] - m.x, 0, m.x - s.c[2]), dy = Math.max(s.c[1] - m.y, 0, m.y - s.c[3]), d = Math.hypot(dx, dy);
        if (d < dMin) { dMin = d; mieux = s.c; }
      }
      return mieux;
    };
    for (const o of etat.observations) { const m = marquesObs.get(o.id); if (m && o.genre === 'personne') m.enclos = salleDe(m, postesDe.get(o.id)?.chef.lieu); }
    for (const f of etat.forces) { const m = pions.get(f.id); if (m && f.categorie === 'personne') m.enclos = salleDe(m, postesDe.get(f.id)?.chef.lieu); }
    carte.ecarter();
  };
  majEnclos();
  // le feu dans la ville : quartiers qui brûlent et foyers posés par l'arbitre (page/feu.js)
  let feuxPoses = km ? null : poserFeux({ carte, svg, feux: etat.feux, secteurs, brancherBulle });
  if (PHOTO) {      // la photo : tout le donjon dans le cadre, chaque pion avec son nom
    const cadrerPhoto = () => { if (planChateau?.cadre) carte.cadrer(...planChateau.cadre, 30); for (const m of aNom) { m.survol = true; m.nomVisible(); } for (const m of planChateau?.noms || []) m.el.querySelector('text').style.display = ''; document.documentElement.dataset.photo = 'prete'; };
    setTimeout(cadrerPhoto, 600); setTimeout(cadrerPhoto, 2500);
  }
  let presChateau = null;
  carte.on('vue', (v) => {
    const pres = v.k / Z >= SEUIL_POSTES;
    if (pres !== presChateau) { presChateau = pres; for (const maj of majPostes) maj(pres); if (postesDe.size) carte.ecarter(); }
  });
  carte.on('vue', (v) => {
    for (const m of marquesObs.values()) m.nomVisible();
    for (const m of pions.values()) m.nomVisible(v.k);
  });

  // Les messagers en route, tels que le MJ les a écrits dans la vue du camp : un petit pion sur son trajet.
  const EMOJI_PORTEUR = { cavalier: '🐎', barque: '🛶', dragon: '🐉', coureur: '🏃' };
  const PION_CAVALIER = 'eclaireurs';
  const imageMessager = (porteur) => porteur === 'cavalier'
    ? `<rect class="cavalier-fond" x="-14" y="-14" width="28" height="28" rx="6"/><image href="/pions/${etat.camp}/${PION_CAVALIER}.svg" x="-13" y="-13" width="26" height="26"/>`
    : `<circle r="10"/><text y="4.5">${EMOJI_PORTEUR[porteur] || '✉️'}</text>`;
  const marquesMessagers = [], messagersParId = new Map();
  const hLettresMessagers = Object.assign(document.createElement('div'), { className: 'lettres-messagers-camp' });
  $('zone-carte').append(hLettresMessagers);
  const lettresFixes = [];
  const placerLettreMessager = (el, x, y) => {
    if (!el || x == null || y == null) return;
    const [sx, sy] = carte.versEcran(x, y), w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    el.style.transform = `translate(${sx - w / 2}px,${sy - h - 24}px)`;
  };
  // Pendant que l'arbitre résout, les cavaliers en route avancent le long de leur trajet, en temps réel : le tour
  // en cours va de 0 à 1 entre le lancement de l'arbitre et l'heure estimée de son retour (tour_etat.en_cours :
  // `ecoule_s` ou `depuis`, et `estime_s` ; sans durée estimée, pas de mouvement ni de compteur).
  let etatRecuA = Date.now();      // quand le dernier état du tour est arrivé (surveiller)
  function avancement() {
    const c = etat.tour_etat?.en_cours;
    if (c?.quoi !== 'mj') return null;
    const depuis = Date.parse(c.depuis || '');
    const ecoule = Number.isFinite(c.ecoule_s) ? c.ecoule_s + (Date.now() - etatRecuA) / 1000 : Number.isFinite(depuis) ? (Date.now() - depuis) / 1000 : null;
    const estime = c.estime_s > 0 ? c.estime_s : null;
    return { ecoule, estime, f: ecoule != null && estime ? Math.max(0, Math.min(0.97, ecoule / estime)) : null };
  }
  const texteAttente = (ecoule, estime) => {
    if (ecoule == null || !estime) return '';
    const reste = estime - ecoule;
    if (reste > 45) return `encore environ ${Math.max(1, Math.round(reste / 60))} min`;
    if (reste > -Math.max(30, estime * 0.1)) return "d'un instant à l'autre";
    return `plus long que prévu (${Math.max(1, Math.round(-reste / 60))} min de plus)`;
  };
  carte.on('vue', () => { for (const c of lettresFixes) placerLettreMessager(c.el, c.x, c.y); });
  // Les marqueurs des messagers suivent uniquement les coordonnées de l'état serveur.
  // LA BARRE DE L'ARBITRE avance au temps, et se recale sur le réel. Chaque étape de tour_etat.progression a sa part de la
  // durée d'un tour (mesurée sur les tours 11 à 14 : la fin du tour tombe vers 68 % du temps, les comptes rendus vers 88 %,
  // le reste est la clôture). Dans l'étape en cours la barre avance seconde par seconde, à la vitesse que donne la durée
  // estimée ; elle ralentit sans s'arrêter si l'étape dure plus que prévu, et ne dépasse jamais la fin de l'étape tant que
  // le serveur ne l'a pas dite faite. Dès qu'une étape (ou une question, un compte rendu) est réglée, elle saute à sa vraie
  // place et repart de là. Elle ne recule jamais.
  const FINS_ETAPES = [0.05, 0.66, 0.68, 0.74, 0.88];      // où finit chaque étape, en part du temps total
  let suiviBarre = null;      // { tour, cle, entree (ms), depart, montre }
  function fBarreArbitre(pr) {
    const av = avancement();
    if (!pr || !av) { suiviBarre = null; return 0; }
    const estime = av.estime || Number(etat?.rythme?.arbitre_s) || 170, n = pr.etapes.length;
    const fin = (i) => (i < 0 ? 0 : i >= n ? 1 : n === FINS_ETAPES.length ? FINS_ETAPES[i] : 0.88 * (i + 1) / n);
    let i = pr.etapes.findIndex((e) => e.etat !== 'fait'); if (i < 0) i = n;
    let a = fin(i - 1), b = fin(i), sous = '';
    const m = i < n ? /^(\d+) sur (\d+)/.exec(pr.etapes[i].detail || '') : null;      // « 3 sur 7 » : l'étape se découpe en autant de pas
    if (m && Number(m[2]) > 0) { const k = Math.min(Number(m[1]), Number(m[2])), sur = Number(m[2]), l = (b - a) / sur; a += k * l; b = a + l; sous = `${k}/${sur}`; }
    const cle = `${i}:${sous}`, maintenant = Date.now();
    if (!suiviBarre || suiviBarre.tour !== pr.tour) {
      // première vue de ce tour (ou page ouverte en route) : on se place au temps écoulé, dans les bornes de l'étape
      const auTemps = av.ecoule != null ? av.ecoule / estime : a;
      suiviBarre = { tour: pr.tour, cle, entree: maintenant, depart: Math.max(a, Math.min(auTemps, a + 0.85 * (b - a))), montre: 0 };
    } else if (suiviBarre.cle !== cle) suiviBarre = { tour: pr.tour, cle, entree: maintenant, depart: Math.max(a, suiviBarre.montre), montre: suiviBarre.montre };
    const s = suiviBarre, reste = b - s.depart;
    let f = s.depart;
    if (reste > 0) {
      const x = (maintenant - s.entree) / 1000 / Math.max(3, reste * estime);
      f = s.depart + reste * (x < 1 ? 0.85 * x : 0.85 + 0.15 * (1 - Math.exp(-(x - 1) / 1.5)));
    }
    s.montre = Math.max(s.montre, Math.min(0.995, f));
    return s.montre;
  }
  function majBarreArbitre() {
    const t = etat.tour_etat, pr = t?.en_cours?.quoi === 'mj' && Array.isArray(t.progression?.etapes) ? t.progression : null;
    const b = document.querySelector('#etat-tour .barre-arbitre');
    if (!pr) { suiviBarre = null; return; }
    const pc = Math.round(fBarreArbitre(pr) * 1000) / 10;
    if (b?.firstElementChild) { b.firstElementChild.style.width = pc + '%'; b.setAttribute('aria-valuenow', String(Math.round(pc))); }
  }
  function majCompteArbitre() {
    majBarreArbitre();
    const av = avancement(), el = $('compte-arbitre'), mot = av ? texteAttente(av.ecoule, av.estime) : '';
    if (el && el.textContent !== (mot ? ' Arbitre : ' + mot + '.' : '')) el.textContent = mot ? ' Arbitre : ' + mot + '.' : '';
    // une estimation par zone, si l'état la donne (tour_etat.zones[].estime_s)
    const zs = Array.isArray(etat.tour_etat?.zones) ? etat.tour_etat.zones : [];
    for (const i of document.querySelectorAll('#zones-combat .etat-zone.en-cours')) {
      const z = zs.find((q) => q.id === i.closest('button')?.dataset.zone);
      const m = z?.estime_s > 0 ? texteAttente(Number.isFinite(z.ecoule_s) ? z.ecoule_s + (Date.now() - etatRecuA) / 1000 : null, z.estime_s) : '';
      const dit = 'en cours' + (m ? ' · ' + m : '');
      if (i.textContent !== dit) i.textContent = dit;
    }
  }
  setInterval(majCompteArbitre, 1000);
  function poserMessagers() {
    for (const m of marquesMessagers) carte.retirerMarque(m);
    marquesMessagers.length = 0; lettresFixes.length = 0; messagersParId.clear(); hLettresMessagers.replaceChildren();
    for (const mg of etat.messagers || []) poserMessager(mg);
  }
  function poserMessager(mg) {
    if (mg.x == null || mg.y == null) return;
    const voie = Array.isArray(mg.trajet) && mg.trajet.length > 1 ? mg.trajet : null;
    const m = carte.marque(carte.gDessus, mg.x, mg.y);
    marquesMessagers.push(m);
    const etatMg = String(mg.etat || 'en route');
    m.el.setAttribute('class', 'messager en-route' + (/sans nouvelles/i.test(etatMg) ? ' perdu' : /arriv/i.test(etatMg) ? ' arrive' : ''));
    m.el.setAttribute('data-prise', '1');
    m.el.innerHTML = imageMessager(mg.porteur || 'cavalier');
    const vers = forces.get(mg.vers)?.nom || mg.vers_nom || mg.vers || '';
    brancherBulle(m.el, () => `<strong>${esc(mg.nom || ('Messager ' + (mg.porteur || '')))}</strong><span class="type">${esc(etatMg)}</span>`
      + (vers ? `<span>Vers : ${esc(vers)}</span>` : '') + (mg.ordre ? `<span>Porte : ${esc(mg.ordre)}</span>` : '')
      + (mg.depart ? `<span class="note">Parti : ${esc(typeof mg.depart === 'string' ? mg.depart : mg.depart.quand || '')}</span>` : '')
      + (mg.arrivee_prevue ? `<span class="note">Arrivée prévue : ${esc(mg.arrivee_prevue)}</span>` : ''));
    // il avance le long de son trajet si l'on sait quand il est parti et quand il arrive
    const co = (etat.cavaliers?.en_course || []).find((c) => c.id && c.id === mg.id);
    const num = (s) => { const r = /tour (\d+)/.exec(typeof s === 'string' ? s : ''); return r ? Number(r[1]) : null; };
    const p = co?.parti_au_tour ?? num(mg.depart), a = co?.arrive_au_tour ?? num(mg.arrivee_prevue);
    let lettre = null;
    if (!arbitre && mg.ordre) {
      lettre = document.createElement('div'); lettre.className = 'lettre-messager-carte';
      const contenu = String(mg.ordre).replace(/^MESSAGE AU COMMANDANT\s*[—-]\s*/i, '').replace(/\s+—\s+/g, '\n');
      const colonne = [...batParId.values()].find((b) => b.chef?.pion === mg.vers), teinteColonne = colonne?.teinte || '#1f4a7a';
      const couleurStatut = /sans nouvelles|perdu/i.test(etatMg) ? '#6b5f55' : /arriv/i.test(etatMg) ? '#2f6b45' : /retour/i.test(etatMg) ? '#8a5a17' : '#1f4a7a';
      const horaires = [mg.depart ? 'Départ ' + (typeof mg.depart === 'string' ? mg.depart : mg.depart.quand || '') : '', mg.arrivee_prevue ? 'Arrivée ' + mg.arrivee_prevue : '', mg.progression != null ? mg.progression + ' % du trajet' : ''].filter(Boolean).join(' · ');
      lettre.style.setProperty('--teinte', teinteColonne);
      lettre.innerHTML = `<span class="entete"><span class="rang">✉ ${esc(colonne?.nom || (vers ? 'Pour ' + vers : 'Lettre portée'))} · ${esc(etatMg)}</span><i class="statut-point" style="background:${couleurStatut}" title="${esc(etatMg)}"></i></span><span class="resume">${vers ? 'Pour ' + esc(vers) + (horaires ? ' · ' : '') : ''}${esc(horaires)}</span><span class="contenu">${esc(contenu)}</span>`;
      lettre.title = 'Cliquer pour ouvrir ou replier la lettre';
      lettre.addEventListener('click', (e) => { e.stopPropagation(); ouvrirCourse(mg.id); });
      hLettresMessagers.append(lettre); placerLettreMessager(lettre, mg.x, mg.y);
    }
    if (lettre) lettresFixes.push({ el: lettre, x: mg.x, y: mg.y });
    messagersParId.set(mg.id, { m, lettre, pts: voie || mg.trajet || [], x: mg.x, y: mg.y });
    m.el.addEventListener('click', (ev) => { ev.stopPropagation(); ouvrirCourse(mg.id); });
  }
  function ouvrirCourse(id) {
    const c = messagersParId.get(id); if (!c) return false;
    const pts = c.pts || [];
    if (pts.length > 1) {
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), marge = Math.max(100, Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys)) * 0.12;
      glisserVers(Math.min(...xs) - marge, Math.min(...ys) - marge, Math.max(...xs) + marge, Math.max(...ys) + marge, true);
    }
    const dejaOuverte = c.lettre?.classList.contains('ouverte');
    for (const x of messagersParId.values()) x.lettre?.classList.remove('ouverte');
    if (c.lettre && !dejaOuverte) { c.lettre.classList.add('ouverte'); placerLettreMessager(c.lettre, c.x, c.y); }
    return true;
  }
  // Les marqueurs des messagers sont posés exclusivement depuis etat.messagers, calculé côté serveur.
  poserMessagers();
  // Les atouts qui ont une place sur la carte : un sceau à la porte, sur la rue, au lieu ou au coin du pion visé.
  // etat.atouts.marques ne porte que ce que ce camp a le droit de voir (outils/atouts-vue.mjs).
  const gTraitsAtouts = svg('g', {}, carte.gTraces), marquesAtouts = [];
  let poseAtouts = 0;
  function poserAtouts() {
    const pose = ++poseAtouts;      // une pose plus récente annule celle qui attend encore ses icônes
    for (const m of marquesAtouts) carte.retirerMarque(m);
    marquesAtouts.length = 0; gTraitsAtouts.replaceChildren();
    if (arbitre || !etat.atouts?.marques?.length) return;
    import('./atouts-marques.js').then(async (m) => {
      window.__iconesAtouts ||= await m.chargerIcones();
      if (pose !== poseAtouts) return;
      m.poserMarques({ marques: etat.atouts.marques, icones: window.__iconesAtouts, campPoint: etat.chef,
        poser: (x, y) => { const mq = carte.marque(carte.gDessus, x, y); marquesAtouts.push(mq); return mq.el; },
        trait: (x1, y1, x2, y2) => svg('line', { x1, y1, x2, y2 }, gTraitsAtouts),
        pions: new Map([...etat.forces, ...etat.observations].map((p) => [p.pion ?? p.id, p])) });
    }).catch(() => {});
  }
  poserAtouts();
  // La place du chef : une couronne sur son pion, ou là où il se tient.
  let marqueChef = null;
  function poserChef() {
    if (marqueChef) carte.retirerMarque(marqueChef);
    marqueChef = null;
    if (!etat.chef) return;
    const ch = etat.chef;
    const m = marqueChef = carte.marque(carte.gDessus, ch.x, ch.y);
    if (ch.pion) m.ancre = ch.pion;
    m.el.setAttribute('class', 'place-chef');
    m.el.innerHTML = `<title>Le chef : ${esc(etat.sieges[siege]?.nom || '')}, ${esc(ch.nom)}</title><g transform="translate(${ch.pion ? 16 : 0},${ch.pion ? 16 : 0})"><circle r="9"/><text y="4">👑</text></g>`;
  }
  poserChef();
  // Les commandants de bataille et les cavaliers du souverain : de vrais jetons sur la carte, qui s'écartent comme des
  // pions. Un commandant se tient à côté de la troupe avec laquelle il marche, à la couleur de sa bataille ; les
  // cavaliers libres se tiennent auprès du souverain (ceux qui sont en course sont dessinés sur leur trajet).
  let marquesSuite = [], marquesCommandants = new Map();
  function poserSuite() {
    for (const m of marquesSuite) carte.retirerMarque(m);
    marquesSuite = []; marquesCommandants.clear();
    if (arbitre) return;
    // chaque jeton a sa propre ancre : c'est elle qui le fait entrer dans l'écartement des pions (carte.js), sans quoi il
    // resterait posé sur l'unité
    const jeton = (cle, x, y, classe, corps, bulle) => {
      const m = carte.marque(carte.gPions, x, y);
      m.ecart = true; m.ancre = 'jeton-' + cle; m.echelle = 0.75;
      m.el.setAttribute('class', 'jeton ' + classe);
      m.el.innerHTML = corps;
      brancherBulle(m.el, bulle);
      marquesSuite.push(m);
      return m;
    };
    for (const b of batParId.values()) {
      const f = forces.get(b.chef?.pion);
      if (!f || f.x == null || f.a_bord_de || !f.a_moi) continue;
      const court = String(b.nom || '').replace(/^(Bataille (de |du |des |d')?|Le |La |Les |L')/i, '').slice(0, 14);
      const m = jeton('cmd-' + b.id, f.x, f.y, 'commandant', cmdNommes.get(b.id) ? `<circle class="tranche" r="11" cy="2"/><circle class="face" r="11"/><image href="${ecuCmd(cmdNommes.get(b.id))}" x="-7.5" y="-9" width="15" height="17.5"/>` : '<circle class="tranche" r="11" cy="2"/><circle class="face" r="11"/><circle class="filet" r="8.2"/><path class="hampe" d="M-2.6 5.6V-5.8"/><path class="toile" d="M-2.6-5.8L5.2-3.1L-2.6-0.4Z"/>',
        () => `<strong>${esc(cmdNommes.get(b.id)?.nom || b.chef?.nom || 'Le commandant')}</strong><span class="type">commande « ${esc(b.nom)} » (${b.membres.length} troupes)</span><span class="note">Il marche avec ${esc(f.nom)}. Cliquer le fanion de cette troupe : un ordre pour toute la bataille.</span>`);
      m.el.style.setProperty('--bat', b.teinte);
      m.echelle = 0.9;
      const portrait = m.el.querySelector('image'); if (portrait) { portrait.setAttribute('x', '-9'); portrait.setAttribute('y', '-11'); portrait.setAttribute('width', '18'); portrait.setAttribute('height', '21'); }
      m.el.dataset.batailleMessages = b.id;
      m.el.setAttribute('role', 'button'); m.el.setAttribute('tabindex', '0');
      m.el.setAttribute('aria-label', 'Ouvrir les messages de la colonne ' + b.nom);
      // Une vraie surface de clic, plus grande que le dessin de l’écu (qui ne remplissait
      // que quelques pixels SVG et laissait les clics tomber sur la carte).
      m.el.insertAdjacentHTML('beforeend', '<circle class="touche-messages" r="20" fill="transparent" pointer-events="all"/>');
      const ouvrirMessages = (e) => {
        if (!rapCav?.aMessages(b.id)) return;
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        rapCav.toggleMessages(b.id);
      };
      m.el.addEventListener('click', ouvrirMessages, true);
      m.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') ouvrirMessages(e); });
      marquesCommandants.set(b.id, m);
    }
    // Les cavaliers libres du souverain : de vrais petits pions, rangés contre lui, à sa gauche (ils suivent son pion, même écarté).
    // Les cavaliers libres restent auprès du souverain ; les messagers partis sont dessinés depuis l'état du monde.
    const cav = etat.cavaliers, ch = etat.chef;
    if (cav && ch && ch.x != null && limite !== 60) {
      const n = Math.max(0, Math.min((cav.libres || 0), (cav.total || 0), 8));
      for (let i = 0; i < n; i++) {
        const m = carte.marque(carte.gPions, ch.x, ch.y);
        if (ch.pion) m.ancre = ch.pion;
        m.echelle = 0.6; m.decale = [-36 - Math.floor(i / 2) * 26, n === 1 ? 0 : ((i % 2) - 0.5) * 26];      // à sa gauche, deux par colonne
        m.el.setAttribute('class', 'pion mien pion-cavalier');
        m.el.style.setProperty('--c', couleurDe(siege));
        m.el.innerHTML = `<rect x="-20" y="-20" width="40" height="40" fill="transparent"/><image href="/pions/${etat.camp}/${PION_CAVALIER}.svg" x="-20" y="-20" width="40" height="40"/>`;
        brancherBulle(m.el, () => `<strong>Cavalier du souverain</strong><span class="type">libre, auprès de vous (${cav.libres} sur ${cav.total})</span><span class="note">Un ordre à une bataille hors de votre quartier en fait partir un.</span>`);
        marquesSuite.push(m);
        carte._placer(m);
      }
    }
  }
  poserSuite();
  carte.ecarter();      // les pions qui se recouvriraient à l'écran s'écartent ; couronne et pastilles suivent

  // tracés et marques des ordres
  const gMessagers = svg('g', { class: 'messagers-prevus' }, carte.gTraces);
  const gTrajetsMessagers = svg('g', { class: 'trajets-messagers' }, carte.gTraces);
  const traceElastique = svg('path', { class: 'trace-elastique' }, carte.gTraces);
  const gTracesOrdres = svg('g', {}, carte.gTraces);
  const traceCoursFond = svg('path', { class: 'trace-cours-fond' }, carte.gTraces);
  const traceCours = svg('path', { class: 'trace-cours' }, carte.gTraces);
  const marqueLieu = carte.marque(carte.gDessus, 0, 0);
  marqueLieu.el.setAttribute('class', 'marque-lieu');
  marqueLieu.el.innerHTML = '<circle class="c1" r="11"/><circle class="c2" r="11"/><path d="M0-17V-7M0 7V17M-17 0H-7M7 0H17"/>';
  marqueLieu.visible = () => !!cours.lieu;
  let pastilles = [];
  let bulles = [];      // les bulles de proposition posées sur la carte
  // Deux troupes voisines : leurs bulles se chevaucheraient. On les range à l'écran, chacune au-dessus de la précédente.
  function rangerBulles() {
    const posees = [];
    for (const b of bulles) {
      const [sx, sy] = carte.versEcran(b.x, b.y);
      const x0 = sx - b.larg / 2 - 22, x1 = x0 + b.larg + 48;
      let y = sy - T / 2 - 20;
      for (let tour = 0; tour < 12 && posees.some((q) => x0 < q.x1 + 4 && x1 > q.x0 - 4 && Math.abs(y - q.y) < 24); tour++) y -= 25;
      posees.push({ x0, x1, y });
      b.interne.setAttribute('transform', `translate(${(-b.larg / 2 - 22).toFixed(1)},${(y - sy).toFixed(1)})`);
    }
  }
  // Le tracé d'un chemin. Hors les murs, les angles sont arrondis (le trait coupe chaque coude sur 150 m au plus, ou la
  // moitié du segment) : une marche en rase campagne ne tourne pas à angle vif. En ville, le trait suit les rues tel quel.
  const ARRONDI = 150;
  const enVille = (p) => { try { return rattacher(p[0], p[1]).secteur?.dedans === true; } catch { return false; } };
  const chemin = (pts) => {
    if (!pts || pts.length < 2) return '';
    const n = (v) => Math.round(v * 10) / 10;
    let d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i], a = pts[i - 1], b = pts[i + 1];
      if (!b || enVille(p)) { d += 'L' + p[0] + ' ' + p[1]; continue; }
      const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      if (!la || !lb) { d += 'L' + p[0] + ' ' + p[1]; continue; }
      const ca = Math.min(ARRONDI, la / 2) / la, cb = Math.min(ARRONDI, lb / 2) / lb;
      d += 'L' + n(p[0] + (a[0] - p[0]) * ca) + ' ' + n(p[1] + (a[1] - p[1]) * ca) + 'Q' + p[0] + ' ' + p[1] + ' ' + n(p[0] + (b[0] - p[0]) * cb) + ' ' + n(p[1] + (b[1] - p[1]) * cb);
    }
    return d;
  };
  function dessinerTrajetsMessagers() {
    gTrajetsMessagers.replaceChildren();
    const nomQuartier = new Map(secteurs.map((s) => [String(s.nom || '').trim().toLocaleLowerCase('fr'), s]));
    const dessiner = (points, nom, teinte) => {
      if (!points || points.length < 2) return;
      const p = svg('path', { class: 'trace-messager lettre-route', d: chemin(points), style: `--bat:${teinte || '#1f4a7a'}` }, gTrajetsMessagers);
      svg('title', {}, p).textContent = nom;
    };
    const vrais = etat.messagers || [];
    for (const mg of vrais) {
      if (mg.porteur !== 'cavalier' || !Array.isArray(mg.trajet) || mg.trajet.length < 2) continue;
      const b = [...batParId.values()].find((x) => x.chef?.pion === mg.vers);
      dessiner(mg.trajet, `Trajet réel du cavalier${b ? ` · colonne ${b.nom}` : ''}`, b?.teinte);
    }
    const enCourse = new Set(vrais.filter((m) => m.porteur === 'cavalier').map((m) => m.vers));
    for (const msg of etat.messages_scelles?.messages || []) {
      if (msg.acheminement?.moyen !== 'cavalier' || !msg.bataille?.id) continue;
      const b = batParId.get(msg.bataille.id), destination = forces.get(b?.chef?.pion), origine = etat.chef;
      if (!b || enCourse.has(b.chef?.pion) || !destination || !Number.isFinite(origine?.x) || !Number.isFinite(origine?.y) || !Number.isFinite(destination.x) || !Number.isFinite(destination.y)) continue;
      const route = String(msg.acheminement.route || ''), m = /^par (.*?),\s*\d+\s*min\b/i.exec(route);
      let points = [[origine.x, origine.y]];
      if (m) {
        const noms = m[1].split(/,\s*/).filter(Boolean), centres = noms.map((n) => nomQuartier.get(n.trim().toLocaleLowerCase('fr'))?.centre);
        if (centres.some((c) => !Array.isArray(c) || c.length < 2)) continue;
        points.push(...centres.map((c) => [c[0], c[1]]));
      } else if (!/\bdirecte\b/i.test(route)) continue;
      points.push([destination.x, destination.y]);
      dessiner(points, `Itinéraire prévu du cavalier · colonne ${b.nom} · ${msg.acheminement.minutes ?? '?'} min`, b.teinte);
    }
  }
  dessinerTrajetsMessagers();
  // ---- la formation d'un ordre de bataille (page/formation.js) : quatre boutons sous le verbe, une flèche à tirer depuis
  // le point de l'ordre pour dire vers où la bataille fait face, et un pion fantôme à la place de chaque troupe en ligne.
  const avecFormations = avecBatailles && !km;      // les places sont en mètres : la carte de la ville seulement
  const idBat = (o) => (o.bataille && typeof o.bataille === 'object' ? o.bataille.id : o.bataille);      // brouillon : un identifiant ; feuille rendue : la bataille entière
  const idUniteDe = (o) => (o.unite && typeof o.unite === 'object' ? o.unite.id : o.unite);
  const aFormation = (o) => avecFormations && !!o && !!o.bataille && !o.reorganisation && !!o.lieu && !!batParId.get(idBat(o));
  // vers où la bataille fait face : ce que le joueur a réglé ; sinon le plus proche du point entre la troupe ennemie connue (ni personne, ni dragon, ni engin) et la porte
  // (à égalité, la troupe) ; sinon rien (le sens de la marche, du chef de la bataille vers le point)
  function versDe(o) {
    if (o.formation?.vers) return { ...o.formation.vers, regle: true };
    let best = null, bd = Infinity;
    const proche = (liste, nom) => { for (const c of liste) { const d = Math.hypot(c.x - o.lieu.x, c.y - o.lieu.y); if (d > 20 && d < bd) { bd = d; best = { x: c.x, y: c.y, nom: nom(c) || null }; } } };
    proche([...observations.values()].filter((c) => c.genre === 'troupe' && c.x != null && !/abattu|rendu|déroute|détruit/i.test(c.etat || '')), (c) => c.titre);
    proche(reperes.filter((r) => r.genre === 'porte'), (r) => r.nom);
    return best;
  }
  function faceDe(o) {
    const v = versDe(o), p = [o.lieu.x, o.lieu.y];
    if (v) return faceVers(p, [v.x, v.y]);
    const chef = posDe(batParId.get(idBat(o))?.chef?.pion) || posDe(idUniteDe(o));
    return chef && Math.hypot(p[0] - chef[0], p[1] - chef[1]) > 1 ? faceVers(chef, p) : [0, 1];
  }
  // ce qui part dans l'ordre : formation { id, vers } (vers null : le sens de la marche)
  const formationPour = (o) => { const v = versDe(o); return { id: FORMATIONS[o.formation?.id] ? o.formation.id : 'ligne', vers: v ? { x: Math.round(v.x), y: Math.round(v.y), nom: v.nom || null } : null }; };
  const phraseFace = (o) => { const v = versDe(o); return v ? `face à : ${v.nom || 'un point désigné sur la carte'}` : 'face au sens de la marche'; };
  let fantomes = [];            // les pions fantômes posés sur la carte
  let formationVue = null;      // l'ordre de la feuille qu'on vient de cliquer : sa formation se montre aussi
  let faceCours = null;         // la flèche de direction de l'ordre en rédaction : { face }
  let reculCours = false;       // l'ordre en rédaction est rangé derrière une autre bataille qui vise le même point
  const marqueFace = carte.marque(carte.gDessus, 0, 0);
  marqueFace.el.setAttribute('class', 'face-formation');
  marqueFace.el.setAttribute('data-prise', '1');
  marqueFace.el.innerHTML = '<title>Tirez la flèche : vers où la bataille fait face</title><g class="tourne"><path class="tige-fond" d="M16 0H50"/><path class="tige" d="M16 0H50"/><path class="tete" d="M66 0L48-10L48 10Z"/><circle class="prise" cx="56" r="15"/></g>';
  marqueFace.visible = () => !!faceCours;
  function majFantomes() {
    for (const m of fantomes) carte.retirerMarque(m);
    fantomes = []; faceCours = null; reculCours = false;
    if (avecFormations && !arbitre) {
      // la feuille (rendue, ou le brouillon avec l'ordre en rédaction à sa place) : toutes ses batailles sont rangées
      // ensemble, pour que deux batailles qui visent le même point reculent l'une derrière l'autre
      const coursVaut = !verrou && aFormation(cours);
      const liste = verrou ? verrou.ordres : !coursVaut ? ordres
        : cours.modif != null ? ordres.map((o, i) => (i === cours.modif ? cours : o))
        : [...ordres.filter((o) => !ordreDeBataille(o, cours.bataille)), cours];      // un ordre par bataille : celui en rédaction remplace l'ancien
      const lot = liste.filter(aFormation).map((o) => {
        const b = batParId.get(idBat(o));
        const membres = typeof o.bataille === 'object' && Array.isArray(o.bataille.membres) ? o.bataille.membres : enLigne(b);
        return { o, b, id: b.id, point: [o.lieu.x, o.lieu.y], face: faceDe(o), formation: FORMATIONS[o.formation?.id] ? o.formation.id : 'ligne',
          chemin: traceDe(idUniteDe(o), o),
          troupes: membres.map((m) => forces.get(m.id)).filter((f) => f && !f.a_bord_de).map((f) => ({ id: f.id, type: f.type, categorie: f.categorie, effectif: f.effectif })) };
      });
      let rangs = {};
      try { rangs = rangerBatailles(lot); } catch (err) { console.error('formation', err); }
      for (const l of lot) {
        const r = rangs[l.id], enCours = l.o === cours;
        if (!r || !(enCours || (formationVue && (l.o === formationVue || (l.o.cle && l.o.cle === formationVue.cle))))) continue;
        for (const pl of r.places) {
          const f = forces.get(pl.id);
          const m = carte.marque(carte.gPions, pl.x, pl.y);
          m.echelle = echellePion(f.categorie);
          m.el.setAttribute('class', 'pion-fantome' + (enCours ? ' cours' : ''));
          m.el.style.setProperty('--bat', l.b.teinte); m.el.style.setProperty('--c', couleurDe(f.joueur));
          m.el.innerHTML = `<rect class="cadre-bat" x="${-T / 2 - 3}" y="${-T / 2 - 3}" width="${T + 6}" height="${T + 6}" rx="5"/>` + corpsPion(f, f.categorie);
          carte.gPions.prepend(m.el);      // sous les vrais pions
          carte._placer(m);
          fantomes.push(m);
        }
        if (enCours && !lectureSeule()) { faceCours = { face: r.face }; reculCours = !!r.deplacee; }
      }
    }
    if (faceCours) {
      marqueFace.el.querySelector('.tourne').setAttribute('transform', `rotate(${((Math.atan2(-faceCours.face[1], faceCours.face[0]) * 180) / Math.PI).toFixed(1)})`);
      marqueFace.el.style.setProperty('--bat', batParId.get(cours.bataille)?.teinte || '');
      carte.deplacerMarque(marqueFace, cours.lieu.x, cours.lieu.y);
    } else carte._placer(marqueFace);
  }
  {      // tirer la flèche : la bataille fait face au pion, au repère ou au point qu'on vise
    let tire = false;
    const el = marqueFace.el;
    el.addEventListener('pointerdown', (e) => { if (e.button !== 0 || !faceCours) return; e.preventDefault(); e.stopPropagation(); tire = true; el.classList.add('tire'); try { el.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } });
    el.addEventListener('pointermove', (e) => {
      if (!tire || !aFormation(cours)) return;
      const r = $('carte').getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
      const [px, py] = carte.versEcran(cours.lieu.x, cours.lieu.y);
      if (Math.hypot(sx - px, sy - py) < 12) return;
      const c = cibleSous(sx, sy, cours.unite);
      let vers = c ? { x: c.x, y: c.y, nom: c.nom } : null;
      if (!vers) {
        let bd = 16;
        for (const rp of reperes) { if (rp.genre === 'mer' || rp.genre === 'sortie') continue; const [qx, qy] = carte.versEcran(rp.x, rp.y), d = Math.hypot(qx - sx, qy - sy); if (d < bd) { bd = d; vers = { x: rp.x, y: rp.y, nom: rp.nom }; } }
      }
      if (!vers) { const [x, y] = carte.versMonde(sx, sy); vers = { x: Math.round(x), y: Math.round(y), nom: null }; }
      cours.formation = { id: FORMATIONS[cours.formation?.id] ? cours.formation.id : 'ligne', vers };
      majFantomes();
      $('survol').textContent = 'La bataille fait face à : ' + (vers.nom || rattacher(vers.x, vers.y).texte);
    });
    const fin = () => { if (!tire) return; tire = false; el.classList.remove('tire'); majRedaction(); };
    el.addEventListener('pointerup', fin);
    el.addEventListener('pointercancel', fin);
    el.addEventListener('click', (e) => e.stopPropagation());
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
  }

  // =================================================================
  //                            LES GESTES
  // =================================================================
  let survolSecteur = null, rafSurvol = 0;
  carte.on('survol', (x, y) => {
    if (rafSurvol) return;
    rafSurvol = requestAnimationFrame(() => {
      rafSurvol = 0;
      const lieu = rattacher(x, y);
      $('survol').textContent = lieu.texte;
      const id = lieu.secteur?.id || null;
      if (id !== survolSecteur) {
        tracesSecteur.get(survolSecteur)?.classList.remove('survol');
        tracesSecteur.get(id)?.classList.add('survol');
        survolSecteur = id;
      }
    });
  });
  $('carte').addEventListener('pointerleave', () => {
    $('survol').textContent = '';
    tracesSecteur.get(survolSecteur)?.classList.remove('survol');
    survolSecteur = null;
  });
  // Clic gauche = choisir (un pion) ; sur le fond de carte il ferme seulement la fiche ouverte.
  // Clic gauche sur le fond : la fiche de terrain du lieu (repère important tout proche, sinon le secteur).
  let fichesTerrain = null;
  lire('/donnees/fiches-terrain.json').then((d) => { fichesTerrain = d.fiches || []; }).catch(() => { fichesTerrain = []; });
  function montrerTerrain(fiche) {
    const el = $('fiche');
    el.hidden = false; el.className = 'terrain';
    const liste = (titre, l) => (l && l.length ? `<h4>${titre}</h4><ul>${l.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '');
    el.innerHTML = `<button class="fermer" type="button" aria-label="Fermer">×</button>
      <h3>${esc(fiche.nom)}</h3><p>${esc(fiche.quoi)}</p>${liste('On y passe', fiche.passe)}${liste('Ce qui fait obstacle', fiche.obstacles)}
      ${fiche.estime?.length ? `<p class="note">Estimé, faute de donnée : ${esc(fiche.estime.join(' ; '))}.</p>` : ''}`;
    el.querySelector('.fermer').addEventListener('click', fermerFiche);
  }
  carte.on('clic', (x, y) => {
    fermerFiche();
    if (!fichesTerrain || km) return;
    const seuil = 26 / carte.vue.k;
    const proche = fichesTerrain.filter((f) => f.genre === 'repere' && Math.hypot(f.x - x, f.y - y) < seuil).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    const id = rattacher(x, y).secteur?.id;
    const fiche = proche || fichesTerrain.find((f) => f.genre === 'secteur' && f.id === id);
    if (fiche) montrerTerrain(fiche);
  });
  // Clic droit = désigner : le « où » de l'ordre, et la cible si l'on vise un pion ou une observation.
  // Le pion choisi reste choisi ; son axe de marche est tracé aussitôt.
  $('carte').addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (lectureSeule()) return;
    fermerFiche();
    const r = $('carte').getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    // le lieu du second temps de l'ordre (« puis… ») : demandé par son bouton, il prend ce clic droit
    if (pointeSuite) {
      pointeSuite = false;
      const [x0, y0] = carte.versMonde(sx, sy), ts = tourProche(toursRempart, x0, y0), [x, y] = ts ? [ts.x, ts.y] : murProche(x0, y0) || [x0, y0];
      cours.suite = { ...suiteDe(cours), lieu: avecTour(lieuDe(x, y)) };
      rouvrir('panneau'); majRedaction();
      return;
    }
    // aucune unité choisie : le clic droit montre l'endroit au chef des armées, dans le prochain message
    if (!cours.unite && conseillerOffert) { montrerRef(designerA(...carte.versMonde(sx, sy))); return; }
    const c = cibleSous(sx, sy, cours.unite);
    const Bm = carte.versMonde(sx, sy), tourB = c ? null : tourProche(toursRempart, Bm[0], Bm[1]);      // à 40 m d'une tour du rempart, le point s'aimante sur elle
    const B = c ? [c.x, c.y] : tourB ? [tourB.x, tourB.y] : murProche(Bm[0], Bm[1]) || Bm;
    designerLieu(B[0], B[1], c ? { genre: c.genre, id: c.id, nom: c.nom } : null, cours.unite ? calculerAxe(cours.unite, B) : null);
  });

  function lieuDe(x, y) {
    const lieu = rattacher(x, y);
    const voie = reseau.voieNommee(x, y);
    if (voie) { lieu.voie = voie; lieu.texte = texteLieu(lieu); }
    return lieu;
  }
  // Un lieu posé sur une tour nommée du rempart porte son id (`tour`) et se dit par son nom ; le serveur refait le texte (nettoyerLieu).
  function avecTour(lieu, cible = null) {
    const t = cible || !lieu ? null : tourProche(toursRempart, lieu.x, lieu.y, 1);
    if (t) { lieu.tour = t.id; lieu.texte = `${nomTour(t)}, sur le rempart`; }      // le mur borde deux quartiers : on ne nomme que la tour
    return lieu;
  }
  function designerLieu(x, y, cible, axe = undefined) {
    rouvrir('panneau');
    cours.lieu = avecTour(lieuDe(x, y), cible);
    cours.cible = cible;
    if (axe !== undefined) cours.axe = axe;
    else if (cours.axe) cours.axe = calculerAxe(cours.unite, [x, y]); // un axe existait : on le refait vers le nouveau lieu
    majRedaction();
  }
  function calculerAxe(idUnite, B) {
    const f = forces.get(idUnite);
    if (!f || f.x == null) return null;
    const axe = reseau.tracer(f, [f.x, f.y], B);
    if (axe && dureeTour && axe.duree > dureeTour) axe.avertissements.push(`Trajet estimé plus long que le tour (${phase.duree_tour_texte}).`);
    return axe;
  }
  // Une cible (pion ou observation) sous le pointeur, hors de l'unité elle-même.
  function cibleSous(sx, sy, saufId) {
    let best = null, bd = 26;
    const essai = (genre, o, nom) => {
      if (o.x == null || o.a_bord_de) return;
      const [px, py] = carte.versEcran(o.x, o.y);
      const d = Math.hypot(px - sx, py - sy);
      if (d < bd) { bd = d; best = { genre, id: o.id, nom, x: o.x, y: o.y }; }
    };
    for (const f of forces.values()) if (f.id !== saufId) essai('force', f, f.nom);
    if (!$('zone-carte').classList.contains('masquer-observations')) for (const o of observations.values()) essai('observation', o, o.titre);
    return best;
  }

  function brancherPion(el, f) {
    let g = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      el.focus({ preventScroll: true });
      g = { x: e.clientX, y: e.clientY, trace: false, maj: e.shiftKey, fanion: !!e.target.closest?.('.fanion') };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!g) return;
      if (!g.trace && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 6 && f.a_moi && !lectureSeule()) {
        g.trace = true;
        $('carte').classList.add('trace');
        fermerFiche();
        if (cours.unite !== f.id) choisirUnite(f.id, false);
      }
      if (!g.trace) return;
      const r = $('carte').getBoundingClientRect();
      const sx = e.clientX - r.left, sy = e.clientY - r.top;
      const c = cibleSous(sx, sy, f.id);
      const Bm = carte.versMonde(sx, sy), tourB = c ? null : tourProche(toursRempart, Bm[0], Bm[1]);      // à 40 m d'une tour du rempart, le point s'aimante sur elle
    const B = c ? [c.x, c.y] : tourB ? [tourB.x, tourB.y] : murProche(Bm[0], Bm[1]) || Bm;
      g.B = B; g.cible = c;
      traceElastique.setAttribute('d', chemin([[f.x, f.y], B]));
      $('survol').textContent = (c ? `${c.nom} — ` : '') + rattacher(B[0], B[1]).texte;
      if (!g.raf) g.raf = requestAnimationFrame(() => {
        if (!g) return;
        g.raf = 0;
        if (!g.B) return;
        g.axe = calculerAxe(f.id, g.B);
        g.axePour = g.B;
        traceCoursFond.setAttribute('d', chemin(g.axe?.points));
        traceCours.setAttribute('d', chemin(g.axe?.points));
        if (g.axe) $('survol').textContent += ` — ${g.axe.distance_texte}, ${g.axe.duree_texte}`;
      });
    });
    const fin = (e) => {
      if (!g) return;
      const geste = g; g = null;
      $('carte').classList.remove('trace');
      traceElastique.setAttribute('d', '');
      if (geste.raf) cancelAnimationFrame(geste.raf);
      if (e.type !== 'pointerup') { majCarte(); return; }
      if (geste.trace && geste.B) {
        const axe = geste.axePour === geste.B ? geste.axe : calculerAxe(f.id, geste.B);
        const c = geste.cible ? { genre: geste.cible.genre, id: geste.cible.id, nom: geste.cible.nom } : null;
        designerLieu(geste.B[0], geste.B[1], c, axe);
      } else if (!geste.trace) {
        // le fanion : un ordre pour toute la bataille (si ce siège la commande et peut ordonner), sinon le pion comme d'habitude
        const b = geste.fanion && !lectureSeule() ? bataillePour(batDe.get(f.id)?.id) : null;
        if (b) { fermerFiche(); choisirBataille(b.id); } else clicPion(f, e.shiftKey || geste.maj);
      }
    };
    el.addEventListener('pointerup', fin);
    el.addEventListener('pointercancel', fin);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clicPion(f, e.shiftKey); } });
  }

  function clicPion(f, commeCible) {
    montrerFiche('force', f);
    if (lectureSeule()) return;
    if (f.a_moi && !(commeCible && cours.unite && cours.unite !== f.id)) { if (cours.unite !== f.id) choisirUnite(f.id); }
    else if (commeCible && cours.unite !== f.id && f.x != null) designerLieu(f.x, f.y, { genre: 'force', id: f.id, nom: f.nom });
  }
  function choisirObservation(o) {
    montrerFiche('observation', o);
    for (const [id, m] of marquesObs) m.el.classList.toggle('choisi', id === o.id);
  }
  // Lâcher le pion choisi : Échap, ou le bouton « × » à côté du « qui ». Un clic ne le lâche jamais.
  function deselectionner() {
    if (!cours.unite) return;
    cours.unite = null; cours.axe = null; cours.bataille = null;
    majRedaction();
  }
  function choisirUnite(id, rafraichir = true) {
    if (!lectureSeule()) rouvrir('panneau');
    const avant = forces.get(cours.unite), f = forces.get(id);
    cours.unite = id; cours.bataille = null;      // un pion choisi : un ordre direct (« choisirBataille » remet la bataille)
    if ((!avant || avant.categorie !== f.categorie) && cours.verbe !== 'autre' && !verbesPour(f).some((v) => v.id === cours.verbe)) cours.verbe = '';
    if (cours.axe && cours.lieu) cours.axe = calculerAxe(id, [cours.lieu.x, cours.lieu.y]);
    if (rafraichir) majRedaction();
  }

  // Un ordre pour toute une bataille : il s'adresse à la troupe de son chef. Une bataille n'a qu'un ordre par feuille :
  // si elle en a déjà un, c'est lui qu'on reprend.
  function choisirBataille(id) {
    const b = bataillePour(id);
    if (!b || lectureSeule()) return;
    rouvrir('panneau');
    const j = ordres.findIndex((o) => ordreDeBataille(o, id));
    if (j >= 0) {
      if (cours.modif !== j) cours = { ...vide(), ...structuredClone(ordres[j]), modif: j };
      majRedaction(); majFeuille();
      return;
    }
    choisirUnite(b.chef.pion, false);
    cours.bataille = id;
    majRedaction();
  }
  // Réorganiser : rattacher une troupe à une bataille, ou l'en détacher. C'est un ordre de la feuille (il compte dans la limite).
  function reorganiser(action, idTroupe, idBat) {
    const b = bataillePour(idBat), tr = forces.get(idTroupe);
    if (!b || !tr?.a_moi || lectureSeule()) return;
    const j = ordres.findIndex((o) => o.reorganisation?.troupe === idTroupe);
    if (j < 0 && ordres.length >= limite) { $('message').className = 'erreur'; $('message').textContent = `Feuille pleine : ${limitePhase} ordres au plus. Réorganiser compte pour un ordre : retirez-en un d'abord.`; return; }
    memoriser(`${action === 'detacher' ? 'détachement' : 'rattachement'} (${tr.nom})`);
    const { modif, roles, suite, arret, ...o } = { ...vide(), unite: b.chef.pion, bataille: b.id, reorganisation: { action, troupe: idTroupe } };
    if (j >= 0) ordres[j] = { ...o, cle: ordres[j].cle }; else ordres.push(o);
    if (cours.modif != null) cours = vide();
    $('message').className = ''; $('message').textContent = '';
    majRedaction(); majFeuille(); majAnnuler();
  }
  const texteReorganisation = (r, nomTroupe, nomBat) => (r.action === 'detacher' ? `Détacher ${nomTroupe} de « ${nomBat} »` : `Rattacher ${nomTroupe} à « ${nomBat} »`);

  // ------------------------------------------------------------- fiche
  function montrerFiche(genre, o) {
    const el = $('fiche');
    el.hidden = false;
    el.dataset.fiche = `${genre}:${o.id}`;      // ce que la fiche montre : « appliquerEtat » la redessine si l'état change
    const ligne = (t, v) => (v ? `<dt>${t}</dt><dd>${esc(v)}</dd>` : '');
    if (genre === 'force') {
      el.className = 'force';
      el.style.setProperty('--c', couleurDe(o.joueur));
      const bord = (passagers.get(o.id) || []).map((p) => `${p.nom} (${p.effectif_texte})`).join(' ; ');
      const tr = mots(o);
      const pastilles = tr ? (tr.etat?.length ? `<p class="pastilles">${rendreHtml(tr.etat)}</p>` : '') + (tr.nature?.length ? `<p class="pastilles nature">${rendreHtml(tr.nature)}</p>` : '') : '';
      el.innerHTML = `<button class="fermer" type="button" aria-label="Fermer">×</button>
        <h3>${esc(o.nom)}</h3><p>${esc(o.type_nom)}${o.commandant ? ' — ' + esc(o.commandant) : ''}</p>${pastilles}
        <dl>${ligne('Effectif', o.effectif_texte)}${ligne('État', o.etat)}${ligne('Position', o.a_bord_de ? `à bord de : ${forces.get(o.a_bord_de)?.nom || o.a_bord_de}` : o.lieu?.texte)}
        ${ligne('À bord', bord)}${ligne('Particularité', particularites(o))}${ligne('Sait faire', (ficheType(o.type)?.aptitudes || []).join(' ; '))}${ligne('Équipement', texteEquip(o) || (porteEngins(o) ? 'sans engin de siège' : ''))}${ligne('Notes', o.notes)}
        ${ligne('Aux ordres de', (etat.sieges[o.joueur]?.nom || o.joueur || '—') + (o.a_moi || arbitre ? '' : ' (vous le voyez, vous ne lui commandez pas)'))}
        ${(() => { const b = batDe.get(o.id); return b ? ligne('Bataille', `${b.nom} — ${b.chef?.nom || 'sans chef'}${b.chef?.pion === o.id ? ' (le chef se tient avec cette troupe)' : ''}${b.membres.find((x) => x.id === o.id)?.detachee ? ' — détachée : hors du secteur du chef, elle ne reçoit pas les ordres de la bataille' : ''}`) : ''; })()}</dl>${actionsBataille(o)}`;
      el.querySelector('.actions-bataille')?.addEventListener('click', (e) => {
        const act = e.target.closest('button')?.dataset.bat;
        if (act === 'toute') { fermerFiche(); choisirBataille(batDe.get(o.id)?.id); }
        if (act === 'detacher') { reorganiser('detacher', o.id, batDe.get(o.id)?.id); montrerFiche('force', o); }
      });
      el.querySelector('.actions-bataille select')?.addEventListener('change', (e) => { if (e.target.value) { reorganiser('rattacher', o.id, e.target.value); montrerFiche('force', o); } });
    } else {
      el.className = '';
      el.innerHTML = `<button class="fermer" type="button" aria-label="Fermer">×</button>
        <h3>${esc(o.titre)}</h3><p>${esc(o.estimation)}</p>
        <dl>${ligne('Certitude', o.certitude)}${ligne('Source', o.source)}${ligne('Âge', o.age)}${ligne('Lieu', o.lieu?.texte || 'sans lieu précis')}</dl>`;
    }
    el.querySelector('.fermer').addEventListener('click', fermerFiche);
  }
  // Dans la fiche d'une troupe à nous : « Toute la bataille », « Rattacher à… », « Détacher ».
  function actionsBataille(o) {
    if (!avecBatailles || !o.a_moi || lectureSeule()) return '';
    const b = bataillePour(batDe.get(o.id)?.id);
    const autres = HORS_BATAILLE.has(o.type) ? [] : batailles.filter((x) => bataillePour(x.id) && !x.membres.some((m) => m.id === o.id));
    const prevue = ordres.find((x) => x.reorganisation?.troupe === o.id);
    const html = (b ? `<button type="button" data-bat="toute" title="Un seul ordre pour toutes les troupes en ligne de la bataille">⚑ Toute la bataille</button>` : '')
      + (autres.length ? `<select aria-label="Rattacher cette troupe à une bataille"><option value="">Rattacher à…</option>${autres.map((x) => `<option value="${esc(x.id)}">${esc(x.nom)}</option>`).join('')}</select>` : '')
      + (b && b.chef.pion !== o.id && !HORS_BATAILLE.has(o.type) ? '<button type="button" data-bat="detacher" title="La sortir de sa bataille : compte pour un ordre">Détacher</button>' : '')
      + (prevue ? `<small>Sur la feuille : ${esc(texteReorganisation(prevue.reorganisation, o.nom, batParId.get(prevue.bataille)?.nom || '?'))}</small>` : '');
    return html ? `<div class="actions-bataille">${html}</div>` : '';
  }
  function fermerFiche() {
    $('fiche').hidden = true;
    for (const m of marquesObs.values()) m.el.classList.remove('choisi');
  }
  document.addEventListener('keydown', (e) => {
    // Échap lâche l'unité choisie, où que soit le curseur (champ de saisie compris), et ferme la fiche ouverte
    if (e.key !== 'Escape') return;
    if (!$('fiche').hidden) fermerFiche();
    if (pointeSuite) { pointeSuite = false; majRedaction(); return; }
    if (!lectureSeule() && cours.unite) deselectionner();
  });

  // =================================================================
  //                       LA FEUILLE D'ORDRES
  // =================================================================
  const verbesDePhase = cfg.verbes[partie.phase] || Object.values(cfg.verbes)[0];
  function verbesPour(f) { return (verbesDePhase[f.categorie] || verbesDePhase.colonne || []).filter((v) => !Array.isArray(v.types) || v.types.includes(f.type)); }      // « types » : un verbe réservé à certains pions (bombarder : le trébuchet)
  // ------------------------------------------------------------ le commandement
  // En assaut, un ordre ne part pas tout seul : à portée de voix du chef il prend effet tout de suite,
  // sinon un messager le porte (cavalier par les rues, barque sur l'eau), ou un dragon, ou un signal convenu.
  const CMD = cfg.commandement || null;
  let chef = etat.chef || null;
  const hyp =(a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function transmissionDe(o, tous) {
    if (!CMD || !enAssaut || !chef) return null;      // approche et plan : on se parle avant, pas de délai
    const f = forces.get(o.unite);
    if (!f || f.x == null) return null;
    const P = [chef.x, chef.y], U = [f.x, f.y];
    if (o.verbe === 'porter-ordre') return null;      // le dragon porteur reçoit l'ordre de vive voix ou va le chercher
    const porteur = tous.find((x) => x.verbe === 'porter-ordre' && x.porte && x.porte === o.cle);
    if (porteur) {
      const d = forces.get(porteur.unite);
      if (d && d.x != null) {
        const D = [d.x, d.y], duChef = chef.pion === d.id;
        const dist = (duChef ? 0 : hyp(D, P)) + hyp(duChef ? D : P, U);
        const h = dist / 1000 / (d.vitesses?.ligne_droite || 60);
        return { mode: 'dragon', porteur: d.nom, depart: { x: D[0], y: D[1] }, distance: Math.round(dist), duree: Math.round(h * 100) / 100,
          distance_texte: (dist / 1000).toFixed(1).replace('.', ',') + ' km', duree_texte: dureeEnTexte(h, 'h'), dans_le_tour: !dureeTour || h <= dureeTour,
          points: duChef ? [D, U] : [D, P, U], texte: `porté par ${d.nom}${duChef ? ' (le chef vient en personne)' : ''}` };
      }
    }
    if (/signal/i.test(quandDe(o) || '')) return { mode: 'signal', porteur: '', depart: null, texte: 'au signal convenu : part sans délai si le signal est donné et peut être perçu (le MJ en juge)', points: [] };
    if (chef.pion === f.id) return { mode: 'voix', porteur: '', depart: null, texte: 'le chef en personne : effet immédiat', points: [] };
    const memeSecteur = rattacher(P[0], P[1]).secteur?.id && rattacher(P[0], P[1]).secteur.id === f.lieu?.secteur?.id;
    if (memeSecteur || hyp(P, U) <= CMD.portee_voix_m) return { mode: 'voix', porteur: '', depart: null, texte: 'sous la main du chef : effet immédiat', points: [] };
    const eau = reseau.surEau ? (reseau.surEau(U[0], U[1]) || reseau.surEau(P[0], P[1])) : false;
    const genre = eau ? 'barque' : 'cavalier';
    const axe = reseau.tracer({ categorie: eau ? 'navires' : 'cavalerie', vitesses: CMD.messager[genre] }, P, U);
    if (!axe) return null;
    return { mode: 'messager', porteur: genre, depart: { x: P[0], y: P[1] }, distance: axe.distance, duree: axe.duree,
      distance_texte: axe.distance_texte, duree_texte: axe.duree_texte, dans_le_tour: !dureeTour || axe.duree <= dureeTour, points: axe.points,
      texte: `par ${genre === 'barque' ? 'barque' : 'messager à cheval'}, depuis le chef (${chef.nom})` };
  }
  const EMOJI_TRANSMISSION = { voix: '🗣️', messager: '🐎', dragon: '🐉', signal: '📯' };
  function phraseTransmission(t) {
    if (!t) return '';
    const e = t.porteur === 'barque' ? '🛶' : EMOJI_TRANSMISSION[t.mode] || '';
    if (t.mode === 'voix' || t.mode === 'signal') return `${e} ${t.texte}`;
    return `${e} ${t.texte} : ${t.distance_texte}, arrive dans ${t.duree_texte}` + (t.dans_le_tour ? '' : " — après la fin du tour : l'ordre ne prendra effet qu'au tour suivant");
  }

  // Un emoji par verbe, défini avec les verbes dans echelles/<id>.json.
  const emojis = new Map();
  for (const cats of Object.values(cfg.verbes)) for (const liste of Object.values(cats)) for (const v of liste) if (v.emoji && !emojis.has(v.id)) emojis.set(v.id, v.emoji);
  // Le genre de flèche d'un verbe (marche, assaut, feinte, vol, eau, messager, tenir, reconnaître).
  const genresFleche = new Map();
  for (const cats of Object.values(cfg.verbes)) for (const liste of Object.values(cats)) for (const v of liste) if (v.fleche && !genresFleche.has(v.id)) genresFleche.set(v.id, v.fleche);
  const flecheDe = (v, f) => {
    const id = v && typeof v === 'object' ? v.id : v;
    const propre = f && verbesPour(f).find((x) => x.id === id)?.fleche;
    return propre || genresFleche.get(id) || (f?.categorie === 'dragon' ? 'vol' : ['navires', 'barques'].includes(f?.categorie) ? 'eau' : 'marche');
  };
  const emojiDe = (v, f) => {
    if (!v) return '';
    if (v.libre || v.id === 'autre') return cfg.emoji_verbe_libre || '';      // un ordre écrit en clair n'a pas de pastille, sauf si l'échelle en donne une
    return (f && verbesPour(f).find((x) => x.id === v.id)?.emoji) || emojis.get(v.id) || cfg.emoji_par_defaut || '📌';
  };
  const verbeDe = (o) => {
    if (o.verbe === 'autre') return { id: 'autre', libelle: o.verbeLibre.trim(), libre: true, lourd: false };
    const f = forces.get(o.unite);
    const v = f && verbesPour(f).find((v) => v.id === o.verbe);
    return v ? { id: v.id, libelle: v.libelle, libre: false, lourd: !!v.lourd } : null;
  };
  const quandDe = (o) => (o.quand === 'autre' ? o.quandLibre.trim() : phase.moments[Number(o.quand)] || phase.moments[0]);
  if (enAssaut && etat.plan?.signaux?.length) phase.moments = [...phase.moments, ...etat.plan.signaux.map((sg) => `au signal : ${sg}`)];
  $('quand').innerHTML = phase.moments.map((m, i) => `<option value="${i}">${esc(m)}</option>`).join('') + '<option value="autre">Autre… (en clair)</option>';
  // ce que l'ordre attend, en cases que le moteur sait vérifier (page/declencheur.js), et le bouton du signal
  var declPage = creerDeclencheurPage({ esc, envoyer, api, avis: (t) => avis(t, true) });
  declPage.monter($('quand').parentElement, () => cours, () => { majRedaction(); sauver(); });
  var boutonSignal = !arbitre && etat.signal ? declPage.boutonSignal(etat.signal) : null;
  if (boutonSignal && $('rendre')) $('rendre').before(boutonSignal.el);

  // Éléments ajoutés à la rédaction (créés ici pour ne pas dépendre de index.html).
  const elTransmission = Object.assign(document.createElement('p'), { id: 'transmission', className: 'transmission', hidden: true });
  $('champ-qui').after(elTransmission);
  const elPorte = Object.assign(document.createElement('select'), { id: 'ordre-porte', hidden: true });
  elPorte.setAttribute('aria-label', 'Ordre porté par le dragon');
  $('verbe-libre').after(elPorte);
  elPorte.addEventListener('change', () => {
    cours.porte = elPorte.value || null;
    const o = ordres.find((x) => x.cle === cours.porte), f = o && forces.get(o.unite);
    if (f && f.x != null) { designerLieu(f.x, f.y, { genre: 'force', id: f.id, nom: f.nom }, calculerAxe(cours.unite, [f.x, f.y])); return; }
    majRedaction();
  });
  const elSignaux = document.createElement('div');
  elSignaux.id = 'signaux'; elSignaux.hidden = true;
  elSignaux.innerHTML = '<label for="texte-signaux"><strong>Signaux convenus</strong> <small>(un par ligne : trompe, bannière, feu de dragon… et ce qu\'ils déclenchent)</small></label><textarea id="texte-signaux" rows="3" maxlength="1200" placeholder="Trois sonneries de trompe : la réserve entre par la porte des Dragons"></textarea>';
  $('ordres').after(elSignaux);
  // Les champs de plus quand la partie a des batailles : « Rôles » (ordre de bataille), « Puis » (le second temps de
  // l'ordre) et « Arrêt » (ce qui l'arrête) — ces deux derniers valent aussi pour un ordre direct.
  var pointeSuite = false;      // le prochain clic droit sur la carte désigne le lieu du « puis » (« var » : lu par des gestes branchés plus haut)
  const elBataille = Object.assign(document.createElement('div'), { id: 'champs-bataille', hidden: true });
  elBataille.innerHTML = `
    <div class="champ" id="champ-roles"><label class="etiquette" for="roles">Rôles</label><div class="valeur"><textarea id="roles" rows="2" maxlength="400" placeholder="Facultatif : qui tire, qui monte, qui reste en réserve"></textarea></div></div>
    <div class="champ" id="champ-suite"><label class="etiquette" for="suite-verbe">Puis</label><div class="valeur">
      <input type="text" id="suite-verbe" maxlength="160" placeholder="Facultatif : le second temps de l'ordre, en clair">
      <input type="text" id="suite-si" maxlength="400" placeholder="si… (ce qui déclenche ce second temps)" aria-label="Condition du second temps">
      <div id="suite-ou" hidden></div>
      <div class="petits-boutons"><button type="button" id="suite-pointer">Désigner son lieu sur la carte</button><button type="button" id="suite-effacer-lieu" hidden>Effacer ce lieu</button></div>
    </div></div>
    <div class="champ" id="champ-arret"><label class="etiquette" for="arret">Arrêt</label><div class="valeur"><textarea id="arret" rows="2" maxlength="400" placeholder="Ce qui arrête l'ordre : jusqu'où, jusqu'à quand, à quelles pertes"></textarea><p id="arret-vide" class="note-discrete" hidden>Sans arrêt dit, la bataille poursuit jusqu'à ce que l'arbitre en juge.</p></div></div>`;
  $('condition').closest('.champ').after(elBataille);
  // la formation : sous le verbe, seulement pour un ordre de bataille qui a un lieu
  const elFormation = Object.assign(document.createElement('div'), { id: 'champ-formation', className: 'champ', hidden: true });
  elFormation.innerHTML = `<span class="etiquette" id="etiquette-formation">Formation</span><div class="valeur">
    <div class="petits-boutons" role="group" aria-labelledby="etiquette-formation">${Object.entries(FORMATIONS).map(([id, f]) => `<button type="button" data-formation="${id}" title="${esc(f.dit)}" aria-pressed="false">${esc(f.nom)}</button>`).join('')}</div>
    <p id="formation-face" class="note-discrete"></p>
    <div class="petits-boutons"><button type="button" id="formation-auto" hidden>Direction automatique</button></div></div>`;
  $('verbe').closest('.champ').after(elFormation);
  elFormation.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.formation) cours.formation = { id: b.dataset.formation, vers: cours.formation?.vers || null };
    else cours.formation = { id: cours.formation?.id || 'ligne', vers: null };
    majRedaction();
  });
  $('roles').addEventListener('input', (e) => { cours.roles = e.target.value; sauver(); });
  $('suite-verbe').addEventListener('input', (e) => { cours.suite = { ...suiteDe(cours), verbe: e.target.value }; sauver(); });
  $('suite-si').addEventListener('input', (e) => { cours.suite = { ...suiteDe(cours), si: e.target.value }; sauver(); });
  $('arret').addEventListener('input', (e) => { cours.arret = e.target.value; $('arret-vide').hidden = !(cours.bataille && !cours.arret.trim()); sauver(); });
  $('suite-pointer').addEventListener('click', () => { pointeSuite = !pointeSuite; majRedaction(); });
  $('suite-effacer-lieu').addEventListener('click', () => { cours.suite = { ...suiteDe(cours), lieu: null }; majRedaction(); });
  elSignaux.querySelector('textarea').addEventListener('input', (e) => { signaux = e.target.value.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 12); sauver(); });

  function majRedaction() {
    sauver();
    majCarte();
    if (arbitre) return;
    const f = forces.get(cours.unite);
    $('titre-redaction').firstChild.textContent = cours.modif != null ? `Modifier l'ordre ${cours.modif + 1}` : (document.getElementById('ordres-directs') ? 'Ordre direct' : 'Nouvel ordre');
    { const dd = document.getElementById('ordres-directs'); if (dd && (f || cours.modif != null)) dd.open = true; }      // on choisit un pion : le panneau de l'ordre direct s'ouvre
    const enCours = f && etat.ordres_en_cours?.[f.id];
    const bat = f && cours.bataille ? bataillePour(cours.bataille) : null;      // l'ordre en rédaction vaut pour toute une bataille
    if (cours.bataille && !bat) cours.bataille = null;
    const batPossible = f && !bat ? bataillePour(batDe.get(f.id)?.id) : null;      // la troupe choisie est d'une bataille à nous : on peut passer à l'ordre de bataille
    $('qui').innerHTML = bat
      ? `<button type="button" id="lacher" class="lacher" title="Lâcher cette bataille (Échap)" aria-label="Lâcher cette bataille">×</button><strong class="titre-bataille" style="--bat:${bat.teinte}">${esc(titreBataille(bat))} — ${enLigne(bat).length} troupe${enLigne(bat).length > 1 ? 's' : ''}</strong>`
        + `<small>Chef : ${esc(bat.chef.nom || '—')}, avec ${esc(f.nom)}</small><small>${esc(enLigne(bat).map((m) => m.nom).join(' · '))}</small>`
        + (bat.membres.some((m) => m.detachee) ? `<small class="en-cours">Détachée${bat.membres.filter((m) => m.detachee).length > 1 ? 's' : ''}, hors de cet ordre : ${esc(bat.membres.filter((m) => m.detachee).map((m) => m.nom).join(' · '))}</small>` : '')
        + (enCours ? `<small class="en-cours">Ordre en cours depuis le tour ${enCours.tour} : ${esc(emojiDe(enCours.verbe, f))} ${esc(enCours.verbe.libelle)}${enCours.lieu ? ' — ' + esc(enCours.lieu.texte) : ''}. Un nouvel ordre le remplace.</small>` : '')
        + `<small><button type="button" id="ordre-direct" class="lien-bataille">Ordre direct à ${esc(f.nom)} seule</button></small>`
      : f
      ? `<button type="button" id="lacher" class="lacher" title="Lâcher ce pion (Échap)" aria-label="Lâcher ce pion">×</button><strong>${esc(f.nom)}</strong><small>${esc([f.type_nom, f.commandant, f.effectif_texte].filter(Boolean).join(' — '))}</small>${f.a_bord_de ? `<small>à bord de : ${esc(forces.get(f.a_bord_de)?.nom || '')}</small>` : ''}`
        + (equipDe(f).length ? `<small>${esc(texteEquip(f))}</small>` : porteEngins(f) ? '<small>sans engin de siège</small>' : '')
        + (enCours ? `<small class="en-cours">Ordre en cours depuis le tour ${enCours.tour} : ${esc(emojiDe(enCours.verbe, f))} ${esc(enCours.verbe.libelle)}${enCours.lieu ? ' — ' + esc(enCours.lieu.texte) : ''}. Un nouvel ordre le remplace.</small>` : '')
        + (batPossible ? `<small><button type="button" id="toute-bataille" class="lien-bataille" style="--bat:${batPossible.teinte}" title="Un seul ordre pour toutes les troupes en ligne de la bataille">⚑ Toute la bataille : ${esc(batPossible.nom)}</button></small>` : '')
      : '<em>Cliquez un de vos pions sur la carte</em>';
    $('lacher')?.addEventListener('click', deselectionner);
    $('toute-bataille')?.addEventListener('click', () => choisirBataille(batPossible.id));
    $('ordre-direct')?.addEventListener('click', () => { cours.bataille = null; majRedaction(); });
    // les champs « Rôles », « Puis », « Arrêt » : seulement dans une partie qui a des batailles
    elBataille.hidden = !avecBatailles || !f;
    if (!elBataille.hidden) {
      const sv = suiteDe(cours);
      $('champ-roles').hidden = !bat;
      if ($('roles').value !== (cours.roles || '')) $('roles').value = cours.roles || '';
      if ($('suite-verbe').value !== sv.verbe) $('suite-verbe').value = sv.verbe;
      if ($('suite-si').value !== sv.si) $('suite-si').value = sv.si;
      if ($('arret').value !== (cours.arret || '')) $('arret').value = cours.arret || '';
      $('suite-ou').hidden = !sv.lieu;
      $('suite-ou').innerHTML = sv.lieu ? `<small>Vers : ${esc(sv.lieu.texte || texteLieu(sv.lieu))}</small>` : '';
      $('suite-pointer').textContent = pointeSuite ? 'Clic droit sur la carte… (annuler)' : sv.lieu ? 'Changer son lieu' : 'Désigner son lieu sur la carte';
      $('suite-pointer').classList.toggle('arme', pointeSuite);
      $('suite-effacer-lieu').hidden = !sv.lieu;
      $('arret-vide').hidden = !(bat && !(cours.arret || '').trim());
    } else pointeSuite = false;
    elFormation.hidden = !(bat && aFormation(cours));
    if (!elFormation.hidden) {
      const idF = FORMATIONS[cours.formation?.id] ? cours.formation.id : 'ligne', v = versDe(cours);
      for (const b of elFormation.querySelectorAll('[data-formation]')) b.setAttribute('aria-pressed', String(b.dataset.formation === idF));
      $('formation-face').textContent = `${FORMATIONS[idF].dit}. ${phraseFace(cours).replace(/^f/, 'F')}${v && !v.regle ? ' (au plus proche du point)' : ''}. Tirez la flèche sur la carte pour changer.${reculCours ? ' Rangée derrière une autre bataille qui vise le même point.' : ''}`;
      $('formation-auto').hidden = !cours.formation?.vers;
    }
    const sel = $('verbe');
    if (f) {
      sel.disabled = false;
      sel.innerHTML = '<option value="">— choisir —</option>'
        + verbesPour(f).map((v) => `<option value="${esc(v.id)}">${esc(emojiDe(v, f))} ${esc(v.libelle)}${v.lourd ? ' (action lourde)' : ''}</option>`).join('')
        + `<option value="autre">${cfg.emoji_verbe_libre ? esc(cfg.emoji_verbe_libre) + ' ' : ''}Autre… (en clair)</option>`;
      sel.value = cours.verbe;
      if (sel.value !== cours.verbe) { cours.verbe = ''; sel.value = ''; }
    } else {
      sel.disabled = true;
      sel.innerHTML = '<option value="">— choisir d\'abord une unité —</option>';
    }
    $('verbe-libre').hidden = cours.verbe !== 'autre';
    // « Porter un ordre » : le dragon se rattache à un autre ordre de la feuille
    const porteur = cours.verbe === 'porter-ordre';
    elPorte.hidden = !porteur;
    if (porteur) {
      const autres = ordres.filter((o, i) => i !== cours.modif && o.verbe !== 'porter-ordre' && !o.reorganisation);
      elPorte.innerHTML = '<option value="">— quel ordre porte-t-il ? —</option>' + autres.map((o) => `<option value="${esc(o.cle)}">Ordre ${ordres.indexOf(o) + 1} — ${esc(forces.get(o.unite)?.nom || '')} : ${esc(verbeDe(o)?.libelle || '')}</option>`).join('');
      elPorte.value = cours.porte || '';
      if (!autres.length) elPorte.innerHTML = "<option value=\"\">— donnez d'abord l'ordre à porter —</option>";
    }
    const tr = f ? transmissionDe(cours, cours.modif != null ? ordres.map((o, i) => (i === cours.modif ? cours : o)) : [...ordres, cours]) : null;
    elTransmission.hidden = !tr;
    elTransmission.textContent = phraseTransmission(tr);
    elTransmission.classList.toggle('tard', !!tr && tr.dans_le_tour === false);
    if ($('verbe-libre').value !== cours.verbeLibre) $('verbe-libre').value = cours.verbeLibre;
    if (cours.lieu) {
      const c = cours.cible ? `<small>Visé : ${esc(cours.cible.nom)}</small>` : '';
      const precis = cours.lieu.chateau != null ? (lieuxDuChateau().find((l) => l.id === cours.lieu.chateau)?.nom || '') : tourDe(cours.lieu.tour) ? nomTour(tourDe(cours.lieu.tour)) : texteLieu({ ...cours.lieu, secteur: null }).replace(/^Hors de la carte de jeu( — )?/, '');
      $('ou').innerHTML = `<strong>${esc(tourDe(cours.lieu.tour) ? 'Le rempart' : cours.lieu.secteur?.nom || 'Hors de la carte de jeu')}</strong>${c}<small>${esc(precis)}${!tourDe(cours.lieu.tour) && !km && surLeRempart(fond.rempart?.anneau, cours.lieu.x, cours.lieu.y) ? ' · sur le rempart' : ''}</small>`;
    } else $('ou').innerHTML = '<em>Clic droit sur la carte pour désigner le lieu</em>';
    majChoixChateau(f);
    const a = cours.axe;
    $('axe').hidden = !a;
    if (a) $('axe').innerHTML = texteAxe(a) + a.avertissements.map((w) => `<span class="alerte">${esc(w)}</span>`).join('');
    const manqueEngin = f ? Object.entries(EQUIP).filter(([cle, e]) => (e.verbes || []).includes(cours.verbe) && !aEngin(f, cle)) : [];
    $('engin-manquant').hidden = !manqueEngin.length;
    $('engin-manquant').textContent = manqueEngin.map(([cle, e]) => `${f.nom} n'a pas de ${cle} : ${e.sans || 'engin manquant'}.`).join(' ');
    // les verbes qui se donnent sur un quartier de la ville (réquisitionner, distribuer le grain, proclamer, pendre les pillards) : un quartier dans les murs, hors du Donjon Rouge ; on le dit, sans l'interdire
    if (['requisitionner', 'distribuer-grain', 'proclamer', 'pendre-pillards'].includes(cours.verbe)) {
      const sq = cours.lieu?.secteur, bon = !!sq && cours.lieu.dans_les_murs === true && sq.id !== 'donjon-rouge';
      const mot = !cours.lieu ? 'Désignez un quartier dans les murs (clic droit sur la carte) : cet ordre se donne sur un quartier de la ville.' : bon ? '' : `${sq?.nom || 'Ce lieu'} ne convient pas à cet ordre : choisissez un quartier dans les murs, hors du Donjon Rouge.`;
      if (mot) { $('engin-manquant').hidden = false; $('engin-manquant').textContent = [$('engin-manquant').textContent, mot].filter(Boolean).join(' '); }
    }
    $('tracer-axe').hidden = !(f && f.x != null && cours.lieu && !a);
    $('effacer-axe').hidden = !a;
    $('effacer-lieu').hidden = !cours.lieu;
    $('quand').value = cours.quand;
    $('quand-libre').hidden = cours.quand !== 'autre';
    declPage.montrer(cours, cours.quand === '0');
    if ($('quand-libre').value !== cours.quandLibre) $('quand-libre').value = cours.quandLibre;
    if ($('but').value !== cours.but) $('but').value = cours.but;
    if ($('condition').value !== cours.condition) $('condition').value = cours.condition;
    $('ajouter').textContent = cours.modif != null ? 'Enregistrer la modification' : 'Ajouter à la feuille';
    $('annuler').textContent = cours.modif != null ? 'Annuler la modification' : 'Effacer';
    $('ajouter').disabled = cours.modif == null && ordres.length >= limite;
    $('manque').hidden = true;
    for (const li of $('forces').children) li.classList.toggle('choisi', li.dataset.id === cours.unite);
  }
  const MODES = { 'ligne-droite': 'en ligne droite', rues: 'par les rues', 'hors-les-murs': 'hors les murs', routes: 'par les routes', mer: 'par mer', 'a-travers-champs': 'à travers champs' };
  function texteAxe(a) {
    let t = `<b>Axe : ${esc(a.distance_texte || '')}, environ ${esc(a.duree_texte)}</b> ${MODES[a.mode] || ''}`;
    if (a.rues?.length) t += ` — par ${esc(a.rues.join(', '))}`;
    return t + `<br><small>${esc(a.vitesse_texte || '')}</small>`;
  }

  $('verbe').addEventListener('change', (e) => { cours.verbe = e.target.value; majRedaction(); if (cours.verbe === 'autre') $('verbe-libre').focus(); });
  $('verbe-libre').addEventListener('input', (e) => { cours.verbeLibre = e.target.value; sauver(); });
  $('quand').addEventListener('change', (e) => { cours.quand = e.target.value; majRedaction(); if (cours.quand === 'autre') $('quand-libre').focus(); });
  $('quand-libre').addEventListener('input', (e) => { cours.quandLibre = e.target.value; sauver(); });
  $('but').addEventListener('input', (e) => { cours.but = e.target.value; sauver(); });
  $('condition').addEventListener('input', (e) => { cours.condition = e.target.value; sauver(); });
  $('tracer-axe').addEventListener('click', () => { cours.axe = calculerAxe(cours.unite, [cours.lieu.x, cours.lieu.y]); majRedaction(); });
  $('effacer-axe').addEventListener('click', () => { cours.axe = null; majRedaction(); });
  $('effacer-lieu').addEventListener('click', () => { cours.lieu = null; cours.cible = null; cours.axe = null; majRedaction(); });
  // ---- un lieu du Donjon Rouge comme destination : pour une troupe qui est au château, ou dont l'ordre y va, une liste
  // des lieux du plan que ce camp connaît (/api/chateau, déjà filtré). Le lieu part avec « chateau: id » : le serveur
  // (nettoyerLieu) garde l'id et écrit « quartier — nom du lieu ».
  function lieuxDuChateau() { return (dChateau?.plan?.monde ? dChateau.plan.lieux : []).filter((l) => l.point && l.nom && !l.sans_nom && !l.ailleurs); }
  const pointAuChateau = (x, y) => { const c = planChateau?.cadre; return !!c && x != null && y != null && x >= c[0] - 60 && x <= c[2] + 60 && y >= c[1] - 60 && y <= c[3] + 60; };      // dans le cadre du plan, à 60 m près
  const GENRES_CHATEAU = { porte: 'Portes', tour: 'Tours', mur: 'Murs et courtines', batiment: 'Bâtiments', cour: 'Cours', cave: 'Caves', escalier: 'Escaliers', echelle: 'Échelles', passage: 'Passages', barricade: 'Barricades', dehors: 'Abords' };
  const elChoixChateau = Object.assign(document.createElement('select'), { id: 'lieu-chateau', hidden: true });
  elChoixChateau.setAttribute('aria-label', 'Un lieu du Donjon Rouge comme destination');
  $('ou').after(elChoixChateau);
  elChoixChateau.addEventListener('change', () => {
    const l = lieuxDuChateau().find((x) => String(x.id) === elChoixChateau.value);
    if (l) {
      const lieu = lieuDe(l.point[0], l.point[1]);
      cours.lieu = { ...lieu, chateau: l.id, texte: `${lieu.secteur?.nom || 'Le Donjon Rouge'} — ${l.nom}` };
      cours.cible = null;
      if (cours.axe) cours.axe = calculerAxe(cours.unite, [l.point[0], l.point[1]]);
    } else if (cours.lieu) cours.lieu = lieuDe(cours.lieu.x, cours.lieu.y);      // « aucun » : le point reste, sans le nom du lieu
    majRedaction();
  });
  function majChoixChateau(f) {
    const lieux = f ? lieuxDuChateau() : [];
    const montre = lieux.length > 0 && !lectureSeule() && (pointAuChateau(f.x, f.y) || postesDe.has(f.id) || (!!cours.lieu && (cours.lieu.chateau != null || pointAuChateau(cours.lieu.x, cours.lieu.y))));
    elChoixChateau.hidden = !montre;
    if (!montre) return;
    const cle = lieux.map((l) => l.id).join('|');
    if (elChoixChateau.dataset.cle !== cle) {      // la liste ne change que si le camp découvre un lieu
      const groupes = new Map();
      for (const g of [...Object.values(GENRES_CHATEAU), 'Autres lieux']) groupes.set(g, []);      // les groupes dans l'ordre du tableau, les lieux par ordre alphabétique
      for (const l of [...lieux].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))) groupes.get(GENRES_CHATEAU[l.genre] || 'Autres lieux').push(l);
      elChoixChateau.innerHTML = '<option value="">— ou un lieu du Donjon Rouge —</option>'
        + [...groupes].filter(([, ls]) => ls.length).map(([g, ls]) => `<optgroup label="${esc(g)}">${ls.map((l) => `<option value="${esc(String(l.id))}">${esc(l.nom)}</option>`).join('')}</optgroup>`).join('');
      elChoixChateau.dataset.cle = cle;
    }
    elChoixChateau.value = cours.lieu?.chateau != null ? String(cours.lieu.chateau) : '';
  }
  $('annuler').addEventListener('click', () => { cours = vide(); majRedaction(); majFeuille(); });
  $('ajouter').addEventListener('click', () => {
    const manque = [];
    if (!cours.unite) manque.push('qui (cliquez un pion)');
    if (!verbeDe(cours)?.libelle) manque.push('quoi (le verbe)');
    if (!quandDe(cours)) manque.push('quand');
    if (!cours.but.trim()) manque.push('le but');
    if (cours.verbe === 'porter-ordre' && !ordres.some((o) => o.cle === cours.porte)) manque.push("l'ordre porté (donnez d'abord cet ordre, puis choisissez-le)");
    { const sv = suiteDe(cours); if (!sv.verbe.trim() && (sv.si.trim() || sv.lieu)) manque.push('ce que la troupe fait « puis » (ou effacez sa condition et son lieu)'); }
    if (manque.length) { $('manque').hidden = false; $('manque').textContent = 'Il manque : ' + manque.join(', ') + '.'; return; }
    const { modif, ...o } = cours;
    o.but = o.but.trim(); o.condition = o.condition.trim();
    // ce qui tient aux batailles n'est gardé que s'il dit quelque chose : sans batailles, l'ordre est écrit comme avant
    { const sv = suiteDe(o);
      if (o.bataille && bataillePour(o.bataille)) { o.roles = (o.roles || '').trim(); if (!o.roles) delete o.roles; } else { delete o.bataille; delete o.roles; }
      if (sv.verbe.trim()) o.suite = { verbe: sv.verbe.trim(), lieu: sv.lieu || null, si: sv.si.trim() }; else delete o.suite;
      o.arret = (o.arret || '').trim(); if (!o.arret) delete o.arret;
      if (aFormation(o)) o.formation = { id: FORMATIONS[o.formation?.id] ? o.formation.id : 'ligne', vers: o.formation?.vers || null }; else delete o.formation; }
    if (!o.cle) o.cle = cleNeuve();
    // une bataille n'a qu'un ordre par feuille : un second remplace le premier
    const deja = o.bataille ? ordres.findIndex((x, k) => k !== modif && ordreDeBataille(x, o.bataille)) : -1;
    if (deja >= 0) {
      ordres[deja] = { ...o, cle: ordres[deja].cle };
      if (modif != null) ordres.splice(modif, 1);
      $('message').className = ''; $('message').textContent = `${titreBataille(batParId.get(o.bataille))} avait déjà un ordre sur cette feuille : il est remplacé (un ordre par bataille).`;
    } else if (modif != null) ordres[modif] = o; else if (ordres.length < limite) ordres.push(o);
    pointeSuite = false;
    cours = vide();
    majRedaction();
    majFeuille();
  });

  function avertissementsFeuille() {
    const liste = [];
    const lourdes = new Map();
    for (const o of ordres) {
      const f = forces.get(o.unite), v = verbeDe(o);
      if (f?.categorie === 'dragon' && v?.lourd) lourdes.set(f.id, [...(lourdes.get(f.id) || []), v.libelle.toLowerCase()]);
    }
    for (const [id, l] of lourdes) {
      const max = forces.get(id).lourdes_par_tour ?? 1;
      if (l.length > max && partie.phase !== 'approche') liste.push(`${forces.get(id).nom} reçoit ${l.length} actions lourdes dans ce tour (${l.join(' ; ')}) : un dragon n'en mène en principe qu'une par tour, l'arbitre tranchera.`);
    }
    ordres.forEach((o, i) => {
      const f = forces.get(o.unite);
      if (o.reorganisation) return;      // rattacher, détacher : ni lieu, ni engin, ni trajet
      for (const [cle, e] of Object.entries(EQUIP))
        if (f && (e.verbes || []).includes(o.verbe) && !aEngin(f, cle))
          liste.push(`L'ordre ${i + 1} : ${f.nom} n'a pas de ${cle} — ${e.sans || 'engin manquant'}. L'arbitre tranchera.`);
      if (!o.lieu) liste.push(`L'ordre ${i + 1} ne désigne aucun lieu.`);
      const tr = transmissionDe(o, ordres);
      if (tr && tr.dans_le_tour === false) liste.push(`L'ordre ${i + 1} : le messager met ${tr.duree_texte} à atteindre ${f?.nom || "l'unité"} — l'ordre ne prendra effet qu'au tour suivant.`);
      if (enPlan && ordres.findIndex((x) => cleOrdre(x) === cleOrdre(o)) !== i) liste.push(`L'ordre ${i + 1} : ${f?.nom || 'cette unité'} a déjà un ordre dans le plan ; le MJ retiendra le dernier.`);
      if (o.axe && dureeTour && o.axe.duree > dureeTour) liste.push(`L'ordre ${i + 1} : trajet estimé à ${dureeEnTexte(o.axe.duree, cfg.unites.duree)}, plus long que le tour.`);
    });
    return liste;
  }

  function carteOrdre(o, i, { lecture = false, total = 0 } = {}) {
    // o : ordre du brouillon (lecture = false) ou ordre d'une feuille rendue (lecture = true)
    const nom = lecture ? o.unite.nom : forces.get(o.unite)?.nom;
    const verbe = lecture ? o.verbe : verbeDe(o);
    const quand = lecture ? o.quand : quandDe(o);
    const lieu = o.lieu ? esc(o.lieu.texte || texteLieu(o.lieu)) : '<em>aucun lieu désigné</em>';
    // l'ordre d'une bataille (une feuille rendue la porte en entier, le brouillon n'en garde que l'identifiant)
    const bat = o.bataille ? (lecture ? o.bataille : batParId.get(o.bataille)) : null;
    const teinte = bat ? batParId.get(bat.id)?.teinte : null;
    const transmis = () => { const tr = lecture ? o.transmission : transmissionDe(o, ordres); return tr ? `<span class="ligne transmis${tr.dans_le_tour === false ? ' tard' : ''}"><i>Transmis</i>${esc(phraseTransmission(tr))}</span>` : ''; };
    if (o.reorganisation) {
      // rattacher une troupe à une bataille, ou l'en détacher : une ligne, sans « modifier »
      const r = o.reorganisation, nomT = lecture ? r.troupe?.nom : forces.get(r.troupe)?.nom;
      const phrase = `<span class="ligne"><b>⚑ ${esc(texteReorganisation(r, nomT || '?', bat?.nom || '?'))}</b></span><span class="ligne"><small>Réorganisation : compte pour un ordre.</small></span>${transmis()}`;
      const actionsR = lecture ? '' : `<div class="actions">
        <button type="button" data-act="monter" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Monter l'ordre ${i + 1}" title="Monter">↑</button>
        <button type="button" data-act="descendre" data-i="${i}" ${i === total - 1 ? 'disabled' : ''} aria-label="Descendre l'ordre ${i + 1}" title="Descendre">↓</button>
        <button type="button" data-act="supprimer" data-i="${i}">Supprimer</button></div>`;
      return `<li class="carte-ordre reorganisation${teinte ? ' de-bataille' : ''}" ${teinte ? `style="--bat:${teinte}"` : ''} data-i="${i}"><span class="rang">${i + 1}</span><div class="phrase">${phrase}</div>${actionsR}</li>`;
    }
    const troupes = bat ? (lecture ? bat.membres || [] : enLigne(bat)).map((m) => m.nom) : [];
    const sv = o.suite && (typeof o.suite.verbe === 'string' ? o.suite.verbe : o.suite.verbe?.libelle) ? o.suite : null;
    const lignes = [
      bat ? `<span class="ligne"><b>⚑ ${esc(titreBataille(bat))}</b> — <span class="emoji-verbe">${esc(emojiDe(verbe, forces.get(lecture ? o.unite.id : o.unite)))}</span> ${esc(verbe?.libelle || '?')}${verbe?.lourd ? ' <small>(action lourde)</small>' : ''}</span><span class="ligne troupes-bataille">${esc(troupes.join(' · '))}${lecture && bat.detachees?.length ? ` <span class="detachees">(détachées, hors de l'ordre : ${esc(bat.detachees.map((m) => m.nom).join(' · '))})</span>` : ''}</span>` :
      `<span class="ligne"><b>${esc(nom)}</b> — <span class="emoji-verbe">${esc(emojiDe(verbe, forces.get(lecture ? o.unite.id : o.unite)))}</span> ${esc(verbe?.libelle || '?')}${verbe?.lourd ? ' <small>(action lourde)</small>' : ''}</span>`,
      `<span class="ligne"><i>Où</i>${lieu}${o.cible ? ` <small>(visé : ${esc(o.cible.nom)})</small>` : ''}</span>`,
      o.axe ? `<span class="ligne"><i>Axe</i>${esc(o.axe.distance_texte)}, env. ${esc(o.axe.duree_texte)}${o.axe.rues?.length ? ', par ' + esc(o.axe.rues.join(', ')) : ''}</span>` : '',
      `<span class="ligne"><i>Quand</i>${esc(quand)}${!lecture && declPage.resume(o) ? ' <small>— part de lui-même quand : ' + esc(declPage.resume(o)) + '</small>' : ''}</span>`,
      `<span class="ligne"><i>But</i>${esc(o.but)}</span>`,
      bat && aFormation(o) && (!lecture || o.formation) ? `<span class="ligne"><i>Formation</i>${esc(FORMATIONS[FORMATIONS[o.formation?.id] ? o.formation.id : 'ligne'].nom)}, ${esc(phraseFace(o))}</span>` : '',
      bat && o.roles ? `<span class="ligne"><i>Rôles</i>${esc(o.roles)}</span>` : '',
      o.par === 'chef' && o.risque ? `<span class="ligne"><i>Risque</i>${esc(o.risque)}</span>` : '',
      o.condition ? `<span class="ligne"><i>Condition</i>${esc(o.condition)}</span>` : '',
      sv ? `<span class="ligne suite"><i>Puis</i>${esc(typeof sv.verbe === 'string' ? sv.verbe : sv.verbe.libelle)}${sv.lieu ? ' — ' + esc(sv.lieu.texte || texteLieu(sv.lieu)) : ''}${sv.si ? ' — ' + esc(/^si\b/i.test(sv.si) ? sv.si : 'si ' + sv.si) : ''}</span>` : '',
      o.arret ? `<span class="ligne arret"><i>Arrêt</i>${esc(o.arret)}</span>` : '',
      transmis(),
    ].join('');
    const actions = lecture ? '' : `<div class="actions">
        <button type="button" data-act="monter" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Monter l'ordre ${i + 1}" title="Monter">↑</button>
        <button type="button" data-act="descendre" data-i="${i}" ${i === total - 1 ? 'disabled' : ''} aria-label="Descendre l'ordre ${i + 1}" title="Descendre">↓</button>
        <button type="button" data-act="modifier" data-i="${i}">Modifier</button>
        <button type="button" data-act="supprimer" data-i="${i}">Supprimer</button></div>`;
    const marque = o.par === 'chef' ? '<span class="par-chef" title="Ordre inscrit par le chef des armées">⚔ par le chef des armées</span>' : '';
    return `<li class="carte-ordre${!lecture && cours.modif === i ? ' en-modif' : ''}${o.par === 'chef' ? ' du-chef' : ''}${teinte ? ' de-bataille' : ''}" ${teinte ? `style="--bat:${teinte}"` : ''} data-i="${i}"><span class="rang">${i + 1}</span><div class="phrase">${marque}${lignes}</div>${actions}</li>`;
  }

  // Où en est le tour : qui a rendu, et si l'IA ou le MJ travaillent.
  function majEtatTour() {
    const t = etat.tour_etat;
    const ia = (s) => !!t.auto || (partie.mode === 'ia' && s.tenu_par === 'ia');
    // Une médaille par siège : couronne pour un souverain, bannière pour les capitaines ; halo à la couleur du siège.
    // Trois états : « rendu » (coche), « joue » (l'IA écrit en ce moment, ou l'humain a la main : halo qui bat), « attend ».
    // Le décalage --t cale l'animation sur l'heure : elle ne repart pas de zéro à chaque rafraîchissement de la liste.
    const ICONE_SIEGE = {
      souverain: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18.5h18l1-10-5.2 4.3L12 5l-4.8 7.8L2 8.5z"/><rect x="3" y="19.6" width="18" height="2" rx=".8"/></svg>',
      capitaines: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.5h1.8v19H5z"/><path d="M7.6 4h12.2l-3 4.2 3 4.2H7.6z"/></svg>',
    };
    const calage = `--t:-${Date.now() % 2400}ms`, rendusVus = majEtatTour.rendus, rendusNeufs = new Set();
    const puces = Object.entries(etat.sieges).map(([id, s]) => {
      const rendu = !!t.rendues[id], auto = ia(s), ecrit = !rendu && (auto ? (t.ia_en_cours || []).includes(id) || (t.en_cours?.quoi === 'ia' && t.en_cours.siege === id) : true);
      const classe = rendu ? 'rendu' : ecrit ? 'joue' : 'attend';
      const mot = rendu ? 'tour fini' : ecrit ? (auto ? 'écrit ses ordres' : 'à vous de jouer') : 'en attente';
      const signe = rendu ? '<svg class="coche" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>' : ecrit ? '<span class="points" aria-hidden="true"><i></i><i></i><i></i></span>' : '<span class="sablier" aria-hidden="true">⧗</span>';
      const neuf = rendu && rendusVus && !rendusVus.has(id);
      if (rendu) rendusNeufs.add(id);
      return `<li class="${classe}${id === siege ? ' moi' : ''}${neuf ? ' neuf' : ''}" style="--c:${esc(s.couleur || '#6b5a4a')};${calage}" title="${esc(s.role || '')}">`
        + `<span class="medaille">${s.etat_major ? ICONE_SIEGE.capitaines : ICONE_SIEGE.souverain}</span>`
        + `<span class="qui"><b>${esc(s.nom)}</b><small>${auto ? '<span class="ia">IA</span>' : ''}${mot}</small></span>${signe}</li>`;
    }).join('');
    majEtatTour.rendus = rendusNeufs;      // la coche ne se trace qu'une fois, quand le siège vient de rendre
    const noms = (l) => l.map((s) => etat.sieges[s]?.nom || s).join(', ');
    let phrase = '', classe = '';
    if (t.ia_en_cours?.length > 1) { phrase = `Les IA jouent en même temps : ${esc(noms(t.ia_en_cours))}…`; classe = 'actif'; }
    else if (t.en_cours?.quoi === 'ia') { phrase = `L'IA joue ${esc(etat.sieges[t.en_cours.siege]?.nom || '')}…`; classe = 'actif'; }
    else if (t.en_cours?.quoi === 'mj') { const d = t.en_cours.detail_arbitre || t.en_cours.detail; phrase = (d ? `Le MJ résout le tour : ${esc(d)}…` : 'Le MJ résout le tour…') + '<span id="compte-arbitre"></span>'; classe = 'actif'; }      // detail : où en est l'arbitrage par zones (serveur.mjs)
    else if (t.abandon_en_cours) { phrase = t.arret_table ? "La table arrête la partie : l'arbitre fait le compte final…" : "La retraite générale est sonnée : l'arbitre fait le compte final…"; classe = 'actif'; }
    else if (t.etape === 'finie') { phrase = 'La partie est terminée' + (t.fin?.issue_lue || t.fin?.issue ? ' : ' + esc(t.fin.issue_lue || t.fin.issue) : '') + '. Le compte final est dans le compte rendu.' + (t.palmares ? ` <a class="lien-palmares" href="${esc(t.palmares)}">Voir le palmarès illustré</a>` : t.palmares_en_cours ? ' Le chroniqueur écrit le palmarès…' : ''); classe = 'actif'; }
    else if (t.etape === 'ordres') phrase = `On attend : ${esc(noms(t.attend))}.` + (t.lanceur_actif && Object.entries(etat.sieges).some(([id, s]) => ia(s) && !t.rendues[id]) ? " L'IA adverse prépare ses ordres en même temps." : '');
    else if (t.etape === 'ia') { phrase = "Toutes les feuilles humaines sont rendues : l'IA adverse va jouer."; classe = 'actif'; }
    else if (t.etape === 'mj') { phrase = 'Toutes les feuilles sont rendues : le MJ va résoudre.'; classe = 'actif'; }
    else if (t.etape === 'attente-ia') phrase = `Feuilles humaines rendues. Le lancement automatique est coupé (lanceur.json) : il reste à faire jouer ${esc(noms(t.attend))}, puis le MJ.`;
    else if (t.etape === 'attente-mj') phrase = 'Toutes les feuilles sont rendues. Le lancement automatique est coupé (lanceur.json) : le tour attend le MJ.';
    const erreur = t.erreurs?.length ? `<p class="erreur">Dernier échec (${esc(t.erreurs.at(-1).quoi)}) : ${esc(t.erreurs.at(-1).message)}</p>` : '';
    // « Tout en IA » : un clic arme, le second lance (les brouillons en cours ne seront pas rendus)
    const auto = !t.lanceur_actif ? '' : t.auto
      ? `<p class="auto-ia actif">▶ Tous les sièges sont joués par l'IA ${t.auto.continu ? 'en continu' : 'pour ce tour'}. <button type="button" data-auto="stop">■ Arrêter</button>${arbitre ? '' : ' <a href="?joueur=arbitre" target="_blank" rel="noopener">Ouvrir la tribune (commentaire)</a>'}</p>`
      : `<p class="auto-ia"><button type="button" data-auto="tour" title="Les trois sièges sont joués par l'IA pour ce tour, puis l'arbitre résout ; ensuite chacun reprend son siège">▶ Jouer ce tour en IA</button> <button type="button" data-auto="continu" title="Tous les tours s'enchaînent en IA jusqu'à ce qu'on arrête">▶▶ Enchaîner</button></p>`;
    // la pause, depuis la tribune : coupe ou rallume le lancement automatique, quel que soit le mode
    const occupe = !!t.en_cours || (t.ia_en_cours || []).length > 0;
    // la fin décidée par la table (tribune seule) : deux clics, puis l'arbitre fait le compte final sans résoudre le tour ouvert
    const finTable = !arbitre || t.etape === 'finie' || t.abandon_en_cours ? '' : `<p class="fin-table"><button type="button" data-fin-table${t.en_cours?.quoi === 'mj' ? ' disabled' : ''} title="${t.en_cours?.quoi === 'mj' ? "L'arbitre résout le tour : attendez qu'il ait fini" : "Arrête la partie ici : le tour ouvert n'est pas joué, l'arbitre fait le compte final, puis viennent les leçons et le palmarès"}">⏹ Mettre fin à la partie</button></p>`;
    const pause = (!arbitre || t.etape === 'finie' ? '' : t.lanceur_actif
      ? `<p class="pause-partie">${Number.isFinite(t.pause_apres_tour) ? `<small>Pause prévue quand l'arbitre aura résolu le tour ${t.pause_apres_tour}.</small> ` : ''}<button type="button" data-lanceur="pause" title="Plus rien ne repart : ce qui tourne déjà (une IA qui écrit, l'arbitre qui résout) va à son terme, puis la partie attend">⏸ Mettre la partie en pause</button></p>`
      : `<p class="pause-partie en-pause"><strong>⏸ Partie en pause.</strong> ${occupe ? 'Ce qui tournait encore se termine, puis tout attend. ' : ''}<button type="button" data-lanceur="reprise">▶ Reprendre</button> <button type="button" data-lanceur="reprise-tour" title="Rallume la partie jusqu'à ce que l'arbitre ait résolu le tour ouvert, puis elle se remet seule en pause">▶| Reprendre pour 1 tour</button></p>`) + finTable;
    // où en est l'arbitre, étape par étape (tour_etat.progression, serveur.mjs) : une barre et la liste des étapes
    const pr = t.en_cours?.quoi === 'mj' && Array.isArray(t.progression?.etapes) ? t.progression : null, pc = pr ? Math.round(fBarreArbitre(pr) * 1000) / 10 : 0;      // au temps, recalée sur les étapes (fBarreArbitre)
    const barre = !pr ? '' : `<div class="barre-arbitre" role="progressbar" aria-label="Avancement de l'arbitre" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}"><span style="width:${pc}%"></span></div>${pr.total ? `<p class="compte-items">${pr.faits} sur ${pr.total} réglés</p>` : ''}`
      + `<ol class="etapes-arbitre">${pr.etapes.map((e) => `<li class="${e.etat === 'fait' ? 'fait' : e.etat === 'en_cours' ? 'en-cours' : ''}">${esc(e.nom)}${e.detail ? ` <small>${esc(e.detail)}</small>` : ''}</li>`).join('')}</ol>`;
    // la retraite générale : un petit bouton, pour un siège humain, tant que la partie dure et que l'arbitre ne résout pas
    const abandon = arbitre || tenuParIA || t.etape === 'finie' || t.abandon_en_cours || t.en_cours?.quoi === 'mj' || !t.lanceur_actif || ia(etat.sieges[siege] || {}) ? ''
      : `<p class="abandon"><button type="button" data-abandon title="L'arbitre arrête la partie, fait le compte final, puis viennent le palmarès illustré et les leçons de chacun">🏳 Abandonner la partie</button></p>`;
    // la partie finie : un bouton range la partie dans les archives et ouvre la composition de la suivante (serveur.mjs,
    // POST /api/prochaine-partie). Grisé tant que le palmarès ou les leçons s'écrivent encore. Deux clics : le premier arme.
    if (prochaineLancee) return;      // la table redémarre : on garde le message d'attente
    const armee = Date.now() - prochaineArmee < 6000;
    const prochaine = t.etape !== 'finie' || !t.prochaine || tenuParIA ? ''
      : `<p class="prochaine-partie"><button type="button" class="principal" data-prochaine ${t.prochaine.possible ? '' : 'disabled'} title="Range cette partie dans les archives (avec son palmarès), puis ouvre la composition de la suivante : chacun y choisit son siège et son armée">${armee ? 'Confirmer : ranger cette partie et ouvrir la suivante' : '⚑ Poser la prochaine partie'}</button>${t.prochaine.possible ? '' : ` <small>${esc(t.prochaine.attend || '')}</small>`}</p>`;
    $('etat-tour').innerHTML = `<ul class="sieges-tour">${puces}</ul><p class="${classe}">${phrase}</p>${barre}${erreur}${auto}${pause}${abandon}${prochaine}`;
    majCompteArbitre();
    if (t.etape === 'finie' && t.palmares && !arbitre) ouvrirPalmares(t.palmares);
  }
  // Le palmarès de fin s'ouvre de lui-même par-dessus la table, une seule fois par partie et par navigateur ; le lien du
  // bandeau le rouvre. (Un nouvel onglet ouvert sans clic serait bloqué par le navigateur.)
  function ouvrirPalmares(url, force = false) {
    const cle = `palmares-vu:${partie.id || ''}:${etat.tour_etat?.fin?.tour ?? ''}`;
    if (!url || document.getElementById('voile-palmares')) return;
    if (!force) { try { if (localStorage.getItem(cle)) return; } catch { /* sans mémoire : il s'ouvrira à chaque chargement */ } }
    try { localStorage.setItem(cle, '1'); } catch { /* rien */ }
    const voile = Object.assign(document.createElement('div'), { id: 'voile-palmares' });
    voile.innerHTML = `<div class="cadre-palmares"><button type="button" class="fermer-palmares" title="Revenir à la table">✕ Fermer</button><iframe src="${esc(url)}" title="Le palmarès de la partie"></iframe></div>`;
    const fermer = () => voile.remove();
    voile.addEventListener('click', (e) => { if (e.target === voile || e.target.closest('.fermer-palmares')) fermer(); });
    document.addEventListener('keydown', function echap(e) { if (e.key === 'Escape') { fermer(); document.removeEventListener('keydown', echap); } });
    document.body.append(voile);
  }
  $('etat-tour').addEventListener('click', (e) => { const l = e.target.closest('a.lien-palmares'); if (l) { e.preventDefault(); ouvrirPalmares(l.getAttribute('href'), true); } });
  var prochaineArmee = 0, prochaineLancee = false;      // var : majEtatTour, défini plus haut, peut être appelé avant cette ligne
  $('etat-tour').addEventListener('click', async (e) => {
    const pp = e.target.closest('button[data-prochaine]');
    if (pp) {
      if (Date.now() - prochaineArmee >= 6000) { prochaineArmee = Date.now(); majEtatTour(); setTimeout(() => { if (!prochaineLancee) majEtatTour(); }, 6100); return; }
      pp.disabled = true;
      try { await envoyer(`/api/prochaine-partie${location.search}`, 'POST', { confirmer: true }); }
      catch (err) { prochaineArmee = 0; pp.disabled = false; pp.textContent = err.message; return; }
      prochaineLancee = true;
      $('etat-tour').innerHTML = '<p class="actif">La partie est rangée dans les archives. La table redémarre pour la suivante…</p>';
      // la table s'est arrêtée : on attend son retour, puis on passe à l'écran de sélection de la nouvelle partie
      const debut = Date.now();
      const guetter = async () => {
        try { const r = await fetch('/api/siege-choisi', { cache: 'no-store' }); if (r.ok && (await r.json()).ouverte) { location.href = '/page/selection.html'; return; } } catch { /* pas encore revenue */ }
        if (Date.now() - debut > 180000) { $('etat-tour').innerHTML = '<p class="erreur">La table n’est pas revenue. Voyez archives/prochaine-partie.log, puis relancez-la (demarrer.ps1).</p>'; return; }
        setTimeout(guetter, 2000);
      };
      setTimeout(guetter, 3000);
      return;
    }
    const ft = e.target.closest('button[data-fin-table]');
    if (ft) {      // deux clics : le premier arme, le second arrête la partie
      if (!ft.dataset.arme) { ft.dataset.arme = '1'; ft.textContent = "Confirmer : la partie s'arrête ici"; setTimeout(() => { if (ft.isConnected) majEtatTour(); }, 6000); return; }
      ft.disabled = true;
      try { await envoyer(`/api/fin-partie${location.search}`, 'POST', { confirmer: true }); ft.textContent = 'Fin de partie demandée…'; }
      catch (err) { ft.disabled = false; ft.textContent = err.message; }
      return;
    }
    const ab = e.target.closest('button[data-abandon]');
    if (ab) {      // deux clics : le premier arme, le second sonne la retraite
      if (!ab.dataset.arme) { ab.dataset.arme = '1'; ab.textContent = "Confirmer : la partie s'arrête ici"; setTimeout(() => { if (ab.isConnected) majEtatTour(); }, 6000); return; }
      ab.disabled = true;
      try { await envoyer(`/api/abandon${location.search}`, 'POST', { confirmer: true }); ab.textContent = 'Retraite sonnée…'; }
      catch (err) { ab.disabled = false; ab.textContent = err.message; }
      return;
    }
    const bp = e.target.closest('button[data-lanceur]');
    if (bp) {
      bp.disabled = true;
      try { await envoyer(`/api/partie${location.search}`, 'POST', { lanceur: bp.dataset.lanceur }); location.reload(); }
      catch (err) { bp.disabled = false; bp.textContent = err.message; }
      return;
    }
    const b = e.target.closest('button[data-auto]');
    if (!b) return;
    if (b.dataset.auto !== 'stop' && !b.dataset.arme) {      // premier clic : on demande confirmation sur le bouton même
      b.dataset.arme = '1'; b.textContent = b.dataset.auto === 'tour' ? 'Confirmer : ce tour, tout en IA' : 'Confirmer : tous les tours en IA';
      setTimeout(() => { if (b.isConnected) { delete b.dataset.arme; majEtatTour(); } }, 5000);
      return;
    }
    b.disabled = true;
    try { await envoyer(`/api/partie${location.search}`, 'POST', { auto: b.dataset.auto }); location.reload(); }
    catch (err) { b.disabled = false; b.textContent = err.message; }
  });

  const elSansOrdre = Object.assign(document.createElement('div'), { id: 'sans-ordre', hidden: true });
  $('avertissements').after(elSansOrdre);
  elSansOrdre.addEventListener('click', (e) => { const b = e.target.closest('button[data-unite]'); if (b) { choisirUnite(b.dataset.unite); pions.get(b.dataset.unite) && glisserVersUnite(b.dataset.unite); } });
  function glisserVersUnite(id) { const f = forces.get(id); try { if (f?.x != null && typeof glisserVers === 'function') glisserVers(f.x, f.y, f.x, f.y); } catch { /* hors carte */ } }
  function majFeuille() {
    sauver();
    try { majCarte(); } catch (err) { console.error('majCarte', err); }      // une erreur de dessin sur la carte ne doit pas figer la liste et le compteur
    majEtatTour();
    majPlanEnCours();      // le plan de campagne adopté, s'il y en a un : ses boutons suivent la feuille
    if (arbitre) return;
    if (verrou || tenuParIA) {
      $('redaction').hidden = true;
      $('boutons-rendre').hidden = true;
      const f = verrou;
      $('etat-feuille').innerHTML = f
        ? `<div class="verrou">Tour fini pour ce siège : feuille rendue le ${new Date(f.rendu_le).toLocaleString('fr-FR')}, verrouillée jusqu'au tour suivant.</div>`
        : "<div class=\"verrou\">Ce siège est tenu par l'IA dans ce mode de partie : vous regardez, vous n'ordonnez pas.</div>";
      $('ordres').innerHTML = f ? f.ordres.map((o, i) => carteOrdre(o, i, { lecture: true })).join('') : '';
      $('avertissements').innerHTML = (f?.avertissements || []).map((a) => `<p>${esc(a)}</p>`).join('');
      majJauge(null);
      return;
    }
    // la feuille se rouvre sans rechargement quand le tour change (changerDeTour) : ce que le verrou avait caché revient
    $('redaction').hidden = !!msgCmd;
    $('boutons-rendre').hidden = false;
    elSignaux.hidden = !enPlan;
    const zone = elSignaux.querySelector('textarea');
    if (document.activeElement !== zone && zone.value !== signaux.join('\n')) zone.value = signaux.join('\n');
    $('etat-feuille').innerHTML = '';
    $('ordres').innerHTML = ordres.length
      ? ordres.map((o, i) => carteOrdre(o, i, { total: ordres.length })).join('')
      : `<li class="feuille-vide">${enPlan ? esc(phase.aide || "Le plan d'assaut : un ordre par unité, sans plafond.") : `La feuille est vide. Un lot compte au plus ${limitePhase} ordres ; un pion sans ordre poursuit ${enAssaut ? 'son plan' : 'le précédent'}.`}</li>`;
    $('avertissements').innerHTML = avertissementsFeuille().map((a) => `<p>${esc(a)}</p>`).join('');
    // ce qui reste à décider : nos unités que ni la feuille ni un ordre en cours ne touchent
    // (un ordre de bataille du brouillon couvre toutes ses troupes en ligne ; un ordre en cours « par bataille » est déjà dans enCours)
    const servies = couvertesPar(ordres), enCours = etat.ordres_en_cours || {};
    const libres = [...forces.values()].filter((f) => f.a_moi && !servies.has(f.id) && !enCours[f.id] && !etat.ordres_allies?.[f.id]);      // ni ordre de nous, ni ordre de notre lieutenant
    elSansOrdre.hidden = !libres.length;
    elSansOrdre.innerHTML = libres.length ? `<span>Sans ordre (${libres.length}) :</span> ` + libres.map((f) => `<button type="button" data-unite="${esc(f.id)}" title="Choisir cette unité">${esc(f.nom)}</button>`).join(' ') : '';
    for (const [id, m] of pions) m.el.classList.toggle('sans-ordre', libres.some((f) => f.id === id));
    $('ajouter').disabled = cours.modif == null && ordres.length >= limite;
    majJauge(libres.length);
  }

  // La jauge en bas à droite de la carte : le compte des ordres du tour ; pleine, elle devient « Fin du tour »
  // La jauge pleine rend directement la feuille, comme le bouton du panneau.
  var finAuto = null, libresJauge = 0;             // finAuto : le compte à rebours de la fin de tour lancée d'office
  function majJauge(nLibres) {
    const j = $('jauge-ordres');
    if (nLibres == null) { annulerFinAuto(false); j.hidden = true; return; }
    libresJauge = nLibres;
    const n = ordres.length, plein = limitePhase ? n >= limitePhase : n > 0 && nLibres === 0;
    if (!plein) annulerFinAuto(false);
    if (finAuto) {
      j.hidden = false; j.disabled = false; j.classList.add('plein', 'arme');
      j.textContent = `Fin du tour dans ${finAuto.reste} s · cliquer pour annuler`;
      j.title = 'Le chef des armées a rempli la feuille : elle part toute seule. Un clic ici, Échap ou une retouche de la feuille annule.';
      return;
    }
    j.hidden = !plein; j.disabled = !plein;
    j.classList.toggle('plein', plein); j.classList.remove('arme');
    j.textContent = 'Fin du tour';
    j.title = plein ? 'Rendre la feuille et finir le tour' : 'Ordres donnés ce tour';
  }
  // Dès que le chef des armées a inscrit lui-même le dernier ordre d'une feuille pleine, le tour se finit d'office
  // après un court compte à rebours, le temps de dire non.
  function lancerFinAuto(secondes = 8) {
    annulerFinAuto(false);
    if (verrou || lectureSeule() || arbitre || !limitePhase || ordres.length < limitePhase) return;
    const empreinte = JSON.stringify(ordres);
    finAuto = { reste: secondes, t: setInterval(() => {
      if (!finAuto) return;
      if (JSON.stringify(ordres) !== empreinte) return annulerFinAuto();      // la feuille a été retouchée : on ne rend rien d'office
      finAuto.reste--;
      if (finAuto.reste > 0) return majJauge(libresJauge);
      annulerFinAuto(false);
      $('rendre').click();
    }, 1000) };
    majJauge(libresJauge);
  }
  function annulerFinAuto(redessiner = true) {
    if (!finAuto) return;
    clearInterval(finAuto.t); finAuto = null;
    if (redessiner) majJauge(libresJauge);
  }
  document.addEventListener('keydown', (e) => { if (finAuto && (e.key === 'Escape' || /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) annulerFinAuto(); }, true);
  $('jauge-ordres').addEventListener('click', () => {
    if (finAuto) return annulerFinAuto();
    $('jauge-ordres').blur();
    $('rendre').click();
  });

  $('ordres').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (b) {
      const i = Number(b.dataset.i), act = b.dataset.act;
      if (act === 'supprimer') ordres.splice(i, 1);
      if (act === 'monter' && i > 0) [ordres[i - 1], ordres[i]] = [ordres[i], ordres[i - 1]];
      if (act === 'descendre' && i < ordres.length - 1) [ordres[i + 1], ordres[i]] = [ordres[i], ordres[i + 1]];
      cours = act === 'modifier' ? { ...vide(), ...structuredClone(ordres[i]), modif: i } : cours.modif != null ? vide() : cours;
      if (act === 'modifier') $('redaction').scrollIntoView({ block: 'start', behavior: 'smooth' });
      majRedaction();
      majFeuille();
      return;
    }
    const li = e.target.closest('.carte-ordre');
    if (li) { const o = (verrou ? verrou.ordres : ordres)[Number(li.dataset.i)]; formationVue = o || null; montrerOrdre(o); majFantomes(); }
  });
  function montrerOrdre(o) {
    const pts = [...(o.axe?.points || [])];
    if (o.lieu) pts.push([o.lieu.x, o.lieu.y]);
    if (o.suite?.lieu) pts.push([o.suite.lieu.x, o.suite.lieu.y]);
    const f = forces.get(typeof o.unite === 'string' ? o.unite : o.unite?.id);
    if (f && f.x != null) pts.push([f.x, f.y]);
    if (!pts.length) return;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), m = km ? 15 : 250;
    carte.cadrer(Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m, 60);
  }

  // Fin du tour : rend directement la feuille.
  $('rendre').addEventListener('click', async () => {
    validerSansReponse();      // (la jauge et la fin d'office arrivent ici sans passer par « rendre »)
    $('rendre').disabled = true;
    $('message').className = ''; $('message').textContent = 'Envoi…';
    const depart = (o) => { const f = forces.get(o.unite); return f.x == null ? null : { x: f.x, y: f.y }; };
    try {
      const j = await envoyer(api('ordres'), 'POST', {
        tour: partie.tour, avertissements: avertissementsFeuille(), signaux,
        ordres: ordres.map((o) => ({
          transmission: transmissionDe(o, ordres),
          porte_ordre: o.verbe === 'porter-ordre' && ordres.some((x) => x.cle === o.porte) ? ordres.findIndex((x) => x.cle === o.porte) + 1 : null,
          unite: { id: o.unite }, verbe: verbeDe(o), lieu: o.lieu, cible: o.cible,
          axe: o.axe && { ...o.axe, depart: depart(o), arrivee: o.lieu },
          quand: quandDe(o), ...declPage.pourEnvoi(o), but: o.but, condition: o.condition,
          // les batailles : l'ordre d'une bataille (le serveur l'adresse à la troupe du chef), ses rôles, son second temps, son arrêt ; ou une réorganisation
          ...(o.bataille ? { bataille: o.bataille } : {}), ...(aFormation(o) ? { formation: formationPour(o) } : {}), ...(o.roles ? { roles: o.roles } : {}), ...(o.suite ? { suite: o.suite } : {}), ...(o.arret ? { arret: o.arret } : {}),
          ...(o.reorganisation ? { reorganisation: o.reorganisation } : {}),
        })),
      });
      clearTimeout(minuterieSauver);
      verrou = j.feuille;
      etat.tour_etat.rendues[siege] = true;
      cours = vide(); ordres = [];
      $('message').textContent = '';
      majFeuille();
      fermerFiche(); majAnnuler();      // la fiche ouverte et le bouton « annuler » offraient encore de retoucher la feuille
      setTimeout(surveiller, 600);
    } catch (err) {
      $('message').className = 'erreur';
      $('message').textContent = err.message;
      $('rendre').disabled = false;
    }
  });

  // ------------------------------------------------ dessin sur la carte
  // Le tracé d'un ordre : son axe s'il en a un, sinon un trait droit du pion au lieu.
  const posDe = (id) => { const f = forces.get(id); return f && f.x != null ? [f.x, f.y] : null; };
  const traceDe = (idUnite, o) => (o.axe?.points?.length > 1 ? o.axe.points : o.lieu && posDe(idUnite) ? [posDe(idUnite), [o.lieu.x, o.lieu.y]] : null);
  // Un ordre qui court encore et n'a pas d'axe (ceux de l'IA n'en ont jamais) : on lui cherche son chemin par les rues,
  // comme pour un axe tracé à la main (plus court chemin du réseau ; ligne droite pour dragons et navires). Gardé en
  // mémoire tant que la troupe et le lieu ne bougent pas.
  // Le tracé d'un ordre, partout où on le dessine (flèche de l'ordre, prévision d'avancement) : par les voies, jamais deux
  // lignes pour la même marche. La droite ne reste que s'il n'y a pas de chemin à chercher (pion embarqué, lieu manquant).
  const traceOrdre = (idUnite, o) => traceParLesRues(idUnite, o) || traceDe(idUnite, o);
  const routes = new Map();
  function traceParLesRues(idUnite, o) {
    if (o.axe?.points?.length > 1) return o.axe.points;
    const f = forces.get(idUnite);
    if (!o.lieu || !f || f.x == null) return null;
    const cle = [idUnite, Math.round(f.x), Math.round(f.y), Math.round(o.lieu.x), Math.round(o.lieu.y)].join('|');
    if (!routes.has(cle)) {
      let pts = null;
      try { pts = reseau.tracer(f, [f.x, f.y], [o.lieu.x, o.lieu.y])?.points || null; } catch { pts = null; }
      if (routes.size > 400) routes.clear();
      routes.set(cle, pts && pts.length > 1 ? pts : [[f.x, f.y], [o.lieu.x, o.lieu.y]]);
    }
    return routes.get(cle);
  }
  // La pointe de flèche, tenue à taille d'écran au bout du tracé.
  function pointe(pts, classe, couleur, liste = null) {      // liste : les marques d'un autre calque (le plan de campagne) ; sinon celles des ordres
    const b = pts[pts.length - 1];
    let a = pts[pts.length - 2];
    for (let i = pts.length - 2; i >= 0 && Math.hypot(b[0] - a[0], b[1] - a[1]) * carte.vue.k < 6; i--) a = pts[i];
    if (a[0] === b[0] && a[1] === b[1]) return;
    const angle = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
    const m = carte.marque(carte.gDessus, b[0], b[1]);
    m.el.setAttribute('class', 'pointe ' + classe);
    m.el.innerHTML = `<path d="M-13 0L-27 -8L-27 8Z" transform="rotate(${angle.toFixed(1)})" ${couleur ? `style="fill:${couleur}"` : ''}/>`;
    (liste || pastilles).push(m);
  }
  // le second temps d'un ordre (« puis… ») : une flèche en pointillé du lieu de l'ordre vers le lieu de la suite, numérotée 2
  // (g, liste : un autre calque que celui des ordres — le plan de campagne s'y trace de la même main)
  function tracerSuite(o, id, couleur, classe = '', g = gTracesOrdres, liste = null) {
    const s = o.suite?.lieu, de = o.lieu ? [o.lieu.x, o.lieu.y] : posDe(id);
    if (!s || !de || (de[0] === s.x && de[1] === s.y)) return;
    const f = forces.get(id);
    let t = null;
    if (f) try { t = reseau.tracer(f, de, [s.x, s.y])?.points || null; } catch { /* certains trajets n'ont pas de voie praticable */ }
    if (!Array.isArray(t) || t.length < 2) t = [de, [s.x, s.y]];
    svg('path', { class: 'trace-ordre suite' + classe, d: chemin(t), style: couleur ? `stroke:${couleur}` : null }, g);
    pointe(t, 'ordre suite' + classe, couleur, liste);
    const m = carte.marque(carte.gDessus, s.x, s.y);
    m.el.setAttribute('class', 'pastille-ordre pastille-suite' + classe);
    m.el.innerHTML = `<title>Puis : ${esc(typeof o.suite.verbe === 'string' ? o.suite.verbe : o.suite.verbe?.libelle || '')}${o.suite.si ? ' — ' + esc(o.suite.si) : ''}</title><circle r="8" ${couleur ? `style="stroke:${couleur}"` : ''}/><text y="4">2</text>`;
    (liste || pastilles).push(m);
  }
  // L'emoji du verbe, posé au bout de la flèche : on lit l'ordre sans ouvrir la feuille.
  // Sa place est fixe : au bout de la flèche, en haut à droite de la pointe ; plusieurs ordres qui finissent au même
  // endroit se rangent côte à côte au lieu de s'empiler. Une troupe déjà rendue (sans flèche) le porte à son coin haut
  // gauche, et il la suit quand les pions s'écartent (pion : son identifiant).
  const emojisPoses = new Map();      // lieu ou pion → combien d'emojis y sont déjà (remis à zéro à chaque tracé)
  function etiquetteVerbe(point, emoji, classe, titre, attend, pion = null) {
    if (!emoji) return;
    const f = pion ? forces.get(pion) : null, sur = f && f.x != null;
    const cle = sur ? 'p:' + pion : Math.round(point[0] / 30) + ':' + Math.round(point[1] / 30), n = emojisPoses.get(cle) || 0;
    emojisPoses.set(cle, n + 1);
    const m = carte.marque(carte.gDessus, sur ? f.x : point[0], sur ? f.y : point[1]);
    if (sur) m.ancre = pion;
    const cx = sur ? -(T / 2 + 2) - n * 23 : 15 + n * 23, cy = sur ? -(T / 2 + 2) : -15;
    m.el.setAttribute('class', 'emoji-ordre ' + classe);
    m.el.innerHTML = `<title>${esc(titre)}</title><circle cx="${cx}" cy="${cy}" r="11"/><text x="${cx}" y="${cy + 5}">${esc(emoji)}</text>${attend ? `<text class="sablier" x="${cx + (sur ? -14 : 14)}" y="${cy - 5}">⏳</text>` : ''}`;
    pastilles.push(m);
  }
  // ---- la prévision (page/prevision.js) : où seront les troupes dans une heure, dans deux… d'après les ordres de la
  // feuille, ceux du lieutenant (etat.ordres_allies) et ceux des tours passés qui courent encore. Une estimation.
  const lotPrevision = () => {
    const lot = [], vus = new Set();
    const ajouter = (id, o, quand, siegeO, retard = 0) => {
      const f = forces.get(id);
      if (!f || f.x == null || f.a_bord_de || vus.has(id) || /abattu|rendu|déroute|détruite/i.test(f.etat || '')) return;
      const t = traceOrdre(id, o);
      if (!t) return;
      vus.add(id);
      const autre = siegeO && siegeO !== siege;
      lot.push({ id, nom: f.nom, trace: t, heures: o.axe?.duree ?? calculerAxe(id, t[t.length - 1])?.duree ?? null, quand, retard,
        couleur: autre || arbitre ? couleurDe(siegeO) : null, par: autre ? etat.sieges[siegeO]?.nom || siegeO : null,
        suite: o.suite?.lieu ? [o.suite.lieu.x, o.suite.lieu.y] : null });
    };
    const texteQuand = (o) => (typeof o.quand === 'string' && !/^\d+$|^autre$/.test(o.quand) ? o.quand : '');
    const rendu = (o, s) => {      // un ordre déjà rendu : unite { id }, bataille { membres }
      ajouter(o.unite.id, o, texteQuand(o), s);
      for (const m of o.bataille?.membres || []) ajouter(m.id, { lieu: o.lieu, suite: o.suite }, texteQuand(o), s);
    };
    if (arbitre) for (const [s, f] of Object.entries(etat.feuilles || {})) for (const o of f?.ordres || []) { if (!o.reorganisation) rendu(o, s); }
    else if (verrou) for (const o of verrou.ordres) { if (!o.reorganisation) rendu(o, siege); }
    else for (const o of ordres) {      // le brouillon : unite est un id, bataille un id, le moment un rang dans la liste
      if (o.reorganisation) continue;
      const tr = transmissionDe(o, ordres), retard = tr && Number.isFinite(tr.duree) ? tr.duree : 0;
      ajouter(o.unite, o, quandDe(o), siege, retard);
      if (o.bataille) for (const m of enLigne(batParId.get(o.bataille))) ajouter(m.id, { lieu: o.lieu, suite: o.suite }, quandDe(o), siege, retard);
    }
    // ce qui court encore : les ordres du lieutenant et ceux des tours passés (le plus récent des deux, le nôtre à égalité)
    if (!arbitre) {
      const courants = new Map(Object.entries(etat.ordres_allies || {}));
      for (const [id, o] of Object.entries(etat.ordres_en_cours || {})) { const a = courants.get(id); if (!a || (o.tour ?? 0) >= (a.tour ?? 0)) courants.set(id, o); }
      for (const [id, o] of courants) ajouter(id, o, texteQuand(o), o.siege || siege);
    }
    return lot;
  };
  const prevision = creerPrevision({
    carte, svg, outils: $('outils-carte'), unite: cfg.unites.duree, dureeTour: dureeTour || 1,
    rayonContact: km ? 3 : 200, vitesseParDefaut: km ? 30 : 3000,
    lot: lotPrevision,
    ennemis: () => (arbitre ? [] : [...observations.values()].filter((o) => o.x != null && !/abattu|rendu|déroute|détruit/i.test(o.etat || '')).map((o) => ({ nom: o.titre, x: o.x, y: o.y }))),
  });
  function majCarte() {
    for (const p of pastilles) carte.retirerMarque(p);
    pastilles = []; bulles = []; emojisPoses.clear();
    const direct = !cours.axe && cours.lieu && cours.unite && posDe(cours.unite);
    const pts = cours.axe?.points || (direct ? [posDe(cours.unite), [cours.lieu.x, cours.lieu.y]] : null);
    traceCoursFond.setAttribute('d', chemin(pts));
    traceCours.setAttribute('d', chemin(pts));
    traceCours.setAttribute('class', 'trace-cours f-' + flecheDe(cours.verbe, forces.get(cours.unite)));
    if (pts) pointe(pts, 'cours');
    const suiteCours = cours.unite && cours.suite?.lieu ? cours : null;      // tracée plus bas, avec les ordres de la feuille
    // le trajet prévu du porteur de l'ordre en rédaction, puis de chaque ordre du lot
    const tousAvecCours = cours.unite ? (cours.modif != null ? ordres.map((o, i) => (i === cours.modif ? cours : o)) : [...ordres, cours]) : ordres;
    gMessagers.replaceChildren();
    for (const o of (lectureSeule() ? [] : tousAvecCours)) {
      const tr = transmissionDe(o, tousAvecCours);
      if (!tr || !tr.points?.length) continue;
      svg('path', { class: 'trace-messager' + (tr.dans_le_tour === false ? ' tard' : ''), d: chemin(tr.points) }, gMessagers);
      const milieu = tr.points[Math.floor(tr.points.length / 2)];
      const m = carte.marque(carte.gDessus, milieu[0], milieu[1]);
      m.el.setAttribute('class', 'messager prevu');
      m.el.innerHTML = `<title>${esc(phraseTransmission(tr))}</title><circle r="9"/><text y="4">${tr.porteur === 'barque' ? '🛶' : EMOJI_TRANSMISSION[tr.mode]}</text>`;
      pastilles.push(m);
    }
    if (cours.lieu && cours.unite && verbeDe(cours)?.libelle) etiquetteVerbe([cours.lieu.x, cours.lieu.y], emojiDe(verbeDe(cours), forces.get(cours.unite)), 'cours', verbeDe(cours).libelle);
    if (cours.lieu) carte.deplacerMarque(marqueLieu, cours.lieu.x, cours.lieu.y); else carte._placer(marqueLieu);
    const porteur = forces.get(cours.unite)?.a_bord_de;
    for (const [id, m] of pions) { m.el.classList.toggle('choisi', id === cours.unite || id === porteur); m.nomVisible(carte.vue.k); }
    for (const [id, p] of tracesSecteur) p.classList.toggle('choisi', !!cours.lieu && cours.lieu.secteur?.id === id);
    gTracesOrdres.replaceChildren();
    if (cours.verbe === 'bombarder' && posDe(cours.unite) && !lectureSeule()) {      // la portée du trébuchet : il tire d'où il est, entre sa portée courte et sa portée longue
      const [tx, ty] = posDe(cours.unite), tr = ficheType(forces.get(cours.unite)?.type)?.trebuchet || {};
      svg('circle', { class: 'portee-tir', cx: tx, cy: ty, r: tr.portee_m || 450 }, gTracesOrdres);
      svg('circle', { class: 'portee-tir courte', cx: tx, cy: ty, r: tr.portee_min_m || 100 }, gTracesOrdres);
    }
    const compte = new Map();
    // les ordres des tours précédents qui courent encore (en pâle), sauf pour un pion qui en reçoit un nouveau
    const renouveles = verrou ? new Set(verrou.ordres.flatMap((o) => (o.reorganisation ? [] : [o.unite.id, ...(o.bataille?.membres || []).map((m) => m.id)]))) : couvertesPar(ordres);
    // Ceux du siège, et ceux des autres sièges du camp (à leur couleur). Un ordre qui attend un signal ou une condition
    // porte un sablier ; une unité déjà rendue à son lieu garde l'icône de ce qu'elle y fait, sans flèche.
    // (avec un lieutenant, une même troupe peut avoir un ordre de chaque siège : on montre le plus récent, le nôtre à égalité)
    const courants = new Map(Object.entries(etat.ordres_allies || {}));
    for (const [id, o] of Object.entries(etat.ordres_en_cours || {})) { const a = courants.get(id); if (!a || (o.tour ?? 0) >= (a.tour ?? 0)) courants.set(id, o); }
    if (!arbitre) for (const [id, o] of courants) {
      const t = !renouveles.has(id) && traceParLesRues(id, o);
      if (!t || /abattu|rendu|déroute/i.test(forces.get(id)?.etat || '')) continue;
      const f = forces.get(id), allie = o.siege && o.siege !== siege, couleur = batDe.get(id)?.teinte || (allie ? couleurDe(o.siege) : null);      // la teinte de sa bataille d'abord
      const attend = /signal|condition/i.test(typeof o.quand === 'string' ? o.quand : '');
      const a = t[0], b = t[t.length - 1], arrive = Math.hypot(b[0] - a[0], b[1] - a[1]) < (km ? 2 : 80);
      const classe = 'ancien' + (allie ? ' allie' : '') + (attend ? ' attend' : '');
      if (!arrive) {
        svg('path', { class: 'trace-ordre ' + classe + ' f-' + flecheDe(o.verbe, f), d: chemin(t), style: couleur ? `stroke:${couleur}` : null }, gTracesOrdres);
        pointe(t, 'ancien' + (allie ? ' allie' : ''), couleur);
      }
      etiquetteVerbe(b, emojiDe(o.verbe, f), classe, `${f?.nom || id}${allie ? ' (' + (etat.sieges[o.siege]?.nom || o.siege) + ')' : ''} — ${attend ? 'attend : ' + o.quand + ' — ' : ''}${o.verbe.libelle}${o.but ? ' : ' + o.but : ''} (ordre du tour ${o.tour})`, attend, arrive ? id : null);
    }
    if (suiteCours && !lectureSeule()) tracerSuite(suiteCours, suiteCours.unite, null, ' cours');
    const dessiner = (liste, couleur, idDe) => liste.forEach((o, i) => {
      if (!couleur && cours.modif === i) return; // en cours de modification : dessiné comme ordre en cours
      const id = idDe(o);
      const sur = forces.get(id)?.a_bord_de || id;
      compte.set(sur, (compte.get(sur) || 0) + 1);
      const t = traceOrdre(id, o);
      const genre = flecheDe(o.verbe && typeof o.verbe === 'object' ? o.verbe : o.verbe, forces.get(id));
      const duChef = !couleur && !verrou && o.par === 'chef';
      const teinte = batDe.get(id)?.teinte || couleur;      // la flèche prend la teinte de la bataille de la troupe
      if (t) { svg('path', { class: `trace-ordre f-${genre}${duChef ? ' du-chef' : ''}`, d: chemin(t), style: teinte ? `stroke:${teinte}` : null }, gTracesOrdres); if (genre !== 'tenir') pointe(t, 'ordre', teinte); }
      const pf = forces.get(sur);
      if (duChef && pf?.x != null && !lectureSeule()) {
        // l'ordre du chef des armées s'affiche au-dessus de l'unité : ⚔, l'icône du verbe, deux ou trois mots ; ✕ le retire
        const v0 = verbeDe(o), mots = (o.lieu?.repere?.direction === null ? o.lieu.repere.nom : o.lieu?.secteur?.nom || v0?.libelle || '').replace(/^(Le |La |Les |L')/, '');
        const tb = mots.length > 20 ? mots.slice(0, 19) + '…' : mots, larg = 44 + tb.length * 6.1;
        const m = carte.marque(carte.gDessus, pf.x, pf.y);
        m.ancre = pf.id; carte._placer(m);
        m.el.setAttribute('class', 'bulle-proposition inscrite'); m.el.setAttribute('data-prise', '1');
        m.el.innerHTML = `<g class="rangee" transform="translate(${-larg / 2 - 22},${-T / 2 - 20})">
          <g class="corps" role="button" tabindex="0" aria-label="Ordre ${i + 1}, inscrit par le chef des armées pour ${esc(forces.get(id)?.nom)}"><title>Ordre ${i + 1}, par le chef des armées — ${esc(forces.get(id)?.nom)} : ${esc(v0?.libelle || '')}${o.but ? ' — ' + esc(o.but) : ''}</title>
            <rect width="${larg}" height="21" rx="10.5"/><text class="emoji" x="13" y="15">⚔</text><text class="emoji" x="28" y="15">${esc(emojiDe(v0, forces.get(id)))}</text><text class="mots" x="39" y="14.5">${esc(tb)}</text></g>
          <g class="non" transform="translate(${larg + 12},10.5)" role="button" tabindex="0" aria-label="Retirer l'ordre ${i + 1} du chef des armées"><title>Retirer cet ordre de la feuille</title><circle r="10"/><text y="4">✕</text></g></g>`;
        const agir = (sel, fn) => { const g = m.el.querySelector(sel); const go = (e) => { e.stopPropagation(); fn(); }; g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } }); };
        agir('.corps', () => document.querySelector(`#ordres button[data-act="modifier"][data-i="${i}"]`)?.click());
        agir('.non', () => geste(() => { memoriser(`ordre du chef des armées retiré (${forces.get(id)?.nom})`); ordres.splice(i, 1); if (cours.modif != null) cours = vide(); }));
        pastilles.push(m); m.larg = larg - 22; m.interne = m.el.querySelector('.rangee'); bulles.push(m);
      }
      tracerSuite(o, id, couleur);
      if (o.lieu) {
        const m = carte.marque(carte.gDessus, o.lieu.x, o.lieu.y);
        m.el.setAttribute('class', 'pastille-ordre');
        m.el.innerHTML = `<circle r="9" ${couleur ? `style="fill:${couleur}"` : ''}/><text y="4">${i + 1}</text>`;
        pastilles.push(m);
        const v = o.verbe && typeof o.verbe === 'object' ? o.verbe : verbeDe(o);
        etiquetteVerbe([o.lieu.x, o.lieu.y], emojiDe(v, forces.get(id)), 'ordre', v?.libelle || '');
      }
    });
    if (arbitre) Object.entries(etat.feuilles || {}).forEach(([j, f]) => f && dessiner(f.ordres, couleurDe(j), (o) => o.unite.id));
    else if (verrou) dessiner(verrou.ordres, null, (o) => o.unite.id);
    else dessiner(ordres, null, (o) => o.unite);
    majFantomes();
    // les propositions du conseiller encore en attente : même icône, même flèche, en pointillé pâle
    const etage = new Map();      // plusieurs propositions pour une même unité s'empilent au-dessus d'elle
    for (const pr of propositionsEnAttente()) {
      const f = forces.get(pr.unite);
      const porteur = f?.a_bord_de ? forces.get(f.a_bord_de) : f;
      const vise = pr.action !== 'ajouter' ? ordres[indexVise(pr)] : null;
      const lieu = pr.action === 'retirer' ? vise?.lieu : pr.lieu;
      if (!f || !porteur || porteur.x == null) continue;
      if (lieu && pr.action !== 'retirer') {
        const axe = pr._axe === undefined ? (pr._axe = calculerAxe(pr.unite, [lieu.x, lieu.y])) : pr._axe;
        const t = axe?.points?.length > 1 ? axe.points : [[porteur.x, porteur.y], [lieu.x, lieu.y]];
        const genre = flecheDe(pr.verbe, f);
        svg('path', { class: `trace-ordre propose f-${genre}`, d: chemin(t) }, gTracesOrdres);
        if (genre !== 'tenir') pointe(t, 'propose');
      }
      // la bulle : l'icône du verbe et deux ou trois mots, au-dessus du pion ; ✓ valide, ✕ supprime, un clic sur la bulle dit tout
      const n = etage.get(porteur.id) || 0; etage.set(porteur.id, n + 1);
      const mots = pr.action === 'retirer' ? `retirer l'ordre ${pr.ordre}` : (lieu?.repere?.direction === null ? lieu.repere.nom : lieu?.secteur?.nom || pr.verbe.libelle).replace(/^(Le |La |Les |L')/, '');
      const texteBulle = `${pr.option ? pr.option + ' · ' : ''}${mots.length > 20 ? mots.slice(0, 19) + '…' : mots}`;
      const larg = 30 + texteBulle.length * 6.1, non = empechement(pr);
      const m = carte.marque(carte.gDessus, porteur.x, porteur.y);
      m.ancre = porteur.id; carte._placer(m);
      m.el.setAttribute('class', 'bulle-proposition');
      m.el.setAttribute('data-prise', '1');
      m.el.innerHTML = `<g class="rangee" transform="translate(${-larg / 2 - 22},${-T / 2 - 20 - n * 25})">
        <g class="corps" role="button" tabindex="0" aria-label="Proposition du chef des armées pour ${esc(f.nom)} : ${esc(titreProposition(pr))}"><title>${esc(f.nom)} — ${esc(titreProposition(pr))}${pr.but ? ' : ' + esc(pr.but) : ''}</title>
          <rect width="${larg}" height="21" rx="10.5"/><text class="emoji" x="13" y="15">${esc(pr.action === 'retirer' ? '✂️' : emojiDe(pr.verbe, f))}</text><text class="mots" x="25" y="14.5">${esc(texteBulle)}</text></g>
        <g class="oui${non ? ' bloque' : ''}" transform="translate(${larg + 12},10.5)" role="button" tabindex="0" aria-label="Valider la proposition pour ${esc(f.nom)}"><title>${esc(non || 'Valider : elle entre dans la feuille')}</title><circle r="10"/><text y="4">✓</text></g>
        <g class="non" transform="translate(${larg + 34},10.5)" role="button" tabindex="0" aria-label="Supprimer la proposition pour ${esc(f.nom)}"><title>Supprimer cette proposition</title><circle r="10"/><text y="4">✕</text></g></g>`;
      const agir = (sel, fn) => { const g = m.el.querySelector(sel); const go = (e) => { e.stopPropagation(); fn(); }; g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } }); };
      agir('.corps', () => montrerProposition(pr));
      agir('.oui', () => geste(() => valider(pr.id)));
      agir('.non', () => geste(() => supprimer(pr.id)));
      pastilles.push(m);
      m.larg = larg; m.interne = m.el.querySelector('.rangee'); bulles.push(m);
    }
    rangerBulles();
    for (const [id, m] of pions) {
      const n = compte.get(id) || 0;
      m.el.querySelector('.ordres-donnes').innerHTML = n ? `<circle r="8"/><text y="3.5">${n}</text>` : '';
    }
    prevision.maj();
  }

  // --------------------------------------------- listes du panneau
  const TYPES = cfg.types_unite || {};
  function majListes() {
    const ligne = (f) => `<li data-id="${esc(f.id)}" tabindex="0" style="--c:${couleurDe(f.joueur)}"><span class="puce"></span><div><strong>${esc(f.nom)}</strong><small>${esc([f.commandant, f.effectif_texte].filter(Boolean).join(' — '))}</small><small>${esc(f.a_bord_de ? 'à bord de : ' + (forces.get(f.a_bord_de)?.nom || '') : f.lieu?.texte || '')}</small>${equipDe(f).length ? `<small class="equipement">${esc(equipDe(f).map((e) => e.emoji + ' ' + e.nom).join(' · '))}</small>` : ''}${(() => { const tr = mots(f); return tr?.etat?.length ? `<span class="pastilles">${rendreHtml(tr.etat)}</span>` : ''; })()}${(() => { const o = etat.ordres_en_cours?.[f.id]; return o ? `<small class="en-cours">En cours depuis le tour ${o.tour} : ${esc(emojiDe(o.verbe, f))} ${esc(o.verbe.libelle)}${o.lieu ? ' — ' + esc(o.lieu.secteur?.nom || o.lieu.texte) : ''}</small>` : ''; })()}</div></li>`;
    let html = '', dernier = null;
    for (const f of arbitre ? etat.forces : mesForces) {
      const groupe = arbitre ? etat.sieges[f.joueur]?.nom || f.camp : TYPES[f.categorie]?.pluriel || f.categorie;
      if (groupe !== dernier) { html += `<li class="groupe-titre">${esc(groupe)}</li>`; dernier = groupe; }
      html += ligne(f);
    }
    const autres = arbitre ? [] : etat.forces.filter((f) => !f.a_moi);
    if (autres.length) html += '<li class="groupe-titre">Le reste de mon camp (vu, non commandé)</li>' + autres.map(ligne).join('');
    $('forces').innerHTML = html;
    $('bloc-forces').querySelector('summary').textContent = arbitre ? `Toutes les forces (${etat.forces.length})` : `Mes forces (${mesForces.length})`;
    const tri = [...etat.observations].sort((a, b) => (a.lieu ? 0 : 1) - (b.lieu ? 0 : 1) || (a.age_heures ?? 0) - (b.age_heures ?? 0));
    $('observations').innerHTML = tri.map((o) => `<li data-id="${esc(o.id)}" tabindex="0"><span class="puce obs"></span><div><strong>${esc(o.titre)}</strong><small>${esc(o.estimation)}</small><small><span class="certitude">${esc(o.certitude)}</span> — ${esc(o.source)}, il y a ${esc(o.age)}${o.lieu ? '' : ' — sans lieu connu'}</small></div></li>`).join('');
    $('bloc-observations').querySelector('summary').textContent = `Ce que l'on sait de l'ennemi (${etat.observations.length})`;
    $('bloc-observations').hidden = true;      // les observations ennemies sont déjà posées et consultables sur la carte
  }
  const surListe = (ul, f) => {
    const agir = (e) => { const li = e.target.closest('li[data-id]'); if (li) f(li.dataset.id); };
    ul.addEventListener('click', agir);
    ul.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); agir(e); } });
  };
  const zoomProche = (k0) => Math.max(carte.vue.k, k0 * Z);
  surListe($('forces'), (id) => {
    const f = forces.get(id);
    if (f.x != null) carte.definirVue(f.x, f.y, zoomProche(0.3));
    clicPion(f, false);
  });
  surListe($('observations'), (id) => {
    const o = observations.get(id);
    if (o.lieu) carte.definirVue(o.x, o.y, zoomProche(0.45));
    choisirObservation(o);
  });

  // --------------------------------------------------- outils de la carte
  const VILLE = cfg.cadre_ville || bornes;
  function cadre(nom) {
    if (nom === 'ville') return carte.cadrer(...VILLE);
    if (nom === 'tout') return carte.cadrer(...bornes, 10);
    const pts = (arbitre ? etat.forces : mesForces).filter((f) => f.x != null);
    if (!pts.length) return carte.cadrer(...VILLE);
    const xs = [...pts.map((f) => f.x), VILLE[0], VILLE[2]], ys = [...pts.map((f) => f.y), VILLE[1], VILLE[3]], m = km ? 20 : 250;
    carte.cadrer(Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m);
  }
  $('outils-carte').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.zoom) carte.zoomer(Number(b.dataset.zoom));
    if (b?.dataset.cadre) cadre(b.dataset.cadre);
  });
  $('outils-carte').addEventListener('change', (e) => {
    const c = e.target.dataset.calque;
    if (c) $('zone-carte').classList.toggle('masquer-' + c, !e.target.checked);
  });
  carte.on('vue', (v) => {
    rangerBulles();
    const cible = 110 / v.k;
    const pas = (km ? [5, 10, 20, 25, 50, 100, 200] : [50, 100, 200, 250, 500, 1000, 2000, 5000]).reduce((a, b) => (Math.abs(b - cible) < Math.abs(a - cible) ? b : a));
    $('echelle-trait').style.width = pas * v.k + 'px';
    $('echelle-texte').textContent = km ? pas + ' km' : pas >= 1000 ? pas / 1000 + ' km' : pas + ' m';
  });

  // ----------------------------------------------------------- arbitre
  if (arbitre) {
    $('panneau').classList.add('tribune');
    $('redaction').hidden = true;
    $('boutons-rendre').hidden = true;
    $('question').hidden = true;
    // refait sur place quand une feuille arrive (voir « surveiller », en fin de fichier)
    var majFeuillesArbitre = () => { $('etat-feuille').innerHTML = Object.entries(etat.sieges).map(([j, info]) => {
      const f = etat.feuilles[j];
      // les vols de reconnaissance demandés dans la feuille (serveur.mjs les y inscrit ; leur route est sur la carte, page/vols-tribune.js)
      const volsF = (f?.vols || []).map((v) => `<p class="etat-allie">🐉 Vol de reconnaissance : ${esc(v.dragon)}, route « ${esc(v.route)} », ${v.altitude === 'bas' ? 'bas' : 'haut'}${/refus/i.test(v.suite || '') ? ' — ' + esc(v.suite) : ''}</p>`).join('');
      return `<h3 class="titre-joueur" style="color:${info.couleur}">${esc(info.nom)}</h3>` + volsF + (f
        ? `<p class="etat-allie">${f.provisoire ? `Ordres déjà écrits par ${f.commandants > 1 ? f.commandants + ' commandants' : 'un commandant'} ; la feuille n’est pas encore rendue.` : `Rendue le ${new Date(f.rendu_le).toLocaleString('fr-FR')}${f.rendu_par === 'ia' ? " par l'IA" : ''}`}</p><ol class="ordres-arbitre" data-siege="${esc(j)}" style="list-style:none;padding:0;display:grid;gap:8px;--moi:${info.couleur}">${f.ordres.map((o, i) => carteOrdre(o, i, { lecture: true })).join('')}</ol>${(f.avertissements || []).map((a) => `<p class="avert">${esc(a)}</p>`).join('')}`
        : '<p class="etat-allie">Feuille pas encore rendue.</p>');
    }).join(''); };
    majFeuillesArbitre();
    $('etat-feuille').addEventListener('click', (e) => {
      const li = e.target.closest('.carte-ordre'), ol = e.target.closest('ol[data-siege]');
      if (li && ol) montrerOrdre(etat.feuilles[ol.dataset.siege].ordres[Number(li.dataset.i)]);
    });
  }

  // ---------------------------------------------------------------- le fil du MJ
  let nbMessages = -1, dernierModeBullesMJ = null;
  // Sons courts (sans fichier externe) : le premier signale une nouvelle bulle,
  // le second les lettres du chef déjà parties aux commandants. Le navigateur déverrouille
  // l'audio au premier geste de l'utilisateur ; les alertes arrivées avant sont gardées.
  let audioNotif = null, gesteAudioNotif = false, finNotif = 0;
  const notificationsEnAttente = [];
  function jouerSequenceNotif(notes) {
    if (!audioNotif || audioNotif.state !== 'running') return false;
    const debut = Math.max(audioNotif.currentTime + 0.015, finNotif);
    finNotif = debut + notes.length * 0.16;
    notes.forEach((hz, i) => {
      const t = debut + i * 0.16, osc = audioNotif.createOscillator(), gain = audioNotif.createGain();
      osc.type = 'sine'; osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(0.12, t + 0.018); gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      osc.connect(gain); gain.connect(audioNotif.destination); osc.start(t); osc.stop(t + 0.13);
    });
    return true;
  }
  function armerAudioNotif() {
    gesteAudioNotif = true;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audioNotif ||= new Audio();
      if (audioNotif.state === 'suspended') audioNotif.resume();
      if (audioNotif.state === 'running') while (notificationsEnAttente.length) jouerSequenceNotif(notificationsEnAttente.shift());
      else audioNotif.addEventListener('statechange', () => { if (audioNotif.state === 'running') while (notificationsEnAttente.length) jouerSequenceNotif(notificationsEnAttente.shift()); }, { once: true });
    } catch { /* audio indisponible : les bulles restent visibles */ }
  }
  document.addEventListener('pointerdown', armerAudioNotif, { once: true, capture: true });
  document.addEventListener('keydown', armerAudioNotif, { once: true, capture: true });
  function notifierChef({ bulles, lettres }) {
    for (const notes of [bulles ? [660, 880] : null, lettres ? [880, 1175] : null].filter(Boolean)) {
      if (gesteAudioNotif && jouerSequenceNotif(notes)) continue;
      if (notificationsEnAttente.length < 4) notificationsEnAttente.push(notes);
    }
  }
  function notifierProblemeTechnique() {
    const notes = [988, 784, 988];
    if (gesteAudioNotif && jouerSequenceNotif(notes)) return;
    if (notificationsEnAttente.length < 4) notificationsEnAttente.push(notes);
  }
  // Le fil a deux interlocuteurs : l'arbitre (le MJ) et le conseiller de guerre du camp. On choisit à qui l'on parle.
  let destinataire = 'conseiller', conseillerOffert = false, dernierFil = [], sorts = {}, modeConseil = null;
  const choix = document.createElement('div');
  choix.id = 'choix-destinataire'; choix.hidden = true;
  choix.innerHTML = '<span>Vous écrivez à :</span><label class="vers-conseiller"><input type="radio" name="destinataire" value="conseiller" checked> votre chef des armées</label><label class="vers-arbitre"><input type="radio" name="destinataire" value="mj"> l\'arbitre <small>(ce message seulement)</small></label>'
    + '<label class="vers-parole" hidden><input type="radio" name="destinataire" value="parole"> de vive voix, à <select id="choix-interlocuteur" aria-label="Personnage à portée de voix"></select></label><small class="sans-voix" hidden></small>';
  $('question').prepend(choix);
  // De vive voix : les personnages importants à portée de voix de notre chef (le serveur les donne avec le fil).
  let voix = { interlocuteurs: [] };
  function majVoix(p) {
    voix = p || { interlocuteurs: [] };
    const sel = $('choix-interlocuteur'), garde = sel.value, l = voix.interlocuteurs || [];
    sel.innerHTML = l.map((q) => `<option value="${esc(q.id)}">${esc(q.nom)} (${q.distance_m} m)</option>`).join('');
    if (l.some((q) => q.id === garde)) sel.value = garde;
    choix.querySelector('.vers-parole').hidden = !l.length;
    const s = choix.querySelector('.sans-voix');
    s.hidden = !!l.length || !p;
    s.textContent = l.length || !p ? '' : `De vive voix : personne à portée (${voix.portee_m} m)${voix.empeche ? ' — ' + voix.empeche : ''}.`;
    if (!l.length && destinataire === 'parole') destinataire = 'conseiller';
  }
  // Le destinataire courant se lit avant d'envoyer : couleur du champ, texte d'invite, libellé du bouton.
  // LA TRIBUNE A QUATRE VOIX : commentateur, analyste du jeu, coach des joueurs, coach du MJ. Chaque voix a son interrupteur.
  // Le choix vaut pour la prochaine prise de
  // parole ; le serveur le garde (/api/tribune-mode). Un serveur d'avant (sans « voix_tribune ») ne sait que basculer.
  var modeTribune = 'commentateur', barreTribune = null, voixTribune = { commentateur: false, analyste: false, coach: false, coach_mj: false }, tribuneAncienne = false, versTribuneChoisi = false;
  let controleTourSouffleur = null;
  function majModeTribune(mode, voix, souffleur = null, lanceurActif = false) {
    if (!arbitre) return;
    tribuneAncienne = !voix;
    voixTribune = voix ? { commentateur: !!voix.commentateur, analyste: !!voix.analyste, coach: !!voix.coach, coach_mj: !!voix.coach_mj } : { commentateur: mode === 'commentateur', analyste: mode === 'analyste', coach: false, coach_mj: false };
    modeTribune = voixTribune.analyste && !voixTribune.commentateur ? 'analyste' : 'commentateur';
    if (!barreTribune) {
      barreTribune = document.createElement('div');
      barreTribune.id = 'mode-tribune'; barreTribune.setAttribute('role', 'group'); barreTribune.setAttribute('aria-label', 'La voix de la tribune');
      barreTribune.innerHTML = '<button type="button" data-mode="commentateur" title="Il raconte le match : ce qui se joue, les pronostics, les paris">🎙 Commentateur</button><button type="button" data-mode="coach" title="Il décortique les ordres et les lettres des joueurs IA">🎓 Coach des joueurs</button><button type="button" data-mode="analyste" title="Il démonte les mécaniques du jeu : résolutions, barème et information">🔧 Analyste</button><button type="button" data-mode="coach_mj" title="Il examine les arbitrages du MJ sous l’angle du réalisme, de la stratégie et de l’intérêt ludique ; il suggère des changements sans les appliquer">⚖️ Coach du MJ</button>';
      barreTribune.addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-mode]'); if (!b) return;
        const k = b.dataset.mode, actif = !voixTribune[k];
        if (tribuneAncienne && !actif) { avis('Ce serveur ne sait encore que basculer d’une voix à l’autre : relancez-le pour pouvoir les rendre actives ou inactives toutes les deux.'); return; }
        try {
          const r = await envoyer(api('tribune-mode'), 'POST', { voix: k, actif, mode: k }); majModeTribune(r.mode || k, r.voix); await majFil();
          const noms = [voixTribune.commentateur && 'le commentateur', voixTribune.coach && 'le coach des joueurs', voixTribune.analyste && 'l’analyste', voixTribune.coach_mj && 'le coach du MJ'].filter(Boolean);
          const detail = k === 'coach_mj' && voixTribune.coach_mj ? ' Il examine les arbitrages après résolution et suggère un changement quand les traces le justifient.' : k === 'coach' && voixTribune.coach ? ' Le coach des joueurs décortique leurs ordres et leurs lettres.' : '';
          avis(noms.length ? 'Voix actives dès la prochaine prise de parole : ' + noms.join(', ') + '.' + detail : 'Aucune voix active : la tribune se tait d’un tour à l’autre. Vos messages partent toujours à qui vous choisissez dans la liste.');
        }
        catch (err) { $('etat-fil').textContent = err.message || String(err); }
      });
      $('question').before(barreTribune);
      const choixT = document.createElement('label');
      choixT.id = 'vers-tribune';
      choixT.innerHTML = 'Envoyer à <select id="choix-tribune" aria-label="À qui part votre message"><option value="commentateur">🎙 Commentateur</option><option value="coach">🎓 Coach des joueurs</option><option value="analyste">🔧 Analyste</option><option value="coach_mj">⚖️ Coach du MJ</option><option value="deux">Commentateur et analyste</option><option value="tous">Toutes les voix</option></select>';
      $('question').prepend(choixT);
      $('choix-tribune').addEventListener('change', () => { versTribuneChoisi = true; majDestinataire(); });
    }
    const selectTribune = $('choix-tribune');
    if (selectTribune) {
      const ancienChoix = selectTribune.value;
      for (const o of [...selectTribune.querySelectorAll('option[data-souffleur]')]) o.remove();
      if (souffleur?.actif) for (const cible of souffleur.cibles || []) {
        const o = document.createElement('option'); o.value = 'souffleur:' + cible.id; o.textContent = `🗣 ${cible.nom} · souffleur`; o.dataset.souffleur = '1'; selectTribune.append(o);
      }
      if ([...selectTribune.options].some((o) => o.value === ancienChoix)) selectTribune.value = ancienChoix;
    }
    // tant que vous n'avez rien choisi dans la liste, elle suit les voix actives
    if (!versTribuneChoisi && $('choix-tribune')) $('choix-tribune').value = 'commentateur';      // par défaut on parle au commentateur, quelles que soient les voix allumées
    for (const b of barreTribune.querySelectorAll('button')) b.setAttribute('aria-pressed', String(!!voixTribune[b.dataset.mode]));
    if (souffleur?.actif) {
      if (!controleTourSouffleur) {
        controleTourSouffleur = document.createElement('div'); controleTourSouffleur.id = 'controle-souffleur-tour';
        controleTourSouffleur.innerHTML = '<span></span><button type="button" class="principal">Continuer</button>';
        $('question').before(controleTourSouffleur);
        controleTourSouffleur.querySelector('button').onclick = async () => {
          const b = controleTourSouffleur.querySelector('button'); b.disabled = true;
          try { await envoyer(api('souffleur'), 'POST', { action: 'continuer' }); await majFil(); }
          catch (err) { $('etat-fil').textContent = err.message; }
          b.disabled = false;
        };
      }
      controleTourSouffleur.hidden = false;
      controleTourSouffleur.querySelector('span').textContent = lanceurActif ? `Souffleur · tour ${souffleur.tour} en cours, pause au terme du tour.` : `Souffleur · en pause avant le tour ${souffleur.tour}.`;
      controleTourSouffleur.querySelector('button').textContent = lanceurActif ? 'Tour en cours' : `Lancer le tour ${souffleur.tour}`;
      controleTourSouffleur.querySelector('button').disabled = !!lanceurActif;
    } else if (controleTourSouffleur) controleTourSouffleur.hidden = true;
    majDestinataire();
  }
  function majDestinataire() {
    if (arbitre) {
      const vers = $('choix-tribune')?.value || (voixTribune.commentateur && voixTribune.analyste ? 'deux' : modeTribune);
      if (vers.startsWith('souffleur:')) {
        const nom = $('choix-tribune')?.selectedOptions?.[0]?.textContent?.replace(/^🗣\s*/, '') || 'ce souverain';
        $('texte-question').placeholder = `Consigne privée à ${nom} : « concentre tes éclaireurs sur les accès au Donjon »`;
        $('question').querySelector('button[type=submit]').textContent = `Souffler à ${nom.split(' · ')[0]}`;
        return;
      }
      const an = vers === 'analyste', co = vers === 'coach', cmj = vers === 'coach_mj', deux = vers === 'deux' || vers === 'tous';
      $('texte-question').placeholder = vers === 'tous' ? 'Aux quatre voix : « qu’est-ce qui a rendu cette partie si lente ? »' : deux ? 'Aux deux voix : « pourquoi Otto dégarnit-il la porte du Roi ? »' : cmj ? 'Au coach du MJ : « ses arbitrages favorisent-ils la prudence ? »' : co ? 'Au coach des joueurs : « que manquait-il à cette lettre ? »' : an ? 'À l’analyste : « pourquoi le commandant de la porte n’a-t-il rien su ? »' : 'Au commentateur : « pourquoi Otto dégarnit-il la porte du Roi ? »';
      $('question').querySelector('button[type=submit]').textContent = vers === 'tous' ? 'Demander aux quatre' : deux ? 'Demander aux deux' : cmj ? 'Demander au coach du MJ' : co ? 'Demander au coach des joueurs' : an ? 'Demander à l’analyste' : 'Demander au commentateur';
      return;
    }
    const versParole = destinataire === 'parole', nomP = versParole ? (voix.interlocuteurs || []).find((q) => q.id === $('choix-interlocuteur').value)?.nom || 'ce personnage' : '';
    const versConseil = conseillerOffert && destinataire === 'conseiller';
    for (const r of choix.querySelectorAll('input')) r.checked = r.value === destinataire;
    $('question').classList.toggle('vers-parole', versParole);
    if (versParole) {
      $('texte-question').placeholder = `À ${nomP}, de vive voix : il ou elle vous entend, et vous répondra ici`;
      $('question').querySelector('button[type=submit]').textContent = `Parler à ${nomP}`;
      $('question').classList.remove('vers-arbitre');
      return;
    }
    $('texte-question').placeholder = versConseil ? 'À votre chef des armées : « ferme la ville à l\'ouest, sans entrer sous les scorpions »' : "À l'arbitre : une question de règle, de terrain, ou sur ce que votre camp sait";
    $('question').querySelector('button[type=submit]').textContent = versConseil ? 'Dire au chef des armées' : "Écrire à l'arbitre";
    $('question').classList.toggle('vers-arbitre', !versConseil);
  }
  choix.addEventListener('change', (e) => { destinataire = e.target.tagName === 'SELECT' ? 'parole' : e.target.value; majDestinataire(); });
  // Les trois modes d'écoute du conseiller (noms et aides : echelles/<id>.json, clé « conseiller »).
  const barreModes = document.createElement('div');
  barreModes.id = 'modes-conseiller'; barreModes.hidden = true;
  barreModes.setAttribute('role', 'group'); barreModes.setAttribute('aria-label', 'Mode du chef des armées');
  $('fil').querySelector('.tete-fil').after(barreModes);
  barreModes.addEventListener('click', async (e) => {
    const bt = e.target.closest('button[data-mode]');
    if (!bt) return;
    try { const r = await envoyer(api('conseil'), 'POST', { mode: bt.dataset.mode }); modeConseil = r.mode; dessinerModes(); await majFil(); } catch (err) { $('etat-fil').textContent = err.message; }
  });
  let modesOfferts = {};
  function dessinerModes() {
    barreModes.innerHTML = '<span>Chef des armées :</span>' + Object.entries(modesOfferts).map(([id, m]) =>
      `<button type="button" data-mode="${esc(id)}" aria-pressed="${id === modeConseil}" title="${esc(m.aide || '')}">${esc(m.nom || id)}</button>`).join('');
  }

  // Les propositions encore sur la carte : on rejoue le fil (ajouts, corrections par même id, retraits), moins ce que le joueur a réglé.
  function propositionsVivantes() {
    const vivantes = new Map();
    for (const m of dernierFil) {
      if (m.de !== 'conseiller' || m.tour !== partie.tour) continue;      // une proposition ne vit que le tour où elle est faite
      for (const id of m.carte?.retirer || []) vivantes.delete(id);
      for (const pr of m.carte?.ajouter || []) vivantes.set(pr.id, pr);
    }
    return vivantes;
  }
  function propositionsEnAttente() {
    if (lectureSeule()) return [];
    // une unité qui a reçu un ordre dans le lot n'a plus besoin qu'on lui en propose un
    // (une bataille qui a son ordre, de même ; une réorganisation ne sert personne)
    const servies = new Set(ordres.map(cleOrdre));
    return [...propositionsVivantes().values()].filter((pr) => !sorts[pr.id] && !(pr.action === 'ajouter' && servies.has(clePr(pr))));
  }
  // ce qu'une proposition vise : une bataille de ce siège (elle s'adresse alors à la troupe du chef), sinon une troupe
  const batPr = (pr) => (pr.bataille?.id ? bataillePour(pr.bataille.id) : null);
  const clePr = (pr) => (batPr(pr) ? 'b:' + batPr(pr).id : 'u:' + pr.unite);
  const nomPr = (pr) => (batPr(pr) ? '⚑ ' + titreBataille(batPr(pr)) : pr.unite_nom);
  const trouverProposition = (id) => { let t = null; for (const m of dernierFil) for (const pr of m.carte?.ajouter || []) if (pr.id === id) t = pr; return t; };
  const noterSort = (id, valeur) => { sorts[id] = valeur; envoyer(api('conseil'), 'POST', { sort: { id, valeur } }).catch(() => {}); };
  // Une proposition devient un ordre du brouillon (elle n'est pas rendue pour autant).
  function versOrdre(pr) {
    const f = forces.get(pr.unite);
    const iq = phase.moments.findIndex((m) => m.toLowerCase() === String(pr.quand || '').toLowerCase());
    const connu = !pr.verbe.libre && f && verbesPour(f).some((v) => v.id === pr.verbe.id);
    return { ...vide(), unite: pr.unite, verbe: connu ? pr.verbe.id : 'autre', verbeLibre: connu ? '' : pr.verbe.libelle,
      lieu: pr.lieu || null, cible: pr.cible || null, axe: pr.lieu && f?.x != null ? calculerAxe(pr.unite, [pr.lieu.x, pr.lieu.y]) : null,
      quand: iq >= 0 ? String(iq) : pr.quand ? 'autre' : '0', quandLibre: iq >= 0 ? '' : pr.quand || '', but: pr.but || '', condition: pr.condition || '', par: 'chef', risque: pr.risque || '', modif: null, ...suitePr(pr) };
  }
  // ce qu'une proposition porte pour les batailles, jusqu'à l'ordre du brouillon (rien de plus dans l'ordre s'il n'y a rien à dire)
  function suitePr(pr) {
    const b = batPr(pr), sv = pr.suite && String(pr.suite.verbe || '').trim() ? { verbe: String(pr.suite.verbe).trim(), lieu: pr.suite.lieu || null, si: String(pr.suite.si || '').trim() } : null;
    const plus = {};
    if (b) { plus.bataille = b.id; if (pr.roles) plus.roles = pr.roles; }
    if (sv) plus.suite = sv;
    if (pr.arret) plus.arret = pr.arret;
    return plus;
  }
  const sansVides = (o) => { for (const k of ['bataille', 'roles', 'suite', 'arret']) if (o[k] == null || o[k] === '') delete o[k]; return o; };
  // L'ordre du brouillon qu'une proposition « remplacer » ou « retirer » vise (par sa clef, sinon par son rang).
  const indexVise = (pr) => { const i = ordres.findIndex((o) => o.cle && o.cle === pr.ordre_cle); return i >= 0 ? i : (pr.ordre && ordres[pr.ordre - 1] ? pr.ordre - 1 : -1); };
  // Pourquoi on ne peut pas valider (chaîne vide : on peut).
  function empechement(pr) {
    if (pr.action !== 'ajouter' && indexVise(pr) >= 0) return '';
    if (pr.action === 'ajouter' && batPr(pr) && ordres.some((o) => ordreDeBataille(o, batPr(pr).id))) return '';
    return ordres.length >= limite ? `Feuille pleine : ${limitePhase} ordres au plus en phase « ${partie.phase} ». Retirez-en un d'abord.` : '';
  }
  // Annulation : on garde l'état d'avant chaque geste (feuille et sort des propositions).
  const pileAnnuler = [];
  function memoriser(libelle) {
    pileAnnuler.push({ libelle, ordres: structuredClone(ordres), sorts: { ...sorts } });
    if (pileAnnuler.length > 30) pileAnnuler.shift();
  }
  function annulerDernier() {
    const e = pileAnnuler.pop();
    if (!e) return;
    for (const id of Object.keys(sorts)) if (!(id in e.sorts)) envoyer(api('conseil'), 'POST', { sort: { id, valeur: '' } }).catch(() => {});
    ordres = e.ordres; sorts = e.sorts;
    if (cours.modif != null) cours = vide();
    $('etat-fil').textContent = `Annulé : ${e.libelle}.`;
    dessinerFil(); majRedaction(); majFeuille(); majAnnuler();
  }
  const boutonAnnuler = Object.assign(document.createElement('button'), { type: 'button', id: 'annuler-geste', hidden: true });
  $('question').append(boutonAnnuler);
  boutonAnnuler.addEventListener('click', annulerDernier);
  function majAnnuler() {
    const e = pileAnnuler.at(-1);
    boutonAnnuler.hidden = !e || lectureSeule();
    if (e) boutonAnnuler.textContent = `↶ Annuler : ${e.libelle} (Ctrl+Z)`;
  }
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && pileAnnuler.length) { e.preventDefault(); annulerDernier(); }
  });
  // Le chef des armées inscrit lui-même ses ordres : à l'arrivée de sa réponse à une consigne, ils entrent dans la
  // feuille sans clic. Restent en proposition : ce qu'il avance de lui-même (réaction), le mode « proposer », et
  // ce qui dépasserait la limite d'ordres de la phase.
  let silenceChef = false;      // l'enregistrement qui suit vient de lui : il n'a pas à y réagir
  const inscritSeul = (m) => m.de === 'conseiller' && m.pour === siege && m.tour === partie.tour && m.genre !== 'reaction' && m.genre !== 'ouverture' && m.mode !== 'proposer' && m.mode !== 'aide-de-camp';      // à l'ouverture d'un tour il propose, il n'inscrit pas
  function inscrireOrdresDuChef() {
    if (lectureSeule() || arbitre) return 0;
    const vivantes = propositionsVivantes();
    let n = 0;
    for (const m of dernierFil) {
      if (!inscritSeul(m)) continue;
      for (const pr of m.carte?.ajouter || []) {
        if (sorts[pr.id] || vivantes.get(pr.id) !== pr || pr.hors_limite) continue;
        let i = pr.action === 'ajouter' ? ordres.findIndex((o) => cleOrdre(o) === clePr(pr)) : indexVise(pr);
        if (pr.action !== 'ajouter' && i < 0) { noterSort(pr.id, "l'ordre visé n'est plus dans la feuille"); continue; }
        if (pr.action === 'ajouter' && i < 0 && ordres.length >= limite) continue;      // feuille pleine : elle reste en proposition
        if (!n) memoriser('ordres inscrits par le chef des armées');
        if (pr.action === 'retirer') ordres.splice(i, 1);
        else { const { modif, ...o } = versOrdre(pr); sansVides(o); if (i >= 0) ordres[i] = { ...o, cle: ordres[i].cle }; else ordres.push(o); }
        noterSort(pr.id, pr.action === 'retirer' ? 'retiré par le chef des armées' : 'inscrit par le chef des armées');
        n++;
      }
    }
    if (n) {
      pileAnnuler.at(-1).libelle = `${n} ordre${n > 1 ? 's' : ''} du chef des armées`;
      if (cours.modif != null) cours = vide();
      silenceChef = true;
      majRedaction(); majFeuille(); majAnnuler();
      lancerFinAuto();      // feuille pleine par sa main : le tour se finit d'office, sauf contrordre
    }
    return n;
  }
  // Valider : la proposition passe en trait plein dans la feuille (ou applique le changement qu'elle propose). Un clic, sans confirmation.
  function valider(id) {
    const pr = trouverProposition(id);
    if (!pr || sorts[id] || lectureSeule()) return false;
    const non = empechement(pr);
    if (non) { $('etat-fil').textContent = non; return false; }
    // (une proposition pour une bataille qui a déjà son ordre le remplace : un ordre par bataille)
    const i = pr.action === 'ajouter' ? (batPr(pr) ? ordres.findIndex((o) => ordreDeBataille(o, batPr(pr).id)) : -1) : indexVise(pr);
    memoriser(`${pr.action === 'retirer' ? 'retrait validé' : pr.action === 'remplacer' ? 'modification validée' : 'proposition validée'} (${pr.unite_nom})`);
    if (pr.action === 'retirer' && i >= 0) ordres.splice(i, 1);
    else {
      const { modif, ...o } = versOrdre(pr); sansVides(o);
      if (i >= 0) ordres[i] = { ...o, cle: ordres[i].cle }; else ordres.push(o);
    }
    if (cours.modif != null) cours = vide();
    noterSort(id, 'validée');
    return true;
  }
  // Supprimer : la proposition disparaît de la carte ; un ordre qu'elle voulait changer reste comme il était.
  function supprimer(id) {
    const pr = trouverProposition(id);
    if (!pr || sorts[id] || lectureSeule()) return false;
    memoriser(`proposition supprimée (${pr.unite_nom})`);
    noterSort(id, 'supprimée');
    return true;
  }
  function geste(f) { const r = f(); dessinerFil(); majRedaction(); majFeuille(); majAnnuler(); return r; }
  // Rendre la feuille vaut réponse : un ordre que le chef des armées propose pour une troupe (ou une bataille) et
  // auquel on n'a dit ni oui ni non est validé d'office. Restent en proposition : ses modifications et ses retraits
  // d'ordres déjà écrits, et ce qu'une feuille pleine ne peut plus prendre. Un seul geste à annuler.
  function validerSansReponse() {
    if (lectureSeule() || arbitre) return 0;
    const avant = { ordres: structuredClone(ordres), sorts: { ...sorts } };
    let n = 0, restent = 0;
    for (const pr of propositionsEnAttente()) {
      if (pr.action !== 'ajouter') continue;
      if (empechement(pr) || !valider(pr.id)) { restent++; continue; }
      n++;
    }
    if (!n) return 0;
    pileAnnuler.splice(-n);
    pileAnnuler.push({ libelle: `${n} proposition${n > 1 ? 's' : ''} du chef validée${n > 1 ? 's' : ''} d'office`, ...avant });
    dessinerFil(); majRedaction(); majFeuille(); majAnnuler();
    $('etat-fil').textContent = `${n} proposition${n > 1 ? 's' : ''} du chef des armées restée${n > 1 ? 's' : ''} sans réponse : validée${n > 1 ? 's' : ''} d'office.`
      + (restent ? ` ${restent} ne tien${restent > 1 ? 'nent' : 't'} plus dans la feuille.` : '');
    return n;
  }
  const titreProposition = (pr) => (pr.action === 'retirer' ? `Retirer l'ordre ${pr.ordre}` : pr.action === 'remplacer' ? `Modifier l'ordre ${pr.ordre} : ${pr.verbe.libelle}` : pr.verbe.libelle);
  // Dans le fil : une ligne par proposition, avec ses deux boutons. Le détail est sur la carte, au-dessus de l'unité.
  function htmlProposition(pr, vivante) {
    const f = forces.get(pr.unite), enAttente = propositionsEnAttente().includes(pr);
    const sort = sorts[pr.id] || (!vivante ? 'remplacée ou retirée' : !enAttente ? "l'unité a reçu un ordre" : '');
    const non = sort ? '' : pr.hors_limite ? "Hors limite d'ordres de la phase : il faut d'abord en retirer un." : empechement(pr);
    return `<div class="proposition${sort ? ' reglee' : ''}" data-id="${esc(pr.id)}" title="${esc([pr.lieu?.texte, pr.but, pr.risque && 'Risque : ' + pr.risque].filter(Boolean).join(' — '))}">
      <span class="tete">${pr.option ? `<b class="option">${esc(pr.option)}</b>` : ''}<span class="emoji-verbe">${esc(pr.action === 'retirer' ? '✂️' : emojiDe(pr.verbe, f))}</span> <b>${esc(nomPr(pr))}</b> — ${esc(titreProposition(pr))}</span>
      ${sort ? `<span class="sort">${esc(sort)}</span>` : lectureSeule() ? '' : `<span class="actions"><button type="button" class="oui" data-prop="valider" ${non ? `disabled title="${esc(non)}"` : ''} aria-label="Valider">✓</button><button type="button" class="non" data-prop="supprimer" aria-label="Supprimer">✕</button><button type="button" data-prop="voir">Voir</button></span>${non ? `<span class="plein">${esc(non)}</span>` : ''}`}
    </div>`;
  }
  // La proposition en entier, avec sa raison : s'ouvre d'un clic sur sa bulle (ou « Voir » dans le fil).
  function montrerProposition(pr) {
    const f = forces.get(pr.unite), el = $('fiche'), non = empechement(pr);
    const ligne = (t, v) => (v ? `<dt>${t}</dt><dd>${esc(v)}</dd>` : '');
    el.hidden = false; el.className = 'proposee'; delete el.dataset.fiche;
    el.innerHTML = `<button class="fermer" type="button" aria-label="Fermer">×</button>
      <h3>${esc(pr.action === 'retirer' ? '✂️' : emojiDe(pr.verbe, f))} ${esc(nomPr(pr))}</h3><p>Le chef des armées propose${pr.option ? ` (option ${esc(pr.option)})` : ''} : <b>${esc(titreProposition(pr))}</b></p>
      <dl>${ligne('Où', pr.lieu?.texte)}${ligne('Quand', pr.quand)}${ligne('But', pr.but)}${ligne('Si', pr.condition)}${ligne('Rôles', batPr(pr) ? pr.roles : '')}${ligne('Puis', pr.suite?.verbe ? [pr.suite.verbe, pr.suite.lieu?.texte, pr.suite.si && 'si ' + String(pr.suite.si).replace(/^si\s+/i, '')].filter(Boolean).join(' — ') : '')}${ligne('Arrêt', pr.arret)}${ligne('Risque', pr.risque)}</dl>
      ${non ? `<p class="note">${esc(non)}</p>` : ''}
      <span class="actions"><button type="button" class="oui" data-fiche="valider" ${non ? 'disabled' : ''}>✓ Valider</button><button type="button" class="non" data-fiche="supprimer">✕ Supprimer</button><button type="button" data-fiche="modifier">Modifier avant d'ajouter</button></span>`;
    el.querySelector('.fermer').addEventListener('click', fermerFiche);
    el.querySelector('.actions').addEventListener('click', (e) => {
      const act = e.target.closest('button')?.dataset.fiche;
      if (!act) return;
      geste(() => (act === 'valider' ? valider(pr.id) : act === 'supprimer' ? supprimer(pr.id) : reprendre(pr)));
      fermerFiche();
    });
    if (pr.lieu) allumer({ surbrillance: [{ genre: 'proposition', id: pr.id, ton: 'suggestion' }] }, false);
  }
  function reprendre(pr) {
    memoriser(`proposition reprise pour modification (${pr.unite_nom})`);
    cours = { ...versOrdre(pr), modif: pr.action === 'remplacer' && indexVise(pr) >= 0 ? indexVise(pr) : null };
    noterSort(pr.id, 'reprise pour modification');
    $('redaction').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  // Le texte du chef des armées : « [2] » renvoie au geste n° 2. La phrase qui le porte est liée au geste
  // (survol ou clic : le geste brille sur la carte, et inversement).
  // Ce qui se présente sur la carte en déroulé : les messages du chef des armées, et les comptes rendus de l'arbitre.
  // Sur la carte du royaume, tant que la partie se joue dans la ville, le fil est celui de la BATAILLE : ses présentations
  // (bulles, gestes, déroulé) désignent des lieux de la ville et n'ont rien à faire ici. Le texte reste lisible dans le fil.
  const horsBataille = cfg.genre_fond === 'theatre';
  const presentable = (m) => !!m && !(horsBataille && etat.bataille_en_cours) && (m.de === 'conseiller' || m.de === 'commentateur' || (m.de === 'mj' && (m.gestes?.length > 0 || m.depeche || m.compte_rendu)));
  const texteRiche = (t) => esc(String(t ?? '')).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(«"'’])\*([^*\s][^*]*?)\*(?=[\s.,;:!?»)"'’]|$)/g, '$1<em>$2</em>');
  function texteAvecGestes(m) {
    const gras = (t) => texteRiche(t);      // gras et italique, après échappement HTML
    if (!m.gestes?.length) return gras(m.texte).replace(/\s*\[\d+\]/g, '');
    const connus = new Set(m.gestes.map((g) => g.n));
    return String(m.texte).split(/(?<=[.!?…»:;])\s+|\n+/).map((ph) => {
      const ns = [...ph.matchAll(/\[(\d+)\]/g)].map((x) => Number(x[1])).filter((n) => connus.has(n));
      const html = gras(ph).replace(/\s*\[(\d+)\]/g, (tout, n) => (connus.has(Number(n)) ? `<button type="button" class="renvoi" data-geste="${n}" aria-label="Montrer le geste ${n} sur la carte">${n}</button>` : ''));
      return ns.length ? `<span class="phrase-geste" data-gestes="${ns.join(',')}">${html}</span>` : html;
    }).join(' ');
  }
  var msgCmd = arbitre || !etat.par_messages ? null : creerMessagesPage({ etat, api, envoyer, esc, hote: $('messages'), fil: () => dernierFil, lectureSeule: () => lectureSeule(),
    commandant: (id) => cmdNommes.get(id), onChange: () => { poserMessagers(); rapCav?.rafraichir(() => dernierFil); },
    rendre: () => $('rendre').click(), dire: (x) => { $('message').className = ''; $('message').textContent = x; },
    auChef: async (texte) => { await envoyer(api('chat'), 'POST', { texte, a: 'conseiller' }); await majFil(); },
    voir: (l) => { try { glisserVers(l.x - 300, l.y - 300, l.x + 300, l.y + 300); } catch { /* hors carte */ } } });
  // ce que les cavaliers disent en arrivant, et ceux qu'on attend (page/rapports.js) : sous le panneau des messages partis
  var rapCav = (arbitre ? !etat.correspondances_commandants : !etat.cavaliers) ? null : creerRapportsPage({ etat, esc, hote: document.getElementById('messages-cmd') || $('messages'), carte, coucheCarte: $('zone-carte'), positionCommandant: (id) => { const b = batParId.get(id), f = b && forces.get(b.chef?.pion); return f && f.x != null ? { x: f.x, y: f.y } : null; }, marqueCommandant: (id) => marquesCommandants.get(id), modifierMessage: (id, champs) => msgCmd?.modifierMessage(id, champs), commandant: (id) => cmdNommes.get(id), etatMessager: () => null, ouvrirMessage: (id) => ouvrirCourse('pret-' + id), ouvrirCourse: (id) => ouvrirCourse(id), tour: () => etat.partie?.tour ?? partie.tour,
    versFil: (q) => { const li = [...$('messages').querySelectorAll('li[data-quand]')].find((x) => x.dataset.quand === q); if (li) { li.scrollIntoView({ block: 'center' }); li.classList.add('vif'); setTimeout(() => li.classList.remove('vif'), 2500); } } });
  rapCav?.rafraichir(() => dernierFil);
  // ce que le chef des armées croit de l'ennemi, posé sur la carte (page/hypothese.js)
  var hypo = arbitre ? null : creerHypothesePage({ carte, brancherBulle, esc, corpsPion, T, campEnnemi: etat.camp === 'noirs' ? 'verts' : 'noirs', fil: () => dernierFil,
    voirFil: (q) => { const li = [...$('messages').querySelectorAll('li[data-quand]')].find((x) => x.dataset.quand === q); if (li) li.scrollIntoView({ block: 'center' }); } });
  hypo?.rafraichir();
  // sur la carte du royaume : la bataille en cours, posée sur sa ville (page/bataille-royaume.js)
  var batRoyaume = arbitre ? null : creerBatailleRoyaume({ carte, esc, aller: () => { location.href = adresse(siege, 'ville'); } });
  batRoyaume?.rafraichir(etat.bataille_en_cours);
  // les demandes des commandants et la réponse proposée par le chef, à valider d'un clic (page/reponses.js)
  var repCmd = arbitre || !etat.par_messages ? null : creerReponsesPage({ etat, api, envoyer, esc, hote: $('messages'), fil: () => dernierFil, lectureSeule: () => lectureSeule() });
  // Le souverain qui commande par messages : le panneau de droite est réservé aux lettres, aux cavaliers et à la fin
  // du tour. La rédaction « Nouvel ordre », la feuille brute et « Mes forces » n'y sont pas affichées.
  if (msgCmd) {
    const mc = document.getElementById('messages-cmd'), cr = document.getElementById('cavaliers-route');
    const tete = Object.assign(document.createElement('section'), { id: 'commandement' });
    tete.innerHTML = '<h2>Cavaliers en route</h2><p class="vide">Aucun cavalier en route.</p>';
    if (mc) { mc.hidden = true; mc.remove(); }
    if (cr) tete.append(cr);
    const st = document.getElementById('section-tour');      // l'état du tour reste tout en haut du panneau
    if (st) st.after(tete); else $('panneau').prepend(tete);
    // « Fin du tour » monte avec l'état du tour, en haut du panneau : sous les messages, les cavaliers et le plan, il fallait le chercher très bas
    if (st) st.append($('boutons-rendre'), $('message'));
    // Dans le panneau souverain, la rédaction des ordres et la liste brute des forces
    // cèdent la place aux lettres envoyées. Les actions de carte restent disponibles.
    $('redaction').hidden = true;
    $('feuille').hidden = true;
    $('bloc-forces').hidden = true;
  }
  // L'image du tour (le commentateur en décrit une après chaque résolution, outils/image-tour.mjs) : une vignette dans
  // le fil, et une grande bulle sur la carte quand ses commentaires ont fini de se dérouler. Un clic l'agrandit.
  function htmlParisDuMessage(m) {
    const p = m.paris; if (!arbitre || !p) return '';
    const sg = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0');
    const L = [];
    for (const t of p.tranches || []) L.push(`<li class="${esc(t.etat)}"><b>${t.etat === 'gagne' ? '✓ Arrivé' : t.etat === 'perdu' ? '✕ Manqué' : 'Annulé'}</b> ${esc(t.enonce)}${t.etat === 'annule' || t.gain_commentateur == null ? '' : ` <small>lui ${sg(t.gain_commentateur)} · vous ${sg(t.gain_spectateur)}</small>`}</li>`);
    for (const r of p.reponses || []) L.push(`<li class="releve"><b>Il relève votre pari</b> ${esc(r.enonce)} <small>${r.avis === 'oui' ? '✓ avec vous' : '✕ contre vous'}, mise ${esc(r.mise)}</small></li>`);
    for (const n of p.poses || []) L.push(`<li class="pose"><b>Nouveau pari</b> ${esc(n.enonce)} <small>mise ${esc(n.mise ?? '?')}${n.chances ? ', ' + esc(n.chances) + ' %' : ''} · ${n.echeance_tour == null ? 'fin de la partie' : 'fin du tour ' + esc(n.echeance_tour)}</small></li>`);
    return L.length ? `<ul class="paris-du-message" title="Les paris sont au menu de droite : c'est là que vous misez">${L.join('')}</ul>` : '';
  }
  function htmlImageTour(m) {
    if (!m.image?.url) return '';
    return `<button type="button" class="vignette-tour" data-image-tour="${esc(m.quand)}" title="Revoir l'image du tour ${esc(m.tour)}"><img src="${esc(m.image.url)}" alt="" loading="lazy"><span>${esc(m.image.legende || '')}</span></button>`;
  }
  let bulleImage = null;
  function fermerImageTour() { bulleImage?.remove(); bulleImage = null; }
  function montrerImageTour(m) {
    if (!m?.image?.url) return;
    fermerImageTour();
    bulleImage = document.createElement('figure');
    bulleImage.id = 'image-tour'; bulleImage.tabIndex = 0; bulleImage.setAttribute('role', 'button');
    bulleImage.innerHTML = `<img src="${esc(m.image.url)}" alt=""><figcaption><strong>L'image du tour ${esc(m.tour)}</strong>${esc(m.image.legende || '')}<small>Cliquez pour agrandir · Échap pour fermer</small></figcaption><button type="button" class="fermer" aria-label="Fermer l'image">✕</button>`;
    bulleImage.addEventListener('click', (e) => { if (e.target.closest('.fermer') || bulleImage.classList.contains('plein')) fermerImageTour(); else bulleImage.classList.add('plein'); });
    bulleImage.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bulleImage.click(); } });
    $('zone-carte').append(bulleImage);
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bulleImage) { e.stopPropagation(); fermerImageTour(); } }, true);
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-image-tour]'); if (!b) return;
    e.stopPropagation();
    montrerImageTour(dernierFil.find((m) => m.quand === b.dataset.imageTour));
  }, true);
  // La frise des images (tribune) : toutes les images de la partie au menu de droite, la plus récente en haut.
  let friseVue = '';
  function dessinerFrise() {
    if (!arbitre) return;
    const images = dernierFil.filter((m) => m.image?.url).reverse(), cle = images.map((m) => m.quand).join('|');
    let s = $('frise-images');
    if (!s) { s = document.createElement('section'); s.id = 'frise-images'; $('panneau').append(s); }
    s.hidden = !images.length;
    if (cle === friseVue) return; friseVue = cle;
    s.innerHTML = `<h2>La partie en images <span class="compteur">${images.length}</span></h2><ol>${images.map((m) => `<li><span class="jalon">Tour ${esc(m.tour)}</span><button type="button" data-image-tour="${esc(m.quand)}" title="Voir l'image du tour ${esc(m.tour)} en grand"><img src="${esc(m.image.url)}" alt="" loading="lazy"><span>${esc(m.image.legende || '')}</span></button></li>`).join('')}</ol>`;
  }
  // LES POUCES (tribune) : le spectateur lève ou baisse le pouce sur un commentaire — sur chaque
  // bulle (passage) du déroulé, pas sur la prise de parole entière. Ils vont au serveur (/api/pouces), qui les redit au commentateur.
  const pouceDe = (m, passage) => (passage == null ? m.pouces?.tout : m.pouces?.passages?.[passage]) || null;
  const boutonsPouces = (m, passage) => ['haut', 'bas'].map((a) => `<button type="button" class="pouce ${a}" data-pouce="${a}" aria-pressed="${pouceDe(m, passage) === a}" title="${a === 'haut' ? 'Ça marche : il en fera davantage' : 'Ça tombe à plat : il fera autrement'}" aria-label="${a === 'haut' ? 'Pouce levé' : 'Pouce baissé'}">${a === 'haut' ? '👍' : '👎'}</button>`).join('');
  async function donnerPouce(m, passage, avis, extrait = '') {
    const nouveau = pouceDe(m, passage) === avis ? null : avis;
    const r = await envoyer(api('pouces'), 'POST', { quand: m.quand, passage, avis: nouveau, extrait });
    m.pouces = r.pouces;
    for (const autre of dernierFil) if (autre !== m && autre.quand === m.quand && autre.de === 'commentateur') autre.pouces = r.pouces;
    return nouveau;
  }
  function dessinerFil() {
    dessinerFrise();
    const liste = dernierFil.filter((m) => m.de !== 'cavalier'), vivantes = propositionsVivantes();
    $('messages').innerHTML = liste.length ? liste.map((m) => {
      if (m.technique) return `<li class="signalement-technique" data-quand="${esc(m.quand)}"><span class="qui">⚠ Problème technique — ${esc(m.role || 'agent')}${m.pour_camp ? ` · camp ${esc(m.pour_camp)}` : ''}${m.tour != null ? ` · tour ${esc(m.tour)}` : ''}</span>${texteRiche(m.texte)}</li>`;
      const conseil = m.fil === 'conseiller';
      const qui = m.de === 'souffleur' ? `Vous → ${m.vers} · souffleur` : m.vers_commandant ? `${m.de === 'conseiller' ? 'Le chef des armées' : etat.sieges[m.de]?.nom || m.de} → ${m.vers_commandant.nom}` : m.de === 'cavalier' ? (rapCav?.quiFil(m) || 'Un cavalier') : m.de === 'parole' ? `${m.nom}${m.a ? ' → ' + m.a : ''}, de vive voix` : m.parole ? `${etat.sieges[m.de]?.nom || m.de}${m.au_nom_de ? ' (' + m.au_nom_de + ')' : ''} → ${m.vers?.nom || '?'}, de vive voix` : m.de === 'mj' ? (m.compte_rendu ? `L'arbitre — compte rendu du tour ${m.tour}` : m.depeche ? `L'arbitre — tour ${m.tour}${m.zone ? ' — ' + m.zone : ''}` : "L'arbitre") + (m.pour_camp ? `, aux ${m.pour_camp}` : '') : m.de === 'public' ? 'Vous → ' + ({ coach: 'le coach des joueurs', coach_mj: 'le coach du MJ', analyste: 'l’analyste', deux: 'le commentateur et l’analyste', tous: 'toutes les voix', commentateur: 'le commentateur' }[m.vers] || 'la tribune') : m.de === 'commentateur' ? (m.moment === 'question' ? (m.mode === 'analyste' ? 'L’analyste' : m.mode === 'coach' ? 'Le coach des joueurs' : m.mode === 'coach_mj' ? 'Le coach du MJ' : 'Le commentateur') : `${m.mode === 'analyste' ? 'L’analyste' : m.mode === 'coach' ? 'Le coach des joueurs' : m.mode === 'coach_mj' ? 'Le coach du MJ' : 'Le commentateur'} — ${m.moment === 'avant' ? 'avant' : 'après'} le tour ${m.tour}`) : m.de === 'conseiller' ? 'Le chef des armées' : m.de === 'table' ? 'La table'
        : (etat.sieges[m.de]?.nom || m.de) + (conseil ? ' → le chef des armées' : " → l'arbitre");
      const classe = m.de === 'souffleur' ? 'de-moi vers-souffleur' : m.de === 'cavalier' ? 'du-cavalier' : m.de === 'parole' ? 'de-personnage' + (m.silence ? ' silence' : '') : m.parole ? 'de-moi vers-parole' : m.de === 'mj' ? (m.compte_rendu ? 'compte-rendu de-arbitre' : 'de-arbitre') : m.de === 'commentateur' ? 'du-commentateur' + (m.mode === 'analyste' ? ' de-analyste' : m.mode === 'coach' ? ' de-coach' : m.mode === 'coach_mj' ? ' de-coach-mj' : '') : m.de === 'conseiller' ? 'du-conseiller' : m.de === 'table' ? 'de-table' : 'de-moi ' + (conseil ? 'vers-conseiller' : 'vers-arbitre');
      const commandantFil = m.vers_commandant ? { id: m.vers_commandant.id, nom: m.vers_commandant.nom, titre: 'Commandant de ' + (m.vers_commandant.bataille_nom || '') } : m.de === 'cavalier' ? cmdNommes.get(m.bulle?.bataille) : null;
      const quiHTML = commandantFil ? `<span class="qui-identite"><img src="/page/icones-commandants/${encodeURIComponent(commandantFil.id)}.svg" alt=""><span>${esc(commandantFil.nom)}<small>${esc(commandantFil.titre || '')} · ${esc(qui)}</small></span></span>` : esc(qui);
      const ajoutees = m.carte?.ajouter || [];
      const encore = ajoutees.filter((pr) => vivantes.get(pr.id) === pr && !sorts[pr.id]);
      const props = ajoutees.length ? `<div class="propositions"><span class="pose">${inscritSeul(m) ? `⚔ ${ajoutees.length > 1 ? 'Ses ordres, inscrits' : 'Son ordre, inscrit'} dans la feuille (« ↶ Annuler » ou un mot pour corriger) :` : `${ajoutees.length} proposition${ajoutees.length > 1 ? 's posées' : ' posée'} sur la carte, au-dessus de ${ajoutees.length > 1 ? 'nos unités' : "l'unité"} :`}</span>${ajoutees.map((pr) => htmlProposition(pr, vivantes.get(pr.id) === pr)).join('')}`
        + (encore.length > 1 && !lectureSeule() ? '<span class="actions tout"><button type="button" class="oui" data-prop="tout-valider">✓ Tout valider</button><button type="button" class="non" data-prop="tout-supprimer">✕ Tout supprimer</button></span>' : '') + '</div>' : '';
      const retraits = m.carte?.retirer?.length ? `<span class="retraits">Retiré de la carte : ${esc(m.carte.retirer.join(', '))}</span>` : '';
      const designe = m.surbrillance?.length ? `<span class="designe" title="Cliquez pour rallumer sur la carte">${m.de === 'conseiller' ? '📍' : '👉'} ${m.surbrillance.filter((e) => e.nom).slice(0, 5).map((e) => `<b class="ton-${esc(e.ton)}">${esc(e.nom)}</b>`).join(' · ')}</span>` : '';
      return `<li class="${classe}${presentable(m) || m.surbrillance?.length ? ' rallumable' : ''}" data-quand="${esc(m.quand)}"><span class="qui">${quiHTML}</span>${htmlEtatPlan(m.de === 'conseiller' ? m.plan_etat : null, true)}${m.de === 'cavalier' && rapCav ? rapCav.htmlFil(m) : presentable(m) ? texteAvecGestes(m) : texteRiche(m.texte)}${designe}${retraits}${props}${htmlPlans(m)}${htmlCalendrier(m.calendrier, m.calendrier_base)}${htmlParisDuMessage(m)}${htmlImageTour(m)}</li>`;
    }).join('') : "<li class=\"vide\">Rien encore. L'arbitre y rend ses comptes rendus et répond aux questions ; le chef des armées y répond à vos consignes, inscrit ses ordres dans la feuille, et ce qu'il désigne s'allume sur la carte.</li>";
    if (arbitre && !liste.length) $('messages').innerHTML = "<li class=\"vide\">La tribune : les comptes rendus de l'arbitre aux deux camps, et le commentateur, qui parle quand une partie se joue « tout en IA » et répond quand on lui écrit. On ne voit tout cela qu'ici.</li>";
  }

  // ---------------------------------------------------------------- le plan de campagne
  // Le chef des armées propose un ou deux plans (m.plans) : ce que fait chaque bataille, où est l'effort, ce qui arrête
  // tout. Le chef du camp en adopte un (etat.plan_campagne) ; son lieutenant le traduit en ordres. Sans plans dans le
  // fil ni plan adopté, rien de ce qui suit ne se montre ; l'arbitre n'en voit rien.
  var planCampagne = !arbitre && etat.plan_campagne?.nom ? etat.plan_campagne : null;
  var planVu = null;            // le plan tracé sur la carte : « <quand>|<id> » pour un plan proposé, « cours » pour le plan adopté
  var marquesPlan = [], abandonArme = false, minuterieAbandon = 0;
  const gTracesPlan = svg('g', { class: 'traces-plan' }, carte.gTraces);      // un calque à part : majCarte n'y touche pas
  const idLieutenant = Object.entries(cfg.lieutenants || {}).find(([, ch]) => ch === siege)?.[0];
  const nomLieutenant = (etat.sieges[idLieutenant]?.nom || '').split(' ')[0];
  const peutAdopter = !arbitre && !tenuParIA && !cfg.lieutenants?.[siege];      // un lieutenant n'adopte pas de plan
  const verbeTexte = (v) => (typeof v === 'string' ? v : v?.libelle || '');
  // un lieu de plan : le serveur le donne résolu (x, y, texte) ; à défaut, le centre du secteur nommé
  const lieuPlan = (l) => {
    if (!l || typeof l !== 'object') return null;
    if (l.x != null && l.y != null) return l;
    const s = secteurs.find((x) => x.id === (l.secteur?.id ?? l.secteur));
    return s?.centre ? { x: s.centre[0], y: s.centre[1], texte: s.nom, secteur: { id: s.id, nom: s.nom } } : null;
  };
  const nomLieuPlan = (l) => (l ? (l.repere?.direction === null ? l.repere.nom : l.secteur?.nom) || l.texte || '' : '');      // court, comme sur les bulles de la carte ; le texte entier est dans l'infobulle
  function htmlCalendrier(cal, base) {
    if (!Array.isArray(cal) || !cal.length) return '';
    const heureDate = (offset) => {
      if (!base || !Number.isInteger(Number(base.jour)) || !Number.isInteger(Number(base.heure))) return `H+${offset}`;
      const n = (Number(base.jour) - 1) * 24 + Number(base.heure) - 1 + offset;
      return `J${Math.floor(n / 24) + 1} h${(n % 24) + 1}`;
    };
    return `<section class="calendrier-plan"><b>Déroulé indicatif · tranches de 6 h</b>${cal.map((b) => {
      const debut = heureDate(b.dans_h), fin = heureDate(b.dans_h + 6), plage = debut.startsWith('H+') ? `${debut}–H+${b.dans_h + 6}` : `${debut} → ${fin}`;
      return `<div><b>${esc(plage)}</b> — ${esc(b.but || '')}. ${esc(b.actions || '')}${b.si ? ` <i>Si</i> ${esc(b.si)}.` : ''}${b.repli ? ` <i>Sinon</i> ${esc(b.repli)}.` : ''}</div>`;
    }).join('')}</section>`;
  }
  // Le plan tel que la page le lit : chaque ligne avec sa bataille (ou sa troupe) d'ici, et ses lieux résolus.
  const plansNets = new WeakMap();
  function planNet(p) {
    if (!p) return null;
    if (plansNets.has(p)) return plansNets.get(p);
    const suite = (sv) => (sv && verbeTexte(sv.verbe).trim() ? { verbe: verbeTexte(sv.verbe).trim(), lieu: lieuPlan(sv.lieu), si: String(sv.si || '').trim() } : null);
    const net = { ...p, id: String(p.id || 'A'), nom: p.nom || 'Plan',
      batailles: (Array.isArray(p.batailles) ? p.batailles : []).map((o) => {
        const b = batParId.get(o?.bataille?.id ?? o?.bataille) || null;
        return { ...o, b, nom: b?.nom || o?.bataille?.nom || String(o?.bataille?.id ?? o?.bataille ?? '?'), siege: o?.bataille?.siege || b?.siege || '', verbe: verbeTexte(o.verbe), lieu: lieuPlan(o.lieu), suite: suite(o.suite) };
      }),
      directs: (Array.isArray(p.directs) ? p.directs : []).map((o) => {
        const f = forces.get(o?.unite?.id ?? o?.unite) || null;
        return { ...o, f, nom: f?.nom || o?.unite?.nom || String(o?.unite?.id ?? o?.unite ?? '?'), verbe: verbeTexte(o.verbe), lieu: lieuPlan(o.lieu) };
      }) };
    plansNets.set(p, net);
    return net;
  }
  const planDeCle = (cle) => {
    if (!cle) return null;
    if (cle === 'cours') return planNet(planCampagne);
    const k = cle.lastIndexOf('|'), m = dernierFil.find((x) => x.quand === cle.slice(0, k));
    return planNet((m?.plans || []).find((p) => String(p.id || 'A') === cle.slice(k + 1)));
  };
  // « Le plan tient / glisse / est mort », et la note du chef des armées
  function htmlEtatPlan(pe, bloc) {
    const mot = { tient: 'Le plan tient', glisse: 'Le plan glisse', mort: 'Le plan est mort' }[pe?.etat];
    if (!mot) return '';
    return `<span class="${bloc ? 'jugement-plan' : 'jugement-plan en-ligne'}"><span class="etat-plan etat-${pe.etat}">${mot}</span>${pe.note ? ` <span class="note-plan">${esc(pe.note)}</span>` : ''}</span>`;
  }
  // Une ligne par bataille, puis les ordres directs. Avec « boutons » (le plan adopté) : « Donner cet ordre » pour ce
  // que ce siège commande lui-même, « traduit par… » pour les batailles du lieutenant.
  function htmlLignesPlan(p, boutons) {
    const ou = (l) => (l ? ` → ${esc(nomLieuPlan(l))}` : '');
    const bouton = (genre, i, deja) => (lectureSeule() ? '' : `<button type="button" data-plan="ordre" data-genre="${genre}" data-i="${i}" ${deja ? 'disabled' : ''}>${deja ? 'déjà ordonné' : 'Donner cet ordre'}</button>`);
    const bats = p.batailles.map((o, i) => {
      const aMoi = boutons && o.siege === siege && !!bataillePour(o.b?.id);
      const plus = !boutons ? '' : aMoi ? bouton('b', i, ordres.some((x) => ordreDeBataille(x, o.b.id))) : o.siege === siege ? '' : `<small class="traduit">${cfg.lieutenants?.[siege] ? 'aux ordres de ' + esc((etat.sieges[o.siege]?.nom || 'ton chef').split(' ')[0]) : 'traduit par ' + esc(nomLieutenant || 'ton lieutenant')}</small>`;      // vu du lieutenant : les batailles que son chef garde en main
      return `<div style="--bat:${esc(o.b?.teinte || '#6b5f55')}" title="${esc([o.lieu?.texte, o.but && 'But : ' + o.but, o.roles && 'Rôles : ' + o.roles].filter(Boolean).join(' — '))}"><span class="puce-bataille"></span><span class="quoi"><b>${esc(o.nom)}</b> — ${esc(o.verbe)}${ou(o.lieu)}</span>`
        + (o.suite ? `<small>puis ${esc(o.suite.verbe)}${ou(o.suite.lieu)}${o.suite.si ? ` (${esc(/^si\b/i.test(o.suite.si) ? o.suite.si : 'si ' + o.suite.si)})` : ''}</small>` : '')
        + (o.arret ? `<small>arrêt : ${esc(o.arret)}</small>` : '') + plus + '</div>';
    });
    const dirs = p.directs.map((o, i) => {
      const plus = boutons && o.f?.a_moi ? bouton('d', i, ordres.some((x) => !x.bataille && !x.reorganisation && x.unite === o.f.id)) : '';
      return `<div class="direct" title="${esc([o.lieu?.texte, o.but && 'But : ' + o.but].filter(Boolean).join(' — '))}"><span class="puce-bataille"></span><span class="quoi"><b>${esc(o.nom)}</b> — ${esc(o.verbe)}${ou(o.lieu)}</span>${plus}</div>`;
    });
    return `<div class="lignes-plan">${bats.join('')}${dirs.join('')}</div>`;
  }
  const htmlPiedPlan = (p) => {
    const l = [['on refuse', p.refus], ['on suppose', p.hypotheses], ['cavaliers', p.cavaliers], ['prix', p.prix]].filter(([, v]) => v);
    return l.length ? `<span class="pied-plan">${l.map(([t, v]) => `<span><i>${t}</i> ${esc(v)}</span>`).join('')}</span>` : '';
  };
  // Dans le fil, sous le message du chef des armées : une carte par plan proposé, à comparer d'un coup d'œil.
  function htmlPlans(m) {
    if (arbitre || m.de !== 'conseiller' || !Array.isArray(m.plans) || !m.plans.length) return '';
    const ancien = m.tour < partie.tour;
    return `<div class="plans">${m.plans.map((brut) => {
      const p = planNet(brut), cle = `${m.quand}|${p.id}`, enCours = !!planCampagne && planCampagne.nom === p.nom;
      return `<div class="carte-plan${enCours ? ' en-cours' : ''}" data-plan-id="${esc(p.id)}"><span class="tete"><b class="option">${esc(p.id)}</b><b>${esc(p.nom)}</b></span>`
        + (p.idee ? `<span class="idee">${esc(p.idee)}</span>` : '') + (p.effort ? `<span class="effort"><i>Effort</i> ${esc(p.effort)}</span>` : '')
        + htmlLignesPlan(p, false) + htmlCalendrier(p.calendrier) + htmlPiedPlan(p)
        + `<span class="actions"><button type="button" data-plan="voir" data-cle="${esc(cle)}" aria-pressed="${planVu === cle}">Voir sur la carte</button>`
        + (enCours ? '<span class="plan-adopte">Plan en cours</span>' : peutAdopter ? `<button type="button" class="${ancien ? 'discret' : 'oui'}" data-plan="adopter">${ancien ? 'Reprendre ce plan' : 'Adopter ce plan'}</button>` : '') + '</span></div>';
    }).join('')}</div>`;
  }
  // Sur la carte, un plan à la fois : une flèche par bataille, de la troupe de son chef (ou du milieu de ses troupes)
  // vers son lieu, dans sa teinte ; le second maillon en pointillé, numéroté 2 (tracerSuite, comme pour un ordre).
  const departBataille = (b) => {
    const chefB = posDe(b?.chef?.pion);
    if (chefB) return chefB;
    const pts = enLigne(b).map((x) => posDe(x.id)).filter(Boolean);
    return pts.length ? [pts.reduce((s, q) => s + q[0], 0) / pts.length, pts.reduce((s, q) => s + q[1], 0) / pts.length] : null;
  };
  function tracerPlan() {
    for (const m of marquesPlan) carte.retirerMarque(m);
    marquesPlan = []; gTracesPlan.replaceChildren();
    const p = planDeCle(planVu), pts = [];
    if (!p) planVu = null;
    for (const b of document.querySelectorAll('button[data-plan="voir"]')) b.setAttribute('aria-pressed', !!planVu && b.dataset.cle === planVu);
    if (!p) return pts;
    const ligne = (o, id, de, couleur, signe, titre) => {
      if (!de) return;
      pts.push(de);
      if (o.lieu) {
        const t = [de, [o.lieu.x, o.lieu.y]];
        pts.push(t[1]);
        if (t[0][0] !== t[1][0] || t[0][1] !== t[1][1]) { svg('path', { class: 'trace-ordre du-plan', d: chemin(t), style: couleur ? `stroke:${couleur}` : null }, gTracesPlan); pointe(t, 'ordre du-plan', couleur, marquesPlan); }
        const m = carte.marque(carte.gDessus, o.lieu.x, o.lieu.y);
        m.el.setAttribute('class', 'pastille-ordre du-plan');
        m.el.innerHTML = `<title>${esc(titre)} — ${esc(o.verbe)}${o.but ? ' : ' + esc(o.but) : ''}</title><circle r="9" ${couleur ? `style="fill:${couleur}"` : ''}/><text y="4">${signe}</text>`;
        marquesPlan.push(m);
      }
      if (o.suite?.lieu) { pts.push([o.suite.lieu.x, o.suite.lieu.y]); tracerSuite(o, id, couleur, ' du-plan', gTracesPlan, marquesPlan); }
    };
    for (const o of p.batailles) if (o.b) ligne(o, o.b.chef?.pion, departBataille(o.b), o.b.teinte, '⚑', titreBataille(o.b));
    for (const o of p.directs) if (o.f) ligne(o, o.f.a_bord_de || o.f.id, posDe(o.f.a_bord_de || o.f.id), null, '→', o.f.nom);
    return pts;
  }
  // « Voir sur la carte » : bascule ; un autre plan prend la place de celui qu'on voyait.
  function voirPlan(cle) {
    planVu = planVu === cle ? null : cle;
    const pts = tracerPlan();
    if (pts.length > 1) { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), mg = Math.max(km ? 4 : 250, (Math.max(...xs) - Math.min(...xs)) * 0.25); try { glisserVers(Math.min(...xs) - mg, Math.min(...ys) - mg, Math.max(...xs) + mg, Math.max(...ys) + mg); } catch { /* hors carte */ } }
  }
  // Le plan adopté, relu du serveur (après une adoption, un abandon, ou parce qu'il a changé ailleurs).
  function reprendrePlan(e) {
    const p = !arbitre && e.plan_campagne?.nom ? e.plan_campagne : null;
    if (JSON.stringify(p) === JSON.stringify(planCampagne)) return false;
    planCampagne = etat.plan_campagne = p;
    if (planVu === 'cours') tracerPlan();
    dessinerFil(); majPlanEnCours();
    return true;
  }
  async function rafraichirPlan() {
    try { const e = await lire(api('etat')); etat.ordres_allies = e.ordres_allies; reprendrePlan(e); } catch { /* le prochain tour de veille le reprendra */ }
    dessinerFil(); majPlanEnCours();
    await majFil().catch(() => {});
    try { majCarte(); } catch (err) { console.error('majCarte', err); }
  }
  async function adopterPlan(m, id, bt) {
    if (!peutAdopter || !id) return;
    if (bt) bt.disabled = true;
    try {
      const r = await envoyer(api('plan'), 'POST', { quand: m.quand, id });
      if (!r.ok) return;
      planCampagne = etat.plan_campagne = r.plan || null;
      await rafraichirPlan();
      $('etat-fil').textContent = r.messages ? 'Plan adopté — le chef des armées écrit aux commandants et fait partir les messages : ils apparaîtront sous le fil.' : `Plan adopté — ${nomLieutenant || 'ton lieutenant'} le traduit en ordres ${r.effet === 'au tour suivant' ? 'au tour suivant' : 'ce tour'}.`;
    } catch (err) { $('etat-fil').textContent = err.message; if (bt) bt.disabled = false; }
  }
  async function abandonnerPlan() {
    abandonArme = false; clearTimeout(minuterieAbandon);
    try {
      const r = await envoyer(api('plan'), 'POST', { abandonner: true });
      if (!r.ok) return;
      planCampagne = etat.plan_campagne = null;
      await rafraichirPlan();
      $('message').className = ''; $('message').textContent = 'Plan abandonné : il n\'y a plus de plan de campagne.';
    } catch (err) { $('message').className = 'erreur'; $('message').textContent = err.message; majPlanEnCours(); }
  }
  // « Donner cet ordre » : la ligne du plan devient un ordre du brouillon, par le même chemin qu'une proposition du
  // chef des armées que l'on valide (versOrdre) ; une bataille qui a déjà son ordre n'en reçoit pas un second.
  function donnerOrdrePlan(genre, i) {
    const p = planNet(planCampagne), o = genre === 'b' ? p?.batailles[i] : p?.directs[i];
    if (!o || lectureSeule()) return;
    const b = genre === 'b' ? bataillePour(o.b?.id) : null, f = forces.get(genre === 'b' ? b?.chef?.pion : o.f?.id);
    if (!f?.a_moi || (genre === 'b' && !b)) return;
    if (ordres.some((x) => (b ? ordreDeBataille(x, b.id) : !x.bataille && !x.reorganisation && x.unite === f.id))) return;
    const v = verbesPour(f).find((x) => x.id === o.verbe || String(x.libelle).toLowerCase() === o.verbe.toLowerCase());
    const pr = { action: 'ajouter', unite: f.id, unite_nom: f.nom, bataille: b ? { id: b.id } : null, verbe: v ? { id: v.id, libelle: v.libelle, libre: false } : { id: 'autre', libelle: o.verbe, libre: true },
      lieu: o.lieu, but: o.but || '', roles: o.roles || '', suite: o.suite || null, arret: o.arret || '' };
    const non = empechement(pr);
    if (non) { $('message').className = 'erreur'; $('message').textContent = non; return; }
    geste(() => {
      memoriser(`ordre du plan (${b ? titreBataille(b) : f.nom})`);
      const { modif, ...ordre } = versOrdre(pr); sansVides(ordre);
      ordres.push(ordre);
      if (cours.modif != null) cours = vide();
    });
    $('message').className = ''; $('message').textContent = '';
  }
  // Le panneau « Plan en cours », en tête de la feuille d'ordres : repliable, il ne se montre que si un plan est adopté.
  var elPlan = Object.assign(document.createElement('details'), { id: 'plan-en-cours', hidden: true, open: true });
  $('etat-feuille').before(elPlan);
  function majPlanEnCours() {
    if (!elPlan) return;
    const p = planNet(planCampagne);
    elPlan.hidden = !p;
    if (!p) { elPlan.innerHTML = ''; abandonArme = false; if (planVu === 'cours') tracerPlan(); return; }
    const dernier = (p.historique || []).at(-1);
    elPlan.innerHTML = `<summary><span class="titre">Plan en cours — <b>${esc(p.nom)}</b></span> <small>adopté au tour ${esc(p.pose_au_tour ?? '?')}</small></summary>`
      + (p.idee ? `<p class="idee">${esc(p.idee)}</p>` : '') + (p.effort ? `<p class="effort"><i>Effort</i> ${esc(p.effort)}</p>` : '')
      + (dernier ? `<p>${htmlEtatPlan(dernier, false)}${dernier.tour != null ? ` <small>(tour ${esc(dernier.tour)})</small>` : ''}</p>` : '')
      + htmlLignesPlan(p, true)
      + htmlCalendrier(p.calendrier, p.calendrier_base)
      + `<span class="actions"><button type="button" data-plan="voir" data-cle="cours" aria-pressed="${planVu === 'cours'}">Voir sur la carte</button>`
      + (!peutAdopter ? '' : abandonArme ? '<button type="button" class="non" data-plan="confirmer-abandon">Confirmer : abandonner ce plan</button><button type="button" data-plan="garder">Le garder</button>' : '<button type="button" class="discret" data-plan="abandonner">Abandonner le plan</button>') + '</span>';
  }
  elPlan.addEventListener('click', (e) => {
    const act = e.target.closest('button[data-plan]')?.dataset.plan, bt = e.target.closest('button[data-plan]');
    if (!act) return;
    if (act === 'voir') voirPlan('cours');
    else if (act === 'ordre') donnerOrdrePlan(bt.dataset.genre, Number(bt.dataset.i));
    else if (act === 'abandonner') { abandonArme = true; clearTimeout(minuterieAbandon); minuterieAbandon = setTimeout(() => { abandonArme = false; majPlanEnCours(); }, 8000); majPlanEnCours(); }
    else if (act === 'garder') { abandonArme = false; clearTimeout(minuterieAbandon); majPlanEnCours(); }
    else if (act === 'confirmer-abandon') abandonnerPlan();
  });

  // ---- la surbrillance : tout ce dont le conseiller parle s'allume ; un problème brille autrement qu'une mention
  let marquesAllumees = [], elementsAllumes = [];
  const gAxesAllumes = svg('g', { class: 'axes-allumes' }, carte.gTraces);
  // Les gestes : une couche à part, à sa couleur (violet), distincte des ordres et des propositions.
  const gGestes = svg('g', { class: 'gestes' }, carte.gTraces);
  let messageAllume = null, gestesEffaces = false;
  const distanceTexte = (d) => (d >= 950 ? (Math.round(d / 100) / 10).toLocaleString('fr-FR') + ' km' : Math.round(d / 10) * 10 + ' m');
  function dessinerGestes(message, anime) {
    const liste = message?.gestes || [];
    const points = [];
    // un geste du tour en cours sur une troupe postée au château suit son pion (posé à son poste principal), où que le serveur l'ait noté
    // (et de même toute troupe ou observation dont le pion est sur la carte : le geste désigne le pion, là où il est)
    const recaler = (r) => {
      if (!r || r.poste || (r.genre !== 'unite' && r.genre !== 'observation')) return;
      const c = r.genre === 'unite' ? forces.get(r.id) : etat.observations.find((o) => o.id === r.id);
      if (c?.x != null) { r.x = c.x; r.y = c.y; }
    };
    if (message?.tour == null || message.tour === partie.tour) for (const g of liste) { recaler(g.de); recaler(g.vers); recaler(g.sur); }
    liste.forEach((g, i) => {
      const delai = anime ? `animation-delay:${(i * 0.55).toFixed(2)}s` : '';
      const cl = `geste ton-${g.ton || 'info'}${anime ? ' arrive' : ''}`;
      const marque = (x, y, html, genre) => {
        const m = carte.marque(carte.gDessus, x, y);
        m.el.setAttribute('class', `${cl} g-${genre}`); m.el.setAttribute('data-n', g.n); m.el.setAttribute('style', delai);
        m.el.innerHTML = html; marquesAllumees.push(m); points.push([x, y]);
        return m;
      };
      // un geste posé sur une troupe se centre sur son pion tel qu'il est dessiné : il suit son écart (les pions qui se
      // recouvriraient sont écartés de leur vraie place, carte.js) au lieu de rester sur le point de la carte
      const surPion = (m, r) => {
        const pion = r?.poste ? null : r?.genre === 'unite' ? pions.get(r.id) : r?.genre === 'observation' ? marquesObs.get(r.id) : null;
        if (pion && pion.ancre != null && Math.hypot(pion.x - m.x, pion.y - m.y) < 1) { m.ancre = pion.ancre; carte._placer(m); }
        return m;
      };
      const numero = (dx, dy) => `<g class="numero" data-prise="1" role="button" tabindex="0" aria-label="Rouvrir ce qui est dit du geste ${g.n}" transform="translate(${dx},${dy})"><title>Rouvrir ce qui en est dit (passage du geste ${g.n})</title><circle r="8"/><text y="3.5">${g.n}</text></g>`;
      const mot = (t, dx, dy) => { if (!t) return ''; const l = 12 + t.length * 6.2; return `<g class="mot" transform="translate(${dx},${dy})"><rect x="${-l / 2}" y="-10" width="${l}" height="19" rx="4"/><text y="4">${esc(t)}</text></g>`; };
      if (g.type === 'fleche' || g.type === 'mesure') {
        let t = [[g.de.x, g.de.y], [g.vers.x, g.vers.y]], legende = g.texte;
        if (g.type === 'mesure') {
          // d'une de nos troupes : la distance par les rues et la durée de marche ; sinon à vol d'oiseau
          const f = g.de.genre === 'unite' ? forces.get(g.de.id) : null;
          const axe = f?.a_moi !== undefined && f?.x != null ? calculerAxe(g.de.id, [g.vers.x, g.vers.y]) : null;
          if (axe?.points?.length > 1) { t = axe.points; legende = `${axe.distance_texte}, ${axe.duree_texte}`; }
          else legende = distanceTexte(g.distance_m ?? Math.hypot(g.vers.x - g.de.x, g.vers.y - g.de.y));
          if (g.texte) legende += ' — ' + g.texte;
        }
        else if (g.de.genre === 'unite' && forces.get(g.de.id)?.a_moi !== undefined) {
          // une flèche qui part d'une de nos troupes est un déplacement : elle suit le chemin que la troupe prendrait (rues,
          // routes, portes), comme l'axe de marche d'un ordre ; un dragon vole droit, et un détour démesuré reste une ligne droite
          try {
            const pts = calculerAxe(g.de.id, [g.vers.x, g.vers.y])?.points, droit = Math.hypot(g.vers.x - g.de.x, g.vers.y - g.de.y);
            if (Array.isArray(pts) && pts.length > 2) {
              let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
              if (l <= 3 * droit + 200) t = [t[0], ...pts.slice(1, -1), t[1]];
            }
          } catch { /* pas de chemin : la flèche reste droite */ }
        }
        svg('path', { class: `${cl} g-${g.type}`, 'data-n': g.n, d: chemin(t), style: delai }, gGestes);
        const b = t[t.length - 1], a = t[Math.max(0, t.length - 2)], mi = t[Math.floor((t.length - 1) / 2)], mj = t[Math.ceil((t.length - 1) / 2)];
        const angle = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
        if (g.type === 'fleche') marque(b[0], b[1], `<path class="bout" d="M-2 0L-18 -8L-18 8Z" transform="rotate(${angle.toFixed(1)})"/>`, 'bout');
        else { marque(t[0][0], t[0][1], '<circle class="borne" r="4"/>', 'borne'); marque(b[0], b[1], '<circle class="borne" r="4"/>', 'borne'); }
        marque((mi[0] + mj[0]) / 2, (mi[1] + mj[1]) / 2, numero(0, legende ? -14 : 0) + mot(legende, 0, 6), 'legende');
        points.push([g.de.x, g.de.y]);
      } else if (g.type === 'rond') surPion(marque(g.sur.x, g.sur.y, `<circle class="rond" r="32"/>${numero(25, -25)}${mot(g.texte, 0, 48)}`, 'rond'), g.sur);
      else if (g.type === 'croix') surPion(marque(g.sur.x, g.sur.y, `<path class="croix" d="M-12 -12L12 12M-12 12L12 -12"/>${numero(16, -16)}${mot(g.texte, 0, 30)}`, 'croix'), g.sur);
      else if (g.type === 'etiquette') surPion(marque(g.sur.x, g.sur.y, `${numero(0, -30)}${mot(g.texte, 0, -12)}<path class="tige" d="M0 -3L0 0"/>`, 'etiquette'), g.sur);
      else if (g.type === 'zone') {
        for (const z of g.secteurs) { const el = tracesSecteur.get(z.id); if (el) { const c2 = ['geste-zone', 'ton-' + (g.ton || 'info')]; el.classList.add(...c2); el.setAttribute('data-n', g.n); elementsAllumes.push([el, c2]); } }
        const z0 = g.secteurs[0]; marque(z0.x, z0.y, `${numero(0, -12)}${mot(g.texte, 0, 8)}`, 'legende');
        for (const z of g.secteurs) points.push([z.x, z.y]);
      }
    });
    return points;
  }
  // ---- les paroles sur la carte : on discute là où cela se passe. Chaque message du chef des armées est découpé
  // en bulles posées à l'endroit dont il parle ; ce qui n'a pas de lieu va à l'objectif. On répond depuis la bulle.
  const elParoles = Object.assign(document.createElement('div'), { id: 'paroles' });
  $('zone-carte').append(elParoles);
  const liensParoles = svg('svg', { class: 'liens' }, elParoles);
  let paroles = [];
  const objectif = () => {
    const r = reperes.find((x) => x.nom === cfg.conseiller?.objectif);
    return r ? { genre: 'repere', id: r.nom, nom: r.nom, x: r.x, y: r.y } : { genre: null, nom: '', x: carte.vue.cx, y: carte.vue.cy };
  };
  const ancreGeste = (g) => (g.type === 'zone' ? g.secteurs[0] : g.vers || g.sur);
  // Les phrases s'accumulent jusqu'à celle qui porte un renvoi [n] : la bulle se pose sur ce geste. Le reste va à l'objectif.
  function decouperParoles(m) {
    const connus = new Map((m.gestes || []).map((g) => [g.n, g])), segs = [];
    const coachMj = m.de === 'commentateur' && m.mode === 'coach_mj';
    const paragraphes = coachMj ? String(m.texte || '').split(/\n\s*\n+/) : [String(m.texte || '')];
    const ancreLibre = () => {
      const lieu = (m.carte?.ajouter || []).find((p) => p.lieu)?.lieu, montre = (m.surbrillance || []).find((e) => e.x != null);
      return m.de !== 'conseiller' && montre ? montre : lieu ? { genre: null, nom: lieu.texte, x: lieu.x, y: lieu.y } : objectif();
    };
    let cour = [];
    let gras = false;      // un passage en gras peut enjamber deux phrases (« **A. Daemon porte le coup.** ») : on le referme et on le rouvre
    for (const paragraphe of paragraphes) {
      for (let ph of paragraphe.split(/(?<=[.!?…»])\s+|\n+/)) {
        if (!ph.trim()) continue;
        const impair = (ph.match(/\*\*/g) || []).length % 2 === 1;
        if (gras) ph = /^\s*[-*]\s/.test(ph) ? ph.replace(/^(\s*[-*]\s+)/, '$1**') : '**' + ph;
        gras = gras !== impair;
        if (gras) ph += '**';
        cour.push(ph);
        const ns = [...ph.matchAll(/\[(\d+)\]/g)].map((x) => Number(x[1])).filter((n) => connus.has(n));
        if (ns.length) { segs.push({ phrases: cour, ns, ancre: ancreGeste(connus.get(ns[0])) }); cour = []; }
      }
      // Le coach MJ écrit une analyse par paragraphe. En l'absence de gestes, les renvois [n]
      // ne peuvent pas servir de séparateurs : chaque paragraphe devient donc sa propre bulle.
      if (coachMj && cour.length) { segs.push({ phrases: cour, ns: [], ancre: ancreLibre() }); cour = []; }
    }
    if (cour.length) {
      segs.push({ phrases: cour, ns: [], ancre: ancreLibre() });
    }
    // En fin de présentation du chef des armées : une bulle par demande de commandant, posée sur lui, avec la réponse
    // que le chef propose. Dans le déroulé : ✓ l'envoie telle quelle, ✗ ne répond rien, 🎙 la réécrit (page/reponses.js).
    if (m.de === 'conseiller') for (const r of repCmd?.aProposer(m) || []) {
      const b = batParId.get(r.bataille.id), f = (etat.forces || []).find((x) => x.id === (b?.chef?.pion ?? b?.membres?.[0]?.id));
      const ancre = f && f.x != null ? { genre: 'force', id: f.id, nom: f.nom, x: f.x, y: f.y } : objectif();
      segs.push({ phrases: [`**${r.bataille.chef || r.bataille.nom} (${r.bataille.nom}) demande :** « ${r.demande || '…'} »`, `**Je propose de lui répondre :** « ${r.reponse} »`], ns: [], ancre, reponse: r });
    }
    return segs;
  }
  function effacerParoles() { for (const p of paroles) p.el.remove(); paroles = []; liensParoles.replaceChildren(); }
  function dessinerParoles(message, anime, jouer = false) {
    effacerParoles();
    deroule = null; $('zone-carte').classList.remove('deroule');
    if (!message || !jouer) return;      // les bulles ne se montrent que pendant le déroulé, pas ensuite
    const lots = [[message, decouperParoles(message)]];
    // ma réponse, tant que le chef n'a pas répondu : elle reste sur la carte, là où je l'ai dite
    const dernier = dernierFil.at(-1);
    if (!jouer && dernier && dernier !== message && dernier.fil === 'conseiller' && dernier.de !== 'conseiller' && dernier.de !== 'table' && message === dernierDuConseiller()) lots.push([dernier, decouperParoles(dernier)]);
    let rang = 0;
    for (const [m, segs] of lots) for (const seg of segs) {
      const moi = !presentable(m), i = rang++;
      const el = document.createElement('div');
      el.className = `parole${moi ? ' de-moi' : ''}${m.de === 'mj' ? ' de-arbitre' : m.de === 'commentateur' ? ' de-commentateur' + (m.mode === 'analyste' ? ' de-analyste' : m.mode === 'coach' ? ' de-coach' : m.mode === 'coach_mj' ? ' de-coach-mj' : '') : ''}${anime ? ' arrive' : ''}`;
      if (anime) el.style.animationDelay = (i * 0.55).toFixed(2) + 's';
      el.dataset.gestes = seg.ns.join(',');
      const dit = seg.phrases.map((ph) => {
        const h = esc(ph).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(«"'’])\*([^*\s][^*]*?)\*(?=[\s.,;:!?»)"'’]|$)/g, '$1<i>$2</i>').replace(/\s*\[\d+\]/g, '');
        return /^#+\s/.test(h) ? `<b class="titre">${h.replace(/^#+\s*/, '')}</b>` : /^\s*[-*]\s/.test(h) ? `<span class="puce">• ${h.replace(/^\s*[-*]\s*/, '')}</span>` : h;
      }).join(' ');
      el.innerHTML = `<span class="rang">${moi ? 'vous' : i + 1}</span><div class="dit">${dit}</div>`
        + (moi ? '<div class="pied attente">Le chef des armées réfléchit…</div>' : lectureSeule() && !verrou ? '' : '<div class="pied"><button type="button" class="repondre" title="Répondre à ceci, à la voix ou au clavier" aria-label="Répondre à ce message">🎙 Répondre</button></div>');
      elParoles.append(el);
      const p = { el, x: seg.ancre.x, y: seg.ancre.y, seg, lien: svg('line', {}, liensParoles), point: svg('circle', { r: 4 }, liensParoles) };
      paroles.push(p);
      el.addEventListener('pointerenter', () => { el.classList.add('devant'); for (const n of seg.ns) vifGeste(n, true); });
      el.addEventListener('pointerleave', () => { if (!el.querySelector('textarea')) el.classList.remove('devant'); for (const n of seg.ns) vifGeste(n, false); });
      el.querySelector('.repondre')?.addEventListener('click', () => ouvrirReponse(p));
    }
    placerParoles();
    if (jouer && presentable(message) && paroles.length) { deroule = { message, i: -1, reactions: new Map() }; $('zone-carte').classList.add('deroule'); const d0 = departDeroule; departDeroule = 0; montrerPassage(Math.min(Math.max(0, d0), paroles.length - 1)); }
  }
  // Un clic sur la pastille numérotée d'un geste rouvre la présentation du message, au passage qui porte ce numéro.
  // Rien n'est envoyé au chef des armées ni à l'arbitre tant que le joueur ne réagit pas ; Échap quitte.
  let departDeroule = 0;
  function rouvrirAuGeste(n) {
    const msg = messageAllume;
    if (!msg || !presentable(msg)) return;
    if (deroule && deroule.message === msg) { const k = paroles.findIndex((q) => q.seg.ns.includes(n)); if (k >= 0) montrerPassage(k); return; }
    departDeroule = Math.max(0, decouperParoles(msg).findIndex((seg) => seg.ns.includes(n)));
    allumer(msg, 'toujours');
  }
  // la pastille ne choisit pas le pion dessous et ne déplace pas la carte
  $('zone-carte').addEventListener('pointerdown', (e) => { if (e.button === 0 && e.target.closest?.('.geste .numero')) e.stopPropagation(); }, true);
  $('zone-carte').addEventListener('click', (e) => {
    const num = e.target.closest?.('.geste .numero'), n = Number(num?.closest('[data-n]')?.dataset.n);
    if (!num || !n) return;
    e.stopPropagation(); e.preventDefault();
    setTimeout(() => rouvrirAuGeste(n), 0);      // la carte est redessinée : on sort d'abord du clic
  }, true);
  $('zone-carte').addEventListener('keydown', (e) => {
    const num = (e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.geste .numero'), n = Number(num && num.closest('[data-n]')?.dataset.n);
    if (!num || !n) return;
    e.preventDefault(); e.stopPropagation();
    setTimeout(() => rouvrirAuGeste(n), 0);
  }, true);
  // ---- le déroulé : un passage à la fois. La carte zoome sur ce dont il parle, le texte s'y pose, et l'on attend
  // le joueur : ✓ d'accord, ✗ non, 🎙 une réponse, ou → pour passer. Les réponses partent ensemble à la fin.
  let deroule = null;
  const fileDeroules = [];      // les messages arrivés pendant un déroulé : ils se jouent ensuite, dans l'ordre
  // Ce que ce poste a vraiment vu de l'arbitre : un message compte comme lu quand on arrive à son dernier passage
  // (ou qu'on quitte par Échap), pas quand il arrive. La page se recharge au changement de tour, souvent au milieu
  // d'une présentation : au retour, elle reprend au premier message non lu.
  const cleVu = () => `wpr-compte-rendu-${siege}${arbitre && !voixTribune.commentateur ? '-mj' : ''}`;
  const deLArbitre = (m) => m?.de === (arbitre ? (voixTribune.commentateur ? 'commentateur' : 'mj') : 'mj');
  const noterVu = (quand) => { try { if (quand && quand > (localStorage.getItem(cleVu()) || '')) localStorage.setItem(cleVu(), quand); } catch { /* stockage refusé */ } };
  // Au donjon : quand ce qu'on montre tient (presque) tout dans le château, on cadre plus serré, et la présentation
  // finie laisse la vue sur le château entier plutôt que sur la ville.
  const dansChateau = ([x, y], marge = 130) => { const c = planChateau?.cadre; return !!c && x >= c[0] - marge && x <= c[2] + marge && y >= c[1] - marge && y <= c[3] + marge; };
  const auChateau = (pts, part = 1) => pts.length > 0 && pts.filter((q) => dansChateau(q)).length >= pts.length * part;
  const pointsDe = (message) => { const pts = paroles.map((p) => [p.x, p.y]); for (const g of message?.gestes || []) for (const r of [g.de, g.vers, g.sur, ...(g.secteurs || [])]) if (r && r.x != null) pts.push([r.x, r.y]); return pts; };
  function montrerPassage(i) {
    if (!deroule) return;
    if (i >= paroles.length) return finirDeroule(true);
    i = Math.max(0, i); deroule.i = i;
    if (i === paroles.length - 1 && deLArbitre(deroule.message)) noterVu(deroule.message.quand);
    const p = paroles[i], seg = p.seg, pts = [[p.x, p.y]];
    // la lecture à voix haute (page/dire.js) : la bulle courante, et la suivante pour qu'elle soit prête
    document.dispatchEvent(new CustomEvent('parole-courante', { detail: { texte: seg.phrases.join(' '), suivant: paroles[i + 1]?.seg.phrases.join(' ') || '', el: p.el, de: deroule.message.de } }));
    paroles.forEach((q, k) => {
      q.el.classList.toggle('courante', k === i);
      if (k !== i) q.lien.style.display = q.point.style.display = 'none';
    });
    for (const el of document.querySelectorAll('#zone-carte [data-n]')) el.classList.toggle('courant', seg.ns.includes(Number(el.dataset.n)));
    for (const g of deroule.message.gestes || []) if (seg.ns.includes(g.n)) for (const r of [g.de, g.vers, g.sur, ...(g.secteurs || [])]) if (r) pts.push([r.x, r.y]);
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), pres = !km && auChateau(pts), m = Math.max(km ? 18 : pres ? 75 : 200, (Math.max(...xs) - Math.min(...xs)) * (pres ? 0.22 : 0.3), (Math.max(...ys) - Math.min(...ys)) * (pres ? 0.22 : 0.3));      // la marge autour de ce dont parle la bulle
    glisserVers(Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m, true);
    const r = deroule.reactions.get(i), fin = i === paroles.length - 1, n = [...deroule.reactions.values()].length;
    const dit = r ? `<span class="reaction">${r.avis === 'oui' ? "✓ d'accord" : r.avis === 'non' ? '✗ non' : ''}${r.texte ? ' « ' + esc(r.texte) + ' »' : ''}</span>` : '';
    p.el.querySelector('.pied')?.remove();
    const pied = Object.assign(document.createElement('div'), { className: 'pied commandes' });
    pied.innerHTML = `${dit}<span class="compte">${i + 1} / ${paroles.length}</span>
      <button type="button" data-d="avant" ${i ? '' : 'disabled'} title="Passage précédent (←)" aria-label="Passage précédent">←</button>
      ${deroule.message.de === 'mj' ? '<button type="button" data-d="dire" title="Poser une question à l\'arbitre sur ce passage, à la voix ou au clavier" aria-label="Poser une question à l\'arbitre sur ce passage">🎙</button>' : arbitre && deroule.message.de === 'commentateur' ? boutonsPouces(deroule.message, i) + '<button type="button" data-d="repondre" title="Répondre à cette voix de la tribune sur ce passage, à la voix ou au clavier" aria-label="Répondre à cette voix de la tribune sur ce passage">🎙</button>' + (deroule.message.mode === 'analyste' || deroule.message.mode === 'coach' || deroule.message.mode === 'coach_mj' ? '<button type="button" data-d="copier" title="Copier cette bulle dans le presse-papiers" aria-label="Copier cette bulle">📋</button>' : '') : lectureSeule() && !verrou ? '' : `<button type="button" class="oui" data-d="oui" title="D'accord (↑)" aria-label="D'accord">✓</button>
      <button type="button" class="non" data-d="non" title="Non (↓)" aria-label="Non">✗</button>
      <button type="button" data-d="dire" title="Répondre à ce passage, à la voix ou au clavier" aria-label="Répondre à ce passage">🎙</button>`}
      <button type="button" class="suite" data-d="apres" title="${fin ? (n ? 'Terminer et envoyer mes réponses' : 'Terminer') : 'Passer à la suite (→)'}">${fin ? (n ? `Envoyer (${n})` : 'Fin') : '→'}</button>`;
    p.el.append(pied);
    p.el.querySelector('.aide-touches')?.remove();
    p.el.insertAdjacentHTML('beforeend', `<div class="aide-touches">${deroule.message.de === 'commentateur' ? (arbitre ? (deroule.message.mode === 'analyste' || deroule.message.mode === 'coach' || deroule.message.mode === 'coach_mj' ? (deroule.message.mode === 'coach' ? 'Le coach des joueurs' : deroule.message.mode === 'coach_mj' ? 'Le coach du MJ' : 'L’analyste') + ' · ← → passer · ↑ 👍 · ↓ 👎 · 🎙 répondre · 📋 copier · Échap quitter' : 'En direct de la tribune · ← → passer · ↑ 👍 · ↓ 👎 · 🎙 répondre · Échap quitter') : 'En direct de la tribune · ← → passer · Échap quitter') : deroule.message.de === 'mj' ? "L'arbitre présente le tour · ← → passer · Échap quitter" : '← → ou Entrée passer · ↑ d’accord · ↓ non · Espace micro · Échap quitter'}</div>`);
    if (seg.reponse) p.el.querySelector('.aide-touches').textContent = '↑ ✓ envoyer cette réponse au commandant · ↓ ✗ ne rien répondre · Espace 🎙 la réécrire · ← → passer';
    pied.addEventListener('click', (e) => {
      const pouce = e.target.closest('button[data-pouce]');
      if (pouce) return pouceAuPassage(i, pouce.dataset.pouce);
      const d = e.target.closest('button')?.dataset.d;
      if (d === 'avant') montrerPassage(i - 1);
      else if (d === 'apres') montrerPassage(i + 1);
      else if (d === 'oui' || d === 'non') { deroule.reactions.set(i, { ...(deroule.reactions.get(i) || {}), avis: d }); montrerPassage(i + 1 < paroles.length ? i + 1 : i); }
      else if (d === 'dire') direAuPassage(i);
      else if (d === 'repondre') repondreAuCommentateur(i);
      else if (d === 'copier') copierAnalyse(e.target.closest('button'));
    });
    placerParoles(); setTimeout(placerParoles, 480);
  }
  // LA BULLE EN COURS dans le presse-papiers (le passage affiché seul, sans les renvois [n]), pour la coller ailleurs.
  async function copierAnalyse(bouton) {
    if (!deroule) return;
    const m = deroule.message, seg = paroles[deroule.i]?.seg, rang = seg && paroles.length > 1 ? ` (${deroule.i + 1}/${paroles.length})` : '';
    const t = String(seg ? seg.phrases.join(' ') : m.texte || '').replace(/\s*\[\d+\]/g, '').replace(/[ \t]+\n/g, '\n').trim();
    const entete = `${m.mode === 'coach' ? 'Coach des joueurs' : m.mode === 'coach_mj' ? 'Coach du MJ' : 'Analyste'} — ${m.moment === 'question' ? 'réponse' : m.moment === 'avant' ? 'avant' : 'après'}${m.moment === 'question' ? '' : ' le'} tour ${m.tour}${rang}\n`;
    let ok = false;
    try { await navigator.clipboard.writeText(entete + t); ok = true; }
    catch {      // presse-papiers refusé (page sans focus, navigateur ancien) : le vieux moyen
      const z = Object.assign(document.createElement('textarea'), { value: entete + t });
      z.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.append(z); z.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      z.remove();
    }
    if (bouton) { bouton.textContent = ok ? '✓' : '✗'; setTimeout(() => { bouton.textContent = '📋'; }, 1400); }
    avis(ok ? 'Bulle copiée.' : 'Copie refusée par le navigateur.', !ok);
  }
  // LA TRIBUNE répond au commentateur sur le passage courant : un champ dans la bulle, la dictée ouverte d'office,
  // et la réponse part tout de suite (il y répond dans son fil), avec le passage cité pour qu'il sache de quoi on parle.
  function repondreAuCommentateur(i) {
    const p = paroles[i]; if (!p || !deroule || deroule.message.de !== 'commentateur') return;
    const pied = p.el.querySelector('.pied');
    // la réponse va à la voix qui a parlé dans cette bulle
    const voixBulle = deroule.message.mode === 'coach_mj' ? 'coach_mj' : deroule.message.mode === 'coach' ? 'coach' : deroule.message.mode === 'analyste' ? 'analyste' : 'commentateur', aQui = voixBulle === 'coach_mj' ? 'au coach du MJ' : voixBulle === 'coach' ? 'au coach des joueurs' : voixBulle === 'analyste' ? 'à l’analyste' : 'au commentateur';
    pied.innerHTML = '<textarea rows="2" placeholder="Votre réponse ' + aQui + '… (Entrée pour l’envoyer)" aria-label="Votre réponse ' + aQui + '"></textarea><button type="button" class="envoyer">Envoyer</button><button type="button" data-d="retour">Annuler</button>';
    const zone = pied.querySelector('textarea'), bouton = pied.querySelector('.envoyer');
    const partir = async () => {
      const t = zone.value.trim(); if (!t) return montrerPassage(i);
      const extrait = p.seg.phrases.join(' ').replace(/\s*\[\d+\]/g, '');
      bouton.disabled = true;
      try {
        await envoyer(api('chat'), 'POST', { texte: `Sur ton passage « ${extrait.length > 160 ? extrait.slice(0, 159) + '…' : extrait} » : ${t}`, a: voixBulle });
        avis('Envoyé ' + aQui + ' : il répond dans son fil.');
        if (deroule) montrerPassage(i);
      } catch (err) { bouton.disabled = false; $('etat-fil').textContent = err.message || String(err); avis(err.message || String(err), true); }
    };
    bouton.addEventListener('click', (e) => { e.stopPropagation(); partir(); });
    pied.querySelector('[data-d=retour]').addEventListener('click', (e) => { e.stopPropagation(); montrerPassage(i); });
    zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); partir(); } else if (e.key === 'Escape') { e.preventDefault(); montrerPassage(i); } e.stopPropagation(); });
    zone.focus(); placerParoles();
    setTimeout(() => { p.el.querySelector('.voix-micro')?.click(); placerParoles(); }, 120);
  }
  // un pouce sur le passage courant du commentateur : il reste affiché, la lecture continue
  async function pouceAuPassage(i, avis) {
    if (!deroule || deroule.message.de !== 'commentateur') return;
    const m = deroule.message, p = paroles[i]; if (!p) return;
    try {
      await donnerPouce(m, i, avis, p.seg.phrases.join(' '));
      for (const x of p.el.querySelectorAll('button[data-pouce]')) x.setAttribute('aria-pressed', String(pouceDe(m, i) === x.dataset.pouce));
    } catch (err) { $('etat-fil').textContent = err.message; }
  }
  function direAuPassage(i) {
    const p = paroles[i], pied = p.el.querySelector('.pied');
    pied.innerHTML = '<textarea rows="2" placeholder="Votre réponse à ce passage… (Entrée pour la noter)" aria-label="Votre réponse à ce passage"></textarea><button type="button" class="envoyer">Noter</button><button type="button" data-d="retour">Annuler</button>';
    const zone = pied.querySelector('textarea');
    const noter = () => { const t = zone.value.trim(); if (t) deroule.reactions.set(i, { ...(deroule.reactions.get(i) || {}), texte: t }); montrerPassage(t && i + 1 < paroles.length ? i + 1 : i); };
    pied.querySelector('.envoyer').addEventListener('click', noter);
    pied.querySelector('[data-d=retour]').addEventListener('click', () => montrerPassage(i));
    zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); noter(); } e.stopPropagation(); });
    zone.focus(); placerParoles();
    setTimeout(() => { p.el.querySelector('.voix-micro')?.click(); placerParoles(); }, 120);
  }
  // Fin du déroulé : les réactions notées partent en un seul message au chef des armées ; puis la vue d'ensemble.
  async function finirDeroule(envoyerReponses) {
    if (!deroule) return;
    const { message, reactions } = deroule, lignes = [], montre = [], aRepondre = [];
    if (deLArbitre(message)) noterVu(envoyerReponses ? message.quand : dernierFil.filter(deLArbitre).at(-1)?.quand);      // Échap : tout est tenu pour lu
    for (const [i, r] of [...reactions.entries()].sort((a, b) => a[0] - b[0])) {
      const seg = paroles[i]?.seg; if (!seg) continue;
      if (seg.reponse) { aRepondre.push([seg.reponse, r]); continue; }      // une réponse à un commandant : elle part comme une lettre, pas comme un mot au chef
      const extrait = seg.phrases.join(' ').replace(/\s*\[\d+\]/g, '');
      lignes.push(`- Sur « ${extrait.length > 110 ? extrait.slice(0, 109) + '…' : extrait} » : ${[r.avis === 'oui' ? "d'accord" : r.avis === 'non' ? 'non' : '', r.texte].filter(Boolean).join(' — ')}`);
      if (seg.ancre.genre) montre.push({ genre: seg.ancre.genre, id: seg.ancre.id });
    }
    deroule = null; $('zone-carte').classList.remove('deroule');
    document.dispatchEvent(new CustomEvent('paroles-fin'));
    for (const el of document.querySelectorAll('#zone-carte .courant')) el.classList.remove('courant');
    if (envoyerReponses) for (const [r, reaction] of aRepondre) {
      if (reaction.texte || reaction.avis === 'oui') { try { await repCmd?.envoyer(r, reaction.texte || r.reponse); } catch (err) { $('etat-fil').textContent = err.message || String(err); } }
      else if (reaction.avis === 'non') repCmd?.ignorer(r.id);
    }
    if (envoyerReponses && aRepondre.length && !lignes.length) { try { await majFil(); if (deroule) return; } catch { /* le fil se rafraîchira seul */ } }
    if (envoyerReponses && lignes.length) {
      try { await envoyer(api('chat'), 'POST', { texte: (message.de === 'mj' ? 'Mes questions sur le compte rendu, passage par passage :\n' : 'Mes réponses, passage par passage :\n') + lignes.join('\n'), a: message.de === 'mj' ? 'mj' : 'conseiller', montre }); await majFil(); if (deroule) return; }
      catch (err) { $('etat-fil').textContent = err.message; }
    }
    const suivant = envoyerReponses ? fileDeroules.shift() : (fileDeroules.length = 0, null);      // Échap vide la file
    if (envoyerReponses && message.image) montrerImageTour(message);      // ses commentaires sont dits : l'image du tour
    if (suivant) return allumer(suivant, undefined);
    allumer(message, 'garder');
    if (!km && planChateau?.cadre && (postesDe.size > 0 || auChateau(pointsDe(message), 0.6))) glisserVers(planChateau.cadre[0] - 20, planChateau.cadre[1] - 20, planChateau.cadre[2] + 20, planChateau.cadre[3] + 20, true);      // des troupes sont postées au donjon : la présentation finie, on reste sur le château
  }
  // Le déroulé se commande aux flèches : → suite, ← retour, ↑ d'accord, ↓ non, Entrée suite, Échap quitter.
  // (Sauf pendant qu'on écrit : un champ non vide garde ses flèches.)
  document.addEventListener('keydown', (e) => {
    if (!deroule || e.ctrlKey || e.altKey || e.metaKey) return;
    const champ = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (champ && (e.target.closest('.parole') || e.target.tagName === 'SELECT' || e.target.value)) return;
    const i = deroule.i, peutReagir = !(lectureSeule() && !verrou) && deroule.message.de === 'conseiller';
    const agir = (f) => { e.preventDefault(); e.stopPropagation(); if (champ) e.target.blur(); f(); };
    if (e.key === 'ArrowRight' || (e.key === 'Enter' && !champ)) agir(() => montrerPassage(i + 1));
    else if (e.key === 'ArrowLeft') agir(() => montrerPassage(i - 1));
    else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && arbitre && deroule.message.de === 'commentateur') agir(() => pouceAuPassage(i, e.key === 'ArrowUp' ? 'haut' : 'bas'));
    else if (e.key === 'ArrowUp' && peutReagir) agir(() => { deroule.reactions.set(i, { ...(deroule.reactions.get(i) || {}), avis: 'oui' }); montrerPassage(i + 1 < paroles.length ? i + 1 : i); });
    else if (e.key === 'ArrowDown' && peutReagir) agir(() => { deroule.reactions.set(i, { ...(deroule.reactions.get(i) || {}), avis: 'non' }); montrerPassage(i + 1 < paroles.length ? i + 1 : i); });
    else if (e.key === 'Escape') agir(() => { $('etat-fil').textContent = "Déroulé quitté : rien n'a été envoyé."; finirDeroule(false); });
  }, true);
  // Entrée et Espace, hors d'un champ de saisie :
  //   Entrée — rouvre le dernier message du chef des armées à sa première bulle (pendant un déroulé, elle passe à
  //            la bulle suivante : c'est le gestionnaire ci-dessus) ;
  //   Espace — ouvre ou ferme le micro : celui de la bulle courante pendant un déroulé, sinon celui du message au
  //            chef des armées. Un micro qui écoute se ferme par Espace même depuis son champ.
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
    const t = e.target, champ = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
    const ecoute = document.querySelector('.voix-micro[data-etat="ecoute"]');
    if (e.key === ' ' && ecoute) { e.preventDefault(); e.stopPropagation(); ecoute.click(); return; }
    // un bouton atteint au clavier garde Entrée et Espace pour lui
    if (champ || arbitre || (t.matches?.('button, a, summary, [role="button"]') && t.matches(':focus-visible'))) return;
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Enter') {
      const d = dernierDuConseiller();
      if (!deroule && d && presentable(d)) { departDeroule = 0; allumer(d, 'toujours'); }
      return;
    }
    const p = deroule && paroles[deroule.i];
    const dire = p?.el.querySelector('[data-d="dire"]');
    if (dire) return dire.click();      // le champ s'ouvre dans la bulle courante et le micro démarre
    if (p?.el.querySelector('.repondre')) return ouvrirReponse(p);
    const micro = p?.el.querySelector('.voix-micro') || $('texte-question').closest('.voix-champ')?.querySelector('.voix-micro');
    if (!micro || micro.dataset.etat === 'calcul') return;
    if (!p) { rouvrir('fil'); destinataire = 'conseiller'; majDestinataire(); }
    micro.click();
  }, true);
  // Répondre depuis la bulle : un champ s'ouvre dedans, le micro démarre ; Entrée envoie au chef des armées.
  function ouvrirReponse(p) {
    const pied = p.el.querySelector('.pied');
    pied.innerHTML = '<textarea rows="2" placeholder="Votre réponse… (Entrée pour envoyer)" aria-label="Votre réponse au chef des armées"></textarea><button type="button" class="envoyer">Envoyer</button>';
    p.el.classList.add('devant');
    const zone = pied.querySelector('textarea');
    const envoi = async () => {
      const texte = zone.value.trim();
      if (!texte) return;
      pied.querySelector('.envoyer').disabled = true;
      const a = p.seg.ancre, dit = p.seg.phrases.join(' ').replace(/\s*\[\d+\]/g, '').slice(0, 300);
      try { await envoyer(api('chat'), 'POST', { texte, a: 'conseiller', montre: a.genre ? [{ genre: a.genre, id: a.id }] : [], reponse_a: dit, zone: zoneCourante() }); await majFil(); }
      catch (err) { pied.querySelector('.envoyer').disabled = false; $('etat-fil').textContent = err.message; }
    };
    pied.querySelector('.envoyer').addEventListener('click', envoi);
    zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoi(); } });
    zone.focus();
    placerParoles();
    setTimeout(() => { p.el.querySelector('.voix-micro')?.click(); placerParoles(); }, 120);      // la dictée (page/voix.js) équipe le champ : on l'ouvre aussitôt
  }
  // Chaque bulle se range près de son ancre, sans recouvrir les autres ; un trait la relie à l'endroit.
  function placerParoles() {
    const pris = [], L = carte.L, H = carte.H;
    const visibles = deroule ? [paroles[deroule.i]].filter(Boolean) : paroles;
    for (const p of visibles) {
      const [sx, sy] = carte.versEcran(p.x, p.y), w = p.el.offsetWidth, h = p.el.offsetHeight;
      p.lien.style.display = p.point.style.display = w ? '' : 'none';
      if (!w) continue;
      const cands = [];
      // Les cartouches se posent d'abord sous le point désigné par la bulle ; ils ne remontent au-dessus
      // que si la carte ou un autre message ne laisse pas de place en dessous.
      for (let k = 0; k < 7; k++) cands.push([sx + 22, sy + 16 + k * 46], [sx - w - 22, sy + 16 + k * 46], [sx + 22, sy - h - 16 - k * 46], [sx - w - 22, sy - h - 16 - k * 46]);
      const libre = ([x, y]) => !pris.some((q) => x < q.x + q.w + 8 && x + w + 8 > q.x && y < q.y + q.h + 8 && y + h + 8 > q.y);
      const dedans = ([x, y]) => x >= 4 && y >= 44 && x + w <= L - 4 && y + h <= H - 4;
      // rien ne tient à côté de l'ancre : on ramène la bulle dans la carte, au-dessus ou au-dessous
      const ramenes = cands.map(([cx, cy]) => [Math.max(4, Math.min(cx, L - w - 4)), Math.max(44, Math.min(cy, H - h - 4))]).filter(([cx, cy]) => !(sx > cx - 8 && sx < cx + w + 8 && sy > cy - 8 && sy < cy + h + 8));
      const [x, y] = cands.find((c) => libre(c) && dedans(c)) || ramenes.find(libre) || ramenes[0] || cands.find(libre) || cands[0];
      pris.push({ x, y, w, h });
      p.el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
      const bx = Math.max(x, Math.min(sx, x + w)), by = Math.max(y, Math.min(sy, y + h));
      for (const [k, v] of Object.entries({ x1: sx, y1: sy, x2: bx, y2: by })) p.lien.setAttribute(k, v.toFixed(1));
      p.point.setAttribute('cx', sx.toFixed(1)); p.point.setAttribute('cy', sy.toFixed(1));
    }
  }
  carte.on('vue', placerParoles);

  // Faire briller un geste (et sa phrase), depuis la carte ou depuis le texte.
  function vifGeste(n, oui) {
    for (const el of document.querySelectorAll(`#zone-carte [data-n="${n}"]`)) el.classList.toggle('vif', oui);
    for (const p of paroles) if (p.seg.ns.includes(Number(n))) p.el.classList.toggle('vif', oui);
    const li = messageAllume && [...$('messages').querySelectorAll('li[data-quand]')].find((x) => x.dataset.quand === messageAllume.quand);
    for (const ph of li?.querySelectorAll('.phrase-geste, .renvoi') || []) {
      const ns = (ph.dataset.gestes || ph.dataset.geste || '').split(',');
      ph.classList.toggle('vif', oui && ns.includes(String(n)));
    }
  }
  $('zone-carte').addEventListener('pointerover', (e) => { const g = e.target.closest?.('[data-n]'); if (g) vifGeste(g.dataset.n, true); });
  $('zone-carte').addEventListener('pointerout', (e) => { const g = e.target.closest?.('[data-n]'); if (g) vifGeste(g.dataset.n, false); });
  function eteindre() {
    effacerParoles();
    gGestes.replaceChildren();
    for (const el of document.querySelectorAll('#zone-carte [data-n]')) el.removeAttribute('data-n');
    for (const m of marquesAllumees) carte.retirerMarque(m);
    for (const [el, classes] of elementsAllumes) el.classList.remove(...classes);
    marquesAllumees = []; elementsAllumes = [];
    gAxesAllumes.replaceChildren();
  }
  function allumer(message, recadrer) {
    if (deroule && recadrer === false) return;      // un survol du fil n'interrompt pas le déroulé
    eteindre();
    if (recadrer !== false) gestesEffaces = false;
    messageAllume = message || null;
    const points = gestesEffaces ? [] : dessinerGestes(message, recadrer === undefined);
    const jouer = !gestesEffaces && (recadrer === undefined || recadrer === 'toujours') && presentable(message);
    if (!gestesEffaces) { dessinerParoles(message, recadrer === undefined, jouer); for (const p of paroles) points.push([p.x, p.y]); }
    if (jouer && !deroule && deLArbitre(message)) noterVu(message.quand);      // rien à dérouler : montré, donc lu
    if (deroule) return;      // le déroulé cadre lui-même, passage par passage
    const classer = (el, ton) => { if (!el) return; const cl = ['brille', 'ton-' + ton]; el.classList.add(...cl); elementsAllumes.push([el, cl]); };
    const anneau = (x, y, ton) => {
      const m = carte.marque(carte.gDessus, x, y);
      m.el.setAttribute('class', 'lieu-allume ton-' + ton);
      m.el.innerHTML = '<circle r="17"/><circle r="5" class="coeur"/>';
      marquesAllumees.push(m); points.push([x, y]);
    };
    const pion = (id, ton) => {
      const f = forces.get(id);
      const cible = f?.a_bord_de ? forces.get(f.a_bord_de) : f;
      if (!cible) return;
      classer(pions.get(cible.id)?.el, ton);
      if (cible.x != null) { points.push([cible.x, cible.y]); if (!pions.get(cible.id)) anneau(cible.x, cible.y, ton); }
    };
    for (const e of message?.surbrillance || []) {
      const ton = e.ton || 'info';
      if (e.genre === 'unite') pion(e.id, ton);
      else if (e.genre === 'observation') { const o = observations.get(e.id); classer(marquesObs.get(e.id)?.el, ton); if (o?.x != null) points.push([o.x, o.y]); }
      else if (e.genre === 'secteur') { classer(tracesSecteur.get(e.id), ton); if (e.x != null) points.push([e.x, e.y]); }
      else if (e.genre === 'repere') { if (e.x != null) anneau(e.x, e.y, ton); }
      else if (e.genre === 'axe') {
        const f = forces.get(e.de);
        if (f && f.x != null && e.x != null) {
          const axe = calculerAxe(e.de, [e.x, e.y]);
          const t = axe?.points?.length > 1 ? axe.points : [[f.x, f.y], [e.x, e.y]];
          svg('path', { class: 'axe-allume ton-' + ton, d: chemin(t) }, gAxesAllumes);
          points.push([f.x, f.y], [e.x, e.y]); pion(e.de, ton);
        }
      } else if (e.genre === 'proposition') { const pr = trouverProposition(e.id); if (pr?.lieu) { anneau(pr.lieu.x, pr.lieu.y, ton); pion(pr.unite, ton); } }
      else if (e.genre === 'ordre') { const o = ordres[e.id - 1]; if (o) { pion(o.unite, ton); if (o.lieu) anneau(o.lieu.x, o.lieu.y, ton); } }
    }
    // ce qui est désigné est hors de l'écran : la carte s'y recadre en douceur
    if (points.length) {
      const dehors = points.some(([x, y]) => { const [sx, sy] = carte.versEcran(x, y); return sx < 30 || sy < 60 || sx > carte.L - 30 || sy > carte.H - 30; });
      if (dehors || recadrer === 'toujours') {
        const xs = points.map((q) => q[0]), ys = points.map((q) => q[1]), pres = !km && auChateau(points), m = pres ? Math.max(75, (Math.max(...xs) - Math.min(...xs)) * 0.22) : Math.max(350, (Math.max(...xs) - Math.min(...xs)) * 0.25);      // au donjon : plus serré
        glisserVers(Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m, pres);
      }
    }
  }
  let rafGlisse = 0;
  function glisserVers(x0, y0, x1, y1, zoomer = false) {
    const k1 = Math.min((carte.L - 120) / Math.max(1, x1 - x0), (carte.H - 120) / Math.max(1, y1 - y0));
    const de = { ...carte.vue }, vers = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, k: zoomer ? k1 : Math.min(k1, Math.max(de.k, 0.35 * Z)) };
    const t0 = performance.now();
    cancelAnimationFrame(rafGlisse);
    const pas = (t) => {
      const u = Math.min(1, (t - t0) / 450), e = u * u * (3 - 2 * u);
      carte.definirVue(de.cx + (vers.cx - de.cx) * e, de.cy + (vers.cy - de.cy) * e, de.k * Math.pow(vers.k / de.k, e));
      if (u < 1) rafGlisse = requestAnimationFrame(pas);
    };
    rafGlisse = requestAnimationFrame(pas);
  }
  // --------------------------------------------------- les zones de combat (outils/zones.mjs, par le serveur)
  // Une barre au bas de la carte : « Tout » puis une zone par combat. Flèches gauche/droite, ou le chiffre de la
  // zone (0 = tout) : la carte se cadre sur ses quartiers, les autres s'assombrissent. Le chef des armées reçoit
  // avec chaque demande la zone que le joueur a sous les yeux.
  let zonesCombat = etat.zones?.zones || [];
  const cleZone = `zone-${etat.partie?.id || ''}-${etat.moi || ''}`;
  let zoneVue = null;
  const zoneCourante = () => zoneVue?.id || null;
  const zonesNeuves = new Set();      // publiées en cours de tour, pas encore affichées par le joueur : un point sur la barre
  // Où en est l'arbitrage d'une zone, si le tour le dit (etat.tour_etat.zones) : « en cours » ou « publiée ».
  const etatZone = (z) => {
    const t = etat.tour_etat?.zones;
    if (!t) return '';
    const dit = Array.isArray(t) ? t.find((q) => q.id === z.id)?.etat : t[z.id]?.etat ?? (typeof t[z.id] === 'string' ? t[z.id] : (t.publiees || []).includes(z.id) ? 'publiee' : (t.en_cours || []).includes(z.id) ? 'en_cours' : '');
    return /publi|fini|termin/i.test(dit || '') ? 'publiee' : dit ? 'en-cours' : '';
  };
  let majZones = () => {};      // l'état a changé en cours de tour : la barre se redessine, la zone affichée est gardée
  {
    const barre = $('zones-combat');
    const cadreZone = (z) => {
      const xs = [], ys = [];
      for (const id of z.secteurs) {
        const s = secteurs.find((q) => q.id === id);
        if (!s) continue;
        if (s.contour) for (const an of s.contour) for (const p of an) { xs.push(p[0]); ys.push(p[1]); }
        else if (s.centre) { xs.push(s.centre[0] - (s.rayon || 0), s.centre[0] + (s.rayon || 0)); ys.push(s.centre[1] - (s.rayon || 0), s.centre[1] + (s.rayon || 0)); }
      }
      return xs.length ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : null;
    };
    const voirZone = (z, glisser = true) => {
      zoneVue = z || null;
      if (z && zonesNeuves.delete(z.id)) barre.querySelector(`button[data-zone="${z.id}"]`)?.classList.remove('neuve');
      try { if (z) sessionStorage.setItem(cleZone, JSON.stringify(z.secteurs)); else sessionStorage.removeItem(cleZone); } catch { /* sans mémoire */ }
      for (const [id, el] of tracesSecteur) { el.classList.toggle('en-zone', !!z && z.secteurs.includes(id)); el.classList.toggle('hors-zone', !!z && !z.secteurs.includes(id)); }
      for (const b of barre.querySelectorAll('button')) b.setAttribute('aria-pressed', String((b.dataset.zone || '') === (z?.id || '')));
      barre.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (!glisser) return;
      const c = z && cadreZone(z);
      if (c) glisserVers(...c, true); else cadre('ville');
    };
    const MOT_ETAT_ZONE = { 'en-cours': 'en cours', publiee: 'publiée' };
    const dessinerBarre = () => {
      barre.hidden = !zonesCombat.length;
      if (!zonesCombat.length) { barre.innerHTML = ''; return; }
      const moi = etat.camp, autre = moi === 'noirs' ? 'verts' : 'noirs';
      const ligne = (z) => (arbitre
        ? `Noirs ${z.camps.noirs.pions.length} · Verts ${z.camps.verts.pions.length}`
        : `nous ${z.camps[moi].pions.length} · eux ${z.camps[autre].pions.length} vus`);
      const ou = (z) => { const e = etatZone(z); return e ? `<i class="etat-zone ${e}">${MOT_ETAT_ZONE[e]}</i>` : ''; };
      barre.innerHTML = `<button type="button" data-zone="" title="Toute la carte (touche 0)"><b><kbd>0</kbd>Tout</b><small>${zonesCombat.length} combat${zonesCombat.length > 1 ? 's' : ''}</small></button>`
        + zonesCombat.map((z, i) => `<button type="button" data-zone="${z.id}"${zonesNeuves.has(z.id) ? ' class="neuve"' : ''} title="${z.noms.join(', ').replace(/"/g, '&quot;')} (touche ${i + 1})${zonesNeuves.has(z.id) ? ' — vient de changer' : ''}"><b><kbd>${i + 1}</kbd>${z.nom.replace(/</g, '&lt;')}${ou(z)}</b><small>${ligne(z)} — ${z.secteurs.length} quartier${z.secteurs.length > 1 ? 's' : ''}</small></button>`).join('');
      for (const b of barre.querySelectorAll('button')) b.setAttribute('aria-pressed', String((b.dataset.zone || '') === (zoneVue?.id || '')));
    };
    // La zone que l'on regardait, retrouvée dans une nouvelle liste : la même, sinon celle qui recouvre le plus ses quartiers.
    const retrouver = (secteursVus, id = null) => {
      const meme = id && zonesCombat.find((q) => q.id === id);
      if (meme) return meme;
      const z = zonesCombat.map((q) => ({ q, n: q.secteurs.filter((s) => secteursVus.includes(s)).length })).sort((a, b) => b.n - a.n)[0];
      return z && z.n ? z.q : null;
    };
    // nouvelles : la liste reçue ; rend les zones changées et, si elle a disparu, la zone que l'on regardait
    majZones = (nouvelles, publiees = []) => {
      const avant = new Map(zonesCombat.map((z) => [z.id, JSON.stringify(z)])), vue = zoneVue;
      zonesCombat = nouvelles || [];
      const changees = zonesCombat.filter((z) => avant.get(z.id) !== JSON.stringify(z) || publiees.includes(z.id));
      for (const id of [...zonesNeuves]) if (!zonesCombat.some((z) => z.id === id)) zonesNeuves.delete(id);
      const suite = vue ? retrouver(vue.secteurs, vue.id) : null;
      for (const z of changees) if (z !== suite) zonesNeuves.add(z.id);
      dessinerBarre();
      voirZone(suite, false);      // la carte ne bouge pas ; sans zone, plus aucun quartier n'est assombri
      return { changees, perdue: vue && !suite ? vue : null };
    };
    dessinerBarre();
    {
      barre.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) voirZone(zonesCombat.find((z) => z.id === b.dataset.zone)); });
      document.addEventListener('keydown', (e) => {
        if (e.defaultPrevented || deroule || e.ctrlKey || e.altKey || e.metaKey || e.repeat || !zonesCombat.length) return;
        const t = e.target;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
        const tour = [null, ...zonesCombat], i = tour.indexOf(zoneVue);
        let vers;
        if (e.key === 'ArrowRight') vers = tour[(i + 1) % tour.length];
        else if (e.key === 'ArrowLeft') vers = tour[(i - 1 + tour.length) % tour.length];
        else if (/^[0-9]$/.test(e.key) && Number(e.key) < tour.length) vers = tour[Number(e.key)];
        else return;
        e.preventDefault();
        voirZone(vers);
      });
      // la zone regardée avant le rechargement de la page : celle qui recouvre le plus les mêmes quartiers, sans bouger la carte
      try {
        const avant = JSON.parse(sessionStorage.getItem(cleZone) || 'null');
        if (Array.isArray(avant)) { const z = retrouver(avant); if (z) voirZone(z, false); }
      } catch { /* sans mémoire */ }
    }
  }
  const dernierDuConseiller = () => [...dernierFil].reverse().find((m) => presentable(m) && !(arbitre && m.de === 'mj' && voixTribune.commentateur));      // le dernier message qui se présente sur la carte

  $('messages').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-prop]');
    const li = e.target.closest('li[data-quand]');
    const msg = dernierFil.find((x) => x.quand === li?.dataset.quand);
    const bPlan = e.target.closest('button[data-plan]');      // les cartes de plan : voir sur la carte, adopter
    if (bPlan) { if (msg) { if (bPlan.dataset.plan === 'voir') voirPlan(bPlan.dataset.cle); else if (bPlan.dataset.plan === 'adopter') adopterPlan(msg, bPlan.closest('.carte-plan').dataset.planId, bPlan); } return; }
    const renvoi = e.target.closest('.phrase-geste, .renvoi');
    if (renvoi && msg) {
      if (msg !== messageAllume || gestesEffaces) allumer(msg, 'garder');
      const ns = (renvoi.dataset.gestes || renvoi.dataset.geste || '').split(',').map(Number), pts = [];
      for (const g of msg.gestes || []) if (ns.includes(g.n)) for (const r of [g.de, g.vers, g.sur, ...(g.secteurs || [])]) if (r) pts.push([r.x, r.y]);
      if (pts.length) { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), pres = !km && auChateau(pts), mg = pres ? Math.max(75, (Math.max(...xs) - Math.min(...xs)) * 0.22) : Math.max(350, (Math.max(...xs) - Math.min(...xs)) * 0.3); glisserVers(Math.min(...xs) - mg, Math.min(...ys) - mg, Math.max(...xs) + mg, Math.max(...ys) + mg, pres); }
      for (const n of ns) vifGeste(n, true);
      return;
    }
    if (!b && msg?.de === 'cavalier') { const l = msg.bulle?.vient_de; if (l?.x != null) { try { glisserVers(l.x - 300, l.y - 300, l.x + 300, l.y + 300); } catch { /* hors carte */ } } return; }      // d'où venait ce cavalier
    if (!b) { if (msg && (presentable(msg) || msg.surbrillance?.length)) allumer(msg, 'toujours'); return; }   // recliquer un ancien message rallume ce qu'il désignait
    const act = b.dataset.prop, bloc = b.closest('.proposition');
    geste(() => {
      const lot = (msg?.carte?.ajouter || []).filter((pr) => !sorts[pr.id]);
      if (act === 'tout-valider' || act === 'tout-supprimer') {
        // un seul geste pour l'annulation : « annuler » rétablit tout le lot d'un coup
        const avant = pileAnnuler.length;
        if (act === 'tout-valider') { for (const pr of lot) if (!valider(pr.id)) break; } else for (const pr of lot) supprimer(pr.id);
        if (pileAnnuler.length > avant + 1) { const n = pileAnnuler.length - avant; pileAnnuler.splice(avant + 1); pileAnnuler[avant].libelle = `${n} propositions ${act === 'tout-valider' ? 'validées' : 'supprimées'}`; }
      }
      else if (act === 'valider') valider(bloc.dataset.id);
      else if (act === 'supprimer') supprimer(bloc.dataset.id);
      else if (act === 'voir') { const pr = trouverProposition(bloc.dataset.id); if (pr) montrerProposition(pr); }
    });
  });
  $('messages').addEventListener('pointerover', (e) => {
    const li = e.target.closest('li.rallumable');
    const msg = li && dernierFil.find((x) => x.quand === li.dataset.quand);
    if (msg && msg !== messageAllume) allumer(msg, false);
    for (const el of document.querySelectorAll('#zone-carte .vif, #messages .vif')) el.classList.remove('vif');
    const ph = e.target.closest('.phrase-geste, .renvoi');
    if (ph && msg === messageAllume) for (const n of (ph.dataset.gestes || ph.dataset.geste || '').split(',')) vifGeste(n, true);
  });
  $('messages').addEventListener('pointerleave', () => {
    for (const el of document.querySelectorAll('#zone-carte .vif, #messages .vif')) el.classList.remove('vif');
    const d = dernierDuConseiller(); if (d && d !== messageAllume) allumer(d, false);
  });

  // Les paris de la tribune (outils/paris.mjs) : le commentateur et le spectateur parient l'un contre l'autre pour des
  // pièces. Chacun a sa bourse, mise ce qu'il veut, et la cote paie mieux le côté le moins probable.
  let parisVus = '', tranchesOuverts = true;
  const panneauParis = arbitre ? document.createElement('section') : null;
  const PIECE = '<svg class="piece" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#d9a521" stroke="#8a6208" stroke-width="1.4"/><circle cx="10" cy="10" r="6.3" fill="none" stroke="#8a6208" stroke-width=".8" stroke-dasharray="1.2 1.1"/><path d="M6.2 13.2c1.2-.2 1.9-1 2.1-2.2l-1.9-.6 2.2-.9c.3-1.6 1.5-2.7 3.3-2.9l-.7 1.2 1.9-.3-1 1.3 1.5.6-1.6.6c0 1.9-1.4 3.4-3.4 3.6z" fill="#8a6208"/></svg>';
  if (panneauParis) {
    panneauParis.id = 'paris'; panneauParis.hidden = true;
    ($('section-tour') || $('messages')).after(panneauParis);
    const poster = async (corps) => {
      try { parisVus = ''; dessinerParis(await envoyer(api('paris'), 'POST', corps), true); }
      catch (err) { const z = panneauParis.querySelector('.erreur-pari'); if (z) z.textContent = err.message; else $('etat-fil').textContent = err.message; }
    };
    panneauParis.addEventListener('toggle', (e) => { if (e.target.matches('details')) tranchesOuverts = e.target.open; }, true);
    panneauParis.addEventListener('change', (e) => {
      const z = e.target.closest('textarea[data-pari-justif]'); if (z) return poster({ id: z.dataset.pariJustif, justification: z.value.trim() });
      const m = e.target.closest('input[data-pari-mise]'); if (m && m.dataset.engagee === 'oui') return poster({ id: m.dataset.pariMise, mise: Number(m.value) });
    });
    panneauParis.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-pari]');
      if (b) { const m = panneauParis.querySelector('input[data-pari-mise="' + b.dataset.pari + '"]'); return poster({ id: b.dataset.pari, avis: b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.avis, mise: Number(m?.value) || undefined }); }
      const r = e.target.closest('button[data-pari-retirer]'); if (r) return poster({ id: r.dataset.pariRetirer, retirer: true });
    });
    panneauParis.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target.closest('form.mon-pari'); if (!f) return;
      poster({ nouveau: { enonce: f.elements.enonce.value.trim(), echeance_tour: f.elements.echeance.value.trim() === '' ? null : Number(f.elements.echeance.value), mise: Number(f.elements.mise.value), justification: f.elements.raison.value.trim() } });
    });
  }
  function dessinerParis(P, force = false) {
    if (!panneauParis || !P?.paris) return;
    const cle = JSON.stringify(P); if (cle === parisVus) return;
    // on ne redessine pas le panneau sous les doigts de quelqu'un qui écrit
    const a = document.activeElement;
    if (!force && parisVus && panneauParis.contains(a) && a.matches('textarea, input') && a.value !== a.defaultValue) return;
    parisVus = cle;
    panneauParis.hidden = false;
    const s = P.scores, tour = Number(P.tour) || 0, libre = s.spectateur.libre;
    const enCours = P.paris.filter((p) => p.etat === 'en cours'), finis = P.paris.filter((p) => p.etat !== 'en cours').reverse();
    const sg = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0');
    const fois = (r) => '×' + (Math.round(r * 100) / 100).toLocaleString('fr-FR');
    const cote = (p) => (p.chances ? `<span class="cote" title="Qui gagne sur le côté le moins probable touche davantage">Il lui donne <b>${esc(p.chances)} %</b> · ✓ rapporte ${fois(p.rapporte_oui)} · ✕ rapporte ${fois(p.rapporte_non)}</span>` : '');
    const espoir = (p) => (p.avis && p.mise ? `<small class="espoir">Vous jouez ${esc(p.mise)} ${PIECE} sur ${p.avis === 'oui' ? '✓' : '✕'} : ${sg(Math.max(1, Math.round(p.mise * (p.avis === 'oui' ? p.rapporte_oui : p.rapporte_non))))} si vous avez raison, ${sg(-p.mise)} sinon</small>` : '');
    const champMise = (p) => `<label class="mise">Mise <input type="number" min="1" max="${Math.max(1, libre + (p.mise || 0))}" step="1" value="${esc(p.mise || P.mise_defaut || 5)}" data-pari-mise="${esc(p.id)}" data-engagee="${p.avis ? 'oui' : 'non'}" aria-label="Votre mise, en pièces">${PIECE}</label>`;
    const justif = (p) => `<textarea class="justif" data-pari-justif="${esc(p.id)}" rows="1" maxlength="500" placeholder="Votre raison (au clavier ou au micro)">${esc(p.justification || '')}</textarea>`;
    const ligne = (p) => {
      const mien = p.auteur === 'spectateur';
      if (p.etat !== 'en cours') {
        return `<li class="fiche ${esc(p.etat)}"><span class="statut">${p.etat === 'gagne' ? '✓ Arrivé' : p.etat === 'perdu' ? '✕ Manqué' : 'Annulé'}</span><span class="gains">${p.etat === 'annule' ? 'mises rendues' : `<span class="${p.gain_spectateur > 0 ? 'bon' : p.gain_spectateur < 0 ? 'mauvais' : ''}">Vous ${p.avis ? sg(p.gain_spectateur) + ' ' + PIECE : ': pas de mise'}</span><span class="${p.gain_commentateur > 0 ? 'bon' : p.gain_commentateur < 0 ? 'mauvais' : ''}">Lui ${p.cote_commentateur ? sg(p.gain_commentateur) + ' ' + PIECE : ': pas de mise'}</span>`}</span>`
          + `<span class="enonce">${mien ? '<em>Votre pari — </em>' : ''}${esc(p.enonce)}</span>${p.pourquoi ? `<span class="pourquoi">Il disait${mien ? (p.cote_commentateur === 'oui' ? ' ✓' : ' ✕') : ''} : ${esc(p.pourquoi)}</span>` : ''}${p.justification ? `<span class="pourquoi">Vous disiez${p.avis ? (p.avis === 'oui' ? ' ✓' : ' ✕') : ''} : ${esc(p.justification)}</span>` : ''}<small>${esc(p.raison || '')}</small></li>`;
      }
      if (mien) {
        return `<li class="fiche en-cours mien"><span class="statut">Votre pari</span><span class="enonce">${esc(p.enonce)}</span>`
          + (p.cote_commentateur ? `<span class="pourquoi">Il parie ${p.cote_commentateur === 'oui' ? '✓ avec vous' : '✕ contre vous'} et mise ${esc(p.mise_commentateur)} ${PIECE}${p.pourquoi ? ' : ' + esc(p.pourquoi) : ''}</span>${cote(p)}` : '<span class="pourquoi">Le commentateur relèvera votre pari, et donnera la cote, à sa prochaine prise de parole.</span>')
          + `<small>posé au tour ${esc(p.pose_au_tour)} · échéance : ${p.echeance_tour == null ? 'à la fin de la partie' : 'fin du tour ' + esc(p.echeance_tour)}</small>${espoir(p)}<span class="avis">${champMise(p)}${p.cote_commentateur ? '' : `<button type="button" class="retirer" data-pari-retirer="${esc(p.id)}" title="Retirer ce pari">Retirer</button>`}</span>${justif(p)}</li>`;
      }
      return `<li class="fiche en-cours${p.avis ? ' avis-' + p.avis : ''}"><span class="statut">En cours</span><span class="enonce">${esc(p.enonce)}</span>${p.pourquoi ? `<span class="pourquoi">Parce que ${esc(p.pourquoi.replace(/^parce qu(e |')/i, '').replace(/^[A-ZÀ-Ý](?=[a-zà-ÿ' ])/, (c) => c.toLowerCase()))}</span>` : ''}<span class="pourquoi">Il mise ${esc(p.mise_commentateur)} ${PIECE}</span>${cote(p)}<small>posé au tour ${esc(p.pose_au_tour)} · échéance : ${p.echeance_tour == null ? 'à la fin de la partie' : 'fin du tour ' + esc(p.echeance_tour)}</small>${espoir(p)}`
        + `<span class="avis" role="group" aria-label="Votre avis et votre mise">${champMise(p)}<button type="button" class="oui" data-pari="${esc(p.id)}" data-avis="oui" aria-pressed="${p.avis === 'oui'}" title="D'accord : cela arrivera">✓</button><button type="button" class="non" data-pari="${esc(p.id)}" data-avis="non" aria-pressed="${p.avis === 'non'}" title="Non : cela n'arrivera pas">✕</button></span>${justif(p)}</li>`;
    };
    const tete = s.commentateur.pieces === s.spectateur.pieces ? '' : s.commentateur.pieces > s.spectateur.pieces ? 'lui' : 'vous';
    const bourse = (b, nom, mene) => `<div class="${mene ? 'tete' : ''}${b.pieces <= 0 ? ' ruine' : ''}"><b>${PIECE}${b.pieces}</b><span>${nom}${b.engage ? ` · ${b.engage} en jeu` : ''}${b.pieces <= 0 ? ' · ruiné' : ''}</span></div>`;
    const miens = enCours.filter((p) => p.auteur === 'spectateur').length;
    panneauParis.innerHTML = `<h2>Les paris <span class="compteur">bourse de départ : ${esc(s.depart)}</span></h2><div class="points">${bourse(s.commentateur, 'Le commentateur', tete === 'lui')}${bourse(s.spectateur, 'Vous', tete === 'vous')}</div><p class="compte">${s.tranches} pari${s.tranches > 1 ? 's' : ''} tranché${s.tranches > 1 ? 's' : ''}, ${enCours.length} en cours · il vous reste ${libre} pièce${libre > 1 ? 's' : ''} à miser</p>`
      + (enCours.length ? `<ul>${enCours.map(ligne).join('')}</ul>` : '<p class="vide">Aucun pari en cours : le commentateur en pose à sa prochaine prise de parole. Rien ne vous empêche de poser le vôtre.</p>')
      + (miens >= (P.max_spectateur || 3) ? `<p class="vide">Vous avez ${miens} paris à vous en cours : c'est le plafond.</p>` : libre < 1 ? '<p class="vide">Votre bourse est engagée tout entière : attendez qu\'un pari soit tranché.</p>'
        : `<form class="mon-pari"><h3>Votre pari</h3><textarea name="enonce" rows="2" maxlength="240" required placeholder="Un fait précis : « Vhagar est abattu avant la fin du tour 12 », ou sur l'issue : « La défense gagne »"></textarea><div class="ligne"><label title="Laissez vide pour un pari sur l'issue : il sera tranché à la fin de la partie">Tranché fin du tour <input type="number" name="echeance" min="${tour}" placeholder="fin"> <small>(vide : à la fin de la partie)</small></label><label class="mise">Mise <input type="number" name="mise" min="1" max="${libre}" value="${Math.min(libre, P.mise_defaut || 5)}">${PIECE}</label></div><textarea name="raison" rows="1" maxlength="500" placeholder="Votre raison (facultatif)"></textarea><p class="erreur-pari" aria-live="polite"></p><button type="submit" class="principal">Parier</button></form>`)
      + (finis.length ? `<details${tranchesOuverts ? ' open' : ''}><summary>${finis.length} pari${finis.length > 1 ? 's' : ''} tranché${finis.length > 1 ? 's' : ''}</summary><ul>${finis.map(ligne).join('')}</ul></details>` : '');
  }
  // Le score en direct (outils/score-direct.mjs) : au menu de droite de la tribune, au-dessus des paris.
  let scoreVu = '';
  async function majScore() {      // la tribune et la page d'un joueur (le serveur ne donne à un joueur que les signaux de son camp)
    let S; try { S = await lire(api('score')); } catch { return; }
    const cle = JSON.stringify(S); if (cle === scoreVu) return; scoreVu = cle;
    let s = $('score');
    if (!s) { s = document.createElement('section'); s.id = 'score'; $('section-tour').after(s); }
    s.hidden = !!S.erreur; if (S.erreur) return;
    const sg = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0');
    const H = S.historique || [], dernier = H.at(-1), avant = H.at(-2);
    const delta = dernier && avant ? dernier.total - avant.total : null;
    const grade = S.total >= 45 ? 'triomphe' : S.total >= 35 ? 'victoire' : S.total >= 25 ? 'amere' : 'echec';
    const issue = { triomphe: 'Triomphe des Noirs', victoire: 'Victoire des Noirs', amere: 'Victoire amère des Noirs', echec: 'La défense tient' }[grade];
    const palier = S.total >= 35 ? 45 : S.total >= 25 ? 35 : 25;
    const prochain = S.total >= 45 ? '' : `encore ${palier - S.total} point${palier - S.total > 1 ? 's' : ''} pour « ${S.total >= 35 ? 'triomphe' : S.total >= 25 ? 'victoire' : 'victoire amère'} »`;
    const part = Math.max(0, Math.min(100, (S.total + 10) / 60 * 100));      // la jauge va de −10 à +50
    s.className = grade;
    s.innerHTML = `<h2>Le score <span class="compteur">en direct</span></h2>`
      + `<div class="total"><b>${sg(S.total)}</b><span><strong>${issue}</strong>${delta == null ? '' : `<em class="${delta > 0 ? 'hausse' : delta < 0 ? 'baisse' : ''}">${sg(delta)} au tour ${esc(dernier.tour)}</em>`}</span></div>`
      + `<div class="jauge" title="Seuils : 25 victoire amère, 35 victoire, 45 triomphe"><span style="width:${part}%"></span><i style="left:${35 / 60 * 100}%">25</i><i style="left:${45 / 60 * 100}%">35</i><i style="left:${55 / 60 * 100}%">45</i></div>`
      + `<p class="note">Points de l'attaquant (les Noirs)${prochain ? ' · ' + prochain : ''}</p>`
      + (S.lignes.length ? `<ul>${S.lignes.map((l) => `<li class="${l.points > 0 ? 'plus' : 'moins'}"><b>${sg(l.points)}</b><span>${esc(l.quoi)}</span></li>`).join('')}</ul>` : '<p class="vide">Rien n\'est encore marqué.</p>')
      + (H.length > 1 ? `<p class="fil-tours">${H.slice(-10).map((t) => `<span title="Tour ${esc(t.tour)}">T${esc(t.tour)} <b>${sg(t.total)}</b></span>`).join('')}</p>` : '')
      + ['noirs', 'verts'].filter((c) => S.signaux?.[c]?.length).map((c) => `<p class="signal-donne${S.signaux[c].includes(S.tour) ? ' ce-tour' : ''}" title="Le signal convenu : il fait partir, le tour même, les ordres du camp qui l'attendaient">📯 Signal des ${c === 'noirs' ? 'Noirs' : 'Verts'} donné ${S.signaux[c].includes(S.tour) ? '<b>ce tour</b> · ' : ''}tour${S.signaux[c].length > 1 ? 's' : ''} ${esc(S.signaux[c].join(', '))}</p>`).join('')
      + `<p class="note" title="${esc(S.hors_compte || '')}">Compte provisoire : l'arbitre ajoute quelques faits à la fin.</p>`;
  }
  async function majParis() { if (panneauParis) { try { dessinerParis(await lire(api('paris'))); } catch { /* la tribune se passe des paris */ } } }
  async function majFil() {
    majScore(); majParis();
    const f = await lire(api('chat'));
    if (arbitre) majModeTribune(f.mode_tribune, f.voix_tribune, f.souffleur, f.lanceur_actif);
    $('fil-camp').textContent = arbitre ? '· la tribune' : `· camp des ${f.camp}`;
    $('question').hidden = false;
    conseillerOffert = !!f.conseiller;
    majVoix(f.parole);
    choix.hidden = !conseillerOffert;
    barreModes.hidden = !conseillerOffert || lectureSeule();
    if (!conseillerOffert) destinataire = 'mj';
    majDestinataire();
    if (conseillerOffert && (modeConseil !== f.mode || !Object.keys(modesOfferts).length)) { modesOfferts = f.modes || {}; modeConseil = f.mode; dessinerModes(); }
      const quoi = f.occupe_a === 'commentaire' ? (f.voix_occupees?.length > 1 ? 'La tribune prépare sa parole (' + f.voix_occupees.map((v) => ({ analyste: "l'analyste", coach: 'le coach des joueurs', coach_mj: 'le coach du MJ', commentateur: 'le commentateur' }[v] || v)).join(', ') + ')' : { analyste: 'L’analyste est en train de réfléchir', coach: 'Le coach relit les ordres et les lettres', coach_mj: 'Le coach du MJ examine ses arbitrages', commentateur: 'Le commentateur réfléchit' }[f.voix_occupee] || 'La tribune prépare sa parole') : { mj: "L'arbitre résout le tour", ia: "L'IA adverse joue", question: "L'arbitre répond à une question", conseil: 'Le chef des armées réfléchit', parole: 'On vous a entendu, la réponse vient' }[f.occupe_a] || "L'arbitre est occupé";
    $('etat-fil').textContent = f.mj_occupe ? `${quoi}…` + (arbitre || f.occupe_a === 'conseil' || f.occupe_a === 'parole' ? '' : destinataire === 'mj' ? ' votre question à l\'arbitre attendra son tour.' : ' votre chef des armées vous répond quand même.')
      : f.lanceur_actif ? '' : arbitre ? 'Partie en pause : la tribune vous répond quand même.' : 'Lancement automatique coupé (lanceur.json) : la demande est notée dans le fil, la réponse viendra quand on le lancera.';
    const bullesMJ = false, modeBullesChange = bullesMJ !== dernierModeBullesMJ;
    if (f.messages.length === nbMessages && !modeBullesChange) return;
    // Ce qui vient d'arriver et se joue sur la carte, dans l'ordre : les dépêches de l'arbitre (zone par zone), son
    // compte rendu s'il n'a pas envoyé de dépêches ce tour-là, et le dernier message du chef des armées.
    const dejaLa = new Set(dernierFil.map((m) => m.quand)), premiere = nbMessages < 0;
    const nouveauxProblemes = premiere || PHOTO ? [] : f.messages.filter((m) => m.technique && !dejaLa.has(m.quand));
    if (nouveauxProblemes.length) notifierProblemeTechnique();
    const aDepeches = (t) => f.messages.some((m) => m.depeche && m.tour === t);
    const seJoue = (m) => presentable(m) && !(m.compte_rendu && aDepeches(m.tour)) && !(arbitre && m.de === 'mj');      // la vue arbitre ne joue jamais les bulles du MJ sur la carte (le fil les garde)
    let nouveaux = premiere || PHOTO ? [] : f.messages.filter((m) => !dejaLa.has(m.quand) && seJoue(m));
    if (modeBullesChange && bullesMJ && !premiere) {
      const mjs = f.messages.filter((m) => deLArbitre(m) && seJoue(m));
      let vu = null; try { vu = localStorage.getItem(cleVu()); } catch { /* stockage refusé */ }
      nouveaux = vu ? mjs.filter((m) => m.quand > vu) : mjs.filter((m) => m.tour === mjs.at(-1)?.tour);
    }
    const chefs = nouveaux.filter((m) => m.de === 'conseiller');
    const lettresChef = chefs.some((m) => m.partis?.tour === m.tour || m.messages?.length);
    if (arbitre && !premiere && nouveaux.length) notifierChef({ bulles: true, lettres: lettresChef });
    else if (chefs.length) notifierChef({ bulles: true, lettres: lettresChef });
    nouveaux = nouveaux.filter((m) => m.de !== 'conseiller' || m === chefs.at(-1));
    // l'arbitre : ce que ce poste n'a pas encore vu se joue une fois (la page se recharge au changement de tour)
    if (premiere) {
      const mjs = f.messages.filter((m) => deLArbitre(m) && seJoue(m));
      let vu = null; try { vu = localStorage.getItem(cleVu()); } catch { /* stockage refusé */ }
      if (mjs.length) nouveaux = vu ? mjs.filter((m) => m.quand > vu) : mjs.filter((m) => m.tour === mjs.at(-1).tour);
    }
    if (PHOTO) nouveaux = [];      // en photo, aucun compte rendu ne se déroule sur la carte
    nbMessages = f.messages.length;
    dernierModeBullesMJ = bullesMJ;
    dernierFil = f.messages;
    sorts = { ...(f.sorts || {}), ...sorts };
    inscrireOrdresDuChef();
    dessinerFil();
    hypo?.rafraichir(); repCmd?.rafraichir();
    $('messages').scrollTop = $('messages').scrollHeight;
    if (premiere && nouveaux.length && !PHOTO) {      // au rechargement, le fil s'ouvre sur le premier message non lu
      const li = [...$('messages').querySelectorAll('li[data-quand]')].find((x) => x.dataset.quand === nouveaux[0].quand);
      if (li) $('messages').scrollTop = Math.max(0, li.offsetTop - $('messages').offsetTop - 6);
    }
    const dernier = dernierDuConseiller();
    if (nouveaux.length) {
      if (deroule) fileDeroules.push(...nouveaux);      // on n'interrompt pas un déroulé : la suite attend son tour
      else { const [un, ...reste] = nouveaux; fileDeroules.push(...reste); allumer(un, undefined); }
    } else if (dernier && !deroule) allumer(dernier, 'garder');   // le dernier message reste sur la carte, tant qu'un autre ne le remplace pas
    majCarte();
  }
  // Montrer en parlant : « 👉 Montrer », puis un clic sur la carte (ou Alt+clic à tout moment) insère dans le
  // message le nom de ce qu'on désigne — pion, observation, repère, secteur — et le chef en reçoit l'identifiant.
  let montres = [], modeMontrer = false;
  const boutonMontrer = Object.assign(document.createElement('button'), { type: 'button', id: 'montrer', textContent: '👉 Montrer sur la carte', title: 'Puis cliquez un pion, une porte, un quartier : son nom entre dans votre message (Alt+clic fait de même à tout moment)' });
  $('texte-question').after(boutonMontrer);
  const basculerMontrer = (oui) => { modeMontrer = oui; boutonMontrer.setAttribute('aria-pressed', oui); boutonMontrer.textContent = oui ? '👉 Cliquez sur la carte… (Échap)' : '👉 Montrer sur la carte'; $('zone-carte').classList.toggle('montrer', oui); };
  boutonMontrer.addEventListener('click', () => basculerMontrer(!modeMontrer));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modeMontrer) basculerMontrer(false); });
  function montrerRef(ref) {
    if (!ref) return;
    rouvrir('fil');
  montres.push(ref);
  const z = $('texte-question'), i = z.selectionStart ?? z.value.length, mot = `« ${ref.nom} »`;
  z.value = z.value.slice(0, i) + (i && !/\s$/.test(z.value.slice(0, i)) ? ' ' : '') + mot + ' ' + z.value.slice(z.selectionEnd ?? i);
  destinataire = 'conseiller'; majDestinataire();
  z.focus();
  // un rond bref à l'endroit montré
  const m = carte.marque(carte.gDessus, ref.x, ref.y); m.el.setAttribute('class', 'montre-ici'); m.el.innerHTML = '<circle r="20"/>'; setTimeout(() => carte.retirerMarque(m), 1600);
  }
  function designerA(x, y) {
    const seuil = 24 / carte.vue.k, d = (o) => Math.hypot(o.x - x, o.y - y);
    const pres = (liste) => liste.filter((o) => o.x != null && d(o) < seuil).sort((a, b) => d(a) - d(b))[0];
    const f = pres([...forces.values()].filter((o) => !o.a_bord_de)), o = !f && pres([...observations.values()]);
    if (f) return { genre: 'unite', id: f.id, nom: f.nom, x: f.x, y: f.y };
    if (o) return { genre: 'observation', id: o.id, nom: o.titre, x: o.x, y: o.y };
    const r = pres(reperes);
    if (r) return { genre: 'repere', id: r.nom, nom: r.nom, x: r.x, y: r.y };
    const s = rattacher(x, y).secteur;
    return s ? { genre: 'secteur', id: s.id, nom: s.nom, x, y } : null;
  }
  $('zone-carte').addEventListener('pointerdown', (e) => {
    if (!(modeMontrer || e.altKey) || e.button !== 0 || !conseillerOffert || lectureSeule() || !e.target.closest('#carte')) return;
    e.stopPropagation(); e.preventDefault();
    const r = $('carte').getBoundingClientRect(), ref = designerA(...carte.versMonde(e.clientX - r.left, e.clientY - r.top));
    basculerMontrer(false);
    montrerRef(ref);
  }, true);
  $('question').addEventListener('submit', async (e) => {
    e.preventDefault();
    const texte = $('texte-question').value.trim();
    if (!texte) return;
    $('question').querySelector('button').disabled = true;
    try {
      const versTribune = arbitre && $('choix-tribune') ? $('choix-tribune').value : '';
      if (versTribune.startsWith('souffleur:')) await envoyer(api('souffleur'), 'POST', { action: 'message', vers: versTribune.slice('souffleur:'.length), texte });
      else await envoyer(api('chat'), 'POST', { texte, zone: zoneCourante(), a: arbitre && $('choix-tribune') ? versTribune : destinataire === 'parole' ? 'parole' : conseillerOffert ? destinataire : 'mj', vers: $('choix-interlocuteur').value, montre: montres.filter((r) => texte.includes(`« ${r.nom} »`)).map((r) => ({ genre: r.genre, id: r.id })) });
      montres = []; $('texte-question').value = ''; if (destinataire !== 'parole') destinataire = 'conseiller'; await majFil();
    }
    catch (err) { $('etat-fil').textContent = err.message; }
    $('question').querySelector('button').disabled = false;
  });
  $('texte-question').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('question').requestSubmit(); });
  // ------------------------------------------------------------ les deux panneaux se replient
  // Chacun a sa languette sur le bord de la carte (flèche, et une pastille quand il est replié : messages arrivés
  // pour le fil, compteur d'ordres pour le panneau). L'état est gardé par le navigateur, par siège.
  const cleReplis = 'wargame-port-real:replis:' + (siege || 'arbitre');
  const replis = (() => { try { return JSON.parse(localStorage.getItem(cleReplis)) || {}; } catch { return {}; } })();
  const etroit = () => matchMedia('(max-width: 1100px)').matches;
  const languettes = {};
  let nonLus = 0, vusFil = -1;
  // le panneau de droite n'avait pas de barre de titre : sur écran étroit, c'est elle qui reste quand il est replié
  const tetePanneau = document.createElement('div');
  tetePanneau.className = 'tete-panneau';
  tetePanneau.innerHTML = '<h2>Ordres <small id="pastille-titre-panneau"></small></h2><button type="button" id="replier-panneau" aria-expanded="true" title="Replier le panneau des ordres">›</button>';
  $('panneau').prepend(tetePanneau);
  for (const [cote, titre, raccourci] of [['fil', 'le fil', '['], ['panneau', 'le panneau des ordres', ']']]) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'languette languette-' + cote });
    b.innerHTML = '<span class="fleche" aria-hidden="true"></span><span class="pastille" hidden></span>';
    b.dataset.titre = titre; b.dataset.raccourci = raccourci;
    $('zone-carte').append(b);
    b.addEventListener('click', () => replier(cote));
    languettes[cote] = b;
  }
  function majLanguettes() {
    for (const [cote, b] of Object.entries(languettes)) {
      const replie = !!replis[cote], versGauche = (cote === 'fil') !== replie;      // la flèche dit où ira le panneau
      b.querySelector('.fleche').textContent = versGauche ? '‹' : '›';
      b.setAttribute('aria-expanded', String(!replie));
      b.title = `${replie ? 'Rouvrir' : 'Replier'} ${b.dataset.titre} (touche ${b.dataset.raccourci})`;
      b.setAttribute('aria-label', b.title);
      const pastille = b.querySelector('.pastille');
      const texte = cote === 'fil' && replie && nonLus ? String(nonLus) : '';
      pastille.hidden = !texte; pastille.textContent = texte;
      b.classList.toggle('attention', cote === 'fil' && replie && nonLus > 0);
    }
    $('replier-fil').textContent = replis.fil ? '›' : '‹';
    $('replier-fil').setAttribute('aria-expanded', String(!replis.fil));
    $('replier-fil').title = replis.fil ? 'Déplier le fil' : 'Replier le fil';
    $('replier-panneau').textContent = replis.panneau ? '‹' : '›';
    $('replier-panneau').setAttribute('aria-expanded', String(!replis.panneau));
    $('pastille-titre-panneau').textContent = '';
  }
  function replier(cote, valeur = !replis[cote]) {
    if (!!replis[cote] === !!valeur) return;
    replis[cote] = !!valeur;
    try { localStorage.setItem(cleReplis, JSON.stringify(replis)); } catch { /* navigation privée */ }
    $('table').classList.toggle(cote + '-replie', replis[cote]);
    if (cote === 'fil' && !replis.fil) { nonLus = 0; $('messages').scrollTop = $('messages').scrollHeight; }
    majLanguettes();
  }
  for (const cote of ['fil', 'panneau']) $('table').classList.toggle(cote + '-replie', !!replis[cote]);
  $('replier-fil').addEventListener('click', () => replier('fil'));
  $('replier-panneau').addEventListener('click', () => replier('panneau'));
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === '[') replier('fil'); else if (e.key === ']') replier('panneau');
  });
  // ce qui demande attention pendant qu'un panneau est replié
  new MutationObserver(majLanguettes).observe($('compteur'), { childList: true, characterData: true, subtree: true });
  new MutationObserver(() => {
    const n = $('messages').querySelectorAll('li:not(.de-moi):not(.vide)').length;
    if (vusFil >= 0 && n > vusFil && replis.fil) nonLus += n - vusFil;
    vusFil = n;
    majLanguettes();
  }).observe($('messages'), { childList: true });
  majLanguettes();
  // un geste qui a besoin d'un panneau le rouvre (sur grand écran) : choisir un pion ou désigner un lieu rouvre
  // les ordres ; montrer un endroit au chef des armées rouvre le fil
  function rouvrir(cote) { try { if (replis[cote] && !etroit()) replier(cote, false); } catch { /* appelé avant la mise en place des languettes */ } }

  // les gestes du chef des armées : une case pour les masquer, un bouton pour les effacer
  const caseGestes = document.createElement('label');
  caseGestes.innerHTML = '<input type="checkbox" data-calque="gestes" checked> Paroles';
  $('outils-carte').querySelector('.calques')?.append(caseGestes);
  const effacerGestes = Object.assign(document.createElement('button'), { type: 'button', id: 'effacer-gestes', textContent: 'Effacer', title: 'Efface de la carte ce que le chef des armées dit et montre ; un clic sur son message, dans le fil, le rappelle' });
  $('outils-carte').querySelector('.calques')?.append(effacerGestes);
  effacerGestes.addEventListener('click', () => { gestesEffaces = true; eteindre(); });

  // une case de plus dans la barre de la carte : masquer ou montrer les propositions du conseiller
  const caseConseils = document.createElement('label');
  caseConseils.innerHTML = '<input type="checkbox" data-calque="conseils" checked> Conseils';
  $('outils-carte').querySelector('.calques')?.append(caseConseils);

  if (hypo) $('outils-carte').querySelector('.calques')?.append(hypo.caseCalque());
  // le film du tour (page/film.js) : ce qui a bougé depuis le tour d'avant, rejoué avec les vrais pions
  // En tribune, pas de photo par camp sur le serveur : au changement de tour (changerDeTour) la page garde les forces
  // d'avant, places, effectifs et états ; après un rechargement il ne reste que les places (etat.avant), donc sans pertes.
  let photoTribune = null;
  const photoDeLaTribune = async () => {
    const av = photoTribune?.tour === partie.tour - 1 ? photoTribune
      : etat.avant?.tour === partie.tour - 1 ? { tour: etat.avant.tour, forces: Object.entries(etat.avant.forces || {}).map(([id, q]) => ({ id, x: q[0], y: q[1] })), observations: [] } : null;
    return { tour: partie.tour, avant: av, engages: (etat.forces || []).filter((f) => f.engage && f.x != null && !f.a_bord_de).map((f) => ({ x: f.x, y: f.y, genre: f.engage, mien: true })) };
  };
  const film = creerFilmPage({ carte, lire, api, esc, etat: () => etat, pions, marquesObs, siege: siege || 'arbitre', avis, tracer: (f, A, B) => reseau.tracer(f, A, B)?.points, photo: arbitre ? photoDeLaTribune : null });
  if (film) $('outils-carte').querySelector('.calques')?.append(film.bouton());

  // ------------------------------------------------------------ légende
  const legende = document.createElement('details');
  legende.id = 'legende';
  const verbesVus = new Map();
  for (const liste of Object.values(verbesDePhase)) for (const v of liste) if (!verbesVus.has(v.id)) verbesVus.set(v.id, v);
  legende.innerHTML = `<summary>Légende</summary><div class="legende-contenu">
    <h4>Les traits</h4>
    <ul class="traits">
      <li><svg width="54" height="10"><line x1="2" y1="5" x2="52" y2="5" class="trace-ordre"/></svg> ordre retenu (trait plein)</li>
      <li><svg width="54" height="10"><line x1="2" y1="5" x2="52" y2="5" class="trace-ordre propose"/></svg> proposition du chef des armées, pas encore inscrite (pointillé pâle)</li>
      <li><svg width="54" height="10"><line x1="2" y1="5" x2="52" y2="5" class="trace-ordre ancien"/></svg> ordre des tours passés, encore en cours</li>
      <li><svg width="54" height="10"><line x1="5" y1="5" x2="52" y2="5" class="venue fond"/><line x1="5" y1="5" x2="52" y2="5" class="venue"/></svg> déplacement du tour d'avant : d'où vient le pion (de la couleur de sa bataille ; en rose : une troupe adverse observée)</li>
      ${Object.entries(cfg.fleches || {}).map(([id, f]) => `<li><svg width="54" height="10"><line x1="2" y1="5" x2="52" y2="5" class="trace-ordre f-${id}"/></svg> <b>${esc(f.nom)}</b> — ${esc(f.sens)}</li>`).join('')}
    </ul>
    <h4>Les icônes des ordres (${esc(phase.nom)})</h4>
    <ul class="icones">${[...verbesVus.values()].map((v) => `<li><span class="emoji-verbe">${esc(v.emoji || '')}</span> ${esc(v.libelle)}</li>`).join('')}</ul>
    <h4>Sur la carte</h4>
    <ul class="icones"><li>👑 la place du chef</li><li>🐎 🛶 🐉 un messager en route</li><li>📍 un lieu dont parle le chef des armées</li><li>⚔ un ordre inscrit par le chef des armées</li>${Object.entries(cfg.equipements || {}).map(([n, e]) => `<li>${esc(e.emoji)} ${esc(n)}</li>`).join('')}</ul></div>`;
  $('zone-carte').appendChild(legende);

  // ------------------------------------------------------------ départ
  majListes();
  majRedaction();
  majFeuille();
  majFil().catch(() => {});
  cadre(km ? 'tout' : 'forces');
  requestAnimationFrame(() => { $('chargement').hidden = true; });

  // Le tour a-t-il changé ? L'IA ou le MJ travaillent-ils ? On regarde de temps en temps.
  const signature = (e) => JSON.stringify([e.partie.tour, e.partie.phase, e.partie.mode, arbitre ? e.tour_etat.rendues : !!e.tour_etat.rendues[siege], !!e.tour_etat.auto]);
  // ---- L'état change en cours de tour (l'arbitre publie une zone de combat, puis une autre) : on l'applique sur
  // place, sans recharger la page. Sont repris sur place : les pions et leurs détachements, les observations, les
  // feux, les messagers, les zones de combat, les batailles, le chef, les atouts, les ordres en cours. La carte ne
  // bouge pas ; la zone affichée, l'unité choisie, l'ordre en rédaction, la feuille, le fil et son déroulé restent.
  // Tout le reste (tour, phase, mode, sièges, fin de partie, lieux cachés du château…) recharge la page, comme avant, et
  // de même toute erreur pendant la mise à jour.
  const SUR_PLACE = ['forces', 'observations', 'feux', 'messagers', 'zones', 'batailles', 'chef', 'atouts', 'ordres_en_cours', 'ordres_allies', 'cavaliers', 'correspondances_commandants', 'vivres'];
  const empreinte = (e) => JSON.stringify(SUR_PLACE.map((k) => e[k] ?? null));
  const structure = (e) => JSON.stringify([e.partie.id, e.echelle?.id, e.sieges, e.camp, e.limite_ordres, (e.batailles || []).length > 0, e.tour_etat?.etape === 'finie', e.plan ?? null]);
  const structureChateau = (ch) => JSON.stringify(ch?.cache ?? null);
  const vivantChateau = (ch) => JSON.stringify([ch?.troupes ?? null, ch?.lieux ?? null]);      // ce qui se met à jour sur place
  const structureVue = structure(brut), chateauVu = structureChateau(dChateau);
  const suitChateau = !km && !planEssai && !!dChateau?.plan?.monde;
  // Les avis : ce qui vient de changer sous les yeux du joueur, en haut de la carte. Ils s'effacent seuls.
  const elAvis = Object.assign(document.createElement('div'), { id: 'avis-etat' });
  elAvis.setAttribute('role', 'status');
  $('zone-carte').appendChild(elAvis);
  elAvis.addEventListener('click', (e) => { if (e.target.closest('button')) e.target.closest('p').remove(); });
  function avis(texte, grave = false) {
    const p = document.createElement('p');
    if (grave) p.className = 'grave';
    p.textContent = texte;
    p.insertAdjacentHTML('beforeend', '<button type="button" aria-label="Fermer cet avis">×</button>');
    elAvis.appendChild(p);
    while (elAvis.children.length > 4) elAvis.firstChild.remove();
    setTimeout(() => p.remove(), grave ? 60000 : 15000);
  }
  function appliquerEtat(e, ch) {
    const avant = brut, neuf = structuredClone(e);
    if (e.partie?.ciel) poserCiel(e.partie.ciel);
    if (e.partie) poserMeteo(e.partie.meteo);
    const parId = (liste) => new Map((liste || []).map((x) => [x.id, JSON.stringify(x)]));
    const change = (cle) => JSON.stringify(avant[cle] ?? null) !== JSON.stringify(e[cle] ?? null);
    const troupesChangees = !!ch && vivantChateau(dChateau) !== vivantChateau(ch);      // les détachements, ou l'état d'un lieu (porte, note)
    // ce qui a changé, pion par pion : il clignotera
    const fA = parId(avant.forces), oA = parId(avant.observations), tA = parId(dChateau?.troupes), touches = new Set();
    for (const f of e.forces) if (fA.get(f.id) !== JSON.stringify(f)) touches.add(f.id);
    for (const o of e.observations) if (oA.get(o.id) !== JSON.stringify(o)) touches.add(o.id);
    if (troupesChangees) for (const t of ch.troupes || []) if (tA.get(t.id) !== JSON.stringify(t)) touches.add(t.id);
    const nomsAvant = new Map(avant.forces.map((f) => [f.id, f.nom]));
    const partis = avant.forces.filter((f) => !e.forces.some((x) => x.id === f.id)).length + avant.observations.filter((o) => !e.observations.some((x) => x.id === o.id)).length;
    const choisie = forces.get(cours.unite), placeAvant = new Map([...forces.values()].map((f) => [f.id, [f.x, f.y, f.a_bord_de || '']]));
    const cleModif = cours.modif != null ? ordres[cours.modif]?.cle : null;
    const pionsRefaits = change('forces') || change('observations') || change('batailles') || change('chef') || change('cavaliers') || troupesChangees;      // cavaliers : la pastille des cavaliers libres, sur le pion du chef

    // ---- l'état entre dans la page
    for (const k of SUR_PLACE) etat[k] = e[k];
    brut = neuf;
    if (troupesChangees) { dChateau.troupes = ch.troupes; dChateau.lieux = ch.lieux; }
    chef = etat.chef || null;
    if (pionsRefaits) {
      // ce qu'on avait posé sur un pion après coup (désigné par un message du chef des armées, allumé…) lui est rendu
      const ajouts = new Map();
      for (const [genre, carteM] of [['f', pions], ['o', marquesObs]]) for (const [id, m] of carteM) {
        const base = new Set((m.classeBase || '').split(' ')), plus = [...m.el.classList].filter((c) => !base.has(c) && c !== 'choisi' && c !== 'sans-ordre' && c !== 'vient-de-changer');
        if (plus.length) ajouts.set(genre + id, plus);
      }
      preparerBatailles(); preparerEtat();
      poserPions(); poserObservations();
      if (venuesARefaire) { memoireVenues = calculerVenues(); venuesARefaire = false; }
      poserVenues(); poserPostes(); majPostes.push(tracerFils);
      if (troupesChangees) planChateau?.majTenue?.(dChateau);
      majEnclos();
      for (const maj of majPostes) maj(!!presChateau);
      peindrePuissance();
      poserChef();
      for (const [genre, carteM] of [['f', pions], ['o', marquesObs]]) for (const [id, m] of carteM) {
        for (const c of ajouts.get(genre + id) || []) m.el.classList.add(c);
        if (touches.has(id)) { m.el.classList.add('vient-de-changer'); setTimeout(() => m.el.classList.remove('vient-de-changer'), 4000); }
        m.nomVisible(carte.vue.k);
      }
    }
    if (change('feux') && !km) { feuxPoses?.retirer(); feuxPoses = poserFeux({ carte, svg, feux: etat.feux, secteurs, brancherBulle }); }
    if (change('messagers') || change('cavaliers')) { poserMessagers(); dessinerTrajetsMessagers(); rapCav?.rafraichir(() => dernierFil); }
    else if (change('messages_scelles')) { dessinerTrajetsMessagers(); rapCav?.rafraichir(() => dernierFil); }
    if (change('signal')) boutonSignal?.maj(etat.signal);
    if (change('bataille_en_cours')) batRoyaume?.rafraichir(etat.bataille_en_cours);
    if (change('atouts') || pionsRefaits) poserAtouts();
    if (change('vivres')) majVivres();
    if (pionsRefaits || change('cavaliers') || change('chef')) { poserSuite(); dessinerTrajetsMessagers(); }      // commandants et cavaliers suivent leurs troupes sans rechargement
    carte.ecarter();

    // ---- l'ordre en rédaction et la feuille : rien n'est effacé en silence
    const bouge = (id) => { const a = placeAvant.get(id), f = forces.get(id); return !!a && !!f && (a[2] !== (f.a_bord_de || '') || (a[0] != null && f.x != null && Math.hypot(a[0] - f.x, a[1] - f.y) > (km ? 1 : 15))); };
    if (!lectureSeule()) {
      const perdus = ordres.filter((o) => !gardeOrdre(o));
      if (perdus.length) {
        ordres = ordres.filter(gardeOrdre);
        for (const p of pileAnnuler) p.ordres = p.ordres.filter(gardeOrdre);
        const noms = [...new Set(perdus.map((o) => nomsAvant.get(o.reorganisation?.troupe || o.unite) || o.unite))].join(', ');
        avis(`${perdus.length > 1 ? perdus.length + ' ordres retirés' : 'Un ordre retiré'} de votre feuille : ${noms} — la troupe n'est plus à vos ordres sur la carte.`, true);
      }
      if (cours.modif != null) { const i = ordres.findIndex((o) => o.cle === cleModif); cours.modif = i >= 0 ? i : null; }
      for (const o of ordres) if (o.axe && o.lieu && bouge(o.unite)) o.axe = calculerAxe(o.unite, [o.lieu.x, o.lieu.y]);
      if (choisie) {
        const f = forces.get(choisie.id);
        if (!f || !f.a_moi) {
          cours.unite = null; cours.axe = null; cours.bataille = null;
          avis(`« ${choisie.nom} », que vous étiez en train d'ordonner, n'est plus à vos ordres sur la carte. Le reste de l'ordre (lieu, but) est gardé : choisissez une autre troupe.`, true);
        } else if (bouge(f.id)) {
          if (cours.axe && cours.lieu) cours.axe = calculerAxe(f.id, [cours.lieu.x, cours.lieu.y]);
          avis(`« ${f.nom} », que vous êtes en train d'ordonner, a changé de place : ${f.a_bord_de ? 'à bord de ' + (forces.get(f.a_bord_de)?.nom || f.a_bord_de) : f.lieu?.texte || 'lieu inconnu'}. Le trajet de l'ordre repart de là.`, true);
        } else if (touches.has(f.id)) avis(`« ${f.nom} », que vous êtes en train d'ordonner, a changé : ${[f.effectif_texte, f.etat].filter(Boolean).join(' — ')}.`);
      }
    }
    // ---- les zones de combat : la barre se redessine, la zone affichée reste (ou l'on dit qu'elle n'existe plus)
    let zonesChangees = [];
    if (change('zones')) {
      const r = majZones(etat.zones?.zones || []);
      zonesChangees = r.changees;
      if (r.perdue) avis(`« ${r.perdue.nom} », la zone que vous regardiez, n'est plus une zone de combat. La carte n'a pas bougé.`, true);
    }
    // ---- les listes, la rédaction, la feuille, la fiche ouverte
    majListes(); majRedaction(); majFeuille(); majAnnuler();
    const [genreFiche, ...resteFiche] = ($('fiche').hidden ? '' : $('fiche').dataset.fiche || '').split(':');
    if (genreFiche) {
      const id = resteFiche.join(':'), o = genreFiche === 'force' ? forces.get(id) : observations.get(id);
      if (o) { montrerFiche(genreFiche, o); if (genreFiche === 'observation') marquesObs.get(id)?.el.classList.add('choisi'); } else fermerFiche();
    }
    const n = touches.size;
    // l'avis « L'arbitre a publié du nouveau » est retiré (demande du 9 décembre) : les pions qui ont changé clignotent, cela suffit
    if (false) avis("L'arbitre a publié du nouveau"
      + (zonesChangees.length ? ` (${zonesChangees.map((z) => z.nom).join(', ')})` : '') + ' : '
      + ([n ? (n > 1 ? `${n} pions ont changé et clignotent` : 'un pion a changé et clignote') : '', partis ? (partis > 1 ? `${partis} pions ont quitté la carte` : 'un pion a quitté la carte') : ''].filter(Boolean).join(', ') || 'la carte est à jour') + '.');
  }
  // ---- Le tour change (l'arbitre a fini), ou la feuille de ce siège a été rendue ailleurs : on reste sur la page.
  // Le bandeau, la feuille (rouverte et vide, ou reprise du brouillon), les flèches « d'où vient le pion » et le film du
  // tour sont refaits ici ; la carte passe par appliquerEtat. Une autre phase, un autre mode, le jeu « tout en IA »
  // qui commence ou finit rechargent la page, comme avant. La tribune (le siège de l'arbitre) change de tour sur place
  // elle aussi : ses feuilles, ses flèches d'ordres et son compteur sont refaits dans changerDeTour.
  const tourSurPlace = (e) => e.partie.phase === partie.phase && e.partie.mode === partie.mode && !!e.tour_etat.auto === !!etat.tour_etat.auto;
  function changerDeTour(e, ch) {
    const tourAvant = partie.tour;
    if (arbitre && e.partie.tour !== tourAvant) photoTribune = { tour: tourAvant, forces: structuredClone(etat.forces || []), observations: [] };      // pour le film du tour
    Object.assign(partie, e.partie);
    for (const k of ['avant', 'rendues', 'feuille', 'brouillon', 'intentions', 'en_reconnaissance', 'fin_auto', 'signal', 'bataille_en_cours', 'messages_scelles']) etat[k] = e[k];
    etat.tour_etat = e.tour_etat;
    if (arbitre) etat.feuilles = e.feuilles || {};      // la tribune : les feuilles du tour qui s'ouvre (vides, le plus souvent)
    const neuf = partie.tour !== tourAvant;
    ecrireTour();
    // la feuille : rendue ailleurs (lecture seule), ou rouverte pour le tour qui s'ouvre
    clearTimeout(minuterieSauver);
    verrou = e.feuille || null;
    pileAnnuler.length = 0; cours = vide(); ordres = []; signaux = [];
    if (!lectureSeule() && e.brouillon) {
      ordres = (e.brouillon.ordres || []).filter(gardeOrdre).slice(0, limitePhase || 80);
      signaux = Array.isArray(e.brouillon.signaux) ? e.brouillon.signaux : [];
    }
    $('rendre').disabled = false;
    $('message').className = ''; $('message').textContent = '';
    venuesARefaire = neuf;
    appliquerEtat(e, ch);
    if (venuesARefaire) { memoireVenues = calculerVenues(); venuesARefaire = false; poserVenues(); }
    ordres = ordres.filter(gardeOrdre);      // les pions sont ceux du tour neuf
    synchro = JSON.stringify(ordres);
    majListes(); majRedaction(); majFeuille(); majAnnuler();
    if (arbitre) { majFeuillesArbitre(); majCarte(); majEtatTour(); }
    if (neuf) {
      avis(`Tour ${partie.tour}${partie.moment ? ' — ' + partie.moment : ''}.${lectureSeule() ? '' : ' À vous de donner vos ordres.'}`);
      // le film du tour se joue une fois de lui-même, comme à l'arrivée sur un tour neuf (page/film.js)
      try {
        const cle = `film-vu:${siege}`, tour = partie.tour;
        if (film && Number(localStorage.getItem(cle)) !== tour) setTimeout(async () => { if (await film.jouer({ discret: true })) localStorage.setItem(cle, String(tour)); }, 1800);
      } catch { /* sans mémoire locale : seulement au bouton */ }
    }
  }
  let enVeille = false, empreinteVue = empreinte(brut);
  async function surveiller() {
    if (enVeille) return;
    enVeille = true;
    try {
      const e = await lire(api('etat'));
      if (structure(e) !== structureVue) return location.reload();
      // LA TRIBUNE : une feuille vient d'être rendue, ou un commandant de bataille vient d'écrire ses ordres. On les
      // pose sur la carte tout de suite, sans recharger la page (même tour, même phase, même mode).
      if (arbitre && JSON.stringify(e.feuilles ?? null) !== JSON.stringify(etat.feuilles ?? null)
        && e.partie.tour === partie.tour && e.partie.phase === partie.phase && e.partie.mode === partie.mode && !!e.tour_etat.auto === !!etat.tour_etat.auto) {
        try {
          const avantF = etat.feuilles || {};
          const neufs = Object.entries(e.feuilles || {}).filter(([s, f]) => f?.ordres?.length && (f.ordres.length !== (avantF[s]?.ordres?.length || 0) || !!f.provisoire !== !!avantF[s]?.provisoire)).map(([s]) => etat.sieges[s]?.nom || s);
          etat.feuilles = e.feuilles; etat.rendues = e.rendues; etat.tour_etat = e.tour_etat;
          majFeuillesArbitre(); majCarte(); majEtatTour();
        } catch (err) { console.error('feuilles de la tribune', err); return location.reload(); }
      }
      if (signature(e) !== signature(etat)) {
        if (!tourSurPlace(e)) return location.reload();
        if ($('carte').classList.contains('trace')) return;      // un ordre se trace depuis un pion : au prochain passage
        const chTour = suitChateau ? await lire(api('chateau')).catch(() => null) : null;
        if (chTour && structureChateau(chTour) !== chateauVu) return location.reload();
        try { changerDeTour(e, chTour); empreinteVue = empreinte(e); }
        catch (err) { console.error('changerDeTour', err); return location.reload(); }      // le repli : la page entière, comme avant
      }
      const ch = suitChateau ? await lire(api('chateau')).catch(() => null) : null;
      if (ch && structureChateau(ch) !== chateauVu) return location.reload();
      // où en est chaque zone (etat.tour_etat.zones) : une zone qui vient d'être publiée est marquée sur la barre
      const etatsAvant = new Map(zonesCombat.map((z) => [z.id, etatZone(z)])), tourZonesAvant = JSON.stringify(etat.tour_etat?.zones ?? null);
      etat.tour_etat = e.tour_etat; etatRecuA = Date.now();
      etat.messages_scelles = e.messages_scelles ?? null; etat.rythme = e.rythme ?? etat.rythme;
      majEtatTour();
      // l'état a changé en cours de tour : on l'applique sur place (pas pendant qu'on trace un ordre depuis un pion : au prochain passage)
      if ((empreinte(e) !== empreinteVue || (ch && vivantChateau(ch) !== vivantChateau(dChateau))) && !$('carte').classList.contains('trace')) {
        const vue = empreinte(e);
        try { appliquerEtat(e, ch); empreinteVue = vue; }
        catch (err) { console.error('appliquerEtat', err); return location.reload(); }      // le repli : la page entière, comme avant
      }
      if (JSON.stringify(etat.tour_etat?.zones ?? null) !== tourZonesAvant)
        majZones(zonesCombat, zonesCombat.filter((z) => etatZone(z) === 'publiee' && etatsAvant.get(z.id) !== 'publiee').map((z) => z.id));
      reprendrePlan(e);      // le plan de campagne a pu changer ailleurs (adopté, abandonné, jugé par le chef des armées)
      // La feuille a changé sur le serveur sans passer par cette page (le même siège ouvert ailleurs, où le chef des
      // armées a inscrit ses ordres) : on la reprend, sauf si l'on a ici un changement pas encore enregistré.
      if (!lectureSeule() && e.brouillon) {
        const serveur = JSON.stringify(e.brouillon.ordres || []), ici = JSON.stringify(ordres);
        if (serveur !== ici && ici === synchro) {
          ordres = (e.brouillon.ordres || []).filter(gardeOrdre).slice(0, limitePhase || 80);
          synchro = JSON.stringify(ordres);
          if (cours.modif != null) cours = vide();
          majRedaction(); majFeuille(); majAnnuler();
        }
      }
      await majFil();
    } catch { /* serveur momentanément absent */ }
    finally { enVeille = false; }
  }
  setInterval(surveiller, 3000);

  // pour le débogage et les essais depuis la console
  // la tribune : les routes des vols de reconnaissance des deux camps (page/vols-tribune.js)
  if (arbitre && !km) { try { creerVolsTribune({ carte, svg, esc, couleurDe, brancherBulle, nomSiege: (s) => etat.sieges[s]?.nom }); } catch (err) { console.error('vols de la tribune', err); } }
  // la tribune : les lettres des deux camps, chacune en bulle sur son cavalier, dès que la feuille du souverain est rendue (page/plis-tribune.js)
  if (arbitre && !km) { try { const plis = creerPlisTribune({ carte, svg, esc, etat: () => etat, forces, brancherBulle, couleurDe, image: (camp) => `/pions/${camp}/${PION_CAVALIER}.svg`, tracer: (A, B) => reseau.tracer({ categorie: 'cavalerie', vitesses: cfg.commandement?.messager?.cavalier }, A, B)?.points }); const gPlis = Object.assign(document.createElement('div'), { className: 'groupe' }); gPlis.append(plis.caseCalque()); $('outils-carte').append(gPlis); } catch (err) { console.error('lettres de la tribune', err); } }
  // Les calendriers à six heures : privés sur la vue de chaque souverain, les deux visibles sur la carte de l'arbitre.
  if (!km) {
    // Instancier selon les sièges souverains, même si le premier état reçu n'a pas encore les calendriers
    // (serveur ancien pendant un rechargement, ou plans absents). Chaque bulle relit ensuite l'état.
    const siegesCalendrier = arbitre
      ? Object.entries(etat.sieges || {}).filter(([, s]) => s?.camp && !s.etat_major && !s.pose_par).map(([id]) => id)
      : [siege];
    for (const siegeCal of siegesCalendrier) try {
      creerCalendrierSouverain({ carte, svg, esc, etat: () => etat, forces, brancherBulle, couleurDe, siege: siegeCal });
    } catch (err) { console.error(`calendrier du souverain ${siegeCal}`, err); }
  }
  window.__table = { carte, reseau, rattacher, etat, surveiller, get ordres() { return ordres; }, get cours() { return cours; } };
}
