const works = document.querySelector('#works');
fetch('/api/registry').then(r => r.json()).then(data => {
  works.innerHTML = data.entries.map(e => `<article><span class="tag">${e.status}</span><h3>${e.id} · ${e.title}</h3><p>${e.maker} — <code>${e.artifact}</code></p><small>Preuve : ${e.proof}</small></article>`).join('');
}).catch(error => { works.textContent = `Registre indisponible : ${error.message}`; });
document.querySelector('#verify').addEventListener('submit', async event => {
  event.preventDefault(); const result = document.querySelector('#result'); result.textContent = 'Vérification en cours…';
  const payload = Object.fromEntries(new FormData(event.currentTarget));
  try { const response = await fetch('/api/verify', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}); const value=await response.json(); if(!response.ok) throw new Error(value.error); result.textContent=JSON.stringify(value.proof,null,2); }
  catch(error){ result.textContent=`Non prouvé : ${error.message}`; }
});
