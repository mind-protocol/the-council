export const STATUTS = new Set(["reproduit", "observe", "hypothese", "a_verifier"]);
export function validerContrainte(c) {
  const champs = ["id","statut","action","contrainte","cause","piste","source","erreur"];
  const manquants = champs.filter(k => typeof c[k] !== "string" || !c[k].trim());
  if (manquants.length) throw new Error(`Champs manquants: ${manquants.join(", ")}`);
  if (!STATUTS.has(c.statut)) throw new Error(`Statut invalide: ${c.statut}`);
  return true;
}
export function sourcesIndependantes(sources=[]) { return new Set(sources.map(s=>s.auteur?.trim()).filter(Boolean)).size; }
export function etatElement(element) {
  if (!element || !Array.isArray(element.sources)) return "incomplet";
  if (element.divergences?.length) return "divergent";
  return sourcesIndependantes(element.sources) >= 2 ? "corrobore" : "incomplet";
}
export function calculerCouverture(dossier) {
  const corroborés = (dossier.elements || []).filter(e => etatElement(e) === "corrobore").length;
  if (!dossier.denominatorKnown || !Number.isInteger(dossier.expected) || dossier.expected < 0) return {corroborés, total:null, taux:null};
  return {corroborés,total:dossier.expected,taux:dossier.expected === 0 ? null : corroborés/dossier.expected};
}
