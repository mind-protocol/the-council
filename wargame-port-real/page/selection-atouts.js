// L'onglet d'achat des atouts, pour la page de sélection de la seconde partie.
//
// Module séparé : il s'accroche à un conteneur qu'on lui donne et ne touche à rien d'autre de la page.
// Il liste les atouts ouverts au rôle du camp (icône, prix, effet), fait désigner les choix (liste déroulante,
// ou clic sur la carte si la page sait le faire), et tient le compteur et les plafonds : un plafond fixe de points d'atouts (regles_communes.plafond_points),
// un exemplaire de chaque sauf mention, deux handicaps au plus. Les points rendus par un handicap vont à l'armée.
// Le serveur revalide toujours (outils/atouts.mjs, `resoudre`) : ici on aide, on ne fait pas foi.
//
//   import { monterOngletAtouts } from './selection-atouts.js';
//   const onglet = monterOngletAtouts(document.getElementById('atouts'), {
//     catalogue,                       // donnees/atouts.json
//     icones: '/pions/atouts/',        // dossier des icônes
//     role: 'attaquant',               // ou 'defenseur'
//     budget: 160,                     // le budget total du camp (le plafond des atouts est fixe : il n'en dépend pas)
//     cibles: {                        // ce qu'on peut désigner ; une liste absente = saisie libre
//       portes: ['La porte du Roi', …], secteurs: [{ id, nom, dedans }], rues: [{ id: 'a>b', nom }],
//       personnes_adverses: [{ id, nom }], personnes_amies: [{ id, nom }], troupes_amies: [{ id, nom }],
//       troupes_adverses: [], dragons_adverses: [{ id, nom }], types_de_troupe: [{ id, nom }] },
//     achats: [],                      // (facultatif) achats déjà faits, même forme que lireAchats()
//     designer: async (genre, spec) => valeur | null,   // (facultatif) faire désigner sur la carte ; null = abandon
//     surChangement: (achats, comptes) => {},           // appelé à chaque changement
//   });
//   onglet.lireAchats()   → [{ atout, quantite?, choix? }]   la liste à mettre dans le fichier d'achats du camp
//   onglet.comptes()      → { budget, plafond, atouts, handicaps, points_rendus, reste_pour_l_armee, erreurs: [] }

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LISTE = { porte: 'portes', secteur: 'secteurs', rue: 'rues', 'personne-adverse': 'personnes_adverses', 'personne-amie': 'personnes_amies', 'troupe-amie': 'troupes_amies', 'troupe-adverse': 'troupes_adverses', 'dragon-adverse': 'dragons_adverses' };
const SUR_CARTE = ['porte', 'secteur', 'rue', 'leurre'];

