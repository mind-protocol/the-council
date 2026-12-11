// LE DRAGON LIBRE : un dragon hors de chaîne, sans cavalier en selle, n'obéit plus à personne. Au début de chaque heure du
// tour, tant qu'il n'a rien fait, 2d6 (+2 si son cavalier ou des gardiens de son camp l'appellent à la voix depuis son antre) :
//   2–4    il fond sur la troupe la plus proche à `attaque_m` (500 m), de n'importe quel camp : une passe « brûler » sur elle ;
//   5–6    il chasse hors des murs : il frappe d'abord une troupe montée (à `chasse_m`), sinon la troupe la plus proche hors des murs ;
//   7–9    il reste posé ;
//   10–12  il tente de rentrer à son antre et de s'y laisser enchaîner ; si le feu y est au moins de niveau 2, il reste libre sur place.
//   11–12 naturels (3 combinaisons sur 36) : il s'enfuit hors de la carte, sans maître.
// Un ordre du souverain qui le nomme n'est pas exécuté. Le feu qu'il allume pèse sur le camp qui l'a lâché (feu_par, colère).
// Branché dans outils/chronologie.mjs (preparerTour) ; la passe est jouée par l'horloge (horloge-resout.mjs, voler).
//
//   LIBRE : `libre: true` sur le pion, ou `etat_cavalier` qui dit le cavalier absent (mort, à terre, à pied, descendu, absent,
//   pris, captif, sans, aucun, lâché, libéré) ; jamais un dragon à la chaîne, abattu ou de type dragon-enchaîné.
//   L'ANTRE : `antre` {secteur, x, y} sur le pion ; à défaut, la Fosse aux Dragons pour les Verts ; les Noirs n'en ont pas
//   sur la carte (Peyredragon) : le dragon reste où il est, « rentré », et c'est l'arbitre qui le retire.
//
// En ligne de commande (arbitre) :
//   node outils/dragon-libre.mjs                    les dragons libres, et où est leur antre
//   node outils/dragon-libre.mjs lacher <id>        le marque libre        node outils/dragon-libre.mjs enchainer <id>   le remet à la chaîne
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { alea } from './horloge-combat.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const REGLES = { attaque_m: 500, chasse_m: 2000, appel_bonus: 2 };
const PROFIL_PETIT_DRAGON_LIBRE = { feu: 1, endurance: 1, endurance_max: 1 };
const SANS_CAVALIER = /mort|terre|pied|descend|absent|pris|captiv|\bsans\b|aucun|l[aâ]ch|lib[eé]r/i;
const A_LA_CHAINE = /cha[iî]n|encha[iî]n/i;

const familleDe = (types, t) => (types ? Object.keys(types).find((k) => types[k] && typeof types[k] === 'object' && types[k][t]) : null);
const fiche = (types, p) => ({ ...(types?.[familleDe(types, p.type)]?.[p.type] || {}), ...(p.ecarts || {}) });

export function estLibre(p, types) {
  if (!p || familleDe(types, p.type) !== 'dragons' || /abattu|enfui/i.test(p.etat || '')) return false;
  // La vérité explicite prime sur le type et le récit de posture : « dragon-enchaine » peut être libéré,
  // et « déchaîné » contient le même radical que « enchaîné ». L'action d'enchaîner retire obligatoirement ce marqueur.
  if (p.libre === true) return true;
  if (p.type === 'dragon-enchaine' || A_LA_CHAINE.test(`${p.posture || ''} ${p.lieu || ''}`)) return false;
  return SANS_CAVALIER.test(String(p.etat_cavalier || ''));
}

export function antreDe(p, carte) {
  if (p.antre?.secteur) return p.antre;
  if (p.camp === 'verts') { const s = (carte?.secteurs || []).find((x) => x.id === 'fosse-dragons'); if (s) return { secteur: s.id, x: s.centre?.[0], y: s.centre?.[1], nom: s.nom }; }
  return null;
}

const d6 = (rng) => 1 + Math.floor(rng() * 6);
const dist = (a, b) => (Number.isFinite(a?.x) && Number.isFinite(b?.x) ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity);
const debout = (q) => q.effectif > 0 && !/rendu|abattu|d[ée]truit|d[ée]route/i.test(q.etat || '') && !q.a_bord_de;

