// LA CARTE DU ROYAUME SUIT LA BATAILLE EN COURS (v0).
//
// L'échelle du théâtre (la campagne) a sa propre situation, figée « avant le départ ». Tant que la partie se joue dans
// la ville, ce module accorde ce qu'un camp voit du royaume avec ce qu'il voit de la bataille :
//   - ses dragons engagés dans la ville sont montrés à Port-Réal, avec leur posture du moment ;
//   - ses osts engagés sont montrés à Port-Réal, avec les effectifs qui leur restent ;
//   - ses navires engagés sont montrés dans la rade ;
//   - un résumé de la bataille (tour, moment, hommes, dragons, ennemis en vue) accompagne l'état.
// Il ne lit que deux VUES DU MÊME CAMP (jamais la vérité, jamais l'autre camp) : rien ne fuit d'un camp à l'autre.
//
// Les pions des deux échelles n'ont pas les mêmes identifiants. Le rapprochement se fait donc ainsi :
//   dragon   → par le nom ;
//   à pied, à cheval, navires → par famille, pour tout le camp : les hommes qui lui restent dans la ville sont
//              répartis entre ses osts du théâtre, au prorata de leurs effectifs de départ. Les garnisons restent chez elles.
// C'est une approximation assumée : la situation du théâtre est provisoire, et la v0 veut seulement que la carte dise vrai en gros.
//
//   synchroniser({ forces, vueVille, partieVille, lieux }) → { forces, bataille } ; pur, sans lecture ni écriture.

const plat = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const PIED = new Set(['hommes-d-armes', 'archers', 'sapeurs', 'coupe-jarrets', 'levees', 'piquiers', 'arbaletriers', 'manteaux-d-or', 'garde', 'milice']);
const CHEVAL = new Set(['chevaliers', 'cavalerie', 'eclaireurs']);
const NAVIRES = new Set(['escadre', 'barques', 'navires', 'galeres']);
const HORS = ['rendu', 'abattu', 'détruit', 'détruite'];
/** La famille d'un pion de la ville : pied, cheval, navires, dragon, ou null (réseaux, trains, personnes…). */
export function familleVille(f) {
  if (f.type === 'dragon') return 'dragon';
  if (PIED.has(f.type)) return 'pied';
  if (CHEVAL.has(f.type)) return 'cheval';
  if (NAVIRES.has(f.type)) return 'navires';
  return null;
}
const familleTheatre = (f) => ({ colonne: 'pied', cavalerie: 'cheval', navires: 'navires', dragon: 'dragon' })[f.type] || null;
const sedentaire = (f) => /^garnison\b|^garnison-/.test(plat(f.id).replace(/ /g, '-')) || /^la garnison\b/.test(plat(f.nom));

