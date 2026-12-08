// Les règles de la sélection et du placement, partagées par la page (page/selection.js) et par le serveur
// (outils/selection-serveur.mjs) : même catalogue, mêmes prix, mêmes refus des deux côtés.
// Module ES sans dépendance, comme page/geo.js.
import { dansPolygone, dansContour } from './geo.js';
import { SUJETS } from './reconnaissance-regles.js';

export const FAMILLES = [
  { id: 'troupes', nom: 'Troupes' },
  { id: 'engins', nom: 'Engins' },
  { id: 'soutiens', nom: 'Soutiens' },
  { id: 'bateaux', nom: 'Bateaux' },
  { id: 'dragons', nom: 'Dragons' },
  { id: 'reco', nom: 'Reconnaissance' },
  { id: 'atouts', nom: 'Atouts' },
];
// famille de donnees/types-pions.json → onglet de la page
const ONGLET = { troupes: 'troupes', defenses: 'engins', engins: 'engins', soutiens: 'soutiens', navires: 'bateaux' };
const UNITES = { nef: 'nefs', engin: 'engins', charge: 'charges', niveau: 'niveaux' };

// Le catalogue d'un camp, à plat : une entrée par chose qu'on peut acheter.
//   mode  : 'pion' (se pose sur la carte) · 'attache' (se pose sur une troupe) · 'sans-pion' (s'achète, ne se pose pas)
//   sol   : 'terre' · 'eau' · 'tout' (dragon) · null
//   unite : null, ou { nom, pluriel, min, max, defaut } quand le prix se compte à la nef, à l'engin, à la charge, au niveau
export function catalogueDuCamp(types, catalogue, index, camp) {
  const dessin = new Map();
  for (const p of index.pions) if (p.camp === camp) { if (p.type && !dessin.has(p.type)) dessin.set(p.type, p.fichier); dessin.set(p.id, p.fichier); }
  const entrees = [];
  for (const [fam, liste] of Object.entries(types)) {
    if (!ONGLET[fam]) continue;
    for (const [id, t] of Object.entries(liste)) {
      if (id === '_' || !t.camps?.includes(camp)) continue;
      const onglet = t.reco ? 'reco' : ONGLET[fam];      // les pièces de reconnaissance ont leur onglet
      const clePrix = Object.keys(t).find((k) => k.startsWith('prix_par_'));
      const u = clePrix ? clePrix.slice(9) : null;
      const unite = u ? { nom: u, pluriel: UNITES[u] || u + 's', min: t[`${UNITES[u]}_min`] ?? 1, max: t[`${UNITES[u]}_max`] ?? 99, defaut: t[`${UNITES[u]}_type`] ?? 1 } : null;
      const bateau = fam === 'navires';
      entrees.push({
        ref: id, famille: onglet, nom: t.nom, dessin: dessin.get(id) || dessin.get(`${camp}:${id}`) || null,
        mode: t.sans_pion ? 'sans-pion' : t.attache ? 'attache' : 'pion',
        sol: t.sans_pion || t.attache ? null : t.reco ? 'tout' : bateau ? 'eau' : 'terre',
        // reconnaissance : eclaireur · piquet (se posent) · espion · chasseur (prennent un sujet). `partout` : se pose hors de sa zone.
        reco: t.reco || null, partout: !!t.partout, gratuits: t.gratuits || 0, exemplaires_max: t.exemplaires_max ?? null, monte: !!t.monte,
        unite, prix_unitaire: clePrix ? t[clePrix] : t.prix, unique: !!t.unique,
        effectif: fam === 'troupes' ? t.effectif_type : t.effectif_type ?? null,
        servants_par_engin: t.servants_par_engin ?? null,
        nefs: bateau && !unite ? t.nefs_type ?? 1 : null,
        hommes_par_nef: bateau ? (t.sans_passagers ? 0 : t.capacite_hommes_par_nef ?? 0) : null,
        porte_lourd: !!t.porte_lourd, lourd: !!(t.lourd || t.monte), discret: !!t.discret,
        qualite: t.qualite ?? null, moral: t.moral ?? null, rupture_pct: t.rupture_pct ?? null, melee: t.melee ?? null,
        tir: t.tir ?? null, protection: t.protection ?? null, vitesse_kmh: t.vitesse_kmh ?? null, structure: t.structure ?? null,
        capacite: t.capacite || '', aptitudes: t.aptitudes || [], faiblesses: t.faiblesses || [],
      });
    }
  }
  for (const d of catalogue.dragons?.[camp] || []) {
    entrees.push({
      ref: `dragon:${d.id}`, famille: 'dragons', nom: d.nom, dessin: dessin.get(`dragon:${d.id}`) || `dragons/${d.id}.svg`,
      mode: 'pion', sol: 'tout', unite: null, prix_unitaire: d.prix, unique: true, taille: d.taille, cavalier: d.cavalier || '',
      obligatoire: !!d.obligatoire, depart: d.depart || null, joueur: d.joueur || null,
      capacite: `Dragon de taille ${d.taille}${d.cavalier ? ', monté par ' + d.cavalier : ''}. Une action lourde par tour d'assaut.`,
      aptitudes: types.dragons?.dragon?.actions || [], faiblesses: types.dragons?.dragon?.regles || [],
    });
  }
  return entrees;
}

