// Géométrie partagée par la page et par le serveur (module ES, sans dépendance).
// Repère : mètres, x vers l'est, y vers le nord.

export function dansPolygone(x, y, poly) {
  let dedans = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}

// Un secteur a un contour fait d'anneaux (enveloppe puis trous) : règle pair-impair.
export function dansContour(x, y, contour) {
  let dedans = false;
  for (const anneau of contour) if (dansPolygone(x, y, anneau)) dedans = !dedans;
  return dedans;
}

function distanceSegment(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy || 1e-9;
  let t = ((x - a[0]) * dx + (y - a[1]) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (a[0] + t * dx), y - (a[1] + t * dy));
}

export function distanceContour(x, y, contour) {
  let d = Infinity;
  for (const an of contour)
    for (let i = 0, j = an.length - 1; i < an.length; j = i++) d = Math.min(d, distanceSegment(x, y, an[j], an[i]));
  return d;
}

export function segmentsSeCoupent(a, b, c, d) {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const o1 = o(a, b, c), o2 = o(a, b, d), o3 = o(c, d, a), o4 = o(c, d, b);
  return o1 * o2 < 0 && o3 * o4 < 0;
}

export function segmentCoupeAnneau(a, b, anneau) {
  for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++)
    if (segmentsSeCoupent(a, b, anneau[j], anneau[i])) return true;
  return false;
}

