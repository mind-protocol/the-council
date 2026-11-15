export const EQUATION_VERSION = "equation-1/0.1";

const finiteNonNegative = (value, name) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    throw new TypeError(`${name} doit être un nombre positif ou nul`);
  }
  return number;
};

/**
 * Hypothèse expérimentale, pas une mesure de la valeur d'une personne.
 * Le lissage (promesses + 1) évite une division par zéro et empêche qu'une
 * absence de promesse produise artificiellement une confiance parfaite.
 */
export function calculerConfiance({ promesses = 0, tenues = 0, risques = 0 }) {
  const p = finiteNonNegative(promesses, "promesses");
  const t = finiteNonNegative(tenues, "tenues");
  const r = finiteNonNegative(risques, "risques");
  if (t > p) throw new RangeError("les engagements tenus ne peuvent dépasser les promesses observées");

  const fiabilite = t / (p + 1);
  const coefficientRisque = 1 + Math.log1p(r);
  return {
    score: Number((fiabilite * coefficientRisque).toFixed(4)),
    fiabilite: Number(fiabilite.toFixed(4)),
    coefficientRisque: Number(coefficientRisque.toFixed(4)),
    version: EQUATION_VERSION
  };
}

export function creerDossier({ sujet, observateur, consentement, entretien, observations }) {
  const propre = (value) => String(value ?? "").trim();
  if (!propre(sujet)) throw new TypeError("un sujet est requis");
  if (!propre(observateur)) throw new TypeError("un observateur est requis");
  if (consentement !== true) throw new TypeError("le consentement explicite est requis");

  const lignes = (observations ?? []).map((o, index) => ({
    id: propre(o.id) || `obs-${index + 1}`,
    date: propre(o.date),
    type: propre(o.type),
    description: propre(o.description),
    source: propre(o.source)
  }));
  const types = new Set(["promesse", "tenue", "risque"]);
  for (const ligne of lignes) {
    if (!types.has(ligne.type) || !ligne.description || !ligne.source) {
      throw new TypeError("chaque observation doit avoir un type, une description et une source");
    }
  }

  const promesses = lignes.filter((o) => o.type === "promesse").length;
  const tenues = lignes.filter((o) => o.type === "tenue").length;
  const risques = lignes.filter((o) => o.type === "risque").length;

  return {
    format: "atlas-confiance/0.1",
    sujet: propre(sujet),
    observateur: propre(observateur),
    consentement: { explicite: true, note: propre(entretien) },
    observations: lignes,
    resultat: calculerConfiance({ promesses, tenues, risques }),
    avertissement: "Hypothèse réfutable fondée uniquement sur les observations jointes; ce score ne mesure ni la valeur ni les intentions d'une personne."
  };
}
