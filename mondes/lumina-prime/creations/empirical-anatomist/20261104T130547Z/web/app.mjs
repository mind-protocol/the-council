import { diagnostiquer } from "../src/analyse.mjs";
let dernier;
const $ = id => document.getElementById(id);
$("examiner").addEventListener("click", () => {
  try {
    dernier = diagnostiquer({ titre: $("titre").value, auteur: $("auteur").value, texte: $("texte").value, nature: "saisie locale", consentement: { publication: false } });
    const r = dernier.relevés;
    $("mesures").innerHTML = `<dl><div><dt>Ancrage</dt><dd>${Math.round(r.indice_ancrage*100)}%</dd></div><div><dt>Objets</dt><dd>${r.objets.length}</dd></div><div><dt>Noms</dt><dd>${r.noms.length}</dd></div><div><dt>Nombres</dt><dd>${r.nombres.length}</dd></div><div><dt>Dates</dt><dd>${r.dates.length}</dd></div><div><dt>Actes</dt><dd>${r.actes}</dd></div><div><dt>Promesses</dt><dd>${r.promesses}</dd></div></dl>`;
    $("diagnostic").textContent = dernier.diagnostic;
    $("résultat").hidden = false;
  } catch (e) { alert(e.message); }
});
$("exporter").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(dernier,null,2)], {type:"application/json"}));
  a.download = "diagnostic-planche-i.json"; a.click(); URL.revokeObjectURL(a.href);
});
