// L'adversaire à règles fixes (aucun appel à un modèle). Le défenseur compose, place et joue ;
// l'attaquant automatique ne sert qu'aux essais et au bouton « placement automatique ».
// Simplification assumée : l'adversaire voit toute la carte.

export const ARCHETYPES = {
  murs: { nom: 'Les murs garnis', unites: [['infanterie', 'coeur'], ['milice', 'donjon'], ['milice', 'porte'], ['milice', 'porte'], ['milice', 'porte'], ['milice', 'porte'], ['milice', 'porte'], ['archers', 'rempart'], ['archers', 'rempart'], ['scorpions', 'rempart'], ['scorpions', 'rempart'], ['milice', 'ville']] },
  reserve: { nom: 'La réserve mobile', unites: [['infanterie', 'coeur'], ['infanterie', 'ville'], ['infanterie', 'ville'], ['cavalerie', 'ville'], ['milice', 'porte'], ['milice', 'porte'], ['milice', 'porte'], ['archers', 'rempart'], ['scorpions', 'rempart']] },
  dragon: { nom: 'Le dragon caché', unites: [['dragon', 'donjon'], ['infanterie', 'coeur'], ['milice', 'porte'], ['milice', 'porte'], ['milice', 'porte'], ['milice', 'porte'], ['archers', 'rempart'], ['archers', 'rempart'], ['milice', 'ville']] },
  donjon: { nom: 'Tout au donjon', unites: [['infanterie', 'coeur'], ['infanterie', 'donjon'], ['infanterie', 'donjon'], ['archers', 'ville'], ['archers', 'ville'], ['scorpions', 'ville'], ['scorpions', 'ville'], ['milice', 'porte'], ['milice', 'porte'], ['milice', 'porte']] },
};

