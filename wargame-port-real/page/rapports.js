// Ce que les cavaliers disent en arrivant (serveur : outils/rapports.mjs, outils/rapports-serveur.mjs).
//
// Trois affichages, tirés de la vue du camp (etat.cavaliers) et du fil :
//   1. dans le fil, un message « de: cavalier » : qui parle, d'où il vient, l'heure du départ, puis DEUX VOIX qu'on
//      distingue à l'œil — ce que le commandant lui a confié (bleu, entre guillemets) et ce qu'il a vu lui-même en
//      route (brun, en italique) ;
//   2. sur la carte, une bulle 💬 là où le cavalier est arrivé (auprès du souverain), pour les rapports du dernier tour ;
//      au survol elle dit le rapport, au clic elle ramène le fil dessus ;
//   3. sous le fil, le cartouche « Cavaliers en route » : qui est attendu, pour quand, et qui se tait depuis combien
//      de tours — pour qu'un tour sans nouvelles ne ressemble pas à une panne.
// Il se pose à la suite du panneau « Messages partis » (page/messages.js) et lui emprunte son allure.
//
// d : { etat, esc, hote (l'élément après lequel se pose le cartouche), carte, brancherBulle(el, html),
//       tour: () => le tour en cours, voir(lieu {x, y}), versFil(quand) }

