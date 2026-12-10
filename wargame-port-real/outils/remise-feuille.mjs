// LES ORDRES SANS EFFET, DITS À LA REMISE. Un ordre que le moteur refusera à coup sûr (une personne pas encore prête à
// fuir, une troupe en déroute, une action de dragon sans cible) coûtait un tour entier à qui l'avait donné : il ne
// l'apprenait qu'au tour suivant, et souvent recommençait. La table le dit à la remise de la feuille (serveur.mjs,
// avantRemise) : à une IA dans le même tour, à un humain dans les avertissements de sa feuille.
//
//   impossibles(feuille, { forces, verite, types, tour })  → [ phrases ]   (jamais d'exception : au pire, une liste vide)
//
// Rien ici ne s'appuie sur ce que le camp ignore : l'état d'une troupe est lu dans `forces` (ce que SON camp en sait, sa
// vue), jamais dans la vérité ; la vérité ne sert qu'aux préparatifs de fuite, que la vue du camp donne déjà.
import { tourPret } from './alarme.mjs';
import { familleDe } from './horloge-rencontres.mjs';

const SOURDE = /d[ée]route|rendu/i, PERDUE = /abattu|d[ée]truit|mort/i;
const VEUT_UNE_CIBLE = new Set(['supprimer-defense']);

const DRAGON_BAS = new Set(['intimider', 'supprimer-defense', 'bruler-point', 'dechainer']);
const TOUT_DE_SUITE = /^\s*(|imm[ée]diat\w*|tout de suite|maintenant|d[èe]s (le d[ée]but|maintenant)|au d[ée]but du tour|sans (attendre|d[ée]lai))\s*\.?\s*$/i;
// `batailles` : les batailles du camp de la feuille (etat/batailles.json → son camp), pour les rattachements.
export function impossibles(feuille, { forces = [], verite = null, types = null, tour = null, batailles = null } = {}) {
  const dits = [];
  const dire = (x) => { if (!dits.includes(x)) dits.push(x); };
  try {
    const su = Object.fromEntries((forces || []).map((f) => [f.id, f])), vrai = Object.fromEntries((verite?.pions || []).map((p) => [p.id, p]));
    for (const o of feuille?.ordres || []) {
      // RATTACHER LE PION QUI PORTE UN CHEF : outils/batailles.mjs le refusera quand l'arbitre l'appliquera (« porte le chef de… »),
      // et le souverain ne l'apprenait jamais : son carnet disait la troupe rattachée deux tours après.
      if (o?.reorganisation && o.reorganisation.action !== 'detacher' && Array.isArray(batailles)) {
        const idT = o.reorganisation.troupe?.id ?? o.reorganisation.troupe, d = batailles.find((b) => b?.chef?.pion === idT), vers = o.bataille?.id ?? o.bataille;
        if (d && d.id !== vers) dire(`${o.reorganisation.troupe?.nom || su[idT]?.nom || idT} porte le chef de « ${d.nom} » (${d.chef.nom || 'son chef'}) : elle ne peut pas quitter sa bataille, le rattachement sera REFUSÉ et rien ne changera. Rattache une autre troupe de « ${d.nom} », ou donne l'ordre à toute la bataille « ${d.nom} »`);
      }
      if (!o || o.reorganisation || o.message) continue;
      const verbe = o.verbe?.id, libre = !!o.verbe?.libre, lib = o.verbe?.libelle || verbe || '?';
      const ids = o.bataille?.membres?.length ? o.bataille.membres.map((m) => m.id) : [o.unite?.id];
      const membres = ids.map((id) => su[id]).filter(Boolean);
      const horsJeu = (f) => PERDUE.test(String(f.etat || '')) || (f.effectif !== undefined && Number(f.effectif) <= 0 && f.taille === undefined);
      const sourde = (f) => !horsJeu(f) && SOURDE.test(String(f.etat || ''));
      if (o.bataille && membres.length && membres.every((f) => horsJeu(f) || sourde(f))) dire(`toute la bataille « ${o.bataille.nom || o.bataille.id} » est en déroute ou hors de combat : son ordre « ${lib} » ne sera pas exécuté`);
      else if (!o.bataille) for (const f of membres) {
        if (horsJeu(f)) dire(`${f.nom} est hors de combat : l'ordre « ${lib} » ne sera pas exécuté`);
        else if (sourde(f)) dire(`${f.nom} est ${f.etat} : elle n'obéit à aucun ordre tant qu'elle n'est pas ralliée, « ${lib} » ne sera pas exécuté`);
      }
      if (libre) continue;
      for (const id of ids) {
        const p = vrai[id], f = su[id];
        if (!p || !f) continue;
        if (verbe === 'fuir' && types && familleDe(types, p.type) === 'personnes' && Number.isFinite(tour)) {
          const tp = Math.min(p.pret_au_tour ?? Infinity, tourPret(verite, p, tour));
          if (tp > tour) dire(`${f.nom} ne sera prêt à fuir qu'au tour ${tp} (ses préparatifs) : l'ordre de fuir sera refusé ce tour, et l'ordre est perdu`);
        }
        // UN DRAGON QUI ATTEND SON MOMENT : l'horloge ne joue pas seule une passe conditionnelle, c'est l'arbitre qui dira si le
        // moment est venu — et trois « intimider » de suite sont restés sans effet ainsi.
        if (DRAGON_BAS.has(verbe) && f.taille !== undefined && (!TOUT_DE_SUITE.test(String(o.quand || '')) || String(o.condition || '').trim())) dire(`${f.nom} : « ${lib} » ATTEND un moment (« ${String(o.quand || o.condition || '').replace(/\s+/g, ' ').slice(0, 70)} »). L'horloge ne joue pas seule la passe d'un dragon qui attend : elle n'aura lieu que si l'arbitre juge le moment venu, et son effet (têtes baissées au rempart, colère du quartier) peut ne jamais exister. Si tu la veux à coup sûr ce tour, écris « quand » : « immédiatement » et vide « condition »`);
        if (VEUT_UNE_CIBLE.has(verbe) && !o.cible?.id && f.taille !== undefined) dire(`${f.nom} : « ${lib} » demande une cible nommée (une batterie, une troupe du rempart) ; sans cible, rien n'est calculé`);
      }
    }
  } catch { /* une feuille ne se perd pas pour un avertissement */ }
  return dits.slice(0, 6).map((x) => `Sans effet — ${x}.`);
}
