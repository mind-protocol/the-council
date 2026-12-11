// Les colonnes de commandants (serveur : outils/batailles-serveur.mjs, /api/batailles). Elles occupent l'onglet « Colonnes »
// du menu de gauche. On range en GLISSANT une troupe dans la colonne de son commandant ; les données conservent leur nom
// historique « batailles » pour rester compatibles avec le moteur. L'étoile désigne la troupe auprès de laquelle le
// commandant se tient. Le bouton « Ajouter » d'une colonne arme l'ajout au clic : chaque pion cliqué sur la carte entre
// dans cette colonne
// (un pion qui y est déjà en sort) ; un second clic sur le bouton, ou Échap, en sort. Sur la carte, chaque pion rangé
// porte en permanence une bordure à la couleur de sa bataille, la même que le bord gauche de la bataille dans le menu.
// Un clic sur la ligne d'une troupe la met en évidence sur la carte (la page la choisit et y recentre la carte) ; la
// croix de la ligne la revend. Ces deux gestes passent par la liste de l'armée de la page (#liste-armee, cachée tant que
// le panneau est ouvert) : même chemin que le clic sur sa ligne et que son bouton « Revendre ».
// La page à part (page/batailles.html) reste, pour le premier tour de la partie.

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const siege = (new URLSearchParams(location.search).get('joueur') || '').toLowerCase();
const API = `/api/batailles?joueur=${encodeURIComponent(siege)}`;
const API_COMMANDANTS = `/api/commandants?joueur=${encodeURIComponent(siege)}`;

