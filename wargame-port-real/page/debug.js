// Le mode debug : une bascule dans l'en-tête du fil du MJ. Allumée, elle montre sous le fil le journal de tout
// ce qui se passe en coulisse — les lancements de l'IA et du MJ, chaque calcul des outils du MJ avec ses dés,
// ce qui a été écrit dans la vérité, les décisions du journal du MJ.
//
// ATTENTION : ce journal dit la vérité des deux camps (dés, pertes exactes, ordres adverses). C'est un outil
// de mise au point, pas de jeu : un joueur qui l'allume ne joue plus en double aveugle.
//
// Module autonome : il ne dépend pas de table.js. Données : GET /api/debug (serveur.mjs).

const CLE = 'wargame.debug';
const tete = document.querySelector('#fil .tete-fil');
const messages = document.getElementById('messages');

if (tete && messages) {
  const style = document.createElement('style');
  style.textContent = `
    #bascule-debug { margin-left: auto; margin-right: 6px; font: 11px/1 "Segoe UI", system-ui, sans-serif; padding: 4px 8px; border-radius: 999px; border: 1px solid var(--filet, #cbb); background: transparent; color: inherit; cursor: pointer; }
    #bascule-debug[aria-pressed="true"] { background: #1d2430; color: #9fe6a0; border-color: #1d2430; }
    #journal-debug { list-style: none; margin: 0; padding: 8px 10px; flex: 1 1 45%; min-height: 120px; overflow-y: auto; background: #1d2430; color: #d6dde8; font: 11.5px/1.45 ui-monospace, Consolas, monospace; border-top: 2px solid #9fe6a0; }
    #journal-debug[hidden] { display: none; }
    #journal-debug li { padding: 5px 0; border-bottom: 1px solid #2c3544; white-space: pre-wrap; overflow-wrap: anywhere; }
    #journal-debug .quand { color: #7f8ba0; }
    #journal-debug .genre { display: inline-block; min-width: 68px; font-weight: 700; }
    #journal-debug .calcul .genre { color: #9fe6a0; }
    #journal-debug .de .genre { color: #f2c66d; }
    #journal-debug .lancement .genre { color: #8ec5ff; }
    #journal-debug .journal .genre { color: #d9a6ff; }
    #journal-debug .erreur .genre, #journal-debug .rate { color: #ff8f8f; }
    #journal-debug .ecrit { color: #9fe6a0; }
    #journal-debug .suite { color: #f2c66d; }
    #journal-debug .avert { color: #ff8f8f; font-style: italic; }`;
  document.head.append(style);

  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.id = 'bascule-debug';
  bouton.textContent = 'debug';
  bouton.title = 'Montrer le journal des coulisses : lancements, calculs du MJ, dés. Révèle la vérité des deux camps.';
  tete.insertBefore(bouton, tete.querySelector('#replier-fil'));

  const journal = document.createElement('ol');
  journal.id = 'journal-debug';
  journal.hidden = true;
  journal.setAttribute('aria-label', 'Journal de debug');
  messages.after(journal);

  const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const heure = (q) => { const d = new Date(q); return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('fr-FR'); };
  const joueur = new URLSearchParams(location.search).get('joueur') || '';
  let minuterie = null, signature = '';

  function rendre(e) {
    const tete = `<span class="quand">${esc(heure(e.quand))}</span> <span class="genre">${esc(e.genre)}</span>`;
    if (e.genre === 'calcul') return `<li class="calcul">${tete} tour ${esc(e.tour)} — ${esc(e.commande)}\n${esc((e.lignes || []).join('\n'))}`
      + (e.changements?.length ? `\n<span class="ecrit">${esc(e.changements.map((c) => '  ✎ ' + c).join('\n'))}</span>` : '')
      + (e.suite?.length ? `\n<span class="suite">${esc(e.suite.map((c) => '  → ' + c).join('\n'))}</span>` : '') + '</li>';
    if (e.genre === 'dé') return `<li class="de">${tete} ${esc(e.formule)} → [${esc((e.des || []).join(', '))}]${e.modificateur ? ' ' + (e.modificateur > 0 ? '+' : '') + esc(e.modificateur) : ''} = ${esc(e.total)}   ${esc(e.motif)}</li>`;
    if (e.genre === 'lancement') return `<li class="lancement">${tete} ${esc(e.quoi)} — ${e.fin ? (e.ok ? 'terminé' : '<span class="rate">ÉCHEC</span>') + ' en ' + esc(e.duree_s) + ' s' : 'en cours…'}${e.erreur ? '\n' + esc(e.erreur) : ''}</li>`;
    return `<li class="${esc(e.genre)}">${tete} ${esc(e.texte)}</li>`;
  }

  async function rafraichir() {
    try {
      const r = await fetch(`/api/debug?joueur=${encodeURIComponent(joueur)}`, { cache: 'no-store' });
      if (r.status === 403) { // partie.json porte "debug": false : réservé au siège arbitre
        clearInterval(minuterie);
        journal.hidden = true;
        bouton.setAttribute('aria-pressed', 'false');
        bouton.disabled = true;
        bouton.style.opacity = '.45';
        bouton.title = "Mode debug réservé à l'arbitre pour cette partie (partie.json : \"debug\": false).";
        return;
      }
      if (!r.ok) throw new Error(`le serveur répond ${r.status} — a-t-il été relancé depuis l'ajout du mode debug ?`);
      const d = await r.json();
      const sig = `${d.entrees.length}|${d.entrees.at(-1)?.quand}|${d.etat}`;
      if (sig === signature) return;
      signature = sig;
      const enBas = journal.scrollTop + journal.clientHeight >= journal.scrollHeight - 30;
      journal.innerHTML = `<li class="avert">Mode debug : ce journal montre la vérité des deux camps. ${esc(d.etat)}</li>`
        + (d.entrees.length ? d.entrees.map(rendre).join('') : '<li>Rien encore : aucun lancement, aucun calcul, aucun dé.</li>');
      if (enBas) journal.scrollTop = journal.scrollHeight;
    } catch (err) {
      journal.innerHTML = `<li class="erreur"><span class="genre">erreur</span> ${esc(err.message)}</li>`;
      signature = '';
    }
  }

  function regler(allume) {
    bouton.setAttribute('aria-pressed', String(allume));
    journal.hidden = !allume;
    clearInterval(minuterie);
    if (allume) { signature = ''; rafraichir().then(() => { journal.scrollTop = journal.scrollHeight; }); minuterie = setInterval(rafraichir, 3000); }
    try { localStorage.setItem(CLE, allume ? '1' : '0'); } catch { /* stockage refusé : la bascule vaut pour la page */ }
  }
  bouton.addEventListener('click', () => regler(bouton.getAttribute('aria-pressed') !== 'true'));
  let memo = '0';
  try { memo = localStorage.getItem(CLE) || '0'; } catch { /* idem */ }
  regler(memo === '1');
}
