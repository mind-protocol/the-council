// LES ROUTES D'UNE FEUILLE. À la remise d'une feuille, on trace pour chaque troupe la route que l'horloge lui ferait
// prendre (même fonction : outils/horloge.mjs, trajet) et on prévient le joueur quand elle bute sur une porte fermée
// ou qu'il n'y a pas de chemin à pied. Rien n'est refusé : l'avertissement va dans `avertissements` de la feuille,
// que le joueur relit au tour suivant. Sans lui, un plan peut reposer plusieurs tours sur un point qui ne communique
// pas, et seul l'arbitre le découvre en refaisant la route à la main.
//
//   avertir(racine, feuille, { verite, carte, types })  → [ phrases ]   (jamais d'exception : au pire, une liste vide)
//
// Ne sont pas regardés : les ordres dont le but EST la porte (l'assaillir, la saper, ou une lettre qui le dit), les tirs, ce qui est à bord, les
// navires et les dragons, et une porte que le camp de la troupe tient lui-même de l'intérieur (il l'ouvre).
import { trajet, porteFermee } from './horloge.mjs';
import { TIR, RETIENT_TIR, ASSAUT, familleDe, ficheDe, plat } from './horloge-rencontres.mjs';

const VERS_LA_PORTE = new Set(['assaillir-porte', 'saper', 'bombarder']);
const PORTE_A_VUE_M = 300;      // comme outils/vues.mjs : une porte se voit du quartier qui la touche, ou à 300 m
const CONTRE_LA_PORTE = /belier|battre|enfonc|forcer|sape|breche|escalad|echelle|assaill|assaut|prendre la porte|emporter/;
const km = (m) => (m >= 950 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(m / 50) * 50} m`);

export function avertir(racine, feuille, { verite, carte, types }) {
  const dits = new Map();      // une phrase par (porte ou impasse, destination) : les troupes d'une même bataille sont regroupées
  try {
    const parId = Object.fromEntries((verite.pions || []).map((p) => [p.id, p]));
    const nomSecteur = (id) => carte.secteurs?.find?.((s) => s.id === id)?.nom || id;
    // la même carte sans les portes fermées que ce camp ne peut pas ouvrir : y a-t-il un autre chemin ?
    const ouvreLuiMeme = (cle, camp) => { const x = verite.portes?.[cle]; return !!x && !x.muree && verite.secteurs?.[x.dedans]?.tenu_par === camp; };
    // LE BROUILLARD. L'état d'une porte n'est dit que si le camp la TIENT (le quartier du dedans est à lui) ou la VOIT (une
    // de ses troupes dans un des deux quartiers qu'elle relie, ou à 300 m). Pour une porte qu'il ne voit pas, la phrase est
    // la même qu'elle soit ouverte ou fermée : l'avertissement ne peut rien apprendre que la vue ne dise.
    const porteDuLien = (l) => (l?.par === 'porte' ? Object.entries(verite.portes || {}).find(([, x]) => [x.dedans, x.dehors].includes(l.de) && [x.dedans, x.dehors].includes(l.vers))?.[0] || null : null);
    const connue = (cle, camp) => {
      const P = verite.portes?.[cle]; if (!P) return false;
      if (verite.secteurs?.[P.dedans]?.tenu_par === camp) return true;
      const K = (carte.portes || []).find((x) => x.nom === cle);
      return (verite.pions || []).some((q) => q.camp === camp && q.secteur && !q.a_bord_de && !/d[ée]truit|abattu|mort|rendu/i.test(String(q.etat || '')) && (q.effectif == null || q.effectif > 0)
        && ([P.dedans, P.dehors].includes(q.secteur) || (K && Number.isFinite(K.x) && Number.isFinite(q.x) && Math.hypot(q.x - K.x, q.y - K.y) <= PORTE_A_VUE_M)));
    };
    // L'ORDRE VISE LA PORTE ELLE-MÊME : un assaut, ou un ordre (une lettre) dont les mots la nomment ou parlent de la battre,
    // de la saper, de l'escalader. « La route vers la porte bute sur la porte » n'apprend rien à qui ordonne de la forcer.
    const viseLaPorte = (o, cle, dest, camp) => {
      const P = verite.portes?.[cle]; if (!P) return false;
      const mots = plat([o.verbe?.libelle, o.but, o.condition, o.quand, o.roles, o.lieu?.texte, o.message?.mission, o.message?.texte, o.suite?.verbe, typeof o.message === 'string' ? o.message : ''].filter((x) => typeof x === 'string').join(' '));
      const touche = [P.dedans, P.dehors].includes(dest);
      if (verite.secteurs?.[P.dedans]?.tenu_par === camp) return false;      // celui qui tient la porte ne la force pas : pour lui, une porte qui arrête est un vrai avertissement
      return (touche || mots.includes(plat(cle))) && (ASSAUT.has(o.verbe?.id) || CONTRE_LA_PORTE.test(mots));
    };
    for (const o of feuille.ordres || []) {
      const dest = typeof o.lieu?.secteur === 'object' ? o.lieu?.secteur?.id : o.lieu?.secteur, verbe = o.verbe?.id;
      if (!dest || VERS_LA_PORTE.has(verbe) || TIR.has(verbe) || RETIENT_TIR.has(verbe)) continue;
      const ids = o.bataille?.membres?.length ? o.bataille.membres.map((m) => m.id) : [o.unite?.id];
      for (const id of ids) {
        const p = parId[id];
        if (!p || !p.secteur || p.a_bord_de || p.secteur === dest) continue;
        const fam = familleDe(types, p.type);
        if (['dragons', 'navires', 'personnes'].includes(fam) || p.taille !== undefined || p.nefs) continue;
        const f = ficheDe(types, p) || {};
        const t = trajet(verite, carte, p, f, p.secteur, dest);
        const ou = o.lieu.texte || o.lieu.secteur?.nom || nomSecteur(dest);
        if (t === null) { noter(dits, `impasse|${dest}`, p.nom, () => `il n'y a aucun chemin à pied de là où elle est jusqu'à ${ou} : il faut un autre moyen (un navire, une porte à ouvrir), ou un autre but`); continue; }
        // la première porte du chemin qui arrête la troupe, ou dont le camp ne sait rien
        let butee = null, inconnue = null;
        for (const e of t) {
          const c = porteDuLien(e.lien); if (!c) continue;
          if (!connue(c, p.camp)) { inconnue = c; break; }
          if (porteFermee(verite, e.lien) && !ouvreLuiMeme(c, p.camp)) { butee = e; break; }
        }
        if (inconnue) {
          if (!viseLaPorte(o, inconnue, dest, p.camp)) noter(dits, `?${inconnue}|${dest}`, p.nom, () => `la route vers ${ou} passe par ${inconnue}, qu'aucune de tes troupes ne voit d'ici : tu ne sais pas si elle est ouverte. Fermée, elle arrêtera la troupe devant elle`);
          continue;
        }
        if (!butee) continue;
        const cle = porteFermee(verite, butee.lien), nomPorte = verite.portes[cle].nom || cle;
        if (viseLaPorte(o, cle, dest, p.camp)) continue;
        noter(dits, `${cle}|${dest}`, p.nom, () => {
          // le détour ne passe que par ce que le camp sait ouvert : une porte qu'il ne voit pas compte comme fermée
          const sans = { ...carte, liens: carte.liens.filter((l) => { const c = porteDuLien(l); return !c || ouvreLuiMeme(c, p.camp) || (connue(c, p.camp) && !porteFermee(verite, l)); }) };
          const detour = trajet(verite, sans, p, f, p.secteur, dest);
          const direct = t.reduce((s, e) => s + (e.lien.distance_m || 0), 0);
          if (detour === null) return `la route vers ${ou} bute sur ${nomPorte}, fermée, et il n'y a pas d'autre chemin à pied : la troupe s'arrêtera devant la porte tant qu'elle ne sera ni ouverte ni forcée`;
          const long = detour.reduce((s, e) => s + (e.lien.distance_m || 0), 0), min = Math.round(detour.at(-1)?.minute || 0);
          return `la route vers ${ou} bute sur ${nomPorte}, fermée : la troupe s'arrêtera devant. Le chemin ouvert fait ${km(long)} (${min >= 90 ? `${(min / 60).toFixed(1).replace('.', ',')} h` : `${min} min`} de marche) au lieu de ${km(direct)} : donne-lui un point de passage de ce côté, ou fais ouvrir la porte`;
        });
      }
    }
  } catch { /* une feuille ne se perd pas pour un avertissement */ }
  return [...dits.values()].map((d) => `Route — ${d.noms.slice(0, 3).join(', ')}${d.noms.length > 3 ? ` et ${d.noms.length - 3} autre(s)` : ''} : ${d.phrase}.`).slice(0, 6);
}
function noter(dits, cle, nom, phrase) {
  const d = dits.get(cle);
  if (d) { if (!d.noms.includes(nom)) d.noms.push(nom); return; }
  dits.set(cle, { noms: [nom], phrase: phrase() });
}