const STYLE = `
#batailles-panneau { flex: 1; overflow-y: auto; margin: 0; padding: 4px 8px 10px; font-size: 13px; }
#batailles-panneau[hidden] { display: none !important; }
#batailles-panneau .regle { margin: 6px 0; color: var(--encre-douce); font-size: 12px; line-height: 1.35; }
#batailles-panneau .cmd-roster { margin: 5px 0 8px; padding: 6px; border: 1px solid var(--filet); border-radius: 6px; background: var(--papier); }
#batailles-panneau .cmd-roster > summary { cursor: pointer; font-weight: 700; }
#batailles-panneau .cmd-roster-list { display: grid; grid-template-columns: 1fr; gap: 4px; margin-top: 6px; }
#batailles-panneau .cmd-profil-carte { padding: 4px 6px; border: 1px solid var(--filet); border-radius: 5px; background: #fffdf6; }
#batailles-panneau .cmd-profil-carte > summary { cursor: pointer; display: flex; align-items: center; gap: 6px; font-size: 12px; }
#batailles-panneau .cmd-profil-carte img { width: 25px; height: 29px; object-fit: contain; }
#batailles-panneau .cmd-profil-carte small { display: block; color: var(--encre-douce); }
#batailles-panneau .cmd-profil-carte p { margin: 4px 0; font-size: 11.5px; }
#batailles-panneau .cmd-traits { color: var(--encre-douce); }
#batailles-panneau .icone-unite { width: 28px; height: 28px; object-fit: contain; pointer-events: none; }
#batailles-panneau li.sans-icone > span:first-child { width: 28px; }
#batailles-panneau .etat { float: right; color: var(--encre-douce); font-size: 12px; }
#batailles-panneau .etat.erreur, #batailles-panneau .avis { color: var(--refus, #a3182b); }
#batailles-panneau .bat { margin: 8px 0; padding: 6px; border: 1px solid var(--filet); border-left: 4px solid var(--encre); border-radius: 6px; background: #fffdf6; }
#batailles-panneau .bat.libres { border-left-color: var(--filet); border-style: dashed; background: transparent; }
#batailles-panneau .bat.nouvelle { border-style: dashed; border-left-style: dashed; text-align: center; color: var(--encre-douce); padding: 12px 6px; background: transparent; }
#batailles-panneau .bat.dessus { outline: 2px solid #c9a24d; background: #fbf3dc; }
#batailles-panneau .tete { display: flex; gap: 6px; align-items: center; margin-bottom: 4px; }
#batailles-panneau .tete input { flex: 1; min-width: 0; font: inherit; font-weight: 700; color: inherit; background: transparent; border: 1px solid transparent; border-radius: 4px; padding: 2px 4px; }
#batailles-panneau .tete input:hover, #batailles-panneau .tete input:focus { border-color: var(--filet); background: #fff; }
#batailles-panneau .tete strong { flex: 1; }
#batailles-panneau .cmd-identite { display: flex; align-items: center; gap: 7px; margin: 3px 0; }
#batailles-panneau .cmd-identite img { width: 30px; height: 34px; object-fit: contain; }
#batailles-panneau .cmd-identite strong, #batailles-panneau .cmd-identite small { display: block; }
#batailles-panneau .cmd-identite small, #batailles-panneau .cmd-sans { color: var(--encre-douce); font-size: 11px; }
#batailles-panneau .cmd-sans { margin: 3px 0; }
#batailles-panneau .cmd-colonne { display: grid; grid-template-columns: 72px minmax(0, 1fr); align-items: center; gap: 5px; margin: 4px 0 6px; color: var(--encre-douce); font-size: 12px; }
#batailles-panneau .cmd-colonne select { width: 100%; max-width: none; }
#batailles-panneau .cmd-profil { margin: 3px 0 6px; color: var(--encre-douce); font-size: 11px; }
#batailles-panneau .cmd-profil summary { cursor: pointer; }
#batailles-panneau .cmd-profil p { margin: 3px 0; }
#batailles-panneau .total { color: var(--encre-douce); font-size: 12px; white-space: nowrap; }
#batailles-panneau ul { list-style: none; margin: 0; padding: 0; }
#batailles-panneau li { display: grid; grid-template-columns: auto 28px minmax(0, 1fr) auto; gap: 0 6px; align-items: center; margin: 3px 0; padding: 4px 6px; border: 1px solid var(--filet); border-radius: 5px; background: var(--papier, #f6f0e0); cursor: grab; }
#batailles-panneau li.est-chef { border-color: #c9a24d; }
#batailles-panneau li small { grid-column: 3 / 5; color: var(--encre-douce); font-size: 11.5px; }
#batailles-panneau li .eff { color: var(--encre-douce); font-size: 12px; white-space: nowrap; }
#batailles-panneau li .droite { display: flex; gap: 6px; align-items: center; }
#batailles-panneau li.vide { display: block; cursor: default; border: 0; background: none; color: var(--encre-douce); font-style: italic; }
#batailles-panneau button { font: inherit; font-size: 12px; cursor: pointer; border: 1px solid var(--filet); border-radius: 4px; background: #fff; color: inherit; padding: 1px 6px; }
#batailles-panneau button.etoile { border: 0; background: none; padding: 0 2px; font-size: 15px; color: #b9b0a0; }
#batailles-panneau li.est-chef button.etoile { color: #b8860b; }
#batailles-panneau select { font: inherit; font-size: 12px; max-width: 120px; }
#batailles-panneau.fige li { cursor: default; }
#batailles-panneau.fige button, #batailles-panneau.fige select, #batailles-panneau.fige .nouvelle { display: none; }
#batailles-panneau .detachee { grid-column: 3 / 5; color: var(--refus, #a3182b); font-size: 11.5px; }
#batailles-panneau .alerte { margin: 2px 0 4px; color: var(--refus, #a3182b); font-size: 12px; line-height: 1.3; }
#batailles-panneau li.vue { outline: 2px solid #c9a24d; background: #fbf3dc; }
#batailles-panneau button.revendre { border: 0; background: none; padding: 0 3px; font-size: 13px; color: var(--refus, #a3182b); }
#batailles-panneau button.revendre:disabled { color: #b9b0a0; cursor: default; }
@keyframes pion-en-evidence { 0%, 100% { stroke-width: 5; stroke-opacity: 1; } 50% { stroke-width: 13; stroke-opacity: .55; } }
#carte .pion.choisi .halo { stroke: #f2c94c; animation: pion-en-evidence 0.9s ease-in-out 4; }
#batailles-panneau button.ajouter[aria-pressed="true"] { background: var(--bat, #2f5f95); border-color: var(--bat, #2f5f95); color: #fff; font-weight: 700; }
#batailles-panneau .bat.ajout { outline: 2px solid var(--bat, #2f5f95); }
#batailles-panneau .mode-ajout { margin: 4px 0; padding: 4px 6px; border-radius: 5px; background: #fbf3dc; font-size: 12px; line-height: 1.35; }
body.ajout-bataille #carte .pion { cursor: copy; }
#carte .pion .lisere-bat { fill: none; stroke: var(--bat); stroke-width: 3.5; pointer-events: none; }
#carte .pion .lisere-bat-fond { fill: none; stroke: #fffdf6; stroke-width: 6; pointer-events: none; }
`;