export function creerIA(m) {
  const { par, voisins, dist, donjon, type, estSol } = m;
  const melange = (t, rng) => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function placerDefense(e, rng, choix) {
    const noms = Object.keys(ARCHETYPES), id = choix || noms[Math.floor(rng() * noms.length)];
    const libres = { porte: melange(m.hexs.filter((h) => h.terrain === 'porte'), rng), rempart: melange(m.hexs.filter((h) => h.terrain === 'rempart'), rng),
      donjon: m.hexs.filter((h) => h.terrain === 'chateau' && h.k !== donjon.coeur).sort((a, b) => (a.k === donjon.porte[0] ? -1 : b.k === donjon.porte[0] ? 1 : 0)), coeur: [par.get(donjon.coeur)],
      ville: m.hexs.filter((h) => h.terrain === 'ville').sort((a, b) => dist(a.k, donjon.porte[1]) - dist(b.k, donjon.porte[1])) };
    for (const [t, ou] of ARCHETYPES[id].unites) {
      const vol = m.T[t].vol;
      const h = vol ? libres[ou].find((x) => !m.volEn(e, x.k)) : libres[ou].find((x) => !m.solEn(e, x.k)) || libres.ville.find((x) => !m.solEn(e, x.k));
      m.ajouter(e, 'def', t, h.k, { garde: ou === 'coeur', tient: !vol && m.haut(h.k) });
    }
    e.archetype = id;
    return id;
  }

  // ---- le tour du défenseur -------------------------------------------------------------------
  function jouerDefense(e) {
    const ordre = (u) => (type(u).tir ? 0 : type(u).vol ? 1 : 2);
    for (const u0 of e.unites.filter((u) => u.camp === 'def').sort((a, b) => ordre(a) - ordre(b))) {
      if (e.phase !== 'jeu') return;
      const u = m.unite(e, u0.id); if (!u) continue;
      const t = type(u);
      if (t.vol) { dragonDefense(e, u); continue; }
      let a = m.actions(e, u);
      if (a.tirer.size) { const c = [...a.tirer.keys()].map((id) => m.unite(e, id)).sort((x, y) => x.pv - y.pv)[0]; m.executer(e, u.id, 'tirer', c.id); continue; }
      const surMur = m.haut(u.hex);
      const bonne = () => [...m.actions(e, u).attaquer.values()].filter((p) => p.col >= 2).sort((x, y) => y.col - x.col)[0];
      let p = bonne();
      if (p) { m.executer(e, u.id, 'attaquer', p.cible); continue; }
      const som = [...a.sommer.keys()][0];
      if (som) { m.executer(e, u.id, 'sommer', som); continue; }
      if (!u.garde && !surMur && !u.aBouge) {                       // la réserve court aux brèches
        const intrus = e.unites.filter((x) => x.camp === 'att' && estSol(x) && !x.aBord && !m.ext(x.hex));
        if (intrus.length) {
          const prox = (k) => Math.min(...intrus.map((x) => dist(k, x.hex)));
          const dest = [...m.deplacements(e, u)].filter(([, d]) => !d.escalade).map(([k]) => k).sort((x, y) => prox(x) - prox(y) || (x < y ? -1 : 1))[0];
          if (dest && prox(dest) < prox(u.hex)) { m.deplacer(e, u.id, dest); p = bonne(); if (p) m.executer(e, u.id, 'attaquer', p.cible); continue; }
        }
      }
      if (m.actions(e, u).retrancher) m.executer(e, u.id, 'retrancher');
    }
  }
  function approcher(e, u, cible) {              // pose le dragon à portée de sa cible ; vrai si c'est fait
    if (dist(u.hex, cible.hex) <= 1) return true;
    const dest = [...m.deplacements(e, u).keys()].filter((k) => dist(k, cible.hex) <= 1).sort((x, y) => dist(x, u.hex) - dist(y, u.hex) || (x < y ? -1 : 1))[0];
    if (!dest) return false;
    m.deplacer(e, u.id, dest); return true;
  }
  function dragonDefense(e, u) {
    const ennemis = e.unites.filter((x) => x.camp !== u.camp);
    const rival = ennemis.filter((x) => type(x).vol && x.pv <= u.pv).sort((a, b) => a.pv - b.pv)[0];
    const proie = rival || ennemis.filter((x) => estSol(x) && !x.aBord).sort((a, b) => m.force(b) - m.force(a))[0];
    if (proie && approcher(e, u, proie)) m.executer(e, u.id, 'bruler', proie.id);
  }

  // ---- l'attaquant automatique (essais) -------------------------------------------------------
  function champ(e) {                             // ce qu'il en coûte, depuis chaque case, de gagner le cœur du donjon
    const d = new Map([[donjon.coeur, 0]]), file = [donjon.coeur];
    while (file.length) {
      const k = file.shift();
      for (const v of voisins(k)) {
        if (par.get(v).terrain === 'eau') continue;
        const p = m.passage(e, v, k, 'att'); if (p === 'interdit') continue;
        const o = m.solEn(e, k), c = d.get(k) + (p === 'libre' ? 1 : p === 'porte' ? 4 : 7) + (o && o.camp === 'def' ? 3 : 0);
        if (c < (d.get(v) ?? 1e9)) { d.set(v, c); file.push(v); }
      }
    }
    return d;
  }
  const ARMEE_ESSAI = ['dragon', 'infanterie', 'infanterie', 'infanterie', 'infanterie', 'archers', 'archers', 'sapeurs', 'sapeurs', 'milice', 'milice'];
  function placerAttaque(e, liste = ARMEE_ESSAI, rng = Math.random) {
    const portes = m.hexs.filter((h) => h.terrain === 'porte'), d = champ(e);
    const abordables = portes.filter((p) => voisins(p.k).some((v) => par.get(v).terrain === 'campagne'));
    const cible = abordables.sort((a, b) => d.get(a.k) - d.get(b.k))[Math.floor(rng() * Math.min(3, abordables.length))];
    const pret = (t) => [...m.zonePlacement(e, t)].filter((k) => par.get(k).terrain !== 'eau' || m.T[t].nef || m.T[t].vol).sort((a, b) => dist(a, cible.k) - dist(b, cible.k) || (a < b ? -1 : 1))[0];
    const rang = (t) => (m.T[t].vol ? 3 : m.T[t].tir ? 2 : m.T[t].sape ? 0 : 1);
    for (const t of [...liste].sort((a, b) => rang(a) - rang(b))) { const k = pret(t); if (k) m.poser(e, t, k); }
    return cible.k;
  }
  function jouerAttaque(e) {
    const ordre = (u) => (type(u).vol ? 0 : type(u).tir ? 1 : 2);
    let d = champ(e);
    const miens = e.unites.filter((u) => u.camp === 'att').sort((a, b) => ordre(a) - ordre(b) || d.get(a.hex) - d.get(b.hex));
    for (const u0 of miens) {
      if (e.phase !== 'jeu') return;
      const u = m.unite(e, u0.id); if (!u) continue;
      d = champ(e);
      const t = type(u);
      if (t.nef) continue;
      if (t.vol) {
        const sol = e.unites.filter((x) => x.camp === 'def' && estSol(x));
        const auContact = sol.filter((x) => voisins(x.hex).some((v) => { const o = m.solEn(e, v); return o && o.camp === 'att'; }));
        const proie = (auContact.length ? auContact : sol).sort((a, b) => (d.get(a.hex) ?? 99) - (d.get(b.hex) ?? 99))[0];
        if (proie && approcher(e, u, proie)) m.executer(e, u.id, e.feu >= 2 && !m.ext(proie.hex) ? 'intimider' : 'bruler', proie.id);
        continue;
      }
      const agir = () => {
        const a = m.actions(e, u);
        if (t.tir && a.tirer.size) { const c = [...a.tirer.keys()].map((id) => m.unite(e, id)).sort((x, y) => (d.get(x.hex) ?? 99) - (d.get(y.hex) ?? 99))[0]; return m.executer(e, u.id, 'tirer', c.id); }
        const som = [...a.sommer.keys()][0]; if (som) return m.executer(e, u.id, 'sommer', som);
        const p = [...a.attaquer.values()].filter((x) => x.col >= 2).sort((x, y) => y.col - x.col)[0]; if (p) return m.executer(e, u.id, 'attaquer', p.cible);
        const b = [...a.belier.keys()].sort((x, y) => d.get(x) - d.get(y))[0]; if (b) return m.executer(e, u.id, 'belier', b);
        return null;
      };
      if (agir()) continue;
      const ici = d.get(u.hex) ?? 99;
      const dest = [...m.deplacements(e, u)].filter(([k, x]) => par.get(k).terrain !== 'eau' && (!x.escalade || (d.get(k) ?? 99) < ici - 3)).map(([k]) => k).sort((x, y) => (d.get(x) ?? 99) - (d.get(y) ?? 99) || (x < y ? -1 : 1))[0];
      if (dest && (d.get(dest) ?? 99) < ici) { m.deplacer(e, u.id, dest); if (e.phase === 'jeu' && m.unite(e, u.id) && !u.aAgi) agir(); }
    }
  }
  return { placerDefense, jouerDefense, placerAttaque, jouerAttaque, champ, ARMEE_ESSAI };
}
