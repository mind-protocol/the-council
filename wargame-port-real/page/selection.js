// La sélection et le placement (seconde partie) : on achète en glissant du catalogue sur la carte, on déplace en
// reglissant, on revend en ramenant au catalogue. La carte est celle de la table (page/carte.js), les pions sont
// les mêmes SVG ; les règles (prix, zones, places à bord) sont dans page/selection-regles.js, que le serveur relit.
import { Carte, svg } from './carte.js';
import { creerRattacheur, normaliserSecteur } from './geo.js';
import { poserChateau } from './chateau.js';
import { chargerTours, tourProche, poserTours, nomTour, accrocheMur, surLeRempart } from './tours-rempart.js';
import { quantiteDe, prixDe, texteprix, coutDe, prixDesUnites, prixDuSuivant, hommesDe, placesDe, detailDe, refusDePose, refusDEmbarquer, refusDAttacher } from './selection-regles.js';
import { rayonDe, sujetDe } from './reconnaissance-regles.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);
const siege = (params.get('joueur') || '').toLowerCase();
const lire = async (url, options) => {
  const r = await fetch(url, { cache: 'no-cache', ...options });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.erreur || `Erreur ${r.status}`), { donnees: j });
  return j;
};
const API = `/api/selection?joueur=${encodeURIComponent(siege)}`;