const STYLE = `
#cavaliers-route { margin: 6px 0; padding: 7px 9px; background: color-mix(in srgb, #fffdf6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border: 1px solid #d9c79a; border-left: 4px solid #8a5a17; border-radius: 4px; font-size: 12.5px; line-height: 1.35; }
#cavaliers-route[hidden] { display: none; }
#cavaliers-route h4 { margin: 0 0 4px; font: 600 13.5px Georgia, serif; }
#cavaliers-route .liste-messagers { display: grid; gap: 7px; }
#cavaliers-route .carte-messager { display: grid; grid-template-columns: 38px minmax(0,1fr); gap: 7px; width: 100%; padding: 7px; text-align: left; color: inherit; background: color-mix(in srgb, #fff var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border: 1px solid #d9c79a; border-radius: 6px; cursor: pointer; }
#cavaliers-route .carte-messager:hover, #cavaliers-route .carte-messager:focus-visible { border-color: #1f4a7a; box-shadow: 0 0 0 2px #1f4a7a33; outline: none; }
#cavaliers-route .carte-messager img { width: 36px; height: 40px; object-fit: contain; grid-row: span 2; }
#cavaliers-route .identite-messager { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; min-width: 0; }
#cavaliers-route .identite-messager b { font: 700 13px Georgia,serif; }
#cavaliers-route .identite-messager small { flex-basis: 100%; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
#cavaliers-route .etat-messager { padding: 2px 6px; border-radius: 9px; background: #dce8f2; color: #1f4a7a; font-size: 10px; font-weight: 700; }
#cavaliers-route .etat-messager.attend { background: #f3e7c9; color: #73520b; }
#cavaliers-route .etat-messager.retour { background: #ead9c8; color: #7a4a1f; }
#cavaliers-route .horaires-messager { display: flex; flex-wrap: wrap; gap: 3px; grid-column: 2; }
#cavaliers-route .horaire-messager { padding: 2px 5px; border: 1px solid #e1dac9; border-radius: 4px; background: #faf8f2; font-size: 10px; }
#cavaliers-route .horaire-messager b { color: #6b5f55; }
#cavaliers-route .vide-messagers { margin: 2px 0; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-size: 12px; }
#messages li.du-cavalier { background: color-mix(in srgb, #fbf8ef var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border-color: #d9c79a; border-left: 4px solid #8a5a17; max-width: 100%; cursor: pointer; }
#messages li.du-cavalier .qui { color: color-mix(in srgb, #8a5a17 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); opacity: 1; font-weight: 700; }
.rapport-cav { display: block; }
.rapport-cav .depart { display: block; font-size: 11px; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); margin-bottom: 3px; }
.rapport-cav .alerte { display: block; margin: 3px 0; color: color-mix(in srgb, #a3182b var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-weight: 600; }
.rapport-cav .avant { display: block; margin: 3px 0; font-size: 11.5px; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-style: italic; }
.rapport-cav .voix { display: block; margin: 4px 0 0; padding: 4px 7px; border-radius: 3px; white-space: pre-wrap; }
.rapport-cav .voix b.titre { display: block; font-size: 10.5px; text-transform: uppercase; letter-spacing: .05em; font-style: normal; }
.rapport-cav .voix.commandant { border-left: 3px solid #1f4a7a; background: rgba(31, 74, 122, .07); }
.rapport-cav .voix.commandant b.titre { color: color-mix(in srgb, #1f4a7a var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
.rapport-cav .voix.commandant .plus { display: block; margin-top: 3px; }
.rapport-cav .voix.temoin { border-left: 3px solid #8a5a17; background: rgba(138, 90, 23, .08); font-style: italic; }
.rapport-cav .voix.temoin b.titre { color: color-mix(in srgb, #8a5a17 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
.rapport-cav .releve { display: block; margin-top: 3px; font-size: 11px; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
.bulle-cavalier { cursor: pointer; }
.bulle-cavalier path { fill: #fffdf6; stroke: #8a5a17; stroke-width: 1.5; }
.bulle-cavalier text { font-size: 12px; text-anchor: middle; stroke: none; }
.bulle-cavalier text.nombre { font: 700 10px sans-serif; fill: #8a5a17; }
#cavaliers-route { max-height: 24vh; overflow-y: auto; }
#commandant-messages-carte { position:absolute; inset:0; z-index:5; overflow:hidden; pointer-events:none; }
.cartouche-commandant-carte { position:absolute; left:0; top:0; width:max-content; max-width:135px; padding:2px 6px; transform:translate(-50%,-100%); pointer-events:auto; color:#251f19; background:#fffdf8; border:1.5px solid var(--teinte,#1f4a7a); border-radius:10px; box-shadow:0 2px 8px #0005; font:12px/1.3 system-ui,sans-serif; cursor:pointer; }
.cartouche-commandant-carte .rang { position:static; display:inline-block; min-width:0; max-width:120px; height:18px; padding:0 4px; overflow:hidden; border-radius:9px; color:#fff; font-size:10.5px; font-weight:700; line-height:18px; text-align:center; text-overflow:ellipsis; white-space:nowrap; }
.cartouche-commandant-carte .statut-point { display:inline-block; width:7px; height:7px; margin-left:3px; border:1px solid #fff; border-radius:50%; vertical-align:1px; box-shadow:0 0 0 1px #0004; }
.cartouche-commandant-carte .non-lu { display:inline-grid; place-items:center; width:15px; height:15px; margin-left:4px; border-radius:50%; color:#302407; background:#f2c94c; font:700 10px/1 system-ui,sans-serif; vertical-align:1px; box-shadow:0 0 0 1px #fff,0 0 0 2px #a57900; }
.cartouche-commandant-carte .dit { display:none; margin-top:5px; }
.cartouche-commandant-carte .complet { display:none; margin-top:5px; }
.cartouche-commandant-carte .complet p { margin:0 0 5px; }
.cartouche-commandant-carte .etat { display:none; margin-top:3px; font-size:10.5px; font-style:italic; opacity:.75; }
.cartouche-commandant-carte.ouverte { width:max-content; max-width:min(620px,calc(100vw - 32px)); max-height:min(80vh,900px); overflow-y:auto; overscroll-behavior:contain; padding:7px 10px 7px 12px; z-index:6; }
.cartouche-commandant-carte.ouverte .rang { display:inline-block; max-width:min(580px,calc(100vw - 72px)); padding:0 4px; border-radius:9px; }
.cartouche-commandant-carte.ouverte .dit, .cartouche-commandant-carte.ouverte .complet, .cartouche-commandant-carte.ouverte .etat { display:block; }
.jeton.commandant.messages-disponibles { cursor:pointer; pointer-events:all; }
.jeton.commandant .touche-messages { fill:transparent; pointer-events:all; cursor:pointer; }
.jeton.commandant.messages-disponibles:focus-visible { filter:drop-shadow(0 0 4px #d39b28); }
.cartouche-commandant-carte .lettre-carte { margin:5px; padding:6px 7px; border-left:3px solid #1f4a7a; background:#f0f4f7; white-space:pre-wrap; }
.cartouche-commandant-carte .lettre-carte.rec { border-left-color:#8a5a17; background:#faf3e6; }
.cartouche-commandant-carte .lettre-carte.prep { border-left-color:#c46a24; background:#fff0df; }
.cartouche-commandant-carte .lettre-carte b { display:block; margin-bottom:3px; font-size:10px; text-transform:uppercase; letter-spacing:.04em; }
#rapport-ouvert { position: fixed; z-index: 60; left: 50%; top: 12vh; transform: translateX(-50%); width: min(560px, 92vw); max-height: 72vh; display: flex; flex-direction: column; background: color-mix(in srgb, #fffdf6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border: 1px solid #d9c79a; border-top: 4px solid #8a5a17; border-radius: 6px; box-shadow: 0 10px 34px rgba(0, 0, 0, .35); font-size: 13.5px; line-height: 1.4; }
#rapport-ouvert[hidden] { display: none; }
#rapport-ouvert header { display: flex; align-items: center; gap: 6px; padding: 7px 10px; border-bottom: 1px solid #e6d9b8; }
#rapport-ouvert header b { flex: 1; font: 700 14px Georgia, serif; color: color-mix(in srgb, #8a5a17 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
#rapport-ouvert header span { font-size: 11.5px; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
#rapport-ouvert header button { border: 1px solid #d9c79a; background: color-mix(in srgb, #fff var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border-radius: 4px; padding: 2px 9px; cursor: pointer; font-size: 14px; }
#rapport-ouvert header button:disabled { opacity: .35; cursor: default; }
#rapport-ouvert .corps { padding: 9px 12px 12px; overflow-y: auto; }
`;

