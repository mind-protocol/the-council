(function (root) {
  "use strict";
  const STOP = new Set("je tu il elle nous vous ils elles le la les un une des de du et ou mais que qui en dans tout tous toute toutes ai as a avons avez ont me te se mon ma mes son sa ses votre vos leur leurs est suis êtes sont j".split(" "));

  function words(text) {
    return (text.toLocaleLowerCase("fr").match(/[\p{L}\p{N}]+/gu) || []).filter(w => w.length > 2 && !STOP.has(w));
  }
  function analyse(a, b, source) {
    a = String(a || "").trim(); b = String(b || "").trim(); source = String(source || "Cas sans titre").trim();
    if (!a || !b) throw new Error("Deux affirmations sont nécessaires.");
    const wa = words(a), wb = words(b), common = [...new Set(wa.filter(w => wb.includes(w)))];
    const vocabulary = new Set([...wa, ...wb]);
    const divergence = vocabulary.size ? 1 - common.length / vocabulary.size : 1;
    const tension = Math.max(1, Math.min(9, Math.round(3 + divergence * 6)));
    const seuil = common.length ? `Le mot partagé « ${common[0]} » sert de charnière.` : "Le seuil n’est pas un compromis : les deux vérités restent entières.";
    return {
      version: 1, source, affirmation_a: a, affirmation_b: b, tension,
      unite: "traits symboliques", communs: common, seuil,
      registre: [
        { compte:"Mémoire du manque", inscription:a, debit:tension, credit:0 },
        { compte:"Présence rendue", inscription:b, debit:0, credit:tension },
        { compte:"Contradiction vivante", inscription:"Les deux inscriptions sont tenues ensemble.", debit:tension, credit:tension }
      ],
      lecture: `La tension vaut ${tension} traits symboliques : elle mesure l’écart lexical pour dessiner la carte, non la vérité ni la souffrance d’une personne.`
    };
  }
  function splitLabel(text, max) {
    const ws=text.split(/\s+/); let lines=[""];
    ws.forEach(w => { const i=lines.length-1; if((lines[i]+" "+w).trim().length>max && lines[i]) lines.push(w); else lines[i]=(lines[i]+" "+w).trim(); });
    return lines.slice(0,3);
  }
  function setSvgText(el, text, x) {
    el.textContent=""; splitLabel(text,28).forEach((line,i)=>{const t=document.createElementNS("http://www.w3.org/2000/svg","tspan");t.setAttribute("x",x);t.setAttribute("dy",i?"1.25em":"0");t.textContent=line;el.appendChild(t);});
  }
  function download(name, content, type) {
    const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([content],{type})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),500);
  }
  if (typeof module !== "undefined" && module.exports) module.exports={analyse,words};
  if (!root.document) return;
  let current;
  const $=id=>document.getElementById(id);
  function render() {
    try { current=analyse($("affirmation-a").value,$("affirmation-b").value,$("source").value); }
    catch(e){ alert(e.message); return; }
    setSvgText($("label-a"),current.affirmation_a,70); setSvgText($("label-b"),current.affirmation_b,590);
    $("label-seuil").textContent=current.seuil; $("chemin-a").textContent=current.affirmation_a; $("chemin-b").textContent=current.affirmation_b; $("chemin-seuil").textContent=current.seuil;
    $("tension-badge").textContent=`Tension ${current.tension}/9`; $("date-registre").textContent=current.source;
    $("registre").innerHTML=current.registre.map(r=>`<tr><td>${escapeHtml(r.compte)}</td><td>${escapeHtml(r.inscription)}</td><td>${r.debit||"—"}</td><td>${r.credit||"—"}</td></tr>`).join("");
    const debit=current.registre.reduce((s,r)=>s+r.debit,0), credit=current.registre.reduce((s,r)=>s+r.credit,0);
    $("total-debit").textContent=debit; $("total-credit").textContent=credit; $("lecture").textContent=current.lecture;
    $("svg-desc").textContent=`${current.affirmation_a} Puis ${current.seuil} Enfin ${current.affirmation_b}`;
  }
  function escapeHtml(v){const d=document.createElement("div");d.textContent=v;return d.innerHTML;}
  $("cartographier").addEventListener("click",render);
  $("exporter").addEventListener("click",()=>{render(); if(current) download("registre-contradiction.json",JSON.stringify(current,null,2),"application/json")});
  $("exporter-svg").addEventListener("click",()=>{render(); const svg=$("diagramme").cloneNode(true); svg.setAttribute("xmlns","http://www.w3.org/2000/svg"); download("ruban-contradiction.svg",new XMLSerializer().serializeToString(svg),"image/svg+xml")});
  document.querySelectorAll("[data-focus]").forEach(b=>b.addEventListener("click",()=>{const p=$(b.dataset.focus);p.classList.remove("pulse");void p.getBoundingClientRect();p.classList.add("pulse");p.focus();}));
  render();
})(typeof globalThis !== "undefined" ? globalThis : this);
