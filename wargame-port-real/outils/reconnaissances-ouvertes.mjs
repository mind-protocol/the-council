// LE REGISTRE DES RECONNAISSANCES OUVERTES (10 décembre, proposition du coach). Un souverain demande de tour en tour
// qu'on aille voir un lieu, et rien ne lui dit que personne n'y est allé : il reformule sa demande au lieu de changer
// de moyen. Ce registre le lui dit, une ligne par lieu visé :
//   « Mur du nord : demandé aux tours 56, 57 et 58 ; plus courte approche d'une de tes troupes : 640 m (Les coupe-jarrets,
//     fin du tour 57) ; dernière observation : aucune »
// Tout vient de ce que le camp sait déjà : ses propres feuilles d'ordres, la position de SES troupes en fin de tour
// (instantanes/<échelle>/apres-tour-NN/etat/verite.json, puis la vérité du moment, pour ses pions seulement) et les
// observations de SA vue. Rien de l'autre camp. Une ligne disparaît dès qu'une observation, datée de la première demande
// ou d'après, tombe sur le lieu (le rapport y a répondu), ou qu'une de ses troupes s'y est tenue depuis (elle l'a vu).
//
//   import { registreDesReconnaissances } from './reconnaissances-ouvertes.mjs'
//   node outils/reconnaissances-ouvertes.mjs <siège> [--tour N]      (ce que le souverain lirait)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireOuNul = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const deux = (n) => String(n).padStart(2, '0');
const norme = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const REGLAGES = {
  tours: 10,               // on regarde les feuilles des 10 derniers tours
  repondu_m: 60,           // une observation à cette distance du lieu, ou une de tes troupes, datée de la demande ou d'après, y répond
                           // (pas plus : une garnison vue à 150 m DERRIÈRE un mur n'en dit rien)
  nom_min: 8,              // un lieu cité dans le texte d'un ordre : nom d'au moins 8 lettres (pas « la cour »)
};
// ce qui dit, dans le texte d'un ordre, qu'on veut voir plutôt que prendre
const VOIR = /reconna|observ|eclair|verifi|repere[rz]|espion|epier|guett|sonder|identifier/;

// les lieux qu'un ordre peut viser par leur nom : le plan du château (ce que le camp en connaît) et les repères de la ville
function catalogue(racine, cfg, camp) {
  const L = [];
  const fichiers = cfg?.fichiers || {};
  const plan = lireOuNul(path.join(racine, fichiers.chateau || 'donnees/donjon.json'));
  if (plan?.monde) {
    const { origine: [ox, oy], echelle: e } = plan.monde;
    const monde = (q) => [Math.round(ox + e * q[0]), Math.round(oy - e * q[1])];      // la même règle que outils/chateau.mjs, pointLieu
    for (const l of plan.lieux || []) {
      if (l.ailleurs || l.hors_plan || l.sans_nom) continue;
      if (Array.isArray(l.connu_de) && !l.connu_de.includes(camp)) continue;
      const f = l.forme || {};
      const pts = Array.isArray(l.monde) ? [l.monde]
        : f.ligne ? f.ligne.map(monde) : f.poly ? f.poly.map(monde)
        : f.rect ? [monde([f.rect[0] + f.rect[2] / 2, f.rect[1] + f.rect[3] / 2])] : f.cercle ? [monde([f.cercle[0], f.cercle[1]])] : [];
      if (pts.length) L.push({ id: 'chateau:' + l.id, nom: l.nom, pts, ligne: !!(f.ligne || f.poly) });
    }
  }
  const rep = lireOuNul(path.join(racine, fichiers.reperes || 'donnees/reperes.json'));
  for (const r of (Array.isArray(rep) ? rep : rep?.reperes || [])) if (Number.isFinite(r.x) && Number.isFinite(r.y)) L.push({ id: 'repere:' + (r.id || r.nom), nom: r.nom, pts: [[r.x, r.y]] });
  return L;
}