export function monterOngletAtouts(conteneur, { catalogue, icones = '/pions/atouts/', role, budget, cibles = {}, achats = [], designer = null, surChangement = null }) {
  styles();
  const RC = catalogue.regles_communes, ouverts = catalogue.atouts.filter((a) => a.camps.includes(role));
  // l'état : pour chaque atout, une quantité (0 = pas pris) et ses choix
  const etat = new Map(ouverts.map((a) => [a.id, { q: 0, choix: {} }]));
  for (const x of achats) { const e = etat.get(x.atout); if (e) { e.q += x.quantite ?? 1; Object.assign(e.choix, x.choix || {}); } }

  const options = (spec) => {
    const l = cibles[LISTE[spec.genre]];
    if (!l) return null;
    return l.filter((x) => typeof x === 'string' || spec.filtre !== 'dedans' || x.dedans !== false).map((x) => (typeof x === 'string' ? { id: x, nom: x } : x));
  };
  function comptes() {
    let atouts = 0, rendus = 0, handicaps = 0;
    const erreurs = [];
    for (const a of ouverts) {
      const e = etat.get(a.id);
      if (!e.q) continue;
      if (a.prix < 0) { rendus += -a.prix * e.q; handicaps += e.q; } else atouts += a.prix * e.q;
      if (e.q > a.max) erreurs.push(`${a.nom} : ${a.max} au plus`);
      for (const c of a.choix) {
        const v = e.choix[c.cle], n = c.nombre || 1, donnes = v == null ? 0 : n > 1 ? [].concat(v).filter((x) => x && (typeof x !== 'object' || (x.type && x.secteur))).length : v === '' ? 0 : 1;
        if (donnes < n && !c.facultatif) erreurs.push(`${a.nom} : désigner ${c.libelle.toLowerCase()}`);
        if (n > 1 && donnes === n && new Set([].concat(v).map((x) => JSON.stringify(x))).size < n) erreurs.push(`${a.nom} : deux fois la même cible`);
      }
    }
    const plafond = RC.plafond_points ?? 30;
    if (atouts > plafond) erreurs.push(`Atouts : ${atouts} points pour un plafond de ${plafond}`);
    if (handicaps > RC.handicaps_max) erreurs.push(`${RC.handicaps_max} handicaps au plus`);
    return { budget, plafond, atouts, handicaps, points_rendus: rendus, reste_pour_l_armee: budget - atouts + rendus, erreurs };
  }
  function lireAchats() {
    const l = [];
    for (const a of ouverts) {
      const e = etat.get(a.id);
      if (!e.q) continue;
      const choix = Object.fromEntries(Object.entries(e.choix).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.filter(Boolean).length)));
      l.push({ atout: a.id, ...(a.max > 1 ? { quantite: e.q } : {}), ...(Object.keys(choix).length ? { choix } : {}) });
    }
    return l;
  }

  // ---- le dessin d'un choix : une liste par cible à désigner, et le bouton « sur la carte » si la page sait le faire
  function champ(a, c, i, valeur) {
    const cle = `data-a="${a.id}" data-c="${c.cle}" data-i="${i}"`;
    if (c.genre === 'leurre') {
      const types = cibles.types_de_troupe || [], secteurs = cibles.secteurs || [], v = valeur || {};
      return `<span class="deux"><select ${cle} data-k="type"><option value="">— quelle troupe feindre —</option>${types.map((t) => `<option value="${esc(t.id)}"${v.type === t.id ? ' selected' : ''}>${esc(t.nom)}</option>`).join('')}</select>`
        + `<select ${cle} data-k="secteur"><option value="">— où —</option>${secteurs.map((s) => `<option value="${esc(s.id)}"${v.secteur === s.id ? ' selected' : ''}>${esc(s.nom)}</option>`).join('')}</select></span>`;
    }
    const l = options(c);
    if (!l) return `<input ${cle} type="text" value="${esc(valeur || '')}" placeholder="${c.facultatif ? 'tiré au sort si vide' : 'à désigner'}">`;
    return `<select ${cle}><option value="">${c.facultatif ? '— tiré au sort —' : '— choisir —'}</option>${l.map((x) => `<option value="${esc(x.id)}"${valeur === x.id ? ' selected' : ''}>${esc(x.nom)}</option>`).join('')}</select>`;
  }
  function ligne(a) {
    const e = etat.get(a.id), pris = e.q > 0, c = comptes();
    const tropCher = !pris && a.prix > 0 && c.atouts + a.prix > c.plafond, tropDeHandicaps = !pris && a.prix < 0 && c.handicaps >= RC.handicaps_max;
    const prix = a.prix < 0 ? `<span class="prix rend">rend ${-a.prix}</span>` : `<span class="prix">${a.prix} pt${a.prix > 1 ? 's' : ''}${a.max > 1 ? ' la part' : ''}</span>`;
    const prise = a.max > 1
      ? `<span class="parts"><button type="button" data-a="${a.id}" data-q="-1"${e.q ? '' : ' disabled'}>−</button><b>${e.q}</b><button type="button" data-a="${a.id}" data-q="1"${e.q >= a.max || c.atouts + a.prix > c.plafond ? ' disabled' : ''}>+</button><small>sur ${a.max}</small></span>`
      : `<label class="prendre"><input type="checkbox" data-a="${a.id}" data-prendre${pris ? ' checked' : ''}${tropCher || tropDeHandicaps ? ' disabled' : ''}> ${pris ? 'pris' : 'prendre'}</label>`;
    const choix = pris && a.choix.length ? `<div class="choix">${a.choix.map((ch) => {
      const n = ch.nombre || 1, v = e.choix[ch.cle];
      const champs = Array.from({ length: n }, (_, i) => champ(a, ch, i, n > 1 ? (v || [])[i] : v)).join('');
      const carte = designer && SUR_CARTE.includes(ch.genre) ? `<button type="button" class="carte" data-a="${a.id}" data-c="${ch.cle}" data-carte>sur la carte</button>` : '';
      return `<div><span class="quoi">${esc(ch.libelle)}</span>${champs}${carte}</div>`;
    }).join('')}</div>` : '';
    const frein = tropCher ? '<small class="frein">dépasse le plafond</small>' : tropDeHandicaps ? '<small class="frein">deux handicaps au plus</small>' : '';
    return `<li class="${pris ? 'pris' : ''}${a.prix < 0 ? ' handicap' : ''}${tropCher || tropDeHandicaps ? ' ferme' : ''}"><img src="${icones}${a.marque.icone}.svg" alt="" width="58" height="58"><div class="corps"><div class="tete"><b>${esc(a.nom)}</b>${prix}${frein}</div><p>${esc(a.resume)}</p><details><summary>La règle</summary><p>${esc(a.regle)}</p></details>${choix}</div><div class="prise">${prise}</div></li>`;
  }
  function peindre() {
    const c = comptes(), part = c.plafond ? Math.min(100, (c.atouts / c.plafond) * 100) : 0;
    conteneur.innerHTML = `<div class="atouts-onglet">
<div class="compteur"><div><b class="${c.atouts > c.plafond ? 'trop' : ''}">${c.atouts}</b> / ${c.plafond} points d'atouts <small>(plafond fixe ; budget de ${c.budget})</small><div class="jauge"><i style="width:${part}%"></i></div></div>
<div><b class="${c.handicaps > RC.handicaps_max ? 'trop' : ''}">${c.handicaps}</b> / ${RC.handicaps_max} handicaps${c.points_rendus ? ` <small>rendent ${c.points_rendus} points</small>` : ''}</div>
<div>Reste pour l'armée : <b>${c.reste_pour_l_armee}</b></div></div>
${c.erreurs.length ? `<ul class="erreurs">${c.erreurs.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
<p class="note">Un atout est une situation de départ, secrète pour l'adversaire : il ne l'apprend que lorsqu'elle joue. Un exemplaire de chaque, sauf mention.</p>
${Object.entries(catalogue.familles).map(([fid, fnom]) => { const l = ouverts.filter((a) => a.famille === fid); return l.length ? `<h3>${esc(fnom)}</h3><ul class="liste">${l.map(ligne).join('')}</ul>` : ''; }).join('')}
</div>`;
    surChangement?.(lireAchats(), c);
  }
  const poserChoix = (a, cle, i, valeur, k = null) => {
    const spec = catalogue.atouts.find((x) => x.id === a).choix.find((x) => x.cle === cle), e = etat.get(a), n = spec.nombre || 1;
    if (n > 1) { const t = [...(e.choix[cle] || Array(n).fill(null))]; t[i] = k ? { ...(t[i] || {}), [k]: valeur } : valeur || null; e.choix[cle] = t; }
    else e.choix[cle] = valeur;
  };
  conteneur.addEventListener('change', (ev) => {
    const t = ev.target, a = t.dataset.a;
    if (!a) return;
    if ('prendre' in t.dataset) { const e = etat.get(a); e.q = t.checked ? 1 : 0; if (!t.checked) e.choix = {}; }
    else if (t.dataset.c) poserChoix(a, t.dataset.c, Number(t.dataset.i), t.value, t.dataset.k || null);
    peindre();
  });
  conteneur.addEventListener('click', async (ev) => {
    const t = ev.target.closest('button');
    if (!t?.dataset.a) return;
    const a = t.dataset.a, e = etat.get(a);
    if (t.dataset.q) { e.q = Math.max(0, e.q + Number(t.dataset.q)); return peindre(); }
    if ('carte' in t.dataset && designer) {
      const spec = catalogue.atouts.find((x) => x.id === a).choix.find((x) => x.cle === t.dataset.c), n = spec.nombre || 1;
      t.textContent = 'cliquez sur la carte…'; t.disabled = true;
      for (let i = 0; i < n; i++) {
        const v = await designer(spec.genre === 'leurre' ? 'secteur' : spec.genre, { ...spec, rang: i + 1, sur: n });
        if (v == null) break;
        poserChoix(a, spec.cle, i, v, spec.genre === 'leurre' ? 'secteur' : null);
      }
      peindre();
    }
  });
  peindre();
  return { lireAchats, comptes, peindre };
}

let stylesPoses = false;
function styles() {
  if (stylesPoses) return; stylesPoses = true;
  const s = document.createElement('style');
  s.textContent = `.atouts-onglet{font:14px/1.45 system-ui,sans-serif;color:#e8e4da}
.atouts-onglet h3{font:600 15px Georgia,serif;margin:18px 0 8px;padding-bottom:4px;border-bottom:1px solid #3a3f49}
.atouts-onglet .compteur{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:8px 26px;align-items:center;background:#1d2026;border:1px solid #454c59;border-radius:8px;padding:9px 14px}
.atouts-onglet .compteur b{font-size:18px}.atouts-onglet .compteur small{color:#a9a391}.atouts-onglet .trop{color:#ff6b5e}
.atouts-onglet .jauge{height:5px;background:#2c313a;border-radius:3px;margin-top:4px;min-width:200px}.atouts-onglet .jauge i{display:block;height:100%;background:#d9a92b;border-radius:3px}
.atouts-onglet .erreurs{margin:8px 0 0;padding:6px 12px 6px 28px;background:#3a1d1b;border:1px solid #7a3a33;border-radius:7px;color:#ffb9a8}
.atouts-onglet .note{color:#a9a391;margin:10px 0 0;max-width:780px}
.atouts-onglet ul.liste{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}
.atouts-onglet ul.liste>li{display:flex;gap:12px;align-items:flex-start;background:#1d2026;border:1px solid #2c313a;border-radius:8px;padding:9px 12px}
.atouts-onglet ul.liste>li.pris{border-color:#d9a92b;background:#25221a}.atouts-onglet ul.liste>li.handicap.pris{border-color:#c0473c;background:#2a1c1a}.atouts-onglet ul.liste>li.ferme{opacity:.55}
.atouts-onglet .corps{flex:1;min-width:0}.atouts-onglet .tete{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline}.atouts-onglet .tete b{font:600 15.5px Georgia,serif}
.atouts-onglet .prix{font-weight:600;font-size:12.5px;color:#16181c;background:#d9a92b;border-radius:10px;padding:0 8px}.atouts-onglet .prix.rend{background:#c0473c;color:#fff1ea}
.atouts-onglet .frein{color:#ffb347}.atouts-onglet p{margin:3px 0 0}.atouts-onglet details{margin-top:3px;color:#a9a391}.atouts-onglet summary{cursor:pointer;font-size:12.5px}
.atouts-onglet .choix{margin-top:7px;padding-top:7px;border-top:1px dashed #454c59;display:flex;flex-direction:column;gap:6px}
.atouts-onglet .choix>div{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.atouts-onglet .quoi{color:#a9a391;font-size:12.5px;flex-basis:100%}
.atouts-onglet select,.atouts-onglet input[type=text],.atouts-onglet button{font:inherit;color:inherit;background:#2c313a;border:1px solid #454c59;border-radius:5px;padding:3px 7px;max-width:100%}
.atouts-onglet button{cursor:pointer}.atouts-onglet button:disabled{opacity:.45;cursor:default}.atouts-onglet button.carte{border-color:#d9a92b}
.atouts-onglet .deux{display:inline-flex;gap:4px;flex-wrap:wrap}.atouts-onglet .prise{flex:none;white-space:nowrap;padding-top:2px}
.atouts-onglet .prendre{cursor:pointer}.atouts-onglet .parts{display:inline-flex;gap:6px;align-items:center}.atouts-onglet .parts small{color:#a9a391}`;
  document.head.appendChild(s);
}
