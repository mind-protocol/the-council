// LA TROUPE TOURNÉE (livret, chapitre 10 : « Tournée, encerclée »).
//
// Une troupe est TOURNÉE quand l'ennemi est à son contact (dans son quartier, ou il l'attaque d'un quartier voisin) et que
// toutes ses issues par terre sont tenues : chaque quartier voisin, hors de l'eau, a une troupe ennemie debout, et aucune
// troupe amie en ordre pour tenir le passage ouvert. Ce n'est pas un état qu'on pose : il se calcule sur la position, et
// tombe de lui-même dès qu'une issue se libère (un secours qui chasse l'ennemi d'un quartier voisin suffit).
//
// Ce que cela fait :
//   - attaquée, elle combat comme prise de face et de flanc : l'assaillant a +2 (le « flanc » du chapitre 7), et elle teste
//     son moral une fois par tour de combat ; raté, elle se rend (la garde jurée, jamais : elle meurt sur place) ;
//   - pour partir (décrocher, ou chassée de son quartier), elle doit PERCER : 2d6, +1 de nuit, +1 si une troupe amie en
//     ordre est à 200 m, −1 si elle est ébranlée ; 7 ou plus, elle passe en perdant 10 % ; sinon elle reste, encerclée.
//
// Utilisé par l'horloge (outils/horloge.mjs, outils/horloge-resout.mjs), par l'arbitre (outils/resoudre.mjs repli) et par
// les vues (outils/vues.mjs : la troupe sait qu'elle est tournée, et par où l'ennemi tient).
import { familleDe } from './horloge-rencontres.mjs';

export const PERCEE = { seuil: 7, perte_pct: 10, ami_m: 200 };
const HORS = ['en déroute', 'rendu', 'détruite', 'détruit', 'abattu', 'hors jeu', 'pris'];
const debout = (p) => !!p && p.effectif > 0 && !HORS.includes(p.etat) && !p.a_bord_de;
const enOrdre = (p) => debout(p) && !/[ée]branl/i.test(p.etat || '');
const troupe = (types, p) => familleDe(types, p.type) === 'troupes';
export const jamaisRendue = (p) => p?.type === 'garde-juree';

function voisinsParTerre(carte, sid) {
  const eau = new Set((carte.secteurs || []).filter((s) => s.nature === 'eau').map((s) => s.id)), v = [];
  for (const l of carte.liens || []) {
    if (l.par === 'eau') continue;
    const autre = l.de === sid ? l.vers : l.vers === sid ? l.de : null;
    if (autre && !eau.has(autre) && !v.includes(autre)) v.push(autre);
  }
  return v;
}
const ennemisDans = (verite, types, camp, sid) => (verite.pions || []).filter((q) => q.secteur === sid && q.camp && q.camp !== camp && q.camp !== 'peuple' && debout(q) && troupe(types, q));
const amisDans = (verite, types, camp, sid, sauf) => (verite.pions || []).filter((q) => q.id !== sauf && q.secteur === sid && q.camp === camp && enOrdre(q) && troupe(types, q));

/**
 * { tournee, contact, issues, tenues } pour la troupe p, dans le quartier `secteur` (le sien par défaut).
 * attaquePar : le quartier d'où vient un assaut (combat d'un quartier voisin) ; il compte comme tenu.
 */
export function etatDeTournee({ verite, carte, types, p, secteur = null, attaquePar = null }) {
  const s = secteur || p?.secteur, rien = { tournee: false, contact: false, issues: [], tenues: [] };
  if (!s || !debout(p) || !troupe(types, p)) return rien;
  const contact = !!attaquePar || ennemisDans(verite, types, p.camp, s).length > 0;
  const autour = voisinsParTerre(carte, s);
  if (!contact || !autour.length) return { ...rien, contact };
  const issues = [], tenues = [];
  for (const v of autour) {
    const tenu = v === attaquePar || ennemisDans(verite, types, p.camp, v).length > 0;
    if (!tenu || amisDans(verite, types, p.camp, v, p.id).length) issues.push(v); else tenues.push(v);
  }
  return { tournee: issues.length === 0, contact, issues, tenues };
}
export const estTournee = (o) => etatDeTournee(o).tournee;

/** Les modificateurs du jet de percée : [[n, raison], …]. nuit : booléen donné par l'appelant (l'heure du tour). */
export function modsDePercee({ verite, types, p, nuit = false }) {
  const mods = [];
  if (nuit) mods.push([1, 'de nuit']);
  const ami = (verite.pions || []).find((q) => q.id !== p.id && q.camp === p.camp && enOrdre(q) && troupe(types, q)
    && [p.x, p.y, q.x, q.y].every(Number.isFinite) && Math.hypot(p.x - q.x, p.y - q.y) <= PERCEE.ami_m);
  if (ami) mods.push([1, `${ami.nom}, en ordre, à ${PERCEE.ami_m} m`]);
  if (/[ée]branl/i.test(p.etat || '')) mods.push([-1, 'ébranlée']);
  return mods;
}
/** Le jet avec un tirage déterministe (l'horloge) : rng() comme Math.random. */
export function jetDePercee({ verite, types, p, nuit = false, rng }) {
  const d = () => 1 + Math.floor(rng() * 6), des = [d(), d()], mods = modsDePercee({ verite, types, p, nuit });
  const total = des[0] + des[1] + mods.reduce((t, [n]) => t + n, 0);
  return { des, mods, total, passe: total >= PERCEE.seuil };
}
/** Perdre les 10 % de la percée ; rend la perte. */
export function payerLaPercee(p) {
  const perte = Math.min(p.effectif, Math.round((p.effectif * PERCEE.perte_pct) / 100));
  p.effectif -= perte; const m = Math.round(perte / 2); if (m) p.morts = (p.morts || 0) + m;
  return perte;
}
/** Par où elle perce : vers les siens s'ils sont à côté, sinon là où l'ennemi est le moins nombreux (jamais `sauf`, si l'on peut). */
export function ouPercer({ verite, carte, types, p, secteur = null, sauf = null }) {
  const s = secteur || p.secteur, autour = voisinsParTerre(carte, s), choix = autour.filter((v) => v !== sauf);
  const parmi = choix.length ? choix : autour;
  const siens = parmi.find((v) => (verite.pions || []).some((q) => q.id !== p.id && q.secteur === v && q.camp === p.camp && debout(q)));
  if (siens) return siens;
  const poids = (v) => ennemisDans(verite, types, p.camp, v).reduce((t, q) => t + q.effectif, 0);
  return [...parmi].sort((x, y) => poids(x) - poids(y))[0] || null;
}
/** La phrase des modificateurs, pour les journaux. */
export const direMods = (mods) => mods.length ? mods.map(([n, r]) => `${n > 0 ? '+' : ''}${n} ${r}`).join(', ') : 'sans modificateur';
