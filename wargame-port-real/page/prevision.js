// La prévision : « dans une heure, dans deux heures, où seront mes troupes ? » Un groupe de trois boutons dans la
// barre de la carte (− · H+n · +) avance une horloge d'essai ; la carte montre alors, pour chaque troupe qui a un
// ordre de marche (les nôtres, ceux de notre lieutenant, ceux des tours passés qui courent encore) :
//   - le chemin déjà fait à cette heure-là, en trait plein, et ce qui reste, en pointillé ;
//   - un pion fantôme là où elle sera ;
//   - ⚔ là où elle arrive au contact d'un ennemi REPÉRÉ, à sa dernière place connue. Elle s'y arrête.
//
// Ce n'est qu'une estimation offerte au joueur, comme les axes de page/trajets.js dont elle reprend les durées :
// l'arbitre reste maître des mouvements. Elle ne sait rien des ordres ennemis (un ennemi est supposé immobile),
// ne compte ni la fatigue ni la colère des rues, et laisse sur place une troupe qui attend un signal ou une condition.
// Rien n'est écrit ni envoyé : c'est un dessin, que « maintenant » efface.
//
// Appelé par table.js : creerPrevision({ carte, svg, outils, unite, dureeTour, rayonContact, lot, ennemis }), puis
// maj() à chaque dessin de la carte.
//   lot()     → [{ id, nom, trace: [[x, y]…], heures, retard, quand, couleur, par, suite }]
//   ennemis() → [{ nom, x, y }]

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fr = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

// Le moment écrit sur l'ordre, en heures depuis le début du tour. null : on ne peut pas le dire (signal, condition).
export function retardDe(quand, dureeTour) {
  const t = String(quand || '').toLowerCase();
  const d = dureeTour || 1;
  if (!t || /imm[ée]diat|d[èe]s (le d[ée]but|la r[ée]ception|r[ée]ception)|sans d[ée]lai|tout de suite/.test(t)) return 0;
  if (/signal|condition|d[èe]s que|quand |lorsque|si /.test(t)) return null;
  if (/mi-tour|midi/.test(t)) return d / 2;
  if (/deuxi[èe]me heure/.test(t)) return 1;
  if (/fin de tour|nuit tomb[ée]e/.test(t)) return d;
  if (/matin[ée]e/.test(t)) return d / 6;
  if (/apr[èe]s-midi/.test(t)) return (d * 2) / 3;
  if (/cr[ée]puscule/.test(t)) return (d * 11) / 12;
  return 0;
}

// Le point d'une ligne brisée à la fraction f de sa longueur, et la ligne coupée là : [point, fait, reste].
export function couper(trace, f) {
  if (f <= 0) return [trace[0], [trace[0]], trace];
  if (f >= 1) return [trace[trace.length - 1], trace, [trace[trace.length - 1]]];
  let reste = longueur(trace) * f;
  for (let i = 1; i < trace.length; i++) {
    const a = trace[i - 1], b = trace[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (reste <= l && l > 0) {
      const p = [a[0] + ((b[0] - a[0]) * reste) / l, a[1] + ((b[1] - a[1]) * reste) / l];
      return [p, [...trace.slice(0, i), p], [p, ...trace.slice(i)]];
    }
    reste -= l;
  }
  return [trace[trace.length - 1], trace, [trace[trace.length - 1]]];
}
const longueur = (t) => { let s = 0; for (let i = 1; i < t.length; i++) s += Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]); return s; };
const chemin = (pts) => 'M' + pts.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L');

