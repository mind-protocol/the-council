// Les messages aux commandants de bataille (serveur : outils/messages-commandants.mjs).
//
// Le chef des armées écrit un message par bataille quand un plan est adopté, et c'est lui qui les fait partir : le
// serveur les scelle dès sa réponse (champ « partis » dans le fil). Ce module montre seulement ce qui est parti — à
// qui, quoi, par quel chemin et en combien de temps. Le souverain ne les corrige pas ; il peut tout retenir, ou dire
// qu'il n'envoie rien ce tour. Si le réglage « fin de tour automatique » est allumé (echelles/ville.json), la feuille
// est rendue toute seule après un court compte à rebours, annulable ici.
//
// d : { etat, api(chemin), envoyer(url, methode, corps), esc, hote (l'élément après lequel se pose le panneau),
//       fil: () => les messages du fil, lectureSeule: () => bool, rendre: () => rend la feuille, voir(lieu), dire(texte) }

const STYLE = `
#messages-cmd { margin: 6px 0; padding: 7px 9px; background: color-mix(in srgb, #fffdf6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border: 1px solid #b9cbdc; border-left: 4px solid #1f4a7a; border-radius: 4px; font-size: 12.5px; line-height: 1.35; }
#messages-cmd { flex: 0 0 auto; max-height: 32vh; overflow-y: auto; }
#messages-cmd[hidden] { display: none; }
#messages-cmd details.msg > summary { cursor: pointer; margin-bottom: 0; }
#messages-cmd details.msg[open] > summary { margin-bottom: 4px; }
#messages-cmd h4 { margin: 0 0 4px; font: 600 13.5px Georgia, serif; }
#messages-cmd .aide-msg { margin: 0 0 6px; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-size: 11.5px; }
#messages-cmd .msg { margin: 6px 0; padding: 6px 7px; background: color-mix(in srgb, #fff var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border: 1px solid #d9d0b8; border-radius: 4px; }
#messages-cmd .msg .tete { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; margin-bottom: 4px; }
#messages-cmd .msg .tete b { font-family: Georgia, serif; font-size: 13px; }
#messages-cmd .msg .trajet { font-size: 11px; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
#messages-cmd .msg .trajet.cavalier::before { content: "🐎 "; }
#messages-cmd .msg .trajet.voix::before { content: "🗣 "; }
#messages-cmd .msg .trajet.aucun { color: color-mix(in srgb, #a3182b var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-weight: 600; }
#messages-cmd .msg label { display: block; margin-top: 4px; font-size: 10.5px; text-transform: uppercase; letter-spacing: .05em; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
#messages-cmd .msg textarea { display: block; width: 100%; box-sizing: border-box; min-height: 2.6em; margin-top: 1px; padding: 3px 5px; font: inherit; border: 1px solid #cfc4aa; border-radius: 3px; background: color-mix(in srgb, #fffdf6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); resize: vertical; }
#messages-cmd .msg p { margin: 2px 0 0; white-space: pre-wrap; }
#messages-cmd .msg .tete button, #messages-cmd .pied button { width: auto; border: 1px solid #b9ad92; background: color-mix(in srgb, #fffdf6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); color: inherit; border-radius: 3px; padding: 2px 8px; font-size: 12px; cursor: pointer; }
#messages-cmd .msg .tete button.retirer { margin-left: auto; border-style: dashed; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
#messages-cmd .pied { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 6px; }
#messages-cmd .pied button.partir { background: #2f8f4e; color: #fff; border-color: #2f8f4e; font-weight: 600; padding: 4px 12px; }
#messages-cmd .pied button:disabled { background: color-mix(in srgb, #e4dfd2 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border-color: #cfc4aa; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); cursor: not-allowed; }
#messages-cmd .compte { color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-size: 11.5px; }
#messages-cmd .compte.manque, #messages-cmd .erreur { color: color-mix(in srgb, #a3182b var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-weight: 600; }
#messages-cmd .rebours { flex: 1 1 100%; padding: 5px 8px; background: color-mix(in srgb, #fbeed3 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border: 1px solid #d9a441; border-radius: 4px; font-weight: 600; display: flex; align-items: center; gap: 8px; }
#messages-cmd .rebours button { margin-left: auto; }
.resume-messages, .hypothese-ennemi { display: block; margin-top: 6px; padding: 4px 7px; border-left: 3px solid #1f4a7a; background: rgba(31, 74, 122, .06); font-size: 12px; white-space: normal; }
.hypothese-ennemi { border-left-color: #8a5a17; background: rgba(138, 90, 23, .07); }
.hypothese-ennemi b.titre, .resume-messages b.titre { display: block; font-size: 10.5px; text-transform: uppercase; letter-spacing: .05em; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
.hypothese-ennemi ul, .resume-messages ul { margin: 2px 0 0; padding-left: 16px; }
.hypothese-ennemi .cert { display: inline-block; padding: 0 5px; border-radius: 8px; font-size: 10.5px; color: #fff; background: #6b5f55; }
.hypothese-ennemi .cert.vu { background: #2f8f4e; } .hypothese-ennemi .cert.rapporte { background: #1f4a7a; } .hypothese-ennemi .cert.suppose { background: #a3182b; }
.hypothese-ennemi small { color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
`;
const PARTIES = [['mission', 'Mission'], ['limite', 'Limite à ne pas franchir'], ['imprevu', "Devant l'imprévu"], ['compte_rendu', 'Compte rendu attendu']];
const CERT = { vu: 'vu', rapporte: 'rapporté', suppose: 'supposé' };