export const quantiteDe = (e, q) => (e.unite ? Math.max(e.unite.min, Math.min(e.unite.max, Math.round(Number(q) || e.unite.defaut))) : 1);
export const prixDe = (e, q) => e.prix_unitaire * quantiteDe(e, q);
export const texteprix = (p) => `${String(Math.round(p * 10) / 10).replace('.', ',')} pt${p >= 2 ? 's' : ''}`;
// Le prix de chaque unité DANS une composition : les `gratuits` premiers exemplaires d'une entrée ne coûtent rien. → Map id → prix
export function prixDesUnites(unites, entrees) {
  const vus = new Map(), prix = new Map();
  for (const u of unites) {
    const e = entrees.get(u.ref);
    if (!e) { prix.set(u.id, 0); continue; }
    const n = (vus.get(u.ref) || 0) + 1;
    vus.set(u.ref, n);
    prix.set(u.id, n <= (e.gratuits || 0) ? 0 : prixDe(e, u.quantite));
  }
  return prix;
}
export const coutDe = (unites, entrees) => [...prixDesUnites(unites, entrees).values()].reduce((s, p) => s + p, 0);
// Ce qu'un exemplaire de plus coûterait.
export const prixDuSuivant = (e, q, unites) => (unites.filter((u) => u.ref === e.ref).length < (e.gratuits || 0) ? 0 : prixDe(e, q));

// Ce qu'une unité pèse à bord, et ce qu'une nef emporte.
export const hommesDe = (e, q) => (e.effectif != null ? e.effectif : e.servants_par_engin ? e.servants_par_engin * quantiteDe(e, q) : 0);
export const placesDe = (e, q) => (e.hommes_par_nef || 0) * (e.unite ? quantiteDe(e, q) : e.nefs || 1);
export const detailDe = (e, q) => {
  if (e.famille === 'dragons') return `taille ${e.taille}`;
  if (e.unite) { const n = quantiteDe(e, q); return `${n} ${n > 1 ? e.unite.pluriel : e.unite.nom}`; }
  if (e.famille === 'bateaux') return e.nefs > 1 ? `${e.nefs} nefs` : '1 nef';
  return e.effectif ? `${e.effectif} hommes` : '';
};

export const surEau = (zones, x, y) => zones.eau.some((p) => dansPolygone(x, y, p));
export const dansZone = (zones, x, y) => dansContour(x, y, zones.zone.contour);

// Peut-on poser cette entrée ici ? null si oui, sinon la raison du refus, en clair.
export function refusDePose(e, x, y, zones) {
  if (e.mode !== 'pion') return e.mode === 'attache' ? 'Se pose sur une troupe, pas sur le terrain.' : 'Ne se pose pas sur la carte.';
  const b = zones.emprise;
  if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return 'Hors de la carte de jeu.';
  if (!e.partout && !dansZone(zones, x, y)) return zones.role === 'defenseur' ? `Hors de votre zone : la ville et ${zones.bande_m} m autour des murs.` : `Trop près des murs : votre zone commence à ${zones.attaquant_m ?? zones.bande_m} m de l'enceinte.`;
  const eau = surEau(zones, x, y);
  if (e.famille === 'dragons' && eau) return 'Un dragon ne se pose pas sur l’eau : posez-le sur la terre ferme.';
  if (e.reco) return null;      // éclaireurs et piquets vont à pied comme en barque
  if (e.sol === 'eau' && !eau) return 'Un bateau ne se pose que sur l\'eau.';
  if (e.sol === 'terre' && eau) return 'Une troupe ne se pose que sur la terre ferme (ou à bord d\'une nef).';
  return null;
}

