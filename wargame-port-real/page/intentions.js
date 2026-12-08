// Ce que les commandants à portée de voix ont en tête, présenté sur la carte comme le chef des armées présente :
// une bulle de parole (la même que les siennes, classe « parole »), reliée au pion du commandant, centrée sur lui.
//
// Le serveur le donne dans l'état (clé `intentions`, serveur.mjs → intentionsPour) dès que le commandant a écrit ses
// ordres : à l'ouverture du tour, puis de nouveau quand il a relu une lettre dite de vive voix. Un commandant qui
// n'est pas à portée de voix n'apparaît pas ici : ce qu'il pense arrive par cavalier, comme avant.
//   la bulle dit sa DEMANDE s'il en a une, sinon ce qu'il va faire ; le reste (rapport) au survol
//   « lit votre lettre… » pendant qu'il refait sa feuille ; un liseré vert quand ce qu'on lit répond à la lettre
//   pendant un déroulé du chef ou de l'arbitre, ces bulles s'effacent (règle « .deroule .parole » de style.css)
//
//   creerIntentionsPage({ carte, brancherBulle, esc }) → { rafraichir(liste), caseCalque }

const STYLE = `
#paroles-commandants { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 3; }
#paroles-commandants.masque { display: none; }
#paroles-commandants .liens { position: absolute; inset: 0; width: 100%; height: 100%; }
#paroles-commandants .liens line { stroke: #6b5a36; stroke-width: 1.5; stroke-dasharray: 3 3; }
#paroles-commandants .liens circle { fill: #6b5a36; stroke: #fff; stroke-width: 1.5; }
.parole.de-commandant { border-color: #6b5a36; max-width: 270px; text-align: left; }
.parole.de-commandant .rang { background: #6b5a36; left: 8px; top: -10px; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.parole.de-commandant .dit { margin-top: 4px; display: block !important; -webkit-line-clamp: unset !important; max-height: none !important; overflow: visible !important; white-space: normal; }
.parole.de-commandant.demande { border-color: #b5651d; }
.parole.de-commandant.demande .rang { background: #b5651d; }
.parole.de-commandant.repond { border-color: #1f6f3f; }
.parole.de-commandant.repond .rang { background: #1f6f3f; }
.parole.de-commandant.lit { border-style: dashed; font-style: italic; }
.parole.de-commandant:hover { z-index: 5; }
`;
const NS = 'http://www.w3.org/2000/svg';
const coupe = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };

export function creerIntentionsPage(d) {
  const { carte, esc } = d;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const hote = Object.assign(document.createElement('div'), { id: 'paroles-commandants' });
  const liens = document.createElementNS(NS, 'svg');
  liens.setAttribute('class', 'liens');
  hote.append(liens);
  let bulles = [], signature = null, montre = true;
  // une bulle masquée (pendant un déroulé) n'a pas de taille : dès qu'elle en retrouve une, on la replace
  const guet = typeof ResizeObserver === 'function' ? new ResizeObserver(() => placer()) : null;

  const monter = () => { if (hote.isConnected) return true; const z = document.getElementById('zone-carte'); if (!z) return false; z.append(hote); return true; };

  /** Chaque bulle centrée au-dessus de son commandant (au-dessous si elle sortirait de la carte), reliée à lui. */
  function placer() {
    if (!hote.isConnected) return;
    const L = carte.L || hote.clientWidth, H = carte.H || hote.clientHeight;
    for (const b of bulles) {
      const [sx, sy] = carte.versEcran(b.x, b.y), w = b.el.offsetWidth, h = b.el.offsetHeight;
      const hors = !w || sx < -40 || sy < -40 || sx > L + 40 || sy > H + 40;
      b.el.style.visibility = hors && w ? 'hidden' : '';
      b.lien.style.display = b.point.style.display = hors ? 'none' : '';
      if (hors) continue;
      const x = Math.max(4, Math.min(sx - w / 2, L - w - 4));
      const y = sy - h - 26 >= 44 ? sy - h - 26 : sy + 26;
      b.el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
      const by = y < sy ? y + h : y;
      for (const [k, v] of Object.entries({ x1: sx, y1: sy, x2: Math.max(x + 8, Math.min(sx, x + w - 8)), y2: by })) b.lien.setAttribute(k, v.toFixed(1));
      b.point.setAttribute('cx', sx.toFixed(1)); b.point.setAttribute('cy', sy.toFixed(1));
    }
  }

  function rafraichir(liste) {
    const l = Array.isArray(liste) ? liste.filter((i) => i.x != null && i.y != null) : [];
    const s = JSON.stringify(l.map((i) => [i.bataille.id, i.lit, i.repond, i.intention, i.demande, i.x, i.y]));
    if (s === signature) return;
    try {
      if (!monter()) return;      // la carte n'est pas prête : on réessaiera au prochain état
      for (const b of bulles) { guet?.unobserve(b.el); b.el.remove(); b.lien.remove(); b.point.remove(); }
      bulles = [];
      for (const i of l) {
        const demande = !i.lit && !!i.demande, nom = i.bataille.chef || i.bataille.nom || 'Commandant';
        const el = document.createElement('div');
        el.className = `parole de-commandant${i.lit ? ' lit' : ''}${i.repond ? ' repond' : ''}${demande ? ' demande' : ''}`;
        el.innerHTML = `<span class="rang">${esc(coupe(nom, 30))}${demande ? ' demande' : i.repond ? ' répond' : ''}</span>`
          + `<div class="dit">${i.lit ? 'lit votre lettre…' : '« ' + esc(coupe(demande ? i.demande : i.intention || i.texte || '…', 260)) + ' »'}</div>`;
        hote.append(el);
        guet?.observe(el);
        const lien = document.createElementNS(NS, 'line'), point = document.createElementNS(NS, 'circle');
        point.setAttribute('r', 4);
        liens.append(lien, point);
        bulles.push({ el, lien, point, x: i.x, y: i.y });
        d.brancherBulle(el, () => `<strong>${esc(nom)}</strong><span class="type">« ${esc(i.bataille.nom)} » — ${i.lit ? 'il relit votre lettre et refait ses ordres' : i.repond ? 'sa réponse à votre lettre, de vive voix' : "ce qu'il a en tête à l'ouverture du tour"}</span>`
          + (i.intention ? `<span class="note"><b>Ce qu'il va faire :</b> ${esc(i.intention)}</span>` : '')
          + (i.demande ? `<span class="note"><b>Ce qu'il demande :</b> ${esc(i.demande)}</span>` : '')
          + (i.texte ? `<span class="note">${esc(coupe(i.texte, 700))}</span>` : ''));
      }
      signature = s;
      placer();
    } catch { signature = null; /* la carte n'est pas prête : on réessaiera au prochain état */ }
  }
  try { carte.on('vue', placer); } catch { /* carte sans événements : les bulles se replacent au prochain état */ }

  /** La case de la barre de la carte : montrer ou masquer les intentions. */
  function caseCalque() {
    const label = document.createElement('label');
    label.title = "Ce que vos commandants à portée de voix ont en tête ce tour, ou ce qu'ils demandent. Le détail au survol.";
    label.innerHTML = '<input type="checkbox" checked> Intentions';
    label.querySelector('input').addEventListener('change', (e) => { montre = e.target.checked; hote.classList.toggle('masque', !montre); if (montre) placer(); });
    return label;
  }
  return { rafraichir, caseCalque };
}
