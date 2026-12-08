// La page : dessine le plateau, propose les coups permis, montre la prévision avant de valider.
// Les règles sont dans /regles.mjs, l'adversaire dans /ia.mjs ; ici, seulement l'affichage et les clics.
import { creerMoteur, hasard } from '/regles.mjs';
import { creerIA, ARCHETYPES } from '/ia.mjs';

const json = (u) => fetch(u).then((r) => r.json());
const [R, carteJson] = await Promise.all([json('/reglages.json'), json('/carte.json')]);
const m = creerMoteur(carteJson, R), ia = creerIA(m), T = R.types;
const SVG = 'http://www.w3.org/2000/svg', MEMOIRE = 'wargame-hex-v1';
const svg = document.getElementById('carte'), panneau = document.getElementById('panneau'), bulle = document.getElementById('bulle');
const MODES = { attaquer: 'Attaquer', tirer: 'Tirer', bruler: 'Brûler', intimider: 'Intimider', belier: 'Bélier', sommer: 'Sommer' };
const TERRAINS = { eau: 'eau', campagne: 'hors les murs', ville: 'ville', rempart: 'mur d\'enceinte', porte: 'porte', chateau: 'château' };

let e, ui = { sel: null, mode: 'attaquer', aPoser: null, depuis: 0 };
function nouvelle(armee = []) { e = m.nouvelEtat(Math.floor(Math.random() * 1e9)); e.armee = armee; e.reste = []; e.souvenirs = {}; ui = { sel: null, mode: 'attaquer', aPoser: null, depuis: 0 }; }
try { e = JSON.parse(localStorage.getItem(MEMOIRE)); } catch { e = null; }
if (!e || !e.unites) nouvelle(); else if (e.phase === 'placement') ui.aPoser = e.reste[0] || null;
const sauver = () => localStorage.setItem(MEMOIRE, JSON.stringify(e));
const el = (nom, attrs = {}, parent = svg, texte) => { const n = document.createElementNS(SVG, nom); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (texte != null) n.textContent = texte; parent.appendChild(n); return n; };
const P = (h) => [h.x, -h.y];
const coins = (h, r = m.rayon) => [0, 1, 2, 3, 4, 5].map((i) => { const a = (Math.PI / 180) * (30 + 60 * i); return `${(h.x + r * Math.cos(a)).toFixed(0)},${(-h.y + r * Math.sin(a)).toFixed(0)}`; }).join(' ');
const xs = m.hexs.map((h) => h.x), ys = m.hexs.map((h) => -h.y), MARGE = m.rayon + 20;
svg.setAttribute('viewBox', `${Math.min(...xs) - MARGE} ${Math.min(...ys) - MARGE} ${Math.max(...xs) - Math.min(...xs) + 2 * MARGE} ${Math.max(...ys) - Math.min(...ys) + 2 * MARGE}`);

const toutVoir = () => e.phase === 'fin';
const selection = () => (ui.sel ? m.unite(e, ui.sel) : null);
function souvenirs(vues) {
  for (const u of e.unites) if (u.camp === 'def' && m.estVue(e, u, 'att', vues)) e.souvenirs[u.id] = { hex: u.hex, type: u.type, pv: u.pv };
  for (const [id, s] of Object.entries(e.souvenirs)) { const u = m.unite(e, id); if (!u || (vues.has(s.hex) && u.hex !== s.hex)) delete e.souvenirs[id]; }
}

