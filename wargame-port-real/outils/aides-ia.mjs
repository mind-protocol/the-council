// LES AIDES DES JOUEURS IA — deux fichiers courts, calculés de la VUE du joueur et de rien d'autre.
//
// Un joueur IA est lancé en un seul jet, sans rien pour mesurer : un capitaine a écrit deux tours de suite que le dragon
// était « à portée » de sa batterie, à 460 m pour 350 de portée. Et la vue d'un souverain pèse plus de 100 Ko : une colère
// montée à 5 y est, et personne ne la relève. D'où :
//
//   etat/portees.md       chaque tireur du joueur, chaque cible qu'il voit, la distance, à portée ou non — et l'inverse :
//                         les tireurs ennemis reconnus qui tiennent ses troupes sous leur tir.
//   etat/changements.md   ce qui a changé depuis sa dernière feuille : colères, portes, pertes, ennemis parus ou perdus de
//                         vue, lettres en route ou remises, ordres directs restés sans effet.
//
// LE BROUILLARD : tout sort de la vue déjà filtrée du joueur (et de la vue qu'il avait au tour d'avant). Rien n'est lu dans
// la vérité : ces fichiers ne peuvent rien dire que la vue ne dise déjà.
import fs from 'node:fs';
import path from 'node:path';

const fini = (n) => Number.isFinite(n);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ficheDe = (types, type) => { for (const l of Object.values(types || {})) if (l && typeof l === 'object' && l[type] && typeof l[type] === 'object') return l[type]; return null; };
const porteeDe = (types, type) => { const t = ficheDe(types, type)?.tir; return t && t.force > 0 && t.portee_m > 0 ? t.portee_m : 0; };
const horsJeu = (f) => /d[ée]route|rendu|d[ée]truit|abattu|mort/i.test(String(f.etat || ''));
const age = (o) => (o.age_heures > 0 ? `, vu il y a ${o.age_heures} h : sa place a pu changer` : '');
const titre = (o) => String(o.titre || o.estimation || o.genre || o.id).replace(/\s+/g, ' ').slice(0, 70);

/** La table des portées. `vue` : la vue du joueur ; `types` : donnees/types-pions.json. Rend du texte, ou '' s'il n'y a rien à dire. */
export function tableDesPortees(vue, types, { tourOrdres = null, margePorteeM = 0 } = {}) {
  const forces = (vue?.forces || []).filter((f) => fini(f.x) && fini(f.y) && !horsJeu(f) && (f.effectif == null || f.effectif > 0));
  const cibles = (vue?.observations || []).filter((o) => fini(o.x) && fini(o.y) && o.genre !== 'lieu');
  const tireurs = forces.map((f) => ({ f, portee: porteeDe(types, f.type) })).filter((x) => x.portee > 0);
  const etiquetteTour = tourOrdres != null && tourOrdres !== vue?.tour
    ? `tour ${tourOrdres} (état de fin du tour ${vue?.tour ?? '?'})`
    : `tour ${vue?.tour ?? '?'}`;
  const L = [`# Les portées de tir — ${etiquetteTour}`, '',
    `Calculé de ta vue : la distance de chacun de tes tireurs à chaque ennemi que tu vois. La marge de portée indique seulement la tolérance géométrique de l'horloge ; elle ne garantit ni la visibilité ni un axe de tir dégagé. N'écris JAMAIS qu'une cible est à portée effective sans l'avoir lue ici. Une cible « vue il y a N h » n'est peut-être plus là.`, ''];
  let dit = false;
  if (tireurs.length && cibles.length) {
    L.push('## Tes tireurs', '');
    for (const { f, portee } of tireurs) {
      const pres = cibles.map((o) => ({ o, d: Math.round(dist(f, o)) })).filter((x) => x.d <= Math.max(2 * portee, portee + 300)).sort((a, b) => a.d - b.d).slice(0, 6);
      const ou = f.a_bord_de ? ' — À BORD, ne tire pas de là' : '';
      if (!pres.length) { L.push(`- **${f.nom}** (${f.id}), portée ${portee} m${ou} : aucun ennemi vu à moins de ${Math.max(2 * portee, portee + 300)} m.`); continue; }
      dit = true;
      L.push(`- **${f.nom}** (${f.id}), portée ${portee} m${ou} :`);
      for (const { o, d } of pres) {
        const effective = portee + Math.max(0, Number(margePorteeM) || 0);
        const statut = d <= portee ? '**À PORTÉE NOMINALE**'
          : d <= effective ? `dans la marge du moteur (+${effective - portee} m) ; tir possible sous réserve de visibilité et d'axe libre`
            : `hors de portée effective du moteur, il manque ${d - effective} m au seuil de ${effective} m`;
        L.push(`  - ${titre(o)} (${o.id}) : ${d} m — ${statut}${age(o)}`);
      }
    }
    L.push('');
  }
  // l'inverse : les tireurs ennemis dont le type est reconnu
  const eux = cibles.map((o) => ({ o, portee: porteeDe(types, o.pion_type) })).filter((x) => x.portee > 0);
  const sous = [];
  for (const { o, portee } of eux) {
    const effective = portee + Math.max(0, Number(margePorteeM) || 0);
    const touches = forces.map((f) => ({ f, d: Math.round(dist(f, o)) })).filter((x) => x.d <= effective).sort((a, b) => a.d - b.d).slice(0, 6);
    if (touches.length) sous.push(`- ${titre(o)} (${o.id}), portée ${portee} m${age(o)} : ${touches.map((x) => `${x.d <= portee ? 'à portée nominale' : `dans la marge du moteur (+${effective - portee} m), tir possible sous réserve de visibilité et d'axe libre`} sur ${x.f.nom} (${x.d} m)`).join(' ; ')}`);
  }
  if (sous.length) { dit = true; L.push('## Qui peut te tirer dessus', '', ...sous, ''); }
  if (!dit) L.push("Aucun de tes tireurs n'a d'ennemi vu près de sa portée, et aucun tireur ennemi reconnu ne tient tes troupes sous son tir.", '');
  return L.join('\n');
}

