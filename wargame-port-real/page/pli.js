// Le pli au camp d'en face. Module à part : il pose son propre bloc dans le panneau, sans rien changer à page/table.js.
//
// Un souverain écrit au chef du camp adverse. Le texte est gardé par le serveur (PUT /api/pli) tant que la feuille n'est
// pas rendue ; il part avec elle, porté par un de ses cavaliers sous drapeau blanc (outils/cavaliers.mjs, plisDuTour).
// Le bloc montre aussi les plis reçus et le sort apparent des plis envoyés (GET /api/pli : rien que ce que la vue du
// camp en sait). Un pli ne change rien par lui-même : seuls les ordres comptent.

const joueur = (new URLSearchParams(location.search).get('joueur') || '').toLowerCase();
const API = '/api/pli' + location.search;
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CLE_LUS = `plis-lus:${joueur}`;

const STYLE = `
#bloc-pli { margin: 6px 0; font-size: 12.5px; line-height: 1.35; }
#bloc-pli summary .neuf { background: #a3182b; color: #fff; border-radius: 9px; padding: 0 6px; font-size: 11px; margin-left: 4px; }
#bloc-pli .pli { margin: 5px 0; padding: 6px 8px; border: 1px solid #c9b78f; border-left: 4px solid #7a5a1f; border-radius: 4px; background: color-mix(in srgb, #fffdf6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); }
#bloc-pli .pli.envoye { border-left-color: #1f4a7a; }
#bloc-pli .pli.neuf { box-shadow: 0 0 0 2px #c9a24d88; }
#bloc-pli .pli .tete { font-size: 11.5px; opacity: .8; }
#bloc-pli .pli .texte { white-space: pre-wrap; margin-top: 2px; }
#bloc-pli textarea { width: 100%; box-sizing: border-box; font: inherit; }
#bloc-pli .aide { font-size: 11.5px; opacity: .8; margin: 3px 0; }
#bloc-pli .etat { font-size: 11.5px; min-height: 1.2em; }
`;

async function appeler(methode = 'GET', corps = null) {
  const r = await fetch(API, { method: methode, cache: 'no-store', ...(corps ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : {}) });
  const j = await r.json().catch(() => ({ erreur: 'Réponse illisible.' }));
  if (!r.ok && !j.erreur) j.erreur = `Erreur ${r.status}.`;
  return j;
}

function demarrer() {
  if (!joueur || joueur === 'arbitre') return;
  const avant = document.getElementById('bloc-forces');
  if (!avant) return;
  const style = document.createElement('style'); style.textContent = STYLE; document.head.append(style);
  const bloc = document.createElement('details');
  bloc.id = 'bloc-pli'; bloc.hidden = true;
  bloc.innerHTML = '<summary>Plis du camp d\'en face <span class="neuf" hidden></span></summary><div class="recus"></div><div class="envoyes"></div>'
    + '<div class="ecrire"><label for="texte-pli"><strong>Écrire à <span class="vers"></span></strong></label>'
    + '<textarea id="texte-pli" rows="3" maxlength="1200" placeholder="Sommation, offre, trêve, sauf-conduit…"></textarea>'
    + '<p class="aide">Le pli part avec votre feuille, porté par un de vos cavaliers sous drapeau blanc : un cavalier de moins tant qu\'il n\'est pas rentré. Un pli par tour. L\'ennemi peut retenir le messager.</p><p class="etat" role="status"></p></div>';
  avant.before(bloc);
  const zone = bloc.querySelector('textarea'), elEtat = bloc.querySelector('.etat'), elNeuf = bloc.querySelector('.neuf');
  let info = null, minuterie = null, ecrit = false;

  const lus = () => { try { return new Set(JSON.parse(localStorage.getItem(CLE_LUS) || '[]')); } catch { return new Set(); } };
  const marquerLus = () => { if (info?.recus?.length) localStorage.setItem(CLE_LUS, JSON.stringify(info.recus.map((p) => p.id).slice(-40))); elNeuf.hidden = true; };
  bloc.addEventListener('toggle', () => { if (bloc.open) setTimeout(marquerLus, 1500); });

  function peindre() {
    if (!info || info.erreur) { bloc.hidden = true; return; }
    const rien = !info.possible && !info.recus.length && !info.envoyes.length;
    bloc.hidden = rien;
    if (rien) return;
    const deja = lus(), neufs = info.recus.filter((p) => !deja.has(p.id));
    elNeuf.hidden = !neufs.length; elNeuf.textContent = neufs.length ? String(neufs.length) : '';
    if (neufs.length && !bloc.open) bloc.open = true;
    bloc.querySelector('.recus').innerHTML = info.recus.slice().reverse().map((p) => `<div class="pli${deja.has(p.id) ? '' : ' neuf'}"><div class="tete">Pli de ${esc(p.de)}, reçu au tour ${esc(p.recu_au_tour)} (parti au tour ${esc(p.parti_au_tour)}) — son messager : ${esc(p.messager)}</div><div class="texte">${esc(p.texte)}</div></div>`).join('');
    bloc.querySelector('.envoyes').innerHTML = info.envoyes.slice().reverse().map((p) => `<div class="pli envoye"><div class="tete">Votre pli à ${esc(p.vers)}, parti au tour ${esc(p.parti_au_tour)} — ${esc(p.etat)}${p.arrivee_prevue != null && p.etat === 'en route' ? ` (arrivée prévue au tour ${esc(p.arrivee_prevue)}, retour au tour ${esc(p.retour_prevu)})` : ''}</div><div class="texte">${esc(p.texte)}</div></div>`).join('');
    const ecrire = bloc.querySelector('.ecrire');
    ecrire.hidden = !info.possible;
    bloc.querySelector('.vers').textContent = info.vers || "l'autre camp";
    zone.disabled = !!info.fige;
    if (document.activeElement !== zone && !ecrit) zone.value = info.brouillon || '';
    if (info.fige) elEtat.textContent = info.brouillon ? 'Ce pli part avec votre feuille de ce tour.' : info.fige;
    else if (!ecrit) elEtat.textContent = info.brouillon ? 'Pli gardé : il partira avec votre feuille.' : info.cavaliers_libres === 0 ? "Vous n'avez pas de cavalier libre : un pli écrit ce tour ne partirait pas." : '';
  }
  async function relire() { const j = await appeler().catch(() => null); if (j && !j.erreur) { info = j; peindre(); } }
  zone.addEventListener('input', () => {
    ecrit = true; elEtat.textContent = '…';
    clearTimeout(minuterie);
    minuterie = setTimeout(async () => {
      const j = await appeler('PUT', { texte: zone.value }).catch(() => ({ erreur: 'Le serveur ne répond pas.' }));
      ecrit = false;
      if (j.erreur) { elEtat.textContent = j.erreur; return; }
      info = j; elEtat.textContent = j.brouillon ? 'Pli gardé : il partira avec votre feuille.' : 'Pas de pli ce tour.';
    }, 700);
  });
  relire();
  setInterval(() => { if (!ecrit && document.visibilityState === 'visible') relire(); }, 15000);
}

demarrer();
