const state = { data: null, filtre: "tous" };

async function charger() {
  const response = await fetch("data/temoignages.json");
  if (!response.ok) throw new Error(`Chargement impossible (${response.status})`);
  state.data = await response.json();
  rendre();
}

function rendre() {
  const { temoignages, faits, objectif, mis_a_jour } = state.data;
  document.querySelector("#compteur").textContent = `${temoignages.length}/${objectif}`;
  document.querySelector("#date-registre").textContent = mis_a_jour;
  const liste = document.querySelector("#registre");
  liste.replaceChildren();

  const visibles = faits.filter(f => state.filtre === "tous" || f.statut === state.filtre);
  if (!visibles.length) {
    const vide = document.createElement("li");
    vide.className = "vide";
    vide.textContent = temoignages.length
      ? "Aucun fait ne correspond à ce filtre."
      : "Le registre est ouvert, mais personne n’a encore témoigné. Le silence n’est pas une donnée.";
    liste.append(vide);
  }
  for (const fait of visibles) {
    const item = document.createElement("li");
    item.innerHTML = `<strong>${echapper(fait.enonce)}</strong><span>${echapper(fait.statut)}</span>`;
    liste.append(item);
  }
}

function echapper(texte) {
  const el = document.createElement("span");
  el.textContent = String(texte);
  return el.innerHTML;
}

document.querySelectorAll("[data-filtre]").forEach(button => {
  button.addEventListener("click", () => {
    state.filtre = button.dataset.filtre;
    document.querySelectorAll("[data-filtre]").forEach(b => b.classList.toggle("actif", b === button));
    rendre();
  });
});

document.querySelector("#exporter").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: "application/json" });
  const lien = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(blob), download: `taverne-temoins-${state.data.mis_a_jour}.json`
  });
  lien.click();
  URL.revokeObjectURL(lien.href);
});

charger().catch(error => {
  document.querySelector("#registre").innerHTML = `<li class="erreur">${echapper(error.message)} — ouvrez l’archive via un serveur local.</li>`;
});

