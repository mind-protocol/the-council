// Ce que le chef des armées croit de l'ennemi, posé sur la carte AVEC LES ICÔNES DES PIONS.
//
// Le chef donne dans ses réponses un champ `hypothese` : quatre à six lignes (où, quoi, combien, certitude, source,
// ce qui la démentirait). Chaque ligne devient, à l'endroit dit, l'icône ordinaire de la troupe dont elle parle
// (pions/index.json, camp adverse), en semi-transparent, comme une observation : rien de neuf à apprendre. Le reste
// (quoi, combien, source, ce qui la démentirait) se lit au survol. Plus c'est supposé, plus c'est pâle :
//   vu .75 · rapporté .55 · supposé .4, avec un « ? »
// On ne montre que la dernière hypothèse dite (elle remplace la précédente). Une case « Ennemi supposé » la masque.
//
//   creerHypothesePage({ carte, brancherBulle, esc, corpsPion, T, campEnnemi, fil: () => messages du fil, voirFil(quand) })
//     → { rafraichir, caseCalque }

const MOT = { vu: 'vu', rapporte: 'rapporté', suppose: 'supposé' };
const STYLE = `
.obs.hypo { opacity: .55; }
.obs.hypo.vu { opacity: .75; }
.obs.hypo.suppose { opacity: .4; }
.obs.hypo:hover { opacity: 1; }
.obs.hypo text.doute { fill: #a3182b; }
svg.sans-hypothese .obs.hypo { display: none; }
`;
const plat = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// le mot au singulier, sans sa fin : « chasseurs » et « chasseur », « levées » et « levée » se reconnaissent
const racine = (m) => (m.length > 4 ? m.replace(/(es|s|x)$/, '') : m);

export function creerHypothesePage(d) {
  const { carte, esc, T } = d;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const marques = [];
  let signature = '', pions = null;      // pions : l'index des icônes du camp adverse, lu une fois
  fetch('/pions/index.json').then((r) => r.json()).then((j) => {
    pions = (j.pions || []).filter((p) => p.fichier && (p.camp === d.campEnnemi || /^(dragons|personnes)\//.test(p.fichier) || p.fichier.includes('/' + d.campEnnemi + '/')))
      .map((p) => ({ ...p, mots: [...new Set([...plat(p.nom).split(' '), ...plat(p.fichier.split('/').pop().replace(/\.svg$/, '')).split(' ')])].filter((m) => m.length > 3 && !['dragon', 'guerre'].includes(m)).map(racine) }));
    signature = ''; rafraichir();
  }).catch(() => { pions = []; signature = ''; rafraichir(); });

  /** L'icône qui dit le mieux « quoi » : le pion dont le nom se retrouve le plus dans la phrase. */
  function dessinDe(h) {
    const mots = plat(h.quoi + ' ' + (h.ou_texte || '')).split(' ').map(racine);
    let mieux = null, score = 0;
    for (const p of pions || []) {
      const n = p.mots.filter((m) => mots.includes(m)).length, s = n / Math.max(1, p.mots.length) + n;
      if (n && s > score) { score = s; mieux = p; }
    }
    return mieux?.fichier || null;
  }

  /** La dernière hypothèse dite dans le fil (le chef redonne la liste entière chaque fois qu'elle change). */
  function derniere() {
    const ms = (d.fil() || []).filter((m) => m.de === 'conseiller' && Array.isArray(m.hypothese) && m.hypothese.length);
    return ms.length ? ms[ms.length - 1] : null;
  }

  function rafraichir() {
    if (!pions) return;
    const m = derniere(), s = m ? m.quand + '|' + m.hypothese.length : '';
    if (s === signature) return;
    try {
      for (const x of marques) carte.retirerMarque(x);
      marques.length = 0;
      for (const h of (m?.hypothese || []).filter((x) => x.ou && x.ou.x != null)) {
        const cert = MOT[h.certitude] ? h.certitude : 'suppose', dessin = dessinDe(h);
        const mq = carte.marque(carte.gObservations || carte.gDessus, h.ou.x, h.ou.y);
        mq.ecart = true;      // la carte l'écarte d'un pion ou d'une observation posés au même endroit
        marques.push(mq);
        mq.el.setAttribute('class', `obs hypo ${cert}`);
        mq.el.setAttribute('data-prise', '1');
        mq.el.innerHTML = (dessin ? `<rect class="voile" x="${-T / 2 - 2}" y="${-T / 2 - 2}" width="${T + 4}" height="${T + 4}" rx="5"/>` : '')
          + d.corpsPion({ dessin }, 'colonne') + (cert === 'vu' ? '' : `<text class="doute" x="${T / 2 - 4}" y="${-T / 2 + 6}">?</text>`);
        d.brancherBulle(mq.el, () => `<strong>${esc(h.quoi)}${h.combien ? ' — ' + esc(h.combien) : ''}</strong><span class="type">Ce que le chef des armées croit de l'ennemi — ${esc(MOT[cert])} · ${esc(h.ou_texte || h.ou.nom || '')}</span>`
          + (h.source ? `<span class="note">Source : ${esc(h.source)}</span>` : '')
          + (h.dement ? `<span class="note">Démenti si : ${esc(h.dement)}</span>` : ''));
        mq.el.addEventListener('click', () => d.voirFil?.(m.quand));
      }
      signature = s;
    } catch { signature = ''; /* la carte n'est pas prête : on réessaiera au prochain changement du fil */ }
  }

  /** La case de la barre de la carte : montrer ou masquer l'hypothèse. */
  function caseCalque() {
    const label = document.createElement('label');
    label.title = "Ce que le chef des armées croit de l'ennemi : les icônes pâles ; plus c'est supposé, plus c'est pâle. Le détail au survol.";
    label.innerHTML = '<input type="checkbox" checked> Ennemi supposé';
    label.querySelector('input').addEventListener('change', (e) => carte.gDessus.ownerSVGElement?.classList.toggle('sans-hypothese', !e.target.checked));
    return label;
  }
  return { rafraichir, caseCalque };
}
