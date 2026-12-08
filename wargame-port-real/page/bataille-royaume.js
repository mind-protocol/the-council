// SUR LA CARTE DU ROYAUME : LA BATAILLE EN COURS, POSÉE SUR SA VILLE.
//
// Tant que la partie se joue dans la ville, le serveur joint à l'état du théâtre un résumé de la bataille vu de ce camp
// (clé `bataille_en_cours`, outils/synchro-theatre.mjs) et montre à Port-Réal les forces qui y sont engagées. Ici :
// une pastille « ⚔ » sur la ville, qui bat doucement ; au survol ou au clic, le résumé (tour, moment, hommes, dragons,
// ennemis en vue) et un bouton pour aller à la bataille. Elle se met à jour toute seule à chaque état reçu.
//
//   creerBatailleRoyaume({ carte, esc, aller: () => ouvre l'échelle de la ville }) → { rafraichir(bataille) }

const STYLE = `
#bataille-royaume { position: absolute; left: 0; top: 0; z-index: 3; pointer-events: auto; font-size: 12.5px; line-height: 1.4; }
#bataille-royaume .pastille { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px 3px 7px; border-radius: 14px; border: 2px solid #8a1f1f; background: #fff6ec; color: #5a1010; font-weight: 700; cursor: pointer; box-shadow: 0 2px 8px #0005; animation: bataille-bat 2.4s ease-in-out infinite; white-space: nowrap; }
#bataille-royaume .fiche { display: none; margin-top: 5px; width: 290px; padding: 9px 11px; border-radius: 10px; border: 1.5px solid #8a1f1f; background: #fffdf8; color: #1b1512; box-shadow: 0 4px 16px #0006; }
#bataille-royaume:hover .fiche, #bataille-royaume.ouverte .fiche { display: block; }
#bataille-royaume .fiche b.titre { display: block; font-size: 13.5px; margin-bottom: 2px; }
#bataille-royaume .fiche .quand { display: block; font-style: italic; opacity: .8; margin-bottom: 6px; }
#bataille-royaume .fiche ul { margin: 0 0 7px; padding-left: 16px; }
#bataille-royaume .fiche li { margin: 1px 0; }
#bataille-royaume .fiche .dragon { display: block; opacity: .85; font-size: 11.5px; }
#bataille-royaume .fiche button { font: inherit; font-weight: 700; padding: 3px 11px; border-radius: 12px; border: 1px solid #8a1f1f; background: #8a1f1f; color: #fff; cursor: pointer; }
#bataille-royaume .note { display: block; margin-top: 6px; font-size: 11px; opacity: .7; }
@keyframes bataille-bat { 0%, 100% { box-shadow: 0 2px 8px #0005, 0 0 0 0 #8a1f1f66; } 50% { box-shadow: 0 2px 8px #0005, 0 0 0 9px #8a1f1f00; } }
@media (prefers-reduced-motion: reduce) { #bataille-royaume .pastille { animation: none; } }
`;
const mille = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const coupe = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };

export function creerBatailleRoyaume(d) {
  const { carte, esc } = d;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const el = Object.assign(document.createElement('div'), { id: 'bataille-royaume', hidden: true });
  let bataille = null, signature = '';

  function placer() {
    if (!bataille || !el.isConnected) return;
    const [sx, sy] = carte.versEcran(bataille.lieu.x, bataille.lieu.y);
    el.style.transform = `translate(${Math.round(sx + 14)}px,${Math.round(sy - 34)}px)`;
  }
  function rafraichir(b) {
    bataille = b && b.lieu && b.lieu.x != null ? b : null;
    if (!bataille) { el.hidden = true; return; }
    if (!el.isConnected) { const z = document.getElementById('zone-carte'); if (!z) return; z.append(el); }
    const s = JSON.stringify(bataille);
    if (s !== signature) {
      signature = s;
      const etats = [bataille.en_deroute ? `${bataille.en_deroute} en déroute` : '', bataille.ebranlees ? `${bataille.ebranlees} ébranlée${bataille.ebranlees > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
      el.innerHTML = `<span class="pastille" title="La bataille en cours. Survolez pour le résumé, cliquez pour le garder ouvert.">⚔ ${esc(bataille.lieu.nom)} · tour ${esc(bataille.tour ?? '?')}</span>`
        + `<div class="fiche"><b class="titre">La bataille de ${esc(bataille.lieu.nom)}</b><span class="quand">${esc(bataille.moment || '')}</span><ul>`
        + `<li><b>${mille(bataille.hommes)} hommes</b> en ${bataille.unites} troupe${bataille.unites > 1 ? 's' : ''}${etats ? ` (${esc(etats)})` : ''}</li>`
        + (bataille.batailles || []).map((g) => `<li><b>${esc(g.nom)}</b>${g.chef ? ` — ${esc(g.chef)}` : ''} : ${mille(g.effectif)} hommes, ${g.troupes} troupe${g.troupes > 1 ? 's' : ''}${g.en_deroute ? `, ${g.en_deroute} en déroute` : ''}${g.ebranlees ? `, ${g.ebranlees} ébranlée${g.ebranlees > 1 ? 's' : ''}` : ''}</li>`).join('')
        + (bataille.dragons?.length ? `<li><b>${bataille.dragons.length} dragon${bataille.dragons.length > 1 ? 's' : ''}</b>${bataille.dragons.map((x) => `<span class="dragon">${esc(x.nom)} — ${esc(coupe(x.posture || x.etat || 'engagé', 70))}</span>`).join('')}</li>` : '')
        + (bataille.navires ? `<li>${bataille.navires} escadre${bataille.navires > 1 ? 's' : ''} devant la ville</li>` : '')
        + `<li>${bataille.ennemis_en_vue} troupe${bataille.ennemis_en_vue > 1 ? 's' : ''} ennemie${bataille.ennemis_en_vue > 1 ? 's' : ''} en vue</li></ul>`
        + '<button type="button">Aller à la bataille →</button>'
        + '<span class="note">Les pions posés ici sont vos batailles et vos dragons engagés, avec ce qui leur reste. Les autres sont où la campagne les a laissés.</span></div>';
    }
    el.hidden = false;
    placer();
  }
  el.addEventListener('click', (e) => { if (e.target.closest('button')) return d.aller?.(); if (e.target.closest('.pastille')) el.classList.toggle('ouverte'); });
  try { carte.on('vue', placer); } catch { /* sans événements : replacée au prochain état */ }
  return { rafraichir };
}
