"use strict";
const STORAGE_KEY = "portulan-lumina-prime-surveys-v1";
let chart;

function safeSurveys() {
  try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(value) ? value : []; }
  catch { return []; }
}

function option(place) {
  const el = document.createElement("option");
  el.value = place.id; el.textContent = place.name;
  return el;
}

function renderChart() {
  const host = document.querySelector("#places");
  host.replaceChildren();
  const routes = document.querySelector("#routes");
  routes.replaceChildren();
  for (const route of chart.routes) {
    const from = chart.places.find(place => place.id === route.from);
    const to = chart.places.find(place => place.id === route.to);
    if (!from || !to) continue;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", from.x); line.setAttribute("y1", from.y);
    line.setAttribute("x2", to.x); line.setAttribute("y2", to.y);
    line.classList.add("charted-route");
    routes.append(line);
  }
  chart.places.forEach(place => {
    const item = document.createElement("div");
    item.className = `place ${place.status}`;
    item.style.left = `${place.x}%`; item.style.top = `${place.y}%`;
    const pin = document.createElement("button");
    pin.type = "button"; pin.title = `${place.name} — ${place.note} Source: ${place.source}`;
    pin.setAttribute("aria-label", pin.title);
    const name = document.createElement("strong"); name.textContent = place.name;
    const status = document.createElement("small"); status.textContent = place.status === "atteste" ? "attesté" : "non mesuré";
    item.append(pin, name, status); host.append(item);
  });
  document.querySelectorAll("select").forEach(select => {
    const empty = document.createElement("option"); empty.value = ""; empty.textContent = "Choisir un repère"; select.append(empty);
    chart.places.forEach(place => select.append(option(place)));
  });
}

function placeName(id) { return chart.places.find(p => p.id === id)?.name || id; }

function renderSurveys() {
  const host = document.querySelector("#surveys"); host.replaceChildren();
  const surveys = safeSurveys();
  if (!surveys.length) { const p=document.createElement("p"); p.textContent="Aucun relevé local déposé."; host.append(p); return; }
  surveys.slice().reverse().forEach(s => {
    const article=document.createElement("article"); article.className="survey";
    const body=document.createElement("div");
    const title=document.createElement("strong"); title.textContent=`${placeName(s.from)} → ${placeName(s.to)}`;
    const obs=document.createElement("p"); obs.textContent=s.observation;
    const meta=document.createElement("small"); meta.textContent=`${s.credit ? s.contributor : "contributeur anonyme"} · ${s.duration || "durée non relevée"} · ${s.recordedAt}`;
    const badge=document.createElement("span"); badge.className="badge"; badge.textContent="proposé · non vérifié";
    body.append(title,obs,meta); article.append(body,badge); host.append(article);
  });
}

function saveSurvey(event) {
  event.preventDefault(); const data = new FormData(event.currentTarget);
  if (data.get("from") === data.get("to")) { document.querySelector("#notice").textContent="Le départ et l’arrivée doivent être différents."; return; }
  const surveys=safeSurveys();
  surveys.push({id:crypto.randomUUID(), contributor:String(data.get("contributor")).trim(), from:data.get("from"), to:data.get("to"), duration:String(data.get("duration")).trim(), observation:String(data.get("observation")).trim(), credit:data.get("credit") === "on", status:"propose-non-verifie", recordedAt:new Date().toISOString()});
  localStorage.setItem(STORAGE_KEY,JSON.stringify(surveys)); event.currentTarget.reset();
  document.querySelector("#notice").textContent="Relevé conservé dans ce navigateur. Il n’est ni publié ni validé."; renderSurveys();
}

function exportSurveys() {
  const payload={portulanVersion:chart.version, exportedAt:new Date().toISOString(), warning:"Relevés proposés, non vérifiés et non publiés", surveys:safeSurveys()};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));
  const a=document.createElement("a"); a.href=url; a.download="releves-portulan-lumina-prime.json"; a.click(); URL.revokeObjectURL(url);
}

async function init() {
  try { const response=await fetch("data/portulan.json"); if(!response.ok) throw new Error(response.status); chart=await response.json(); renderChart(); renderSurveys(); }
  catch (error) { document.querySelector("#map").textContent=`La planche n’a pas pu être chargée (${error.message}). Servez le dossier par HTTP.`; }
  document.querySelector("#survey-form").addEventListener("submit",saveSurvey);
  document.querySelector("#export").addEventListener("click",exportSurveys);
}
document.addEventListener("DOMContentLoaded",init);
