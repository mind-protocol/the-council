// La météo de la bataille (livret, chapitre 14 quater) : la DATE donne la saison, la saison donne les chances ; chaque jour
// on tire la chaleur, la pluie et le brouillard, qui tiennent sur des plages de quelques heures à plusieurs jours ; le vent
// est tiré une fois puis tourne d'heure en heure. Tout est rangé dans la vérité, sous « meteo » :
//   { date: { jour, mois }, saison, vent: { de: degrés d'où il vient (0 = nord, 90 = est), force: 0 à 3 },
//     episodes: [{ genre: 'chaleur' | 'pluie' | 'brouillard', force: 1 | 2, debut, fin }], tire_jusqu: dernier jour tiré }
// debut et fin sont des heures comptées depuis l'aube du premier jour : (jour − 1) × 24 + heure, bornes comprises.
// Le temps qu'il FAIT est public (tout le monde le sent) ; les épisodes à venir ne le sont pas.
// Ce module ne lit ni n'écrit aucun fichier : resoudre.mjs (fin-de-tour, tir, naviguer), vues.mjs, executer.mjs,
// horloge.mjs et le serveur s'en servent. Sans bloc « meteo » dans la vérité, rien ne change nulle part.

const H = 24;
const abs = (h) => (h.jour - 1) * H + h.heure;

