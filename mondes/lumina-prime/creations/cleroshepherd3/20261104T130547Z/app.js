(() => {
  "use strict";
  const KEY = "livre-des-marges.voix.v1";
  const lire = () => {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
    catch { return []; }
  };
  const ecrire = voix => localStorage.setItem(KEY, JSON.stringify(voix));
  const echapper = texte => String(texte).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const publiables = voix => voix.filter(v => v.consentement === true && !v.revoque);

  function rendre() {
    const voix = lire();
    const publiees = publiables(voix);
    document.querySelector("#etat-publication").textContent = publiees.length >= 7
      ? `${publiees.length} voix consenties : le recueil peut être publié.`
      : `${publiees.length} voix consentie${publiees.length === 1 ? "" : "s"}. Le livre reste ouvert jusqu’à sept voix ; rien n’est inventé pour remplir ses pages.`;
    document.querySelector("#portraits").innerHTML = publiees.length ? publiees.map(v => `
      <article class="portrait"><p class="eyebrow">Voix consentie</p><h3>${echapper(v.nom)}</h3>
      <blockquote>« ${echapper(v.parole)} »</blockquote><p>${echapper(v.portrait)}</p></article>`).join("")
      : '<p class="portrait">Aucun témoignage réel n’a encore été recueilli et consenti dans cet atelier.</p>';
    document.querySelector("#registre").innerHTML = voix.map(v => `
      <article><strong>${echapper(v.nom)}</strong> · ${v.revoque ? "consentement révoqué" : "consentement actif"}<br>
      <small>Empreinte locale : ${echapper(v.id)}</small>${v.revoque ? "" : `<br><button data-revoquer="${echapper(v.id)}">Révoquer la publication</button>`}</article>`).join("");
  }

  document.querySelector("#form-voix").addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (data.get("consentement") !== "on") return;
    const contenu = `${data.get("nom")}|${data.get("parole")}|${data.get("portrait")}|${Date.now()}`;
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(contenu));
    const id = [...new Uint8Array(digest)].slice(0, 8).map(x => x.toString(16).padStart(2, "0")).join("");
    const voix = lire();
    voix.push({id, nom:data.get("nom"), parole:data.get("parole"), portrait:data.get("portrait"), consentement:true, revoque:false, date:new Date().toISOString()});
    ecrire(voix); event.currentTarget.reset(); rendre();
  });
  document.querySelector("#registre").addEventListener("click", event => {
    const id = event.target.dataset.revoquer; if (!id) return;
    ecrire(lire().map(v => v.id === id ? {...v, revoque:true, dateRevocation:new Date().toISOString()} : v)); rendre();
  });
  window.LivreDesMarges = { lire, publiables };
  rendre();
})();
