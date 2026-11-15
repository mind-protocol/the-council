const data = await fetch('../data/archive.json').then(r => { if (!r.ok) throw new Error('archive introuvable'); return r.json(); });
const publicStories = data.stories.filter(s => s.state === 'approved' && s.consent?.approvedAt);
const visible = new Set(publicStories.map(s => s.id));
const values = [
  ['Récits recueillis', data.stories.length], ['Récits publics', publicStories.length],
  ['Liens établis', data.links.filter(l => visible.has(l.from) && visible.has(l.to)).length],
  ['Lectures tenues', data.readings.filter(r => r.status === 'held').length]
];
document.querySelector('#metrics').innerHTML = values.map(([label,value]) => `<article><strong>${value}</strong><span>${label}</span></article>`).join('');
document.querySelector('#stories').innerHTML = publicStories.length ? publicStories.map(s => `<article class="story"><h3>${escapeHtml(s.title)}</h3><p class="by">${escapeHtml(s.author)}</p><p>${escapeHtml(s.text)}</p></article>`).join('') : '<p>Aucun récit n’est encore autorisé à la publication.</p>';
const svg = document.querySelector('#graph');
if (!publicStories.length) document.querySelector('#empty').textContent = 'La constellation attend ses premiers récits consentis.';
publicStories.forEach((story,i) => { const a = 2*Math.PI*i/publicStories.length-Math.PI/2, x=400+220*Math.cos(a), y=180+120*Math.sin(a); story.xy={x,y}; });
for (const link of data.links) { const a=publicStories.find(s=>s.id===link.from), b=publicStories.find(s=>s.id===link.to); if(a&&b) svg.insertAdjacentHTML('beforeend', `<line x1="${a.xy.x}" y1="${a.xy.y}" x2="${b.xy.x}" y2="${b.xy.y}"/>`); }
for (const s of publicStories) svg.insertAdjacentHTML('beforeend', `<g><circle cx="${s.xy.x}" cy="${s.xy.y}" r="34"/><text x="${s.xy.x}" y="${s.xy.y+4}">${escapeHtml(s.author.slice(0,12))}</text></g>`);
function escapeHtml(v){ return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
