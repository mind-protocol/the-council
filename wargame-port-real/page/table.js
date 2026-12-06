// Table de jeu : pions, gestes, feuille d'ordres, fil du MJ. Vaut pour toute « échelle »
// (la ville, le théâtre) : tout ce qui change d'une carte à l'autre vient de echelles/<id>.json.
// Rien n'est résolu ici : la page aide à rédiger, le serveur écrit sur disque.

import { Carte, svg } from './carte.js';
import { Reseau, ReseauLiaisons } from './trajets.js';
import { creerRattacheur, texteLieu, dureeEnTexte, normaliserSecteur } from './geo.js';
import { traduire, rendreHtml } from './etats.js';
import { poserChateau, pointLieu } from './chateau.js';
import { poserFeux } from './feu.js';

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
  const dChateau = km ? null : planEssai ? await lire(`/donnees/${planEssai}.json`).then((plan) => ({ plan, lieux: {}, troupes: [] })).catch(() => null) : await lire(api('chateau')).catch(() => null);
  for (const l of dChateau?.plan?.lieux || []) l.point ??= pointLieu(dChateau.plan, l);
  const rattacher = creerRattacheur({ secteurs, reperes: [...reperes, ...(dChateau?.plan?.monde ? dChateau.plan.lieux : []).filter((l) => l.point && !l.sans_nom && !l.ailleurs).map((l) => ({ nom: l.nom, x: l.point[0], y: l.point[1], genre: 'chateau', importance: 1, id: null }))], anneau: fond.rempart?.anneau || null, eau: fond.region?.eau_polygones || null, unite: cfg.unites.distance });
  const reseau = cfg.genre_graphe === 'liaisons' ? new ReseauLiaisons(graphe, reperes, cfg) : new Reseau(graphe, fond, cfg);
  const carte = new Carte($('carte'), { fond, bati, bornes, genre: cfg.genre_fond, zoomMax: cfg.zoom_max || 8, graphe });
  const Z = cfg.facteur_zoom || 1;   // les seuils d'affichage sont écrits pour la ville (pixels par mètre)
  const couleurDe = (j) => etat.sieges[j]?.couleur || '#555';
  // Certains types ont une catégorie à eux (éclaireurs, barques) : verbes, groupe et forme en dépendent.
  for (const f of etat.forces) if (cfg.categorie_des_types?.[f.type]) f.categorie = cfg.categorie_des_types[f.type];
  // Le plan du château est posé sur la carte (page/chateau.js) : une troupe qui y a des « postes » se tient au point
  // de son poste principal (le plus nombreux) ; ses autres détachements ont chacun leur pion, visible de près.
  const postesDe = new Map();      // id du pion ou de l'observation -> { chef, autres }
  {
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
  }
  const forces = new Map(etat.forces.map((f) => [f.id, f]));
  const mesForces = etat.forces.filter((f) => f.a_moi);
  const observations = new Map(etat.observations.map((o) => [o.id, o]));
  const campAdverse = etat.camp === 'noirs' ? 'verts' : 'noirs';
  const couleurAdverse = Object.values(etat.sieges).find((s) => s.camp === campAdverse)?.couleur || '#2f6b45';

  // ------------------------------------------------------------ bandeau
  const racine = document.documentElement.style;
  racine.setProperty('--moi', arbitre ? '#555' : couleurDe(siege));
  racine.setProperty('--ennemi', couleurAdverse);
  // le chiffre d'effectif est légèrement teinté au camp : rouge pour les Noirs, vert pour les Verts
  racine.setProperty('--chiffre-obs', campAdverse === 'verts' ? '#b9f0c4' : '#ffb9b0');
  racine.setProperty('--vert', couleurAdverse);
  $('nom-partie').textContent = partie.nom;
  $('phase').textContent = `${cfg.nom} — ${phase.nom}, tour ${partie.tour} (${phase.duree_tour_texte}) — ${partie.moment || ''}`;
  $('choix-siege').innerHTML = Object.entries(etat.sieges).map(([id, s]) =>
    `<option value="${esc(id)}">${esc(s.nom)} (${esc(s.camp)})${partie.mode === 'ia' && s.tenu_par === 'ia' ? ' — IA' : ''}</option>`).join('')
    + '<option value="arbitre">L\'arbitre (voit tout)</option>';
  $('choix-siege').value = siege;
  $('choix-siege').addEventListener('change', (e) => { location.href = adresse(e.target.value, cfg.id); });
  $('choix-echelle').innerHTML = etat.echelles.map((e) => `<a href="${adresse(siege, e.id)}" ${e.id === cfg.id ? 'aria-current="true"' : ''}>${esc(e.bouton)}</a>`).join('');
  $('choix-echelle').hidden = etat.echelles.length < 2;
  $('bouton-cadre-ville').textContent = km ? 'Port-Réal' : 'Ville';
  document.title = `${arbitre ? "L'arbitre" : etat.sieges[siege].nom} — ${partie.nom}`;

  // -------------------------------------------------------------- état
  const cleNeuve = () => Math.random().toString(36).slice(2, 10);
  const vide = () => ({ cle: cleNeuve(), porte: null, unite: null, verbe: '', verbeLibre: '', lieu: null, cible: null, axe: null, quand: '0', quandLibre: '', but: '', condition: '', modif: null });
  let ordres = [];
  let signaux = [];            // les signaux convenus, écrits avec le plan d'assaut
  let cours = vide();
  let verrou = etat.feuille; // la feuille rendue, s'il y en a une
  const tenuParIA = !arbitre && (!!etat.tour_etat?.auto || (partie.mode === 'ia' && etat.sieges[siege].tenu_par === 'ia'));
  const lectureSeule = () => arbitre || !!verrou || tenuParIA;
  if (!lectureSeule() && etat.brouillon) {
    ordres = (etat.brouillon.ordres || []).filter((o) => forces.get(o.unite)?.a_moi).slice(0, limitePhase || 80);
    signaux = Array.isArray(etat.brouillon.signaux) ? etat.brouillon.signaux : [];
    const c = etat.brouillon.cours;
    if (c && (!c.unite || forces.get(c.unite)?.a_moi)) cours = { ...vide(), ...c, modif: null };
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
  const tracesSecteur = new Map();
  for (const s of secteurs) {
    let el;
    if (s.contour) {
      const d = s.contour.map((an) => 'M' + an.map((p) => p.join(' ')).join('L') + 'Z').join('');
      el = svg('path', { d, 'fill-rule': 'evenodd' }, carte.gSecteurs);
    } else el = svg('circle', { cx: s.centre[0], cy: s.centre[1], r: s.rayon }, carte.gSecteurs);
    if (s.eau) el.setAttribute('class', 'eau');
    tracesSecteur.set(s.id, el);
    const court = s.nom_court ?? (s.dedans && /porte/i.test(s.nom) ? '' : s.nom.replace(/^(Le |La |Les |L')/, ''));
    if (!court || !s.centre) continue;
    const m = carte.marque(carte.gEtiquettes, s.centre[0], s.centre[1], (k) => k / Z < 1.1);
    m.el.setAttribute('class', 'nom-secteur' + (s.eau ? ' eau' : ''));
    const t = svg('text', {}, m.el);
    couper(court.toUpperCase(), 16).forEach((ligne, i, tous) => svg('tspan', { x: 0, dy: i ? 13 : -(tous.length - 1) * 6.5 }, t).textContent = ligne);
  }
  function couper(texte, max) {
    const lignes = [''];
    for (const mot of texte.split(' ')) {
      const l = lignes[lignes.length - 1];
      if (l && (l + ' ' + mot).length > max) lignes.push(mot); else lignes[lignes.length - 1] = l ? l + ' ' + mot : mot;
    }
    return lignes;
  }

  // Les lieux précis (fourches, carrefours, croisées, petites places : importance 1 et 2) ne montrent que leur point ;
  // leur nom paraît quand le pointeur passe à moins de 50 pixels.
  const reperesDiscrets = [];
  for (const r of reperes) {
    if (r.genre === 'mer' || r.genre === 'sortie') continue;
    const porte = r.genre === 'porte', imp = r.importance ?? 1;
    const seuil = porte ? 0 : km ? (imp >= 3 ? 0 : imp === 2 ? 0.2 : 0.4) : imp >= 3 ? 0.17 : imp === 2 ? 0.5 : 0.85;
    const m = carte.marque(carte.gEtiquettes, r.x, r.y, (k) => k / Z >= seuil);
    m.el.setAttribute('class', `repere i${imp}${porte ? ' porte' : ''}`);
    if (porte) svg('rect', { x: -5, y: -5, width: 10, height: 10, transform: 'rotate(45)' }, m.el);
    else svg('circle', { r: imp >= 3 ? 3.5 : 2.5 }, m.el);
    const nomR = svg('text', { x: 9, y: 4 }, m.el);
    nomR.textContent = r.nom;
    if (!porte && imp < 3 && !PHOTO) { nomR.style.display = 'none'; reperesDiscrets.push({ m, nomR, pres: false }); }
  }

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
    return `<strong>${esc(f.nom)}</strong><span class="type">${esc(f.type_nom)}</span>`
      + [f.commandant, f.effectif_texte, f.etat].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('')
      + (f.combat ? `<span class="combat">${MOT_COMBAT[f.combat]}</span>` : '')
      + (bord ? `<span>À bord : ${esc(bord)}</span>` : '')
      + (particularites(f) ? `<span>👁️ ${esc(particularites(f))}</span>` : '')
      + (equipDe(f).length ? `<span>${esc(texteEquip(f))}</span>` : porteEngins(f) ? '<span class="note">sans engin de siège</span>' : '')
      + (tr?.etat?.length ? `<span class="pastilles">${rendreHtml(tr.etat)}</span>` : '')
      + (f.a_moi || arbitre ? '' : `<span class="note">Aux ordres de ${esc(etat.sieges[f.joueur]?.nom || f.joueur || '—')}</span>`);
  };
  const bulleObs = (o) => `<strong>${esc(o.titre)}</strong><span class="type">Observation — ${esc(o.certitude)}${o.vu_au_tour != null && o.age_heures ? `, vue il y a ${esc(o.age)}` : ''}</span>`
    + `<span>${esc(o.estimation)}</span><span class="note">${esc(o.source)}${o.age ? ', il y a ' + esc(o.age) : ''}</span>`;

  // Au combat : l'arbitre l'écrit sur le pion (`engage` : « melee » ou « tir »), ou sur un de ses postes au château.
  // À défaut, on le lit dans la posture. Seules ces unités clignotent en rouge sur la carte.
  const POSTURE_COMBAT = /(^|[^a-zà-ÿ])(au contact|aux prises|en mêlée|au combat|à l'assaut|donne l'assaut|sous le tir|sous les traits|tire|tirent|charge|chargent)(?![a-zà-ÿ])/i;
  const engageDe = (o, posture) => {
    const e = String(o?.engage || '').toLowerCase();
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
  for (const f of etat.forces) if (f.a_bord_de) passagers.set(f.a_bord_de, [...(passagers.get(f.a_bord_de) || []), f]);
  for (const f of etat.forces) {
    if (!f.lieu || f.a_bord_de) continue; // une troupe embarquée se choisit dans la liste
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
    const bord = tr?.etat?.length && tr.pire && !['bon', 'neutre'].includes(tr.pire) && tr.couleur_pire
      ? `<rect x="${-T / 2 - 1.5}" y="${-T / 2 - 1.5}" width="${T + 3}" height="${T + 3}" rx="4" fill="none" stroke="${esc(tr.couleur_pire)}" stroke-width="3"/>` : '';
    m.el.innerHTML = HALO + corpsPion(f, f.categorie) + bord
      + (f.effectif ? `<g class="effectif" transform="translate(0,${T / 2 - 3})"><rect x="-15" y="-7" width="30" height="13" rx="3"/><text y="3.5">${abrege(f.effectif)}</text></g>` : '')
      + (aBord ? `<g class="a-bord" transform="translate(${-T / 2 + 2},${-T / 2 + 2})"><circle r="8"/><text y="3.5">+${aBord}</text></g>` : '')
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
    brancherPion(m.el, f);
    brancherBulle(m.el, () => bulleForce(f));
  }
  const marquesObs = new Map();
  // ------------------------------------------------ l'aplat de puissance
  // Chaque troupe occupe une surface exactement proportionnelle à sa puissance (effectif × mêlée du type), et aucune
  // surface n'en recouvre une autre. Toutes les troupes s'étendent ensemble, à la même vitesse, case par case sur une
  // grille : chacune prend les cases libres les plus proches d'elle jusqu'à avoir son compte. Deux troupes amies qui
  // se touchent se fondent en une tache ; là où une tache rencontre l'ennemi, elle s'arrête : c'est le front.
  if (!km) {
    const PAS = 10, M2_PAR_POINT = 125;          // mètres par case ; mètres carrés par point de puissance
    const melee = (type) => types?.troupes?.[type]?.melee || 2;
    // Deux batailles, deux calques : le sol (les troupes), et le ciel (les dragons et ce qui les abat, les batteries
    // de scorpions). Chacun a ses taches et ses fronts, dans une teinte voisine de celle du camp.
    const sol = [], ciel = [];
    const DRAGON = (taille) => 80 * taille ** 2, BATTERIE = (engins) => 250 * engins;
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
    const gPuissance = svg('g', { class: 'puissance' }, carte.gMonde);
    carte.gMonde.insertBefore(gPuissance, carte.gTraces);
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
    peindre(sol, ['#8f1626', '#2f6b45'], 'sol');
    peindre(ciel, ['#c2408f', '#1c86a8'], 'ciel');
  }

  for (const o of etat.observations) {
    if (!o.lieu) continue;
    const m = carte.marque(carte.gObservations, o.x, o.y);
    m.ecart = true; m.ancre = o.id; m.echelle = echellePion(o.genre);
    const certitude = o.certitude.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase();
    // hors de combat : l'arbitre l'écrit dans la posture (prisonniers, déroute, engins abandonnés ou détruits)
    const horsCombat = /prisonnier|désarmé|rendu|déroute|dispersé|abandonn|hors d'usage|détruit/i.test(o.estimation || '');
    m.el.setAttribute('class', `obs ${certitude}${horsCombat ? ' hors-combat' : ''}`);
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
    brancherBulle(m.el, () => bulleObs(o));
    m.el.addEventListener('click', () => choisirObservation(o));
    m.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choisirObservation(o); } });
    m.el.addEventListener('pointerenter', () => { m.survol = true; m.afficherNom(true); });
  }
  // ------------------------------------------------ le château : son plan, et les détachements à leurs postes
  const SEUIL_POSTES = 0.9;      // pixels par mètre à partir desquels chaque détachement a son pion
  const majPostes = [];
  let planChateau = null;
  if (dChateau?.plan?.monde) {
    planChateau = poserChateau({ carte, svg, d: dChateau, Z });
    for (const [id, pd] of postesDe) {
      const f = forces.get(id), o = f ? null : observations.get(id), parent = f ? pions.get(id) : marquesObs.get(id);
      if (!parent) continue;
      parent.el.dataset.niveau = pd.chef.niveau;      // le niveau où se tient le pion : la vue de l'autre niveau l'estompe (style.css)
      pd.autres.forEach((p, i) => {
        const m = carte.marque(f ? carte.gPions : carte.gObservations, p.point[0], p.point[1], (k) => k / Z >= SEUIL_POSTES);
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
  const finSurvol = () => { nomsAuSurvol(null, null); detailsAuSurvol(null, null); bulle.hidden = true; };
  $('carte').addEventListener('pointerleave', finSurvol);
  document.addEventListener('pointermove', (e) => {
    const r = $('carte').getBoundingClientRect();
    const dehors = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom || !(e.target instanceof Element && e.target.closest('#carte'));
    if (dehors) finSurvol();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', finSurvol);
  window.addEventListener('blur', finSurvol);
  // Un personnage ne sort pas de la salle où il se tient : en s'écartant de ses voisins, son pion reste entre ses murs.
  if (dChateau?.plan?.monde) {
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
  }
  // le feu dans la ville : quartiers qui brûlent et foyers posés par l'arbitre (page/feu.js)
  if (!km) poserFeux({ carte, svg, feux: etat.feux, secteurs, brancherBulle });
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
  for (const mg of etat.messagers || []) {
    if (mg.x == null || mg.y == null) continue;
    if (Array.isArray(mg.trajet) && mg.trajet.length > 1)
      svg('path', { class: 'trace-messager en-route', d: 'M' + mg.trajet.map((q) => q[0] + ' ' + q[1]).join('L') }, carte.gTraces);
    const m = carte.marque(carte.gDessus, mg.x, mg.y);
    const etatMg = String(mg.etat || 'en route');
    m.el.setAttribute('class', 'messager en-route' + (/sans nouvelles/i.test(etatMg) ? ' perdu' : /arriv/i.test(etatMg) ? ' arrive' : ''));
    m.el.setAttribute('data-prise', '1');
    m.el.innerHTML = `<circle r="10"/><text y="4.5">${EMOJI_PORTEUR[mg.porteur] || '✉️'}</text>`;
    const vers = forces.get(mg.vers)?.nom || mg.vers_nom || mg.vers || '';
    brancherBulle(m.el, () => `<strong>${esc(mg.nom || ('Messager ' + (mg.porteur || '')))}</strong><span class="type">${esc(etatMg)}</span>`
      + (vers ? `<span>Vers : ${esc(vers)}</span>` : '') + (mg.ordre ? `<span>Porte : ${esc(mg.ordre)}</span>` : '')
      + (mg.depart ? `<span class="note">Parti : ${esc(typeof mg.depart === 'string' ? mg.depart : mg.depart.quand || '')}</span>` : '')
      + (mg.arrivee_prevue ? `<span class="note">Arrivée prévue : ${esc(mg.arrivee_prevue)}</span>` : ''));
  }
  // La place du chef : une couronne sur son pion, ou là où il se tient.
  if (etat.chef) {
    const ch = etat.chef;
    const m = carte.marque(carte.gDessus, ch.x, ch.y);
    if (ch.pion) m.ancre = ch.pion;
    m.el.setAttribute('class', 'place-chef');
    m.el.innerHTML = `<title>Le chef : ${esc(etat.sieges[siege]?.nom || '')}, ${esc(ch.nom)}</title><g transform="translate(${ch.pion ? 16 : 0},${ch.pion ? 16 : 0})"><circle r="9"/><text y="4">👑</text></g>`;
  }
  carte.ecarter();      // les pions qui se recouvriraient à l'écran s'écartent ; couronne et pastilles suivent

  // tracés et marques des ordres
  const gMessagers = svg('g', { class: 'messagers-prevus' }, carte.gTraces);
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
  const chemin = (pts) => (pts && pts.length > 1 ? 'M' + pts.map((p) => p[0] + ' ' + p[1]).join('L') : '');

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
    // aucune unité choisie : le clic droit montre l'endroit au chef des armées, dans le prochain message
    if (!cours.unite && conseillerOffert) { montrerRef(designerA(...carte.versMonde(sx, sy))); return; }
    const c = cibleSous(sx, sy, cours.unite);
    const B = c ? [c.x, c.y] : carte.versMonde(sx, sy);
    designerLieu(B[0], B[1], c ? { genre: c.genre, id: c.id, nom: c.nom } : null, cours.unite ? calculerAxe(cours.unite, B) : null);
  });

  function lieuDe(x, y) {
    const lieu = rattacher(x, y);
    const voie = reseau.voieNommee(x, y);
    if (voie) { lieu.voie = voie; lieu.texte = texteLieu(lieu); }
    return lieu;
  }
  function designerLieu(x, y, cible, axe = undefined) {
    rouvrir('panneau');
    cours.lieu = lieuDe(x, y);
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
      g = { x: e.clientX, y: e.clientY, trace: false, maj: e.shiftKey };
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
      const B = c ? [c.x, c.y] : carte.versMonde(sx, sy);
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
      } else if (!geste.trace) clicPion(f, e.shiftKey || geste.maj);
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
    cours.unite = null; cours.axe = null;
    majRedaction();
  }
  function choisirUnite(id, rafraichir = true) {
    if (!lectureSeule()) rouvrir('panneau');
    const avant = forces.get(cours.unite), f = forces.get(id);
    cours.unite = id;
    if ((!avant || avant.categorie !== f.categorie) && cours.verbe !== 'autre' && !verbesPour(f).some((v) => v.id === cours.verbe)) cours.verbe = '';
    if (cours.axe && cours.lieu) cours.axe = calculerAxe(id, [cours.lieu.x, cours.lieu.y]);
    if (rafraichir) majRedaction();
  }

  // ------------------------------------------------------------- fiche
  function montrerFiche(genre, o) {
    const el = $('fiche');
    el.hidden = false;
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
        ${ligne('Aux ordres de', (etat.sieges[o.joueur]?.nom || o.joueur || '—') + (o.a_moi || arbitre ? '' : ' (vous le voyez, vous ne lui commandez pas)'))}</dl>`;
    } else {
      el.className = '';
      el.innerHTML = `<button class="fermer" type="button" aria-label="Fermer">×</button>
        <h3>${esc(o.titre)}</h3><p>${esc(o.estimation)}</p>
        <dl>${ligne('Certitude', o.certitude)}${ligne('Source', o.source)}${ligne('Âge', o.age)}${ligne('Lieu', o.lieu?.texte || 'sans lieu précis')}</dl>`;
    }
    el.querySelector('.fermer').addEventListener('click', fermerFiche);
  }
  function fermerFiche() {
    $('fiche').hidden = true;
    for (const m of marquesObs.values()) m.el.classList.remove('choisi');
  }
  document.addEventListener('keydown', (e) => {
    // Échap lâche l'unité choisie, où que soit le curseur (champ de saisie compris), et ferme la fiche ouverte
    if (e.key !== 'Escape') return;
    if (!$('fiche').hidden) fermerFiche();
    if (!lectureSeule() && cours.unite) deselectionner();
  });

  // =================================================================
  //                       LA FEUILLE D'ORDRES
  // =================================================================
  const verbesDePhase = cfg.verbes[partie.phase] || Object.values(cfg.verbes)[0];
  function verbesPour(f) { return verbesDePhase[f.categorie] || verbesDePhase.colonne || []; }
  // ------------------------------------------------------------ le commandement
  // En assaut, un ordre ne part pas tout seul : à portée de voix du chef il prend effet tout de suite,
  // sinon un messager le porte (cavalier par les rues, barque sur l'eau), ou un dragon, ou un signal convenu.
  const CMD = cfg.commandement || null;
  const chef = etat.chef || null;
  const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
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
    if (v.libre || v.id === 'autre') return cfg.emoji_verbe_libre || '✍️';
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
  elSignaux.querySelector('textarea').addEventListener('input', (e) => { signaux = e.target.value.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 12); sauver(); });

  function majRedaction() {
    sauver();
    majCarte();
    if (arbitre) return;
    const f = forces.get(cours.unite);
    $('titre-redaction').firstChild.textContent = cours.modif != null ? `Modifier l'ordre ${cours.modif + 1}` : 'Nouvel ordre';
    const enCours = f && etat.ordres_en_cours?.[f.id];
    $('qui').innerHTML = f
      ? `<button type="button" id="lacher" class="lacher" title="Lâcher ce pion (Échap)" aria-label="Lâcher ce pion">×</button><strong>${esc(f.nom)}</strong><small>${esc([f.type_nom, f.commandant, f.effectif_texte].filter(Boolean).join(' — '))}</small>${f.a_bord_de ? `<small>à bord de : ${esc(forces.get(f.a_bord_de)?.nom || '')}</small>` : ''}`
        + (equipDe(f).length ? `<small>${esc(texteEquip(f))}</small>` : porteEngins(f) ? '<small>sans engin de siège</small>' : '')
        + (enCours ? `<small class="en-cours">Ordre en cours depuis le tour ${enCours.tour} : ${esc(emojiDe(enCours.verbe, f))} ${esc(enCours.verbe.libelle)}${enCours.lieu ? ' — ' + esc(enCours.lieu.texte) : ''}. Un nouvel ordre le remplace.</small>` : '')
      : '<em>Cliquez un de vos pions sur la carte</em>';
    $('lacher')?.addEventListener('click', deselectionner);
    const sel = $('verbe');
    if (f) {
      sel.disabled = false;
      sel.innerHTML = '<option value="">— choisir —</option>'
        + verbesPour(f).map((v) => `<option value="${esc(v.id)}">${esc(emojiDe(v, f))} ${esc(v.libelle)}${v.lourd ? ' (action lourde)' : ''}</option>`).join('')
        + `<option value="autre">${esc(cfg.emoji_verbe_libre || '✍️')} Autre… (en clair)</option>`;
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
      const autres = ordres.filter((o, i) => i !== cours.modif && o.verbe !== 'porter-ordre');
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
      const precis = texteLieu({ ...cours.lieu, secteur: null }).replace(/^Hors de la carte de jeu( — )?/, '');
      $('ou').innerHTML = `<strong>${esc(cours.lieu.secteur?.nom || 'Hors de la carte de jeu')}</strong>${c}<small>${esc(precis)}</small>`;
    } else $('ou').innerHTML = '<em>Clic droit sur la carte pour désigner le lieu</em>';
    const a = cours.axe;
    $('axe').hidden = !a;
    if (a) $('axe').innerHTML = texteAxe(a) + a.avertissements.map((w) => `<span class="alerte">${esc(w)}</span>`).join('');
    const manqueEngin = f ? Object.entries(EQUIP).filter(([cle, e]) => (e.verbes || []).includes(cours.verbe) && !aEngin(f, cle)) : [];
    $('engin-manquant').hidden = !manqueEngin.length;
    $('engin-manquant').textContent = manqueEngin.map(([cle, e]) => `${f.nom} n'a pas de ${cle} : ${e.sans || 'engin manquant'}.`).join(' ');
    $('tracer-axe').hidden = !(f && f.x != null && cours.lieu && !a);
    $('effacer-axe').hidden = !a;
    $('effacer-lieu').hidden = !cours.lieu;
    $('quand').value = cours.quand;
    $('quand-libre').hidden = cours.quand !== 'autre';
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
  $('annuler').addEventListener('click', () => { cours = vide(); majRedaction(); majFeuille(); });
  $('ajouter').addEventListener('click', () => {
    const manque = [];
    if (!cours.unite) manque.push('qui (cliquez un pion)');
    if (!verbeDe(cours)?.libelle) manque.push('quoi (le verbe)');
    if (!quandDe(cours)) manque.push('quand');
    if (!cours.but.trim()) manque.push('le but');
    if (cours.verbe === 'porter-ordre' && !ordres.some((o) => o.cle === cours.porte)) manque.push("l'ordre porté (donnez d'abord cet ordre, puis choisissez-le)");
    if (manque.length) { $('manque').hidden = false; $('manque').textContent = 'Il manque : ' + manque.join(', ') + '.'; return; }
    const { modif, ...o } = cours;
    o.but = o.but.trim(); o.condition = o.condition.trim();
    if (!o.cle) o.cle = cleNeuve();
    if (modif != null) ordres[modif] = o; else if (ordres.length < limite) ordres.push(o);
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
      for (const [cle, e] of Object.entries(EQUIP))
        if (f && (e.verbes || []).includes(o.verbe) && !aEngin(f, cle))
          liste.push(`L'ordre ${i + 1} : ${f.nom} n'a pas de ${cle} — ${e.sans || 'engin manquant'}. L'arbitre tranchera.`);
      if (!o.lieu) liste.push(`L'ordre ${i + 1} ne désigne aucun lieu.`);
      const tr = transmissionDe(o, ordres);
      if (tr && tr.dans_le_tour === false) liste.push(`L'ordre ${i + 1} : le messager met ${tr.duree_texte} à atteindre ${f?.nom || "l'unité"} — l'ordre ne prendra effet qu'au tour suivant.`);
      if (enPlan && ordres.findIndex((x) => x.unite === o.unite) !== i) liste.push(`L'ordre ${i + 1} : ${f?.nom || 'cette unité'} a déjà un ordre dans le plan ; le MJ retiendra le dernier.`);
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
    const lignes = [
      `<span class="ligne"><b>${esc(nom)}</b> — <span class="emoji-verbe">${esc(emojiDe(verbe, forces.get(lecture ? o.unite.id : o.unite)))}</span> ${esc(verbe?.libelle || '?')}${verbe?.lourd ? ' <small>(action lourde)</small>' : ''}</span>`,
      `<span class="ligne"><i>Où</i>${lieu}${o.cible ? ` <small>(visé : ${esc(o.cible.nom)})</small>` : ''}</span>`,
      o.axe ? `<span class="ligne"><i>Axe</i>${esc(o.axe.distance_texte)}, env. ${esc(o.axe.duree_texte)}${o.axe.rues?.length ? ', par ' + esc(o.axe.rues.join(', ')) : ''}</span>` : '',
      `<span class="ligne"><i>Quand</i>${esc(quand)}</span>`,
      `<span class="ligne"><i>But</i>${esc(o.but)}</span>`,
      o.par === 'chef' && o.risque ? `<span class="ligne"><i>Risque</i>${esc(o.risque)}</span>` : '',
      o.condition ? `<span class="ligne"><i>Condition</i>${esc(o.condition)}</span>` : '',
      (() => { const tr = lecture ? o.transmission : transmissionDe(o, ordres); return tr ? `<span class="ligne transmis${tr.dans_le_tour === false ? ' tard' : ''}"><i>Transmis</i>${esc(phraseTransmission(tr))}</span>` : ''; })(),
    ].join('');
    const actions = lecture ? '' : `<div class="actions">
        <button type="button" data-act="monter" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Monter l'ordre ${i + 1}" title="Monter">↑</button>
        <button type="button" data-act="descendre" data-i="${i}" ${i === total - 1 ? 'disabled' : ''} aria-label="Descendre l'ordre ${i + 1}" title="Descendre">↓</button>
        <button type="button" data-act="modifier" data-i="${i}">Modifier</button>
        <button type="button" data-act="supprimer" data-i="${i}">Supprimer</button></div>`;
    const marque = o.par === 'chef' ? '<span class="par-chef" title="Ordre inscrit par le chef des armées">⚔ par le chef des armées</span>' : '';
    return `<li class="carte-ordre${!lecture && cours.modif === i ? ' en-modif' : ''}${o.par === 'chef' ? ' du-chef' : ''}" data-i="${i}"><span class="rang">${i + 1}</span><div class="phrase">${marque}${lignes}</div>${actions}</li>`;
  }

  // Où en est le tour : qui a rendu, et si l'IA ou le MJ travaillent.
  function majEtatTour() {
    const t = etat.tour_etat;
    const ia = (s) => !!t.auto || (partie.mode === 'ia' && s.tenu_par === 'ia');
    const puces = Object.entries(etat.sieges).map(([id, s]) =>
      `<li class="${t.rendues[id] ? 'rendu' : ''}">${esc(s.nom)}${ia(s) ? ' (IA)' : ''} : ${t.rendues[id] ? 'tour fini' : 'en cours'}</li>`).join('');
    const noms = (l) => l.map((s) => etat.sieges[s]?.nom || s).join(', ');
    let phrase = '', classe = '';
    if (t.ia_en_cours?.length > 1) { phrase = `Les IA jouent en même temps : ${esc(noms(t.ia_en_cours))}…`; classe = 'actif'; }
    else if (t.en_cours?.quoi === 'ia') { phrase = `L'IA joue ${esc(etat.sieges[t.en_cours.siege]?.nom || '')}…`; classe = 'actif'; }
    else if (t.en_cours?.quoi === 'mj') { phrase = 'Le MJ résout le tour…'; classe = 'actif'; }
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
    $('etat-tour').innerHTML = `<ul class="sieges-tour">${puces}</ul><p class="${classe}">${phrase}</p>${erreur}${auto}`;
  }
  $('etat-tour').addEventListener('click', async (e) => {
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
    if (arbitre) return;
    if (verrou || tenuParIA) {
      $('redaction').hidden = true;
      $('boutons-rendre').hidden = true;
      const f = verrou;
      $('compteur').textContent = f ? `${f.ordres.length} ordres rendus` : "siège tenu par l'IA";
      $('etat-feuille').innerHTML = f
        ? `<div class="verrou">Tour fini pour ce siège : feuille rendue le ${new Date(f.rendu_le).toLocaleString('fr-FR')}, verrouillée jusqu'au tour suivant.</div>`
        : "<div class=\"verrou\">Ce siège est tenu par l'IA dans ce mode de partie : vous regardez, vous n'ordonnez pas.</div>";
      $('ordres').innerHTML = f ? f.ordres.map((o, i) => carteOrdre(o, i, { lecture: true })).join('') : '';
      $('avertissements').innerHTML = (f?.avertissements || []).map((a) => `<p>${esc(a)}</p>`).join('');
      majJauge(null);
      return;
    }
    $('compteur').textContent = limitePhase ? `${ordres.length} / ${limitePhase} ordres` : `${ordres.length} ordres — un par unité, sans plafond`;
    $('compteur').classList.toggle('plein', ordres.length >= limite);
    elSignaux.hidden = !enPlan;
    const zone = elSignaux.querySelector('textarea');
    if (document.activeElement !== zone && zone.value !== signaux.join('\n')) zone.value = signaux.join('\n');
    $('etat-feuille').innerHTML = '';
    $('ordres').innerHTML = ordres.length
      ? ordres.map((o, i) => carteOrdre(o, i, { total: ordres.length })).join('')
      : `<li class="feuille-vide">${enPlan ? esc(phase.aide || "Le plan d'assaut : un ordre par unité, sans plafond.") : `La feuille est vide. Un lot compte au plus ${limitePhase} ordres ; un pion sans ordre poursuit ${enAssaut ? 'son plan' : 'le précédent'}.`}</li>`;
    $('avertissements').innerHTML = avertissementsFeuille().map((a) => `<p>${esc(a)}</p>`).join('');
    // ce qui reste à décider : nos unités que ni la feuille ni un ordre en cours ne touchent
    const servies = new Set(ordres.map((o) => o.unite)), enCours = etat.ordres_en_cours || {};
    const libres = [...forces.values()].filter((f) => f.a_moi && !servies.has(f.id) && !enCours[f.id] && !etat.ordres_allies?.[f.id]);      // ni ordre de nous, ni ordre de notre lieutenant
    elSansOrdre.hidden = !libres.length;
    elSansOrdre.innerHTML = libres.length ? `<span>Sans ordre (${libres.length}) :</span> ` + libres.map((f) => `<button type="button" data-unite="${esc(f.id)}" title="Choisir cette unité">${esc(f.nom)}</button>`).join(' ') : '';
    for (const [id, m] of pions) m.el.classList.toggle('sans-ordre', libres.some((f) => f.id === id));
    $('ajouter').disabled = cours.modif == null && ordres.length >= limite;
    majJauge(libres.length);
  }

  // La jauge en bas à droite de la carte : le compte des ordres du tour ; pleine, elle devient « Fin du tour »
  // (un clic l'arme, un second confirme — la même fin de tour que le bouton du panneau).
  var jaugeArmee = false, minuterieJauge = 0;      // « var » : majFeuille peut tourner avant cette ligne
  var finAuto = null, libresJauge = 0;             // finAuto : le compte à rebours de la fin de tour lancée d'office
  function majJauge(nLibres) {
    const j = $('jauge-ordres');
    if (nLibres == null) { annulerFinAuto(false); j.hidden = true; return; }
    libresJauge = nLibres;
    const n = ordres.length, plein = limitePhase ? n >= limitePhase : n > 0 && nLibres === 0;
    if (!plein) { jaugeArmee = false; annulerFinAuto(false); }
    if (finAuto) {
      j.hidden = false; j.disabled = false; j.classList.add('plein', 'arme');
      j.textContent = `Fin du tour dans ${finAuto.reste} s · cliquer pour annuler`;
      j.title = 'Le chef des armées a rempli la feuille : elle part toute seule. Un clic ici, Échap ou une retouche de la feuille annule.';
      return;
    }
    j.hidden = false; j.disabled = !plein;
    j.classList.toggle('plein', plein); j.classList.toggle('arme', plein && jaugeArmee);
    j.textContent = !plein ? (limitePhase ? `${n} / ${limitePhase} ordres` : `${n} ordre${n > 1 ? 's' : ''} · ${nLibres} sans ordre`)
      : jaugeArmee ? `Confirmer : rendre ${n} ordre${n > 1 ? 's' : ''}` : `Fin du tour · ${n}${limitePhase ? ' / ' + limitePhase : ''} ✓`;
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
      $('confirmer-rendre').click();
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
    clearTimeout(minuterieJauge);
    if (!jaugeArmee) {
      jaugeArmee = true; majFeuille();
      minuterieJauge = setTimeout(() => { jaugeArmee = false; majFeuille(); }, 6000);      // sans confirmation, elle se désarme
      return;
    }
    jaugeArmee = false; $('jauge-ordres').blur();
    $('confirmer-rendre').click();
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
    if (li) montrerOrdre((verrou ? verrou.ordres : ordres)[Number(li.dataset.i)]);
  });
  function montrerOrdre(o) {
    const pts = [...(o.axe?.points || [])];
    if (o.lieu) pts.push([o.lieu.x, o.lieu.y]);
    const f = forces.get(typeof o.unite === 'string' ? o.unite : o.unite?.id);
    if (f && f.x != null) pts.push([f.x, f.y]);
    if (!pts.length) return;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), m = km ? 15 : 250;
    carte.cadrer(Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m, 60);
  }

  // Fin du tour : rend la feuille de ce siège (en deux temps, sans boîte de dialogue du navigateur).
  const armer = (oui) => { $('rendre').hidden = oui; $('confirmer-rendre').hidden = !oui; $('annuler-rendre').hidden = !oui; };
  $('rendre').addEventListener('click', () => {
    $('confirmer-rendre').textContent = ordres.length ? `Confirmer : rendre ${ordres.length} ordre${ordres.length > 1 ? 's' : ''} et finir le tour` : "Confirmer : finir le tour sans donner d'ordre";
    armer(true); $('confirmer-rendre').focus();
  });
  $('annuler-rendre').addEventListener('click', () => armer(false));
  $('confirmer-rendre').addEventListener('click', async () => {
    $('confirmer-rendre').disabled = true;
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
          quand: quandDe(o), but: o.but, condition: o.condition,
        })),
      });
      clearTimeout(minuterieSauver);
      verrou = j.feuille;
      etat.tour_etat.rendues[siege] = true;
      cours = vide(); ordres = [];
      $('message').textContent = `Feuille enregistrée : ${j.fichier}`;
      majFeuille();
      setTimeout(surveiller, 600);
    } catch (err) {
      $('message').className = 'erreur';
      $('message').textContent = err.message;
      $('confirmer-rendre').disabled = false;
      armer(false);
    }
  });

  // ------------------------------------------------ dessin sur la carte
  // Le tracé d'un ordre : son axe s'il en a un, sinon un trait droit du pion au lieu.
  const posDe = (id) => { const f = forces.get(id); return f && f.x != null ? [f.x, f.y] : null; };
  const traceDe = (idUnite, o) => (o.axe?.points?.length > 1 ? o.axe.points : o.lieu && posDe(idUnite) ? [posDe(idUnite), [o.lieu.x, o.lieu.y]] : null);
  // La pointe de flèche, tenue à taille d'écran au bout du tracé.
  function pointe(pts, classe, couleur) {
    const b = pts[pts.length - 1];
    let a = pts[pts.length - 2];
    for (let i = pts.length - 2; i >= 0 && Math.hypot(b[0] - a[0], b[1] - a[1]) * carte.vue.k < 6; i--) a = pts[i];
    if (a[0] === b[0] && a[1] === b[1]) return;
    const angle = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
    const m = carte.marque(carte.gDessus, b[0], b[1]);
    m.el.setAttribute('class', 'pointe ' + classe);
    m.el.innerHTML = `<path d="M-13 0L-27 -8L-27 8Z" transform="rotate(${angle.toFixed(1)})" ${couleur ? `style="fill:${couleur}"` : ''}/>`;
    pastilles.push(m);
  }
  // L'emoji du verbe, posé au bout de la flèche : on lit l'ordre sans ouvrir la feuille.
  function etiquetteVerbe(point, emoji, classe, titre, attend) {
    if (!emoji) return;
    const m = carte.marque(carte.gDessus, point[0], point[1]);
    m.el.setAttribute('class', 'emoji-ordre ' + classe);
    m.el.innerHTML = `<title>${esc(titre)}</title><circle cx="15" cy="-15" r="11"/><text x="15" y="-10">${esc(emoji)}</text>${attend ? '<text class="sablier" x="29" y="-20">⏳</text>' : ''}`;
    pastilles.push(m);
  }
  function majCarte() {
    for (const p of pastilles) carte.retirerMarque(p);
    pastilles = []; bulles = [];
    const direct = !cours.axe && cours.lieu && cours.unite && posDe(cours.unite);
    const pts = cours.axe?.points || (direct ? [posDe(cours.unite), [cours.lieu.x, cours.lieu.y]] : null);
    traceCoursFond.setAttribute('d', chemin(pts));
    traceCours.setAttribute('d', chemin(pts));
    traceCours.setAttribute('class', 'trace-cours f-' + flecheDe(cours.verbe, forces.get(cours.unite)));
    if (pts) pointe(pts, 'cours');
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
    const compte = new Map();
    // les ordres des tours précédents qui courent encore (en pâle), sauf pour un pion qui en reçoit un nouveau
    const renouveles = new Set((verrou ? verrou.ordres.map((o) => o.unite.id) : ordres.map((o) => o.unite)));
    // Ceux du siège, et ceux des autres sièges du camp (à leur couleur). Un ordre qui attend un signal ou une condition
    // porte un sablier ; une unité déjà rendue à son lieu garde l'icône de ce qu'elle y fait, sans flèche.
    // (avec un lieutenant, une même troupe peut avoir un ordre de chaque siège : on montre le plus récent, le nôtre à égalité)
    const courants = new Map(Object.entries(etat.ordres_allies || {}));
    for (const [id, o] of Object.entries(etat.ordres_en_cours || {})) { const a = courants.get(id); if (!a || (o.tour ?? 0) >= (a.tour ?? 0)) courants.set(id, o); }
    if (!arbitre) for (const [id, o] of courants) {
      const t = !renouveles.has(id) && traceDe(id, o);
      if (!t || /abattu|rendu|déroute/i.test(forces.get(id)?.etat || '')) continue;
      const f = forces.get(id), allie = o.siege && o.siege !== siege, couleur = allie ? couleurDe(o.siege) : null;
      const attend = /signal|condition/i.test(typeof o.quand === 'string' ? o.quand : '');
      const a = t[0], b = t[t.length - 1], arrive = Math.hypot(b[0] - a[0], b[1] - a[1]) < (km ? 2 : 80);
      const classe = 'ancien' + (allie ? ' allie' : '') + (attend ? ' attend' : '');
      if (!arrive) {
        svg('path', { class: 'trace-ordre ' + classe + ' f-' + flecheDe(o.verbe, f), d: chemin(t), style: couleur ? `stroke:${couleur}` : null }, gTracesOrdres);
        pointe(t, 'ancien', couleur);
      }
      etiquetteVerbe(b, emojiDe(o.verbe, f), classe, `${f?.nom || id}${allie ? ' (' + (etat.sieges[o.siege]?.nom || o.siege) + ')' : ''} — ${attend ? 'attend : ' + o.quand + ' — ' : ''}${o.verbe.libelle}${o.but ? ' : ' + o.but : ''} (ordre du tour ${o.tour})`, attend);
    }
    const dessiner = (liste, couleur, idDe) => liste.forEach((o, i) => {
      if (!couleur && cours.modif === i) return; // en cours de modification : dessiné comme ordre en cours
      const id = idDe(o);
      const sur = forces.get(id)?.a_bord_de || id;
      compte.set(sur, (compte.get(sur) || 0) + 1);
      const t = traceDe(id, o);
      const genre = flecheDe(o.verbe && typeof o.verbe === 'object' ? o.verbe : o.verbe, forces.get(id));
      const duChef = !couleur && !verrou && o.par === 'chef';
      if (t) { svg('path', { class: `trace-ordre f-${genre}${duChef ? ' du-chef' : ''}`, d: chemin(t), style: couleur ? `stroke:${couleur}` : null }, gTracesOrdres); if (genre !== 'tenir') pointe(t, 'ordre', couleur); }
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
    $('bloc-observations').hidden = arbitre;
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
    $('redaction').hidden = true;
    $('boutons-rendre').hidden = true;
    $('question').hidden = true;
    $('compteur').textContent = `tour ${partie.tour}`;
    $('etat-feuille').innerHTML = Object.entries(etat.sieges).map(([j, info]) => {
      const f = etat.feuilles[j];
      return `<h3 class="titre-joueur" style="color:${info.couleur}">${esc(info.nom)}</h3>` + (f
        ? `<p class="etat-allie">Rendue le ${new Date(f.rendu_le).toLocaleString('fr-FR')}${f.rendu_par === 'ia' ? " par l'IA" : ''}</p><ol class="ordres-arbitre" data-siege="${esc(j)}" style="list-style:none;padding:0;display:grid;gap:8px;--moi:${info.couleur}">${f.ordres.map((o, i) => carteOrdre(o, i, { lecture: true })).join('')}</ol>${(f.avertissements || []).map((a) => `<p class="avert">${esc(a)}</p>`).join('')}`
        : '<p class="etat-allie">Feuille pas encore rendue.</p>');
    }).join('');
    $('etat-feuille').addEventListener('click', (e) => {
      const li = e.target.closest('.carte-ordre'), ol = e.target.closest('ol[data-siege]');
      if (li && ol) montrerOrdre(etat.feuilles[ol.dataset.siege].ordres[Number(li.dataset.i)]);
    });
  }

  // ---------------------------------------------------------------- le fil du MJ
  let nbMessages = -1;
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
  function majDestinataire() {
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
    const servies = new Set(ordres.map((o) => o.unite));
    return [...propositionsVivantes().values()].filter((pr) => !sorts[pr.id] && !(pr.action === 'ajouter' && servies.has(pr.unite)));
  }
  const trouverProposition = (id) => { let t = null; for (const m of dernierFil) for (const pr of m.carte?.ajouter || []) if (pr.id === id) t = pr; return t; };
  const noterSort = (id, valeur) => { sorts[id] = valeur; envoyer(api('conseil'), 'POST', { sort: { id, valeur } }).catch(() => {}); };
  // Une proposition devient un ordre du brouillon (elle n'est pas rendue pour autant).
  function versOrdre(pr) {
    const f = forces.get(pr.unite);
    const iq = phase.moments.findIndex((m) => m.toLowerCase() === String(pr.quand || '').toLowerCase());
    const connu = !pr.verbe.libre && f && verbesPour(f).some((v) => v.id === pr.verbe.id);
    return { ...vide(), unite: pr.unite, verbe: connu ? pr.verbe.id : 'autre', verbeLibre: connu ? '' : pr.verbe.libelle,
      lieu: pr.lieu || null, cible: pr.cible || null, axe: pr.lieu && f?.x != null ? calculerAxe(pr.unite, [pr.lieu.x, pr.lieu.y]) : null,
      quand: iq >= 0 ? String(iq) : pr.quand ? 'autre' : '0', quandLibre: iq >= 0 ? '' : pr.quand || '', but: pr.but || '', condition: pr.condition || '', par: 'chef', risque: pr.risque || '', modif: null };
  }
  // L'ordre du brouillon qu'une proposition « remplacer » ou « retirer » vise (par sa clef, sinon par son rang).
  const indexVise = (pr) => { const i = ordres.findIndex((o) => o.cle && o.cle === pr.ordre_cle); return i >= 0 ? i : (pr.ordre && ordres[pr.ordre - 1] ? pr.ordre - 1 : -1); };
  // Pourquoi on ne peut pas valider (chaîne vide : on peut).
  function empechement(pr) {
    if (pr.action !== 'ajouter' && indexVise(pr) >= 0) return '';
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
  const inscritSeul = (m) => m.de === 'conseiller' && m.pour === siege && m.tour === partie.tour && m.genre !== 'reaction' && m.genre !== 'ouverture' && m.mode !== 'proposer';      // à l'ouverture d'un tour il propose, il n'inscrit pas
  function inscrireOrdresDuChef() {
    if (lectureSeule() || arbitre) return 0;
    const vivantes = propositionsVivantes();
    let n = 0;
    for (const m of dernierFil) {
      if (!inscritSeul(m)) continue;
      for (const pr of m.carte?.ajouter || []) {
        if (sorts[pr.id] || vivantes.get(pr.id) !== pr || pr.hors_limite) continue;
        let i = pr.action === 'ajouter' ? ordres.findIndex((o) => o.unite === pr.unite) : indexVise(pr);
        if (pr.action !== 'ajouter' && i < 0) { noterSort(pr.id, "l'ordre visé n'est plus dans la feuille"); continue; }
        if (pr.action === 'ajouter' && i < 0 && ordres.length >= limite) continue;      // feuille pleine : elle reste en proposition
        if (!n) memoriser('ordres inscrits par le chef des armées');
        if (pr.action === 'retirer') ordres.splice(i, 1);
        else { const { modif, ...o } = versOrdre(pr); if (i >= 0) ordres[i] = { ...o, cle: ordres[i].cle }; else ordres.push(o); }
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
    const i = pr.action === 'ajouter' ? -1 : indexVise(pr);
    memoriser(`${pr.action === 'retirer' ? 'retrait validé' : pr.action === 'remplacer' ? 'modification validée' : 'proposition validée'} (${pr.unite_nom})`);
    if (pr.action === 'retirer' && i >= 0) ordres.splice(i, 1);
    else {
      const { modif, ...o } = versOrdre(pr);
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
  const titreProposition = (pr) => (pr.action === 'retirer' ? `Retirer l'ordre ${pr.ordre}` : pr.action === 'remplacer' ? `Modifier l'ordre ${pr.ordre} : ${pr.verbe.libelle}` : pr.verbe.libelle);
  // Dans le fil : une ligne par proposition, avec ses deux boutons. Le détail est sur la carte, au-dessus de l'unité.
  function htmlProposition(pr, vivante) {
    const f = forces.get(pr.unite), enAttente = propositionsEnAttente().includes(pr);
    const sort = sorts[pr.id] || (!vivante ? 'remplacée ou retirée' : !enAttente ? "l'unité a reçu un ordre" : '');
    const non = sort ? '' : pr.hors_limite ? "Hors limite d'ordres de la phase : il faut d'abord en retirer un." : empechement(pr);
    return `<div class="proposition${sort ? ' reglee' : ''}" data-id="${esc(pr.id)}" title="${esc([pr.lieu?.texte, pr.but, pr.risque && 'Risque : ' + pr.risque].filter(Boolean).join(' — '))}">
      <span class="tete">${pr.option ? `<b class="option">${esc(pr.option)}</b>` : ''}<span class="emoji-verbe">${esc(pr.action === 'retirer' ? '✂️' : emojiDe(pr.verbe, f))}</span> <b>${esc(pr.unite_nom)}</b> — ${esc(titreProposition(pr))}</span>
      ${sort ? `<span class="sort">${esc(sort)}</span>` : lectureSeule() ? '' : `<span class="actions"><button type="button" class="oui" data-prop="valider" ${non ? `disabled title="${esc(non)}"` : ''} aria-label="Valider">✓</button><button type="button" class="non" data-prop="supprimer" aria-label="Supprimer">✕</button><button type="button" data-prop="voir">Voir</button></span>${non ? `<span class="plein">${esc(non)}</span>` : ''}`}
    </div>`;
  }
  // La proposition en entier, avec sa raison : s'ouvre d'un clic sur sa bulle (ou « Voir » dans le fil).
  function montrerProposition(pr) {
    const f = forces.get(pr.unite), el = $('fiche'), non = empechement(pr);
    const ligne = (t, v) => (v ? `<dt>${t}</dt><dd>${esc(v)}</dd>` : '');
    el.hidden = false; el.className = 'proposee';
    el.innerHTML = `<button class="fermer" type="button" aria-label="Fermer">×</button>
      <h3>${esc(pr.action === 'retirer' ? '✂️' : emojiDe(pr.verbe, f))} ${esc(pr.unite_nom)}</h3><p>Le chef des armées propose${pr.option ? ` (option ${esc(pr.option)})` : ''} : <b>${esc(titreProposition(pr))}</b></p>
      <dl>${ligne('Où', pr.lieu?.texte)}${ligne('Quand', pr.quand)}${ligne('But', pr.but)}${ligne('Si', pr.condition)}${ligne('Risque', pr.risque)}</dl>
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
  const presentable = (m) => !!m && (m.de === 'conseiller' || m.de === 'commentateur' || (m.de === 'mj' && (m.gestes?.length > 0 || m.depeche)));
  function texteAvecGestes(m) {
    const gras = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    if (!m.gestes?.length) return gras(m.texte).replace(/\s*\[\d+\]/g, '');
    const connus = new Set(m.gestes.map((g) => g.n));
    return String(m.texte).split(/(?<=[.!?…»:;])\s+|\n+/).map((ph) => {
      const ns = [...ph.matchAll(/\[(\d+)\]/g)].map((x) => Number(x[1])).filter((n) => connus.has(n));
      const html = gras(ph).replace(/\s*\[(\d+)\]/g, (tout, n) => (connus.has(Number(n)) ? `<button type="button" class="renvoi" data-geste="${n}" aria-label="Montrer le geste ${n} sur la carte">${n}</button>` : ''));
      return ns.length ? `<span class="phrase-geste" data-gestes="${ns.join(',')}">${html}</span>` : html;
    }).join(' ');
  }
  function dessinerFil() {
    const liste = dernierFil, vivantes = propositionsVivantes();
    $('messages').innerHTML = liste.length ? liste.map((m) => {
      const conseil = m.fil === 'conseiller';
      const qui = m.de === 'parole' ? `${m.nom}${m.a ? ' → ' + m.a : ''}, de vive voix` : m.parole ? `${etat.sieges[m.de]?.nom || m.de}${m.au_nom_de ? ' (' + m.au_nom_de + ')' : ''} → ${m.vers?.nom || '?'}, de vive voix` : m.de === 'mj' ? (m.compte_rendu ? `L'arbitre — compte rendu du tour ${m.tour}` : m.depeche ? `L'arbitre — tour ${m.tour}${m.zone ? ' — ' + m.zone : ''}` : "L'arbitre") : m.de === 'commentateur' ? `Le commentateur — ${m.moment === 'avant' ? 'avant' : 'après'} le tour ${m.tour}` : m.de === 'conseiller' ? 'Le chef des armées' : m.de === 'table' ? 'La table'
        : (etat.sieges[m.de]?.nom || m.de) + (conseil ? ' → le chef des armées' : " → l'arbitre");
      const classe = m.de === 'parole' ? 'de-personnage' + (m.silence ? ' silence' : '') : m.parole ? 'de-moi vers-parole' : m.de === 'mj' ? (m.compte_rendu ? 'compte-rendu de-arbitre' : 'de-arbitre') : m.de === 'commentateur' ? 'du-commentateur' : m.de === 'conseiller' ? 'du-conseiller' : m.de === 'table' ? 'de-table' : 'de-moi ' + (conseil ? 'vers-conseiller' : 'vers-arbitre');
      const ajoutees = m.carte?.ajouter || [];
      const encore = ajoutees.filter((pr) => vivantes.get(pr.id) === pr && !sorts[pr.id]);
      const props = ajoutees.length ? `<div class="propositions"><span class="pose">${inscritSeul(m) ? `⚔ ${ajoutees.length > 1 ? 'Ses ordres, inscrits' : 'Son ordre, inscrit'} dans la feuille (« ↶ Annuler » ou un mot pour corriger) :` : `${ajoutees.length} proposition${ajoutees.length > 1 ? 's posées' : ' posée'} sur la carte, au-dessus de ${ajoutees.length > 1 ? 'nos unités' : "l'unité"} :`}</span>${ajoutees.map((pr) => htmlProposition(pr, vivantes.get(pr.id) === pr)).join('')}`
        + (encore.length > 1 && !lectureSeule() ? '<span class="actions tout"><button type="button" class="oui" data-prop="tout-valider">✓ Tout valider</button><button type="button" class="non" data-prop="tout-supprimer">✕ Tout supprimer</button></span>' : '') + '</div>' : '';
      const retraits = m.carte?.retirer?.length ? `<span class="retraits">Retiré de la carte : ${esc(m.carte.retirer.join(', '))}</span>` : '';
      const designe = m.surbrillance?.length ? `<span class="designe" title="Cliquez pour rallumer sur la carte">${m.de === 'conseiller' ? '📍' : '👉'} ${m.surbrillance.filter((e) => e.nom).slice(0, 5).map((e) => `<b class="ton-${esc(e.ton)}">${esc(e.nom)}</b>`).join(' · ')}</span>` : '';
      return `<li class="${classe}${presentable(m) || m.surbrillance?.length ? ' rallumable' : ''}" data-quand="${esc(m.quand)}"><span class="qui">${esc(qui)}</span>${presentable(m) ? texteAvecGestes(m) : esc(m.texte).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}${designe}${retraits}${props}</li>`;
    }).join('') : "<li class=\"vide\">Rien encore. L'arbitre y rend ses comptes rendus et répond aux questions ; le chef des armées y répond à vos consignes, inscrit ses ordres dans la feuille, et ce qu'il désigne s'allume sur la carte.</li>";
    if (arbitre && !liste.length) $('messages').innerHTML = "<li class=\"vide\">La tribune : le commentateur y parle quand une partie se joue « tout en IA ». Il voit les deux camps ; on ne l'entend qu'ici.</li>";
  }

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
    const recaler = (r) => {
      if (!r || r.poste || (r.genre !== 'unite' && r.genre !== 'observation') || !postesDe.has(r.id)) return;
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
        svg('path', { class: `${cl} g-${g.type}`, 'data-n': g.n, d: chemin(t), style: delai }, gGestes);
        const b = t[t.length - 1], a = t[Math.max(0, t.length - 2)], mi = t[Math.floor((t.length - 1) / 2)], mj = t[Math.ceil((t.length - 1) / 2)];
        const angle = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
        if (g.type === 'fleche') marque(b[0], b[1], `<path class="bout" d="M-2 0L-18 -8L-18 8Z" transform="rotate(${angle.toFixed(1)})"/>`, 'bout');
        else { marque(t[0][0], t[0][1], '<circle class="borne" r="4"/>', 'borne'); marque(b[0], b[1], '<circle class="borne" r="4"/>', 'borne'); }
        marque((mi[0] + mj[0]) / 2, (mi[1] + mj[1]) / 2, numero(0, legende ? -14 : 0) + mot(legende, 0, 6), 'legende');
        points.push([g.de.x, g.de.y]);
      } else if (g.type === 'rond') marque(g.sur.x, g.sur.y, `<circle class="rond" r="24"/>${numero(20, -20)}${mot(g.texte, 0, 40)}`, 'rond');
      else if (g.type === 'croix') marque(g.sur.x, g.sur.y, `<path class="croix" d="M-12 -12L12 12M-12 12L12 -12"/>${numero(16, -16)}${mot(g.texte, 0, 30)}`, 'croix');
      else if (g.type === 'etiquette') marque(g.sur.x, g.sur.y, `${numero(0, -30)}${mot(g.texte, 0, -12)}<path class="tige" d="M0 -3L0 0"/>`, 'etiquette');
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
    let cour = [];
    let gras = false;      // un passage en gras peut enjamber deux phrases (« **A. Daemon porte le coup.** ») : on le referme et on le rouvre
    for (let ph of String(m.texte || '').split(/(?<=[.!?…»])\s+|\n+/)) {
      if (!ph.trim()) continue;
      const impair = (ph.match(/\*\*/g) || []).length % 2 === 1;
      if (gras) ph = /^\s*[-*]\s/.test(ph) ? ph.replace(/^(\s*[-*]\s+)/, '$1**') : '**' + ph;
      gras = gras !== impair;
      if (gras) ph += '**';
      cour.push(ph);
      const ns = [...ph.matchAll(/\[(\d+)\]/g)].map((x) => Number(x[1])).filter((n) => connus.has(n));
      if (ns.length) { segs.push({ phrases: cour, ns, ancre: ancreGeste(connus.get(ns[0])) }); cour = []; }
    }
    if (cour.length) {
      const lieu = (m.carte?.ajouter || []).find((p) => p.lieu)?.lieu, montre = (m.surbrillance || []).find((e) => e.x != null);
      const ancre = m.de !== 'conseiller' && montre ? montre : lieu ? { genre: null, nom: lieu.texte, x: lieu.x, y: lieu.y } : objectif();
      segs.push({ phrases: cour, ns: [], ancre });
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
      el.className = `parole${moi ? ' de-moi' : ''}${m.de === 'mj' ? ' de-arbitre' : m.de === 'commentateur' ? ' de-commentateur' : ''}${anime ? ' arrive' : ''}`;
      if (anime) el.style.animationDelay = (i * 0.55).toFixed(2) + 's';
      el.dataset.gestes = seg.ns.join(',');
      const dit = seg.phrases.map((ph) => {
        const h = esc(ph).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\s*\[\d+\]/g, '');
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
  const cleVu = `wpr-compte-rendu-${siege}`;
  const deLArbitre = (m) => m?.de === (arbitre ? 'commentateur' : 'mj');
  const noterVu = (quand) => { try { if (quand && quand > (localStorage.getItem(cleVu) || '')) localStorage.setItem(cleVu, quand); } catch { /* stockage refusé */ } };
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
    paroles.forEach((q, k) => q.el.classList.toggle('courante', k === i));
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
      ${deroule.message.de === 'mj' ? '<button type="button" data-d="dire" title="Poser une question à l\'arbitre sur ce passage, à la voix ou au clavier" aria-label="Poser une question à l\'arbitre sur ce passage">🎙</button>' : lectureSeule() && !verrou ? '' : `<button type="button" class="oui" data-d="oui" title="D'accord (↑)" aria-label="D'accord">✓</button>
      <button type="button" class="non" data-d="non" title="Non (↓)" aria-label="Non">✗</button>
      <button type="button" data-d="dire" title="Répondre à ce passage, à la voix ou au clavier" aria-label="Répondre à ce passage">🎙</button>`}
      <button type="button" class="suite" data-d="apres" title="${fin ? (n ? 'Terminer et envoyer mes réponses' : 'Terminer') : 'Passer à la suite (→)'}">${fin ? (n ? `Envoyer (${n})` : 'Fin') : '→'}</button>`;
    p.el.append(pied);
    p.el.querySelector('.aide-touches')?.remove();
    p.el.insertAdjacentHTML('beforeend', `<div class="aide-touches">${deroule.message.de === 'commentateur' ? 'En direct de la tribune · ← → passer · Échap quitter' : deroule.message.de === 'mj' ? "L'arbitre présente le tour · ← → passer · Échap quitter" : '← → ou Entrée passer · ↑ d’accord · ↓ non · Espace micro · Échap quitter'}</div>`);
    pied.addEventListener('click', (e) => {
      const d = e.target.closest('button')?.dataset.d;
      if (d === 'avant') montrerPassage(i - 1);
      else if (d === 'apres') montrerPassage(i + 1);
      else if (d === 'oui' || d === 'non') { deroule.reactions.set(i, { ...(deroule.reactions.get(i) || {}), avis: d }); montrerPassage(i + 1 < paroles.length ? i + 1 : i); }
      else if (d === 'dire') direAuPassage(i);
    });
    placerParoles(); setTimeout(placerParoles, 480);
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
    const { message, reactions } = deroule, lignes = [], montre = [];
    if (deLArbitre(message)) noterVu(envoyerReponses ? message.quand : dernierFil.filter(deLArbitre).at(-1)?.quand);      // Échap : tout est tenu pour lu
    for (const [i, r] of [...reactions.entries()].sort((a, b) => a[0] - b[0])) {
      const seg = paroles[i]?.seg; if (!seg) continue;
      const extrait = seg.phrases.join(' ').replace(/\s*\[\d+\]/g, '');
      lignes.push(`- Sur « ${extrait.length > 110 ? extrait.slice(0, 109) + '…' : extrait} » : ${[r.avis === 'oui' ? "d'accord" : r.avis === 'non' ? 'non' : '', r.texte].filter(Boolean).join(' — ')}`);
      if (seg.ancre.genre) montre.push({ genre: seg.ancre.genre, id: seg.ancre.id });
    }
    deroule = null; $('zone-carte').classList.remove('deroule');
    document.dispatchEvent(new CustomEvent('paroles-fin'));
    for (const el of document.querySelectorAll('#zone-carte .courant')) el.classList.remove('courant');
    if (envoyerReponses && lignes.length) {
      try { await envoyer(api('chat'), 'POST', { texte: (message.de === 'mj' ? 'Mes questions sur le compte rendu, passage par passage :\n' : 'Mes réponses, passage par passage :\n') + lignes.join('\n'), a: message.de === 'mj' ? 'mj' : 'conseiller', montre }); await majFil(); if (deroule) return; }
      catch (err) { $('etat-fil').textContent = err.message; }
    }
    const suivant = envoyerReponses ? fileDeroules.shift() : (fileDeroules.length = 0, null);      // Échap vide la file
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
      try { await envoyer(api('chat'), 'POST', { texte, a: 'conseiller', montre: a.genre ? [{ genre: a.genre, id: a.id }] : [], reponse_a: dit }); await majFil(); }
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
    for (const p of paroles) {
      const [sx, sy] = carte.versEcran(p.x, p.y), w = p.el.offsetWidth, h = p.el.offsetHeight;
      p.lien.style.display = p.point.style.display = w ? '' : 'none';
      if (!w) continue;
      const cands = [];
      for (let k = 0; k < 7; k++) cands.push([sx + 22, sy - h - 16 - k * 46], [sx - w - 22, sy - h - 16 - k * 46], [sx + 22, sy + 16 + k * 46], [sx - w - 22, sy + 16 + k * 46]);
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
  const dernierDuConseiller = () => [...dernierFil].reverse().find(presentable);      // le dernier message qui se présente sur la carte

  $('messages').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-prop]');
    const li = e.target.closest('li[data-quand]');
    const msg = dernierFil.find((x) => x.quand === li?.dataset.quand);
    const renvoi = e.target.closest('.phrase-geste, .renvoi');
    if (renvoi && msg) {
      if (msg !== messageAllume || gestesEffaces) allumer(msg, 'garder');
      const ns = (renvoi.dataset.gestes || renvoi.dataset.geste || '').split(',').map(Number), pts = [];
      for (const g of msg.gestes || []) if (ns.includes(g.n)) for (const r of [g.de, g.vers, g.sur, ...(g.secteurs || [])]) if (r) pts.push([r.x, r.y]);
      if (pts.length) { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), pres = !km && auChateau(pts), mg = pres ? Math.max(75, (Math.max(...xs) - Math.min(...xs)) * 0.22) : Math.max(350, (Math.max(...xs) - Math.min(...xs)) * 0.3); glisserVers(Math.min(...xs) - mg, Math.min(...ys) - mg, Math.max(...xs) + mg, Math.max(...ys) + mg, pres); }
      for (const n of ns) vifGeste(n, true);
      return;
    }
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

  async function majFil() {
    const f = await lire(api('chat'));
    $('fil-camp').textContent = arbitre ? '· la tribune' : `· camp des ${f.camp}`;
    $('question').hidden = arbitre;
    conseillerOffert = !!f.conseiller;
    majVoix(f.parole);
    choix.hidden = !conseillerOffert;
    barreModes.hidden = !conseillerOffert || lectureSeule();
    if (!conseillerOffert) destinataire = 'mj';
    majDestinataire();
    if (conseillerOffert && (modeConseil !== f.mode || !Object.keys(modesOfferts).length)) { modesOfferts = f.modes || {}; modeConseil = f.mode; dessinerModes(); }
    const quoi = { mj: "L'arbitre résout le tour", ia: "L'IA adverse joue", question: "L'arbitre répond à une question", conseil: 'Le chef des armées réfléchit', parole: 'On vous a entendu, la réponse vient' }[f.occupe_a] || "L'arbitre est occupé";
    $('etat-fil').textContent = f.mj_occupe ? `${quoi}…` + (f.occupe_a === 'conseil' || f.occupe_a === 'parole' ? '' : ' votre demande attendra son tour.')
      : f.lanceur_actif ? '' : 'Lancement automatique coupé (lanceur.json) : la demande est notée dans le fil, la réponse viendra quand on le lancera.';
    if (f.messages.length === nbMessages) return;
    // Ce qui vient d'arriver et se joue sur la carte, dans l'ordre : les dépêches de l'arbitre (zone par zone), son
    // compte rendu s'il n'a pas envoyé de dépêches ce tour-là, et le dernier message du chef des armées.
    const dejaLa = new Set(dernierFil.map((m) => m.quand)), premiere = nbMessages < 0;
    const aDepeches = (t) => f.messages.some((m) => m.depeche && m.tour === t);
    const seJoue = (m) => presentable(m) && !(m.compte_rendu && aDepeches(m.tour));
    let nouveaux = premiere || PHOTO ? [] : f.messages.filter((m) => !dejaLa.has(m.quand) && seJoue(m));
    const chefs = nouveaux.filter((m) => m.de === 'conseiller');
    nouveaux = nouveaux.filter((m) => m.de !== 'conseiller' || m === chefs.at(-1));
    // l'arbitre : ce que ce poste n'a pas encore vu se joue une fois (la page se recharge au changement de tour)
    if (premiere) {
      const mjs = f.messages.filter((m) => deLArbitre(m) && seJoue(m));
      let vu = null; try { vu = localStorage.getItem(cleVu); } catch { /* stockage refusé */ }
      if (mjs.length) nouveaux = vu ? mjs.filter((m) => m.quand > vu) : mjs.filter((m) => m.tour === mjs.at(-1).tour);
    }
    if (PHOTO) nouveaux = [];      // en photo, aucun compte rendu ne se déroule sur la carte
    nbMessages = f.messages.length;
    dernierFil = f.messages;
    sorts = { ...(f.sorts || {}), ...sorts };
    inscrireOrdresDuChef();
    dessinerFil();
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
    try { await envoyer(api('chat'), 'POST', { texte, a: destinataire === 'parole' ? 'parole' : conseillerOffert ? destinataire : 'mj', vers: $('choix-interlocuteur').value, montre: montres.filter((r) => texte.includes(`« ${r.nom} »`)).map((r) => ({ genre: r.genre, id: r.id })) }); montres = []; $('texte-question').value = ''; if (destinataire !== 'parole') destinataire = 'conseiller'; await majFil(); }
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
      const texte = !replie ? '' : cote === 'fil' ? (nonLus ? String(nonLus) : '') : (($('compteur').textContent.match(/\d+\s*\/\s*\d+/) || $('compteur').textContent.match(/\d+/) || [''])[0]);
      pastille.hidden = !texte; pastille.textContent = texte;
      b.classList.toggle('attention', cote === 'fil' && replie && nonLus > 0);
    }
    $('replier-fil').textContent = replis.fil ? '›' : '‹';
    $('replier-fil').setAttribute('aria-expanded', String(!replis.fil));
    $('replier-fil').title = replis.fil ? 'Déplier le fil' : 'Replier le fil';
    $('replier-panneau').textContent = replis.panneau ? '‹' : '›';
    $('replier-panneau').setAttribute('aria-expanded', String(!replis.panneau));
    $('pastille-titre-panneau').textContent = replis.panneau ? $('compteur').textContent : '';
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

  // ------------------------------------------------------------ légende
  const legende = document.createElement('details');
  legende.id = 'legende';
  const verbesVus = new Map();
  for (const liste of Object.values(verbesDePhase)) for (const v of liste) if (!verbesVus.has(v.id)) verbesVus.set(v.id, v);
  legende.innerHTML = `<summary>Légende</summary>
    <h4>Les traits</h4>
    <ul class="traits">
      <li><svg width="54" height="10"><line x1="2" y1="5" x2="52" y2="5" class="trace-ordre"/></svg> ordre retenu (trait plein)</li>
      <li><svg width="54" height="10"><line x1="2" y1="5" x2="52" y2="5" class="trace-ordre propose"/></svg> proposition du chef des armées, pas encore inscrite (pointillé pâle)</li>
      <li><svg width="54" height="10"><line x1="2" y1="5" x2="52" y2="5" class="trace-ordre ancien"/></svg> ordre des tours passés, encore en cours</li>
      ${Object.entries(cfg.fleches || {}).map(([id, f]) => `<li><svg width="54" height="10"><line x1="2" y1="5" x2="52" y2="5" class="trace-ordre f-${id}"/></svg> <b>${esc(f.nom)}</b> — ${esc(f.sens)}</li>`).join('')}
    </ul>
    <h4>Les icônes des ordres (${esc(phase.nom)})</h4>
    <ul class="icones">${[...verbesVus.values()].map((v) => `<li><span class="emoji-verbe">${esc(v.emoji || '')}</span> ${esc(v.libelle)}</li>`).join('')}</ul>
    <h4>Sur la carte</h4>
    <ul class="icones"><li>👑 la place du chef</li><li>🐎 🛶 🐉 un messager en route</li><li>📍 un lieu dont parle le chef des armées</li><li>⚔ un ordre inscrit par le chef des armées</li>${Object.entries(cfg.equipements || {}).map(([n, e]) => `<li>${esc(e.emoji)} ${esc(n)}</li>`).join('')}</ul>`;
  $('panneau').appendChild(legende);

  // ------------------------------------------------------------ départ
  majListes();
  majRedaction();
  majFeuille();
  majFil().catch(() => {});
  cadre(km ? 'tout' : 'forces');
  requestAnimationFrame(() => { $('chargement').hidden = true; });

  // Le tour a-t-il changé ? L'IA ou le MJ travaillent-ils ? On regarde de temps en temps.
  const signature = (e) => JSON.stringify([e.partie.tour, e.partie.phase, e.partie.mode, arbitre ? e.tour_etat.rendues : !!e.tour_etat.rendues[siege], !!e.tour_etat.auto]);
  async function surveiller() {
    try {
      const e = await lire(api('etat'));
      if (signature(e) !== signature(etat)) return location.reload();
      etat.tour_etat = e.tour_etat;
      majEtatTour();
      // La feuille a changé sur le serveur sans passer par cette page (le même siège ouvert ailleurs, où le chef des
      // armées a inscrit ses ordres) : on la reprend, sauf si l'on a ici un changement pas encore enregistré.
      if (!lectureSeule() && e.brouillon) {
        const serveur = JSON.stringify(e.brouillon.ordres || []), ici = JSON.stringify(ordres);
        if (serveur !== ici && ici === synchro) {
          ordres = (e.brouillon.ordres || []).filter((o) => forces.get(o.unite)?.a_moi).slice(0, limitePhase || 80);
          synchro = JSON.stringify(ordres);
          if (cours.modif != null) cours = vide();
          majRedaction(); majFeuille(); majAnnuler();
        }
      }
      await majFil();
    } catch { /* serveur momentanément absent */ }
  }
  setInterval(surveiller, 6000);

  // pour le débogage et les essais depuis la console
  window.__table = { carte, reseau, rattacher, etat, get ordres() { return ordres; }, get cours() { return cours; } };
}
