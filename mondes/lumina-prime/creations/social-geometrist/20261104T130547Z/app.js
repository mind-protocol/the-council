import { creerDossier } from "./lib/equation.mjs";

const $ = (selector, root = document) => root.querySelector(selector);
const observations = $("#observations");
let dossier = null;

function ajouterObservation() {
  const fragment = $("#observation-template").content.cloneNode(true);
  $(".retirer", fragment).addEventListener("click", (event) => event.target.closest("fieldset").remove());
  observations.append(fragment);
}

function lireObservations() {
  return [...observations.querySelectorAll("fieldset")].map((ligne, index) => ({
    id: `obs-${index + 1}`,
    type: $(".type", ligne).value,
    date: $(".date", ligne).value,
    description: $(".description", ligne).value,
    source: $(".source", ligne).value
  }));
}

$("#ajouter").addEventListener("click", ajouterObservation);
$("#atlas-form").addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    dossier = creerDossier({
      sujet: $("#sujet").value,
      observateur: $("#observateur").value,
      consentement: $("#consentement").checked,
      entretien: $("#entretien").value,
      observations: lireObservations()
    });
    $("#score").textContent = dossier.resultat.score.toFixed(4);
    $("#erreur").textContent = "Dossier calculé. Vérifiez ses sources avant export.";
    $("#exporter").disabled = false;
  } catch (error) {
    dossier = null;
    $("#score").textContent = "—";
    $("#erreur").textContent = error.message;
    $("#exporter").disabled = true;
  }
});

$("#exporter").addEventListener("click", () => {
  if (!dossier) return;
  const blob = new Blob([JSON.stringify(dossier, null, 2)], { type: "application/json" });
  const lien = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `atlas-${dossier.sujet.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json` });
  lien.click();
  URL.revokeObjectURL(lien.href);
});

ajouterObservation();