// LE CHOIX DU SIÈGE (/api/siege-choisi). Le siège qu'on prend passe à l'humain et les souverains de l'autre camp à l'IA :
// c'est ici, et non dans partie.json, qu'on dit qui joue quoi. Ouvrir la page avec ?joueur=<siège> prend ce siège.
async function prendreSiege(id) {
  const c = await lire('/api/siege-choisi').catch(() => null);
  if (!c?.ouverte || !c.sieges?.[id]) return;      // partie commencée, ou siège inconnu : la suite le dira
  if (c.a_faire || c.sieges[id].tenu_par === 'ia') await lire(`/api/siege-choisi?joueur=${encodeURIComponent(id)}`, { method: 'POST' });
}
let reglerAuSiege = async () => {};
async function accueil(e) {
  console.error(e);
  $('selection').hidden = true; $('accueil').hidden = false;
  const c = await lire('/api/siege-choisi').catch(() => null);
  const s = c?.sieges || e.donnees?.sieges || {};
  const autreCamp = (x) => [...new Set(Object.values(s).filter((y) => y.camp !== x.camp).map((y) => y.nom.split(' ').slice(-2).join(' ')))].join(', ');
  const dit = (x) => (!c?.ouverte ? '' : c.a_faire ? ` — vous le jouez, l'IA tient ${esc(autreCamp(x) || "l'autre camp")}`
    : x.tenu_par === 'ia' ? " — tenu par l'IA" : ' — tenu par un joueur');
  $('liste-sieges').innerHTML = Object.entries(s).map(([id, x]) => `<a href="?joueur=${esc(id)}" data-prendre="${esc(id)}"><strong>${esc(x.nom)}</strong><span>${esc(x.role || '')} · camp des ${esc(x.camp)}${dit(x)}</span></a>`).join('');
  $('liste-sieges').onclick = async (ev) => {
    const a = ev.target.closest('a[data-prendre]');
    if (!a) return;
    ev.preventDefault();
    try { await prendreSiege(a.dataset.prendre); await reglerAuSiege(a.dataset.prendre); location.href = a.href; }
    catch (err) { $('manque').hidden = false; $('manque').textContent = err.message; }
  };
  // LES RÉGLAGES DE LA PARTIE, dès cet écran. La taille s'enregistre tout de suite (elle vaut pour les deux camps) ; la
  // difficulté part avec le siège qu'on prend, puisqu'elle vaut pour le camp d'en face. Le spectateur n'a pas de camp d'en face.
  const g = await lire('/api/selection/reglages').catch(() => null);
  const T = $('accueil-taille'), D = $('accueil-difficulte'), M = $('accueil-mode-mj'), note = $('reglages-accueil-note');
  const spectateur = !!c?.choix?.spectateur;
  if (g && c?.ouverte) {
    $('reglages-accueil').hidden = false;
    T.value = g.taille; D.value = spectateur ? 'normale' : g.difficulte || 'normale'; M.value = g.mode_mj || 'classique';
    T.disabled = !g.modifiable; D.disabled = !g.modifiable || spectateur;
    M.disabled = !g.mode_modifiable;
    note.textContent = g.raison || (spectateur ? 'Spectateur : la difficulté ne joue pas, les deux camps sont à l’IA. Changer la taille fait refaire les armées.'
      : 'La taille vaut pour les deux camps. La difficulté vaut pour le camp d’en face du siège que vous prenez ; elle ne joue pas pour un spectateur. Tous les budgets reçoivent +10 %.');
    T.onchange = async () => {
      T.disabled = true;
      try { await lire('/api/selection/reglages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ taille: T.value }) }); note.textContent = 'Taille enregistrée.'; }
      catch (err) { note.textContent = err.message || 'Réglage refusé.'; }
      T.disabled = false;
    };
    M.onchange = async () => {
      M.disabled = true;
      try { await lire('/api/selection/reglages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode_mj: M.value }) }); note.textContent = `Mode ${M.value === 'rp' ? 'RP' : 'classique'} enregistré.`; }
      catch (err) { note.textContent = err.message || 'Mode refusé.'; }
      M.disabled = false;
    };
  }
  reglerAuSiege = async (id) => {
    if (!g || !g.modifiable || $('reglages-accueil').hidden) return;
    try { await lire(`/api/selection/reglages?joueur=${encodeURIComponent(id)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ taille: T.value, difficulte: D.value, mode_mj: M.value }) }); }
    catch (err) { console.error(err); }      // refusé (l'autre camp est tenu par un joueur…) : l'écran de composition le dira
  };
  // LE SPECTATEUR : personne ne joue. Le choix fait, cet écran suit la préparation des deux IA, puis passe à la tribune.
  if (spectateur) return tribune();
  if (siege === 'arbitre' && c && !c.ouverte) { location.replace('/?joueur=arbitre'); return; }
  $('spectateur').hidden = !c?.a_faire;
  $('option-souffleur').hidden = !c?.a_faire;
  $('mode-souffleur').checked = !!c?.choix?.souffleur;
  $('spectateur').onclick = async () => {
    $('spectateur').disabled = true;
    try {
      if (g?.modifiable) await lire('/api/selection/reglages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ taille: T.value, difficulte: 'normale', mode_mj: M.value }) }).catch(() => null);
      D.value = 'normale'; D.disabled = true;
      await lire(`/api/siege-choisi?joueur=spectateur${$('mode-souffleur').checked ? '&souffleur=1' : ''}`, { method: 'POST' }); tribune();
    }
    catch (err) { $('spectateur').disabled = false; $('manque').hidden = false; $('manque').textContent = err.message; }
  };
  if (siege || !Object.keys(s).length) { $('manque').hidden = false; $('manque').textContent = e.message; }
}
// L'attente du spectateur : /api/composition ne dit que des étapes, jamais rien d'une armée.
function tribune() {
  $('liste-sieges').hidden = true; $('spectateur').hidden = true; $('option-souffleur').hidden = true; $('manque').hidden = true; $('question-siege').hidden = true;
  const z = $('tribune-attente'); z.hidden = false;
  const depuis = Date.now(), ETAPES = { pieces: 'les éclaireurs partent', prises: 'chaque camp trie ce qu’il a pris', redeploiement: 'les rapports sont rendus : chaque camp redéploie', close: 'la reconnaissance est finie' };
  let cleAffichee = '';
  const ligne = (etat, texte) => `<li class="${etat}">${esc(texte)}</li>`;
  const voir = async () => {
    let e = null;
    try { e = await lire('/api/composition'); } catch { /* la table redémarre peut-être : on réessaie */ }
    if (e && !e.ouverte && !e.choix?.souffleur) { z.innerHTML = '<p class="actif">La partie est installée : en tribune…</p>'; location.replace('/?joueur=arbitre'); return; }
    if (e) {
      const camps = Object.entries(e.camps || {}), r = e.reconnaissance, lignes = [];
      for (const [camp, x] of camps) lignes.push(ligne(x.scellee ? 'fait' : x.en_cours ? 'en-cours' : 'attente',
        `Les ${camp} (${x.nom}) : ${x.scellee ? 'armée composée, placée et scellée' : x.en_cours ? 'l’IA compose et place son armée…' : x.attend_le_lanceur ? 'les IA sont coupées (lanceur.json)' : 'en attente'}`));
      lignes.push(ligne(!e.toutes_scellees ? 'attente' : r?.etape === 'close' ? 'fait' : 'en-cours',
        `Les éclaireurs : ${!e.toutes_scellees || !r ? 'après les deux armées' : ETAPES[r.etape] || r.etape}${r ? camps.map(([camp]) => r.camps?.[camp]?.en_cours ? ` — les ${camp} : ${r.camps[camp].en_cours}` : r.camps?.[camp]?.pret ? ` — les ${camp} sont prêts` : '').join('') : ''}`));
      lignes.push(ligne(e.installation?.erreur ? 'erreur' : 'attente', e.installation?.erreur ? `L’installation a échoué : ${e.installation.erreur}` : 'La partie s’installe, puis la tribune s’ouvre'));
      const min = Math.floor((Date.now() - depuis) / 60000), control = e.choix?.souffleur ? await lire('/api/souffleur?joueur=arbitre').catch(() => null) : null;
      if (!e.ouverte && control?.lanceur_actif) { location.replace('/?joueur=arbitre'); return; }
      const phase = control?.phase, cle = `${phase || 'spectateur'}|${e.ouverte}|${e.toutes_scellees}|${r?.etape || ''}`;
      const statut = `<h2>Vous êtes spectateur</h2><p>${control ? 'Mode souffleur actif : la partie attend votre feu vert à chaque étape.' : 'Les deux camps sont à l’IA. Cette page passe seule à la tribune.'}</p><ol>${lignes.join('')}</ol><p class="depuis">${min ? `Depuis ${min} min sur cette page.` : ''}</p>`;
      if (cle !== cleAffichee) {
        z.innerHTML = statut + (control ? `<section class="souffleur-attente"><h3>${({ pose: 'Phase de pose', eclaireur: 'Phase éclaireur', partie: 'Partie prête' })[phase] || 'Phase'}</h3><p>${phase === 'pose' ? 'Donnez vos consignes de placement avant de lancer les deux camps.' : phase === 'eclaireur' ? 'Donnez vos consignes pour la reconnaissance avant de la lancer.' : control.composition_ouverte ? 'La reconnaissance est terminée. Le lancement de la partie attend vos consignes.' : `La partie attend vos consignes pour le tour ${control.tour}.`}</p><label>Consigne à <select id="souffleur-cible">${(control.cibles || []).map((s) => `<option value="${esc(s.id)}">${esc(s.nom)} — ${esc(s.camp)}</option>`).join('')}</select></label><textarea id="souffleur-texte" rows="3" maxlength="1200" placeholder="Votre consigne privée à ce souverain…"></textarea><div><button type="button" id="souffleur-envoyer">Envoyer la consigne</button><button type="button" id="souffleur-continuer" class="principal">${phase === 'partie' && !control.composition_ouverte ? 'Lancer un tour' : 'Continuer'}</button></div><p id="souffleur-etat" aria-live="polite"></p><ul>${(control.messages || []).slice(-4).map((m) => `<li><b>${esc(m.cible_nom)}</b> · ${esc(m.phase)} : ${esc(m.texte)}</li>`).join('')}</ul></section>` : '');
        cleAffichee = cle;
        if (control) {
          $('souffleur-envoyer').onclick = async () => { const texte = $('souffleur-texte').value.trim(); if (!texte) return; try { await lire('/api/souffleur?joueur=arbitre', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'message', vers: $('souffleur-cible').value, texte }) }); $('souffleur-texte').value = ''; $('souffleur-etat').textContent = 'Consigne privée enregistrée.'; } catch (err) { $('souffleur-etat').textContent = err.message; } };
          $('souffleur-continuer').onclick = async () => { $('souffleur-continuer').disabled = true; try { await lire('/api/souffleur?joueur=arbitre', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'continuer' }) }); $('souffleur-etat').textContent = 'Étape lancée.'; } catch (err) { $('souffleur-etat').textContent = err.message; $('souffleur-continuer').disabled = false; } };
        }
      } else {
        const p = z.querySelector('h2'); if (p) p.nextElementSibling?.replaceWith(Object.assign(document.createElement('p'), { textContent: control ? 'Mode souffleur actif : la partie attend votre feu vert à chaque étape.' : 'Les deux camps sont à l’IA. Cette page passe seule à la tribune.' }));
        const ol = z.querySelector('ol'); if (ol) ol.innerHTML = lignes.join('');
      }
    }
    setTimeout(voir, 3000);
  };
  voir();
}
(siege ? prendreSiege(siege) : Promise.resolve()).then(demarrer).catch(accueil);

async function demarrer() {
  const d = await lire(API);
  // Le budget de l'ARMÉE : celui du camp, moins ce que les atouts achetés en retirent (plus ce que des handicaps rendent).
  const budgetCamp = d.budget;
  let reserveAtouts = d.composition.reserve_atouts || 0, achatsAtouts = d.composition.achats || [];
  Object.defineProperty(d, 'budget', { get: () => Math.round((budgetCamp - reserveAtouts) * 10) / 10 });
  let fige = !!(d.lecture_seule || d.composition.scellee);      // lieutenant, ou armée scellée : on regarde, on ne change rien
  document.body.classList.toggle('fige', fige);
  const F = d.fichiers;
  const [fond, bati, dSecteurs, dReperes] = await Promise.all([F.fond, F.bati, F.secteurs, F.reperes].map((f) => lire('/' + f)));
  document.body.dataset.camp = d.camp;
  $('selection').hidden = false;
  const zones = d.zones, B = zones.emprise;
  const entrees = new Map(d.catalogue.map((e) => [e.ref, e]));
  const secteurs = dSecteurs.secteurs.map(normaliserSecteur);
  const rattacher = creerRattacheur({ secteurs, reperes: dReperes.reperes, anneau: fond.rempart?.anneau || null, eau: zones.eau });
  let unites = d.composition.unites;      // { id, ref, quantite, x, y, a_bord_de, attache_a, joueur }
  const parId = (id) => unites.find((u) => u.id === id);
  const E = (u) => entrees.get(u.ref);
  const cout = () => coutDe(unites, entrees);
  const nomDe = (u) => E(u).nom;
  const prixTexte = (p, e) => (p === 0 && e?.gratuits ? 'gratuit' : texteprix(p));
  // Le redéploiement d'après le rapport (page/selection-reco.js l'ouvre) : { max, origine: { id: [x, y] }, surChangement }.
  // L'armée est scellée ; seuls les pions déjà posés bougent, un tiers au plus, et rien ne s'achète ni ne se vend.
  let redep = null;
  const deplaces = () => (redep ? unites.filter((u) => redep.origine[u.id] && (u.x !== redep.origine[u.id][0] || u.y !== redep.origine[u.id][1])) : []);

  // ------------------------------------------------------------------ bandeau
  $('siege').innerHTML = `<span class="pastille" style="--c:${esc(d.siege.couleur)}"></span><span><strong>${esc(d.siege.nom)}</strong> <small>· camp des ${esc(d.camp)}, ${d.role === 'defenseur' ? 'défenseur' : 'attaquant'}</small></span>`;
  $('budget-total').textContent = d.budget;
  if (d.points_mobilises?.total > 0) {
    const m = d.points_mobilises;
    const ligne = $('points-mobilises');
    ligne.hidden = false;
    ligne.textContent = `Déjà comptés : ${String(m.total).replace('.', ',')} pts (Vhagar ${String(m.vhagar).replace('.', ',')} ; renforts ${String(m.renforts).replace('.', ',')})`;
  }
  // Les réglages de la partie : taille (les deux camps) et difficulté (le camp d'en face). Un changement refait le compte du
  // budget côté serveur ; la page se recharge pour le reprendre partout.
  if (d.reglages) {
    const g = d.reglages, T = $('reglage-taille'), D = $('reglage-difficulte'), M = $('reglage-mode-mj');
    $('reglages-partie').hidden = false;
    T.value = g.taille; D.value = g.pour === d.camp ? g.difficulte : 'normale';
    M.value = g.mode_mj || 'classique';
    T.disabled = !g.modifiable; D.disabled = !g.modifiable || !g.difficulte_reglable || g.difficulte_des_autres;
    M.disabled = !g.mode_modifiable;
    const base = d.budget_de_base != null ? ` Avec taille et difficulté normales, votre camp a ${String(d.budget_de_base).replace('.', ',')} points disponibles${d.points_mobilises?.total > 0 ? ` après déduction des ${String(d.points_mobilises.total).replace('.', ',')} points déjà mobilisés` : ''}.` : '';
    T.title = (g.raison || 'Petite : 30 % de points en moins pour les deux camps. Grande : 30 % en plus. Tous les budgets reçoivent aussi +10 %.') + base;
    D.title = g.raison || (g.difficulte_des_autres ? 'L’autre camp a réglé la difficulté.' : !g.difficulte_reglable ? 'La difficulté ne se règle que contre un camp tenu par l’IA.' : 'Facile : le camp d’en face a 30 % de points en moins. Difficile : 30 % en plus. Tous les budgets reçoivent aussi +10 %.');
    const regler = async (corps) => {
      T.disabled = D.disabled = true;
      try { await lire(`/api/selection/reglages?joueur=${encodeURIComponent(siege)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }); location.reload(); }
      catch (e) { alert(e.message || 'Réglage refusé.'); location.reload(); }
    };
    T.addEventListener('change', () => regler({ taille: T.value }));
    D.addEventListener('change', () => regler({ difficulte: D.value }));
    M.addEventListener('change', () => regler({ mode_mj: M.value }));
  }
  // ------------------------------------------------------------------ la carte
  const carte = new Carte($('carte'), { fond, bati, bornes: B, genre: 'ville', zoomMax: 8 });
  const voirTout = () => carte.cadrer(B[0], B[1], B[2], B[3], 10);
  const voirVille = () => { const r = fond.rempart.anneau, xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); carte.cadrer(Math.min(...xs) - 500, Math.min(...ys) - 500, Math.max(...xs) + 500, Math.max(...ys) + 500, 10); };
  voirTout();
  $('tout-voir').onclick = voirTout; $('voir-ville').onclick = voirVille;
  for (const b of document.querySelectorAll('#outils-carte [data-zoom]')) b.onclick = () => carte.zoomer(Number(b.dataset.zoom));

  const chemin = (anneaux) => anneaux.map((an) => 'M' + an.map((p) => p.join(' ')).join('L') + 'Z').join('');
  const lignesQuartier = (nom, largeur = 16) => {
    const lignes = [''];
    for (const mot of nom.split(/\s+/)) {
      const i = lignes.length - 1;
      if (lignes[i] && lignes[i].length + 1 + mot.length > largeur) lignes.push(mot);
      else lignes[i] += (lignes[i] ? ' ' : '') + mot;
    }
    return lignes;
  };
  let gFosse = null;
  for (const s of secteurs) {
    const el = s.contour ? svg('path', { d: chemin(s.contour), 'fill-rule': 'evenodd' }, carte.gSecteurs) : svg('circle', { cx: s.centre[0], cy: s.centre[1], r: s.rayon }, carte.gSecteurs);
    if (s.eau) el.setAttribute('class', 'eau');
    else if (s.dedans && s.nature === 'ville' && !/^(porte-|rempart-)/.test(s.id)) el.setAttribute('class', 'quartier');
    else if (s.nature === 'fosse') {
      el.setAttribute('class', 'fosse');
      gFosse ||= svg('g', { class: 'secteurs fosse-bati' }, carte.gMonde);
      gFosse.append(el);
      const centre = s.centre, k = 0.62;
      if (centre && s.contour) svg('path', { class: 'fosse-arene', d: s.contour.map((an) => 'M' + an.map(([x, y]) => `${centre[0] + (x - centre[0]) * k} ${centre[1] + (y - centre[1]) * k}`).join('L') + 'Z').join('') }, gFosse);
      for (const porte of (dSecteurs.portes || []).filter((p) => p.dedans === s.id && Number.isFinite(p.x) && Number.isFinite(p.y))) {
        const angle = centre ? Math.atan2(porte.y - centre[1], porte.x - centre[0]) * 180 / Math.PI : 0;
        const entree = svg('g', { class: 'fosse-porte', transform: `translate(${porte.x} ${porte.y}) rotate(${angle})` }, gFosse);
        svg('rect', { class: 'vantail', x: -7, y: -10, width: 14, height: 20 }, entree);
        svg('line', { class: 'battant', x1: -7, y1: 0, x2: 7, y2: 0 }, entree);
        for (const dy of [-13, 13]) svg('circle', { class: 'tour', cx: 0, cy: dy, r: 6 }, entree);
      }
    }
    if (!s.centre) continue;
    if (s.dedans && s.nature === 'ville' && !/^(porte-|rempart-)/.test(s.id)) {
      const m = carte.marque(carte.gEtiquettes, s.centre[0], s.centre[1], (k) => k >= 0.09);
      m.el.setAttribute('class', 'nom-quartier');
      const nom = s.nom.replace(/^(Le |La |Les |L')/, '').toUpperCase();
      const lignes = lignesQuartier(nom), t = svg('text', {}, m.el);
      lignes.forEach((ligne, i) => svg('tspan', { x: 0, dy: i ? 11 : -(lignes.length - 1) * 5.5 }, t).textContent = ligne);
      svg('title', {}, m.el).textContent = s.nom;
      continue;
    }
    if (s.dedans) continue;      // portes, remparts et autres secteurs intérieurs ont leurs propres repères
    const m = carte.marque(carte.gEtiquettes, s.centre[0], s.centre[1], (k) => k < 1.1 && (s.rayon > 500 || k >= 0.11));      // vue de loin, seuls les grands espaces sont nommés
    m.el.setAttribute('class', 'nom-secteur' + (s.eau ? ' eau' : ''));
    svg('text', {}, m.el).textContent = s.nom.replace(/^(Le |La |Les |L')/, '').toUpperCase();
  }
  for (const r of dReperes.reperes) {
    if (r.genre !== 'porte') continue;
    const m = carte.marque(carte.gEtiquettes, r.x, r.y, (k) => k >= 0.1);
    m.el.setAttribute('class', 'repere porte');
    svg('rect', { x: -5, y: -5, width: 10, height: 10, transform: 'rotate(45)' }, m.el);
    svg('text', { x: 9, y: 4 }, m.el).textContent = r.nom.replace(/^La /, '');
  }
  for (const r of dReperes.reperes) {
    if (r.genre === 'porte' || !Number.isFinite(r.x) || !Number.isFinite(r.y)) continue;
    const seuil = r.importance >= 3 ? 0.16 : r.importance >= 2 ? 0.3 : 0.52;
    const m = carte.marque(carte.gEtiquettes, r.x, r.y, (k) => k >= seuil);
    m.el.setAttribute('class', 'repere-lieu');
    const nom = r.nom.replace(/^(Le |La |Les |L')/, '');
    svg('text', { x: 7, y: -6 }, m.el).textContent = nom;
    svg('title', {}, m.el).textContent = r.nom;
  }

  // Les tours nommées du mur de la ville (page/tours-rempart.js) : le défenseur y poste ses troupes, ses scorpions surtout.
  let toursRempart = [];
  chargerTours(lire).then((t) => { toursRempart = t; poserTours({ carte, svg, tours: t }); dessinerPions(); });
  const postable = (e) => d.role === 'defenseur' && !!e && e.mode === 'pion' && e.famille !== 'dragons' && e.famille !== 'bateaux';
  const tourRetenue = (e, x, y) => (postable(e) ? tourProche(toursRempart, x, y) : null);
  const surLeMur = (e, x, y) => postable(e) && surLeRempart(fond.rempart?.anneau, x, y);      // dans la ville, au pied du mur

  // Le Donjon Rouge : le même plan que sur la table (page/chateau.js), avec ce que ce camp en connaît (/api/chateau).
  // Ses règles de dessin sont dans style.css, que cette page ne charge pas : on n'en reprend que celles du château.
  // Sans plan, la sélection se passe de lui.
  lire(`/api/chateau?joueur=${encodeURIComponent(siege)}`).then(async (dChateau) => {
    const feuille = new CSSStyleSheet();
    feuille.replaceSync(await (await fetch('/page/style.css', { cache: 'no-cache' })).text());
    const regles = [...feuille.cssRules].filter((r) => /chateau/.test(r.selectorText || '')).map((r) => r.cssText).join('\n');
    document.head.append(Object.assign(document.createElement('style'), { id: 'style-chateau', textContent: regles }));
    poserChateau({ carte, svg, d: dChateau, classe: 'donjon-rouge' });
    lieuxChateau = (dChateau?.plan?.monde ? dChateau.plan.lieux : []).filter((l) => l.point && l.nom && !l.sans_nom && !l.ailleurs && !l.hors_plan && !['dehors', 'escalier', 'echelle'].includes(l.genre));      // comme PAS_UN_POSTE_DE_DEPART (outils/lieux-chateau.mjs)
    dessinerPions();      // les pions déjà posés au château disent leur lieu
  }).catch((e) => console.warn('Plan du château non dessiné :', e.message));

  // Le Vieux Septuaire a son plan détaillé propre : nef, logis, tour des cloches, enclos et porte.
  lire('/donnees/septuaire.json').then((plan) => {
    poserChateau({ carte, svg, d: { plan, lieux: {}, troupes: [] }, bouton: {
      id: 'bouton-septuaire-preparation', texte: '✶ Vieux Septuaire',
      titre: 'Zoomer sur les bâtiments réels du Vieux Septuaire', touche: 's',
    } });
  }).catch((e) => console.warn('Plan du Vieux Septuaire non dessiné :', e.message));

  // Le lieu du plan qu'une unité posée au château tiendra à l'installation (outils/lieux-chateau.mjs, posterALInstallation) :
  // le lieu nommé le plus proche parmi ceux que ce camp connaît ; dans le Donjon Rouge toujours, et pour le défenseur
  // jusqu'à 40 m d'un lieu quand le point tombe dans le quartier voisin (une courtine, une tour du mur). Ni dragon ni nef.
  let lieuxChateau = [];
  function lieuRetenu(e, x, y) {
    if (!lieuxChateau.length || !e || e.mode !== 'pion' || e.famille === 'dragons' || e.famille === 'bateaux' || x == null || y == null) return null;
    let mieux = null;
    for (const l of lieuxChateau) { const dl = Math.hypot(l.point[0] - x, l.point[1] - y); if (!mieux || dl < mieux.dl) mieux = { l, dl }; }
    if (rattacher(x, y).secteur?.id !== 'donjon-rouge' && (d.role !== 'defenseur' || mieux.dl > 40)) return null;
    return mieux.l;
  }
  // La pose : au château, le pion s'aimante sur le point du lieu (si ce point lui est permis) et le motif nomme le lieu.
  function poseIci(e, x, y, motif) {
    const l = lieuRetenu(e, x, y), aimante = l && !refusDePose(e, l.point[0], l.point[1], zones);
    const t = l ? null : tourRetenue(e, x, y);      // hors du château : une tour nommée du rempart, à 40 m
    if (t) { const sur = !refusDePose(e, t.x, t.y, zones); return { ou: 'carte', action: 'poser', x: Math.round(sur ? t.x : x), y: Math.round(sur ? t.y : y), motif: `${motif} — ${nomTour(t)}`, tour: t }; }
    const mur = l || !postable(e) ? null : accrocheMur(fond.rempart?.anneau, x, y);      // sinon l'aimant léger du mur, à 25 m
    if (mur && !refusDePose(e, mur[0], mur[1], zones)) return { ou: 'carte', action: 'poser', x: mur[0], y: mur[1], motif: `${motif} — sur le rempart`, rempart: true };
    return { ou: 'carte', action: 'poser', x: Math.round(aimante ? l.point[0] : x), y: Math.round(aimante ? l.point[1] : y), motif: l ? `${motif} — ${l.nom}` : motif, lieu: l };
  }

  // Les zones. Le bord de la zone du camp reste toujours visible ; pendant qu'on pose, un voile couvre ce qui est
  // interdit et un aplat vert ce qui est permis POUR CE PION (toute la zone, sa terre seule, ou son eau seule).
  const dZone = chemin(zones.zone.contour), dEau = chemin(zones.eau), G = 60000;
  const dMonde = `M${-G} ${-G}L${G} ${-G}L${G} ${G}L${-G} ${G}Z`;
  const gZones = svg('g', { class: 'zones' });
  carte.gMonde.insertBefore(gZones, carte.gSecteurs);
  const defs = svg('defs', {}, gZones);
  svg('path', { d: dZone, 'clip-rule': 'evenodd' }, svg('clipPath', { id: 'clip-zone', clipPathUnits: 'userSpaceOnUse' }, defs));
  svg('path', { class: 'zone-voile', d: dMonde + dZone, 'fill-rule': 'evenodd' }, gZones);
  const permis = {
    tout: svg('path', { class: 'zone-permis', d: dZone, 'fill-rule': 'evenodd' }, gZones),
    terre: svg('path', { class: 'zone-permis', d: dMonde + dEau, 'fill-rule': 'evenodd', 'clip-path': 'url(#clip-zone)' }, gZones),
    eau: svg('path', { class: 'zone-permis', d: dEau, 'fill-rule': 'evenodd', 'clip-path': 'url(#clip-zone)' }, gZones),
  };
  svg('path', { class: 'zone-bord', d: dZone }, gZones);
  // Ce qu'on montre pendant qu'on tient une entrée : la zone permise, et les pions sur lesquels elle peut se poser.
  function montrerPermis(e, saufId = null) {
    document.body.classList.toggle('pose', !!e);
    document.body.classList.toggle('pose-partout', !!e?.partout);      // les éclaireurs vont partout : pas de voile
    for (const [sol, el] of Object.entries(permis)) el.classList.toggle('actif', !!e && !e.partout && e.sol === sol);
    for (const [id, p] of pions) {
      const u = parId(id), eu = u && E(u);
      const possible = !!e && id !== saufId && eu && ((e.mode === 'attache' && eu.famille === 'troupes') || (e.sol === 'terre' && eu.famille === 'bateaux' && eu.hommes_par_nef > 0));
      p.el.classList.toggle('cible-possible', !!possible);
      p.el.classList.remove('cible', 'cible-refus');
    }
  }

  // ------------------------------------------------------------------ les pions
  const T = 40, pions = new Map();      // id → marque
  let portees = [];                     // les cercles de portée des éclaireurs et des piquets
  const EMOJI = { echelles: '🪜', belier: '🐏', mantelets: '🛡️', 'capitaine-de-renom': '★', commandant: '⚑', messagers: '🐎' };
  const abrege = (n) => (n >= 1000 ? `${Math.round(n / 100) / 10}k`.replace('.', ',') : String(n));
  let choisi = null;
  function dessinerPions() {
    for (const m of pions.values()) carte.retirerMarque(m);
    pions.clear();
    for (const c of portees) c.remove();
    portees = unites.filter((u) => E(u)?.reco && u.x != null).map((u) => svg('circle', { class: `portee-reco ${E(u).reco}`, cx: u.x, cy: u.y, r: rayonDe(fond.rempart?.anneau || null, u.x, u.y) }, gZones));
    // ce qui s'achète sans pion (commandants de bataille, messagers montés…) se tient « auprès du chef » : on le montre
    // en rang au-dessus du pion obligatoire du camp (une personne de préférence), pour qu'il se voie sur la carte
    const surCarte = unites.filter((u) => E(u)?.mode === 'pion' && E(u).obligatoire && !u.a_bord_de && u.x != null);
    const aupres = unites.filter((u) => E(u)?.mode === 'sans-pion');
    const hoteDuChef = surCarte.find((u) => aupres.length && E(u).joueur === aupres[0].joueur) || surCarte[0] || null;
    for (const u of unites) {
      const e = E(u);
      if (!e || e.mode !== 'pion' || u.a_bord_de || u.x == null) continue;
      const m = carte.marque(carte.gPions, u.x, u.y);
      m.ecart = true; m.ancre = u.id; m.echelle = 0.92 * (e.famille === 'dragons' ? 1.22 : 1);
      m.el.setAttribute('class', 'pion' + (u.id === choisi ? ' choisi' : ''));
      m.el.setAttribute('data-prise', '1'); m.el.setAttribute('data-id', u.id);
      m.el.setAttribute('tabindex', '0'); m.el.setAttribute('role', 'button');
      const bord = unites.filter((x) => x.a_bord_de === u.id), attaches = unites.filter((x) => x.attache_a === u.id);
      m.el.setAttribute('aria-label', `${e.nom}, ${detailDe(e, u.quantite)}`);
      const chiffre = e.unite ? quantiteDe(e, u.quantite) : e.famille === 'bateaux' ? e.nefs : e.effectif;
      m.el.innerHTML = `<rect class="halo" x="${-T / 2 - 4}" y="${-T / 2 - 4}" width="${T + 8}" height="${T + 8}" rx="6"/><rect class="halo2" x="${-T / 2 - 4}" y="${-T / 2 - 4}" width="${T + 8}" height="${T + 8}" rx="6"/>`
        + `<rect x="${-T / 2}" y="${-T / 2}" width="${T}" height="${T}" fill="transparent"/><image href="/pions/${esc(e.dessin)}" x="${-T / 2}" y="${-T / 2}" width="${T}" height="${T}"/>`
        + (chiffre && e.famille !== 'dragons' ? `<g class="effectif"><rect x="-15" y="${T / 2 - 4}" width="30" height="12" rx="3"/><text y="${T / 2 + 5.5}">${abrege(chiffre)}</text></g>` : '')
        + (bord.length ? `<g class="a-bord" transform="translate(${T / 2 - 2},${-T / 2 + 2})"><circle r="8"/><text y="3.4">${bord.length}</text></g>` : '')
        + attaches.map((a, i) => `<g class="attache" transform="translate(${-T / 2 + 2 + i * 15},${-T / 2 + 2})"><circle r="7.5"/><text y="3.8">${EMOJI[a.ref] || '+'}</text></g>`).join('')
        + (u !== hoteDuChef ? '' : aupres.map((a, i) => `<g class="attache aupres" transform="translate(${-(aupres.length - 1) * 8 + i * 16},${-T / 2 - 11})"><circle r="8"/><text y="3.8">${EMOJI[a.ref] || '+'}</text></g>`).join(''));
      const titre = svg('title', {}, m.el);
      const lieuTenu = lieuRetenu(e, u.x, u.y);
      titre.textContent = `${e.nom} — ${detailDe(e, u.quantite)}${lieuTenu ? ` · au château : ${lieuTenu.nom}` : tourRetenue(e, u.x, u.y) ? ` · sur le rempart : ${tourRetenue(e, u.x, u.y).nom}` : surLeMur(e, u.x, u.y) ? ' · sur le rempart' : ''}${bord.length ? ` · à bord : ${bord.map(nomDe).join(', ')}` : ''}${attaches.length ? ` · avec : ${attaches.map(nomDe).join(', ')}` : ''}${u === hoteDuChef && aupres.length ? ` · auprès de lui : ${aupres.map(nomDe).join(', ')}` : ''}`;
      pions.set(u.id, m);
    }
    // à plusieurs souverains : ce que l'allié a posé, estompé et sans prise (il le compose de son côté)
    for (const a of d.allies_unites || []) {
      if (a.mode !== 'pion' || a.a_bord_de || a.x == null || !a.dessin) continue;
      const m = carte.marque(carte.gPions, a.x, a.y);
      m.ecart = true; m.ancre = 'allie-' + a.id; m.echelle = 0.92 * (a.famille === 'dragons' ? 1.22 : 1);
      m.el.setAttribute('class', 'pion allie');
      const coul = d.allies?.[a.joueur]?.couleur || '#888';
      m.el.innerHTML = `<image href="/pions/${esc(a.dessin)}" x="${-T / 2}" y="${-T / 2}" width="${T}" height="${T}"/><circle class="a-qui" cx="${T / 2 - 3}" cy="${-T / 2 + 3}" r="6" style="fill:${esc(coul)}"/>`;
      svg('title', {}, m.el).textContent = `${a.nom} — à ${d.allies?.[a.joueur]?.nom || a.joueur} (son armée, vous ne la composez pas)`;
      pions.set('allie-' + a.id, m);
    }
    carte.ecarter();
  }
  // l'allié compose en même temps : sa part est relue de temps en temps
  if (d.plusieurs) setInterval(async () => {
    try {
      const r = await lire(API);
      const avant = JSON.stringify(d.allies_unites || []), apres = JSON.stringify(r.allies_unites || []);
      d.partage = r.partage;
      if (avant !== apres) { d.allies_unites = r.allies_unites || []; dessinerPions(); }
    } catch { /* on réessaiera */ }
  }, 12000);

  // ------------------------------------------------------------------ le catalogue
  let onglet = d.familles[0].id;
  const quantites = new Map();      // ref → quantité réglée sur la carte du catalogue
  const qDe = (e) => quantiteDe(e, quantites.get(e.ref));
  const possede = (e) => unites.filter((u) => u.ref === e.ref).length;
  const stats = (e) => {
    const l = [];
    if (e.famille === 'dragons') { l.push(['Taille', e.taille]); if (e.cavalier) l.push(['', e.cavalier]); return l; }
    if (e.effectif) l.push(['', `${e.effectif} hommes`]);
    if (e.hommes_par_nef) l.push(['Bord', `${e.hommes_par_nef} h/nef`]);
    if (e.qualite != null) l.push(['Qualité', e.qualite]);
    if (e.moral != null) l.push(['Moral', e.moral]);
    if (e.rupture_pct != null) l.push(['Rupture', `${e.rupture_pct} %`]);
    if (e.melee != null) l.push(['Mêlée', e.melee]);
    if (e.tir) l.push(['Tir', e.tir.force ? `${e.tir.force} · ${e.tir.portee_m} m` : '—']);
    if (e.protection != null) l.push(['Prot.', e.protection]);
    if (e.structure != null) l.push(['Structure', e.structure]);
    const v = e.vitesse_kmh;
    if (v && e.famille === 'bateaux') l.push(['Voile', `${v.voile} km/h`], ['Rame', `${v.rame} km/h`]);
    else if (v && e.famille !== 'troupes') l.push(['Route', `${v.route} km/h`]);
    if (e.discret) l.push(['', 'discret']);
    return l;
  };
  function dessinerCatalogue() {
    const reste = d.budget - cout();
    $('cartes').hidden = ['atouts', 'commandants'].includes(onglet);
    $('onglet-atouts').hidden = onglet !== 'atouts'; $('onglet-commandants').hidden = onglet !== 'commandants';
    if (onglet === 'atouts' && !$('onglet-atouts').childElementCount) $('onglet-atouts').innerHTML = '<p class="vide">Les atouts — otages, porte fêlée, espions… — viendront plus tard. Rien à acheter ici pour le moment.</p>';
    $('onglets').innerHTML = d.familles.map((f) => {
      const n = unites.filter((u) => E(u)?.famille === f.id).length;
      return `<button type="button" role="tab" aria-selected="${f.id === onglet}" data-onglet="${f.id}">${esc(f.nom)}${n ? `<span class="n">${n}</span>` : ''}</button>`;
    }).join('') + `<button type="button" role="tab" aria-selected="${onglet === 'commandants'}" data-onglet="commandants">Colonnes</button>`;
    if (onglet === 'commandants') window.dispatchEvent(new CustomEvent('selection-commandants-actif'));
    if (onglet === 'atouts' || onglet === 'commandants') return;
    const liste = d.catalogue.filter((e) => e.famille === onglet);
    if (!liste.length) {
      $('cartes').innerHTML = `<p class="vide">${onglet === 'atouts' ? 'Les atouts — otages, porte fêlée, espions… — viendront plus tard. Rien à acheter ici pour le moment.' : 'Rien dans cette famille pour votre camp.'}</p>`;
      return;
    }
    $('cartes').innerHTML = liste.map((e) => {
      const q = qDe(e), p = prixDuSuivant(e, q, unites), n = possede(e), plein = !!e.exemplaires_max && n >= e.exemplaires_max, epuise = (e.unique && n > 0) || plein;
      const sujets = e.reco === 'espion' ? d.sujets?.a_espionner : e.reco === 'chasseur' ? d.sujets?.a_garder : null;
      const geste = plein ? `Vous en avez ${n} : c'est le maximum.` : epuise ? (e.obligatoire ? 'Obligatoire : déjà sur la carte.' : 'Déjà dans votre armée.') : sujets ? (e.reco === 'espion' ? 'Sa question :' : 'Le sujet qu\'il garde :') : e.partout ? 'À glisser n\'importe où sur la carte.' : e.mode === 'sans-pion' ? 'Ne se pose pas sur la carte.' : e.mode === 'attache' ? 'À glisser sur une troupe.' : e.sol === 'eau' ? 'À glisser sur l\'eau.' : e.sol === 'tout' ? 'À glisser dans votre zone.' : 'À glisser à terre, ou sur une nef.';
      return `<article class="carte-type${epuise ? ' epuise' : ''}${p > reste + 1e-9 ? ' trop-cher' : ''}" data-ref="${esc(e.ref)}" data-mode="${e.mode}">
        <img src="/pions/${esc(e.dessin)}" alt="" draggable="false">
        <div class="tete"><h3>${esc(e.nom)}</h3>${n && !e.unique ? `<span class="badge" title="Déjà achetés">× ${n}</span>` : ''}<span class="prix">${prixTexte(p, e)}</span></div>
        <ul class="stats">${stats(e).map(([k, v]) => `<li>${k ? esc(k) + ' ' : ''}<b>${esc(v)}</b></li>`).join('')}</ul>
        ${e.capacite ? `<p class="capacite">${esc(e.capacite)}</p>` : ''}
        ${e.aptitudes.length || e.faiblesses.length ? `<details><summary>Aptitudes et faiblesses</summary><ul>${e.aptitudes.map((a) => `<li>${esc(a)}</li>`).join('')}${e.faiblesses.map((a) => `<li class="faible">${esc(a)}</li>`).join('')}</ul></details>` : ''}
        <div class="pied">
          ${e.unite ? `<span class="pas"><button type="button" data-pas="-1" aria-label="Moins" ${q <= e.unite.min ? 'disabled' : ''}>−</button><output>${detailDe(e, q)}</output><button type="button" data-pas="1" aria-label="Plus" ${q >= e.unite.max ? 'disabled' : ''}>+</button><small>${texteprix(e.prix_unitaire)} / ${e.unite.nom}</small></span>` : ''}
          <span class="geste">${e.unite ? '' : esc(geste)}</span>
          ${sujets && !epuise ? `<select data-sujet aria-label="Sujet">${sujets.map((x) => `<option value="${esc(x.id)}">${esc(e.reco === 'espion' ? x.question : x.nom)}</option>`).join('')}</select>` : ''}
          ${epuise ? '' : e.mode === 'sans-pion' ? '<button type="button" data-acheter>Acheter</button>' : '<button type="button" data-poser title="Puis cliquer sur la carte">Poser…</button>'}
        </div>
      </article>`;
    }).join('');
  }
  $('onglets').addEventListener('click', (ev) => { const b = ev.target.closest('[data-onglet]'); if (b) { onglet = b.dataset.onglet; dessinerCatalogue(); $('cartes').scrollTop = 0; $('onglet-commandants').scrollTop = 0; } });
  $('cartes').addEventListener('click', (ev) => {
    const carteType = ev.target.closest('.carte-type'); if (!carteType) return;
    const e = entrees.get(carteType.dataset.ref);
    const pas = ev.target.closest('[data-pas]');
    if (pas) { quantites.set(e.ref, quantiteDe(e, qDe(e) + Number(pas.dataset.pas))); const haut = $('cartes').scrollTop; dessinerCatalogue(); $('cartes').scrollTop = haut; return; }
    if (ev.target.closest('[data-sujet]')) return;
    if (ev.target.closest('[data-acheter]')) { const r = refusDAchat(e, qDe(e)); if (r) return refuser(r); const sujet = carteType.querySelector('[data-sujet]')?.value; ajouter(e, qDe(e), sujet ? { sujet } : {}); return; }
    if (ev.target.closest('[data-poser]')) armer(e);
  });

  // ------------------------------------------------------------------ la liste de l'armée
  const lieuDe = (u) => {
    if (u.a_bord_de) return `à bord : ${nomDe(parId(u.a_bord_de))}`;
    if (u.attache_a) return `avec : ${nomDe(parId(u.attache_a))}`;
    if (u.sujet) return `${E(u).reco === 'espion' ? 'demande' : 'garde'} : ${sujetDe(u.sujet)?.nom.toLowerCase() || u.sujet}`;
    if (u.x == null) return E(u).mode === 'sans-pion' ? 'auprès du chef' : 'pas encore posé';
    return rattacher(u.x, u.y).texte;
  };
  function dessinerArmee() {
    const c = cout(), reste = Math.round((d.budget - c) * 10) / 10, prixU = prixDesUnites(unites, entrees);
    $('budget-total').textContent = d.budget;
    $('depense').textContent = String(Math.round(c * 10) / 10).replace('.', ',');
    $('reste').textContent = `reste ${String(reste).replace('.', ',')}`;
    $('jauge').style.width = Math.min(100, (c / d.budget) * 100) + '%';
    $('budget').classList.toggle('plein', reste < 3);
    document.querySelector('.jauge').setAttribute('aria-valuemax', d.budget); document.querySelector('.jauge').setAttribute('aria-valuenow', c);
    $('compte-armee').textContent = unites.length ? `· ${unites.length} pion${unites.length > 1 ? 's' : ''}` : '';
    const ligne = (u, dedans) => {
      const e = E(u), bord = unites.filter((x) => x.a_bord_de === u.id);
      const places = e.famille === 'bateaux' && e.hommes_par_nef ? ` <span class="places">· ${bord.reduce((s, x) => s + hommesDe(E(x), x.quantite), 0)}/${placesDe(e, u.quantite)} à bord</span>` : '';
      const allie = u.joueur && u.joueur !== siege && d.allies[u.joueur] ? ` (${d.allies[u.joueur].nom.split(' ')[0]})` : '';
      return `<li class="ligne${dedans ? ' dedans' : ''}${u.a_bord_de ? ' glissable' : ''}${u.id === choisi ? ' choisi' : ''}" data-id="${esc(u.id)}" tabindex="0">
        <img src="/pions/${esc(e.dessin)}" alt="" draggable="false"><span class="nom">${esc(e.nom)}${esc(allie)}</span>
        <span class="ou">${esc(detailDe(e, u.quantite))}${places}${detailDe(e, u.quantite) ? ' · ' : ''}${esc(lieuDe(u))}</span>
        <span class="prix">${prixTexte(prixU.get(u.id) ?? 0, e)}</span>
        <button type="button" class="vendre" title="Revendre" aria-label="Revendre ${esc(e.nom)}" ${e.obligatoire ? 'disabled' : ''}>✕</button></li>`
        + unites.filter((x) => x.a_bord_de === u.id || x.attache_a === u.id).map((x) => ligne(x, true)).join('');
    };
    let html = '';
    for (const f of d.familles) {
      const racines = unites.filter((u) => E(u)?.famille === f.id && !u.a_bord_de && !u.attache_a);
      if (racines.length) html += `<li class="famille">${esc(f.nom)}</li>` + racines.map((u) => ligne(u, false)).join('');
    }
    $('liste-armee').innerHTML = html || '<li class="vide">Rien encore. Glissez un pion du catalogue sur la carte.</li>';
    $('tout-revendre').disabled = !unites.some((u) => !E(u).obligatoire);
  }
  function choisir(id, centrer = false) {
    choisi = id;
    for (const [pid, m] of pions) m.el.classList.toggle('choisi', pid === id);
    for (const l of document.querySelectorAll('#liste-armee .ligne')) l.classList.toggle('choisi', l.dataset.id === id);
    const u = id && parId(id);
    if (!u) return;
    document.querySelector(`#liste-armee .ligne[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
    const hote = u.x != null ? u : parId(u.a_bord_de || u.attache_a);
    if (centrer && hote?.x != null) carte.definirVue(hote.x, hote.y, Math.max(carte.vue.k, 0.18));
  }
  $('liste-armee').addEventListener('click', (ev) => {
    const l = ev.target.closest('.ligne'); if (!l) return;
    if (ev.target.closest('.vendre')) return vendre(parId(l.dataset.id));
    choisir(l.dataset.id, true);
  });
  $('tout-revendre').onclick = () => {
    if (!confirm('Revendre toute l\'armée (sauf les pions obligatoires) ?')) return;
    unites = unites.filter((u) => E(u).obligatoire); change('Tout est revendu.');
  };

  // ------------------------------------------------------------------ acheter, déplacer, revendre
  let minuterieRefus = 0;
  function dire(texte, bon = false) {
    const r = $('refus');
    r.hidden = true; void r.offsetWidth;      // relance l'animation
    r.textContent = texte; r.className = bon ? 'bon' : ''; r.hidden = false;
    clearTimeout(minuterieRefus); minuterieRefus = setTimeout(() => { r.hidden = true; }, bon ? 1800 : 3600);
  }
  const refuser = (texte) => dire(texte, false);
  function refusDAchat(e, q) {
    if (e.unique && possede(e)) return `${e.nom} : un seul.`;
    if (e.exemplaires_max && possede(e) >= e.exemplaires_max) return `${e.nom} : ${e.exemplaires_max} au plus.`;
    const manque = cout() + prixDuSuivant(e, q, unites) - d.budget;
    if (manque > 1e-9) return `Budget dépassé : il manque ${texteprix(Math.round(manque * 10) / 10)}.`;
    return null;
  }
  function nouvelId(e) {
    const second = d.plusieurs && d.partage && Object.keys(d.partage)[0] !== siege;
    const base = `${d.camp[0]}2-${second ? siege + '-' : ''}${e.ref.replace(':', '-')}`;
    let n = 1; while (parId(`${base}-${n}`)) n++;
    return `${base}-${n}`;
  }
  function ajouter(e, q, place) {
    const u = { id: nouvelId(e), ref: e.ref, quantite: e.unite ? q : 1, x: null, y: null, a_bord_de: null, attache_a: null, joueur: siege, ...place };
    unites.push(u); choisi = u.id;
    change(`${e.nom} : ${prixDesUnites(unites, entrees).get(u.id) ? `acheté pour ${texteprix(prixDe(e, q))}` : 'gratuit'}.`);
  }
  function vendre(u) {
    if (fige) return;
    const e = E(u);
    if (e.obligatoire) return refuser(`${e.nom} est obligatoire : on ne le laisse pas.`);
    if (unites.some((x) => x.a_bord_de === u.id)) return refuser(`${e.nom} : débarquez d'abord ce qui est à bord.`);
    const avec = unites.filter((x) => x.attache_a === u.id);      // ce qui est attaché à une troupe part avec elle
    const rendu = [u, ...avec].reduce((s, x) => s + prixDe(E(x), x.quantite), 0);
    unites = unites.filter((x) => x !== u && !avec.includes(x));
    if (choisi === u.id) choisi = null;
    change(`${e.nom} revendu : ${texteprix(rendu)} rendus.`);
  }
  function change(message) {
    dessinerPions(); dessinerCatalogue(); dessinerArmee();
    if (message) dire(message, true);
    sauver();
  }

  // Où le pointeur se trouve, et ce qu'y lâcher ferait. `g` : { entree, quantite, unite } (unite = null pour un achat).
  function evaluer(g, cx, cy) {
    const sous = document.elementsFromPoint(cx, cy);
    const e = g.entree;
    if (redep) {
      if (!g.unite || !sous.some((el) => el.id === 'carte' || el.closest?.('#carte'))) return { ou: 'ailleurs', neutre: true };
      const o = redep.origine[g.unite.id];
      if (!o) return { ou: 'carte', refus: 'Ce pion ne se redéploie pas.' };
      const rc = $('carte').getBoundingClientRect(), [x, y] = carte.versMonde(cx - rc.left, cy - rc.top).map(Math.round);
      const r = refusDePose(e, x, y, zones);
      if (r) return { ou: 'carte', refus: r };
      if (deplaces().filter((u) => u.id !== g.unite.id).length >= redep.max) return { ou: 'carte', refus: `Vous avez déjà déplacé ${redep.max} pions : ramenez-en un à sa place d'abord.` };
      return poseIci(e, x, y, 'Redéployer ici');
    }
    if (sous.some((el) => el.closest?.('#catalogue'))) {
      if (!g.unite) return { ou: 'catalogue', neutre: true };
      if (e.obligatoire) return { ou: 'catalogue', refus: `${e.nom} est obligatoire : on ne le laisse pas.` };
      if (unites.some((x) => x.a_bord_de === g.unite.id)) return { ou: 'catalogue', refus: 'Débarquez d\'abord ce qui est à bord.' };
      return { ou: 'catalogue', action: 'vendre', motif: `Revendre : ${texteprix(prixDe(e, g.quantite))} rendus` };
    }
    if (!sous.some((el) => el.id === 'carte' || el.closest?.('#carte'))) return { ou: 'ailleurs', neutre: true };
    if (!g.unite) { const r = refusDAchat(e, g.quantite); if (r) return { ou: 'carte', refus: r }; }
    const elPion = sous.map((el) => el.closest?.('.pion[data-id]')).find((el) => el && el.dataset.id !== g.unite?.id);
    const cible = elPion && parId(elPion.dataset.id), ec = cible && E(cible);
    if (e.mode === 'attache') {
      if (!cible) return { ou: 'carte', refus: 'Se pose sur une troupe, pas sur le terrain.' };
      const r = refusDAttacher(e, cible, unites, entrees, g.unite?.id);
      return r ? { ou: 'carte', refus: r, cible } : { ou: 'carte', action: 'attacher', cible, motif: `Avec : ${ec.nom}` };
    }
    if (cible && ec.famille === 'bateaux' && e.sol === 'terre') {
      const r = refusDEmbarquer(e, g.quantite, cible, unites, entrees, g.unite?.id);
      return r ? { ou: 'carte', refus: r, cible } : { ou: 'carte', action: 'embarquer', cible, motif: `À bord : ${ec.nom}` };
    }
    const rc = $('carte').getBoundingClientRect();
    const [x, y] = carte.versMonde(cx - rc.left, cy - rc.top);
    const r = refusDePose(e, x, y, zones);
    if (r) return { ou: 'carte', refus: r };
    return poseIci(e, x, y, g.unite ? 'Déplacer ici' : `Acheter : ${prixTexte(prixDuSuivant(e, g.quantite, unites), e)}`);
  }
  function appliquer(g, v) {
    if (v.refus) return refuser(v.refus);
    if (!v.action) return;
    const e = g.entree;
    if (v.action === 'vendre') return vendre(g.unite);
    const place = v.action === 'poser' ? { x: v.x, y: v.y, a_bord_de: null, attache_a: null } : v.action === 'embarquer' ? { x: null, y: null, a_bord_de: v.cible.id, attache_a: null } : { x: null, y: null, a_bord_de: null, attache_a: v.cible.id };
    if (!g.unite) { ajouter(e, g.quantite, place); if (v.lieu) dire(`${e.nom} : acheté, au château — ${v.lieu.nom}.`, true); else if (v.tour) dire(`${e.nom} : acheté, sur le rempart — ${v.tour.nom}.`, true); else if (v.rempart) dire(`${e.nom} : acheté, sur le rempart.`, true); return; }
    Object.assign(g.unite, place); choisi = g.unite.id;
    change(v.action === 'poser' ? (v.lieu ? `${e.nom} : au château — ${v.lieu.nom}.` : v.tour ? `${e.nom} : sur le rempart — ${v.tour.nom}.` : v.rempart ? `${e.nom} : sur le rempart.` : null) : v.action === 'embarquer' ? `${e.nom} : à bord de ${nomDe(v.cible)}.` : `${e.nom} : avec ${nomDe(v.cible)}.`);
  }

  // ---- le glisser-déposer (pointeur) : du catalogue, d'un pion de la carte, ou d'une ligne « à bord » de la liste
  const fantome = $('fantome');
  let candidat = null, glisse = null;
  function commencer(g, ev) {
    glisse = g; annulerPose();
    fantome.querySelector('img').src = '/pions/' + g.entree.dessin;
    fantome.hidden = false;
    document.body.classList.toggle('glisse-pion', !!g.unite);
    if (g.unite) { pions.get(g.unite.id)?.el.classList.add('souleve'); $('depot-vente-prix').textContent = g.entree.obligatoire ? 'obligatoire' : `${texteprix(prixDe(g.entree, g.quantite))} rendus`; $('depot-vente').classList.toggle('interdit', !!g.entree.obligatoire); }
    montrerPermis(g.entree, g.unite?.id);
    suivre(ev);
  }
  function suivre(ev) {
    fantome.style.transform = `translate(${ev.clientX}px, ${ev.clientY}px)`;
    const v = evaluer(glisse, ev.clientX, ev.clientY);
    fantome.className = v.refus ? 'refus' : v.action === 'vendre' ? 'vendre' : v.action ? 'ok' : '';
    fantome.querySelector('.motif').textContent = v.refus || v.motif || '';
    $('depot-vente').classList.toggle('dessus', v.ou === 'catalogue');
    for (const p of pions.values()) p.el.classList.remove('cible', 'cible-refus');
    if (v.cible) pions.get(v.cible.id)?.el.classList.add(v.refus ? 'cible-refus' : 'cible');
    return v;
  }
  function finir(ev, annule = false) {
    const g = glisse; glisse = null;
    fantome.hidden = true; document.body.classList.remove('glisse-pion');
    if (g.unite) pions.get(g.unite.id)?.el.classList.remove('souleve');
    montrerPermis(null);
    if (!annule) appliquer(g, evaluer(g, ev.clientX, ev.clientY));
  }
  document.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || glisse) return;
    const carteType = ev.target.closest('.carte-type'), elPion = ev.target.closest('.pion[data-id]'), ligne = ev.target.closest('#liste-armee .ligne.glissable');
    if (carteType && !ev.target.closest('button, summary, details[open] ul')) {
      const e = entrees.get(carteType.dataset.ref);
      if (e.mode === 'sans-pion' || carteType.classList.contains('epuise')) return;
      candidat = { x: ev.clientX, y: ev.clientY, g: { entree: e, quantite: qDe(e), unite: null } };
    } else if (elPion || (ligne && !ev.target.closest('button'))) {
      const u = parId((elPion || ligne).dataset.id); if (!u) return;
      candidat = { x: ev.clientX, y: ev.clientY, g: { entree: E(u), quantite: u.quantite, unite: u }, pion: !!elPion };
    }
    if (candidat) ev.preventDefault();
  });
  window.addEventListener('pointermove', (ev) => {
    if (glisse) return void suivre(ev);
    if (candidat && Math.hypot(ev.clientX - candidat.x, ev.clientY - candidat.y) > 5) { const c = candidat; candidat = null; commencer(c.g, ev); }
  });
  window.addEventListener('pointerup', (ev) => {
    if (glisse) return finir(ev);
    if (!candidat) return;
    const c = candidat; candidat = null;
    if (!c.pion) return;
    // un simple clic sur un pion : c'est la cible d'une pose armée, sinon on le choisit
    if (arme) return appliquer(arme, evaluer(arme, ev.clientX, ev.clientY));
    choisir(c.g.unite.id);
  });
  window.addEventListener('pointercancel', (ev) => { candidat = null; if (glisse) finir(ev, true); });
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { if (glisse) finir(ev, true); annulerPose(); }
    if ((ev.key === 'Delete' || ev.key === 'Backspace') && choisi && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) { const u = parId(choisi); if (u) vendre(u); }
  });

  // ---- la pose au clic (sans glisser) : « Poser… » sur une carte du catalogue, puis un clic sur la carte
  let arme = null;
  function armer(e) {
    arme = { entree: e, quantite: qDe(e), unite: null };
    montrerPermis(e);
    $('pose-armee-texte').textContent = `${e.nom} : ${e.mode === 'attache' ? 'cliquez la troupe qui le reçoit' : 'cliquez où le poser'}.`;
    $('pose-armee').hidden = false;
  }
  function annulerPose() { if (!arme) return; arme = null; $('pose-armee').hidden = true; if (!glisse) montrerPermis(null); }
  $('pose-annuler').onclick = annulerPose;
  carte.on('clic', (x, y, ev) => {
    if (!arme) return choisir(null);
    const g = arme, v = evaluer(g, ev.clientX, ev.clientY);
    if (!v.refus && v.action) annulerPose();
    appliquer(g, v);
  });

  // ------------------------------------------------------------------ la sauvegarde
  let minuterieSauver = 0, envoi = 0;
  const heure = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  function etatSauvegarde(texte, erreur = false) { $('etat-sauvegarde').textContent = texte; $('etat-sauvegarde').classList.toggle('erreur', erreur); }
  function sauver() {
    if (redep) {
      clearTimeout(minuterieSauver);
      minuterieSauver = setTimeout(async () => {
        const moi = ++envoi;
        try {
          const r = await lire(`/api/reconnaissance/redeployer?joueur=${encodeURIComponent(siege)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ positions: unites.filter((u) => redep.origine[u.id]).map((u) => ({ id: u.id, x: u.x, y: u.y })) }) });
          if (moi === envoi) etatSauvegarde(`Redéploiement enregistré : ${r.deplaces.length} pion${r.deplaces.length > 1 ? 's' : ''} sur ${r.max}`);
        } catch (e) { if (moi === envoi) etatSauvegarde(`Non enregistré : ${e.message}`, true); }
        redep?.surChangement?.(deplaces().length);
      }, 250);
      return;
    }
    if (fige) return;
    etatSauvegarde('Enregistrement…');
    clearTimeout(minuterieSauver);
    minuterieSauver = setTimeout(async () => {
      const moi = ++envoi;
      try {
        const r = await lire(API, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ unites, achats: achatsAtouts }) });
        if (moi === envoi) etatSauvegarde(`Enregistré à ${heure(r.maj)}`);
      } catch (e) { if (moi === envoi) etatSauvegarde(`Non enregistré : ${e.message}`, true); }
    }, 350);
  }
  etatSauvegarde(d.composition.enregistree ? `Composition rechargée (enregistrée à ${heure(d.composition.maj)})` : 'Nouvelle composition');

  dessinerPions(); dessinerCatalogue(); dessinerArmee();
  // pour les essais et le débogage, rien de plus
  // ------------------------------------------------------------------ le sceau et la fin de la phase
  // /api/composition ne dit que « ouverte » et « qui a scellé » : jamais rien d'une armée. Sans cette route (lanceur d'essai), pas de sceau.
  const APIC = `/api/composition?joueur=${encodeURIComponent(siege)}`;
  // à plusieurs souverains : où en est l'allié
  const allies = (moi) => Object.entries(moi.parts || {}).filter(([s]) => s !== siege).map(([, p]) => ` ; ${p.nom.split(' ')[0]} ${p.scellee ? 'a scellé sa part' : "n'a pas encore scellé la sienne"}`).join('');
  async function suivrePhase() {
    let e;
    try { e = await lire(APIC); } catch { return; }
    if (!e.ouverte) { location.replace('/?joueur=' + encodeURIComponent(siege)); return; }      // la partie est installée : à la table
    $('sceau').hidden = false;
    const moi = e.moi || {}, autres = Object.entries(e.camps).filter(([c]) => c !== d.camp).map(([c, x]) => `les ${c} ${x.scellee ? 'ont scellé' : x.en_cours ? 'composent' : x.attend_le_lanceur ? 'attendent leur général' : "n'ont pas encore scellé"}`).join(', ');
    if (moi.scellee && !fige) { fige = true; document.body.classList.add('fige'); }
    $('sceller').hidden = !moi.compose || moi.scellee;
    if (e.reconnaissance && !e.installation?.erreur) { $('sceller').hidden = true; window.dispatchEvent(new CustomEvent('reconnaissance', { detail: e })); return; }      // page/selection-reco.js prend la suite
    $('sceau-etat').textContent = e.installation?.erreur ? `Installation impossible : ${e.installation.erreur}` : moi.scellee ? `${moi.parts ? 'Votre part est scellée' : 'Armée scellée'}${allies(moi)} — ${autres}.` : moi.compose ? `Pas encore scellée${allies(moi)} — ${autres}.` : `${e.camps[d.camp].nom} compose l'armée de votre camp — ${autres}.`;
  }
  $('sceller').addEventListener('click', async () => {
    const manque = unites.filter((u) => E(u).mode === 'pion' && u.x == null && !u.a_bord_de).length, reste = Math.round((d.budget - cout()) * 10) / 10;
    if (manque) { etatSauvegarde(`${manque} pion${manque > 1 ? 's' : ''} pas encore posé${manque > 1 ? 's' : ''}.`, true); return; }
    if (!confirm(`Sceller l'armée ? Elle ne changera plus.${reste >= 1 ? `

Il vous reste ${String(reste).replace('.', ',')} points : ils seront perdus.` : ''}`)) return;
    try {
      clearTimeout(minuterieSauver);
      await lire(API, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ unites, achats: achatsAtouts }) });
      await lire(`/api/composition/sceller?joueur=${encodeURIComponent(siege)}`, { method: 'POST' });
      etatSauvegarde('Armée scellée.');
    } catch (err) { etatSauvegarde(`Non scellée : ${(err.donnees?.erreurs || [err.message]).slice(0, 2).join(' ; ')}`, true); }
    suivrePhase();
  });
  suivrePhase(); setInterval(suivrePhase, 5000);

  // ------------------------------------------------------------------ l'onglet Atouts (page/selection-atouts.js s'y monte)
  // Le budget circule ainsi : l'onglet reçoit `budget` (celui du CAMP, entier) et rappelle `reserver` à chaque changement
  // avec ce que ses achats retirent à l'armée (comptes.budget − comptes.reste_pour_l_armee ; négatif si des handicaps
  // rendent des points). Le compteur de l'armée, les cartes « trop chères » et l'enregistrement suivent.
  const atouts = {
    conteneur: $('onglet-atouts'), role: d.role, budget: budgetCamp, camp: d.camp, achats: achatsAtouts, carte, fige: () => fige,
    reserver(points, achats = achatsAtouts) { reserveAtouts = Number(points) || 0; achatsAtouts = achats; dessinerCatalogue(); dessinerArmee(); sauver(); },
    depenseArmee: () => cout(),
  };

  // Le montage : le catalogue et les cibles viennent du serveur (/api/selection) ; chaque changement réserve des points.
  // Un serveur pas encore relancé ne les donne pas : la page lit alors le catalogue elle-même et tire de la carte ce
  // qu'elle peut (portes, secteurs, rues) ; les personnes et les dragons se saisissent en clair en attendant.
  {
    const nomS = (id) => dSecteurs.secteurs.find((s) => s.id === id)?.nom || id;
    const ciblesCarte = () => ({
      portes: (dSecteurs.portes || []).map((p) => p.nom), secteurs: dSecteurs.secteurs.map((s) => ({ id: s.id, nom: s.nom, dedans: !!s.dedans })),
      rues: (dSecteurs.liens || []).filter((l) => ['rue', 'artere', 'ruelle'].includes(l.par)).map((l) => ({ id: `${l.de}>${l.vers}`, nom: `${nomS(l.de)} — ${nomS(l.vers)}` })),
    });
    atouts.monter = () => Promise.all([import('./selection-atouts.js'), d.atouts_catalogue || lire('/donnees/atouts.json')]).then(([{ monterOngletAtouts }, catalogue]) => {
      $('onglet-atouts').replaceChildren();
      atouts.onglet = monterOngletAtouts($('onglet-atouts'), {
        catalogue, icones: '/pions/atouts/', role: d.role, budget: budgetCamp, cibles: d.atouts_cibles || ciblesCarte(), achats: achatsAtouts,
        surChangement: (achats, comptes) => { if (!fige) atouts.reserver(comptes.budget - comptes.reste_pour_l_armee, achats); },
      });
    }).catch((e) => { $('onglet-atouts').innerHTML = `<p class="vide">Les atouts n'ont pas pu être chargés : ${esc(e.message)}</p>`; });
    atouts.monter();
    // le chef des armées vient de prendre ou de rendre des atouts (déjà enregistrés par le serveur) : on remonte l'onglet
    atouts.remplacer = (achats, points) => { achatsAtouts = achats; reserveAtouts = Number(points) || 0; atouts.monter(); dessinerCatalogue(); dessinerArmee(); };
  }

  window.__selection = { carte, zones, unites: () => unites, entrees, evaluer, atouts, siege, camp: d.camp, parId, choisir: (id, centrer) => choisir(id, centrer),
    // pour page/selection-reco.js : ouvrir (ou fermer, avec null) le redéploiement d'après le rapport
    redeployer(r) { redep = r; document.body.classList.toggle('redeploie', !!r); dessinerPions(); dessinerArmee(); r?.surChangement?.(deplaces().length); },
    deplaces: () => deplaces().map((u) => u.id),
    // pour page/selection-conseil.js : le chef des armées vient de changer la composition (déjà enregistrée par le serveur)
    remplacer(nouvelles, message = '') { unites = nouvelles; choisi = null; dessinerPions(); dessinerCatalogue(); dessinerArmee(); if (message) etatSauvegarde(message); },
    choisir };
  window.dispatchEvent(new CustomEvent('selection-prete'));
}