// vitesseParDefaut : unités de carte par unité de temps, quand un ordre n'a pas de durée estimée (3 km/h en ville).
export function creerPrevision({ carte, svg, outils, unite = 'h', dureeTour = 1, rayonContact = 200, vitesseParDefaut = 3000, lot, ennemis }) {
  const U = unite === 'j' ? 'J' : 'H', mot = unite === 'j' ? 'jour' : 'heure', MAX = unite === 'j' ? 10 : 12;
  let n = 0, marques = [];
  const g = svg('g', { class: 'prevision' }, carte.gTraces);

  // ---- les boutons
  const groupe = Object.assign(document.createElement('div'), { className: 'groupe prevision', id: 'groupe-prevision' });
  const bouton = (texte, titre) => Object.assign(document.createElement('button'), { type: 'button', textContent: texte, title: titre });
  const moins = bouton('−', `Une ${mot} plus tôt`), affiche = bouton('', ''), plus = bouton('+', `Une ${mot} plus tard : où seront les troupes, par où, et qui elles rencontreront`);
  moins.setAttribute('aria-label', `Prévision : une ${mot} plus tôt`); plus.setAttribute('aria-label', `Prévision : une ${mot} plus tard`);
  affiche.id = 'bouton-prevision';
  groupe.append(moins, affiche, plus);
  outils?.append(groupe);
  const regler = (v) => { n = Math.max(0, Math.min(MAX, v)); maj(); };
  moins.addEventListener('click', () => regler(n - 1));
  plus.addEventListener('click', () => regler(n + 1));
  affiche.addEventListener('click', () => regler(n ? 0 : 1));

  function effacer() {
    g.replaceChildren();
    for (const m of marques) carte.retirerMarque(m);
    marques = [];
  }

  // Où en est une troupe à l'heure h : { p, f, parti, arrive, fin, contact }.
  function etatA(e, cibles, h) {
    const depart = e.depart;
    const duree = e.heures > 0 ? e.heures : longueur(e.trace) / vitesseParDefaut || 0;
    const a = (t) => (duree <= 0 ? 1 : Math.max(0, Math.min(1, (t - depart) / duree)));
    // le premier contact avec un ennemi repéré, dont elle n'était pas déjà au contact au départ
    let contact = null;
    const loin = cibles.filter((c) => Math.hypot(c.x - e.trace[0][0], c.y - e.trace[0][1]) > rayonContact);
    // (on avance le long du tracé par pas d'un demi-rayon : aucun ennemi sur le chemin n'est enjambé)
    const L = longueur(e.trace), pas = L > 0 ? Math.min(1, rayonContact / 2 / L) : 1, bout = a(h);
    if (loin.length && h > depart) for (let f = pas; f <= bout + 1e-9 && !contact; f += pas) {
      const [p] = couper(e.trace, Math.min(f, 1));
      const c = loin.find((x) => Math.hypot(x.x - p[0], x.y - p[1]) <= rayonContact);
      if (c) contact = { t: depart + Math.min(f, 1) * duree, avec: c, p };
    }
    const f = a(contact ? contact.t : h);
    return { f, p: couper(e.trace, f)[0], parti: h > depart, arrive: !contact && f >= 1, fin: depart + duree, contact };
  }

  function maj() {
    effacer();
    moins.disabled = n === 0; plus.disabled = n === MAX;
    groupe.classList.toggle('actif', n > 0);
    if (!n) {
      affiche.textContent = '⏱ Prévoir';
      affiche.title = `Voir où seront les troupes dans une ${mot}, d'après les ordres donnés (les vôtres et ceux de votre lieutenant). Une estimation : l'arbitre reste maître des mouvements.`;
      return;
    }
    const entrees = [], attendent = [];
    for (const e of lot() || []) {
      if (!e.trace || e.trace.length < 2 || longueur(e.trace) < 1) continue;
      const r = retardDe(e.quand, dureeTour);
      if (r === null) { attendent.push(e); continue; }
      entrees.push({ ...e, depart: (e.retard || 0) + r });
    }
    const cibles = (ennemis() || []).filter((c) => c.x != null && c.y != null);
    let contacts = 0, enMarche = 0;
    for (const e of entrees) {
      const s = etatA(e, cibles, n);
      const style = e.couleur ? `stroke:${e.couleur}` : null;
      if (!s.parti) continue;
      const [, fait, reste] = couper(e.trace, s.f);
      if (fait.length > 1) svg('path', { class: 'prevision-fait', d: chemin(fait), style }, g);
      if (reste.length > 1 && !s.contact) svg('path', { class: 'prevision-reste', d: chemin(reste), style }, g);
      const qui = esc(e.nom) + (e.par ? ` (ordre de ${esc(e.par)})` : '');
      const m = carte.marque(carte.gDessus, s.p[0], s.p[1]);
      m.el.setAttribute('class', 'fantome-prevision' + (e.par ? ' allie' : '') + (s.arrive ? ' arrive' : ''));
      const dit = s.contact ? `au contact de ${esc(s.contact.avec.nom)} vers ${U}+${fr(s.contact.t)}`
        : s.arrive ? `arrivée vers ${U}+${fr(s.fin)}` + (e.suite ? ', puis sa suite' : '')
          : `en marche, arrivée estimée vers ${U}+${fr(s.fin)}`;
      const nom = String(e.nom || '');
      m.el.innerHTML = `<title>${qui} — à ${U}+${n} : ${dit}</title><circle r="10" ${e.couleur ? `style="stroke:${esc(e.couleur)}"` : ''}/><text y="-15">${esc(nom.length > 22 ? nom.slice(0, 21) + '…' : nom)}</text>`;
      marques.push(m);
      if (!s.arrive && !s.contact) enMarche++;
      if (s.contact) {
        contacts++;
        const c = s.contact.avec, mc = carte.marque(carte.gDessus, (s.p[0] + c.x) / 2, (s.p[1] + c.y) / 2);
        mc.el.setAttribute('class', 'contact-prevision');
        mc.el.innerHTML = `<title>Contact probable vers ${U}+${fr(s.contact.t)} : ${qui} rencontre ${esc(c.nom)} (à sa dernière place connue — il a pu bouger)</title><circle r="13"/><text y="5">⚔</text><text class="quand" y="26">${U}+${fr(s.contact.t)}</text>`;
        svg('line', { class: 'prevision-contact', x1: s.p[0], y1: s.p[1], x2: c.x, y2: c.y }, g);
        marques.push(mc);
      }
    }
    for (const e of attendent) {
      const m = carte.marque(carte.gDessus, e.trace[0][0], e.trace[0][1]);
      m.el.setAttribute('class', 'fantome-prevision attend');
      m.el.innerHTML = `<title>${esc(e.nom)}${e.par ? ` (ordre de ${esc(e.par)})` : ''} — attend : ${esc(e.quand)}. La prévision la laisse sur place.</title><text y="-22">⏳</text>`;
      marques.push(m);
    }
    affiche.textContent = `${U}+${n}` + (contacts ? ` · ⚔ ${contacts}` : '');
    affiche.title = `Prévision à ${n} ${mot}${n > 1 ? 's' : ''} : ${entrees.length} troupe(s) en mouvement d'après les ordres, dont ${enMarche} encore en marche ; ${contacts} contact(s) probable(s) avec un ennemi repéré`
      + (attendent.length ? ` ; ${attendent.length} attend(ent) un signal ou une condition` : '') + '. Cliquer pour revenir à maintenant.';
  }
  maj();
  return { maj, regler, get heures() { return n; } };
}
