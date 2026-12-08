// CE QUE L'ORDRE ATTEND, EN CASES À COCHER — et le bouton du signal.
//
// Sous « Quand », dès que l'ordre n'est pas immédiat, des cases disent ce qui doit être vrai pour qu'il parte. Le moteur
// sait les vérifier seul (outils/declencheurs.mjs) : il garde l'ordre, le relit à chaque tour, et le fait partir sans
// arbitre. Tout ce qui est coché doit être vrai en même temps. Sans case cochée, l'ordre reste une phrase, jugée par l'arbitre.
// « @lieu » : le serveur met à la place le quartier du lieu de l'ordre.
//
//   creerDeclencheurPage({ esc, envoyer, api, avis })
//     → { monter(apres, cours(), changer()), montrer(cours, immediat), pourEnvoi(o), resume(o), boutonSignal(signal) }

const CASES = [
  ['signal', { fait: 'signal' }, 'le signal est donné'],
  ['jour', { fait: 'jour' }, 'il fait jour'],
  ['nuit', { fait: 'nuit' }, 'il fait nuit'],
  ['porte', { fait: 'porte-ouverte', porte: '@lieu' }, 'la porte du lieu de l’ordre est ouverte'],
  ['libre', { fait: 'aucun-ennemi-dans', secteur: '@lieu' }, 'aucun ennemi au lieu de l’ordre'],
  ['amis', { fait: 'ami-dans', secteur: '@lieu' }, 'des amis y sont déjà'],
  ['ciel', { fait: 'aucun-dragon-ennemi-en-vol' }, 'aucun dragon adverse en vol'],
];
const STYLE = `
#declencheur { margin: 4px 0 2px; padding: 6px 8px; border: 1px dashed #b9a877; border-radius: 6px; font-size: 13px; }
#declencheur .titre { display: block; margin-bottom: 3px; opacity: .8; }
#declencheur label { display: inline-flex; align-items: center; gap: 4px; margin: 1px 10px 1px 0; white-space: nowrap; }
#declencheur .note { display: block; margin-top: 3px; font-style: italic; opacity: .75; }
#bouton-signal.donne { outline: 2px solid #b5651d; }
`;

export function creerDeclencheurPage(d) {
  const { esc } = d;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const el = Object.assign(document.createElement('div'), { id: 'declencheur', hidden: true });
  el.innerHTML = '<span class="titre">Part quand <b>tout</b> ceci est vrai (le moteur surveille seul, tour après tour) :</span>'
    + CASES.map(([cle, , texte]) => `<label><input type="checkbox" data-cle="${cle}"> ${esc(texte)}</label>`).join('')
    + '<span class="note"></span>';
  const cochees = (cours) => new Set(Array.isArray(cours?.declencheur) ? cours.declencheur : []);

  function monter(apres, cours, changer) {
    apres.after(el);
    el.addEventListener('change', (e) => {
      const cle = e.target?.dataset?.cle, c = cours();
      if (!cle || !c) return;
      const s = cochees(c);
      if (e.target.checked) { s.add(cle); if (cle === 'jour') s.delete('nuit'); if (cle === 'nuit') s.delete('jour'); } else s.delete(cle);
      c.declencheur = [...s];
      changer();
    });
  }
  /** Montre les cases quand l'ordre n'est pas immédiat ; un ordre immédiat n'attend rien. */
  function montrer(cours, immediat) {
    el.hidden = !!immediat;
    if (immediat) { if (cours?.declencheur?.length) cours.declencheur = []; return; }
    const s = cochees(cours);
    for (const c of el.querySelectorAll('input')) c.checked = s.has(c.dataset.cle);
    el.querySelector('.note').textContent = s.size ? 'Le moteur fera partir cet ordre de lui-même.' : 'Rien de coché : l’arbitre jugera la phrase de « Quand », comme avant.';
  }
  const pourEnvoi = (o) => { const t = CASES.filter(([cle]) => cochees(o).has(cle)).map(([, fait]) => fait); return t.length ? { declencheur: { tous: t } } : {}; };
  const resume = (o) => CASES.filter(([cle]) => cochees(o).has(cle)).map(([, , texte]) => texte).join(' et ');

  /** Le bouton « Donner le signal » : il le donne pour ce tour, ou le reprend tant que la feuille n'est pas rendue. */
  function boutonSignal(signal) {
    const b = Object.assign(document.createElement('button'), { type: 'button', id: 'bouton-signal' });
    let etat = signal || { donne: false };
    const peindre = () => {
      b.textContent = etat.donne ? '⚑ Signal donné — reprendre' : '⚑ Donner le signal';
      b.classList.toggle('donne', !!etat.donne);
      b.title = etat.donne ? 'Le signal part à la résolution de ce tour : les troupes qui l’attendaient s’ébranlent, et l’ennemi le voit aussi. Cliquer pour le reprendre.'
        : 'Donne le signal convenu : à la résolution de ce tour, toutes vos troupes dont l’ordre attend « le signal » partent d’elles-mêmes. Il se voit de loin, l’ennemi le voit aussi.';
    };
    b.addEventListener('click', async () => {
      b.disabled = true;
      try { const r = await d.envoyer(d.api('signal'), 'POST', etat.donne ? { annuler: true } : {}); if (r?.signal) etat = r.signal; else if (r?.erreur) d.avis?.(r.erreur); }
      catch (e) { d.avis?.(String(e?.message || e)); }
      b.disabled = false; peindre();
    });
    peindre();
    return { el: b, maj(s) { if (s) { etat = s; peindre(); } } };
  }
  return { monter, montrer, pourEnvoi, resume, boutonSignal };
}
