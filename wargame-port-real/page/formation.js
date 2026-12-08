// Les formations : comment une bataille occupe le terrain autour du point de son ordre.
// Un ordre de bataille = un POINT, une DIRECTION (vers où l'on fait face) et une FORMATION ; ce module rend la place
// de chaque troupe, selon son type et son effectif. Deux troupes ne tombent jamais au même endroit.
// Module pur (ni DOM ni fichiers) : il sert à la table (aperçu en pions fantômes) et au moteur (poser les pions à
// l'arrivée). Les distances sont en mètres, comme la carte de la ville.
//
//   placer({ point: [x, y], face: [dx, dy] | angle en radians, formation, troupes, chemin? })
//     troupes : [{ id, type, effectif?, categorie?, engins? }]     chemin : [[x, y]…] la route suivie, finissant au point
//     → { places: [{ id, x, y, rang, largeur }], emprise: { front, profondeur }, formation, face: [dx, dy] }
//   rangerBatailles([{ id, point, face, formation, troupes }…])
//     → { <id>: résultat de placer }, les batailles qui visent le même endroit étant rangées l'une derrière l'autre
//   faceVers(point, cible)   la direction d'un point vers une cible (une porte, l'ennemi)
//
// Les formations :
//   ligne     l'infanterie de front, les plus lourds au centre ; la cavalerie aux ailes ; les tireurs derrière ;
//             le génie et les troupes légères en soutien
//   colonne   l'une derrière l'autre, le long de la route : la cavalerie en tête, puis l'infanterie, les tireurs,
//             le génie, les levées en queue
//   assaut    le génie et l'infanterie lourde devant ; le reste de l'infanterie en seconde vague ; les tireurs en
//             couverture, plus loin ; la cavalerie en réserve
//   defense   l'infanterie en cercle autour du point ; les tireurs et le génie au centre, la cavalerie avec eux

export const FORMATIONS = {
  ligne: { nom: 'En ligne', court: 'ligne', dit: "l'infanterie de front, les tireurs derrière, la cavalerie aux ailes" },
  colonne: { nom: 'En colonne', court: 'colonne', dit: "l'une derrière l'autre, le long de la route" },
  assaut: { nom: "En assaut", court: 'assaut', dit: 'le génie et les plus lourds devant, les tireurs en couverture' },
  defense: { nom: 'En défense', court: 'défense', dit: 'en cercle autour du point, les tireurs au centre' },
};

// La famille d'une troupe, d'après son type : c'est elle qui décide de sa place.
export function familleDe(t) {
  const s = `${t.type || ''} ${t.categorie || ''}`.toLowerCase();
  if (/cheval|caval|lance|eclaireur|éclaireur/.test(s)) return 'cavalerie';
  if (/archer|arbal|tireur|frond/.test(s)) return 'tir';
  if (/sapeur|genie|génie|belier|bélier|engin|mantelet|echelle|échelle/.test(s)) return 'genie';
  if (/coupe-jarret|levee|levée|milice|manteaux|guet/.test(s)) return /levee|levée|milice/.test(s) ? 'levee' : 'leger';
  return 'lourd';
}
const LOURDEUR = { lourd: 3, levee: 2, leger: 1, genie: 1, tir: 0, cavalerie: 0 };

// Le front d'une troupe : un homme par mètre sur quatre rangs, entre 40 et 200 m. La cavalerie prend plus de place.
export function largeurDe(t) {
  const n = Number(t.effectif) || 100, cav = familleDe(t) === 'cavalerie';
  return Math.round(Math.min(200, Math.max(40, n / (cav ? 2.5 : 4))));
}
const PROFONDEUR = 40, ECART = 15, ENTRE_RANGS = 70;

const norme = (v) => { const d = Math.hypot(v[0], v[1]) || 1; return [v[0] / d, v[1] / d]; };
const vecteur = (face) => (Array.isArray(face) ? norme(face) : [Math.cos(face ?? -Math.PI / 2), Math.sin(face ?? -Math.PI / 2)]);
export const faceVers = (point, cible) => norme([cible[0] - point[0], cible[1] - point[1]]);