// ---- le plateau -----------------------------------------------------------------------------
function pion(u, classes = '') {
  const h = m.par.get(u.hex), [x, y] = P(h), t = T[u.type];
  const fait = e.phase === 'jeu' && u.camp === e.camp && u.aAgi;
  const g = el('g', { class: `pion ${u.camp} ${classes} ${fait ? 'fait' : ''} ${u.ebranle ? 'ebranle' : ''}` });
  if (t.vol) { el('circle', { cx: x + 98, cy: y - 98, r: 92 }, g); el('text', { class: 'signe', x: x + 98, y: y - 108, style: 'font-size:100px' }, g, t.signe); el('text', { class: 'pv', x: x + 98, y: y - 38, style: 'font-size:70px' }, g, u.pv); }
  else if (t.nef) { el('ellipse', { cx: x, cy: y + 96, rx: 170, ry: 78 }, g); el('text', { class: 'pv', x: x + 110, y: y + 100, style: 'font-size:76px' }, g, u.pv); el('text', { class: 'signe', x: x - 100, y: y + 96, style: 'font-size:84px' }, g, t.signe); }
  else {
    const dy = u.aBord ? -46 : 0;
    el('rect', { x: x - 108, y: y - 108 + dy, width: 216, height: 216, rx: 30 }, g);
    el('text', { class: 'signe', x, y: y - 30 + dy }, g, t.signe); el('text', { class: 'pv', x, y: y + 62 + dy }, g, u.pv);
    if (u.retranche) el('text', { class: 'etat', x: x - 72, y: y - 68 + dy }, g, '▲');
  }
  return g;
}
function dessiner() {
  svg.replaceChildren();
  const vues = toutVoir() ? new Set(m.hexs.map((h) => h.k)) : m.visibles(e, 'att');
  if (e.phase === 'jeu') souvenirs(vues);
  for (const h of m.hexs) el('polygon', { class: `hex ${h.terrain} ${vues.has(h.k) || e.phase !== 'jeu' ? '' : 'brume'}`, points: coins(h), 'data-k': h.k });
  for (const h of m.hexs) if (h.terrain === 'porte') { const [x, y] = P(h); el('text', { class: 'texte-hex clair', x, y: y + 178 }, svg, e.portes[h.k] > 0 ? `porte ${e.portes[h.k]}` : 'ouverte'); }
  // le Donjon Rouge : son cœur, et sa porte sur une arête
  el('polygon', { class: 'coeur', points: coins(m.par.get(m.donjon.coeur), m.rayon - 22) });
  { const [a, b] = m.donjon.porte.map((k) => P(m.par.get(k))), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy), px = (-dy / n) * m.rayon * 0.42, py = (dx / n) * m.rayon * 0.42;
    el('line', { class: 'porte-donjon', x1: mx - px, y1: my - py, x2: mx + px, y2: my + py, stroke: e.porteDonjon > 0 ? '#2a1d12' : '#ffd76a' });
    el('text', { class: 'texte-hex clair', x: mx, y: my + 24, style: 'font-size:80px;opacity:1' }, svg, e.porteDonjon > 0 ? e.porteDonjon : ''); }
  // les marques : zone de placement, déplacements, cibles
  const u = selection();
  if (e.phase === 'placement' && ui.aPoser) for (const k of m.zonePlacement(e, ui.aPoser)) el('polygon', { class: 'marque zone', points: coins(m.par.get(k), m.rayon - 14) });
  if (u && e.phase === 'jeu' && e.camp === 'att') {
    el('polygon', { class: 'marque choisi', points: coins(m.par.get(u.hex), m.rayon - 12) });
    for (const [k, d] of m.deplacements(e, u)) { const [x, y] = P(m.par.get(k)); el('circle', { class: `marque dest ${d.escalade ? 'escalade' : ''}`, cx: x, cy: y, r: 44 }); }
  }
  // les pions : nefs, troupes, dragons ; puis les souvenirs de ce qu'on ne voit plus
  const rang = (x) => (T[x.type].nef ? 0 : T[x.type].vol ? 2 : 1);
  for (const x of [...e.unites].sort((a, b) => rang(a) - rang(b))) if (toutVoir() || m.estVue(e, x, 'att', vues)) pion(x);
  if (!toutVoir()) for (const [id, s] of Object.entries(e.souvenirs)) { const x = m.unite(e, id); if (x && !m.estVue(e, x, 'att', vues)) pion({ ...x, hex: s.hex, pv: s.pv + ' ?', ebranle: false, retranche: false, aBord: null }, 'souvenir'); }
  if (u && e.phase === 'jeu' && e.camp === 'att') {
    const a = m.actions(e, u)[ui.mode];
    if (a) for (const c of a.keys()) { const k = ui.mode === 'belier' ? c : m.unite(e, c).hex; el('polygon', { class: 'marque cible', points: coins(m.par.get(k), m.rayon - 30) }); }
  }
}

