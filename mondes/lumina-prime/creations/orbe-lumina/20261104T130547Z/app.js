import { DUREE_MS, ETAT_INITIAL, copie, etatA, restitue, serialise } from "./moteur.mjs";
const $ = s => document.querySelector(s);
const chambre = $("#chambre"), temps = $("#temps"), phase = $("#phase"), integrite = $("#integrite");
const lancer = $("#lancer"), retour = $("#retour"), rapide = $("#rapide"), empreintes = $("#empreintes");
let depart = copie(ETAT_INITIAL), hashDepart = "", debut = 0, animation = 0, enCours = false;

// Empreinte SHA-256 calculée dans le navigateur, sur la même sérialisation que les preuves.
async function sha(etat) {
  if (!globalThis.crypto?.subtle) return "indisponible (contexte non sécurisé)";
  const octets = new TextEncoder().encode(serialise(etat));
  const h = await crypto.subtle.digest("SHA-256", octets);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}
const format = ms => { const s = Math.ceil(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
function dessine(etat, restant) {
  chambre.style.setProperty("--angle", `${etat.orientation.angle}deg`);
  phase.textContent = etat.orientation.angle ? `ORIENTATION ${etat.orientation.angle}°` : "ÉTAT INITIAL";
  temps.textContent = format(restant);
}
async function restaurer(message) {
  cancelAnimationFrame(animation);
  const final = restitue(depart);
  dessine(final, DUREE_MS);
  enCours = false; lancer.disabled = false;
  if (!hashDepart) return;
  const hashRetour = await sha(final);
  const identique = hashRetour === hashDepart;
  integrite.textContent = identique ? message : "ÉCART DÉTECTÉ";
  empreintes.textContent = `départ ${hashDepart.slice(0, 16)}… · retour ${hashRetour.slice(0, 16)}… · ${identique ? "identiques" : "DIFFÉRENTES"}`;
}
function boucle(now) {
  const facteur = rapide.checked ? 15 : 1;
  const ecoule = Math.min(DUREE_MS, (now - debut) * facteur);
  dessine(etatA(ecoule, depart), DUREE_MS - ecoule);
  if (ecoule < DUREE_MS) animation = requestAnimationFrame(boucle); else restaurer("RETOUR IDENTIQUE");
}
lancer.addEventListener("click", async () => {
  depart = copie(ETAT_INITIAL); lancer.disabled = true;
  hashDepart = await sha(depart);
  integrite.textContent = "ÉTAT CAPTURÉ";
  empreintes.textContent = `départ ${hashDepart.slice(0, 16)}… · traversée en cours`;
  enCours = true; debut = performance.now(); animation = requestAnimationFrame(boucle);
});
retour.addEventListener("click", () => { if (enCours) restaurer("RESTITUTION FORCÉE · IDENTIQUE"); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && enCours) restaurer("ARRÊT SUR SIGNAL · IDENTIQUE"); });
dessine(depart, DUREE_MS);