// Une rangée centrée : les troupes côte à côte, le milieu de la rangée sur l'axe. Rend [{ t, lateral }].
function rangee(troupes) {
  const total = troupes.reduce((n, t) => n + largeurDe(t), 0) + ECART * Math.max(0, troupes.length - 1);
  let x = -total / 2;
  return { total, places: troupes.map((t) => { const l = largeurDe(t), p = { t, lateral: x + l / 2, largeur: l }; x += l + ECART; return p; }) };
}
// les plus lourds au centre : on alterne à gauche et à droite en partant du plus lourd
function centrer(troupes) {
  const tri = [...troupes].sort((a, b) => (LOURDEUR[familleDe(b)] - LOURDEUR[familleDe(a)]) || ((b.effectif || 0) - (a.effectif || 0)));
  const out = [];
  tri.forEach((t, i) => (i % 2 ? out.unshift(t) : out.push(t)));
  return out;
}

export function placer({ point, face, formation = 'ligne', troupes = [], chemin = null }) {
  const f = vecteur(face), g = [-f[1], f[0]];      // f : vers l'avant ; g : vers la droite de la bataille
  const monde = (lateral, recul) => [Math.round(point[0] + g[0] * lateral - f[0] * recul), Math.round(point[1] + g[1] * lateral - f[1] * recul)];
  const par = (fam) => troupes.filter((t) => fam.includes(familleDe(t)));
  const places = [];
  let front = 0, profondeur = PROFONDEUR;
  const poserRangs = (rangs) => {
    let recul = 0;
    for (const [nomRang, liste, pas = ENTRE_RANGS] of rangs.filter((r) => r[1].length)) {
      const r = rangee(liste);
      for (const p of r.places) { const [x, y] = monde(p.lateral, recul); places.push({ id: p.t.id, x, y, rang: nomRang, largeur: p.largeur }); }
      front = Math.max(front, r.total); profondeur = recul + PROFONDEUR; recul += pas;
    }
  };
  if (formation === 'colonne') {
    const ordre = [...par(['cavalerie']), ...par(['leger']), ...centrer(par(['lourd'])), ...par(['tir']), ...par(['genie']), ...par(['levee'])];
    // le long du chemin suivi s'il est donné (on remonte de la tête vers la queue), sinon droit derrière le point
    const dos = chemin && chemin.length > 1 ? [...chemin].reverse() : null;
    const surLeChemin = (d) => {
      if (!dos) return monde(0, d);
      let reste = d;
      for (let i = 0; i < dos.length - 1; i++) {
        const a = dos[i], b = dos[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (reste <= l || i === dos.length - 2) { const u = l ? Math.min(reste, l + reste) / l : 0; return [Math.round(a[0] + (b[0] - a[0]) * u), Math.round(a[1] + (b[1] - a[1]) * u)]; }
        reste -= l;
      }
      return dos.at(-1).map(Math.round);
    };
    let d = 0;
    for (const t of ordre) {
      const longueur = Math.round(Math.min(160, Math.max(50, (Number(t.effectif) || 100) / 4)));
      const [x, y] = surLeChemin(d + longueur / 2);
      places.push({ id: t.id, x, y, rang: places.length ? 'colonne' : 'tête', largeur: 30 });
      d += longueur + ECART;
    }
    front = 30; profondeur = d;
  } else if (formation === 'defense') {
    const cercle = centrer([...par(['lourd']), ...par(['levee']), ...par(['leger'])]), dedans = [...par(['tir']), ...par(['genie']), ...par(['cavalerie'])];
    const tour = cercle.reduce((n, t) => n + largeurDe(t) + ECART, 0);
    const rayon = Math.max(cercle.length > 1 ? tour / (2 * Math.PI) : 0, dedans.length ? 90 : 0, cercle.length > 2 ? 60 : 0);
    let a = -(cercle.length ? (largeurDe(cercle[0]) + ECART) / 2 / (rayon || 1) : 0);
    for (const t of cercle) {
      const pas = (largeurDe(t) + ECART) / (rayon || 1), mil = a + pas / 2;      // angle 0 = droit devant
      const [x, y] = monde(Math.sin(mil) * rayon, -Math.cos(mil) * rayon);
      places.push({ id: t.id, x, y, rang: 'cercle', largeur: largeurDe(t) }); a += pas;
    }
    // au centre : une petite grille serrée
    const cote = Math.ceil(Math.sqrt(dedans.length)), pasG = Math.min(70, dedans.length > 1 ? (rayon * 1.1) / cote : 0);
    dedans.forEach((t, i) => { const [x, y] = monde((i % cote - (cote - 1) / 2) * pasG, (Math.floor(i / cote) - (Math.ceil(dedans.length / cote) - 1) / 2) * pasG); places.push({ id: t.id, x, y, rang: 'centre', largeur: largeurDe(t) }); });
    front = profondeur = Math.round(2 * rayon + PROFONDEUR);
  } else if (formation === 'assaut') {
    const lourds = [...par(['lourd'])].sort((a, b) => (b.effectif || 0) - (a.effectif || 0));
    const tete = lourds.slice(0, Math.max(1, Math.ceil(lourds.length / 2))), vague = lourds.slice(tete.length);
    poserRangs([
      ['tête', centrer([...tete, ...par(['genie'])])],
      ['seconde vague', centrer([...vague, ...par(['leger'])])],
      ['couverture', par(['tir']), 110],
      ['réserve', [...par(['levee']), ...par(['cavalerie'])]],
    ]);
  } else {
    // en ligne : la cavalerie partagée entre les deux ailes
    const cav = par(['cavalerie']), gauche = cav.filter((_, i) => i % 2 === 0), droite = cav.filter((_, i) => i % 2 === 1);
    let devant = [...gauche, ...centrer([...par(['lourd']), ...par(['levee'])]), ...droite];
    let rangs = [['front', devant], ['tir', par(['tir'])], ['soutien', [...par(['genie']), ...par(['leger'])]]];
    if (!par(['lourd', 'levee']).length) rangs = [['front', [...gauche, ...par(['tir']), ...par(['leger']), ...droite]], ['soutien', par(['genie'])]];      // ni lourds ni levées : les autres tiennent le front
    poserRangs(rangs.map(([n, l]) => [n, l.map((t) => t)]));
    for (const p of places) if (p.rang === 'front' && cav.some((t) => t.id === p.id)) p.rang = 'aile';
  }
  return { formation: FORMATIONS[formation] ? formation : 'ligne', face: f, places, emprise: { front: Math.round(front), profondeur: Math.round(profondeur) } };
}

// Plusieurs batailles : celles qui visent presque le même point (à moins de la moitié de leur front) ne s'empilent
// pas. La première garde sa place, les suivantes se rangent derrière elle, dans l'ordre donné.
export function rangerBatailles(batailles) {
  const out = {}, posees = [];
  for (const b of batailles) {
    let point = [...b.point];
    const f = vecteur(b.face);
    let r = placer({ ...b, point });
    for (let essai = 0; essai < 8; essai++) {
      const gene = posees.find((p) => Math.hypot(p.point[0] - point[0], p.point[1] - point[1]) < Math.max(60, (p.r.emprise.front + r.emprise.front) / 4) + 1 && touche(p.r, r));
      if (!gene) break;
      const recul = gene.r.emprise.profondeur + ECART * 2;
      point = [Math.round(point[0] - f[0] * recul), Math.round(point[1] - f[1] * recul)];
      r = placer({ ...b, point });
    }
    posees.push({ point, r });
    out[b.id] = { ...r, point, deplacee: point[0] !== b.point[0] || point[1] !== b.point[1] };
  }
  return out;
}
// deux formations se touchent si deux de leurs troupes sont à moins de la demi-somme de leurs largeurs, à 35 m près en profondeur
const touche = (a, b) => a.places.some((p) => b.places.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < Math.max(35, Math.min(p.largeur, q.largeur) / 2)));

// Le plus petit écart entre deux troupes d'un ensemble de places (pour vérifier que rien ne se chevauche).
export function ecartMin(places) {
  let m = Infinity;
  for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) m = Math.min(m, Math.hypot(places[i].x - places[j].x, places[i].y - places[j].y));
  return m;
}