const parCle = (liste, cle) => new Map((liste || []).filter((x) => x && x[cle] != null).map((x) => [x[cle], x]));

/**
 * CE QUI A CHANGÉ CHEZ L'ENNEMI entre deux vues du même joueur. Trois listes : ce qui est APPARU (ou revenu), ce qui N'EST
 * PLUS VU là où on le voyait (sorti de la vue, ou démenti par un regard plus récent), ce qui s'est DÉPLACÉ de `seuil` mètres
 * ou plus. Chaque ligne porte sa source et son heure. `plafond` lignes en tout, les plus proches des troupes du joueur
 * d'abord, à tour de rôle entre les trois listes ; le reste est compté, et la vue entière reste à côté.
 * `anciens` : les vues d'avant `avant` encore gardées, pour dire « revenu ». Rend des lignes de texte ([] s'il n'y a rien).
 */
export function changementsEnnemi(avant, vue, { anciens = [], plafond = 10, seuil = 200 } = {}) {
  if (!avant) return [];
  const obs = (v) => (v?.observations || []).filter((o) => o && o.id != null && o.genre !== 'lieu');
  const o0 = parCle(obs(avant), 'id'), o1 = parCle(obs(vue), 'id');
  const miens = (vue?.forces || []).filter((f) => fini(f.x) && fini(f.y));
  const pres = (o) => (fini(o.x) && fini(o.y) && miens.length ? Math.min(...miens.map((f) => dist(f, o))) : Infinity);
  const quand = (o) => { const m = [];
    if (o.source) m.push(String(o.source).replace(/\s+/g, ' ').slice(0, 60));
    if (o.vu_au_tour != null) m.push(`vu au tour ${o.vu_au_tour}`);
    if (o.age_heures > 0) m.push(`il y a ${o.age_heures} h`);
    return m.length ? ` — ${m.join(', ')}` : ''; };
  const ou = (o) => o.secteur || '?', dementi = (o) => o.dementi_au_tour != null, nom = (o) => `${titre(o)} (${o.id})`;
  const apparus = [], perdus = [], bouges = [];
  for (const o of obs(vue)) {
    const a = o0.get(o.id);
    if (dementi(o)) { if (!a || !dementi(a)) perdus.push({ o, l: `${nom(o)} : n'est PLUS VU à ${ou(o)}, où on le voyait (regard du tour ${o.dementi_au_tour})${quand(o)}` }); continue; }
    if (!a || dementi(a)) {
      const vieux = a ? avant : anciens.find((v) => obs(v).some((x) => x.id === o.id));
      apparus.push({ o, l: `${nom(o)} à ${ou(o)}${vieux ? ' — REVENU : tu ne le voyais plus' : ''}${quand(o)}` }); continue;
    }
    const d = fini(o.x) && fini(o.y) && fini(a.x) && fini(a.y) ? Math.round(dist(o, a)) : 0;
    if (d >= seuil || o.secteur !== a.secteur) bouges.push({ o, l: `${nom(o)} : ${o.secteur !== a.secteur ? `${ou(a)} → ${ou(o)}` : `dans ${ou(o)}`}${d ? `, ${d} m` : ''}${quand(o)}` });
  }
  for (const [id, a] of o0) if (!o1.has(id) && !dementi(a)) perdus.push({ o: a, l: `${nom(a)} : n'est plus dans ta vue ; vu pour la dernière fois à ${ou(a)}${quand(a)}` });
  const listes = [['APPARU', apparus], ['PLUS VU', perdus], ['DÉPLACÉ', bouges]];
  for (const [, l] of listes) l.sort((x, y) => pres(x.o) - pres(y.o));
  const total = apparus.length + perdus.length + bouges.length; if (!total) return [];
  const pris = listes.map(() => 0); let n = 0;
  while (n < plafond && n < total) for (let i = 0; i < listes.length && n < plafond; i++) if (pris[i] < listes[i][1].length) { pris[i]++; n++; }
  const L = [];
  listes.forEach(([t, l], i) => { for (const x of l.slice(0, pris[i])) L.push(`- **${t}** — ${x.l}`); });
  if (total > n) L.push(`- (${total - n} autre(s) changement(s), plus loin de tes troupes : ils sont dans \`observations\` de ta vue, qui reste la référence.)`);
  return L;
}

