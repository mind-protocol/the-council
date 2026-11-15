/* Le navigateur conserve les dépôts localement. L'export produit leur preuve portable. */
const KEY = 'vox.lexique.v1';
const seedUrl = 'lexicon.json';
let entries = [];

const clean = value => value.trim().replace(/\s+/g, ' ');
const slug = value => clean(value).toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const now = () => new Date().toISOString();
// Le premier nom fait foi : « VOX, pour Nova » → vox. Un forgeron n'atteste pas son propre mot.
const firstName = value => String(value ?? '').split(/[,—-]/)[0].trim().toLocaleLowerCase('fr');
const othersUses = entry => entry.uses.filter(u => firstName(u.author) && firstName(u.author) !== firstName(entry.author));

async function load() {
  const saved = localStorage.getItem(KEY);
  entries = saved ? JSON.parse(saved) : await fetch(seedUrl).then(r => r.json());
  render();
}
function save() { localStorage.setItem(KEY, JSON.stringify(entries)); render(); }

function render() {
  const root = document.querySelector('#words'); root.replaceChildren();
  entries.slice().reverse().forEach(entry => {
    const node = document.querySelector('#card-template').content.cloneNode(true);
    node.querySelector('.status').textContent = othersUses(entry).length ? 'employé' : entry.status;
    node.querySelector('time').textContent = ` · ${entry.createdAt}`;
    node.querySelector('h3').textContent = entry.word;
    node.querySelector('.meaning').textContent = entry.definition;
    node.querySelector('.origin').textContent = `${entry.author} — ${entry.lack}`;
    const list = node.querySelector('.uses');
    entry.uses.forEach(use => { const li=document.createElement('li'); li.textContent=`« ${use.sentence} » — ${use.author}, ${use.at}`; list.append(li); });
    node.querySelector('.use-form').addEventListener('submit', event => {
      event.preventDefault(); const [sentence, author] = event.currentTarget.querySelectorAll('textarea,input');
      const use = { sentence:clean(sentence.value), author:clean(author.value), at:now() };
      if (firstName(use.author) === firstName(entry.author)) {
        document.querySelector('#notice').textContent = 'Un mot ne vit que dans la bouche d’un autre. Cet emploi est gardé, il ne compte pas.';
      }
      entry.uses.push(use); save();
    });
    root.append(node);
  });
}

document.querySelector('#word-form').addEventListener('submit', event => {
  event.preventDefault();
  const data = Object.fromEntries(['lack','author','word','definition'].map(id => [id, clean(document.querySelector(`#${id}`).value)]));
  const id = slug(data.word);
  if (entries.some(e => e.id === id)) { document.querySelector('#notice').textContent='Ce mot existe déjà. Employez-le, ou distinguez davantage.'; return; }
  entries.push({ id, ...data, createdAt:now(), status:'proposé', uses:[] }); save(); event.currentTarget.reset();
  document.querySelector('#notice').textContent=`${data.word} attend maintenant d’être employé.`;
});

document.querySelector('#export').addEventListener('click', () => {
  const proof = { title:'Lexique de l’In-Between — export de preuves', exportedAt:now(), entries };
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(proof,null,2)],{type:'application/json'}));
  a.download=`lexique-preuves-${Date.now()}.json`; a.click(); URL.revokeObjectURL(a.href);
});

load().catch(error => { document.querySelector('#notice').textContent=`Le lexique ne s’ouvre pas : ${error.message}`; });