// ---- le panneau -----------------------------------------------------------------------------
const h = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fiche = (id) => { const t = T[id]; return `coût ${t.cout} · ${t.pv} pas` + (t.force ? ` · force ${t.force}` : '') + ` · mouvement ${t.mouv}` + (t.tir ? ` · tir à ${t.tir.portee} cases${t.tir.cibles === 'ciel-eau' ? ' (dragons, nefs)' : ''}` : '') + (t.sape ? ' · bélier ×2, échelles' : '') + (t.nef ? ' · porte une troupe' : '') + (t.vol ? ' · brûle, intimide' : '') + (t.monte ? ' · ni mur ni escalade' : ''); };
function tableCombat() {
  const s = R.combat.seuils, rs = R.combat.resultats;
  const col = (i) => (i === 0 ? `moins de ${s[0]}` : i === s.length ? `${s[i - 1]} et plus` : `${s[i - 1]} à ${s[i]}`);
  return `<details><summary>Table de combat et crans</summary><table><tr><th>Rapport</th><th>Résultat</th><th>Assaillant</th><th>Cible</th></tr>` + rs.map((r, i) => `<tr><td>${col(i)}</td><td>${r.nom}</td><td>−${r.att}</td><td>−${r.def}${r.recul ? ', recule' : ''}</td></tr>`).join('') + `</table>
  <p class="discret">Force = pas × force. On part de la ligne du rapport, puis on monte ou descend d'un cran par bonus ou malus : mur ${R.combat.crans.mur} (${R.combat.crans.mur_avec_sapeurs} avec des sapeurs), porte fermée ${R.combat.crans.porte}, retranché ${R.combat.crans.retranche}, depuis un bateau ${R.combat.crans.depuis_bateau}, ennemi ébranlé +${R.combat.crans.ebranle}, +${R.combat.crans.flanc_par_unite} par unité en plus de la première (${R.combat.crans.flanc_max} au plus).</p></details>`;
}
function journal() {
  const l = e.journal.map((x, i) => ({ ...x, i })).filter((x) => x.vu || toutVoir()).reverse().slice(0, 60);
  return `<h2>Journal</h2><div id="journal">` + l.map((x) => `<div class="${x.camp}"><span class="tour">t${x.tour}</span>${x.i >= ui.depuis ? '<b>' : ''}${h(x.texte)}${x.i >= ui.depuis ? '</b>' : ''}</div>`).join('') + `</div>`;
}
function peindrePanneau() {
  let s = '';
  if (e.phase === 'composition') {
    const cout = m.coutArmee(e.armee), err = e.armee.length ? m.armeeValide('att', e.armee) : 'Choisis tes troupes.';
    s += `<h1>Ton armée</h1><p class="discret">Tu attaques Port-Réal. ${R.budget.att} points à dépenser ; le défenseur en a ${R.budget.def}, et tu ne sais pas ce qu'il a pris.</p>`;
    for (const [id, t] of Object.entries(T)) if (t.camps.includes('att')) s += `<div class="ligne"><span class="signe">${t.signe}</span><span>${t.nom}<small>${fiche(id)}</small></span><span class="compte"><button data-moins="${id}">−</button><b>${e.armee.filter((x) => x === id).length}</b><button data-plus="${id}">+</button></span></div>`;
    s += `<p><b>${cout} / ${R.budget.att} points</b>${err ? ` — <span class="discret">${h(err)}</span>` : ''}</p><div class="rang"><button data-faire="conseil">Armée type</button><button data-faire="vider">Vider</button><button class="principal" data-faire="placer" ${err ? 'disabled' : ''}>Placer l'armée</button></div>`;
    s += `<p class="discret"><a href="/REGLES.md" target="_blank" style="color:#e2b23c">Lire les règles</a> (dix minutes).</p>`;
  } else if (e.phase === 'placement') {
    const types = [...new Set(e.reste)];
    s += `<h1>Placement secret</h1><p class="discret">Pose chaque unité hors les murs, à deux cases au moins de l'enceinte (zone claire). Une troupe posée sur une escadre embarque. Un clic sur une unité posée la reprend.</p><div class="rang">`;
    for (const id of types) s += `<button data-poser="${id}" class="${ui.aPoser === id ? 'actif' : ''}">${T[id].signe} ${T[id].nom} × ${e.reste.filter((x) => x === id).length}</button>`;
    s += `</div><div class="rang"><button data-faire="auto" ${e.reste.length ? '' : 'disabled'}>Placement automatique</button><button class="principal" data-faire="commencer" ${e.reste.length ? 'disabled' : ''}>Lancer l'assaut</button></div><div class="rang"><button data-faire="composer">Revoir l'armée</button></div>`;
  } else {
    if (e.phase === 'fin') s += `<div class="bandeau ${e.vainqueur}">${e.vainqueur === 'att' ? (e.amere ? 'Victoire amère : le Donjon est pris, la ville a brûlé.' : 'Victoire : le Donjon Rouge est pris.') : 'Défaite : le Donjon Rouge tient.'}</div><p>Le défenseur jouait : <b>${ARCHETYPES[e.archetype].nom}</b>. Tour ${e.tour} sur ${R.tours}.</p><div class="rang"><button class="principal" data-faire="rejouer">Rejouer (même armée à retoucher)</button></div>`;
    else s += `<h1>Tour ${e.tour} sur ${R.tours}</h1><p class="discret">Objectif : une troupe sur le cœur du Donjon Rouge (case cerclée d'or). Feu dans les murs : ${e.feu} sur ${R.dragon.feu_amer}.</p>`;
    const u = selection();
    if (e.phase === 'jeu') {
      if (u) {
        const t = T[u.type], a = m.actions(e, u);
        s += `<h2>${t.signe} ${t.nom}</h2><p>${u.pv} pas sur ${t.pv}` + (t.force ? ` · force ${m.force(u)}` : '') + ` · ${u.aBouge ? 'a bougé' : `mouvement ${t.mouv}`}${u.aAgi ? ' · a agi' : ''}${u.ebranle ? ' · <b>ébranlée</b> (ne peut pas attaquer ce tour)' : ''}${u.retranche ? ' · retranchée' : ''}${u.aBord ? ' · à bord' : ''}</p><div class="rang">`;
        for (const [id, nom] of Object.entries(MODES)) if (a[id].size || ui.mode === id) s += `<button data-mode="${id}" class="${ui.mode === id ? 'actif' : ''}">${nom} (${a[id].size})</button>`;
        s += `<button data-faire="retrancher" ${a.retrancher ? '' : 'disabled'}>Se retrancher</button></div>`;
      } else s += `<h2>Aucune unité choisie</h2><p class="discret">Clique une de tes unités. Points bleus : où elle peut aller (orange : par escalade). Cercles rouges : ce qu'elle peut viser.</p>`;
      s += `<div id="prevision" class="discret">Survole une cible pour voir le résultat avant de valider.</div><div class="rang"><button class="principal" data-faire="fin">Fin du tour</button><button data-faire="abandon">Nouvelle partie</button></div>`;
    }
    s += journal() + tableCombat();
  }
  panneau.innerHTML = s;
}
function rendu() { dessiner(); peindrePanneau(); sauver(); }