/** Les ordres du tour, sans ceux des dragons libres, et ce que chaque dragon libre fait de lui-même. */
export function dragonsLibres({ verite, carte, types, tour = 0, heures = 1, ordres = [], R = REGLES } = {}) {
  const pions = verite?.pions || [], libres = pions.filter((p) => estLibre(p, types));
  if (!libres.length) return { ordres, ajout: [], faits: [] };
  // Arrêter le profil avant tout jet ou choix de proie ; `??=` préserve notamment une endurance explicitement nulle.
  for (const d of libres) {
    if (Number(d.taille ?? fiche(types, d).taille) !== 1) continue;
    for (const [champ, valeur] of Object.entries(PROFIL_PETIT_DRAGON_LIBRE)) d[champ] ??= valeur;
  }
  const ids = new Set(libres.map((p) => p.id));
  const garder = ordres.filter((x) => !ids.has(x?.o?.unite?.id));
  const ajout = [], faits = [];
  const secteur = (id) => (carte?.secteurs || []).find((s) => s.id === id) || null;
  const troupes = pions.filter((q) => ['noirs', 'verts'].includes(q.camp) && debout(q) && familleDe(types, q.type) === 'troupes');
  for (const d of libres) {
    const antre = antreDe(d, carte);
    // l'appel à la voix, depuis l'antre : son cavalier (une personne qui porte son nom) ou des gardiens de son camp
    const appel = antre && pions.some((q) => q.camp === d.camp && q.secteur === antre.secteur && q.id !== d.id
      && ((d.cavalier && (q.nom || '').toLowerCase().includes(String(d.cavalier).toLowerCase().split(/[ ,]/)[0])) || /gardien|dresseu|dragonnier/i.test(`${q.nom || ''} ${q.type || ''}`)));
    const ignores = ordres.length - garder.length;
    for (let h = 0; h < Math.max(1, heures); h++) {
      const rng = alea(`${tour}|dragon-libre|${d.id}|h${h}`), des = [d6(rng), d6(rng)], total = des[0] + des[1] + (appel ? R.appel_bonus : 0);
      const fait = { dragon: d.id, nom: d.nom, heure: h, des, appel: !!appel, total, ordres_ignores: h === 0 ? ignores : 0 };
      let cible = null;
      if (des[0] + des[1] >= 11) {
        fait.issue = 's’enfuit hors de la carte, sans maître (11 ou 12 naturel : 1 chance sur 12) ; il ne pourra pas être rappelé';
        d.etat = 'enfui'; d.posture = 'enfui hors de la carte'; d.secteur = null; d.x = null; d.y = null; d.lieu = 'hors de la carte';
        delete d.libre; delete d.en_marche; delete d.point_pose;
      } else if (total <= 4) {
        cible = troupes.filter((q) => dist(q, d) <= R.attaque_m).sort((a, b) => dist(a, d) - dist(b, d))[0] || null;
        fait.issue = cible ? `fond sur ${cible.nom} (${cible.camp}, ${Math.round(dist(cible, d))} m)` : `furieux, mais personne à ${R.attaque_m} m : il reste posé`;
      } else if (total <= 6) {
        const dehors = troupes.filter((q) => !secteur(q.secteur)?.dedans && dist(q, d) <= R.chasse_m).sort((a, b) => dist(a, d) - dist(b, d));
        cible = dehors.find((q) => fiche(types, q).monte) || dehors[0] || null;
        fait.issue = cible ? `chasse hors des murs : fond sur ${cible.nom} (${cible.camp}${fiche(types, cible).monte ? ', montée' : ''}, ${Math.round(dist(cible, d))} m)` : 'chasse hors des murs, sans proie à sa portée';
      } else if (total <= 9) {
        fait.issue = 'reste posé';
      } else {
        const feuAntre = antre ? Number(verite?.secteurs?.[antre.secteur]?.feu) || 0 : 0;
        if (antre && feuAntre >= 2) {
          const position = secteur(d.secteur)?.nom || d.lieu || d.secteur || 'sa position actuelle';
          fait.issue = `renonce à rentrer à son antre (${antre.nom || antre.secteur}) : feu de niveau ${feuAntre} ; reste libre sur place (${position}) pour cette heure`;
          d.libre = true;
        } else {
          fait.issue = antre ? `rentre à son antre (${antre.nom || antre.secteur}) et s'y laisse enchaîner` : 'rentre à son antre, hors de la carte : à l\'arbitre de le retirer';
          if (antre) { d.secteur = antre.secteur; if (Number.isFinite(antre.x)) { d.x = antre.x; d.y = antre.y; } }
          d.posture = antre ? 'à la chaîne, dans son antre' : 'rentré à son antre';
          delete d.libre; delete d.en_marche;
        }
      }
      faits.push(fait);
      if (cible) {
        ajout.push({ siege: null, depart: h * 60, sans_feuille: true, consigne: 'dragon-libre',
          o: { unite: { id: d.id, nom: d.nom }, verbe: { id: 'bruler-point', libelle: `Dragon libre : ${fait.issue}` }, lieu: { secteur: { id: cible.secteur, nom: secteur(cible.secteur)?.nom || cible.secteur } },
            cible: { genre: 'force', id: cible.id }, quand: 'immédiatement', dragon_libre: true } });
      }
      if (des[0] + des[1] >= 11 || (total <= 6 && cible)) break;      // il a fui ou agi : la séquence autonome s'arrête pour ce tour
      if (total >= 10 && !(antre && (Number(verite?.secteurs?.[antre.secteur]?.feu) || 0) >= 2)) break;
    }
  }
  return { ordres: garder, ajout, faits };
}

// ------------------------------------------------------------------ en ligne de commande
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const racine = process.env.WARGAME_RACINE || ICI, f = path.join(racine, 'etat', 'verite.json');
  const v = JSON.parse(fs.readFileSync(f, 'utf8')), types = JSON.parse(fs.readFileSync(path.join(racine, 'donnees', 'types-pions.json'), 'utf8'));
  const carte = JSON.parse(fs.readFileSync(path.join(racine, 'donnees', 'secteurs.json'), 'utf8'));
  const [cmd, id] = process.argv.slice(2), d = id ? v.pions.find((p) => p.id === id) : null;
  if (!cmd) {
    const L = v.pions.filter((p) => estLibre(p, types));
    console.log(L.length ? L.map((p) => `${p.nom} (${p.camp}) est LIBRE — antre : ${antreDe(p, carte)?.nom || antreDe(p, carte)?.secteur || 'hors de la carte'}`).join('\n') : 'Aucun dragon libre.');
  } else if ((cmd === 'lacher' || cmd === 'enchainer') && d) {
    if (cmd === 'lacher') d.libre = true;
    else { delete d.libre; d.posture = 'à la chaîne, dans son antre'; }
    fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n');
    console.log(`${d.nom} : ${cmd === 'lacher' ? 'LIBRE' : 'à la chaîne'}.`);
  } else { console.error('usage : node outils/dragon-libre.mjs [lacher|enchainer <id>]'); process.exit(1); }
}
