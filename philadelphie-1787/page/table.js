// LA PAGE : la salle, le projet, la feuille d'ordres, la fiche d'un délégué, le film des votes.
// Tout vient de /api/etat ; la page ne calcule aucun vote, elle demande le pointage au serveur.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NOM_STATUT = { vote: 'Voté', propose: 'Proposé', ouvert: 'À débattre', bloque: 'Bloqué', comite: 'En comité' };

let E = null;                 // l'état vu par le joueur
let regard = null;            // { question, option } : ce qu'on regarde dans la salle
let pointage = null;          // le pointage de ce qu'on regarde
let ficheDe = null;           // le délégué dont la fiche est ouverte
let enAttente = false;

async function appel(chemin, corps) {
  const r = await fetch(chemin, corps === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  const j = await r.json().catch(() => ({ erreur: 'Réponse illisible.' }));
  if (!r.ok && !j.erreur) j.erreur = `Erreur ${r.status}.`;
  return j;
}
const Q = (id) => E.questions.find((q) => q.id === id);
const O = (q, o) => Q(q).options.find((x) => x.id === o);
const etatDe = (id) => E.etats.find((e) => e.id === id);
const delegue = (id) => E.delegues.find((d) => d.id === id);
const ouverte = (q) => E.ouvertes.includes(q);
const titreMotion = (m) => m.type === 'renvoi' ? `Renvoyer à un comité : ${Q(m.question).court.toLowerCase()}` : (m.elements.length > 1 ? 'Paquet — ' : '') + m.elements.map((e) => `${Q(e.question).court} : ${O(e.question, e.option).texte.toLowerCase()}`).join(' ; ');
const optionRef = (q) => E.projet[q].courante || E.projet[q].proposee;

// ------------------------------------------------------------------ l'en-tête
function entete() {
  const fini = E.phase === 'fini';
  const obj = E.objectifs.map((o) => {
    const ok = o.etats ? E.etats.filter((e) => !e.absent && e.disposition >= E.seuil_signer).length >= o.etats : E.projet[o.question].statut === 'vote' && E.projet[o.question].courante === o.option;
    return `<span class="objectif ${ok ? 'atteint' : 'manque'}">${ok ? '✓' : '○'} ${esc(o.texte)}</span>`;
  }).join('');
  $('entete').innerHTML = `<h1>Philadelphie, 1787</h1>
    <span class="date">${fini ? 'La session est close' : `Semaine ${E.semaine} sur ${E.semaines} — ${esc(E.dates)}`}</span>
    ${E.films.length ? `<button class="discret" id="revoir">Revoir la semaine ${E.films[E.films.length - 1].semaine}</button>` : ''}
    <div class="objectifs">${obj}</div>`;
  $('revoir')?.addEventListener('click', () => film(E.films[E.films.length - 1], false));
}

// ------------------------------------------------------------------ la salle
async function majPointage() {
  pointage = null;
  if (regard && E.phase === 'ordres') {
    const r = await appel('/api/pointage', { motion: { type: 'adopter', elements: [regard] } });
    if (!r.erreur) pointage = r;
  }
  salle();
}
function choixRegard() {
  if (!regard || !ouverte(regard.question)) { const q = E.ouvertes[E.ouvertes.length - 1]; regard = q ? { question: q, option: E.feuille.ligne[q] } : null; }
  if (!regard) { $('regard').innerHTML = ''; return; }
  const q = Q(regard.question);
  $('regard').innerHTML = `<select id="regard-q">${E.ouvertes.map((id) => `<option value="${id}" ${id === q.id ? 'selected' : ''}>${esc(Q(id).court)}</option>`).join('')}</select>`
    + q.options.map((o) => `<span class="puce ${o.id === regard.option ? 'active' : ''}" data-o="${o.id}">${esc(o.texte)}</span>`).join('');
  $('regard-q').onchange = (e) => { regard = { question: e.target.value, option: E.feuille.ligne[e.target.value] }; choixRegard(); majPointage(); };
  for (const p of $('regard').querySelectorAll('.puce')) p.onclick = () => { regard.option = p.dataset.o; choixRegard(); majPointage(); };
}
function salle() {
  const paroles = new Set(E.engagements.filter((e) => e.il_etat === 'en cours').map((e) => e.delegue));
  const p = pointage;
  $('pointage').innerHTML = p
    ? `<div class="barre">${'<i class="pour" style="flex:1"></i>'.repeat(p.pour)}${'<i class="contre" style="flex:1"></i>'.repeat(p.contre)}${'<i class="partage" style="flex:1"></i>'.repeat(p.partages)}</div>
       <div class="compte">Votre pointage si l'on votait « ${esc(O(regard.question, regard.option).texte.toLowerCase())} » : <b>${p.pour} États pour, ${p.contre} contre${p.partages ? `, ${p.partages} partagé${p.partages > 1 ? 's' : ''}` : ''}</b> — ${p.adopte ? 'cela passerait' : 'cela ne passerait pas'}.</div>`
    : `<div class="compte">${E.phase === 'fini' ? 'La session est close.' : 'Aucune question ouverte.'}</div>`;
  $('salle').innerHTML = E.etats.map((e) => {
    const gens = E.delegues.filter((d) => d.etat === e.id && !d.absent);
    if (e.absent) return `<div class="etat absent"><header><b>${esc(e.nom)}</b></header><div class="humeur">Pas encore arrivé</div></div>`;
    const v = p?.parEtat[e.id], bas = e.disposition < E.seuil_signer;
    return `<div class="etat ${e.id === 'va' ? 'vous' : ''}">
      <header><b>${esc(e.nom)}</b>${v ? `<span class="verdict ${v}">${{ pour: 'pour', contre: 'contre', partage: 'partagé' }[v]}</span>` : ''}</header>
      <div class="gens">${gens.map((d) => {
        const x = p?.delegues[d.id];
        return `<span class="pastille ${x ? `${x.sur === 'incertain' ? 'incertain' : x.vote + ' ' + x.sur}` : 'incertain'} ${d.tenor ? 'tenor' : ''} ${d.joueur ? 'joueur' : ''} ${paroles.has(d.id) ? 'parole' : ''} ${ficheDe === d.id ? 'choisi' : ''}" data-d="${d.id}" title="${esc(d.nom)}${d.joueur ? ' (vous)' : ''}"></span>`;
      }).join('')}</div>
      <div class="humeur ${bas ? 'bas' : ''}"><span>${bas ? 'Parle de partir' : 'Humeur'}</span><span class="jauge"><i style="width:${e.disposition}%"></i></span><span>${e.disposition}</span></div>
    </div>`;
  }).join('');
  for (const el of $('salle').querySelectorAll('.pastille')) el.onclick = () => ouvrirFiche(el.dataset.d);
}

// ------------------------------------------------------------------ le projet
function schema() {
  const P = E.projet, cl = (q) => `${P[q].statut} ${regard?.question === q ? 'regarde' : ''}`;
  const sous = (q, vide) => { const o = optionRef(q); return o ? O(q, o).texte : vide; };
  const une = optionRef('chambres') === 'une', sen = optionRef('senateurs');
  const boite = (q, x, y, w, h, titre, st) => `<g class="piece ${q ? cl(q) : 'fixe'}" ${q ? `data-q="${q}"` : ''}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/><text x="${x + w / 2}" y="${y + (st ? h / 2 - 3 : h / 2 + 5)}" text-anchor="middle" font-size="14">${esc(titre)}</text>${st ? `<text class="sous" x="${x + w / 2}" y="${y + h / 2 + 14}" text-anchor="middle">${esc(st)}</text>` : ''}</g>`;
  const fl = (d, pt) => `<path d="${d}" marker-end="url(#fl)" ${pt ? 'class="pointille"' : ''}/>`;
  $('schema').innerHTML = `<svg viewBox="0 0 520 318" role="img" aria-label="Le régime que dessine le projet">
    <defs><marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:#6b5b4a;stroke:none"/></marker></defs>
    <g class="piece ${cl('chambres')}" data-q="chambres"><rect x="12" y="122" width="496" height="72" rx="5" style="fill:none;stroke-opacity:.45"/><text class="lien" x="260" y="206" text-anchor="middle">${esc(sous('chambres', ''))}</text></g>
    ${boite('executif', 20, 10, 220, 48, 'Exécutif', sous('executif', 'Combien de têtes ? à fixer'))}
    ${boite('esclaves', 280, 10, 220, 48, 'Compte de la population', sous('esclaves', 'Les esclaves : à fixer'))}
    ${boite('basse', 20, 132, 220, 52, une ? 'La chambre unique' : 'Chambre basse', sous('basse', ''))}
    ${une ? '' : boite('senat', 280, 132, 220, 52, 'Sénat', sous('senat', ''))}
    ${boite(null, 20, 262, 220, 40, 'Le peuple')}
    ${boite(null, 280, 262, 220, 40, 'Législatures des États')}
    ${fl('M130 262V186')}<text class="lien" x="138" y="228">élit</text>
    ${fl('M130 132V60')}<text class="lien" x="138" y="100">le législatif choisit</text>
    ${une ? '' : '<g class="piece" data-q="senateurs">' + (sen === 'etats' ? fl('M390 262V186') + '<text class="lien" x="398" y="228">désignent</text>'
      : sen === 'peuple' ? fl('M220 262L300 186') + '<text class="lien" x="270" y="232">élit</text>'
      : fl('M240 158H278') + '<text class="lien" x="259" y="150" text-anchor="middle">élit</text>' + fl('M390 262V186', true) + '<text class="lien" x="398" y="228">proposent des listes</text>') + '</g>'}
  </svg>`;
  for (const g of $('schema').querySelectorAll('g.piece[data-q]')) g.onclick = () => regarder(g.dataset.q);
}
function regarder(q) {
  if (!ouverte(q)) return;
  regard = { question: q, option: E.feuille.ligne[q] };
  choixRegard(); schema(); projet(); majPointage();
}
function projet() {
  $('projet').innerHTML = E.questions.map((q) => {
    const e = E.projet[q.id], ouv = ouverte(q.id), o = e.courante || e.proposee;
    const rej = e.rejets.filter((r) => r.semaine === E.semaine - 1).map((r) => O(q.id, r.option).texte.toLowerCase());
    return `<div class="ligne-q ${ouv ? '' : 'fermee'}" data-q="${q.id}">
      <span>${esc(q.nom)}</span><span class="statut ${ouv ? e.statut : 'ferme'}">${ouv ? NOM_STATUT[e.statut] : `Semaine ${q.ouvre}`}</span>
      <small>${o ? esc(O(q.id, o).texte) + (e.statut === 'vote' ? ` — voté en semaine ${e.votee_semaine}, de ${e.marge} État${Math.abs(e.marge) > 1 ? 's' : ''}` : e.statut === 'propose' ? ' — le plan de la Virginie' : '') : 'Rien sur la table'}${rej.length ? ` · rejeté la semaine passée : ${esc(rej.join(', '))}` : ''}</small>
    </div>`;
  }).join('');
  for (const l of $('projet').querySelectorAll('.ligne-q:not(.fermee)')) l.onclick = () => regarder(l.dataset.q);
}

// ------------------------------------------------------------------ la feuille
const selectQ = (id, choisi, filtre = () => true) => `<select id="${id}">${E.ouvertes.filter(filtre).map((q) => `<option value="${q}" ${q === choisi ? 'selected' : ''}>${esc(Q(q).court)}</option>`).join('')}</select>`;
const selectO = (id, q, choisi) => `<select id="${id}">${Q(q).options.map((o) => `<option value="${o.id}" ${o.id === choisi ? 'selected' : ''}>${esc(o.texte)}</option>`).join('')}</select>`;
let brouillon = { type: 'adopter', elements: [] }, brDiscours = null;

async function envoyerFeuille(part) {
  const r = await appel('/api/feuille', part);
  if (r.erreur) return alert(r.erreur);
  E = r; tout();
}
function feuille() {
  const f = E.feuille, el = $('feuille');
  if (E.phase === 'fini') return bilan(el);
  const va = E.delegues.filter((d) => d.etat === 'va' && !d.absent && d.id !== 'washington');
  const q0 = E.ouvertes[0];
  if (!brouillon.elements.length && brouillon.type === 'adopter') brouillon.elements = [{ question: regard?.question || q0, option: regard?.option || f.ligne[q0] }];
  if (!brDiscours) brDiscours = { orateur: 'madison', question: regard?.question || q0, option: regard?.option || f.ligne[q0] };
  if (!ouverte(brDiscours.question)) brDiscours.question = q0;
  const enCours = E.engagements.filter((e) => e.il_etat === 'en cours' || e.vous_etat === 'en cours');
  el.innerHTML = `<div class="titre-panneau"><h2>Votre feuille</h2><span class="aide">Semaine ${E.semaine} : vous êtes James Madison, de Virginie.</span></div>
    <h3>La ligne de la Virginie — comment vous voterez</h3>
    ${E.ouvertes.map((q) => `<div class="rang"><label>${esc(Q(q).court)}</label>${selectO('ligne-' + q, q, f.ligne[q])}</div>`).join('')}
    ${E.comite ? `<div class="rang"><label>Rapport du comité</label><select id="rapport"><option value="non" ${f.rapport ? '' : 'selected'}>Voter contre</option><option value="oui" ${f.rapport ? 'selected' : ''}>Voter pour</option></select></div>
      <p class="aide">Le comité rend son rapport cette semaine sur ${E.comite.questions.map((q) => Q(q).court.toLowerCase()).join(', ')}. Y siègent : ${E.comite.membres.map((m) => esc(delegue(m).nom)).join(', ')}. Vous ne connaîtrez le rapport qu'en séance.</p>` : ''}

    <h3>Vos motions (${f.motions.length} sur ${E.limites.motions})</h3>
    ${f.motions.map((m, i) => `<div class="ordre"><span>${esc(titreMotion(m))} <small id="pt-${i}"></small></span><button class="discret" data-retirer-m="${i}">Retirer</button></div>`).join('')}
    ${f.motions.length < E.limites.motions ? `<div class="rang">
      <select id="br-type"><option value="adopter" ${brouillon.type === 'adopter' ? 'selected' : ''}>Faire voter</option><option value="renvoi" ${brouillon.type === 'renvoi' ? 'selected' : ''}>Renvoyer à un comité</option></select>
      ${brouillon.type === 'renvoi' ? selectQ('br-q-0', brouillon.question || q0)
        : brouillon.elements.map((e, i) => `${selectQ('br-q-' + i, e.question)}${selectO('br-o-' + i, e.question, e.option)}${i ? `<button class="discret" data-moins="${i}">ôter</button>` : ''}`).join('<span>et</span>')}
      ${brouillon.type === 'adopter' && brouillon.elements.length < 3 && brouillon.elements.length < E.ouvertes.length ? '<button class="discret" id="br-plus">+ en faire un paquet</button>' : ''}
      <button id="br-ajouter">Déposer</button></div>` : ''}

    <h3>Vos discours (${f.discours.length} sur ${E.limites.discours})</h3>
    ${f.discours.map((d, i) => `<div class="ordre"><span>${esc(delegue(d.orateur).nom)} parle pour « ${esc(O(d.question, d.option).texte.toLowerCase())} » <small>${esc(Q(d.question).court)}</small></span><button class="discret" data-retirer-d="${i}">Retirer</button></div>`).join('')}
    ${f.discours.length < E.limites.discours ? `<div class="rang"><select id="di-o">${va.map((d) => `<option value="${d.id}" ${d.id === brDiscours.orateur ? 'selected' : ''}>${esc(d.nom)}${d.joueur ? ' (vous)' : ''}</option>`).join('')}</select>
      <span>parle pour</span>${selectQ('di-q', brDiscours.question)}${selectO('di-opt', brDiscours.question, brDiscours.option)}<button id="di-ajouter">Inscrire</button></div>` : ''}

    <h3>Les paroles en cours</h3>
    ${enCours.length ? enCours.map((e) => `<div class="parole">${esc(delegue(e.delegue).nom)} votera « ${esc(O(e.il.question, e.il.option).texte.toLowerCase())} » (${esc(Q(e.il.question).court.toLowerCase())})${e.vous ? ` ; la Virginie votera « ${esc(O(e.vous.question, e.vous.option).texte.toLowerCase())} » (${esc(Q(e.vous.question).court.toLowerCase())})${f.ligne[e.vous.question] !== e.vous.option ? ' <span class="erreur">— votre ligne dit le contraire</span>' : ''}` : ''}.</div>`).join('') : '<p class="aide">Aucune. Cliquez un délégué dans la salle pour aller lui parler.</p>'}
    <div class="clore"><span class="aide">${E.ia ? 'Les autres blocs sont menés par l\'IA : comptez une à deux minutes.' : 'IA éteinte : les blocs jouent par règle.'}</span><button class="principal" id="clore">Clore la semaine</button></div>`;

  for (const q of E.ouvertes) $('ligne-' + q).onchange = (e) => envoyerFeuille({ ligne: { [q]: e.target.value } });
  if ($('rapport')) $('rapport').onchange = (e) => envoyerFeuille({ rapport: e.target.value === 'oui' });
  for (const b of el.querySelectorAll('[data-retirer-m]')) b.onclick = () => envoyerFeuille({ motions: f.motions.filter((_, i) => i !== +b.dataset.retirerM) });
  for (const b of el.querySelectorAll('[data-retirer-d]')) b.onclick = () => envoyerFeuille({ discours: f.discours.filter((_, i) => i !== +b.dataset.retirerD) });
  if ($('br-type')) {
    $('br-type').onchange = (e) => { brouillon = e.target.value === 'renvoi' ? { type: 'renvoi', question: q0 } : { type: 'adopter', elements: [] }; feuille(); };
    if (brouillon.type === 'renvoi') $('br-q-0').onchange = (e) => { brouillon.question = e.target.value; };
    else brouillon.elements.forEach((x, i) => {
      $('br-q-' + i).onchange = (e) => { x.question = e.target.value; x.option = f.ligne[x.question]; feuille(); };
      $('br-o-' + i).onchange = (e) => { x.option = e.target.value; };
    });
    for (const b of el.querySelectorAll('[data-moins]')) b.onclick = () => { brouillon.elements.splice(+b.dataset.moins, 1); feuille(); };
    if ($('br-plus')) $('br-plus').onclick = () => { const libre = E.ouvertes.find((q) => !brouillon.elements.some((x) => x.question === q)); brouillon.elements.push({ question: libre, option: f.ligne[libre] }); feuille(); };
    $('br-ajouter').onclick = () => {
      if (brouillon.type === 'adopter' && new Set(brouillon.elements.map((x) => x.question)).size < brouillon.elements.length) return alert('Un paquet ne porte qu\'une fois sur chaque question.');
      const m = brouillon.type === 'renvoi' ? { type: 'renvoi', question: brouillon.question || q0 } : { type: 'adopter', elements: brouillon.elements };
      brouillon = { type: 'adopter', elements: [] };
      envoyerFeuille({ motions: [...f.motions, m] });
    };
  }
  if ($('di-ajouter')) {
    $('di-o').onchange = (e) => { brDiscours.orateur = e.target.value; };
    $('di-q').onchange = (e) => { brDiscours.question = e.target.value; brDiscours.option = f.ligne[e.target.value]; feuille(); };
    $('di-opt').onchange = (e) => { brDiscours.option = e.target.value; };
    $('di-ajouter').onclick = () => { const d = { ...brDiscours }; brDiscours = null; envoyerFeuille({ discours: [...f.discours, d] }); };
  }
  $('clore').onclick = clore;
  f.motions.forEach(async (m, i) => {
    const r = await appel('/api/pointage', { motion: m });
    const c = $('pt-' + i);
    if (c && !r.erreur) c.textContent = `— votre pointage : ${r.pour} pour, ${r.contre} contre${r.partages ? `, ${r.partages} partagé${r.partages > 1 ? 's' : ''}` : ''}`;
  });
}

async function clore() {
  if (enAttente) return;
  enAttente = true;
  $('voile').hidden = false;
  $('voile').innerHTML = `<div class="scene"><h2>La semaine se joue…</h2><p class="attente">${E.ia ? 'Les blocs arrêtent leurs motions, la salle débat et vote, le chroniqueur prend ses notes. Une à deux minutes.' : 'La salle débat et vote.'}</p></div>`;
  const r = await appel('/api/clore', {});
  enAttente = false;
  if (r.erreur) { $('voile').hidden = true; return alert(r.erreur); }
  E = r; regard = null; brouillon = { type: 'adopter', elements: [] }; brDiscours = null; fermerFiche();
  tout();
  film(r.film, true);
}

// ------------------------------------------------------------------ le film d'une semaine
function film(f, anime) {
  const voile = $('voile');
  voile.hidden = false;
  let k = 0;
  const ordre = E.etats.map((e) => e.id);
  const fin = () => {
    const bas = Object.entries(f.dispositions).filter(([, n]) => n < E.seuil_signer).map(([e]) => etatDe(e).nom);
    voile.innerHTML = `<div class="scene"><h2>Semaine ${f.semaine} — le récit</h2>
      <div class="recit">${esc(f.recit)}</div>
      ${f.declarations.length ? '<h3>Entendu en séance</h3>' + f.declarations.map((d) => `<p>${d.orateur ? `<b>${esc(delegue(d.orateur).nom)}</b> : ` : ''}${esc(d.texte)}</p>`).join('') : ''}
      ${bas.length ? `<p class="erreur">Parlent de quitter la salle : ${esc(bas.join(', '))}.</p>` : ''}
      <div class="bas"><button id="f-debut" class="discret">Revoir les votes</button><button class="principal" id="f-fermer">${E.phase === 'fini' ? 'Voir le bilan' : 'Continuer'}</button></div></div>`;
    $('f-fermer').onclick = () => { voile.hidden = true; };
    $('f-debut').onclick = () => { k = 0; scene(false); };
  };
  const scene = (lent) => {
    const v = f.votes[k];
    if (!v) return fin();
    const etats = ordre.filter((e) => v.parEtat[e]);
    voile.innerHTML = `<div class="scene"><h2>${esc(v.titre)}</h2>
      <div class="auteurs">Vote ${k + 1} sur ${f.votes.length} — déposé par ${esc(v.auteurs.join(', '))}</div>
      <div class="appel">${etats.map((e) => { const x = v.parEtat[e]; return `<div data-e="${e}" class="${x.resultat} ${v.surprises.includes(e) ? 'surprise' : ''}"><span>${esc(etatDe(e).nom)}</span><small>${{ pour: 'oui', contre: 'non', partage: 'partagé' }[x.resultat]} · ${x.pour.length}–${x.contre.length}</small></div>`; }).join('')}</div>
      <div id="f-suite"></div>
      <div class="bas"><button class="discret" id="f-passer">Passer</button><button class="principal" id="f-suivant" disabled>${k + 1 < f.votes.length ? 'Vote suivant' : 'Le récit de la semaine'}</button></div></div>`;
    const cases = [...voile.querySelectorAll('.appel div')];
    const conclure = () => {
      cases.forEach((c) => c.classList.add('dit'));
      const pt = v.pointage;
      $('f-suite').innerHTML = `<div class="verdict-final ${v.adopte ? 'adopte' : 'rejete'}">${v.adopte ? 'Adopté' : 'Rejeté'} : ${v.pour} États pour, ${v.contre} contre${v.partages ? `, ${v.partages} partagé${v.partages > 1 ? 's' : ''}` : ''}.</div>
        <p class="compte">Vous attendiez ${pt.pour} pour, ${pt.contre} contre${pt.partages ? `, ${pt.partages} partagé${pt.partages > 1 ? 's' : ''}` : ''}${v.surprises.length ? ` — <b>vous vous êtes trompé sur ${esc(v.surprises.map((e) => etatDe(e).nom).join(', '))}</b>` : ' — votre pointage était juste'}.</p>
        ${v.paroles.map((p) => `<div class="parole ${p.tenu ? 'tenu' : 'trahi'}">${esc(delegue(p.delegue).nom)} ${p.tenu ? 'a tenu parole.' : `vous a manqué de parole : ${esc(p.raison)}.`}</div>`).join('')}
        ${v.vos_paroles.map((p) => `<div class="parole ${p.tenu ? 'tenu' : 'trahi'}">${p.tenu ? `Vous avez tenu parole envers ${esc(delegue(p.delegue).nom)}.` : `La Virginie n'a pas voté comme vous l'aviez promis à ${esc(delegue(p.delegue).nom)} : il ne vous croira plus.`}</div>`).join('')}
        ${v.comite_forme ? `<p>Un comité est formé, un membre par État : ${v.comite_forme.membres.map((m) => esc(delegue(m).nom)).join(', ')}. Il rendra son rapport la semaine prochaine.</p>` : ''}`;
      $('f-suivant').disabled = false;
    };
    let i = 0, minuterie = null;
    const pas = () => { if (i >= cases.length) return conclure(); cases[i++].classList.add('dit'); minuterie = setTimeout(pas, 420); };
    $('f-passer').onclick = () => { clearTimeout(minuterie); conclure(); };
    $('f-suivant').onclick = () => { k++; scene(lent); };
    if (lent) minuterie = setTimeout(pas, 500); else conclure();
  };
  scene(anime);
}

// ------------------------------------------------------------------ le bilan
function bilan(el) {
  const b = E.bilan;
  el.innerHTML = `<div class="titre-panneau"><h2>Le bilan de la session</h2></div>
    <p>${b.atteints} de vos ${b.objectifs.length} objectifs sont atteints.</p>
    <ul class="bilan">${b.objectifs.map((o) => `<li>${o.atteint ? '✓' : '✗'} ${esc(o.texte)}</li>`).join('')}</ul>
    <h3>Le texte tel qu'il sort de la salle</h3>
    <ul class="bilan">${b.texte.map((t) => `<li><b>${esc(t.nom)}</b> — ${esc(t.texte)}</li>`).join('')}</ul>
    <h3>Qui signerait</h3>
    <p>${b.signataires.length} États sur ${b.signataires.length + b.partants.length}. ${b.partants.length ? `Quitteraient la salle : ${esc(b.partants.map((e) => etatDe(e).nom).join(', '))}.` : 'Personne ne quitterait la salle.'}</p>
    <p class="aide">Paroles qu'on vous a tenues : ${b.paroles.tenues} ; qu'on vous a manquées : ${b.paroles.trahies} ; que vous avez manquées : ${b.paroles.rompues}.</p>
    <div class="clore"><button class="principal" id="nouvelle">Recommencer une partie</button></div>`;
  $('nouvelle').onclick = async () => { if (!confirm('Recommencer une partie ? Celle-ci sera perdue.')) return; E = await appel('/api/nouvelle', {}); regard = null; tout(); };
}

// ------------------------------------------------------------------ la fiche d'un délégué
function fermerFiche() { ficheDe = null; $('fiche').hidden = true; }
function ouvrirFiche(id) { ficheDe = id; fiche(); salle(); }
const savoir = (q, est) => {
  const o = [...Q(q).options].sort((a, b) => Math.abs(est.v - a.pos) - Math.abs(est.v - b.pos))[0];
  return [o.texte, est.s <= 0.1 ? 'vous le savez' : est.s < 0.25 ? 'vous le croyez' : 'on le dit de sa délégation'];
};
let ficheEtat = { texte: '', mode: 'causer', erreur: '' };
function fiche() {
  const d = delegue(ficheDe), el = $('fiche'), e = etatDe(d.etat), fil = E.entretiens[d.id] || [], f = E.feuille;
  el.hidden = false;
  const q0 = regard?.question || E.ouvertes[0];
  ficheEtat.il ||= { question: q0, option: regard?.option || f.ligne[q0] };
  ficheEtat.vous ||= { question: '', option: '' };
  if (!ouverte(ficheEtat.il.question)) ficheEtat.il = { question: q0, option: f.ligne[q0] };
  const peut = E.phase === 'ordres' && !d.joueur;
  el.innerHTML = `<button class="discret fermer" id="fi-fermer">Fermer</button>
    <h2>${esc(d.nom)}</h2><div class="aide">${esc(e.nom)}${d.joueur ? ' — vous' : ''}${d.confiance !== null && !d.joueur && d.etat !== 'va' ? ` · sa confiance en vous : ${d.confiance >= 0.7 ? 'bonne' : d.confiance >= 0.4 ? 'réservée' : 'perdue'}` : ''}</div>
    ${d.portrait ? `<p class="portrait">${esc(d.portrait)}</p>` : '<p class="portrait">Un délégué discret, qui parle peu en séance.</p>'}
    ${e.instructions ? `<p class="aide">${esc(e.instructions)}</p>` : ''}
    <h3>Ce que vous savez de lui</h3>
    <table>${E.questions.filter((q) => ouverte(q.id)).map((q) => { const [t, c] = savoir(q.id, d.estime[q.id]); return `<tr><td>${esc(q.court)}</td><td>${esc(t)}</td><td>${c}</td></tr>`; }).join('')}</table>
    ${peut ? `<h3>Lui parler</h3>
      <div class="fil">${fil.map((m) => `<p class="${m.de}">${esc(m.texte || (m.de === 'vous' ? '(vous l\'abordez)' : ''))}</p>${m.decision ? `<span class="fait">${esc(m.decision.dit)}</span>` : ''}`).join('')}</div>
      <div class="rang"><select id="fi-mode">
        <option value="causer" ${ficheEtat.mode === 'causer' ? 'selected' : ''}>Causer</option>
        <option value="sonder" ${ficheEtat.mode === 'sonder' ? 'selected' : ''}>Le sonder sur…</option>
        <option value="offre" ${ficheEtat.mode === 'offre' ? 'selected' : ''}>Lui demander sa voix</option></select>
        ${ficheEtat.mode === 'sonder' ? selectQ('fi-sq', ficheEtat.il.question) : ''}</div>
      ${ficheEtat.mode === 'offre' ? `<div class="rang"><span>Qu'il vote</span>${selectQ('fi-iq', ficheEtat.il.question)}${selectO('fi-io', ficheEtat.il.question, ficheEtat.il.option)}</div>
        <div class="rang"><span>En échange, la Virginie votera</span><select id="fi-vq"><option value="">rien (une simple prière)</option>${E.ouvertes.filter((q) => q !== ficheEtat.il.question).map((q) => `<option value="${q}" ${q === ficheEtat.vous.question ? 'selected' : ''}>${esc(Q(q).court)}</option>`).join('')}</select>
        ${ficheEtat.vous.question ? selectO('fi-vo', ficheEtat.vous.question, ficheEtat.vous.option) : ''}</div>` : ''}
      <textarea id="fi-texte" rows="3" placeholder="Ce que vous lui dites (facultatif)">${esc(ficheEtat.texte)}</textarea>
      <div class="rang"><button class="principal" id="fi-envoyer">${ficheEtat.mode === 'offre' ? 'Proposer' : ficheEtat.mode === 'sonder' ? 'Sonder' : 'Dire'}</button><span class="erreur" id="fi-erreur">${esc(ficheEtat.erreur)}</span></div>
      <p class="aide">${d.etat === 'va' ? 'Il est de votre délégation : vous pouvez lui parler autant qu\'il faut.' : `${E.limites.entretiens} entretiens hors de votre délégation par semaine.`}</p>` : ''}`;
  $('fi-fermer').onclick = () => { fermerFiche(); salle(); };
  if (!peut) return;
  const garder = () => { ficheEtat.texte = $('fi-texte').value; };
  $('fi-mode').onchange = (ev) => { garder(); ficheEtat.mode = ev.target.value; ficheEtat.erreur = ''; fiche(); };
  if ($('fi-sq')) $('fi-sq').onchange = (ev) => { ficheEtat.il = { question: ev.target.value, option: f.ligne[ev.target.value] }; };
  if ($('fi-iq')) {
    $('fi-iq').onchange = (ev) => { garder(); ficheEtat.il = { question: ev.target.value, option: f.ligne[ev.target.value] }; if (ficheEtat.vous.question === ev.target.value) ficheEtat.vous = { question: '', option: '' }; fiche(); };
    $('fi-io').onchange = (ev) => { ficheEtat.il.option = ev.target.value; };
    $('fi-vq').onchange = (ev) => { garder(); ficheEtat.vous = ev.target.value ? { question: ev.target.value, option: Q(ev.target.value).options[0].id } : { question: '', option: '' }; fiche(); };
    if ($('fi-vo')) $('fi-vo').onchange = (ev) => { ficheEtat.vous.option = ev.target.value; };
  }
  $('fi-envoyer').onclick = async () => {
    garder();
    const corps = { delegue: d.id, message: ficheEtat.texte };
    if (ficheEtat.mode === 'sonder') corps.sonder = { question: ficheEtat.il.question };
    if (ficheEtat.mode === 'offre') corps.offre = { il: ficheEtat.il, vous: ficheEtat.vous.question ? ficheEtat.vous : null };
    $('fi-envoyer').disabled = true; $('fi-erreur').className = 'attente'; $('fi-erreur').textContent = `${d.nom} réfléchit…`;
    const r = await appel('/api/entretien', corps);
    if (r.erreur) { ficheEtat.erreur = r.erreur; return fiche(); }
    E = r; ficheEtat.texte = ''; ficheEtat.erreur = '';
    tout(); majPointage();
  };
}

// ------------------------------------------------------------------ tout
function tout() {
  entete(); choixRegard(); salle(); schema(); projet(); feuille();
  if (ficheDe) fiche();
}
E = await appel('/api/etat');
tout();
majPointage();
window.__table = { get etat() { return E; } };