// ---- les clics ------------------------------------------------------------------------------
function cibleEn(u, k) {
  const a = m.actions(e, u);
  for (const mode of ui.mode === 'attaquer' ? ['attaquer'] : [ui.mode, 'attaquer']) {
    if (mode === 'belier') { if (a.belier.has(k)) return { mode, cle: k, prev: a.belier.get(k) }; continue; }
    for (const x of e.unites) if (x.hex === k && a[mode].has(x.id)) return { mode, cle: x.id, prev: a[mode].get(x.id) };
  }
  return null;
}
function modeParDefaut(u) { const a = m.actions(e, u), t = T[u.type]; return t.vol ? 'bruler' : t.tir && a.tirer.size ? 'tirer' : !a.attaquer.size && a.sommer.size ? 'sommer' : !a.attaquer.size && a.belier.size ? 'belier' : 'attaquer'; }
function clicHex(k) {
  if (e.phase === 'placement') {
    if (ui.aPoser && m.poser(e, ui.aPoser, k)) { e.reste.splice(e.reste.indexOf(ui.aPoser), 1); if (!e.reste.includes(ui.aPoser)) ui.aPoser = e.reste[0] || null; }
    else { const pris = e.unites.filter((x) => x.camp === 'att' && x.hex === k); if (pris.length) { e.unites = e.unites.filter((x) => !pris.includes(x)); for (const x of pris) e.reste.push(x.type); ui.aPoser = pris[0].type; } }
    return rendu();
  }
  if (e.phase !== 'jeu' || e.camp !== 'att') return;
  const u = selection();
  if (u) {
    const c = cibleEn(u, k);
    if (c) { ui.depuis = e.journal.length; m.executer(e, u.id, c.mode, c.cle); if (!m.unite(e, u.id)) ui.sel = null; return rendu(); }
    if (m.deplacements(e, u).has(k)) { ui.depuis = e.journal.length; m.deplacer(e, u.id, k); ui.mode = modeParDefaut(u); return rendu(); }
  }
  const miens = e.unites.filter((x) => x.camp === 'att' && x.hex === k);
  if (miens.length) { const i = miens.findIndex((x) => x.id === ui.sel); const x = miens[(i + 1) % miens.length]; ui.sel = x.id; ui.mode = modeParDefaut(x); } else ui.sel = null;
  rendu();
}
function survol(k) {
  const hx = m.par.get(k), vues = toutVoir() ? null : m.visibles(e, 'att');
  const ici = e.unites.filter((x) => x.hex === k && (!vues || m.estVue(e, x, 'att', vues)));
  bulle.textContent = `${hx.nom && hx.terrain !== 'eau' && hx.terrain !== 'campagne' ? hx.nom + ' — ' : ''}${TERRAINS[hx.terrain]}` + (hx.terrain === 'porte' ? ` (solidité ${e.portes[k]})` : '') + (k === m.donjon.coeur ? ' — le cœur du Donjon, l\'objectif' : '') + (ici.length ? ' · ' + ici.map((x) => `${T[x.type].nom} ${x.camp === 'att' ? 'à nous' : 'ennemie'} (${x.pv})`).join(', ') : '');
  const p = document.getElementById('prevision'), u = selection();
  if (!p || !u) return;
  const c = cibleEn(u, k), d = m.deplacements(e, u).get(k);
  p.classList.toggle('discret', !c);
  p.textContent = c ? `${MODES[c.mode]} — ${c.prev.texte}` + (c.prev.part?.length > 1 ? ` Attaquent ensemble : ${c.prev.part.map((id) => T[m.unite(e, id).type].nom).join(', ')}.` : '') : d ? (d.escalade ? 'Escalade à vide : prend tout le tour de l\'unité (ni autre mouvement ni action).' : d.debarque ? 'Débarquement.' : `Déplacement de ${d.cout} case(s).`) : 'Survole une cible pour voir le résultat avant de valider.';
}
svg.addEventListener('click', (ev) => { const k = ev.target.getAttribute?.('data-k'); if (k) clicHex(k); });
svg.addEventListener('pointermove', (ev) => { const k = ev.target.getAttribute?.('data-k'); if (k) survol(k); });
panneau.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.plus) { e.armee.push(d.plus); if (m.coutArmee(e.armee) > R.budget.att || (T[d.plus].max && e.armee.filter((x) => x === d.plus).length > T[d.plus].max)) e.armee.pop(); }
  if (d.moins) { const i = e.armee.lastIndexOf(d.moins); if (i >= 0) e.armee.splice(i, 1); }
  if (d.poser) ui.aPoser = d.poser;
  if (d.mode) ui.mode = d.mode;
  if (d.faire === 'conseil') e.armee = [...ia.ARMEE_ESSAI];
  if (d.faire === 'vider') e.armee = [];
  if (d.faire === 'placer') { e.phase = 'placement'; e.unites = []; e.reste = [...e.armee]; ia.placerDefense(e, hasard(e.graine)); ui.aPoser = e.reste[0]; }
  if (d.faire === 'composer') { e.phase = 'composition'; e.unites = []; }
  if (d.faire === 'auto') { ia.placerAttaque(e, e.reste, hasard(e.graine + 1)); e.reste = []; ui.aPoser = null; }
  if (d.faire === 'commencer') { m.commencer(e); ui.sel = null; }
  if (d.faire === 'retrancher' && ui.sel) m.executer(e, ui.sel, 'retrancher');
  if (d.faire === 'fin') { ui.depuis = e.journal.length; ui.sel = null; m.finDeTour(e); if (e.phase === 'jeu') { ia.jouerDefense(e); m.finDeTour(e); } }
  if (d.faire === 'abandon' && confirm('Abandonner cette partie ?')) nouvelle(e.armee);
  if (d.faire === 'rejouer') nouvelle(e.armee);
  rendu();
});
window.partie = () => e; window.moteur = m; window.adversaire = ia;   // pour regarder l'état depuis la console
rendu();
