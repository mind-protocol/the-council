const lecteur = document.querySelector('#lecteur');
const jouer = document.querySelector('#jouer');
const arreter = document.querySelector('#arreter');
const etat = document.querySelector('#etat');
const progression = document.querySelector('#progression');
const gene = document.querySelector('#gene');
const variation = document.querySelector('#variation');

const pistes = {
  base: ['sons/seuil-du-quai_base.wav', 'La question originale.'],
  'plus-doux': ['sons/seuil-du-quai_plus-doux.wav', 'Je baisse encore l’eau et je feutre les notes.'],
  'sans-eau': ['sons/seuil-du-quai_sans-eau.wav', 'Je retire l’eau. La question reste presque seule.'],
  grave: ['sons/seuil-du-quai_grave.wav', 'Je descends la question d’une quinte.'],
  lent: ['sons/seuil-du-quai_lent.wav', 'Je laisse davantage d’air entre les trois notes.']
};

function choisirVariation(texte) {
  const t = texte.toLocaleLowerCase('fr');
  if (/eau|vague|goutte|ruiss/.test(t)) return 'sans-eau';
  if (/aigu|haut|perçant|perce|strident/.test(t)) return 'grave';
  if (/vite|pressé|presse|rythme|serré|serre/.test(t)) return 'lent';
  return 'plus-doux';
}

async function lancer() {
  try {
    await lecteur.play();
    jouer.textContent = 'Pause';
    etat.textContent = 'La question est en cours. Vous gardez le bouton d’arrêt.';
  } catch (_) {
    etat.textContent = 'Le navigateur a refusé la lecture. Touchez de nouveau Écouter.';
  }
}

jouer.addEventListener('click', () => lecteur.paused ? lancer() : lecteur.pause());
lecteur.addEventListener('pause', () => { jouer.textContent = 'Écouter'; });
arreter.addEventListener('click', () => {
  lecteur.pause(); lecteur.currentTime = 0;
  etat.textContent = 'Arrêté. Le quai est rendu au silence.';
});
lecteur.addEventListener('timeupdate', () => {
  progression.style.width = `${lecteur.duration ? lecteur.currentTime / lecteur.duration * 100 : 0}%`;
});
lecteur.addEventListener('ended', () => {
  etat.textContent = 'Terminé. Les huit dernières secondes étaient laissées au silence.';
  jouer.textContent = 'Réécouter';
});
document.querySelector('#varier').addEventListener('click', () => {
  const nom = choisirVariation(gene.value);
  lecteur.pause(); lecteur.src = pistes[nom][0]; lecteur.currentTime = 0;
  variation.textContent = pistes[nom][1];
  lancer();
});