// Peut-on mettre l'unité (entrée e, quantité q) à bord de la nef `nef` ? `unites` : toute la composition ; `saufId` : l'unité qu'on déplace.
export function refusDEmbarquer(e, q, nef, unites, entrees, saufId = null) {
  const en = entrees.get(nef.ref);
  if (!en || en.famille !== 'bateaux') return 'Ce n\'est pas une nef.';
  if (e.mode !== 'pion' || e.sol !== 'terre') return 'Seules les troupes et les engins embarquent.';
  if (!en.hommes_par_nef) return `${en.nom} : n'embarque personne.`;
  if (e.lourd && !en.porte_lourd) return 'Chevaux et engins n\'embarquent que sur des cogues.';
  const places = placesDe(en, nef.quantite);
  const pris = unites.filter((u) => u.a_bord_de === nef.id && u.id !== saufId).reduce((s, u) => s + hommesDe(entrees.get(u.ref), u.quantite), 0);
  const besoin = hommesDe(e, q);
  if (pris + besoin > places) return `Plus de place à bord : ${places - pris} places libres sur ${places}, il en faut ${besoin}.`;
  return null;
}

// Peut-on attacher l'entrée e (capitaine, échelles, bélier, mantelets) à l'unité `cible` ?
export function refusDAttacher(e, cible, unites, entrees, saufId = null) {
  if (e.mode !== 'attache') return 'Ne s\'attache pas à une troupe.';
  const ec = entrees.get(cible.ref);
  if (!ec || ec.famille !== 'troupes') return 'Se pose sur une troupe.';
  if (unites.some((u) => u.attache_a === cible.id && u.ref === e.ref && u.id !== saufId)) return `Cette troupe a déjà : ${e.nom}.`;
  return null;
}

// La composition entière, telle que le serveur l'accepte ou la refuse. → { cout, erreurs: [texte] }
export function verifier(unites, { entrees, zones, budget }) {
  const erreurs = [], parId = new Map(), vus = new Map();
  for (const u of unites) {
    if (!u.id || parId.has(u.id)) { erreurs.push(`Identifiant manquant ou doublé : ${u.id}`); continue; }
    parId.set(u.id, u);
  }
  for (const u of unites) {
    const e = entrees.get(u.ref);
    if (!e) { erreurs.push(`${u.ref} : ce camp ne peut pas l'acheter.`); continue; }
    vus.set(u.ref, (vus.get(u.ref) || 0) + 1);
    if (e.unite && u.quantite !== quantiteDe(e, u.quantite)) erreurs.push(`${e.nom} : entre ${e.unite.min} et ${e.unite.max} ${e.unite.pluriel}.`);
    if (e.reco === 'espion' || e.reco === 'chasseur') { if (!SUJETS.some((x) => x.id === u.sujet)) erreurs.push(`${e.nom} : il lui faut un sujet.`); }
    if (e.mode === 'sans-pion') continue;
    if (e.reco && (u.a_bord_de || u.attache_a)) { erreurs.push(`${e.nom} : se pose sur la carte.`); continue; }
    if (e.mode === 'attache') {
      const c = parId.get(u.attache_a);
      const r = c ? refusDAttacher(e, c, unites, entrees, u.id) : 'Doit être posé sur une troupe.';
      if (r) erreurs.push(`${e.nom} : ${r}`);
      continue;
    }
    if (u.a_bord_de) {
      const nef = parId.get(u.a_bord_de);
      const r = nef ? refusDEmbarquer(e, u.quantite, nef, unites, entrees, u.id) : 'La nef n\'existe pas.';
      if (r) erreurs.push(`${e.nom} : ${r}`);
      continue;
    }
    if (!Number.isFinite(u.x) || !Number.isFinite(u.y)) { erreurs.push(`${e.nom} : pas encore posé.`); continue; }
    const r = refusDePose(e, u.x, u.y, zones);
    if (r) erreurs.push(`${e.nom} : ${r}`);
  }
  for (const [ref, n] of vus) if (n > 1 && entrees.get(ref).unique) erreurs.push(`${entrees.get(ref).nom} : un seul.`);
  for (const [ref, n] of vus) { const e = entrees.get(ref); if (e.exemplaires_max && n > e.exemplaires_max) erreurs.push(`${e.nom} : ${e.exemplaires_max} au plus.`); }
  for (const e of entrees.values()) if (e.obligatoire && !vus.has(e.ref)) erreurs.push(`${e.nom} doit être de la partie.`);
  const cout = coutDe(unites, entrees);
  if (cout > budget + 1e-9) erreurs.push(`Budget dépassé : ${texteprix(cout)} pour ${budget}.`);
  return { cout, erreurs };
}