const ROSE = ["à l'est", 'au nord-est', 'au nord', 'au nord-ouest', "à l'ouest", 'au sud-ouest', 'au sud', 'au sud-est'];
export function direction(dx, dy) {
  const a = Math.atan2(dy, dx);
  return ROSE[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
}

export function arrondirDistance(m) {
  if (m < 100) return Math.round(m / 10) * 10;
  if (m < 1000) return Math.round(m / 50) * 50;
  return Math.round(m / 100) * 100;
}

export function texteDistance(m) {
  if (m < 1000) return `${arrondirDistance(m)} m`;
  return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

export function texteDuree(h) {
  const min = Math.round(h * 60);
  if (min < 1) return "moins d'une minute";
  if (min < 60) return `${min} min`;
  const hh = Math.floor(min / 60), mm = min % 60;
  return mm ? `${hh} h ${String(mm).padStart(2, '0')}` : `${hh} h`;
}

// Distance et durée dans l'unité de l'échelle (m et h pour la ville, km et j pour le théâtre).
export function distanceEnTexte(d, unite = 'm') {
  if (unite === 'km') return d < 10 ? `${d.toFixed(1).replace('.', ',')} km` : `${Math.round(d)} km`;
  return texteDistance(d);
}
export function dureeEnTexte(t, unite = 'h') {
  if (unite !== 'j') return texteDuree(t);
  if (t < 0.2) return 'quelques heures';
  if (t < 0.95) return t < 0.6 ? 'une demi-journée' : 'une petite journée';
  const j = Math.round(t * 2) / 2;
  return `${String(j).replace('.', ',')} jour${j >= 2 ? 's' : ''}`;
}

// Un secteur peut être un polygone (`contour` : un anneau, ou une liste d'anneaux) ou un disque
// (`centre` + `rayon_m`). On ramène tout à une forme commune.
export function normaliserSecteur(s) {
  const contour = !s.contour ? null : typeof s.contour[0][0] === 'number' ? [s.contour] : s.contour;
  const eau = s.genre === 'eau' || s.nature === 'eau';
  const dedans = s.dedans ?? s.dans_les_murs ?? null;
  return { ...s, contour, eau, dedans, rayon: s.rayon_m ?? s.rayon ?? null };
}

// Le terrain hors les murs (donnees/terrain.json : forêts, fermes, bourgs). Rend la fonction qui dit sur quoi se
// tient un point : la liste des éléments dont le contour le contient, vide en rase campagne.
//   const terrainEn = creerTerrain(terrain.elements);  terrainEn(x, y).some((e) => e.type === 'foret')
export function creerTerrain(elements) {
  const E = (elements || []).map((e) => {
    const xs = e.contour.map((p) => p[0]), ys = e.contour.map((p) => p[1]);
    return { e, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  return (x, y) => E.filter((q) => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1 && dansPolygone(x, y, q.e.contour)).map((q) => q.e);
}

// Traduit un point en nom : secteur + repère nommé le plus proche.
// C'est LA fonction qui évite au joueur de taper une coordonnée ou un nom de rue.
// anneau : la courtine (null s'il n'y a pas de murs à cette échelle) ; eau : polygones d'eau (facultatif).
export function creerRattacheur({ secteurs, reperes, anneau = null, eau = null, unite = 'm' }) {
  const S = secteurs.map(normaliserSecteur);
  const polygones = S.filter((s) => s.contour), disques = S.filter((s) => !s.contour && s.rayon);
  const seuilSurPlace = unite === 'km' ? 3 : 40;
  return function rattacher(x, y) {
    const dansLesMurs = anneau ? dansPolygone(x, y, anneau) : false;
    const cote = (s) => !anneau || s.dedans === null || s.eau || s.dedans === dansLesMurs;
    let secteur = polygones.find((s) => cote(s) && dansContour(x, y, s.contour)) || null;
    if (!secteur && (dansLesMurs || !disques.length)) {
      // près de la courtine, ou hors de l'emprise : le polygone du bon côté le plus proche
      let meilleur = Infinity;
      for (const s of polygones) {
        if (anneau && !s.eau && s.dedans !== null && s.dedans !== dansLesMurs) continue;
        const d = distanceContour(x, y, s.contour);
        if (d < meilleur) { meilleur = d; secteur = s; }
      }
    }
    if (!secteur && disques.length) {
      // hors les murs : le disque qui contient le point, sinon le plus proche (terre avec terre, eau avec eau)
      // le plus petit disque qui contient le point l'emporte, quoi que dise le trait de côte
      const dans = disques.filter((s) => Math.hypot(x - s.centre[0], y - s.centre[1]) <= s.rayon).sort((a, b) => a.rayon - b.rayon)[0];
      if (dans) secteur = dans;
      const surEau = eau ? eau.some((p) => dansPolygone(x, y, p)) : null;
      let meilleur = Infinity;
      for (const passe of secteur ? [] : [true, false]) {
        for (const s of disques) {
          if (passe && surEau !== null && s.eau !== surEau) continue;
          const d = Math.hypot(x - s.centre[0], y - s.centre[1]) / s.rayon;
          if (d < meilleur) { meilleur = d; secteur = s; }
        }
        if (secteur) break;
      }
    }
    let rep = null, dmin = Infinity;
    for (const r of reperes) {
      const d = Math.hypot(r.x - x, r.y - y);
      if (d < dmin) { dmin = d; rep = r; }
    }
    // Une porte est à cheval sur la courtine : on la rattache toujours à son secteur dans les murs.
    if (rep && rep.genre === 'porte' && dmin < 45) {
      const s = S.find((s) => s.dedans && (s.porte === rep.nom || s.nom === rep.nom));
      if (s) secteur = s;
    }
    const surPlace = dmin < seuilSurPlace;
    const repere = rep
      ? { nom: rep.nom, id: rep.id || undefined, distance_m: unite === 'm' ? Math.round(dmin) : undefined,
          distance_km: unite === 'km' ? Math.round(dmin * 10) / 10 : undefined,
          distance_texte: distanceEnTexte(dmin, unite), direction: surPlace ? null : direction(x - rep.x, y - rep.y) }
      : null;
    const arr = unite === 'km' ? (v) => Math.round(v * 10) / 10 : Math.round;
    const lieu = {
      x: arr(x), y: arr(y),
      dans_les_murs: anneau ? dansLesMurs : undefined,
      secteur: secteur ? { id: secteur.id, nom: secteur.nom } : null,
      repere,
    };
    lieu.texte = texteLieu(lieu);
    return lieu;
  };
}

export function texteRepere(repere) {
  if (!repere) return '';
  if (repere.direction === null) return repere.nom;
  return `${repere.distance_texte || texteDistance(repere.distance_m)} ${repere.direction} de : ${repere.nom}`;
}

export function texteLieu(lieu) {
  const s = lieu.secteur ? lieu.secteur.nom : 'Hors de la carte de jeu';
  const r = texteRepere(lieu.repere);
  const voie = lieu.voie ? ` (sur ${lieu.voie})` : '';
  return r ? `${s} — ${r}${voie}` : s + voie;
}