export function creerMessagesPage(d) {
  const { etat, esc } = d;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const el = Object.assign(document.createElement('div'), { id: 'messages-cmd', hidden: true });
  d.hote.after(el);

  let scelles = etat.messages_scelles || null;      // ce que le chef des armées a fait partir ce tour (ou « rien ce tour »)
  let finAuto = etat.fin_auto || { actif: false, delai_s: 20 };
  let rebours = null;                               // { reste, t } : le compte à rebours avant de rendre la feuille
  let erreur = '', occupe = false, signature = '', vuPartir = null;

  const tour = () => etat.partie?.tour;
  // la dernière réponse du chef des armées, ce tour, dont les messages sont partis
  const derniere = () => [...(d.fil() || [])].reverse().find((m) => m.de === 'conseiller' && m.tour === tour() && m.partis && Array.isArray(m.messages) && m.messages.length) || null;
  // les lettres que la table n'a pas pu adresser, dans la dernière réponse du chef des armées ce tour
  const ecartees = () => [...(d.fil() || [])].reverse().find((m) => m.de === 'conseiller' && m.tour === tour() && (m.messages || m.lettres_ecartees))?.lettres_ecartees || [];
  const htmlEcartees = (l) => (l.length ? `<p class="erreur">${l.length > 1 ? `${l.length} lettres ne sont pas parties` : "Une lettre n'est pas partie"} : ${l.map((x) => esc(String(x).replace(/^lettre écartée : /, ''))).join(' ; ')}. Redemandez-la au chef des armées.</p>` : '');
  const requis = (ms) => ms.filter((m) => m.acheminement?.moyen !== 'voix').length;
  const libres = () => scelles?.cavaliers?.libres ?? etat.cavaliers?.libres ?? null;

  // Le tour ne se rend de lui-même qu'au MAXIMUM de messages : chaque bataille du souverain a le sien, ou plus un
  // cavalier n'est libre. Un seul message parti ne suffit pas : d'autres peuvent suivre.
  const mesBatailles = () => (etat.batailles || []).filter((b) => b.a_moi || b.siege === (etat.moi?.siege || etat.moi));
  function auMaximum(sc) {
    const ms = sc?.messages || [], bs = mesBatailles(), l = sc?.cavaliers?.libres ?? etat.cavaliers?.libres ?? null;
    if (!ms.length) return false;
    const servies = new Set(ms.map((m) => m.bataille?.id));
    return (bs.length > 0 && bs.every((b) => servies.has(b.id))) || (l != null && requis(ms) >= l);
  }

  function htmlCarte(m) {
    const tr = m.acheminement || {};
    // repliée : seule la tête se voit (à qui, par quel moyen) ; le texte s'ouvre d'un clic, pour ne pas couvrir le fil
    return `<details class="msg"><summary class="tete"><b>${esc(m.bataille?.nom || '?')}</b><span>${esc(m.bataille?.chef || '')}</span>`
      + `<span class="trajet ${esc(tr.moyen || '')}">${esc(tr.texte || '')}</span>`
      + (m.lieu ? `<button type="button" data-msg="voir" data-lieu="${esc(JSON.stringify({ x: m.lieu.x, y: m.lieu.y }))}">Voir le lieu</button>` : '') + '</summary>'
      + PARTIES.map(([k, nom]) => (m[k] ? `<label>${nom}</label><p>${esc(m[k])}</p>` : '')).join('') + '</details>';
  }
  function htmlCompte(ms) {
    const n = requis(ms), l = libres();
    if (!ms.length) return '';
    const base = `${n} par cavalier, ${ms.length - n} à la voix`;
    return l != null && n > l ? `<span class="compte manque">${base} — ${l} cavalier${l > 1 ? 's' : ''} libre${l > 1 ? 's' : ''} seulement : les derniers de la liste ne partiront pas ce tour.</span>` : `<span class="compte">${base}</span>`;
  }

  function dessiner() {
    if (!etat.par_messages || d.lectureSeule()) { arreter(); el.hidden = true; return; }
    const reco = etat.en_reconnaissance ? '<p class="aide-msg">Vous êtes en reconnaissance ce tour : aucun plan ne peut être adopté et aucun message ne part en votre nom.</p>' : '';
    const perdues = htmlEcartees(ecartees());
    if (!scelles && !finAuto.actif && !reco && !perdues) { el.hidden = true; return; }
    el.hidden = false;
    const err = perdues + (erreur ? `<p class="erreur">${esc(erreur)}</p>` : '');
    const fin = rebours ? `<span class="rebours">Votre tour sera rendu dans <span data-reste>${rebours.reste}</span> s<button type="button" data-msg="stop">Annuler</button></span>` : '';
    if (!scelles) {
      el.innerHTML = `<h4>Messages aux commandants</h4>${reco}${err}<div class="pied">`
        + (finAuto.actif ? `<button type="button" data-msg="rien" ${occupe ? 'disabled' : ''}>Ne rien envoyer ce tour</button><span class="compte">Le chef des armées n'a fait partir aucun message ce tour.</span>` : '') + '</div>';
      return;
    }
    const ms = scelles.messages;
    el.innerHTML = `<h4>${ms.length ? `Messages partis (${ms.length})` : 'Aucun message ce tour'}</h4>`
      + `<p class="aide-msg">${ms.length ? 'Le chef des armées les a fait partir : à la voix dans votre secteur, sinon par cavalier. Chaque commandant décidera lui-même des ordres de ses troupes en recevant le sien.' : 'Les batailles poursuivent sur leur dernier message.'}</p>`
      + err + ms.map(htmlCarte).join('')
      + `<div class="pied">${fin || `<span class="compte">${ms.length && !auMaximum(scelles) ? 'D’autres messages peuvent encore partir. Quand vous avez fini, pressez « Fin du tour ».' : 'Il vous reste à presser « Fin du tour ».'}</span>`}${htmlCompte(ms)}`
      + (ms.length ? `<button type="button" class="retirer" data-msg="retenir" ${occupe ? 'disabled' : ''}>Tout retenir</button>` : '') + '</div>';
  }

  function arreter() { if (rebours) { clearInterval(rebours.t); rebours = null; } }
  function lancerRebours() {
    arreter();
    if (!finAuto.actif || d.lectureSeule()) return;
    rebours = { reste: finAuto.delai_s, t: setInterval(() => {
      if (!rebours) return;
      if (d.lectureSeule() || !scelles) { arreter(); return dessiner(); }
      rebours.reste--;
      if (rebours.reste > 0) { const s = el.querySelector('[data-reste]'); if (s) s.textContent = rebours.reste; else dessiner(); return; }
      arreter(); dessiner();
      d.rendre();
    }, 1000) };
  }

  async function poster(corps, apres) {
    occupe = true; erreur = ''; dessiner();
    try {
      const r = await d.envoyer(d.api('messages'), 'POST', corps);
      scelles = r.messages_scelles || null;
      if (r.fin_auto) finAuto = r.fin_auto;
      apres?.(r);
    } catch (e) { erreur = e.message || String(e); }
    occupe = false; dessiner();
  }
  // Le chef des armées vient de faire partir des messages : on relit ce que la table a scellé, et le compte à rebours
  // démarre si c'est nouveau (au rechargement de la page, rien ne redémarre tout seul).
  async function relire() {
    try {
      const e = await (await fetch(d.api('etat'))).json(), sc = e.messages_scelles || null, neuf = !!sc && sc.scelles_le !== scelles?.scelles_le;
      scelles = sc; etat.en_reconnaissance = !!e.en_reconnaissance;
      if (e.fin_auto) finAuto = e.fin_auto;
      if (neuf && auMaximum(sc)) lancerRebours(); else if (neuf) arreter();
    } catch { /* on réessaiera à la prochaine réponse du chef */ }
    dessiner();
  }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-msg]');
    if (!b) return;
    const act = b.dataset.msg;
    if (act === 'voir') { try { d.voir?.(JSON.parse(b.dataset.lieu)); } catch { /* lieu illisible */ } return; }
    if (act === 'stop') { arreter(); d.dire?.('Fin de tour automatique annulée : pressez « Fin du tour » quand vous voulez.'); return dessiner(); }
    if (act === 'retenir') return poster({ annuler: true }, () => { arreter(); });
    if (act === 'rien') return poster({ messages: [] }, (r) => { if (r.messages_scelles) lancerRebours(); });
  });
  document.addEventListener('keydown', (e) => { if (rebours && e.key === 'Escape') { arreter(); dessiner(); } }, true);

  setInterval(() => {
    const q = derniere()?.quand || null;
    if (q !== vuPartir) { vuPartir = q; if (q) relire(); }
    const s = JSON.stringify([d.lectureSeule(), scelles?.scelles_le || null, ecartees()]);
    if (s !== signature) { signature = s; dessiner(); }
  }, 1000);
  dessiner();

  // ---- dans le fil, sous le message du chef des armées : son hypothèse sur l'ennemi, et ce qu'il a fait partir
  function resume(m) {
    if (m.de !== 'conseiller') return '';
    let h = '';
    if (Array.isArray(m.hypothese) && m.hypothese.length)
      h += `<span class="hypothese-ennemi"><b class="titre">Ce qu'il croit de l'ennemi</b><ul>${m.hypothese.map((x) => `<li><b>${esc(x.ou_texte || '?')}</b> : ${esc(x.quoi)}${x.combien ? ', ' + esc(x.combien) : ''} <span class="cert ${esc(x.certitude)}">${esc(CERT[x.certitude] || x.certitude)}</span>${x.source ? ` <small>${esc(x.source)}</small>` : ''}${x.dement ? `<br><small>Démenti si : ${esc(x.dement)}</small>` : ''}</li>`).join('')}</ul></span>`;
    if (Array.isArray(m.messages) && m.messages.length)
      h += `<span class="resume-messages"><b class="titre">${m.messages.length} message${m.messages.length > 1 ? 's partis' : ' parti'} pour les commandants</b><ul>${m.messages.map((x) => `<li title="${esc(PARTIES.map(([k, nom]) => (x[k] ? `${nom} : ${x[k]}` : '')).filter(Boolean).join('\n'))}"><b>${esc(x.bataille?.nom || '?')}</b> (${esc(x.acheminement?.texte || '')}) — ${esc(x.mission)}</li>`).join('')}</ul></span>`;
    if (m.retenus) h += `<span class="resume-messages"><b class="titre">${esc(m.retenus)}</b></span>`;
    if (m.plan_adopte?.nom) h += `<span class="resume-messages"><b class="titre">Plan adopté : « ${esc(m.plan_adopte.nom)} »</b></span>`;
    if (Array.isArray(m.lettres_ecartees) && m.lettres_ecartees.length) h += `<span class="resume-messages" style="border-left-color:#a3182b;color:color-mix(in srgb, #a3182b var(--part-texte, 100%), var(--nuit-texte, #efe7d6))"><b class="titre" style="color:color-mix(in srgb, #a3182b var(--part-texte, 100%), var(--nuit-texte, #efe7d6))">Lettres non parties</b><ul>${m.lettres_ecartees.map((x) => `<li>${esc(String(x).replace(/^lettre écartée : /, ''))}</li>`).join('')}</ul></span>`;
    return h;
  }
  return { resume, dessiner, etat: () => ({ scelles, rebours: rebours?.reste ?? null, finAuto }) };
}
