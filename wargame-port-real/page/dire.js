// La lecture à voix haute : un interrupteur « 🔊 Voix » dans la barre de la carte. Allumé, chaque bulle du
// déroulé est dite quand elle devient la bulle courante ; passer à une autre coupe la précédente.
// Le texte part au serveur du jeu (/api/dire), qui le fait synthétiser par ElevenLabs et renvoie le son :
// la clé ne vient jamais dans la page. Module autonome : il écoute « parole-courante » et « paroles-fin »,
// que page/table.js émet.

const CLE = 'wargame-lire-bulles';
const groupe = document.getElementById('groupe-dire');
const bascule = document.getElementById('lire-bulles');
const etat = document.getElementById('etat-dire');

const sons = new Map();       // texte → promesse d'une URL de son ; le même texte n'est demandé qu'une fois
const lecteur = new Audio();
let courant = '';             // le texte de la bulle à l'écran
let elCourant = null;
let deCourant = '';         // qui parle : « conseiller », « mj », « commentateur »… le serveur en tire la voix
let suivantCourant = '';   // la bulle d'après, pour la préparer d'avance

const style = document.createElement('style');
style.textContent = `
#etat-dire { font-size: 12px; color: color-mix(in srgb, #6a5a40 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); margin-left: 4px; }
#etat-dire[data-genre="erreur"] { color: color-mix(in srgb, #a3182b var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
#paroles .parole.se-dit .rang { box-shadow: 0 0 0 3px #c9a24d88; }
`;
document.head.append(style);

function noter(texte, genre = 'info') { etat.textContent = texte; etat.dataset.genre = genre; }

function son(texte, de = deCourant) {
  const cle = de + '\n' + texte;
  if (!sons.has(cle)) {
    const p = fetch('/api/dire', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ texte, de }) })
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erreur || `La voix a échoué (${r.status}).`);
        return URL.createObjectURL(await r.blob());
      });
    p.catch(() => sons.delete(cle));      // un échec ne reste pas en mémoire : on réessaiera
    sons.set(cle, p);
  }
  return sons.get(cle);
}

function taire() {
  lecteur.pause(); lecteur.removeAttribute('src');
  elCourant?.classList.remove('se-dit');
}

async function dire(texte, el) {
  taire();
  courant = texte; elCourant = el || null;
  if (!bascule.checked || !texte.trim()) return;
  noter('…');
  try {
    const url = await son(texte);
    if (courant !== texte || !bascule.checked) return;      // on est déjà passé à une autre bulle
    lecteur.src = url;
    await lecteur.play();
    elCourant?.classList.add('se-dit');
    noter('');
  } catch (e) {
    if (courant !== texte) return;
    noter(e.name === 'NotAllowedError' ? 'Cliquez dans la page pour autoriser le son.' : e.message, 'erreur');
  }
}

lecteur.addEventListener('ended', () => elCourant?.classList.remove('se-dit'));

document.addEventListener('parole-courante', (e) => {
  const { texte, suivant, el, de } = e.detail || {};
  deCourant = de || '';
  suivantCourant = suivant || '';
  dire(texte || '', el);
  if (bascule.checked && suivant) son(suivant).catch(() => {});      // la suivante se prépare pendant qu'on écoute
});
document.addEventListener('paroles-fin', () => { courant = ''; taire(); noter(''); });

bascule.addEventListener('change', () => {
  localStorage.setItem(CLE, bascule.checked ? '1' : '0');
  bascule.blur();      // sinon la case garde le clavier et les flèches du déroulé ne passent plus
  if (bascule.checked) { dire(courant, elCourant); if (suivantCourant) son(suivantCourant).catch(() => {}); } else { taire(); noter(''); }
});

// L'interrupteur n'apparaît que si le serveur a une clé réglée.
fetch('/api/dire').then((r) => r.json()).then((d) => {
  if (!d.dispo) return;
  groupe.hidden = false;
  bascule.checked = localStorage.getItem(CLE) === '1';
  if (bascule.checked && courant) dire(courant, elCourant);      // une bulle était déjà là avant la réponse du serveur
}).catch(() => {});