/** Ce qui a changé. `avant` : la vue du joueur à sa dernière feuille (ou null) ; `feuille` : sa dernière feuille (ou null). */
export function ceQuiAChange(avant, vue, { feuille = null, notes = null, anciens = [], tourOrdres = null } = {}) {
  const etiquetteTour = tourOrdres != null && tourOrdres !== vue?.tour
    ? `tour ${tourOrdres} (état de fin du tour ${vue?.tour ?? '?'})`
    : `tour ${vue?.tour ?? '?'}`;
  const L = [`# Ce qui a changé depuis ta dernière feuille — ${etiquetteTour}`, '',
    avant ? `Comparé à ta vue du tour ${avant.tour ?? '?'}. Lis ceci AVANT la vue entière : c'est ce que tu ne savais pas en écrivant ta feuille d'avant.` : "Pas de vue d'avant à comparer (premier tour, ou dossier neuf) : voici seulement ce qui presse.", ''];
  const bloc = (nom, lignes) => { if (lignes.length) L.push(`## ${nom}`, '', ...lignes, ''); };

  // UN PLI DU CAMP D'EN FACE, avant tout le reste et en entier : il n'était que dans `plis.recus`, au fond d'une vue de
  // 100 Ko, et un souverain a écrit « pas de pli » le tour où la sommation lui était remise.
  { const deja = new Set((avant?.plis?.recus || []).map((p) => p.id)), l = [];
    for (const p of vue?.plis?.recus || []) {
      // SANS RÉPONSE : tant que ce camp n'a écrit aucun pli depuis qu'il a reçu celui-ci, on le lui redit (huit tours).
      // Un pli n'était dit que le tour de son arrivée : manqué ce tour-là, il était perdu, et l'adversaire lisait un refus dans ce silence.
      const recu = p.recu_au_tour ?? 0, age = (vue.tour ?? 0) - recu, repondu = (vue?.plis?.envoyes || []).some((e) => (e.parti_au_tour ?? -1) >= recu && !/n'est pas parti/.test(e.etat || ''));
      const neuf = !(deja.has(p.id) || (!avant && recu < (vue.tour ?? 0)));
      if (!neuf && (repondu || age > 8)) continue;
      if (!neuf) l.push(`**RAPPEL — tu n'as pas répondu à ce pli, reçu il y a ${age} tour${age > 1 ? 's' : ''}.** ${p.de || "Le chef d'en face"} peut lire ton silence comme un refus, et agir en conséquence. Si tu te tais exprès, écris-le dans ton carnet ; ce rappel cesse dès que tu envoies un pli.`, '');
      l.push(`**${p.de || "Le chef d'en face"} t'écrit** (pli parti au tour ${p.parti_au_tour ?? '?'}, remis au tour ${p.recu_au_tour ?? '?'} ; son messager : ${p.messager || '?'}) :`, '', '> ' + String(p.texte || '').replace(/\s+/g, ' ').trim(), '',
        "Tu l'as REÇU : dis dans ton carnet ou ton raisonnement ce que tu en fais (répondre par `\"pli\": \"…\"` sur ta feuille, l'ignorer, retenir le messager). Un pli ne change rien par lui-même ; ne pas le lire, si.", '');
    }
    if (l.length) L.push("## Un pli du camp d'en face", '', ...l); }

  // l'ennemi, EN TÊTE : trois listes courtes, dix lignes au plus
  bloc("Chez l'ennemi", changementsEnnemi(avant, vue, { anciens }));

  // le peuple
  { const q0 = parCle(avant?.peuple?.quartiers, 'id'), l = [];
    for (const q of vue?.peuple?.quartiers || []) {
      const a = q0.get(q.id), c = q.colere ?? 0, c0 = a ? a.colere ?? 0 : null;
      const contre = q.contre ? ` contre les ${q.contre}` : '';
      if (a && (c !== c0 || q.etat !== a.etat || q.tenu !== a.tenu || q.contre !== a.contre)) l.push(`- **${q.nom}** : colère ${c0} → **${c}**${contre}${q.etat !== a.etat ? `, ${a.etat || '?'} → ${q.etat || '?'}` : ''}${q.tenu !== a.tenu ? (q.tenu ? ', tu le tiens désormais' : ", tu ne le tiens PLUS") : ''}${c >= 5 ? ' — ÉMEUTE' : ''}`);
      else if (c >= 4) l.push(`- **${q.nom}** : colère toujours à **${c}**${contre}${c >= 5 ? ' — ÉMEUTE, et rien n\'a été fait' : ''}`);
      if (q.pillards_a_pendre && !(a && a.pillards_a_pendre)) l.push(`- **${q.nom}** : des pillards à pendre`);
    }
    bloc('Le peuple', l); }

  // les portes (quand la vue les porte)
  { const cle = (p) => p.porte ?? p.nom ?? p.id, sans = (p) => { const { age: _a, age_heures: _h, source: _s, ...r } = p; return JSON.stringify(r); };
    const p0 = new Map((avant?.portes || []).map((p) => [cle(p), p])), l = [];
    for (const p of vue?.portes || []) {
      const a = p0.get(cle(p)), dire = (x) => String(x.etat ?? (x.breche ? 'brèche' : x.muree ? 'murée' : x.ouverte ? 'ouverte' : x.fermee === false ? 'ouverte' : 'fermée'));
      if (!a) { if (avant) l.push(`- **${cle(p)}** : tu en as maintenant des nouvelles — ${dire(p)}`); }
      else if (sans(a) !== sans(p)) l.push(`- **${cle(p)}** : ${dire(a)} → **${dire(p)}**`);
    }
    bloc('Les portes', l); }

  // tes troupes
  { const f0 = parCle(avant?.forces, 'id'), f1 = parCle(vue?.forces, 'id'), l = [];
    if (avant) for (const [id, a] of f0) if (!f1.has(id)) l.push(`- **${a.nom}** (${id}) : n'est plus dans ta vue (détruite, prise, ou passée sous un autre commandement)`);
    for (const f of vue?.forces || []) {
      const a = f0.get(f.id); if (!a) { if (avant) l.push(`- **${f.nom}** (${f.id}) : nouvelle dans ta vue`); continue; }
      const m = [];
      if (fini(f.effectif) && fini(a.effectif) && a.effectif > 0 && (a.effectif - f.effectif) / a.effectif >= 0.05) m.push(`effectif ${a.effectif} → ${f.effectif}`);
      if ((f.etat || '') !== (a.etat || '')) m.push(`état : ${a.etat || 'en ordre'} → ${f.etat || 'en ordre'}`);
      if (f.moral != null && a.moral != null && f.moral !== a.moral) m.push(`moral ${a.moral} → ${f.moral}`);
      if (f.secteur !== a.secteur) m.push(`a changé de quartier (${a.secteur} → ${f.secteur})`);
      if (!!f.engage !== !!a.engage) m.push(f.engage ? 'ENGAGÉE au combat' : "n'est plus engagée");
      if (f.endurance != null && a.endurance != null && f.endurance < a.endurance) m.push(`endurance ${a.endurance} → ${f.endurance}`);
      if ((f.blessures || 0) > (a.blessures || 0)) m.push(`blessures ${a.blessures || 0} → ${f.blessures}`);
      if (m.length) l.push(`- **${f.nom}** (${f.id}) : ${m.join(' ; ')}`);
    }
    bloc('Tes troupes', l.slice(0, 40)); }

  // les lettres et les cavaliers (souverain)
  { const c = vue?.cavaliers, l = [];
    if (c) {
      if (fini(c.libres) && fini(c.total)) l.push(`- Cavaliers libres : **${c.libres}** sur ${c.total}${avant?.cavaliers && fini(avant.cavaliers.libres) && avant.cavaliers.libres !== c.libres ? ` (tu en avais ${avant.cavaliers.libres})` : ''}`);
      // jamais « arrivée » sur la foi de l'heure prévue : partie, cavalier rentré, ou cavalier non rentré (outils/cavaliers.mjs)
      for (const x of c.en_course || []) l.push(x.etat ? `- ${x.non_rentre ? 'SANS NOUVELLES' : 'EN ROUTE'} : ta lettre vers ${x.vers || '?'}, ${x.etat}.${x.non_rentre ? ' Tu peux la renvoyer par une autre route, ou agir sans compter sur elle.' : ''}` : `- EN ROUTE : ton ordre parti au tour ${x.parti_au_tour ?? '?'} vers ${x.vers || '?'}. Le destinataire ne l'a PAS encore.`);
      for (const x of c.rentres || []) l.push(`- ARRIVÉE : ta lettre du tour ${x.parti_au_tour ?? '?'} vers ${x.vers || '?'} — ${x.etat}.`);
      const lus = new Set((avant?.cavaliers?.rapports || []).map((r) => r.id));
      // LA LETTRE QUI N'EST PAS ARRIVÉE (10 décembre, proposition du coach) : le rapport dit quelle lettre le capitaine a en
      // main ; si une lettre plus récente lui a été envoyée, attendue AVANT qu'il écrive, que son rapport ne la cite ni comme
      // reçue ni comme « écrit avant », ET que son cavalier est en retard sur son retour (non rentré à l'heure : avant, le
      // souverain n'a aucune raison de s'inquiéter), elle ne lui est pas parvenue. La ligne ne vient que sur cette contradiction.
      const batailleDe = new Map((c.attendus?.les_miens || []).map((x) => [x.id, x.bataille]));
      const envoyees = (c.en_course || []).filter((x) => x.non_rentre && batailleDe.get(x.id) && fini(Number(x.parti_au_tour)));      // seulement le cavalier en retard sur son retour
      const nonArrivee = (r) => {
        const enMain = Number(r.lettre_en_main?.parti_au_tour), ecrit = Number(r.parti_au_tour);
        if (!r.bataille || !fini(enMain) || !fini(ecrit)) return null;
        const avantOrdre = new Set((Array.isArray(r.ecrit_avant_ordre) ? r.ecrit_avant_ordre : []).map((x) => x?.course).filter(Boolean));
        return envoyees.filter((x) => batailleDe.get(x.id) === r.bataille && !avantOrdre.has(x.id) && Number(x.parti_au_tour) > enMain
          && Number(x.arrivee_prevue_au_tour ?? x.arrive_au_tour ?? x.parti_au_tour) < ecrit)      // attendue avant le tour où il écrit
          .sort((x, y) => Number(y.parti_au_tour) - Number(x.parti_au_tour))[0] || null;
      };
      for (const r of c.rapports || []) if (!lus.has(r.id) && (avant || r.remis_au_tour === vue.tour)) {
        const perdue = nonArrivee(r);
        if (perdue) l.push(`- TA LETTRE DU TOUR ${perdue.parti_au_tour} N'EST PAS ARRIVÉE (${r.bataille_nom || r.bataille}) : son cavalier n'est pas rentré, et le rapport du tour ${r.parti_au_tour}${r.commandant_nom ? ` (${r.commandant_nom})` : ''} dit n'avoir en main que ta lettre du tour ${r.lettre_en_main.parti_au_tour}. Renvoie-la, ou agis sans elle.`);
      }
      for (const r of c.rapports || []) if (!lus.has(r.id) && (avant || r.remis_au_tour === vue.tour)) l.push(`- RAPPORT REÇU : ${r.commandant_nom || r.bataille_nom || r.bataille || '?'} (parti au tour ${r.parti_au_tour ?? '?'})${r.ecrit_avant_ordre ? " — écrit AVANT d'avoir reçu ton dernier ordre" : ''}${r.lettre_en_main ? ` — LETTRE EN MAIN : celle partie au tour ${r.lettre_en_main.parti_au_tour}` : ''}`);
      for (const b of c.attendus?.des_batailles || []) if ((b.silence_tours || b.sans_rapport_depuis_tours || 0) >= 2) l.push(`- SILENCE : ${b.nom || b.bataille} — aucun rapport depuis ${b.silence_tours || b.sans_rapport_depuis_tours} tours`);
    }
    const avantRecus = new Set((avant?.ordres_recus || []).map((x) => `${x.parti_au_tour}|${x.texte || ''}`.slice(0, 200)));
    for (const x of vue?.ordres_recus || []) if (!avantRecus.has(`${x.parti_au_tour}|${x.texte || ''}`.slice(0, 200)) && (avant || x.recu_au_tour === vue.tour)) l.push(`- LETTRE ARRIVÉE (tour ${x.recu_au_tour ?? '?'}, écrite au tour ${x.parti_au_tour ?? '?'}) : relis-la dans \`ordres_recus\`, elle l'emporte sur ce que tu faisais`);
    bloc('Lettres et cavaliers', l); }

  // les ordres de la dernière feuille restés sans effet : ordres directs, puis ordres de bataille (chaque troupe de la bataille)
  if (feuille && Array.isArray(feuille.ordres)) {
    const f1 = parCle(vue?.forces, 'id'), f0 = parCle(avant?.forces, 'id'), l = [], vus = new Set();
    const idDirect = (o) => o?.unite?.id ?? (typeof o?.unite === 'string' ? o.unite : null);
    const membresDe = (o) => (o?.bataille?.membres || []).map((m) => m?.id).filter(Boolean);
    const directs = new Set(feuille.ordres.filter((o) => !membresDe(o).length).map(idDirect).filter(Boolean));
    const voir = (o, id, deBataille) => {
      const f = f1.get(id);
      if (vus.has(id) || !f || !fini(f.x) || !fini(o.lieu?.x) || !fini(o.lieu?.y)) return;
      const d = Math.round(dist(f, o.lieu)); if (d <= 150) return;
      vus.add(id);
      const a = f0.get(id), fait = a && fini(a.x) ? Math.round(dist(f, a)) : null;
      const quoi = fait == null ? 'encore à ' + d + ' m du lieu ordonné' : fait < 30 ? "**N'A PAS BOUGÉ** (à " + d + ' m du lieu ordonné)' : 'a fait ' + fait + ' m, encore à ' + d + ' m du lieu ordonné';
      const n = (notes?.[id] || []).slice(-2).join(' ; ');
      l.push('- **' + f.nom + '** (' + id + ') — ton ordre du tour ' + (feuille.tour ?? '?') + ' (« ' + String(o.verbe?.libelle || o.verbe?.id || o.verbe || '?').slice(0, 50) + ' »' + (deBataille ? ', ordre de bataille' : '') + ') : ' + quoi + (f.engage ? ', engagée' : '') + '.'
        + (n ? " L'horloge avait noté : " + n + '.' : '')
        + (deBataille && typeof o.roles === 'string' && o.roles.trim() ? " Si tes « roles » l'envoyaient ailleurs qu'au lieu de l'ordre : hors d'une enceinte close ils ne déplacent personne. Donne-lui un ordre direct (champ unite)." : ''));
    };
    for (const o of feuille.ordres) if (!membresDe(o).length && idDirect(o)) voir(o, idDirect(o), false);
    for (const o of feuille.ordres) for (const id of membresDe(o)) if (!directs.has(id)) voir(o, id, true);
    if (l.length) l.unshift("Un ordre donné n'est pas un ordre exécuté. Pour chaque ligne, décide (le redonner autrement, un ordre direct, y renoncer) et DIS-LE dans ton rapport ou ta lettre : celui qui te commande ne le saura que par toi.", '');
    bloc('Tes ordres qui ne sont pas accomplis', l.slice(0, 32)); }

  if (L.length <= 4) L.push('Rien de notable n\'a changé dans ce que tu vois.', '');
  return L.join('\n');
}

/**
 * Écrit les deux fichiers dans le dossier de travail d'une IA. `memoire` : un dossier HORS du bac où l'on garde la vue de
 * chaque tour, pour comparer au lancement suivant (le bac est refait à chaque fois). Ne lève jamais : une aide, pas un obstacle.
 */
export function ecrireAides(bac, relVue, { types, memoire, cle, feuille = null, notes = null, tourOrdres = null, margePorteeM = 0 } = {}) {
  try {
    const fVue = path.join(bac, relVue);
    if (!fs.existsSync(fVue)) return false;
    const vue = JSON.parse(fs.readFileSync(fVue, 'utf8'));
    let avant = null; const anciens = [];
    if (memoire && cle && fini(vue.tour)) {
      fs.mkdirSync(memoire, { recursive: true });
      const mien = new RegExp(`^${cle.replace(/[^\w-]/g, '_')}-tour-(\\d+)\\.json$`);
      const [vieux, ...plusVieux] = fs.readdirSync(memoire).map((f) => ({ f, t: Number(mien.exec(f)?.[1]) })).filter((x) => fini(x.t) && x.t < vue.tour).sort((a, b) => b.t - a.t);
      if (vieux) { try { avant = JSON.parse(fs.readFileSync(path.join(memoire, vieux.f), 'utf8')); } catch { avant = null; } }
      for (const x of plusVieux) { try { anciens.push(JSON.parse(fs.readFileSync(path.join(memoire, x.f), 'utf8'))); } catch { /* une vue illisible : on s'en passe */ } }
      fs.writeFileSync(path.join(memoire, `${cle.replace(/[^\w-]/g, '_')}-tour-${String(vue.tour).padStart(2, '0')}.json`), JSON.stringify(vue));
      for (const x of fs.readdirSync(memoire)) { const t = Number(mien.exec(x)?.[1]); if (fini(t) && t < vue.tour - 3) fs.rmSync(path.join(memoire, x), { force: true }); }
    }
    // Les aides restent à la racine `etat/` du dossier agent même quand sa vue
    // est la vue isolée d'une bataille, rangée dans `etat/batailles/`.
    const dir = path.join(bac, 'etat');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'portees.md'), tableDesPortees(vue, types, { tourOrdres, margePorteeM }));
    fs.writeFileSync(path.join(dir, 'changements.md'), ceQuiAChange(avant, vue, { feuille, notes, anciens, tourOrdres }));
    return true;
  } catch (e) { console.error('  aides des IA : ' + String(e.message).slice(0, 160)); return false; }
}

export const CONSIGNE = [
  '', '---',
  'AIDES FACULTATIVES, calculées de la vue qui t’a été remise :',
  "- Si `etat/changements.md` existe, il résume les changements visibles depuis ta dernière feuille.",
  "- Si `etat/portees.md` existe, il donne les portées estimées depuis cette même vue.",
  "- Leur absence n'est pas un blocage technique : poursuis avec ta vue. N'infère jamais une portée qui n'y figure pas.",
  '',
].join('\n');
