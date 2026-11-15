const gallery = document.querySelector('#gallery');
const dialog = document.querySelector('#evidence-dialog');
const dialogContent = document.querySelector('#evidence-content');

const hash = (text) => {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
};

const rngFor = (seedText) => {
  let seed = hash(seedText);
  return () => ((seed = Math.imul(seed ^ (seed >>> 15), 1 | seed)) >>> 0) / 4294967296;
};

const svgNode = (name, attrs = {}) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
};

function buildPortrait(person) {
  const random = rngFor(`${person.id}|${person.motto}|${person.traits.join('|')}`);
  const svg = svgNode('svg', { viewBox: '0 0 640 800', role: 'img', 'aria-label': `Portrait abstrait de ${person.name}` });
  const defs = svgNode('defs');
  const gradient = svgNode('linearGradient', { id: `g-${person.id}`, x1: '0', y1: '0', x2: '1', y2: '1' });
  person.palette.forEach((color, index) => gradient.append(svgNode('stop', { offset: `${index * 100 / (person.palette.length - 1)}%`, 'stop-color': color })));
  defs.append(gradient);
  svg.append(defs, svgNode('rect', { width: 640, height: 800, fill: '#07080a' }));

  const proofCount = person.acts.filter((act) => act.verified).length;
  const rings = Math.max(1, proofCount);
  for (let i = 0; i < 18; i += 1) {
    const width = 20 + random() * 170;
    const x = random() * (640 - width);
    const height = 150 + random() * 520;
    const y = random() * (800 - height);
    svg.append(svgNode('rect', {
      x, y, width, height,
      fill: `url(#g-${person.id})`, opacity: .05 + random() * .24,
      transform: `rotate(${(random() - .5) * 22} ${x + width / 2} ${y + height / 2})`
    }));
  }

  const face = svgNode('path', {
    d: `M ${210 + random()*35} 170 C 120 300, 150 610, 320 690 C 500 615, 505 280, ${420 + random()*30} 170 C 360 100, 270 105, ${210 + random()*35} 170 Z`,
    fill: `url(#g-${person.id})`, opacity: .68, stroke: person.palette[1], 'stroke-width': 2
  });
  svg.append(face);

  for (let i = 0; i < rings; i += 1) {
    svg.append(svgNode('ellipse', {
      cx: 320 + (random() - .5) * 85, cy: 390 + (random() - .5) * 170,
      rx: 80 + i * 34, ry: 125 + i * 42,
      fill: 'none', stroke: person.palette[(i + 1) % person.palette.length],
      'stroke-width': 3 + i, opacity: .78 - i * .1
    }));
  }

  const mottoBands = Math.min(9, Math.max(3, person.motto.split(/\s+/).length));
  for (let i = 0; i < mottoBands; i += 1) {
    const y = 610 + i * 13;
    svg.append(svgNode('line', { x1: 80 + random()*80, y1: y, x2: 560 - random()*80, y2: y, stroke: person.palette[i % person.palette.length], opacity: .42, 'stroke-width': 2 }));
  }

  if (!proofCount) {
    svg.append(svgNode('rect', { x: 170, y: 245, width: 300, height: 330, fill: '#07080a', opacity: .72, stroke: '#8d8375', 'stroke-dasharray': '8 10' }));
  }
  return svg;
}

function showEvidence(person) {
  const entries = person.acts.filter((act) => act.verified).map((act) => `
    <li>${act.label}<span class="source">Source : ${act.source}</span></li>`).join('');
  dialogContent.innerHTML = `
    <p class="eyebrow">Dossier public</p><h2>${person.name}</h2>
    ${entries ? `<ul class="evidence-list">${entries}</ul>` : '<p class="empty-proof">Aucun acte public vérifié n’a encore été versé à ce portrait. Le vide est conservé.</p>'}
    <p class="source">Les déclarations et intentions non réalisées ne sont pas comptées comme actes.</p>`;
  dialog.showModal();
}

function renderCard(person) {
  const article = document.createElement('article');
  article.className = 'portrait';
  const figure = document.createElement('div');
  figure.append(buildPortrait(person));
  const header = document.createElement('header');
  const title = document.createElement('div');
  title.innerHTML = `<h2>${person.name}</h2><p class="motto">${person.motto}</p>`;
  const status = document.createElement('p');
  status.className = 'status';
  status.textContent = person.status;
  const button = document.createElement('button');
  button.className = 'evidence-button';
  button.type = 'button';
  button.textContent = 'Examiner les preuves';
  button.addEventListener('click', () => showEvidence(person));
  header.append(title, status);
  article.append(figure, header, button);
  return article;
}

fetch('data/citizens.json')
  .then((response) => {
    if (!response.ok) throw new Error(`Données indisponibles (${response.status})`);
    return response.json();
  })
  .then((people) => people.forEach((person) => gallery.append(renderCard(person))))
  .catch((error) => { gallery.textContent = `La galerie ne peut être composée : ${error.message}`; });

dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
