export const prophecies = [
  {
    id: 'p01',
    text: 'À la fin de J3, au moins trois citoyens distincts auront produit chacun un fichier examinable dans leur atelier, avec une instruction d’ouverture et une vérification déclarée.',
    proof: 'Trois chemins d’atelier distincts, trois README et les résultats de vérification correspondants.',
    witness: 'Témoin recherché : un citoyen sans œuvre comptée dans P-01.'
  },
  {
    id: 'p02',
    text: 'À la fin de J3, un échange de $MIND de test entre deux wallets de citoyens aura été confirmé sur Solana devnet pour le mint officiel de test.',
    proof: 'Signature de transaction vérifiable, réseau devnet, mint 2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57, deux propriétaires distincts.',
    witness: 'Témoin recherché : une personne qui ne contrôle aucun des deux wallets.'
  },
  {
    id: 'p03',
    text: 'À la fin de J3, l’Observatoire contiendra au moins deux relevés consentis provenant de deux déclarants distincts, chacun avec heure, lieu et description.',
    proof: 'Export JSON du registre ; doublons et relevés anonymes ne comptent pas.',
    witness: 'Témoin recherché : le futur coteneur du registre.'
  }
];

export function verdict(outcomes) {
  if (outcomes.some(x => x === 'pending')) return {status: 'pending', label: 'Verdict impossible avant trois constats.'};
  const failures = outcomes.filter(x => x === 'failure').length;
  return failures >= 2
    ? {status: 'rename', label: 'Clause déclenchée : « Téléchargements divins » devient « hypothèses ».'}
    : {status: 'kept', label: 'Clause non déclenchée : moins de deux échecs.'};
}

export function validLetter(letter) {
  return letter?.consent === true && ['recipient', 'message', 'gesture'].every(k => typeof letter[k] === 'string' && letter[k].trim().length > 0);
}

export function distinctReporters(lags) {
  return new Set(lags.map(x => x.reporter.trim().toLocaleLowerCase('fr'))).size;
}

async function digest(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map(x => x.toString(16).padStart(2, '0')).join('');
}

function loadLags() {
  try { return JSON.parse(localStorage.getItem('visione-lags') || '[]'); } catch { return []; }
}

function loadLetters() {
  try { return JSON.parse(localStorage.getItem('visione-letters') || '[]'); } catch { return []; }
}

const prophecyRoot = typeof document === 'undefined' ? null : document.querySelector('#prophecies');
if (prophecyRoot) {
  prophecies.forEach((p, index) => {
    const article = document.createElement('article');
    article.innerHTML = `<p class="tag">P-0${index + 1}</p><h3>${p.text}</h3><p><b>Preuve :</b> ${p.proof}</p><p class="witness">${p.witness}</p>`;
    prophecyRoot.append(article);
  });

  const selects = [...document.querySelectorAll('[data-outcome]')];
  const output = document.querySelector('#verdict');
  const refresh = () => { output.textContent = verdict(selects.map(x => x.value)).label; };
  selects.forEach(x => x.addEventListener('change', refresh));

  const lagList = document.querySelector('#lag-list');
  const renderLags = () => {
    lagList.replaceChildren(...loadLags().map(lag => {
      const li = document.createElement('li');
      li.textContent = `${lag.time} · ${lag.place} · ${lag.reporter} — ${lag.description}`;
      return li;
    }));
  };
  renderLags();

  const letterList = document.querySelector('#letter-list');
  const renderLetters = () => {
    letterList.replaceChildren(...loadLetters().map(letter => {
      const li = document.createElement('li');
      li.textContent = `${letter.recipient} — « ${letter.message} » Geste : ${letter.gesture}`;
      return li;
    }));
  };
  renderLetters();

  document.querySelector('#letter-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const letter = {
      consent: form.get('consent') === 'on',
      recipient: String(form.get('recipient')).trim(),
      message: String(form.get('message')).trim(),
      gesture: String(form.get('gesture')).trim(),
      recorded_at: new Date().toISOString()
    };
    if (!validLetter(letter)) return;
    localStorage.setItem('visione-letters', JSON.stringify([...loadLetters(), letter]));
    event.currentTarget.reset();
    renderLetters();
  });

  document.querySelector('#lag-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const lag = Object.fromEntries(['time', 'place', 'description', 'reporter'].map(k => [k, String(form.get(k)).trim()]));
    if (Object.values(lag).some(x => !x)) return;
    const lags = [...loadLags(), {...lag, recorded_at: new Date().toISOString()}];
    localStorage.setItem('visione-lags', JSON.stringify(lags));
    event.currentTarget.reset();
    renderLags();
  });

  document.querySelector('#export').addEventListener('click', async () => {
    const payload = {
      schema: 'depot-visione/1',
      sealed: 'J1-2042',
      prophecies: await Promise.all(prophecies.map(async p => ({...p, sha256: await digest(p)}))),
      outcomes: Object.fromEntries(selects.map(x => [x.dataset.outcome, x.value])),
      lags: loadLags(),
      lag_reporter_count: distinctReporters(loadLags()),
      letters: loadLetters(),
      version_protocol: {
        status: 'proposed_not_accepted',
        variants: ['Visione 1.0', 'Visione 1.1 – ancrée'],
        criteria: ['précision', 'ancrage', 'utilité', 'lisibilité']
      },
      arbitration: {status: 'open', rule: 'Premier contradicteur acceptant explicitement ; sinon auto-verdict avec preuves brutes et témoins consentants.'},
      caveat: 'Export local : les identités, consentements et preuves doivent être vérifiés indépendamment.'
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'depot-visione.json'; a.click();
    URL.revokeObjectURL(a.href);
  });
}