if (siege && $('onglet-commandants') && $('liste-armee')) installer();

function installer() {
  const liste = $('liste-armee'), racine = $('onglet-commandants');
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const P = Object.assign(document.createElement('section'), { id: 'batailles-panneau' });
  P.setAttribute('aria-label', 'Les colonnes commandées');
  racine.replaceChildren(P);

  let d = null, dc = null, batailles = [], ouvert = false, glisse = null, minuterie = null, enAttente = false, etat = '', erreur = false;
  const troupe = (id) => d.troupes.find((t) => t.id === id);
  // une couleur par bataille, dans l'ordre du menu : des tons francs, pour vérifier d'un coup d'œil qui est avec qui
  const TEINTES = ['#2f5f95', '#b8860b', '#8a3ea0', '#2f8f6a', '#c0492f', '#3aa0c8', '#7a7a2a', '#d05a9a'];
  const teinte = (i) => TEINTES[i % TEINTES.length];
  let vue = null;      // la troupe mise en évidence sur la carte par un clic sur sa ligne
  const ligneArmee = (id) => document.querySelector(`#liste-armee .ligne[data-id="${CSS.escape(id)}"]`);
  function montrer(id) {
    const l = ligneArmee(id); if (!l) return;
    vue = id;
    for (const x of P.querySelectorAll('li[data-id]')) x.classList.toggle('vue', x.dataset.id === id);
    l.click();      // la page choisit le pion (halo) et y recentre la carte ; un clic sur la carte l'éteint
  }
  function revendre(id) {
    const b = ligneArmee(id)?.querySelector('.vendre:not([disabled])'); if (!b) return;
    b.click();
    if (ligneArmee(id)) return;      // la page a refusé (ce qui est à bord, par exemple) : elle le dit elle-même
    for (const x of batailles) { x.membres = x.membres.filter((m) => m !== id); if (x.chef === id) x.chef = plusForte(x.membres); }
    batailles = batailles.filter((x) => x.membres.length);
    d.troupes = d.troupes.filter((t) => t.id !== id);
    if (vue === id) vue = null;
    dessiner(); sauver();
  }
  let ajoutA = null;      // la bataille (l'objet) où vont les pions cliqués sur la carte, ou null
  function armerAjout(b) {
    ajoutA = b && d?.modifiable ? b : null;
    document.body.classList.toggle('ajout-bataille', !!ajoutA);
    if (d) dessiner();
  }
  // la bordure des pions sur la carte : refaite à chaque fois que la page redessine ses pions
  const SVGNS = 'http://www.w3.org/2000/svg';
  function liserer() {
    const de = new Map();
    batailles.forEach((b, i) => { for (const m of b.membres) de.set(m, teinte(i)); });
    for (const el of document.querySelectorAll('#carte .pion[data-id]')) {
      const c = de.get(el.dataset.id) || '', a = el.querySelector('.lisere-bat');
      if ((a?.dataset.c || '') === c) continue;
      for (const x of el.querySelectorAll('.lisere-bat, .lisere-bat-fond')) x.remove();
      if (!c) continue;
      for (const cl of ['lisere-bat-fond', 'lisere-bat']) {
        const r = document.createElementNS(SVGNS, 'rect');
        for (const [k, v] of Object.entries({ class: cl, x: -25.5, y: -25.5, width: 51, height: 51, rx: 6 })) r.setAttribute(k, v);
        r.dataset.c = c; r.style.setProperty('--bat', c);
        el.insertBefore(r, el.firstChild);
      }
      el.insertBefore(el.querySelector('.lisere-bat-fond'), el.firstChild);      // le fond clair sous le trait de couleur
    }
  }
  const rangees = () => new Set(batailles.flatMap((b) => b.membres));
  const effectif = (ids) => ids.reduce((n, id) => n + (troupe(id)?.effectif || 0), 0);
  const plusForte = (ids) => [...ids].sort((x, y) => (troupe(y)?.effectif || 0) - (troupe(x)?.effectif || 0))[0];
  const dire = (t, e = false) => { etat = t; erreur = e; const el = P.querySelector('.etat'); if (el) { el.textContent = t; el.classList.toggle('erreur', e); } };

  function basculer(vers) {
    ouvert = vers;
    if (ouvert) charger();
  }
  window.addEventListener('selection-commandants-actif', () => basculer(true));

  async function charger() {
    try {
      const r = await fetch(API, { cache: 'no-cache' }), j = await r.json();
      if (!r.ok) { P.innerHTML = `<p class="avis">${esc(j.erreur || `Erreur ${r.status}`)}</p>`; return; }
      d = j;
      const rc = await fetch(API_COMMANDANTS, { cache: 'no-store' }), cj = await rc.json();
      dc = rc.ok ? cj.camps?.[0] || null : null;
      batailles = d.batailles.map((b) => ({ id: b.id, nom: b.nom, chef: b.chef?.pion, membres: b.membres.filter((m) => troupe(m)) })).filter((b) => b.membres.length);
      dessiner();
    } catch (e) { P.innerHTML = `<p class="avis">${esc(e.message)}</p>`; }
  }

  function dessiner() {
    const fige = !d.modifiable, libres = d.troupes.filter((t) => !rangees().has(t.id));
    P.classList.toggle('fige', fige);
    const eff = (t) => (t.effectif ? `${t.effectif} h.` : t.quantite ? `× ${t.quantite}` : '');
    // « en ligne ou détachée » (livret) : une troupe qui n'est pas dans le secteur de la troupe de son chef commence détachée
    const etendue = Number(d.etendue_m) > 0 ? Number(d.etendue_m) : 0;      // « en ligne » aussi à cette distance de la troupe du chef (commandants.etendue_bataille_m)
    const loin = (id, b) => {
      const t = troupe(id), c = troupe(b.chef), s = t?.secteur, sc = c?.secteur;
      if (!s || !sc || s === sc) return false;
      if (etendue && [t.x, t.y, c.x, c.y].every(Number.isFinite) && Math.hypot(t.x - c.x, t.y - c.y) <= etendue) return false;
      return true;
    };
    const pres = etendue ? ` ni à ${etendue} m d’elle` : '';
  const commandantDu = (b) => dc?.batailles.find((x) => x.id === b.id)?.personnage || '';
  const nomCommandant = (id) => dc?.personnages.find((p) => p.id === id)?.nom || '';
  const choixCommandant = (b, i) => {
    const actif = dc?.personnages.find((p) => p.id === commandantDu(b));
    return `${actif ? `<div class="cmd-identite"><img src="/page/icones-commandants/${esc(actif.id)}.svg" alt=""><span><strong>${esc(actif.nom)}</strong><small>${esc(actif.titre)}</small></span></div>` : '<p class="cmd-sans">Aucun commandant nommé</p>'}
      <label class="cmd-colonne"><span>Commandant</span><select data-commandant="${i}" aria-label="Commandant de ${esc(b.nom)}" ${fige || !b.id || !dc?.modifiable ? 'disabled' : ''}><option value="">Capitaine sans nom</option>${(dc?.personnages || []).map((p) => {
        const ailleurs = dc.batailles.find((x) => x.personnage === p.id && x.id !== b.id);
        return `<option value="${esc(p.id)}"${commandantDu(b) === p.id ? ' selected' : ''}>${esc(p.nom)}${ailleurs ? ` · échange avec ${esc(ailleurs.nom)}` : ''}</option>`;
      }).join('')}</select></label>${actif ? `<details class="cmd-profil"><summary>Profil du commandant</summary><p>${esc(actif.portrait)}</p><p>${esc(actif.maniere)}</p>${actif.lecons ? `<p><b>Leçons :</b> ${esc(actif.lecons)}</p>` : ''}</details>` : ''}`;
  };
    // la croix : revendre l'unité (points rendus), comme dans la liste de l'armée ; grisée pour un pion obligatoire
    const croix = (id, nom) => `<button type="button" class="revendre" data-revendre="${esc(id)}" title="Revendre cette unité : elle quitte l'armée, ses points sont rendus" aria-label="Revendre ${esc(nom)}" ${ligneArmee(id)?.querySelector('.vendre:not([disabled])') ? '' : 'disabled'}>✕</button>`;
    const iconeUnite = (t) => t?.dessin ? `<img class="icone-unite" src="/pions/${esc(t.dessin)}" alt="" draggable="false" onerror="this.remove()">` : '<span></span>';
    const listeCommandants = dc?.personnages?.length ? `<details class="cmd-roster" open><summary>Portraits et compétences des commandants (${dc.personnages.length})</summary><div class="cmd-roster-list">${dc.personnages.map((p) => `<details class="cmd-profil-carte"><summary><img src="/page/icones-commandants/${esc(p.id)}.svg" alt=""><span>${esc(p.nom)}<small>${esc(p.titre)}</small><small class="cmd-resume">${esc(p.caractere || 'Caractère non précisé')} · Affinités : ${esc((p.affinites || []).join(', ') || 'aucune')}</small></span></summary><p>${esc(p.portrait)}</p><p><b>Manière :</b> ${esc(p.maniere)}</p>${p.parties?.length ? `<p><b>Expérience :</b> ${esc(p.parties.at(-1).resume || p.parties.at(-1).nom || '')}</p>` : ''}${p.lecons ? `<p><b>Leçons :</b> ${esc(p.lecons)}</p>` : ''}</details>`).join('')}</div></details>` : '';
    const membre = (id, chef, b) => { const t = troupe(id); return `<li draggable="${!fige}" data-id="${esc(id)}" class="${chef ? 'est-chef' : ''}${id === vue ? ' vue' : ''}">
      <button type="button" class="etoile" data-chef="${esc(id)}" title="${chef ? 'Le commandant est avec cette troupe' : 'Installer le commandant avec cette troupe'}" aria-label="Position du commandant">${chef ? '★' : '☆'}</button>
      ${iconeUnite(t)}<span>${esc(t.nom)}</span>
      <span class="droite"><span class="eff">${eff(t)}</span><button type="button" data-retirer="${esc(id)}" title="Retirer de cette colonne">Retirer</button>${croix(id, t.nom)}</span>
      <small>${esc(t.lieu || '')}</small>${loin(id, b) ? `<span class="detachee" title="Elle n’est pas dans le même secteur que la troupe où se tient le commandant${pres} : ses ordres ne lui arriveront que par messager, avec son délai. Posez-la dans le secteur du commandant${etendue ? ` ou à ${etendue} m de sa troupe` : ''}, ou changez de point de ralliement.">⚠ ${etendue ? 'loin du commandant' : 'hors du secteur du commandant'} : commencera détachée</span>` : ''}</li>`; };
    const libre = (t) => `<li draggable="${!fige}" data-id="${esc(t.id)}" class="${t.id === vue ? 'vue' : ''}"><span class="cmd-spacer"></span>${iconeUnite(t)}<span>${esc(t.nom)}</span>
      <span class="droite"><span class="eff">${eff(t)}</span><select data-ranger="${esc(t.id)}" aria-label="Placer ${esc(t.nom)} sous un commandant"><option value="">Placer sous…</option>${batailles.map((b, i) => `<option value="${i}">${esc(nomCommandant(commandantDu(b)) || b.nom)}</option>`).join('')}${batailles.length < d.limite ? '<option value="nouvelle">Nouvelle colonne</option>' : ''}</select>${croix(t.id, t.nom)}</span>
      <small>${esc(t.lieu || '')}</small></li>`;
    if (ajoutA && !batailles.includes(ajoutA)) { ajoutA = null; document.body.classList.remove('ajout-bataille'); }
    P.innerHTML = `<p class="regle"><span class="etat${erreur ? ' erreur' : ''}">${esc(etat)}</span>Une colonne rassemble les troupes d’un commandant. Glissez les unités sous leur commandant ; choisissez aussi où il se tient avec son étoile. ${d.limite} colonnes au plus.</p>${listeCommandants}`
      + (ajoutA ? `<p class="mode-ajout" role="status">Ajout à <strong>${esc(nomCommandant(commandantDu(ajoutA)) || ajoutA.nom)}</strong> : cliquez sur la carte les unités à placer dans cette colonne (un clic sur une unité qui y est déjà l'en retire). Échap, ou le bouton de nouveau, pour finir.</p>` : '')
      + (d.raison ? `<p class="avis">${esc(d.raison)}</p>` : '')
      + batailles.map((b, i) => `<div class="bat${b === ajoutA ? ' ajout' : ''}" data-col="${i}" style="--bat:${teinte(i)};border-left-color:${teinte(i)}"><div class="tete">${fige ? `<strong>${esc(b.nom)}</strong>` : `<input data-nom="${i}" value="${esc(b.nom)}" maxlength="40" aria-label="Nom de la colonne">`}<span class="total">${b.membres.length} tr., ${effectif(b.membres)} h.</span><button type="button" class="ajouter" data-ajouter="${i}" aria-pressed="${b === ajoutA}" title="Puis cliquez sur la carte les unités à placer dans cette colonne">${b === ajoutA ? 'Terminer' : 'Ajouter'}</button><button type="button" data-dissoudre="${i}" title="Dissoudre cette colonne : ses troupes seront libres">✕</button></div>${choixCommandant(b, i)}${b.membres.some((m) => loin(m, b)) ? `<p class="alerte">${b.membres.filter((m) => loin(m, b)).length} troupe(s) ${etendue ? 'loin du commandant' : 'hors du secteur du commandant'} : elles ne recevront ses ordres que par messager.</p>` : ''}<ul>${b.membres.map((m) => membre(m, m === b.chef, b)).join('')}</ul></div>`).join('')
      + (!fige && batailles.length < d.limite ? '<div class="bat nouvelle" data-col="nouvelle">Glissez ici une troupe pour former une nouvelle colonne</div>' : '')
      + `<div class="bat libres" data-col="-1"><div class="tete"><strong>Sans colonne</strong><span class="total">${libres.length} tr.</span></div><ul>${libres.map(libre).join('') || '<li class="vide">Toutes les unités sont sous un commandant.</li>'}</ul></div>`;
    liserer();
  }

  function deplacer(id, vers) {
    if (!troupe(id)) return;
    const dans = batailles.findIndex((b) => b.membres.includes(id));
    if (vers === dans) return;
    const cible = vers === 'nouvelle' || vers === -1 ? null : batailles[vers];
    for (const b of batailles) { b.membres = b.membres.filter((m) => m !== id); if (b.chef === id) b.chef = plusForte(b.membres); }
    if (vers === 'nouvelle') { if (batailles.filter((b) => b.membres.length).length < d.limite) batailles.push({ nom: `Colonne ${batailles.length + 1}`, chef: id, membres: [id] }); }
    else if (cible) { cible.membres.push(id); cible.chef ||= id; }
    batailles = batailles.filter((b) => b.membres.length);
    dessiner(); sauver();
  }

  function sauver(delai = 500) {
    clearTimeout(minuterie);
    enAttente = true;
    dire('…');
    minuterie = setTimeout(async () => {
      try {
        const r = await fetch(API, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ batailles }) }), j = await r.json().catch(() => ({}));
        enAttente = false;
        if (!r.ok) { await charger(); dire(j.erreur || `Erreur ${r.status}`, true); return; }
        await charger(); dire('Colonne enregistrée');
      } catch (e) { enAttente = false; dire(`Non enregistré : ${e.message}`, true); }
    }, delai);
  }

  P.addEventListener('change', async (ev) => {
    const t = ev.target;
    if (t.dataset.ranger) { if (t.value !== '') deplacer(t.dataset.ranger, t.value === 'nouvelle' ? 'nouvelle' : Number(t.value)); }
    else if (t.dataset.nom) { const i = Number(t.dataset.nom); batailles[i].nom = t.value.trim() || `Colonne ${i + 1}`; sauver(); }
    else if (t.dataset.commandant) {
      const b = batailles[Number(t.dataset.commandant)]; if (!b?.id) return;
      t.disabled = true; dire('Affectation du commandant…');
      try {
        const r = await fetch(API_COMMANDANTS, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ camp: d.siege.camp, bataille: b.id, personnage: t.value || null }) });
        const j = await r.json(); if (!r.ok) throw new Error(j.erreur || `Erreur ${r.status}`);
        dc = j.camps?.[0] || dc; dessiner(); dire('Commandant affecté à la colonne');
      } catch (e) { await charger(); dire(`Affectation refusée : ${e.message}`, true); }
    }
  });
  P.addEventListener('click', (ev) => {
    const li = ev.target.closest('li[data-id]');
    if (li && !ev.target.closest('button, select')) return montrer(li.dataset.id);
    const t = ev.target.closest('button');
    if (!t || !d?.modifiable) return;
    if (t.dataset.revendre) revendre(t.dataset.revendre);
    else if (t.dataset.ajouter) { const b = batailles[Number(t.dataset.ajouter)]; armerAjout(b === ajoutA ? null : b); }
    else if (t.dataset.retirer) deplacer(t.dataset.retirer, -1);
    else if (t.dataset.chef) { const b = batailles.find((x) => x.membres.includes(t.dataset.chef)); if (b) { b.chef = t.dataset.chef; dessiner(); sauver(); } }
    else if (t.dataset.dissoudre) { batailles.splice(Number(t.dataset.dissoudre), 1); dessiner(); sauver(); }
  });
  // glisser-déposer : d'une bataille à l'autre, vers « nouvelle bataille », ou vers « hors bataille »
  const colonneDe = (ev) => ev.target.closest?.('.bat');
  const eteindre = () => { for (const x of P.querySelectorAll('.bat.dessus')) x.classList.remove('dessus'); };
  P.addEventListener('dragstart', (ev) => { const li = ev.target.closest('li[data-id]'); if (!li || !d?.modifiable) return; glisse = li.dataset.id; ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', glisse); });
  P.addEventListener('dragover', (ev) => { const c = colonneDe(ev); if (!c || !glisse) return; ev.preventDefault(); ev.dataTransfer.dropEffect = 'move'; for (const x of P.querySelectorAll('.bat')) x.classList.toggle('dessus', x === c); });
  P.addEventListener('dragleave', (ev) => { if (!P.contains(ev.relatedTarget)) eteindre(); });
  P.addEventListener('dragend', () => { glisse = null; eteindre(); });
  P.addEventListener('drop', (ev) => { const c = colonneDe(ev); if (!c || !glisse) return; ev.preventDefault(); const id = glisse, col = c.dataset.col; glisse = null; eteindre(); deplacer(id, col === 'nouvelle' ? 'nouvelle' : Number(col)); });

  // en mode ajout, le clic sur un pion de la carte le range dans la bataille armée (ou l'en retire s'il y est déjà)
  window.addEventListener('pointerdown', (ev) => {
    if (!ajoutA || ev.button !== 0) return;
    const el = ev.target.closest?.('#carte .pion[data-id]');
    if (!el) return;
    ev.stopPropagation(); ev.preventDefault();
    const id = el.dataset.id, i = batailles.indexOf(ajoutA);
    if (!troupe(id)) { dire('Cette unité ne se range pas en bataille', true); return; }
    if (i < 0) return armerAjout(null);
    const garde = ajoutA;
    deplacer(id, ajoutA.membres.includes(id) ? -1 : i);
    if (!batailles.includes(garde)) armerAjout(null);      // la bataille s'est vidée : le mode s'éteint avec elle
  }, true);
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && ajoutA) armerAjout(null); });
  $('carte')?.addEventListener('click', () => { if (!vue) return; vue = null; for (const x of P.querySelectorAll('li.vue')) x.classList.remove('vue'); });
  // la page redessine ses pions à chaque changement : on leur rend leur bordure
  const gCarte = $('carte');
  if (gCarte) { let raf = 0; new MutationObserver(() => { if (!d || raf) return; raf = requestAnimationFrame(() => { raf = 0; liserer(); }); }).observe(gCarte, { childList: true, subtree: true }); }
  charger();      // dès l'ouverture de l'écran : les bordures se voient sans ouvrir le panneau

  // l'armée a changé (achat, revente, pose) : le serveur l'enregistre, puis on relit les troupes
  let relire = null;
  new MutationObserver(() => { if (!ouvert || enAttente) return; clearTimeout(relire); relire = setTimeout(() => { if (ouvert && !enAttente) charger(); }, 1500); }).observe(liste, { childList: true });
}