// distance d'un point à un lieu (au trait le plus proche pour un mur, sinon au point)
function distance(lieu, x, y) {
  const P = lieu.pts;
  if (!lieu.ligne || P.length < 2) return Math.min(...P.map(([a, b]) => Math.hypot(x - a, y - b)));
  let d = Infinity;
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1], [bx, by] = P[i], dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy;
    const t = n ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / n)) : 0;
    d = Math.min(d, Math.hypot(x - (ax + t * dx), y - (ay + t * dy)));
  }
  return d;
}

// les lieux qu'un ordre demande de voir : un ordre « reconnaitre » vise son lieu ; un autre ordre, les lieux connus que
// son texte nomme, s'il parle de voir (reconnaître, observer, éclairer, vérifier…)
function viseesDe(o, cat, R) {
  const out = [];
  const textes = [o.but, o.condition, o.message?.mission, o.message?.compte_rendu, o.message?.imprevu].filter(Boolean).join(' ');
  const t = norme(textes);
  if (o.verbe?.id === 'reconnaitre' && Number.isFinite(o.lieu?.x) && Number.isFinite(o.lieu?.y)) {
    const nom = o.lieu.repere?.nom || o.lieu.secteur?.nom || `le point ${Math.round(o.lieu.x)}, ${Math.round(o.lieu.y)}`;
    out.push({ id: 'point:' + norme(nom), nom, pts: [[o.lieu.x, o.lieu.y]] });
  }
  if (VOIR.test(t)) for (const l of cat) {
    const n = norme(l.nom);
    if (n.replace(/[^a-z]/g, '').length < R.nom_min) continue;
    const sans = n.replace(/^(le |la |les |l')/, '');
    if (new RegExp(`(^|[^a-z])${sans.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(t)) out.push(l);
  }
  return out;
}

/**
 * Le registre d'un siège, en texte (vide s'il n'y a rien d'ouvert).
 * { racine, ech, siege, tour, cfg, R } ; tour = le tour qui s'ouvre (on lit les feuilles d'avant).
 */
export function registreDesReconnaissances({ racine = ICI, ech = 'ville', siege, tour, cfg = null, R = REGLAGES } = {}) {
  const partie = lireOuNul(path.join(racine, 'partie.json'));
  const camp = partie?.sieges?.[siege]?.camp;
  if (!camp || !Number.isFinite(Number(tour))) return '';
  cfg ||= lireOuNul(path.join(racine, 'echelles', `${ech}.json`)) || {};
  const sous = ech === 'ville' ? '' : ech;
  const cat = catalogue(racine, cfg, camp);
  // 1. les demandes : lieu → tours où on l'a demandé
  const demandes = new Map();
  for (let t = Math.max(1, tour - R.tours); t < tour; t++) {
    const f = lireOuNul(path.join(racine, 'ordres', sous, `tour-${deux(t)}-${siege}.json`));
    for (const o of f?.ordres || []) for (const l of viseesDe(o, cat, R)) {
      const d = demandes.get(l.id) || { lieu: l, tours: new Set() };
      d.tours.add(t); demandes.set(l.id, d);
    }
  }
  if (!demandes.size) return '';
  // 2. ce que la vue du camp en a vu (ses observations, avec leur tour)
  const vue = lireOuNul(path.join(racine, 'etat', sous, `vue-${camp}.json`)) || {};
  const obs = (vue.observations || []).filter((x) => Number.isFinite(Number(x.x)) && Number.isFinite(Number(x.y)) && x.x !== null && x.y !== null);
  // 3. où ont été SES troupes : en fin de chaque tour depuis la première demande, puis maintenant
  const premiere = Math.min(...[...demandes.values()].flatMap((d) => [...d.tours]));
  const positions = [];      // { tour, pions }
  for (let t = premiere; t < tour; t++) {
    const v = lireOuNul(path.join(racine, 'instantanes', ech, `apres-tour-${deux(t)}`, 'etat', sous, 'verite.json'));
    if (v) positions.push({ tour: t, quand: `fin du tour ${t}`, pions: v.pions || [] });
  }
  const maintenant = lireOuNul(path.join(racine, 'etat', sous, 'verite.json'));
  if (maintenant) positions.push({ tour, quand: 'maintenant', pions: maintenant.pions || [] });
  const SANS = new Set(['dragon', 'reseau', 'agents', 'navire']);
  const debout = (p) => p.camp === camp && Number.isFinite(p.x) && Number.isFinite(p.y) && (p.effectif ?? 1) > 0 && !/hors jeu|détruit|detruit|abattu|mort/i.test(p.etat || '') && !SANS.has(p.type) && !p.a_bord_de;
  // 4. une ligne par lieu encore ouvert
  const lignes = [];
  for (const { lieu, tours } of [...demandes.values()].sort((a, b) => Math.min(...a.tours) - Math.min(...b.tours))) {
    const debut = Math.min(...tours);
    const vus = obs.map((o) => ({ o, t: Number(o.vu_au_tour), d: distance(lieu, Number(o.x), Number(o.y)) })).filter((x) => x.d <= R.repondu_m);
    if (vus.some((x) => Number.isFinite(x.t) && x.t >= debut)) continue;      // un rapport y a répondu : la ligne s'en va
    let proche = null;
    for (const P of positions) if (P.tour >= debut) for (const p of P.pions) if (debout(p)) {      // depuis la première demande seulement
      const d = distance(lieu, p.x, p.y);
      if (!proche || d < proche.d) proche = { d, nom: p.nom || p.id, quand: P.quand };
    }
    if (proche && proche.d <= R.repondu_m) continue;      // une de ses troupes s'y est tenue depuis la demande : elle l'a vu
    const derniere = vus.filter((x) => Number.isFinite(x.t)).sort((a, b) => b.t - a.t)[0];
    const T = [...tours].sort((a, b) => a - b);
    const ts = T.length > 1 ? `${T.slice(0, -1).join(', ')} et ${T.at(-1)}` : String(T[0]);
    const m = (d) => (d < 1000 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`);
    lignes.push(`- ${lieu.nom} : demandé au${T.length > 1 ? 'x' : ''} tour${T.length > 1 ? 's' : ''} ${ts} ; plus courte approche d'une de tes troupes : ${proche ? `${m(proche.d)} (${proche.nom}, ${proche.quand})` : 'inconnue'} ; dernière observation : ${derniere ? `« ${derniere.o.titre || derniere.o.id} », tour ${derniere.t}, d'avant ta demande` : 'aucune'}`);
  }
  if (!lignes.length) return '';
  return ['RECONNAISSANCES OUVERTES — les lieux que tes feuilles ont demandé de voir, où aucune de tes troupes ne s\'est tenue depuis, et sur lesquels aucune observation n\'est revenue. Approches mesurées en fin de tour, pour tes troupes à terre (ni dragon, ni agents, ni navire).',
    ...lignes,
    'Si une demande revient tour après tour sans qu\'aucune troupe ne s\'approche, ce n\'est pas la formule qui manque : change de moyen (vol bas, éclaireurs, autre troupe, autre route), ou décale ton calendrier en connaissance de cause. Une ligne disparaît dès qu\'une observation y répond.'].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), siege = a[0], i = a.indexOf('--tour');
  const partie = lireOuNul(path.join(ICI, 'partie.json')) || {}, ech = partie.echelle || 'ville';
  const tour = i >= 0 ? Number(a[i + 1]) : Number(partie.echelles?.[ech]?.tour);
  if (!siege) { console.log('usage : node outils/reconnaissances-ouvertes.mjs <siège> [--tour N]'); process.exit(1); }
  console.log(registreDesReconnaissances({ racine: ICI, ech, siege, tour }) || '(rien d\'ouvert)');
}
