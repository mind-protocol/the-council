// Les messages aux commandants de bataille (serveur : outils/messages-commandants.mjs).
//
// Le chef des armées rédige les messages ; le souverain peut les corriger et les faire réécrire.
//
// d : { etat, api(chemin), envoyer(url, methode, corps), esc, hote (l'élément après lequel se pose le panneau),
//       fil: () => les messages du fil, lectureSeule: () => bool, rendre: () => rend la feuille, voir(lieu), dire(texte) }

const STYLE = `
#messages-cmd { margin: 6px 0; padding: 7px 9px; background: color-mix(in srgb, #fffdf6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border: 1px solid #b9cbdc; border-left: 4px solid #1f4a7a; border-radius: 4px; font-size: 12.5px; line-height: 1.35; }
#messages-cmd { flex: 0 0 auto; max-height: 48vh; overflow-y: auto; }
#messages-cmd[hidden] { display: none; }
#messages-cmd details.msg > summary { cursor: pointer; margin-bottom: 0; }
#messages-cmd details.msg[open] > summary { margin-bottom: 4px; }
#messages-cmd h4 { margin: 0 0 4px; font: 600 13.5px Georgia, serif; }
#messages-cmd .aide-msg { margin: 0 0 6px; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-size: 11.5px; }
#messages-cmd .msg { margin: 6px 0; padding: 6px 7px; background: color-mix(in srgb, #fff var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border: 1px solid #d9d0b8; border-radius: 4px; }
#messages-cmd .msg .tete { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; margin-bottom: 4px; }
#messages-cmd .msg .tete b { font-family: Georgia, serif; font-size: 13px; }
#messages-cmd .msg .identite { display: flex; align-items: center; gap: 6px; min-width: 0; }
#messages-cmd .msg .identite img { width: 27px; height: 31px; object-fit: contain; flex: 0 0 auto; }
#messages-cmd .msg .identite small { display: block; font-size: 10.5px; font-weight: 400; }
#messages-cmd .msg .extrait { display: block; flex-basis: 100%; margin-left: 33px; }
#messages-cmd .msg .trajet { font-size: 11px; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
#messages-cmd .msg .trajet.cavalier img { width: 18px; height: 20px; object-fit: contain; vertical-align: middle; margin-right: 3px; }
#messages-cmd .acheminement { display: grid; gap: 3px; min-width: 0; color: color-mix(in srgb, #514632 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-size: 11.5px; line-height: 1.3; }
#messages-cmd .acheminement .achem-entete { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
#messages-cmd .acheminement .achem-badge { display: inline-flex; align-items: center; gap: 3px; padding: 2px 6px; border: 1px solid #d6c9aa; border-radius: 10px; background: color-mix(in srgb, #f7f1e4 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); font-size: 10.5px; font-weight: 650; }
#messages-cmd .acheminement .achem-badge.important { border-color: #9c7d42; color: #694c13; }
#messages-cmd .acheminement .achem-route { overflow-wrap: anywhere; }
#messages-cmd .acheminement .achem-route small, #messages-cmd .acheminement .achem-note { display: block; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-size: 10.5px; }
#messages-cmd .acheminement .achem-note { padding-left: 6px; border-left: 2px solid #b9ad92; }
#messages-cmd .acheminement .achem-note.risque { border-color: #a3182b; color: #8d2530; }
#messages-cmd .msg .tete > .acheminement { flex-basis: 100%; margin-left: 33px; }
#messages-cmd .resume-messages .acheminement { margin: 4px 0 2px; padding: 5px 7px; border: 1px solid rgba(139,109,56,.25); border-radius: 4px; background: rgba(139,109,56,.06); }
#messages-cmd .resume-messages .achem-badge { background: color-mix(in srgb, #fffdf6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); }
.resume-messages .acheminement { display: grid; gap: 3px; margin: 4px 0 2px; padding: 5px 7px; border: 1px solid rgba(139,109,56,.25); border-radius: 4px; background: rgba(139,109,56,.06); color: inherit; font-size: 11.5px; line-height: 1.3; }
.resume-messages .achem-entete { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.resume-messages .achem-badge { display: inline-flex; align-items: center; padding: 2px 6px; border: 1px solid #d6c9aa; border-radius: 10px; background: color-mix(in srgb, #fffdf6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); font-size: 10.5px; font-weight: 650; }
.resume-messages .achem-badge.important { border-color: #9c7d42; color: #694c13; }
.resume-messages .achem-route { overflow-wrap: anywhere; }
.resume-messages .achem-route small, .resume-messages .achem-note { display: block; color: color-mix(in srgb, #6b5f55 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); font-size: 10.5px; }
.resume-messages .achem-note { padding-left: 6px; border-left: 2px solid #b9ad92; }
.resume-messages .achem-note.risque { border-color: #a3182b; color: #8d2530; }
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
  let erreur = '', occupe = false, signature = '', vuPartir = null;

  const tour = () => etat.partie?.tour;
  const texteRiche = (t) => esc(String(t ?? ''))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(«"'’])\*([^*\s][^*]*?)\*(?=[\s.,;:!?»)"'’]|$)/g, '$1<em>$2</em>');
  const formatDistance = (m) => Number.isFinite(Number(m)) ? `${new Intl.NumberFormat('fr-FR').format(Number(m))} m` : '';
  function htmlAcheminement(a) {
    if (!a || !['cavalier', 'voix'].includes(a.moyen)) return a?.texte ? `<span class="trajet ${esc(a.moyen || '')}">${esc(a.texte)}</span>` : '';
    if (a.moyen === 'voix') {
      const effet = Number(a.agit_au_tour) <= Number(tour()) ? 'Ordres repris dès ce tour' : `Ordres repris au tour ${esc(a.agit_au_tour)}`;
      return `<span class="acheminement voix"><span class="achem-entete"><span class="achem-badge">🗣 De vive voix</span><span class="achem-badge important">${effet}</span></span></span>`;
    }
    const distance = formatDistance(a.distance_m), portee = formatDistance(a.voix_m);
    const chemin = String(a.route || '').replace(/^par\s+/i, '').replace(/,\s*\d+\s*min\b.*$/i, '').trim();
    const risques = a.risques || {}, menaces = Number(risques.seul || 0) + Number(risques.dispute || 0);
    const risque = menaces
      ? `${risques.seul ? `${risques.seul} quartier(s) tenu(s) par l'ennemi` : ''}${risques.seul && risques.dispute ? ' · ' : ''}${risques.dispute ? `${risques.dispute} quartier(s) disputé(s)` : ''}`
      : 'Itinéraire estimé sûr d’après la carte connue';
    return `<span class="acheminement cavalier"><span class="achem-entete"><span class="achem-badge">🐎 Par cavalier</span>${distance ? `<span class="achem-badge">${distance} du souverain · hors de portée (${portee || '150 m'})</span>` : `<span class="achem-badge">Hors de portée de voix (${portee || '150 m'})</span>`}<span class="achem-badge important">Ordres au tour ${esc(a.agit_au_tour ?? '?')}</span></span>`
      + `<span class="achem-route"><b>Route estimée :</b> ${esc(chemin || 'directe')}<small>Environ ${esc(a.minutes ?? '?')} min si la route est libre · ${esc(risque)}</small></span>`
      + `<span class="achem-note">À moins de ${esc(portee || '150 m')}, la voix suffit : le commandant peut reprendre ses ordres sans attendre le cavalier.</span></span>`;
  }
  // la dernière réponse du chef des armées, ce tour, dont les messages sont partis
  const derniere = () => [...(d.fil() || [])].reverse().find((m) => m.de === 'conseiller' && m.tour === tour() && m.partis && Array.isArray(m.messages) && m.messages.length) || null;
  // les lettres que la table n'a pas pu adresser, dans la dernière réponse du chef des armées ce tour
  const ecartees = () => [...(d.fil() || [])].reverse().find((m) => m.de === 'conseiller' && m.tour === tour() && (m.messages || m.lettres_ecartees))?.lettres_ecartees || [];
  const htmlEcartees = (l) => (l.length ? `<p class="erreur">${l.length > 1 ? `${l.length} lettres ne sont pas parties` : "Une lettre n'est pas partie"} : ${l.map((x) => esc(String(x).replace(/^lettre écartée : /, ''))).join(' ; ')}. Redemandez-la au chef des armées.</p>` : '');
  const requis = (ms) => ms.filter((m) => m.acheminement?.moyen !== 'voix').length;
  const libres = () => scelles?.cavaliers?.libres ?? etat.cavaliers?.libres ?? null;

  function htmlCarte(m) {
    const tr = m.acheminement || {};
    const commandant = d.commandant?.(m.bataille?.id), nom = commandant?.nom || m.bataille?.chef || '';
    // repliée : seule la tête se voit (à qui, par quel moyen) ; le texte s'ouvre d'un clic, pour ne pas couvrir le fil
    return `<details class="msg"><summary class="tete"><span class="identite">${commandant ? `<img src="/page/icones-commandants/${encodeURIComponent(commandant.id)}.svg" alt="">` : ''}<span><b>${esc(nom || m.bataille?.nom || '?')}</b>${commandant?.titre ? `<small>${esc(commandant.titre)}</small>` : ''}</span></span><span>${esc(m.bataille?.nom || '')}</span>`
      + htmlAcheminement(tr)
      + `<span class="extrait">${texteRiche(String(m.mission || '').replace(/\s+/g, ' ').slice(0, 170))}${String(m.mission || '').length > 170 ? '…' : ''}</span>`
      + (m.lieu ? `<button type="button" data-msg="voir" data-lieu="${esc(JSON.stringify({ x: m.lieu.x, y: m.lieu.y }))}">Voir le lieu</button>` : '') + '</summary>'
      + PARTIES.map(([k, nom]) => `<label>${nom}</label><textarea data-champ="${k}" data-bataille="${esc(m.bataille?.id || '')}" maxlength="${({ mission: 900, limite: 600, imprevu: 900, compte_rendu: 400 })[k]}" rows="${k === 'mission' || k === 'imprevu' ? 3 : 2}">${esc(m[k] || '')}</textarea>`).join('')
      + `<div class="pied"><button type="button" data-msg="chef" data-id="${esc(m.bataille?.id || '')}" data-nom="${esc(m.bataille?.nom || '')}">🎙 Envoyer ce message au chef</button><button type="button" data-msg="sauver">Enregistrer les modifications</button></div></details>`;
  }
  function htmlCompte(ms) {
    const n = requis(ms), l = libres();
    if (!ms.length) return '';
    const base = `${n} par cavalier, ${ms.length - n} à la voix`;
    return l != null && n > l ? `<span class="compte manque">${base} — ${l} cavalier${l > 1 ? 's' : ''} libre${l > 1 ? 's' : ''} seulement : les derniers de la liste ne partiront pas ce tour.</span>` : `<span class="compte">${base}</span>`;
  }

  function dessiner() {
    if (d.vide) d.vide.hidden = !!scelles;
    if (!etat.par_messages || d.lectureSeule()) { el.hidden = true; return; }
    const reco = etat.en_reconnaissance ? '<p class="aide-msg">Vous êtes en reconnaissance ce tour : aucun plan ne peut être adopté et aucun message ne part en votre nom.</p>' : '';
    const perdues = htmlEcartees(ecartees());
    if (!scelles && !reco && !perdues) { el.hidden = true; return; }
    el.hidden = false;
    const err = perdues + (erreur ? `<p class="erreur">${esc(erreur)}</p>` : '');
    if (!scelles) {
      el.innerHTML = `<h4>Messages aux commandants</h4>${reco}${err}`;
      return;
    }
    const ms = scelles.messages;
    el.innerHTML = `<h4>${ms.length ? `Messages partis (${ms.length})` : 'Aucun message ce tour'}</h4>`
      + `<p class="aide-msg">${ms.length ? 'Le chef des armées les a fait partir : à la voix dans votre secteur, sinon par cavalier. Chaque commandant décidera lui-même des ordres de ses troupes en recevant le sien.' : 'Les batailles poursuivent sur leur dernier message.'}</p>`
      + err + ms.map(htmlCarte).join('')
      + `<div class="pied"><span class="compte">Modifiez les champs puis enregistrez. Le tour ne sera rendu que lorsque vous presserez « Fin du tour ».</span>${htmlCompte(ms)}`
      + (ms.length ? `<button type="button" class="retirer" data-msg="retenir" ${occupe ? 'disabled' : ''}>Tout retenir</button>` : '') + '</div>';
  }

  async function poster(corps, apres) {
    occupe = true; erreur = ''; dessiner();
    try {
      const r = await d.envoyer(d.api('messages'), 'POST', corps);
      scelles = r.messages_scelles || null;
      etat.messages_scelles = scelles;
      apres?.(r);
      d.onChange?.();
    } catch (e) { erreur = e.message || String(e); }
    occupe = false; dessiner();
  }
  // Le chef des armées vient de faire partir des messages : on relit la copie scellée par la table.
  async function relire() {
    let changed = false;
    try {
      const e = await (await fetch(d.api('etat'))).json(), sc = e.messages_scelles || null;
      changed = JSON.stringify(etat.messages_scelles || null) !== JSON.stringify(sc);
      scelles = sc; etat.messages_scelles = sc; etat.en_reconnaissance = !!e.en_reconnaissance;
    } catch { /* on réessaiera à la prochaine réponse du chef */ }
    dessiner();
    if (changed) d.onChange?.();
  }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-msg]');
    if (!b) return;
    const act = b.dataset.msg;
    if (act === 'voir') { try { d.voir?.(JSON.parse(b.dataset.lieu)); } catch { /* lieu illisible */ } return; }
    if (act === 'retenir') return poster({ annuler: true });
    if (act === 'sauver') {
      const messages = (scelles?.messages || []).map((m) => ({ bataille: m.bataille?.id, ...Object.fromEntries(PARTIES.map(([k]) => [k, el.querySelector(`textarea[data-bataille="${CSS.escape(m.bataille?.id || '')}"][data-champ="${k}"]`)?.value || ''])) }));
      return poster({ modifier: true, messages });
    }
    if (act === 'chef') {
      const message = PARTIES.map(([k, nom]) => {
        const valeur = el.querySelector(`textarea[data-bataille="${CSS.escape(b.dataset.id || '')}"][data-champ="${k}"]`)?.value.trim();
        return valeur ? `${nom} : ${valeur}` : '';
      }).filter(Boolean).join('\n');
      if (message) Promise.resolve(d.auChef?.(`Pour le message destiné à « ${b.dataset.nom} », voici la version que je veux envoyer :\n${message}`))
        .then(() => d.dire?.('Votre demande est envoyée au chef des armées.'))
        .catch((e) => { erreur = e.message || String(e); dessiner(); });
      return;
    }
  });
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
      h += `<span class="resume-messages"><b class="titre">${m.messages.length} lettre${m.messages.length > 1 ? 's parties' : ' partie'} pour les commandants</b><ul>${m.messages.map((x) => { const p = d.commandant?.(x.bataille?.id); return `<li title="${esc(PARTIES.map(([k, nom]) => (x[k] ? `${nom} : ${x[k]}` : '')).filter(Boolean).join('\n'))}">${p ? `<img class="icone-commandant-message" src="/page/icones-commandants/${encodeURIComponent(p.id)}.svg" alt="">` : ''}<span><b>${esc(p?.nom || x.bataille?.chef || x.bataille?.nom || '?')}</b>${p?.titre ? `<small>${esc(p.titre)}</small>` : ''} · ${esc(x.bataille?.nom || '')}${htmlAcheminement(x.acheminement)}<br>${texteRiche(x.mission)}</span></li>`; }).join('')}</ul></span>`;
    if (m.retenus) h += `<span class="resume-messages"><b class="titre">${esc(m.retenus)}</b></span>`;
    if (m.plan_adopte?.nom) h += `<span class="resume-messages"><b class="titre">Plan adopté : « ${esc(m.plan_adopte.nom)} »</b></span>`;
    if (Array.isArray(m.lettres_ecartees) && m.lettres_ecartees.length) h += `<span class="resume-messages" style="border-left-color:#a3182b;color:color-mix(in srgb, #a3182b var(--part-texte, 100%), var(--nuit-texte, #efe7d6))"><b class="titre" style="color:color-mix(in srgb, #a3182b var(--part-texte, 100%), var(--nuit-texte, #efe7d6))">Lettres non parties</b><ul>${m.lettres_ecartees.map((x) => `<li>${esc(String(x).replace(/^lettre écartée : /, ''))}</li>`).join('')}</ul></span>`;
    return h;
  }
  async function modifierMessage(id, champs) {
    if (!scelles?.messages?.length) throw new Error('Aucun message scellé à modifier.');
    const messages = scelles.messages.map((m) => ({
      bataille: m.bataille?.id,
      ...Object.fromEntries(PARTIES.map(([k]) => [k, String(m.bataille?.id === id && champs?.[k] != null ? champs[k] : m[k] || '')]))
    }));
    await poster({ modifier: true, messages });
    if (erreur) throw new Error(erreur);
    return scelles;
  }
  return { resume, dessiner, rafraichir: dessiner, modifierMessage, setVide: (element) => { d.vide = element; dessiner(); }, etat: () => ({ scelles }) };
}