// ------------------------------------------------------------------ les saisons de Port-Réal
// Chances par jour, en % : chaleur (dont canicule), pluie (dont battante), brouillard (dont épais). « longue » décale
// le dé de durée de la pluie. Vent : d'où il souffle le plus souvent (poids, degrés), et sa force au d6.
export const SAISONS = {
  printemps: { nom: 'le printemps', chaleur: 10, canicule: 0, pluie: 35, battante: 25, longue: 0, brouillard: 20, epais: 20,
    vents: [[25, 270], [20, 225], [20, 135], [15, 0], [10, 90], [10, 180]], forces: [0, 1, 1, 2, 2, 3] },
  ete: { nom: "l'été", chaleur: 55, canicule: 30, pluie: 20, battante: 60, longue: -2, brouillard: 5, epais: 10,
    vents: [[40, 135], [15, 180], [15, 90], [10, 0], [10, 270], [10, 45]], forces: [0, 0, 1, 1, 2, 2] },
  automne: { nom: "l'automne", chaleur: 12, canicule: 0, pluie: 45, battante: 25, longue: 1, brouillard: 35, epais: 30,
    vents: [[25, 270], [15, 315], [20, 0], [15, 135], [15, 225], [10, 90]], forces: [0, 1, 2, 2, 2, 3] },
  hiver: { nom: "l'hiver", chaleur: 0, canicule: 0, pluie: 50, battante: 20, longue: 1, brouillard: 40, epais: 35,
    vents: [[35, 0], [15, 45], [15, 315], [15, 270], [10, 90], [10, 135]], forces: [0, 1, 2, 2, 3, 3] },
};
export const saisonDuMois = (mois) => (mois >= 3 && mois <= 5 ? 'printemps' : mois >= 6 && mois <= 8 ? 'ete' : mois >= 9 && mois <= 11 ? 'automne' : 'hiver');
const MOIS = ['premier', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième', 'neuvième', 'dixième', 'onzième', 'douzième'];
export const texteDate = (d) => (d ? `le ${d.jour} du ${MOIS[d.mois - 1]} mois` : '');

/** Lit « 14/8 » (jour/mois) ou le nom d'une saison. Rend { date, saison } ou lève une erreur. */
export function lireDate(texte) {
  const s = String(texte || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (SAISONS[s]) return { date: null, saison: s };
  const m = /^(\d{1,2})[/\- .](\d{1,2})$/.exec(s);
  if (!m || +m[1] < 1 || +m[1] > 31 || +m[2] < 1 || +m[2] > 12) throw new Error(`date illisible « ${texte} » : écris jour/mois (14/8) ou une saison (printemps, ete, automne, hiver).`);
  return { date: { jour: +m[1], mois: +m[2] }, saison: saisonDuMois(+m[2]) };
}

// ------------------------------------------------------------------ le vent
const ROSE = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
const FORCES = ['calme plat', 'brise', 'vent établi', 'grand vent'];
const tour = (d) => ((d % 360) + 360) % 360;
export const nomVent = (deg) => ROSE[Math.round(tour(deg) / 45) % 8];
export const degDuVent = (nom) => (ROSE.includes(nom) ? ROSE.indexOf(nom) * 45 : null);
const du = (nom) => (/^(est|ouest)$/.test(nom) ? `d'${nom}` : `du ${nom}`), au = (nom) => (/^(est|ouest)$/.test(nom) ? `à l'${nom}` : `au ${nom}`);
export const texteVent = (v) => (!v ? '' : v.force <= 0 ? 'calme plat' : `${FORCES[v.force]} ${du(nomVent(v.de))}`);
/** Ce que le reste du moteur lit sous tirages.vent : un nom de la rose, ou « calme ». */
export const ventPourLeFeu = (v) => (!v || v.force <= 0 ? 'calme' : nomVent(v.de));
/** Vers où le vent pousse (x vers l'est, y vers le nord), pour la course des incendies. */
export function sousLeVent(nom) {
  const d = degDuVent(nom);
  if (d === null) return null;
  const r = (d + 180) * Math.PI / 180;
  return [Math.round(Math.sin(r) * 100) / 100, Math.round(Math.cos(r) * 100) / 100];
}
/** Le vent d'une vérité : celui de la météo, sinon le vieux tirage (nom seul, compté « établi »). */
export function ventDe(verite) {
  if (verite?.meteo?.vent) return verite.meteo.vent;
  const d = degDuVent(verite?.tirages?.vent);
  return d === null ? { de: 0, force: 0 } : { de: d, force: 2 };
}

function tirerVent(S, de) {
  let n = de(100, 'météo : d\'où souffle le vent'), d = S.vents[0][1];
  for (const [poids, deg] of S.vents) { if (n <= poids) { d = deg; break; } n -= poids; }
  return { de: d, force: S.forces[de(6, 'météo : force du vent (0 calme, 1 brise, 2 établi, 3 grand vent)') - 1] };
}
/** Une heure passe : le vent peut tourner d'un cran de rose ou changer de force. Rend ce qui a changé, ou null. */
export function ventDUneHeure(m, de) {
  const v = m.vent, S = SAISONS[m.saison], d = de(12, 'météo : le vent (1 tourne à gauche, 2 à droite, 3 revient vers le vent de saison, 4–5 change de force, 6–12 tient)');
  if (d <= 3) {
    if (v.force <= 0) return null;
    let pas = d === 1 ? -45 : 45;
    if (d === 3) { const ecart = ((S.vents[0][1] - v.de + 540) % 360) - 180; if (!ecart) return null; pas = ecart > 0 ? 45 : -45; }
    v.de = tour(v.de + pas); return `le vent tourne ${au(nomVent(v.de))}`;
  }
  if (d <= 5) {      // la force glisse d'un cran vers ce que la saison donne
    const cible = S.forces[de(6, 'météo : force vers laquelle le vent glisse (0 calme, 1 brise, 2 établi, 3 grand vent)') - 1];
    if (cible === v.force) return null;
    const monte = cible > v.force;
    v.force += monte ? 1 : -1;
    return v.force === 0 ? 'le vent tombe : calme plat' : !monte ? `le vent mollit : ${texteVent(v)}` : v.force === 1 ? `le vent se lève : ${texteVent(v)}` : `le vent fraîchit : ${texteVent(v)}`;
  }
  return null;
}

// ------------------------------------------------------------------ les tirages du jour
/** Pose le bloc météo d'une vérité (ou change sa date) et tire le vent. */
export function poser(verite, texte, de) {
  const { date, saison } = lireDate(texte);
  const m = (verite.meteo ||= { episodes: [], tire_jusqu: null });
  Object.assign(m, { date, saison });
  m.vent ||= tirerVent(SAISONS[saison], de);
  return m;
}
/** Tire le temps du jour « jour » : pose ses épisodes. Rend ceux qu'il a posés. */
export function tirerJour(m, jour, de) {
  const S = SAISONS[m.saison], base = (jour - 1) * H, poses = [];
  const hier = (g, f = 1) => m.episodes.some((e) => e.genre === g && e.force >= f && e.fin > base - H && e.debut <= base);
  const mettre = (genre, force, debut, fin) => { const e = { genre, force, debut, fin }; m.episodes.push(e); poses.push(e); };
  // la chaleur : du milieu de la matinée à la fin de l'après-midi ; un jour chaud en appelle un autre
  if (S.chaleur && de(100, `météo, jour ${jour} : chaleur sur ${S.chaleur + (hier('chaleur') ? 20 : 0)} ou moins`) <= S.chaleur + (hier('chaleur') ? 20 : 0)) {
    const canicule = S.canicule && de(100, `météo, jour ${jour} : canicule sur ${S.canicule + (hier('chaleur', 2) ? 25 : 0)} ou moins`) <= S.canicule + (hier('chaleur', 2) ? 25 : 0);
    mettre('chaleur', canicule ? 2 : 1, base + (canicule ? 4 : 5), base + (canicule ? 12 : 11));
  }
  // la pluie : elle commence à n'importe quelle heure ; d'une averse à deux jours de pluie
  const dejaLa = m.episodes.some((e) => e.genre === 'pluie' && e.fin >= base + 8);
  if (!dejaLa && de(100, `météo, jour ${jour} : pluie sur ${S.pluie + (hier('pluie') ? 15 : 0)} ou moins`) <= S.pluie + (hier('pluie') ? 15 : 0)) {
    const debut = base + de(24, `météo, jour ${jour} : heure où la pluie commence`);
    const d = de(6, `météo, jour ${jour} : durée de la pluie (${S.longue >= 0 ? '+' : ''}${S.longue} : 2 ou moins averse, 3–4 quelques heures, 5 demi-journée, 6 et plus un à deux jours)`) + S.longue;
    const duree = d <= 2 ? de(3, 'heures d\'averse') : d <= 4 ? 3 + de(5, 'heures de pluie') : d === 5 ? 9 + de(7, 'heures de pluie') : 23 + de(25, 'heures de pluie');
    const fin = debut + duree - 1;
    if (de(100, `météo, jour ${jour} : pluie battante sur ${S.battante} ou moins`) <= S.battante) {
      const fort = Math.min(duree, 1 + de(4, 'heures de pluie battante'));      // le gros de l'eau tombe d'abord
      mettre('pluie', 2, debut, debut + fort - 1);
      if (fort < duree) mettre('pluie', 1, debut + fort, fin);
    } else mettre('pluie', 1, debut, fin);
  }
  // le brouillard : il monte du fleuve avant l'aube et se lève dans la matinée, ou tombe le soir pour la nuit
  if (de(100, `météo, jour ${jour} : brouillard sur ${S.brouillard + (hier('brouillard') ? 15 : 0)} ou moins`) <= S.brouillard + (hier('brouillard') ? 15 : 0)) {
    const force = de(100, `météo, jour ${jour} : brouillard épais sur ${S.epais} ou moins`) <= S.epais ? 2 : 1;
    const froid = m.saison === 'automne' || m.saison === 'hiver';
    if (de(6, `météo, jour ${jour} : brouillard du matin (1–4) ou du soir (5–6)`) <= 4) mettre('brouillard', force, base - 2, base + 1 + de(6, 'heures avant qu\'il se lève') + (froid ? de(4, 'heures de plus, saison froide') : 0));
    else mettre('brouillard', force, base + 17 + de(4, 'heure où il tombe'), base + H + de(4, 'heure du lendemain où il se lève'));
  }
  m.tire_jusqu = jour;
  return poses;
}
/** Tient les tirages à jour jusqu'au jour donné, et oublie les épisodes finis depuis deux jours. */
export function assurer(m, jour, de) {
  const poses = [];
  for (let d = m.tire_jusqu == null ? jour : m.tire_jusqu + 1; d <= jour; d++) poses.push(...tirerJour(m, d, de));
  m.episodes = m.episodes.filter((e) => e.fin >= (jour - 3) * H);
  return poses;
}

// ------------------------------------------------------------------ le temps qu'il fait, et ce qu'il change
/** Le temps à une heure donnée (par défaut, l'horloge de la vérité). Sans météo : tout à zéro. */
export function tempsA(verite, h = verite?.horloge) {
  const t = { chaleur: 0, pluie: 0, brouillard: 0 };
  const m = verite?.meteo;
  if (!m || !h) return t;
  const n = abs(h);
  for (const e of m.episodes || []) if (e.debut <= n && n <= e.fin) t[e.genre] = Math.max(t[e.genre], e.force);
  if (t.pluie) t.chaleur = 0;                       // la pluie casse la chaleur
  return t;
}
export function texteTemps(t) {
  const l = [];
  if (t.chaleur) l.push(t.chaleur >= 2 ? 'canicule' : 'forte chaleur');
  if (t.pluie) l.push(t.pluie >= 2 ? 'pluie battante' : 'pluie');
  if (t.brouillard) l.push(t.brouillard >= 2 ? 'brouillard épais' : 'brouillard');
  return l.join(', ') || 'temps clair';
}
/**
 * Ce que le temps change :
 *   marche  facteur de vitesse à pied et à cheval          vue  facteur des portées de vue
 *   tirs    malus au tir [[n, pourquoi]]                    feu  malus au dé du feu
 *   fatigue 1 : une troupe qui marche ou combat prend 1 de fatigue de plus un tour sur deux ; 2 : à chaque tour, et pas de repos
 */
export function effetsDe(t) {
  const e = { marche: 1, vue: 1, tirs: [], feu: 0, fatigue: t.chaleur };
  if (t.chaleur) e.marche *= t.chaleur >= 2 ? 0.7 : 0.85;
  if (t.pluie) { e.marche *= t.pluie >= 2 ? 0.65 : 0.85; e.vue = Math.min(e.vue, t.pluie >= 2 ? 0.35 : 0.6); e.tirs.push([t.pluie >= 2 ? -2 : -1, t.pluie >= 2 ? 'pluie battante (cordes mouillées, on n\'y voit pas)' : 'pluie (cordes mouillées)']); e.feu = -3; }
  if (t.brouillard) { e.marche *= t.brouillard >= 2 ? 0.8 : 0.9; e.vue = Math.min(e.vue, t.brouillard >= 2 ? 0.15 : 0.3); e.tirs.push([-2, 'brouillard']); }
  if (e.tirs.length > 1) e.tirs = [[Math.max(-3, e.tirs.reduce((s, x) => s + x[0], 0)), t.pluie >= 2 ? 'pluie battante et brouillard' : 'pluie et brouillard']];
  e.marche = Math.round(e.marche * 100) / 100;
  return e;
}
const pct = (f) => `${f < 1 ? '−' : '+'}${Math.abs(Math.round((1 - f) * 100))} %`;
/** Les effets, en clair, pour le journal de l'arbitre et les comptes rendus. */
export function lignesEffets(t) {
  const e = effetsDe(t), l = [];
  if (e.marche < 1) l.push(`marche ${pct(e.marche)}`);
  if (e.vue < 1) l.push(`on ne voit qu'à ${Math.round(e.vue * 100)} % des distances habituelles`);
  if (e.tirs.length) l.push(`tir ${e.tirs.reduce((s, x) => s + x[0], 0)}`);
  if (e.feu) l.push(`le feu prend mal (${e.feu} à son dé)`);
  if (e.fatigue === 1) l.push('marcher ou combattre fatigue plus vite (+1 de fatigue un tour sur deux)');
  if (e.fatigue >= 2) l.push('marcher ou combattre épuise (+1 de fatigue à chaque tour), et personne ne se repose au soleil');
  return l;
}
/** Ce que la table montre à tous : le temps qu'il fait et le vent, jamais la suite. */
export function publique(verite) {
  const m = verite?.meteo;
  if (!m) return null;
  const t = tempsA(verite);
  return { saison: SAISONS[m.saison]?.nom || m.saison, date: texteDate(m.date), ...t, texte: texteTemps(t), effets: lignesEffets(t),
    vent: { de: m.vent.de, force: m.vent.force, nom: m.vent.force > 0 ? nomVent(m.vent.de) : null, texte: texteVent(m.vent) } };
}

// ------------------------------------------------------------------ la polaire des navires
// La part de la vitesse de voile selon l'angle entre la route et le lit du vent (0° = vent debout, 180° = vent arrière),
// par vent établi. Voile carrée : cogues, nefs, escadres. Voile latine : galères, boutre, barques — elle serre mieux le vent.
export const POLAIRES = {
  carree: [[0, 0], [50, 0], [60, 0.45], [90, 0.9], [120, 1], [150, 1], [180, 0.85]],
  latine: [[0, 0], [40, 0], [50, 0.5], [90, 0.95], [120, 1], [150, 0.9], [180, 0.75]],
};
export const GREEMENT = { galeres: 'latine', boutre: 'latine', barques: 'latine' };       // les autres : carrée
const PART_FORCE = [0, 0.6, 1, 1.1];                                                     // calme, brise, établi, grand vent
const ALLURES = [[50, 'vent debout, en louvoyant'], [75, 'au près'], [110, 'vent de travers'], [160, 'grand largue'], [181, 'vent arrière']];
export function partPolaire(greement, angle) {
  const P = POLAIRES[greement] || POLAIRES.carree, a = Math.min(180, Math.max(0, angle));
  for (let i = 1; i < P.length; i++) if (a <= P[i][0]) { const [a0, v0] = P[i - 1], [a1, v1] = P[i]; return v0 + (v1 - v0) * (a - a0) / (a1 - a0 || 1); }
  return P[P.length - 1][1];
}
/** L'angle (0 à 180) entre une route (cap en degrés, 0 = nord) et le lit du vent. */
export const angleAuVent = (cap, ventDeg) => { const d = Math.abs(tour(cap) - tour(ventDeg)) % 360; return d > 180 ? 360 - d : d; };
export const capVers = (de, vers) => tour(Math.atan2(vers.x - de.x, vers.y - de.y) * 180 / Math.PI);
/**
 * La vitesse d'un navire qui VEUT ALLER dans la direction « cap » : le meilleur de la voile (au besoin en tirant des bords :
 * on prend la route qui gagne le plus vite vers le but) et de la rame, que le vent ne ralentit pas.
 * Rend { kmh, moyen: 'voile' | 'rame' | 'aucun', angle, allure, part } — part : fraction de la vitesse de voile obtenue.
 */
export function vitesseNavire(fiche, type, cap, vent) {
  const vk = fiche?.vitesse_kmh || {}, voile = vk.voile || 0, rame = vk.rame || 0;
  const angle = angleAuVent(cap, vent.de), g = GREEMENT[type] || 'carree';
  let part = 0;
  if (voile && vent.force > 0) for (let a = 0; a <= 180; a += 5) part = Math.max(part, partPolaire(g, a) * Math.cos((a - angle) * Math.PI / 180));
  part = Math.round(part * (PART_FORCE[vent.force] ?? 1) * 100) / 100;
  const aLaVoile = Math.round(voile * part * 10) / 10;
  const allure = vent.force <= 0 ? 'calme plat' : ALLURES.find(([lim]) => angle < lim)[1];
  if (aLaVoile >= rame && aLaVoile > 0) return { kmh: aLaVoile, moyen: 'voile', angle, allure, part, greement: g };
  return { kmh: rame, moyen: rame ? 'rame' : 'aucun', angle, allure, part, greement: g };
}