export function creerRapportsPage(d) {
  const { etat, esc } = d;
  // Markdown sûr pour les lettres : échapper d'abord tout HTML, puis ne rendre que gras/italique.
  const miseEnForme = (t) => esc(String(t ?? ''))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(«"'’])\*([^*\s][^*]*?)\*(?=[\s.,;:!?»)"'’]|$)/g, '$1<em>$2</em>');
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const coucheCommandants = Object.assign(document.createElement('div'), { id: 'commandant-messages-carte' });
  (d.coucheCarte || document.getElementById('zone-carte'))?.append(coucheCommandants);
  const el = Object.assign(document.createElement('div'), { id: 'cavaliers-route', hidden: true });
  d.hote.after(el);
  el.addEventListener('click', (e) => {
    const carte = e.target.closest('[data-ouvrir-message]');
    if (carte) { d.ouvrirMessage?.(carte.dataset.ouvrirMessage); return; }
    const course = e.target.closest('[data-ouvrir-course]');
    if (course) d.ouvrirCourse?.(course.dataset.ouvrirCourse);
  });
  const marques = [];
  // le rapport ouvert : un clic sur une bulle de la carte le montre en entier, ‹ › passent aux autres du même tour
  const ouvert = Object.assign(document.createElement('div'), { id: 'rapport-ouvert', hidden: true });
  ouvert.setAttribute('role', 'dialog');
  document.body.appendChild(ouvert);
  let liste = [], rang = 0;
  function montrer(i) {
    if (!liste.length) return;
    rang = (i + liste.length) % liste.length;
    const b = liste[rang];
    ouvert.innerHTML = `<header><b>${esc(titre(b))}</b><span>${rang + 1} / ${liste.length}</span><button type="button" data-pas="-1" title="Rapport précédent (←)"${liste.length < 2 ? ' disabled' : ''}>‹</button><button type="button" data-pas="1" title="Rapport suivant (→)"${liste.length < 2 ? ' disabled' : ''}>›</button><button type="button" data-fermer title="Fermer (Échap)">×</button></header><div class="corps">${htmlBulle(b)}</div>`;
    ouvert.hidden = false;
  }
  ouvert.addEventListener('click', (e) => {
    const bt = e.target.closest('button');
    if (!bt) return;
    if (bt.dataset.fermer !== undefined) ouvert.hidden = true; else montrer(rang + Number(bt.dataset.pas));
  });
  document.addEventListener('keydown', (e) => {
    if (ouvert.hidden) return;
    if (e.key === 'Escape') { ouvert.hidden = true; e.stopPropagation(); }
    else if (e.key === 'ArrowLeft') { montrer(rang - 1); e.stopPropagation(); }
    else if (e.key === 'ArrowRight') { montrer(rang + 1); e.stopPropagation(); }
  }, true);
  document.addEventListener('pointerdown', (e) => { if (!ouvert.hidden && !ouvert.contains(e.target) && !e.target.closest?.('.bulle-cavalier')) ouvert.hidden = true; }, true);
  let signature = '';

  function dessinerMessagesCommandants() {
    const correspondances = etat.correspondances_commandants;
    const battles = (etat.batailles || []).filter((b) => (etat.arbitre || b.a_moi) && b.chef?.pion);
    const rentres = correspondances?.rentres || etat.cavaliers?.rentres || [], rapports = correspondances?.rapports || etat.cavaliers?.rapports || [];
    const scelles = correspondances?.messages || etat.messages_scelles?.messages || [];
    const actifs = new Map(scelles.filter((m) => m.bataille?.id && ['cavalier', 'voix'].includes(m.acheminement?.moyen)).map((m) => [m.bataille.id, m]));
    const porteursEnRoute = new Set((etat.messagers || []).map((m) => m.vers));
    const vus = new Set();
    for (const b of battles) {
      const position = d.positionCommandant?.(b.id);
      if (!position || position.x == null || position.y == null) continue;
      const p = d.commandant?.(b.id), membres = new Set((b.membres || []).map((u) => u.id));
      const recu = rapports.filter((r) => r.bataille === b.id && r.commandant?.texte).sort((a, z) => (z.remis_au_tour || 0) - (a.remis_au_tour || 0))[0];
      const ancien = rentres.filter((r) => membres.has(r.vers) && r.ordre).sort((a, z) => (z.parti_au_tour || 0) - (a.parti_au_tour || 0))[0];
      const courant = actifs.get(b.id), dernierEnvoye = ancien;
      if (!recu && !dernierEnvoye && !courant) continue;
      const details = coucheCommandants.querySelector('[data-bataille="' + CSS.escape(b.id) + '"]') || document.createElement('div');
      const ouvert = details.classList.contains('ouverte');
      details.className = 'cartouche-commandant-carte ' + (ouvert ? 'ouverte' : 'plie'); details.dataset.bataille = b.id; details.style.setProperty('--teinte', b.teinte || '#76603d');
      const reponseNonLue = !!recu && !etat.arbitre && !reponseLue(b.id, recu.id);
      details.dataset.reponseId = recu?.id || ''; details.dataset.nonLu = reponseNonLue ? '1' : '0';
      const identite = p?.nom || b.chef.nom || 'Commandant';
      const texteEnvoye = String(ancien?.ordre || '').replace(/^MESSAGE AU COMMANDANT\s*[—-]\s*/i, '');
      const sent = dernierEnvoye ? '<div class="lettre-carte"><b>Dernier message envoyé · tour ' + esc(ancien?.parti_au_tour ?? '') + '</b>' + miseEnForme(texteEnvoye || 'Message envoyé.') + '</div>' : '';
      const received = recu ? '<div class="lettre-carte rec"><b>Reçu · tour ' + esc(recu.remis_au_tour ?? '') + '</b>' + miseEnForme(recu.commandant.texte) + '</div>' : '';
      const ditDeViveVoix = courant?.acheminement?.moyen === 'voix';
      const aConfirmer = !!courant && !ditDeViveVoix && !porteursEnRoute.has(b.chef?.pion);
      const texteCourant = courant ? [['mission', 'Mission'], ['limite', 'Limite'], ['imprevu', 'Imprévu'], ['compte_rendu', 'Compte rendu']].map(([k, nom]) => courant[k] ? '<b>' + nom + ' :</b> ' + miseEnForme(courant[k]) : '').filter(Boolean).join('<br>') : '';
      const enPreparation = courant ? '<div class="lettre-carte ' + (aConfirmer ? 'prep' : '') + '"><b>' + (aConfirmer ? 'Lettre prête · à confirmer' : ditDeViveVoix ? 'Transmis de vive voix' : 'Lettre en route') + '</b>' + (texteCourant || 'Message sans texte.') + '</div>' : '';
      const statut = courant ? (ditDeViveVoix ? 'De vive voix' : aConfirmer ? 'À confirmer' : 'En route') : recu ? 'Reçu' : 'Envoyé';
      const couleurStatut = courant ? (ditDeViveVoix ? '#1f4a7a' : aConfirmer ? '#c46a24' : '#6b2fa0') : recu ? '#8a5a17' : '#1f4a7a';
      const badgeNonLu = reponseNonLue ? '<span class="non-lu" title="Réponse du commandant non lue" aria-label="Réponse du commandant non lue">!</span>' : '';
      const contenu = enPreparation + sent + received;
      details.innerHTML = '<span class="rang" style="background:' + esc(b.teinte || '#1f4a7a') + '">✉ ' + esc(b.nom) + ' · ' + esc(statut) + '<i class="statut-point" style="background:' + couleurStatut + '" title="' + esc(statut) + '"></i>' + badgeNonLu + '</span><span class="dit">' + esc(identite) + '</span><span class="complet">' + contenu + '</span><span class="etat">' + esc(identite) + ' · ' + esc(statut) + '</span>';
      details.classList.toggle('ouverte', ouvert); details.classList.toggle('plie', !ouvert);
      if (!details.isConnected) coucheCommandants.append(details);
      const point = d.carte.versEcran(position.x, position.y);
      details._placer = () => { const largeur = details.offsetWidth || (details.classList.contains('ouverte') ? 300 : 132), hauteur = details.offsetHeight || (details.classList.contains('ouverte') ? 200 : 24); details.style.transform = 'translate(' + (point[0] - largeur / 2) + 'px,' + (point[1] - hauteur - 24) + 'px)'; };
      if (!details._ecouteClick) { details.addEventListener('click', (e) => { if (e.target.closest('button,a,textarea')) return; e.stopPropagation(); toggleMessages(b.id); }); details._ecouteClick = true; }
      requestAnimationFrame(() => details._placer?.());
      d.marqueCommandant?.(b.id)?.el?.classList.add('messages-disponibles');
      vus.add(b.id);
    }
    for (const el of [...coucheCommandants.children]) if (!vus.has(el.dataset.bataille)) el.remove();
    for (const b of battles) if (!vus.has(b.id)) d.marqueCommandant?.(b.id)?.el?.classList.remove('messages-disponibles');
  }

  // ---- les mots
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  /** « à la fin de ce tour », « à la fin du tour suivant », « dans 3 tours » : un tour d'assaut dure une heure, sauf accalmie. */
  function quand(t) {
    const n = t - d.tour();
    return n <= 0 ? 'à la fin de ce tour' : n === 1 ? 'à la fin du tour suivant' : `dans ${n} tours (fin du tour ${t})`;
  }
  const de = (nom) => !nom ? 'de ?' : /^le /i.test(nom) ? 'du ' + nom.slice(3) : /^les /i.test(nom) ? 'des ' + nom.slice(4) : /^[aeiouyhéèê]/i.test(nom) ? "d'" + nom : 'de ' + nom;
  const titre = (b) => (b.genre === 'retour' ? `${b.qui || 'Votre cavalier'}, de retour ${de(b.vient_de?.nom)}` : b.genre === 'voix' ? `${b.qui || 'Le commandant'}, de vive voix` : `${b.qui || 'Un cavalier'}, venu ${de(b.vient_de?.nom)}`);

  // ---- 1. dans le fil
  function htmlBulle(b) {
    const c = b.commandant, nom = b.commandant_nom || 'Le commandant';
    const depart = b.genre === 'voix' ? '' : `<span class="depart">Parti au tour ${esc(b.parti_au_tour)}${b.heure_depart ? ` — ${esc(b.heure_depart)}` : ''}${b.bataille_nom ? ` · ${esc(b.bataille_nom)}` : ''}`
      + (b.attendait_depuis_tour != null ? ` · vous attendait au quartier général depuis la fin du tour ${esc(b.attendait_depuis_tour)}` : '') + '</span>';
    const ordre = b.genre === 'retour' ? `<span class="depart">Ordre porté : ${esc(b.ordre || '?')}</span>` : '';
    const introuvable = b.genre === 'retour' && !b.trouve ? '<span class="alerte">Il n\'a pas trouvé le commandant : l\'ordre n\'est pas remis.</span>' : '';
    const avant = (b.lettre_en_main ? `<span class="avant">${miseEnForme(b.lettre_en_main.texte)}</span>` : '') + (b.ecrit_avant_ordre || []).map((o) => `<span class="avant">Écrit avant de recevoir votre ordre parti au tour ${esc(o.parti_au_tour)} (« ${miseEnForme(o.ordre || '')} »).</span>`).join('');
    const voixCmd = c
      ? `<span class="voix commandant"><b class="titre">Ce que ${esc(nom)} lui a confié${c.ecrit_au_tour != null ? ` — écrit au début du tour ${esc(c.ecrit_au_tour)}` : ''}</b>${c.texte ? `« ${miseEnForme(c.texte)} »` : ''}`
        + (c.intention ? `<span class="plus"><b>Son intention :</b> ${miseEnForme(c.intention)}</span>` : '') + (c.demande ? `<span class="plus"><b>Il demande :</b> ${miseEnForme(c.demande)}</span>` : '') + (c.ordres?.length ? `<span class="plus"><b>Ses ordres à sa bataille :</b> ${c.ordres.map(miseEnForme).join(' · ')}</span>` : '') + '</span>'
      : b.genre === 'retour' && b.trouve ? `<span class="voix commandant"><b class="titre">${esc(nom)}</b>Ordre remis ; ${b.reponse_dans ? 'sa réponse est dans le rapport de son propre cavalier.' : 'il ne lui a rien confié.'}</span>`
        : b.genre === 'rapport' ? `<span class="voix commandant"><b class="titre">${esc(nom)}</b>Rien confié de vive voix.</span>` : '';
    const voixCav = b.cavalier ? `<span class="voix temoin"><b class="titre">Ce que le cavalier a vu lui-même en route</b>${esc(b.cavalier)}</span>` : '';
    const releve = b.releve ? `<span class="releve">État porté sur la carte : ${esc(b.releve)}</span>` : '';
    return `<span class="rapport-cav">${depart}${ordre}${introuvable}${avant}${voixCmd}${voixCav}${releve}</span>`;
  }
  /** Pour le fil (page/table.js) : le nom de qui parle, la classe du message, et son contenu. */
  const quiFil = (m) => titre(m.bulle || {});
  const htmlFil = (m) => (m.bulle ? htmlBulle(m.bulle) : esc(m.texte || ''));

  // ---- 2. sur la carte : une bulle par cavalier arrivé au dernier tour, là où il a rejoint le souverain
  const BULLES_SUR_LA_CARTE = false;
  function poserBulles(fil) {
    for (const m of marques) d.carte.retirerMarque(m);
    marques.length = 0;
    if (!BULLES_SUR_LA_CARTE) return;      // retirées à la demande de la joueuse : les rapports se lisent dans le fil
    const dernier = d.tour() - 1, bs = (etat.cavaliers?.rapports || []).filter((b) => b.remis_au_tour === dernier && b.arrive_a?.x != null);
    bs.forEach((b, i) => {
      // en éventail au-dessus du souverain, pour qu'elles ne se recouvrent pas
      const m = d.carte.marque(d.carte.gDessus, b.arrive_a.x, b.arrive_a.y);
      marques.push(m);
      const dx = (i - (bs.length - 1) / 2) * 26;
      m.el.setAttribute('class', 'bulle-cavalier');
      m.el.setAttribute('data-prise', '1');
      m.el.innerHTML = `<g transform="translate(${dx},-34)"><path d="M-11,-10 h22 a3,3 0 0 1 3,3 v12 a3,3 0 0 1 -3,3 h-9 l-4,6 l-1,-6 h-8 a3,3 0 0 1 -3,-3 v-12 a3,3 0 0 1 3,-3 z"/><text y="3.5">${b.genre === 'retour' && !b.trouve ? '❓' : '💬'}</text></g>`;
      d.brancherBulle(m.el, () => `<strong>${esc(titre(b))}</strong><span class="type">parti au tour ${esc(b.parti_au_tour)}${b.heure_depart ? ' — ' + esc(b.heure_depart) : ''}</span>`
        + (b.genre === 'retour' && !b.trouve ? '<span>N\'a pas trouvé le commandant : ordre non remis.</span>' : '')
        + (b.commandant?.texte ? `<span>${esc(b.commandant_nom || 'Le commandant')} : « ${miseEnForme(b.commandant.texte.length > 260 ? b.commandant.texte.slice(0, 259) + '…' : b.commandant.texte)} »</span>` : '')
        + (b.cavalier ? `<span class="note"><i>Vu en route : ${esc(b.cavalier)}</i></span>` : '') + '<span class="note">Cliquez : le rapport entier.</span>');
      m.el.addEventListener('click', () => { liste = bs; montrer(i); const msg = (fil() || []).find((x) => x.bulle?.id === b.id); if (msg) d.versFil(msg.quand); });
    });
  }

  // ---- 3. le cartouche « Cavaliers en route »
  function dessiner() {
    const cav = etat.cavaliers, at = cav?.attendus;
    if (!cav) { el.hidden = true; if (etat.arbitre) dessinerMessagesCommandants(); return; }
    const scelles = etat.messages_scelles, actuels = (scelles?.messages || []).filter((m) => m.acheminement?.moyen === 'cavalier' && m.bataille?.id);
    const courses = new Map((at.les_miens || []).map((x) => [x.id, x]));
    const courriers = (etat.messagers || []).filter((m) => m.porteur === 'cavalier');
    const affiches = new Set(), cartes = [];
    const tourTexte = (t) => Number.isFinite(Number(t)) ? `Tour ${Number(t)}` : '—';
    const texteStatut = (etat, sansNouvelles) => sansNouvelles ? 'En retard' : /sans nouvelles/i.test(etat || '') ? 'Sans nouvelles' : /attend|retour/i.test(etat || '') ? 'Retour attendu' : /arriv/i.test(etat || '') ? 'Auprès du commandant' : 'En route';
    const carteHTML = ({ id, bataille, battleId, nom, titre, statut, depart, arrivee, retour, editable, courseId }) => `<button type="button" class="carte-messager" ${editable ? `data-ouvrir-message="${esc(battleId || bataille)}"` : `data-ouvrir-course="${esc(courseId || '')}"`} title="Cadrer le trajet${editable ? ' et ouvrir la lettre modifiable' : ' et lire le pli'}"><img src="/page/icones-commandants/${encodeURIComponent(id)}.svg" alt=""><span class="identite-messager"><b>${esc(nom)}</b><span class="etat-messager ${/retour|attend/i.test(statut) ? 'retour' : /retard|sans/i.test(statut) ? 'attend' : ''}">${esc(statut)}</span><small>${esc(titre || '')} · ${esc(bataille || '')}</small></span><span class="horaires-messager"><span class="horaire-messager"><b>Départ</b> ${esc(tourTexte(depart))}</span><span class="horaire-messager"><b>Arrivée</b> ${esc(tourTexte(arrivee))}</span><span class="horaire-messager"><b>Retour</b> ${esc(tourTexte(retour))}</span></span></button>`;
    for (const mg of courriers) {
      const course = courses.get(mg.id), bataille = course?.bataille || actuels.find((m) => m.id === mg.id)?.bataille?.id || '';
      const ficheBataille = (etat.batailles || []).find((b) => b.id === bataille), msg = actuels.find((m) => m.bataille?.id === bataille), p = d.commandant?.(bataille);
      if (!p || affiches.has(bataille)) continue;
      affiches.add(bataille);
      const statut = course?.genre === 'retour' ? ((course?.silence_tours || 0) > 0 ? 'Retour en retard' : 'Retour attendu') : texteStatut(course?.etat || mg.etat, (course?.silence_tours || 0) > 0);
      cartes.push(carteHTML({ id: p.id, nom: p.nom, titre: p.titre, battleId: bataille, bataille: ficheBataille?.nom || bataille, statut, depart: course?.parti_au_tour ?? Number(/tour\s+(\d+)/i.exec(mg.depart || '')?.[1]), arrivee: course?.arrivee_prevue_au_tour ?? Number(/tour\s+(\d+)/i.exec(mg.arrivee_prevue || '')?.[1]), retour: course?.attendu_au_tour ?? course?.retour_prevu, editable: !!msg && !!scelles, courseId: mg.id }));
    }
    for (const m of actuels) {
      if (affiches.has(m.bataille.id)) continue;
      const p = d.commandant?.(m.bataille.id); if (!p) continue;
      affiches.add(m.bataille.id);
      cartes.push(carteHTML({ id: p.id, nom: p.nom, titre: p.titre, battleId: m.bataille.id, bataille: m.bataille.nom, statut: d.etatMessager?.(m.bataille.id)?.etat === 'retour' ? 'Retour en cours' : 'En route', depart: Number(etat.partie?.tour), arrivee: m.acheminement?.agit_au_tour, retour: Number(m.acheminement?.agit_au_tour) + 1, editable: true, courseId: m.bataille.id }));
    }
    const vol = cav.en_reconnaissance ? '<p class="vide-messagers">Reconnaissance en cours : les cavaliers attendent votre retour.</p>' : '';
    el.hidden = !cartes.length && !vol;
    el.innerHTML = `<h4>Cavaliers en route</h4>${vol}<div class="liste-messagers">${cartes.join('') || '<p class="vide-messagers">Aucun cavalier en route.</p>'}</div>`;
  }

  /** À rappeler quand la vue change (etat.cavaliers) : cartouche et bulles de la carte. */
  function rafraichir(fil) {
    // Un rapport peut recevoir son texte après la création de sa bulle, avec le même id. Comparer les seuls ids
    // empêchait alors le cartouche du commandant de se redessiner quand sa réponse arrivait.
    const s = JSON.stringify([d.tour(), etat.messages_scelles?.scelles_le || null, (etat.cavaliers?.rentres || []).map((m) => [m.id, m.rentre_au_tour, m.ordre]), (etat.messages_scelles?.messages || []).map((m) => [m.id, m.bataille?.id, m.mission, m.limite, m.imprevu, m.compte_rendu]), etat.messagers?.map((m) => [m.id, m.etat, m.depart, m.arrivee_prevue, m.vers]), etat.cavaliers?.attendus || null, (etat.cavaliers?.rapports || []).map((b) => [b.id, b.commandant, b.genre, b.releve]), etat.correspondances_commandants || null, !!etat.cavaliers?.en_reconnaissance]);
    if (s === signature) return;
    signature = s;
    dessiner();
    dessinerMessagesCommandants();
    try { poserBulles(fil); } catch { /* la carte n'est pas prête : on réessaiera au prochain changement */ signature = ''; }
  }
  d.carte?.on('vue', dessinerMessagesCommandants);
  const zone = d.coucheCarte || document.getElementById('zone-carte');
  if (typeof ResizeObserver === 'function' && zone) new ResizeObserver(dessinerMessagesCommandants).observe(zone);
  const cartouche = (id) => coucheCommandants.querySelector('[data-bataille="' + CSS.escape(id) + '"]');
  const cleReponseLue = (bataille, rapport) => `le-conseil:reponse-commandant-lue:${etat.partie?.id || 'partie'}:${etat.siege || etat.camp || 'camp'}:${bataille}:${rapport}`;
  const luesEnMemoire = new Set();
  const reponseLue = (bataille, rapport) => {
    const cle = cleReponseLue(bataille, rapport);
    if (luesEnMemoire.has(cle)) return true;
    try { return localStorage.getItem(cle) === '1'; } catch { return false; }
  };
  const marquerReponseLue = (el) => {
    const rapport = el?.dataset.reponseId;
    if (!rapport || el.dataset.nonLu !== '1') return;
    const cle = cleReponseLue(el.dataset.bataille, rapport);
    luesEnMemoire.add(cle);
    try { localStorage.setItem(cle, '1'); } catch { /* la lecture reste mémorisée jusqu'au rechargement */ }
    el.dataset.nonLu = '0'; el.querySelector('.non-lu')?.remove();
  };
  const toggleMessages = (id) => {
    const el = cartouche(id); if (!el) return false;
    const ouvre = !el.classList.contains('ouverte');
    if (ouvre) marquerReponseLue(el);
    el.classList.toggle('ouverte', ouvre); el.classList.toggle('plie', !ouvre); el._placer?.(); return true;
  };
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const ouverte = coucheCommandants.querySelector('.cartouche-commandant-carte.ouverte');
    if (!ouverte) return;
    toggleMessages(ouverte.dataset.bataille);
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  return { quiFil, htmlFil, htmlBulle, rafraichir, dessiner, dessinerMessagesCommandants, aMessages: (id) => !!cartouche(id), toggleMessages };
}
