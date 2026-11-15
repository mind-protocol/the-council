export const DUREE_MS = 90_000;

export const ETAT_INITIAL = Object.freeze({
  version: 1,
  espace: "maquette-fermee-orbe",
  orientation: { angle: 0, gravite: "bas", horizon: "horizontal" },
  objets: [
    { id: "astre", x: 50, y: 46, rotation: 0 },
    { id: "porte-nord", x: 50, y: 8, rotation: 0 },
    { id: "porte-est", x: 92, y: 50, rotation: 90 },
    { id: "porte-sud", x: 50, y: 92, rotation: 180 },
    { id: "porte-ouest", x: 8, y: 50, rotation: 270 }
  ],
  connexionsExternes: [],
  ecritureExterne: false
});

export function copie(value) {
  return JSON.parse(JSON.stringify(value));
}

export function serialise(value) {
  const ordonne = v => {
    if (Array.isArray(v)) return v.map(ordonne);
    if (v && typeof v === "object") {
      return Object.fromEntries(Object.keys(v).sort().map(k => [k, ordonne(v[k])]));
    }
    return v;
  };
  return JSON.stringify(ordonne(value));
}

export function phaseA(ms) {
  const t = Math.max(0, Math.min(DUREE_MS, ms));
  if (t < 15_000) return 0;
  if (t < 30_000) return 90;
  if (t < 45_000) return 180;
  if (t < 60_000) return 270;
  if (t < 75_000) return 135;
  if (t < DUREE_MS) return 315;
  return 0;
}

export function etatA(ms, depart = ETAT_INITIAL) {
  if (ms >= DUREE_MS) return copie(depart);
  const angle = phaseA(ms);
  const noms = { 0: "bas", 90: "gauche", 180: "haut", 270: "droite", 135: "nord-ouest", 315: "sud-est" };
  const etat = copie(depart);
  etat.orientation = { angle, gravite: noms[angle], horizon: angle === 0 ? "horizontal" : "renverse" };
  etat.objets = etat.objets.map(o => ({ ...o, rotation: (o.rotation + angle) % 360 }));
  return etat;
}

export function restitue(depart) {
  return copie(depart);
}
