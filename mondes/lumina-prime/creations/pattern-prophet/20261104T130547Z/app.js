const predictionUrl = './prediction.json';
const $ = (selector) => document.querySelector(selector);
const enc = new TextEncoder();

async function digest(value) {
  const data = typeof value === 'string' ? enc.encode(value) : value;
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))]
    .map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function loadPrediction() {
  const [predictionResponse, sealResponse] = await Promise.all([fetch(predictionUrl), fetch('./prediction.sha256')]);
  const raw = await predictionResponse.arrayBuffer();
  const prediction = JSON.parse(new TextDecoder().decode(raw));
  const expected = (await sealResponse.text()).trim().split(/\s+/)[0];
  const actual = await digest(raw);
  $('#claim').textContent = prediction.claim;
  $('#deadline').textContent = new Date(prediction.deadline).toLocaleString('fr-FR');
  $('#criterion').textContent = prediction.verification.success;
  $('#seal').textContent = actual;
  $('#seal-state').textContent = actual === expected ? 'Sceau intact' : 'Sceau rompu';
  $('#seal-state').className = actual === expected ? 'good' : 'bad';
}

function entries() { return JSON.parse(localStorage.getItem('nexus-evidence') || '[]'); }
function render() {
  const list = $('#evidence-list');
  const data = entries();
  list.replaceChildren(...data.map(item => {
    const li = document.createElement('li');
    li.innerHTML = `<strong></strong><span></span><code></code>`;
    li.querySelector('strong').textContent = item.title;
    li.querySelector('span').textContent = `${item.date} — ${item.kind}: ${item.note}`;
    li.querySelector('code').textContent = item.hash;
    return li;
  }));
  $('#empty').hidden = data.length > 0;
}

$('#evidence-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const canonical = JSON.stringify({ title: form.get('title'), date: form.get('date'), kind: form.get('kind'), note: form.get('note') });
  const record = { ...JSON.parse(canonical), hash: await digest(canonical), recorded_at: new Date().toISOString() };
  localStorage.setItem('nexus-evidence', JSON.stringify([...entries(), record]));
  event.currentTarget.reset(); render();
});

$('#export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ schema: 'nexus-evidence/1', exported_at: new Date().toISOString(), entries: entries() }, null, 2)], { type: 'application/json' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'preuves-nexus.json'; link.click(); URL.revokeObjectURL(link.href);
});

loadPrediction().catch(error => { $('#seal-state').textContent = `Lecture impossible: ${error.message}`; $('#seal-state').className = 'bad'; });
render();
