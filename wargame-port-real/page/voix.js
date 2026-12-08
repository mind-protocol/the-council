// La dictée : un bouton micro sur chaque champ de texte de la page (but, condition, verbe et
// moment en clair, question au MJ…). Un clic ouvre le micro, un second l'arrête ; le son part
// au serveur du jeu (/api/transcrire), qui le transcrit avec Whisper local, et le texte revient
// dans le champ, à l'endroit du curseur. Rien n'est envoyé au MJ ni déposé tout seul : le joueur
// relit, corrige, puis valide comme s'il avait tapé.
//
// Module autonome : il suffit de le charger. Il équipe aussi les champs créés plus tard.

const DUREE_MAX_MS = 55_000;      // le serveur refuse au-delà d'une minute
const CIBLES = 'textarea, input[type="text"]';

const STYLE = `
.voix-champ { position: relative; display: block; }
.voix-champ > textarea, .voix-champ > input[type="text"] { padding-right: 34px; }
.voix-champ:has(> [hidden]) { display: none; }
/* !important : la page stylise « #question button », qui l'emporterait sur une simple classe. */
.voix-micro { position: absolute; right: 4px; bottom: 5px; width: 26px; height: 26px; padding: 0 !important;
  display: grid; place-items: center; border: 1px solid #b9ad92 !important; border-radius: 50% !important;
  background: color-mix(in srgb, #f4ecd8 var(--part-jour, 100%), var(--nuit-fond, #1c1917)) !important; color: color-mix(in srgb, #5a4a32 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)) !important; cursor: pointer; line-height: 0; }
.voix-champ > input[type="text"] + .voix-micro { bottom: 50%; transform: translateY(50%); }
.voix-micro:hover { background: color-mix(in srgb, #ebdfc4 var(--part-jour, 100%), var(--nuit-fond, #1c1917)) !important; }
.voix-micro svg { width: 14px; height: 14px; }
.voix-micro[data-etat="ecoute"] { background: #a3182b !important; border-color: #a3182b !important; color: #fff !important;
  animation: voix-pouls 1.2s ease-in-out infinite; }
.voix-micro[data-etat="calcul"] { background: color-mix(in srgb, #d9cba8 var(--part-jour, 100%), var(--nuit-fond, #1c1917)) !important; cursor: progress; }
.voix-micro[data-etat="calcul"] svg { animation: voix-tourne 1s linear infinite; }
.voix-note { display: block; margin: 2px 0 0; font-size: 12px; color: color-mix(in srgb, #6a5a40 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); min-height: 0; }
.voix-note:empty { display: none; }
.voix-note[data-genre="erreur"] { color: color-mix(in srgb, #a3182b var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); }
@keyframes voix-pouls { 50% { box-shadow: 0 0 0 5px #a3182b33; } }
@keyframes voix-tourne { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .voix-micro, .voix-micro svg { animation: none !important; } }
`;
const ICONE_MICRO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const ICONE_ARRET = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const ICONE_CALCUL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9"/></svg>';

let enCours = null;       // la dictée ouverte : { bouton, arreter(annuler) } — une seule à la fois
let chauffe = false;

function etat(bouton, nom) {
  bouton.dataset.etat = nom;
  bouton.innerHTML = nom === 'ecoute' ? ICONE_ARRET : nom === 'calcul' ? ICONE_CALCUL : ICONE_MICRO;
  const libelle = nom === 'ecoute' ? 'Arrêter et transcrire' : nom === 'calcul' ? 'Transcription en cours…' : 'Dicter';
  bouton.title = libelle; bouton.setAttribute('aria-label', libelle);
  bouton.setAttribute('aria-pressed', String(nom === 'ecoute'));
}

function noter(note, texte, genre = 'info') {
  note.textContent = texte; note.dataset.genre = genre;
  clearTimeout(note._minuterie);
  if (texte && genre !== 'ecoute') note._minuterie = setTimeout(() => { note.textContent = ''; }, 7000);
}

/** Pose le texte dicté à l'endroit du curseur (ou à la fin), comme une frappe. */
function inserer(champ, texte) {
  const avant = champ.value;
  const aLeFoyer = document.activeElement === champ;
  const debut = aLeFoyer ? champ.selectionStart ?? avant.length : avant.length;
  const fin = aLeFoyer ? champ.selectionEnd ?? avant.length : avant.length;
  const gauche = avant.slice(0, debut), droite = avant.slice(fin);
  const espaceG = gauche && !/\s$/.test(gauche) ? ' ' : '';
  const espaceD = droite && !/^\s/.test(droite) ? ' ' : '';
  let neuf = gauche + espaceG + texte + espaceD + droite;
  const max = champ.maxLength > 0 ? champ.maxLength : Infinity;
  const coupe = neuf.length > max;
  if (coupe) neuf = neuf.slice(0, max);
  champ.value = neuf;
  const curseur = Math.min(neuf.length, (gauche + espaceG + texte).length);
  champ.focus();
  try { champ.setSelectionRange(curseur, curseur); } catch { /* champ sans sélection */ }
  // La page écoute « input » pour tenir le brouillon à jour : on le lui dit.
  champ.dispatchEvent(new Event('input', { bubbles: true }));
  champ.dispatchEvent(new Event('change', { bubbles: true }));
  return coupe;
}

