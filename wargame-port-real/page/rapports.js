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
#cavaliers-route ul { margin: 0; padding: 0; list-style: none; }
#cavaliers-route li { margin: 2px 0; padding-left: 20px; position: relative; }
#cavaliers-route li::before { content: "🐎"; position: absolute; left: 0; }
#cavaliers-route li.silence { color: color-mix(in srgb, #a3182b var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-weight: 600; }
#cavaliers-route li.silence::before { content: "…"; font-weight: 700; }
#cavaliers-route li.personne { color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
#cavaliers-route li.personne::before { content: "·"; }
#cavaliers-route .note-cav { margin: 0 0 4px; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-size: 11.5px; }
#cavaliers-route .note-cav.vol { color: color-mix(in srgb, #1f4a7a var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-weight: 600; }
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
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const el = Object.assign(document.createElement('div'), { id: 'cavaliers-route', hidden: true });
  d.hote.after(el);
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
    const avant = (b.lettre_en_main ? `<span class="avant">${esc(b.lettre_en_main.texte)}</span>` : '') + (b.ecrit_avant_ordre || []).map((o) => `<span class="avant">Écrit avant de recevoir votre ordre parti au tour ${esc(o.parti_au_tour)} (« ${esc(o.ordre || '')} »).</span>`).join('');
    const voixCmd = c
      ? `<span class="voix commandant"><b class="titre">Ce que ${esc(nom)} lui a confié${c.ecrit_au_tour != null ? ` — écrit au début du tour ${esc(c.ecrit_au_tour)}` : ''}</b>${c.texte ? `« ${esc(c.texte)} »` : ''}`
        + (c.intention ? `<span class="plus"><b>Son intention :</b> ${esc(c.intention)}</span>` : '') + (c.demande ? `<span class="plus"><b>Il demande :</b> ${esc(c.demande)}</span>` : '') + (c.ordres?.length ? `<span class="plus"><b>Ses ordres à sa bataille :</b> ${c.ordres.map(esc).join(' · ')}</span>` : '') + '</span>'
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
        + (b.commandant?.texte ? `<span>${esc(b.commandant_nom || 'Le commandant')} : « ${esc(b.commandant.texte.length > 260 ? b.commandant.texte.slice(0, 259) + '…' : b.commandant.texte)} »</span>` : '')
        + (b.cavalier ? `<span class="note"><i>Vu en route : ${esc(b.cavalier)}</i></span>` : '') + '<span class="note">Cliquez : le rapport entier.</span>');
      m.el.addEventListener('click', () => { liste = bs; montrer(i); const msg = (fil() || []).find((x) => x.bulle?.id === b.id); if (msg) d.versFil(msg.quand); });
    });
  }

  // ---- 3. le cartouche « Cavaliers en route »
  function dessiner() {
    const cav = etat.cavaliers, at = cav?.attendus;
    if (!cav || !at) { el.hidden = true; return; }
    const lignes = [];
    for (const x of at.les_miens || []) {
      const silence = x.silence_tours > 0;
      lignes.push(`<li class="${silence ? 'silence' : ''}">Votre cavalier${x.ordre ? ` (${esc(x.ordre.length > 70 ? x.ordre.slice(0, 69) + '…' : x.ordre)})` : ''} : `
        + (silence ? `sans nouvelles depuis ${pluriel(x.silence_tours, 'tour')} — on l'attendait à la fin du tour ${esc(x.attendu_au_tour)}` : `parti au tour ${esc(x.parti_au_tour)}, attendu de retour ${quand(x.attendu_au_tour)}`) + '</li>');
    }
    for (const x of at.des_batailles || []) {
      const dernier = x.dernier_rapport_au_tour != null ? `dernières nouvelles : tour ${esc(x.dernier_rapport_au_tour)}` : 'aucune nouvelle encore';
      const silence = x.silence_tours > 0;
      lignes.push(x.cavalier
        ? `<li class="${silence ? 'silence' : ''}"><b>${esc(x.nom)}</b> : ${silence ? `son cavalier se tait depuis ${pluriel(x.silence_tours, 'tour')} (attendu à la fin du tour ${esc(x.attendu_au_tour)})` : `son cavalier est en route, attendu ${quand(x.attendu_au_tour)}`} — ${dernier}</li>`
        : `<li class="personne"><b>${esc(x.nom)}</b> : ${x.premier_cavalier_a_venir ? 'aucun cavalier encore parti — le premier quitte le commandant à la fin de ce tour, avec ce qu\'il a écrit' : 'aucun cavalier en route (commandant auprès de vous, coupé de vous, ou son cavalier pas rentré)'} — ${dernier}</li>`);
    }
    const vol = cav.en_reconnaissance ? '<p class="note-cav vol">Vous êtes en vol de reconnaissance : aucun cavalier ne vous trouve. Ceux qui arrivent vous attendent au quartier général et parleront à votre retour.</p>' : '';
    const rien = !(cav.rapports || []).length && (at.des_batailles || []).length
      ? '<p class="note-cav">Aucun rapport ne vous est encore parvenu : un commandant écrit au début du tour, son cavalier part à la fin du tour et vous parle en arrivant. Le tout premier état d\'une bataille se pose sur la carte sans cavalier.</p>' : '';
    const note = cav.bulles ? '<p class="note-cav">Les nouvelles de vos batailles arrivent par eux, pas par l\'arbitre.</p>' : '';
    el.hidden = !lignes.length && !vol;
    el.innerHTML = `<h4>Cavaliers en route</h4>${vol}${note}${rien}<ul>${lignes.join('') || '<li class="personne">Personne en route.</li>'}</ul>`;
  }

  /** À rappeler quand la vue change (etat.cavaliers) : cartouche et bulles de la carte. */
  function rafraichir(fil) {
    const s = JSON.stringify([d.tour(), etat.cavaliers?.attendus || null, (etat.cavaliers?.rapports || []).map((b) => b.id), !!etat.cavaliers?.en_reconnaissance]);
    if (s === signature) return;
    signature = s;
    dessiner();
    try { poserBulles(fil); } catch { /* la carte n'est pas prête : on réessaiera au prochain changement */ signature = ''; }
  }
  return { quiFil, htmlFil, htmlBulle, rafraichir, dessiner };
}
