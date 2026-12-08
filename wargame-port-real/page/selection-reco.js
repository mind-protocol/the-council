// La reconnaissance d'avant la bataille, dans la page de sélection : une fois les deux armées scellées, ce panneau
// fait décider des prises (tuer ou retourner), montre le rapport des éclaireurs et des espions, puis ouvre le
// redéploiement (un tiers des pions au plus). Les règles et les étapes sont au serveur : outils/reconnaissance.mjs.
// S'accroche à page/selection.js par window.__selection, comme page/selection-conseil.js.
import { svg } from './carte.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const siege = (new URLSearchParams(location.search).get('joueur') || '').toLowerCase();
const API = (suite = '') => `/api/reconnaissance${suite}?joueur=${encodeURIComponent(siege)}`;
const appel = async (url, options) => {
  const r = await fetch(url, { cache: 'no-cache', ...options });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erreur || `Erreur ${r.status}`);
  return j;
};
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

if (siege) (window.__selection ? demarrer() : window.addEventListener('selection-prete', demarrer, { once: true }));

function demarrer() {
  const S = window.__selection, boite = $('reco');
  if (!S || !boite) return;
  let etat = null, phase = null, marques = [], signature = '', redeploiementOuvert = false, deplaces = 0, erreur = '';
  const brouillon = {};      // id de prise → la décision en cours de saisie

  const nomAutre = (pub) => Object.entries(phase?.camps || {}).filter(([c]) => c !== S.camp).map(([, x]) => x.nom).join(', ') || "l'adversaire";
  const voir = (x, y) => { if (x != null) S.carte.definirVue(x, y, Math.max(S.carte.vue.k, 0.16)); };

  // ---- la carte : ce que les éclaireurs ont vu, où ils ne sont pas rentrés, où l'on a pris quelqu'un
  function marquer() {
    for (const m of marques) S.carte.retirerMarque(m);
    marques = [];
    const poser = (x, y, classe, texte, rayon = 11) => {
      if (x == null) return;
      const m = S.carte.marque(S.carte.gDessus, x, y);
      m.el.setAttribute('class', 'marque-reco ' + classe);
      svg('circle', { r: rayon }, m.el);
      const t = svg('text', { y: -rayon - 5, 'text-anchor': 'middle' }, m.el); t.textContent = texte;
      marques.push(m);
    };
    for (const p of etat?.prises || []) poser(p.x, p.y, 'prise', 'Éclaireurs pris');
    for (const e of etat?.rapport?.eclaireurs || []) {
      if (!e.rentre) { poser(e.x, e.y, 'perdu', 'Pas rentrés'); continue; }
      for (const v of e.vus) poser(v.x, v.y, 'vu', `${v.nom}${v.detail ? ' · ' + v.detail : ''}`, 9);
    }
  }

  // ---- les prises à décider
  function formulairePrise(p) {
    const b = brouillon[p.id] ||= { sort: 'tuer', montre: [], fausses: [], faux: {} };
    const tete = p.genre === 'eclaireur'
      ? `<p>Votre piquet (${esc(p.par_lieu || 'posé là')}) a pris <strong>un parti d'éclaireurs</strong> : ${esc(p.lieu)}. <button type="button" class="lien" data-voir="${p.x},${p.y}">Voir</button></p>`
      : `<p>Votre chasseur a pris <strong>un espion</strong> qui cherchait : <strong>${esc(p.sujet_nom)}</strong>.<br><small>La vérité : ${esc(p.vrai.length ? p.vrai.map((l) => `${l.nombre} × ${l.nom}`).join(', ') : 'vous n\'en avez pas')}.</small></p>`;
    const sorts = `<div class="sorts"><label><input type="radio" name="sort-${p.id}" value="tuer" ${b.sort === 'tuer' ? 'checked' : ''}> Le tuer <small>l'ennemi saura qu'il n'est pas rentré</small></label>
      <label><input type="radio" name="sort-${p.id}" value="retourner" ${b.sort === 'retourner' ? 'checked' : ''}> Le retourner <small>il rentre avec le rapport que vous dictez</small></label></div>`;
    let dicte = '';
    if (b.sort === 'retourner' && p.genre === 'eclaireur') {
      const vrais = p.en_vue.length ? `<fieldset><legend>Ce qu'il a vraiment vu, et que vous lui laissez dire</legend>${p.en_vue.map((v) => `<label><input type="checkbox" data-montre="${esc(v.id)}" ${b.montre.includes(v.id) ? 'checked' : ''}> ${esc(v.nom)} <small>${esc(v.detail)} · ${esc(v.lieu)}</small></label>`).join('')}</fieldset>` : '<p><small>Il n\'avait rien de vrai sous les yeux.</small></p>';
      const selects = Array.from({ length: etat.fausses_max || 3 }, (_, i) => `<select data-fausse="${i}" aria-label="Fausse troupe ${i + 1}"><option value="">— aucune —</option>${p.choix.map((c) => `<option value="${esc(c.ref)}" ${b.fausses[i] === c.ref ? 'selected' : ''}>${esc(c.nom)}${c.detail ? ` (${esc(c.detail)})` : ''}</option>`).join('')}</select>`).join('');
      dicte = `${vrais}<fieldset><legend>Ce qu'il invente : des troupes qui n'existent pas, près de votre piquet</legend>${selects}</fieldset><p><small>Sans rien cocher ni inventer, il rapporte « rien vu ».</small></p>`;
    }
    if (b.sort === 'retourner' && p.genre === 'espion') {
      dicte = `<fieldset><legend>La fausse réponse : combien d'unités de chaque sorte</legend>${p.choix.map((c) => `<label class="nombre"><input type="number" min="0" max="9" value="${Number(b.faux[c.ref]) || 0}" data-faux="${esc(c.ref)}"> ${esc(c.nom)}</label>`).join('')}</fieldset><p><small>Tout à zéro : il rapporte « rien de tel ».</small></p>`;
    }
    return `<article class="prise" data-prise="${esc(p.id)}">${tete}${sorts}${dicte}</article>`;
  }
  const decisionDe = (p) => {
    const b = brouillon[p.id] || { sort: 'tuer' };
    if (b.sort !== 'retourner') return { sort: 'tuer' };
    return p.genre === 'eclaireur'
      ? { sort: 'retourner', montre: b.montre, fausses: b.fausses.filter(Boolean).map((ref) => ({ ref })) }
      : { sort: 'retourner', faux: Object.entries(b.faux).filter(([, n]) => Number(n) > 0).map(([ref, n]) => ({ ref, nombre: Number(n) })) };
  };

  // ---- le rapport
  function rapport() {
    const r = etat.rapport; if (!r) return '';
    const ecl = r.eclaireurs.map((e) => `<li class="${e.rentre ? '' : 'perdu'}"><button type="button" class="lien" data-voir="${e.x},${e.y}">${esc(e.nom)}</button> <small>${esc(e.lieu)}</small>${
      !e.rentre ? '<p><strong>Pas rentrés.</strong> L\'ennemi garde cet endroit.</p>' : e.vus.length ? `<ul>${e.vus.map((v) => `<li><button type="button" class="lien" data-voir="${v.x},${v.y}">${esc(v.nom)}</button> <small>${esc([v.detail, v.lieu].filter(Boolean).join(' · '))}</small></li>`).join('')}</ul>` : '<p>Rien vu à portée.</p>'}</li>`).join('');
    const esp = r.espions.map((e) => `<li class="${e.rentre ? '' : 'perdu'}"><strong>${esc(e.question || e.sujet_nom)}</strong><p>${e.rentre ? esc(e.texte) : '<strong>Pas rentré.</strong> L\'ennemi garde ce secret.'}</p></li>`).join('');
    const pris = (etat.prises || []).map((p) => `<li>${p.genre === 'eclaireur' ? `Éclaireurs ennemis pris : ${esc(p.lieu)} <button type="button" class="lien" data-voir="${p.x},${p.y}">Voir</button>` : `Espion ennemi pris : il cherchait « ${esc(p.sujet_nom)} »`} <small>${p.decision?.sort === 'retourner' ? 'retourné' : 'tué'}</small></li>`).join('');
    return `${ecl ? `<h4>Vos éclaireurs</h4><ul class="rapport">${ecl}</ul>` : '<p><small>Vous n\'aviez pas posé d\'éclaireurs.</small></p>'}
      ${esp ? `<h4>Vos espions</h4><ul class="rapport">${esp}</ul>` : ''}
      ${pris ? `<h4>Ce que vous avez pris</h4><ul class="rapport">${pris}</ul>` : ''}`;
  }

  function dessiner() {
    if (!etat?.etape) { boite.hidden = true; return; }
    boite.hidden = false;
    const moi = etat.public?.camps?.[S.camp] || {}, autres = Object.entries(etat.public?.camps || {}).filter(([c]) => c !== S.camp);
    const attente = (quoi) => autres.map(([c, x]) => (x.en_cours ? `les ${c} : ${x.en_cours}` : quoi(x, c))).join(', ');
    let titre = 'Reconnaissance', corps = '', bandeau = '';
    if (etat.etape === 'pieces') { corps = `<p>Les deux armées sont scellées. ${esc(nomAutre())} envoie ses éclaireurs et pose ses piquets.</p>`; bandeau = 'Armées scellées — les éclaireurs partent.'; }
    if (etat.etape === 'prises') {
      titre = 'Vos prises';
      if (!etat.prises.length) { corps = '<p>Vos piquets et vos chasseurs n\'ont pris personne.</p>'; bandeau = `Reconnaissance — ${attente((x) => (x.prises_decidees ? 'ont décidé' : 'décident de leurs prises'))}.`; }
      else if (etat.prises_decidees || !etat.decide) { corps = `<p>${pluriel(etat.prises.length, 'prise')} : ${etat.prises_decidees ? 'décidé.' : 'votre chef en décide.'}</p>`; bandeau = `Prises décidées — ${attente((x) => (x.prises_decidees ? 'ont décidé' : 'décident encore'))}.`; }
      else { corps = `${etat.prises.map(formulairePrise).join('')}<button type="button" id="reco-decider" class="principal">Décider</button>`; bandeau = 'À vous : décidez du sort de vos prises.'; }
    }
    if (etat.etape === 'redeploiement' || etat.etape === 'close') {
      titre = 'Le rapport de vos éclaireurs';
      const R = etat.redeploiement || {};
      const pied = etat.etape === 'close' ? '<p><strong>La partie s\'installe…</strong></p>'
        : R.pret ? `<p><strong>Vous êtes prêt.</strong> ${esc(attente((x) => (x.pret ? 'prêts' : 'redéploient encore')))}.</p>`
        : etat.decide ? `<div class="redeploiement"><p><strong>Redéploiement.</strong> Vous pouvez déplacer <strong>${R.max}</strong> pions au plus (un tiers de l'armée) : glissez-les sur la carte. <span id="reco-compte">${deplaces} déplacé${deplaces > 1 ? 's' : ''}</span>.</p><p><small>Ce rapport date de la veille : l'ennemi redéploie lui aussi, sans que vous le voyiez.</small></p><button type="button" id="reco-pret" class="principal">Prêt : commencer la partie</button></div>`
        : '<p>Votre chef redéploie l\'armée.</p>';
      corps = rapport() + pied;
      bandeau = etat.etape === 'close' ? 'La partie s\'installe…' : R.pret ? `Prêt — ${attente((x) => (x.pret ? 'prêts' : 'redéploient encore'))}.` : 'Rapport reçu : redéployez, puis dites-vous prêt.';
    }
    $('sceau-etat').textContent = bandeau;
    boite.innerHTML = `<h3>${esc(titre)}</h3>${erreur ? `<p class="erreur">${esc(erreur)}</p>` : ''}${corps}`;
  }

  // ---- les gestes
  boite.addEventListener('click', async (ev) => {
    const v = ev.target.closest('[data-voir]');
    if (v) { const [x, y] = v.dataset.voir.split(',').map(Number); if (Number.isFinite(x)) voir(x, y); return; }
    if (ev.target.id === 'reco-decider') {
      if (!confirm('Décider ? Le sort de vos prises ne changera plus.')) return;
      try { erreur = ''; etat = await appel(API('/prises'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decisions: Object.fromEntries(etat.prises.map((p) => [p.id, decisionDe(p)])) }) }); signature = ''; }
      catch (e) { erreur = e.message; }
      dessiner();
    }
    if (ev.target.id === 'reco-pret') {
      if (!confirm('Prêt ? Votre armée ne bougera plus avant le premier tour.')) return;
      try { erreur = ''; etat = await appel(API('/pret'), { method: 'POST' }); S.redeployer(null); redeploiementOuvert = false; signature = ''; }
      catch (e) { erreur = e.message; }
      dessiner();
    }
  });
  boite.addEventListener('change', (ev) => {
    const art = ev.target.closest('[data-prise]'); if (!art) return;
    const b = brouillon[art.dataset.prise];
    if (ev.target.name?.startsWith('sort-')) { b.sort = ev.target.value; dessiner(); return; }
    if (ev.target.dataset.montre) { b.montre = b.montre.filter((id) => id !== ev.target.dataset.montre); if (ev.target.checked) b.montre.push(ev.target.dataset.montre); }
    if (ev.target.dataset.fausse != null) b.fausses[Number(ev.target.dataset.fausse)] = ev.target.value;
    if (ev.target.dataset.faux) b.faux[ev.target.dataset.faux] = Number(ev.target.value) || 0;
  });

  // ---- le suivi : page/selection.js nous dit quand la reconnaissance a commencé, puis on relit l'état
  async function relire() {
    let e;
    try { e = await appel(API()); } catch { return; }
    const s = JSON.stringify([e.etape, e.public, e.prises_decidees, e.redeploiement?.pret, e.rapport && 1]);
    etat = e;
    if (e.etape === 'redeploiement' && e.decide && !e.redeploiement.pret && !redeploiementOuvert) {
      redeploiementOuvert = true;
      S.redeployer({ max: e.redeploiement.max, origine: e.redeploiement.origine, surChangement: (n) => { deplaces = n; const c = $('reco-compte'); if (c) c.textContent = `${n} déplacé${n > 1 ? 's' : ''}`; } });
    }
    if (s === signature) return;      // rien de neuf : on ne redessine pas un formulaire en cours de saisie
    signature = s;
    marquer(); dessiner();
  }
  window.addEventListener('reconnaissance', (ev) => { phase = ev.detail; relire(); });
}