export function synchroniser({ forces = [], vueVille = null, partieVille = null, lieux = [], batailles = [], camp = null } = {}) {
  if (!vueVille || !Array.isArray(vueVille.forces)) return { forces: reunirEnArmees(forces, { camp, lieux }), bataille: null };
  const lieu = (re) => lieux.find((l) => re.test(plat(l.nom)));
  const ville = lieu(/^port real$/) || { id: 'port-real', nom: 'Port-Réal', x: 0, y: 0 };
  const rade = lieu(/rade de la nera/) || ville;
  const vivants = vueVille.forces.filter((f) => !HORS.includes(f.etat));
  const parFamille = (fam) => vivants.filter((f) => familleVille(f) === fam);
  const engages = [];
  let res = forces.map((f) => ({ ...f }));
  let rang = 0;
  // un petit éventail autour de la ville, pour que les pions ne se recouvrent pas tous (en kilomètres)
  const poser = (f, ou, sur) => { const k = rang++, mer = ou === rade && rade !== ville, a = mer ? k * 2.4 : Math.PI * (0.55 + ((k * 0.37) % 0.9)), r = mer ? 5 : 8 + (k % 3) * 3; Object.assign(f, { x: +(ou.x + Math.cos(a) * r).toFixed(1), y: +(ou.y + Math.sin(a) * r).toFixed(1), lieu: ou.id || f.lieu, ...sur }); engages.push(f.id); };      // à terre : du côté de l'ouest seulement, la mer est à l'est

  // les dragons, par le nom
  const dragons = [];
  for (const d of parFamille('dragon')) {
    dragons.push({ nom: d.nom, posture: d.posture || null, etat: d.etat || null });
    const t = res.find((f) => familleTheatre(f) === 'dragon' && plat(f.nom) === plat(d.nom));
    if (t) poser(t, ville, { posture: d.posture ?? t.posture, etat: d.etat ?? t.etat });
  }
  // à pied et à cheval. Si le camp a rangé ses troupes en BATAILLES (le centre, le tir, la réserve…), la carte du royaume
  // montre un pion par bataille, avec son chef et ce qui lui reste : c'est ainsi que le camp commande. Les osts « d'avant le
  // départ » sont alors retirés (les garnisons restent). Sans batailles : ce qui reste est réparti entre les osts, au prorata.
  let hommes = 0;
  const troupesVille = vivants.filter((f) => ['pied', 'cheval'].includes(familleVille(f)));
  hommes = troupesVille.reduce((t, f) => t + (f.effectif || 0), 0);
  const parId = new Map(troupesVille.map((f) => [f.id, f]));
  const rangees = (Array.isArray(batailles) ? batailles : []).map((b) => ({ b, membres: (b.membres || []).map((m) => parId.get(m.id)).filter(Boolean) })).filter((x) => x.membres.length);
  const groupes = [];
  if (rangees.length) {
    const pris = new Set(rangees.flatMap((x) => x.membres.map((m) => m.id)));
    res = res.filter((f) => !(['pied', 'cheval'].includes(familleTheatre(f)) && !sedentaire(f)));
    const libres = troupesVille.filter((f) => !pris.has(f.id));
    for (const { b, membres } of [...rangees, ...(libres.length ? [{ b: { id: 'hors-bataille', nom: 'Hors bataille', chef: null }, membres: libres }] : [])]) {
      const effectif = membres.reduce((t, f) => t + (f.effectif || 0), 0), aCheval = membres.filter((f) => familleVille(f) === 'cheval').reduce((t, f) => t + (f.effectif || 0), 0);
      const deroute = membres.filter((f) => f.etat === 'en déroute').length, ebranle = membres.filter((f) => f.etat === 'ébranlé').length;
      const joueurs = membres.map((f) => f.joueur), joueur = joueurs.sort((x, y) => joueurs.filter((j) => j === y).length - joueurs.filter((j) => j === x).length)[0];
      const etat = deroute === membres.length ? 'en déroute' : deroute + ebranle > membres.length / 2 ? 'ébranlé' : 'en ordre';
      const parType = {}; for (const f of membres) parType[f.type] = (parType[f.type] || 0) + (f.effectif || 0);      // le dessin : celui de la troupe la plus nombreuse de la bataille
      const dominant = Object.keys(parType).sort((x, y) => parType[y] - parType[x])[0];
      const pion = { id: `bataille-${b.id}`, pion: camp && dominant ? `${camp}:${dominant}` : null, nom: b.nom || b.id, type: aCheval * 2 > effectif ? 'cavalerie' : 'colonne', joueur, chef: b.chef?.nom || null, effectif, etat,
        notes: membres.map((f) => `${f.nom} (${f.effectif ?? '?'}${f.etat && f.etat !== 'en ordre' ? ', ' + f.etat : ''})`).join(' ; ') };
      poser(pion, ville, { posture: `${membres.length} troupe${membres.length > 1 ? 's' : ''} dans la bataille de Port-Réal${deroute ? `, ${deroute} en déroute` : ''}${ebranle ? `, ${ebranle} ébranlée${ebranle > 1 ? 's' : ''}` : ''}` });
      res.push(pion);
      groupes.push({ id: b.id, nom: pion.nom, chef: pion.chef, effectif, troupes: membres.length, en_deroute: deroute, ebranlees: ebranle });
    }
  } else for (const fam of ['pied', 'cheval']) {
    const ici = parFamille(fam);
    if (!ici.length) continue;
    const reste = ici.reduce((t, f) => t + (f.effectif || 0), 0);
    const osts = res.filter((f) => familleTheatre(f) === fam && !sedentaire(f) && (f.effectif || 0) > 0);
    const total = osts.reduce((t, f) => t + f.effectif, 0);
    if (!total) continue;
    let donne = 0;
    osts.forEach((f, i) => { const part = i === osts.length - 1 ? reste - donne : Math.round(reste * f.effectif / total); donne += part; poser(f, ville, { effectif: Math.max(0, part), posture: 'engagé dans la bataille de Port-Réal' }); });
  }
  // les navires : dans la rade, effectifs inchangés (la ville ne compte pas les coques)
  let navires = 0;
  if (parFamille('navires').length) {
    navires = parFamille('navires').length;
    for (const f of res.filter((x) => familleTheatre(x) === 'navires')) poser(f, rade, { posture: 'devant Port-Réal' });
  }
  const troupes = vivants.filter((f) => ['pied', 'cheval'].includes(familleVille(f)));
  const bataille = {
    lieu: { id: ville.id || 'port-real', nom: ville.nom, x: ville.x, y: ville.y },
    tour: partieVille?.tour ?? vueVille.tour ?? null, phase: partieVille?.phase || null, moment: partieVille?.moment || null,
    hommes, unites: troupes.length,
    en_deroute: troupes.filter((f) => f.etat === 'en déroute').length, ebranlees: troupes.filter((f) => f.etat === 'ébranlé').length,
    batailles: groupes, dragons, navires, ennemis_en_vue: Array.isArray(vueVille.observations) ? vueVille.observations.length : 0,
    engages,
  };
  // Sur la carte du royaume, on ne compte pas les compagnies : tout ce qui n'est pas un dragon et se tient au même endroit
  // est réuni sous UN pion « armée », avec le total des hommes. Le détail (batailles, garnison, nefs) reste dans ses notes.
  return { forces: reunirEnArmees(res, { camp, lieux, engages, ville, batailleEnCours: bataille }), bataille };
}