async function transcrire(blob) {
  const reponse = await fetch('/api/transcrire', { method: 'POST', headers: { 'Content-Type': blob.type || 'audio/webm' }, body: blob });
  let corps = {};
  try { corps = await reponse.json(); } catch { /* réponse vide */ }
  if (!reponse.ok) throw new Error(corps.erreur || `Le serveur a refusé la transcription (${reponse.status}).`);
  return (corps.texte || '').trim();
}

async function basculer(champ, bouton, note) {
  if (bouton.dataset.etat === 'calcul') return;
  if (enCours) {                                   // un second clic, ici ou ailleurs, arrête la dictée ouverte
    const autre = enCours.bouton !== bouton;
    enCours.arreter(false);
    if (!autre) return;
  }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    return noter(note, window.isSecureContext
      ? 'Ce navigateur ne sait pas enregistrer le micro.'
      : 'Le micro n\'est ouvert qu\'en https ou sur localhost : ouvrez la page par http://localhost.', 'erreur');
  }
  let flux;
  try { flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) {
    return noter(note, e.name === 'NotAllowedError' ? 'Micro refusé : autorisez-le pour cette page.'
      : e.name === 'NotFoundError' ? 'Aucun micro trouvé.' : 'Micro indisponible : ' + e.message, 'erreur');
  }
  if (!chauffe) { chauffe = true; fetch('/api/transcrire?chauffe=1', { method: 'POST' }).catch(() => {}); }
  const morceaux = [];
  const enregistreur = new MediaRecorder(flux);
  let annule = false;
  const minuterie = setTimeout(() => dictee.arreter(false), DUREE_MAX_MS);
  const dictee = {
    bouton,
    arreter(annuler) {
      annule = annuler; clearTimeout(minuterie);
      if (enCours === dictee) enCours = null;
      if (enregistreur.state !== 'inactive') enregistreur.stop();
    },
  };
  enCours = dictee;
  enregistreur.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data); };
  enregistreur.onerror = () => { noter(note, 'L\'enregistrement a échoué.', 'erreur'); dictee.arreter(true); };
  enregistreur.onstop = async () => {
    flux.getTracks().forEach((piste) => piste.stop());
    if (annule || !morceaux.length) { etat(bouton, 'repos'); if (!annule) noter(note, 'Rien n\'a été enregistré.', 'erreur'); else noter(note, ''); return; }
    etat(bouton, 'calcul'); noter(note, 'Transcription…', 'ecoute');
    try {
      const texte = await transcrire(new Blob(morceaux, { type: enregistreur.mimeType || 'audio/webm' }));
      if (!texte) noter(note, 'Aucune parole reconnue.', 'erreur');
      else noter(note, inserer(champ, texte) ? 'Texte coupé : le champ est plein.' : '');
    } catch (e) { noter(note, e.message, 'erreur'); }
    etat(bouton, 'repos');
  };
  enregistreur.start();
  etat(bouton, 'ecoute'); noter(note, 'J\'écoute… cliquez de nouveau pour arrêter (Échap annule).', 'ecoute');
}

function equiper(champ) {
  if (champ.dataset.voix || champ.readOnly || champ.closest('[data-sans-voix]')) return;
  champ.dataset.voix = '1';
  const cadre = document.createElement('span');
  cadre.className = 'voix-champ';
  champ.replaceWith(cadre);
  cadre.append(champ);
  const bouton = document.createElement('button');
  bouton.type = 'button'; bouton.className = 'voix-micro';
  etat(bouton, 'repos');
  const note = document.createElement('span');
  note.className = 'voix-note'; note.setAttribute('aria-live', 'polite');
  cadre.append(bouton);
  cadre.after(note);
  bouton.addEventListener('click', () => basculer(champ, bouton, note));
}

function equiperTout(racine = document) {
  if (racine.matches?.(CIBLES)) equiper(racine);
  racine.querySelectorAll?.(CIBLES).forEach(equiper);
}

document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
equiperTout();
new MutationObserver((changements) => {
  for (const c of changements) for (const noeud of c.addedNodes) if (noeud.nodeType === 1 && !noeud.classList?.contains('voix-champ')) equiperTout(noeud);
}).observe(document.body, { childList: true, subtree: true });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && enCours) enCours.arreter(true); });
