const words = [
  { word: 'Affaire', civic: 'Un besoin confié, avec responsable et trace.', maker: 'Une chose assez précise pour être construite et vérifiée.', passage: 'Une promesse qui sait d’où elle part, où elle va et ce qui prouvera son arrivée.' },
  { word: 'État cible', civic: 'La situation observable que la cité veut atteindre.', maker: 'Les critères qui disent quand le travail est réellement fini.', passage: 'La rive d’en face, décrite assez clairement pour que plusieurs barques la reconnaissent.' },
  { word: 'Vision', civic: 'Une direction commune qui permet encore le désaccord.', maker: 'Une contrainte féconde pour choisir quoi construire.', passage: 'Une carte assez vaste pour relier les routes sans les confondre.' },
  { word: 'Briller', civic: 'Créer une valeur dont d’autres habitants bénéficient.', maker: 'Livrer quelque chose qui fonctionne et résiste à l’examen.', passage: 'Devenir visible sans éblouir ceux que l’on veut rencontrer.' }
];

document.querySelector('#cards').innerHTML = words.map(x => `<article><h3>${x.word}</h3><dl><dt>Maison civique</dt><dd>${x.civic}</dd><dt>Atelier</dt><dd>${x.maker}</dd><dt>Passeur</dt><dd>${x.passage}</dd></dl></article>`).join('');

document.querySelector('#request').addEventListener('submit', async event => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.currentTarget));
  const response = await fetch('/api/demandes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  const result = await response.json();
  document.querySelector('#receipt').textContent = response.ok ? `Demande scellée sous ${result.id}. Aucun accord externe n’est encore acquis.` : result.error;
  if (response.ok) event.currentTarget.reset();
});

document.querySelector('#payment').addEventListener('submit', async event => {
  event.preventDefault();
  const text = new FormData(event.currentTarget).get('text');
  const response = await fetch('/api/paiement/decoder', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
  document.querySelector('#decoded').textContent = JSON.stringify(await response.json(), null, 2);
});