/** Réunit les forces (hors dragons) par lieu en un pion « armée » chacun. Pur. `engages` : les pions pris dans la bataille. */
export function reunirEnArmees(forces, { camp = null, lieux = [], engages = [], ville = null, batailleEnCours = null } = {}) {
  const pris = new Set(engages), dragons = forces.filter((f) => familleTheatre(f) === 'dragon'), groupes = new Map();
  for (const f of forces) {
    if (familleTheatre(f) === 'dragon') continue;
    const cle = pris.has(f.id) && ville ? `bataille:${ville.id || 'port-real'}` : f.lieu || `${Math.round(f.x)},${Math.round(f.y)}`;
    (groupes.get(cle) || groupes.set(cle, []).get(cle)).push(f);
  }
  const armees = [];
  for (const [cle, membres] of groupes) {
    const auCombat = cle.startsWith('bataille:'), idLieu = auCombat ? cle.slice(9) : cle, l = lieux.find((x) => x.id === idLieu);
    const aTerre = membres.filter((f) => familleTheatre(f) !== 'navires'), nefs = membres.filter((f) => familleTheatre(f) === 'navires');
    const hommes = aTerre.reduce((t, f) => t + (f.effectif || 0), 0), coques = nefs.reduce((t, f) => t + (f.effectif || 0), 0);
    const joueurs = membres.map((f) => f.joueur), joueur = [...joueurs].sort((x, y) => joueurs.filter((j) => j === y).length - joueurs.filter((j) => j === x).length)[0];
    const pied = aTerre[0] || membres[0];
    const etats = aTerre.map((f) => f.etat), deroute = etats.filter((e) => e === 'en déroute').length, ebranle = etats.filter((e) => e === 'ébranlé').length;
    armees.push({
      id: `armee-${idLieu}`, pion: camp ? `${camp}:${aTerre.length ? 'armee' : 'escadre'}` : null, type: aTerre.length ? 'colonne' : 'navires', joueur,
      nom: aTerre.length ? `L’armée ${auCombat ? 'devant' : 'de'} ${l?.nom || idLieu}` : `La flotte de ${l?.nom || idLieu}`,
      effectif: aTerre.length ? hommes : coques, lieu: idLieu,
      x: auCombat ? pied.x : l?.x ?? pied.x, y: auCombat ? pied.y : l?.y ?? pied.y,
      etat: auCombat ? (deroute === aTerre.length && deroute ? 'en déroute' : deroute + ebranle > aTerre.length / 2 ? 'ébranlé' : 'en ordre') : pied.etat || null,
      posture: auCombat ? `dans la bataille de ${l?.nom || idLieu}${batailleEnCours?.tour != null ? `, tour ${batailleEnCours.tour}` : ''}` : pied.posture || null,
      notes: [...aTerre.map((f) => `${f.nom} : ${f.effectif ?? '?'} hommes${f.chef ? ', ' + f.chef : f.commandant ? ', ' + f.commandant : ''}${f.etat && !['en ordre', 'en garnison'].includes(f.etat) ? ' (' + f.etat + ')' : ''}`),
        ...nefs.map((f) => `${f.nom} : ${f.effectif ?? '?'} nefs`)].join(' ; '),
      composition: membres.map((f) => ({ id: f.id, nom: f.nom, effectif: f.effectif ?? null, navires: familleTheatre(f) === 'navires' })),
      partage: true,
    });
  }
  return [...dragons, ...armees];
}
