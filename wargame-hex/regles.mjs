// Le moteur du jeu : tout ce qui est permis et tout ce que cela produit. Aucun hasard ici.
// Le même fichier sert à la page (navigateur) et aux essais (node). La prévision et l'application
// d'une action passent par la même fonction : ce qui est annoncé est ce qui arrive.

export const cle = (q, r) => q + ',' + r;
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

export function hasard(graine) {           // mulberry32 : sert seulement à l'armée et au placement de l'adversaire
  let a = graine >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function creerMoteur(carteJson, R) {
  const par = new Map(carteJson.hexs.map((h) => [cle(h.q, h.r), { ...h, k: cle(h.q, h.r) }]));
  const vois = new Map();
  for (const h of par.values()) vois.set(h.k, DIRS.map(([a, b]) => cle(h.q + a, h.r + b)).filter((k) => par.has(k)));
  const voisins = (k) => vois.get(k);
  const dist = (a, b) => { const A = par.get(a), B = par.get(b), dq = A.q - B.q, dr = A.r - B.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
  const donjon = carteJson.donjon, T = R.types, C = R.combat.crans;
  const ext = (k) => { const t = par.get(k).terrain; return t === 'campagne' || t === 'eau'; };
  const haut = (k) => ['rempart', 'porte', 'chateau'].includes(par.get(k).terrain);
  const type = (u) => T[u.type];
  const estSol = (u) => !type(u).vol && !type(u).nef;
  const peutEntrer = (u, k) => !(type(u).monte && par.get(k).terrain === 'rempart');   // pas de chevaux sur le chemin de ronde
  const autre = (camp) => (camp === 'att' ? 'def' : 'att');
  const nomCamp = { att: 'Noirs', def: 'Verts' };
  const lieu = (k) => { const h = par.get(k); return h.terrain === 'eau' ? "l'eau" : h.terrain === 'campagne' ? 'hors les murs' : h.nom; };
  const nomme = (u) => `${type(u).nom} ${nomCamp[u.camp]}`;

  const unite = (e, id) => e.unites.find((u) => u.id === id);
  const solEn = (e, k) => e.unites.find((u) => u.hex === k && estSol(u) && !u.aBord);
  const volEn = (e, k) => e.unites.find((u) => u.hex === k && type(u).vol);
  const nefEn = (e, k) => e.unites.find((u) => u.hex === k && type(u).nef);
  const force = (u) => u.pv * type(u).force;

  function nouvelEtat(graine = 1) {
    const portes = {};
    for (const h of par.values()) if (h.terrain === 'porte') portes[h.k] = R.porte_solidite;
    return { graine, phase: 'composition', tour: 1, camp: 'att', unites: [], portes, porteDonjon: R.porte_solidite, feu: 0, journal: [], vainqueur: null, n: 0 };
  }
  function ajouter(e, camp, t, k, plus = {}) {
    const u = { id: camp + ++e.n, camp, type: t, pv: T[t].pv, hex: k, aBouge: false, aAgi: false, ebranle: false, retranche: false, aBord: null, garde: false, tient: false, ...plus };
    e.unites.push(u); return u;
  }
  function noter(e, texte, hexs = [], toucheAtt = false) {
    const vues = visibles(e, 'att');
    e.journal.push({ tour: e.tour, camp: e.camp, texte, vu: e.camp === 'att' || toucheAtt || hexs.some((k) => vues.has(k)) });
  }

  // ---- les passages -------------------------------------------------------------------------
  // « libre » : on passe ; « porte » : porte fermée, à enfoncer ; « mur » : il faut l'escalade ; « interdit ».
  function passage(e, de, vers, camp) {
    const A = par.get(de), B = par.get(vers);
    if (B.terrain === 'eau') return 'interdit';
    if ((A.terrain === 'chateau') !== (B.terrain === 'chateau')) {
      const [c, v] = donjon.porte;
      if (!((de === c && vers === v) || (de === v && vers === c))) return 'interdit';   // les murs du château ne s'escaladent pas : on n'y entre que par sa porte
      return camp === 'def' || e.porteDonjon <= 0 ? 'libre' : 'porte';
    }
    const ea = ext(de), eb = ext(vers);
    if (ea === eb) return 'libre';
    const m = ea ? B : A;                          // la case de l'enceinte
    if (m.terrain === 'porte') return camp === 'def' || e.portes[m.k] <= 0 ? 'libre' : 'porte';
    return 'mur';
  }
  const estAreteDonjon = (a, b) => { const [c, v] = donjon.porte; return (a === c && b === v) || (a === v && b === c); };

  // ---- ce que l'on voit ---------------------------------------------------------------------
  function visibles(e, camp) {
    const s = new Set();
    for (const u of e.unites) if (u.camp === camp) {
      const p = type(u).vision + (estSol(u) && haut(u.hex) ? 1 : 0);
      for (const h of par.values()) if (dist(u.hex, h.k) <= p) s.add(h.k);
    }
    return s;
  }
  const estVue = (e, u, camp, vues = visibles(e, camp)) => u.camp === camp || type(u).vol || vues.has(u.hex);

  // ---- les déplacements ---------------------------------------------------------------------
  function deplacements(e, u) {
    const out = new Map(), t = type(u);
    if (u.aBouge || e.phase !== 'jeu' || e.camp !== u.camp) return out;
    if (t.vol) { for (const h of par.values()) if (h.k !== u.hex && dist(u.hex, h.k) <= t.mouv && !volEn(e, h.k)) out.set(h.k, { cout: dist(u.hex, h.k) }); return out; }
    if (t.nef) {
      const d = new Map([[u.hex, 0]]), file = [u.hex];
      while (file.length) { const k = file.shift(); if (d.get(k) >= t.mouv) continue; for (const v of voisins(k)) if (!d.has(v) && par.get(v).terrain === 'eau' && !nefEn(e, v)) { d.set(v, d.get(k) + 1); file.push(v); out.set(v, { cout: d.get(v) }); } }
      return out;
    }
    if (u.aBord) {                               // à bord : on ne peut que débarquer sur une case voisine
      for (const v of voisins(u.hex)) { if (solEn(e, v) || !peutEntrer(u, v)) continue; const p = passage(e, u.hex, v, u.camp); if (p === 'libre') out.set(v, { cout: 1, debarque: true }); else if (p === 'mur' && !t.monte && !u.aAgi) out.set(v, { cout: 1, debarque: true, escalade: true }); }
      return out;
    }
    const d = new Map([[u.hex, 0]]), file = [u.hex];
    while (file.length) {
      const k = file.shift(); if (d.get(k) >= t.mouv) continue;
      for (const v of voisins(k)) {
        if (d.has(v) || !peutEntrer(u, v) || passage(e, k, v, u.camp) !== 'libre') continue;
        const o = solEn(e, v); if (o && o.camp !== u.camp) continue;
        d.set(v, d.get(k) + 1); file.push(v); if (!o) out.set(v, { cout: d.get(v) });
      }
    }
    if (!t.monte && !u.aAgi) for (const v of voisins(u.hex)) if (!out.has(v) && !solEn(e, v) && passage(e, u.hex, v, u.camp) === 'mur') out.set(v, { cout: 1, escalade: true });
    return out;
  }
  function deplacer(e, id, k) {
    const u = unite(e, id), m = deplacements(e, u).get(k);
    if (!m) return null;
    const de = u.hex;
    u.hex = k; u.aBouge = true; u.retranche = false;
    if (m.debarque) u.aBord = null;
    if (m.escalade) u.aAgi = true;
    if (type(u).nef) for (const c of e.unites) if (c.aBord === u.id) c.hex = k;
    if (u.camp === 'att' && par.get(k).terrain === 'porte' && e.portes[k] > 0) { e.portes[k] = 0; noter(e, `${par.get(k).nom} est ouverte de l'intérieur.`, [k]); }
    if (m.escalade) noter(e, `${nomme(u)} escalade le mur et prend pied : ${lieu(k)}.`, [k, de]);
    else if (m.debarque) noter(e, `${nomme(u)} débarque : ${lieu(k)}.`, [k]);
    verifierFin(e);
    return m;
  }

  // ---- le combat ----------------------------------------------------------------------------
  function peutFrapper(e, p, k) {
    if (!estSol(p) || p.aAgi || p.ebranle || dist(p.hex, k) !== 1) return null;
    const pas = passage(e, p.hex, k, p.camp);
    if (pas === 'interdit' || (pas === 'mur' && type(p).monte)) return null;
    return pas;
  }
  function caseRecul(e, cible, depuis) {
    const ennemisPres = (k) => voisins(k).filter((v) => { const o = solEn(e, v); return o && o.camp !== cible.camp; }).length;
    const c = voisins(cible.hex).filter((v) => !solEn(e, v) && peutEntrer(cible, v) && passage(e, cible.hex, v, cible.camp) === 'libre');
    const versCoeur = (k) => (cible.camp === 'def' ? dist(k, donjon.coeur) : -dist(k, donjon.coeur));
    c.sort((a, b) => ennemisPres(a) - ennemisPres(b) || dist(b, depuis) - dist(a, depuis) || versCoeur(a) - versCoeur(b) || (a < b ? -1 : 1));
    return c[0] || null;
  }
  function prevoirAttaque(e, u, cible) {
    const k = cible.hex, pasU = peutFrapper(e, u, k);
    if (!pasU || !estSol(cible) || cible.aBord || cible.camp === u.camp) return null;
    const part = [u, ...e.unites.filter((p) => p !== u && p.camp === u.camp && peutFrapper(e, p, k))];
    const pass = part.map((p) => peutFrapper(e, p, k));
    const meilleur = pass.includes('libre') ? 'libre' : pass.includes('porte') ? 'porte' : 'mur';
    const fa = part.reduce((s, p) => s + force(p), 0), fd = Math.max(1, force(cible)), rapport = fa / fd;
    let base = R.combat.seuils.findIndex((s) => rapport < s); if (base < 0) base = R.combat.seuils.length;
    const crans = [];
    if (meilleur === 'mur') crans.push(part.some((p) => type(p).sape) ? [C.mur_avec_sapeurs, 'escalade avec les échelles des sapeurs'] : [C.mur, 'escalade du mur']);
    if (meilleur === 'porte') crans.push([C.porte, 'porte fermée']);
    if (cible.retranche) crans.push([C.retranche, 'défenseur retranché']);
    if (part.some((p) => p.aBord)) crans.push([C.depuis_bateau, 'assaut depuis les bateaux']);
    if (cible.ebranle) crans.push([C.ebranle, 'défenseur ébranlé']);
    if (part.length > 1) crans.push([Math.min(C.flanc_max, (part.length - 1) * C.flanc_par_unite), `attaque à ${part.length} unités`]);
    const col = Math.max(0, Math.min(R.combat.resultats.length - 1, base + crans.reduce((s, c) => s + c[0], 0)));
    const res = R.combat.resultats[col];
    const pertesAtt = Math.min(res.att, u.pv);
    let pvCible = cible.pv - res.def, recul = null, accule = false;
    if (res.recul && pvCible > 0) { recul = caseRecul(e, cible, u.hex); if (!recul) { accule = true; pvCible -= 1; } }
    pvCible = Math.max(0, pvCible);
    const avance = (pvCible === 0 || !!recul) && u.pv - pertesAtt > 0 && peutEntrer(u, k) && !u.tient;
    const texte = `${res.nom} — ${fa} contre ${fd} (rapport ${rapport.toFixed(1)})` + (crans.length ? ' ; ' + crans.map((c) => `${c[0] > 0 ? '+' : ''}${c[0]} ${c[1]}`).join(', ') : '')
      + `. L'assaillant perd ${pertesAtt}, la cible ${cible.pv - pvCible}` + (pvCible === 0 ? ' : elle est détruite' : recul ? ' et recule' : accule ? ' (acculée, elle ne peut pas reculer)' : '') + (avance ? " ; l'unité de tête prend la case." : '.');
    return { mode: 'attaquer', cible: cible.id, part: part.map((p) => p.id), fa, fd, rapport, base, crans, col, nom: res.nom, pertesAtt, pvCible, recul, avance, ebranle: !!res.ebranle, texte };
  }
  function retirer(e, u) { e.unites = e.unites.filter((x) => x !== u && x.aBord !== u.id); }

  // ---- toutes les actions d'une unité : pour chaque mode, cible → prévision -------------------
  function actions(e, u) {
    const a = { attaquer: new Map(), tirer: new Map(), bruler: new Map(), intimider: new Map(), belier: new Map(), sommer: new Map(), retrancher: false };
    if (e.phase !== 'jeu' || e.camp !== u.camp || u.aAgi) return a;
    const t = type(u), ennemis = e.unites.filter((x) => x.camp !== u.camp);
    if (t.vol) {
      for (const c of ennemis) {
        if (dist(u.hex, c.hex) > 1) continue;
        if (type(c).vol) a.bruler.set(c.id, { mode: 'bruler', cible: c.id, degats: R.dragon.contre_dragon, riposte: R.dragon.riposte_dragon, texte: `Duel de dragons : la cible perd ${R.dragon.contre_dragon}, l'assaillant ${R.dragon.riposte_dragon}.` });
        else if (type(c).nef) a.bruler.set(c.id, { mode: 'bruler', cible: c.id, degats: R.dragon.brulure, texte: `L'escadre perd ${R.dragon.brulure}.` });
        else if (!c.aBord) {
          const feu = u.camp === 'att' && !ext(c.hex), porte = u.camp === 'att' && par.get(c.hex).terrain === 'porte' && e.portes[c.hex] > 0;
          a.bruler.set(c.id, { mode: 'bruler', cible: c.id, degats: R.dragon.brulure, feu, porte, texte: `La cible perd ${Math.min(c.pv, R.dragon.brulure)} et elle est ébranlée.` + (porte ? ' La porte perd 1 de solidité.' : '') + (feu ? ` La ville brûle (${e.feu + 1} sur ${R.dragon.feu_amer} avant la victoire amère).` : '') });
          const recul = t && (type(c).craintif || c.pv <= R.reddition.pv) ? caseRecul(e, c, u.hex) : null;
          a.intimider.set(c.id, { mode: 'intimider', cible: c.id, recul, texte: `La cible est ébranlée, sans perte et sans feu` + (recul ? ' ; elle recule.' : '.') });
        }
      }
      return a;
    }
    if (t.nef) return a;
    if (!u.ebranle) {
      for (const c of ennemis) { if (dist(u.hex, c.hex) === 1 && estSol(c)) { const p = prevoirAttaque(e, u, c); if (p) a.attaquer.set(c.id, p); } }
      if (t.tir) {
        const portee = t.tir.portee + (haut(u.hex) ? R.rempart_portee_bonus : 0);
        for (const c of ennemis) {
          const d = dist(u.hex, c.hex); if (d < 1 || d > portee || c.aBord) continue;
          if (t.tir.cibles === 'ciel-eau' && estSol(c)) continue;
          a.tirer.set(c.id, { mode: 'tirer', cible: c.id, degats: t.tir.degats, texte: `Tir : la cible perd ${Math.min(c.pv, t.tir.degats)}` + (estSol(c) ? ' et elle est ébranlée.' : '.') });
        }
      }
      if (!t.monte && !u.aBord) for (const v of voisins(u.hex)) if (passage(e, u.hex, v, u.camp) === 'porte') {
        const n = t.sape ? R.belier.sapeurs : R.belier.normal, sol = par.get(v).terrain === 'porte' ? e.portes[v] : e.porteDonjon;
        a.belier.set(v, { mode: 'belier', cible: v, n, texte: `Bélier : la porte passe de ${sol} à ${Math.max(0, sol - n)}` + (sol - n <= 0 ? ' — elle cède.' : '.') });
      }
      for (const c of ennemis) if (estSol(c) && !c.aBord && par.get(c.hex).terrain !== 'chateau' && dist(u.hex, c.hex) === 1 && passage(e, u.hex, c.hex, u.camp) !== 'interdit' && (c.pv <= R.reddition.pv || (c.ebranle && c.pv <= R.reddition.pv_si_ebranle)))
        a.sommer.set(c.id, { mode: 'sommer', cible: c.id, texte: `Sommée de se rendre, l'unité dépose les armes : elle est retirée sans combat.` });
    }
    a.retrancher = !u.aBouge && !u.aBord && !u.retranche;
    return a;
  }

  function executer(e, id, mode, cibleId) {
    const u = unite(e, id); if (!u) return null;
    if (mode === 'retrancher') { if (!actions(e, u).retrancher) return null; u.retranche = true; u.aBouge = u.aAgi = true; return { mode, texte: 'Retranchée.' }; }
    const p = actions(e, u)[mode]?.get(cibleId); if (!p) return null;
    const c = mode === 'belier' ? null : unite(e, p.cible), de = u.hex;
    u.aAgi = true; u.aBouge = true;
    if (mode === 'attaquer') {
      for (const pid of p.part) { const x = unite(e, pid); x.aAgi = x.aBouge = true; }
      const k = c.hex;
      u.pv -= p.pertesAtt; c.pv = p.pvCible;
      if (p.ebranle) c.ebranle = true;
      if (p.recul) { c.hex = p.recul; c.retranche = false; }
      if (c.pv <= 0) retirer(e, c);
      if (u.pv <= 0) retirer(e, u);
      if (p.avance) {
        u.hex = k; u.aBord = null; u.retranche = false;
        if (u.camp === 'att' && par.get(k).terrain === 'porte') e.portes[k] = 0;
        if (u.camp === 'att' && estAreteDonjon(de, k)) e.porteDonjon = 0;
      }
      noter(e, `${nomme(u)} attaque ${nomme(c)} (${lieu(k)}) : ${p.texte}`, [k, de], true);
    } else if (mode === 'tirer') {
      c.pv -= p.degats; if (estSol(c)) c.ebranle = true;
      noter(e, `${nomme(u)} tire sur ${nomme(c)} : ${p.texte}`, [c.hex, de], true);
      if (c.pv <= 0) retirer(e, c);
    } else if (mode === 'bruler') {
      c.pv -= p.degats;
      if (p.riposte) u.pv -= p.riposte;
      if (estSol(c)) c.ebranle = true;
      if (p.feu) e.feu += 1;
      if (p.porte) e.portes[c.hex] = Math.max(0, e.portes[c.hex] - R.dragon.brulure_porte);
      noter(e, `Le dragon des ${nomCamp[u.camp]} brûle ${nomme(c)} (${lieu(c.hex)}) : ${p.texte}`, [c.hex], true);
      if (c.pv <= 0) retirer(e, c);
      if (u.pv <= 0) retirer(e, u);
    } else if (mode === 'intimider') {
      c.ebranle = true; if (p.recul) { c.hex = p.recul; c.retranche = false; }
      noter(e, `Le dragon des ${nomCamp[u.camp]} intimide ${nomme(c)} : ${p.texte}`, [c.hex], true);
    } else if (mode === 'belier') {
      if (par.get(p.cible).terrain === 'porte') e.portes[p.cible] = Math.max(0, e.portes[p.cible] - p.n); else e.porteDonjon = Math.max(0, e.porteDonjon - p.n);
      noter(e, `${nomme(u)} — ${par.get(p.cible).terrain === 'porte' ? par.get(p.cible).nom : 'la porte du Donjon Rouge'}. ${p.texte}`, [p.cible, de], true);
    } else if (mode === 'sommer') {
      noter(e, `${nomme(c)} (${lieu(c.hex)}) se rend à ${nomme(u)}.`, [c.hex], true);
      retirer(e, c);
    }
    verifierFin(e);
    return p;
  }

  // ---- le tour et la fin --------------------------------------------------------------------
  function verifierFin(e) {
    if (e.vainqueur) return;
    const o = solEn(e, donjon.coeur);
    if (o && o.camp === 'att') { e.vainqueur = 'att'; e.amere = e.feu >= R.dragon.feu_amer; e.phase = 'fin'; noter(e, e.amere ? 'Le Donjon Rouge est pris — mais la ville a brûlé : victoire amère.' : 'Le Donjon Rouge est pris : victoire des Noirs.', [], true); return; }
    if (e.phase === 'jeu' && !e.unites.some((u) => u.camp === 'att' && estSol(u))) { e.vainqueur = 'def'; e.phase = 'fin'; noter(e, "Les Noirs n'ont plus de troupes à terre : la ville tient.", [], true); }
  }
  function finDeTour(e) {
    if (e.phase !== 'jeu') return;
    for (const u of e.unites) if (u.camp === e.camp) u.ebranle = false;
    e.camp = autre(e.camp);
    if (e.camp === 'att') { e.tour += 1; if (e.tour > R.tours) { e.tour = R.tours; e.vainqueur = 'def'; e.phase = 'fin'; noter(e, 'La nuit tombe, le Donjon Rouge tient toujours : victoire des Verts.', [], true); return; } }
    for (const u of e.unites) if (u.camp === e.camp) u.aBouge = u.aAgi = false;
  }

  // ---- la composition et le placement -------------------------------------------------------
  const coutArmee = (liste) => liste.reduce((s, t) => s + T[t].cout, 0);
  function armeeValide(camp, liste) {
    if (coutArmee(liste) > R.budget[camp]) return `Budget dépassé : ${coutArmee(liste)} sur ${R.budget[camp]}.`;
    for (const t of new Set(liste)) { if (!T[t].camps.includes(camp)) return `${T[t].nom} : indisponible pour ce camp.`; if (T[t].max && liste.filter((x) => x === t).length > T[t].max) return `${T[t].nom} : ${T[t].max} au plus.`; }
    if (!liste.some((t) => !T[t].vol && !T[t].nef)) return 'Il faut au moins une troupe à terre.';
    return null;
  }
  const distMurs = (k) => Math.min(...[...par.values()].filter((h) => h.terrain === 'rempart' || h.terrain === 'porte').map((h) => dist(k, h.k)));
  // où l'attaquant peut poser une unité avant la bataille : à deux cases au moins de l'enceinte
  function zonePlacement(e, t) {
    const s = new Set();
    for (const h of par.values()) {
      if (distMurs(h.k) < 2 || h.dedans) continue;
      if (T[t].vol) { if (!volEn(e, h.k)) s.add(h.k); }
      else if (T[t].nef) { if (h.terrain === 'eau' && !nefEn(e, h.k)) s.add(h.k); }
      else if (h.terrain === 'campagne') { if (!solEn(e, h.k)) s.add(h.k); }
      else if (h.terrain === 'eau') { const n = nefEn(e, h.k); if (n && !T[t].monte && !e.unites.some((c) => c.aBord === n.id)) s.add(h.k); }
    }
    return s;
  }
  function poser(e, t, k) {
    if (!zonePlacement(e, t).has(k)) return null;
    const n = !T[t].vol && !T[t].nef && par.get(k).terrain === 'eau' ? nefEn(e, k) : null;
    return ajouter(e, 'att', t, k, n ? { aBord: n.id } : {});
  }
  function commencer(e) { e.phase = 'jeu'; e.camp = 'att'; e.tour = 1; for (const u of e.unites) u.aBouge = u.aAgi = false; noter(e, "L'assaut commence.", [], true); }

  return { R, T, par, hexs: [...par.values()], voisins, dist, donjon, rayon: carteJson.rayon, ext, haut, type, estSol, force, nomme, lieu, unite, solEn, volEn, nefEn,
    nouvelEtat, ajouter, passage, visibles, estVue, deplacements, deplacer, prevoirAttaque, actions, executer, finDeTour, verifierFin, coutArmee, armeeValide, zonePlacement, poser, commencer, distMurs };
}
