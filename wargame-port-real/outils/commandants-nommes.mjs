// LES COMMANDANTS NOMMÉS : cinq personnages par camp (donnees/commandants.json), chacun à la tête d'UNE bataille.
//
// Un commandant nommé n'est plus un appel sans mémoire refait à chaque tour : c'est UNE session, reprise de tour en tour
// et de partie en partie (comme le chef des armées d'un joueur). Sa mémoire vit hors des dossiers de la partie, dans
// memoire/commandants/<id>.json : l'identifiant de sa session, les parties qu'il a menées, ses leçons. À la fin de chaque
// partie il écrit, dans sa propre session, le récit de sa partie et ses leçons refondues ; son portrait donné au début de
// la partie suivante les reprend (memoire/commandants/<id>.md en est la copie lisible).
//
//   import { creerCommandantsNommes } from './outils/commandants-nommes.mjs';
//   const cmdNommes = creerCommandantsNommes({ racine: RACINE, lirePartie });
//   …dans le gestionnaire HTTP :   if (await cmdNommes.traiter(req, res, url)) return;
//
//   GET /api/commandants?joueur=<siège|arbitre>   les personnages du camp (des deux pour l'arbitre), les batailles, qui commande quoi
//   PUT /api/commandants?joueur=<siège|arbitre>   { camp, bataille, personnage } — personnage null : la bataille revient à un capitaine sans nom
//
//   pour(camp, bataille)            → le personnage qui commande cette bataille, ou null (affecte d'office les batailles sans chef)
//   session(perso, partie, bataille)→ { id, reprise, complet } : la session à lancer, et s'il faut redonner toutes les consignes
//   noter(perso, { … })             → garde la session et ce qu'il commande après un appel réussi
//   oublierSession(perso)           → sa session est perdue : la prochaine sera neuve
//   portrait(perso, bataille)       → le texte donné au personnage : qui il est, ses parties passées, ses leçons
//   aDebriefer(partie)              → les personnages qui ont commandé dans cette partie et n'ont pas encore écrit leurs leçons
//   consigneDebrief / clore         → la fin de partie
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const CAMPS = ['noirs', 'verts'];
// pour chaque affinité : ce qui la désigne à coup sûr dans le nom d'une bataille, puis ce qui s'en approche
const AFFINITES = {
  mer: [/flotte|nef|gal[èe]re|escadre|blocus/i, /d[ée]barquement|\bport\b|quai|rivi[èe]re/i],
  chateau: [/donjon|garnison|ch[âa]teau|maegor/i],
  portes: [/porte|guet|rempart/i],
  cavalerie: [/cheva|lance|avant-garde|coureur/i, /couchant|plaine/i],
  terre: [/colonne|assaut|renfort/i, /r[ée]serve|rue|garde|d[ée]barquement/i],
};

export function creerCommandantsNommes({ racine, lirePartie, selection = null, preparation = () => false }) {
  const abs = (...p) => path.join(racine, ...p);
  const lire = (...p) => { try { return JSON.parse(fs.readFileSync(abs(...p), 'utf8')); } catch { return null; } };
  const ecrire = (rel, o) => { const f = abs(rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o, null, 1)); fs.renameSync(f + '.tmp', f); };
  const repondre = (res, code, corps) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(corps)); };
  const REL_AFF = path.join('etat', 'commandants.json');
  const relFiche = (id) => path.join('memoire', 'commandants', `${id}.json`);

  const roster = () => { const r = lire('donnees', 'commandants.json') || {}; return Object.fromEntries(CAMPS.map((c) => [c, Array.isArray(r[c]) ? r[c] : []])); };
  const perso = (camp, id) => roster()[camp]?.find((p) => p.id === id) || null;
  const fiche = (id) => lire(relFiche(id)) || { id, session: null, partie_en_cours: null, bataille_en_cours: null, parties: [], lecons: '' };
  const batailles = (camp) => {
    if (preparation() && selection) {
      try {
        // compositionDe expose les troupes et les atouts pour le menu, mais retire le champ brut
        // `batailles`. Les affectations des commandants doivent lire celui-ci directement dans
        // le fichier qui sert aussi à l'enregistrement de la composition.
        const f = lire(...selection.relComposition(camp).split('/'));
        if (Array.isArray(f?.batailles)) return f.batailles;
      } catch { /* partie déjà installée */ }
    }
    const b = lire('etat', 'batailles.json'); return Array.isArray(b?.[camp]) ? b[camp] : [];
  };
  const idPartie = (partie) => String(partie?.id || partie?.nom || 'partie');

  // ------------------------------------------------------------ qui commande quoi
  // etat/commandants.json : { partie, noirs: { <bataille>: <personnage> | null }, verts: { … } }. « null » = le joueur a
  // voulu un capitaine sans nom ; une bataille absente du registre reçoit d'office le personnage libre qui lui va le mieux.
  function affectations() {
    const partie = idPartie(lirePartie());
    let a = lire(REL_AFF);
    if (!a || a.partie !== partie) a = { partie, noirs: {}, verts: {} };
    let change = false;
    for (const camp of CAMPS) {
      const bs = batailles(camp), ids = new Set(bs.map((b) => b.id)), r = roster()[camp];
      a[camp] ||= {};
      for (const k of Object.keys(a[camp])) if (!ids.has(k) || (a[camp][k] && !r.some((p) => p.id === a[camp][k]))) { delete a[camp][k]; change = true; }
      // d'office : toutes les paires (bataille sans chef, personnage libre), la mieux assortie d'abord
      const sans = bs.filter((b) => !(b.id in a[camp]));
      if (sans.length) {
        const pris = new Set(Object.values(a[camp]).filter(Boolean));
        const normaliser = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const note = (p, b) => {
          const nomColonne = normaliser(b.nom || b.id), nomCourt = normaliser(String(p.nom || '').replace(/^(lord|ser)\s+/i, ''));
          const mentionExplicite = nomColonne.includes(normaliser(p.id.replace(/-/g, ' '))) || (nomCourt.length > 3 && nomColonne.includes(nomCourt));
          return (mentionExplicite ? 1000 : 0) + (p.affinites || []).reduce((n, af, i) => n + (AFFINITES[af]?.[0].test(b.nom || b.id) ? 20 - 2 * i : AFFINITES[af]?.[1]?.test(b.nom || b.id) ? 10 - i : 0), 0);
        };
        const paires = sans.flatMap((b, ib) => r.filter((p) => !pris.has(p.id)).map((p, ip) => ({ b, p, n: note(p, b), o: ib * 100 + ip }))).sort((x, y) => y.n - x.n || x.o - y.o);
        for (const { b, p } of paires) { if (b.id in a[camp] || pris.has(p.id)) continue; a[camp][b.id] = p.id; pris.add(p.id); change = true; }
      }
    }
    if (change) { try { ecrire(REL_AFF, a); } catch { /* le registre attendra */ } }
    return a;
  }
  function pour(camp, bataille) {
    try { const id = affectations()[camp]?.[bataille]; return id ? perso(camp, id) : null; } catch { return null; }
  }
  function options(camp) {
    const a = affectations()[camp] || {};
    return batailles(camp).map((b) => {
      const id = a[b.id] ?? null, p = id ? perso(camp, id) : null;
      return { id: b.id, nom: b.nom, personnage: p ? { id: p.id, nom: p.nom, titre: p.titre } : null };
    });
  }
  /** Donne une bataille à un personnage (null : capitaine sans nom). S'il en commandait une autre, les deux échangent. */
  function affecter(camp, bataille, personnage) {
    if (!CAMPS.includes(camp)) return 'Camp inconnu.';
    if (!batailles(camp).some((b) => b.id === bataille)) return 'Bataille inconnue.';
    if (personnage && !perso(camp, personnage)) return 'Personnage inconnu dans ce camp.';
    const a = affectations(), avant = a[camp][bataille] ?? null;
    if (personnage) { const autre = Object.keys(a[camp]).find((k) => a[camp][k] === personnage && k !== bataille); if (autre) a[camp][autre] = avant; }
    a[camp][bataille] = personnage || null;
    ecrire(REL_AFF, a);
    return null;
  }

  // ------------------------------------------------------------ la session, reprise de tour en tour et de partie en partie
  function session(p, partie, bataille) {
    const f = fiche(p.id), pid = idPartie(partie);
    if (!f.session?.id) return { id: crypto.randomUUID(), reprise: '--session-id', neuve: true, complet: true };
    // toutes les consignes sont redonnées au début d'une partie et quand il change de bataille ; sinon un rappel suffit
    return { id: f.session.id, reprise: '--resume', neuve: false, complet: f.partie_en_cours !== pid || f.bataille_en_cours !== bataille };
  }
  // La pose partage la session permanente du personnage avec la partie. On l'initialise
  // dans sa fiche sans marquer la bataille comme commencée : au premier tour, il recevra
  // donc bien le prompt complet des règles, tout en retrouvant les échanges de préparation.
  function sessionPreparation(p) {
    const f = fiche(p.id), neuve = !f.session?.id;
    if (neuve) { f.session = { id: crypto.randomUUID(), cree_le: new Date().toISOString() }; ecrire(relFiche(p.id), f); }
    return { id: f.session.id, reprise: neuve ? '--session-id' : '--resume', neuve };
  }
  function noter(p, { session: s, partie, camp, bataille, bataille_nom, tour }) {
    const f = fiche(p.id), pid = idPartie(partie);
    if (!f.session || f.session.id !== s.id) f.session = { id: s.id, cree_le: new Date().toISOString() };
    if (f.partie_en_cours !== pid) { f.partie_en_cours = pid; f.partie_depuis_tour = tour; }
    f.bataille_en_cours = bataille; f.bataille_nom = bataille_nom || bataille; f.camp = camp; f.dernier_tour = tour;
    f.nom = p.nom;
    ecrire(relFiche(p.id), f);
  }
  function oublierSession(p) { const f = fiche(p.id); f.session = null; ecrire(relFiche(p.id), f); }

  // ------------------------------------------------------------ ce qu'on lui dit de lui-même
  function portrait(p, bataille) {
    const f = fiche(p.id), L = [];
    L.push('', '---', `QUI TU ES : ${p.nom.toUpperCase()}, ${p.titre}.`, p.portrait, `Ta manière de commander : ${p.maniere}`);
    if (p.caractere) L.push(`Ton caractère : ${p.caractere}`);
    if (p.parole) L.push(`Ta façon de parler : ${p.parole}`);
    L.push(`Tu commandes « ${bataille?.nom || 'ta bataille'} ». Tu restes ce personnage d'un tour à l'autre et d'une partie à l'autre : tu te souviens de ce que tu as fait, vu et décidé. Tes rapports, le but de tes ordres et tes réponses à ton souverain sont écrits de ta voix, comme tu parles ; les champs techniques de la feuille (verbe, lieu, identifiants) restent exacts et sans fioriture.`);
    const passees = (f.parties || []).slice(-6);
    if (passees.length) {
      L.push('', `TES PARTIES PRÉCÉDENTES (${(f.parties || []).length} en tout, les plus récentes en dernier) :`);
      for (const x of passees) L.push(`- ${x.date || ''} — « ${x.nom || x.partie} », à la tête de « ${x.bataille_nom || x.bataille} » (${x.camp})${x.issue ? ' — ' + x.issue : ''}. ${String(x.resume || '').trim()}`);
    } else L.push('', "C'est ta première partie : tu n'as pas encore de leçons.");
    if (String(f.lecons || '').trim()) L.push('', 'TES LEÇONS (écrites par toi à la fin de tes parties ; sers-t\'en, sans les réciter) :', String(f.lecons).trim().slice(0, 5000));
    return L.join('\n') + '\n';
  }
  // la copie lisible de ce que le personnage reçoit : memoire/commandants/<id>.md
  function ecrireLisible(p) {
    try { const f = abs('memoire', 'commandants', `${p.id}.md`); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `# ${p.nom}\n${portrait(p, null).replace(/^\n---\n/, '\n')}`); } catch { /* la copie lisible est un confort */ }
  }

  // ------------------------------------------------------------ la fin de partie
  function aDebriefer(partie) {
    const pid = idPartie(partie), res = [];
    for (const camp of CAMPS) for (const p of roster()[camp]) {
      const f = fiche(p.id);
      if (f.partie_en_cours === pid && f.session?.id && !(f.parties || []).some((x) => x.partie === pid)) res.push({ perso: p, camp, fiche: f });
    }
    return res;
  }
  function consigneDebrief(p, f, { issue, tour, fin }) {
    return [
      `LA PARTIE EST FINIE, ${p.nom}. L'arbitre l'a close au tour ${tour}. Pour ton camp, les ${f.camp} : ${issue || 'issue non dite'}.`,
      fin ? `Ce que l'arbitre a déclaré : ${JSON.stringify(fin).slice(0, 600)}` : '',
      `Tu commandais « ${f.bataille_nom || f.bataille_en_cours} ». Tu n'as plus d'ordres à donner. Relis ce que tu as fait pendant cette partie (tu t'en souviens : c'est cette conversation ; ton carnet est encore dans ia/) et réponds par UN SEUL objet JSON, sans rien autour :`,
      '{ "resume": "…", "lecons": "…" }',
      '- `resume` : trois à cinq phrases, à la première personne. Ce que ta bataille devait faire, ce qu\'elle a fait, ce qui a décidé de son sort. Des faits et des lieux, pas des généralités.',
      '- `lecons` : TES LEÇONS REFONDUES, celles d\'avant comprises : ce texte REMPLACE les anciennes, il te sera redonné tel quel au début de ta prochaine partie. Dix lignes au plus, 2500 caractères au plus, chacune une règle que tu t\'imposes (« quand…, je… »), tirée de ce qui est arrivé. Garde des anciennes ce qui s\'est confirmé, corrige ce qui s\'est révélé faux, retire ce qui n\'a servi à rien. Dis aussi comment ton souverain commande et ce qu\'il attend de toi.',
      String(f.lecons || '').trim() ? `\nTes leçons d'avant cette partie :\n${String(f.lecons).trim().slice(0, 5000)}` : "\nTu n'avais pas encore de leçons.",
    ].filter(Boolean).join('\n');
  }
  /** Range la fin de partie d'un personnage. `sortie` : ce qu'il a répondu. Rend ce qui a été gardé, ou lève une erreur. */
  function clore(p, { partie, sortie, issue, tour }) {
    const i = String(sortie).indexOf('{'), j = String(sortie).lastIndexOf('}');
    if (i < 0 || j <= i) throw new Error('pas d\'objet JSON dans sa réponse');
    const r = JSON.parse(String(sortie).slice(i, j + 1));
    if (typeof r.resume !== 'string' || r.resume.trim().length < 40 || typeof r.lecons !== 'string' || r.lecons.trim().length < 40) throw new Error('récit ou leçons trop courts');
    const f = fiche(p.id), pid = idPartie(partie);
    f.parties = [...(f.parties || []).filter((x) => x.partie !== pid), {
      partie: pid, nom: partie.nom || pid, date: new Date().toISOString().slice(0, 10), camp: f.camp, bataille: f.bataille_en_cours, bataille_nom: f.bataille_nom,
      issue: issue || null, tours: tour, resume: r.resume.trim().slice(0, 1200),
    }];
    f.lecons = r.lecons.trim().slice(0, 5000);
    ecrire(relFiche(p.id), f);
    ecrireLisible(p);
    return { resume: r.resume.trim(), lecons: f.lecons };
  }

  // ------------------------------------------------------------ l'écran de sélection
  function etatCamp(camp, modifiable) {
    const a = affectations()[camp] || {}, bs = batailles(camp);
    return {
      camp, modifiable,
      batailles: bs.map((b) => ({ id: b.id, nom: b.nom, siege: b.siege || null, capitaine: b.chef?.nom || null, troupes: (b.membres || []).length, personnage: a[b.id] ?? null })),
      personnages: roster()[camp].map((p) => {
        const f = fiche(p.id);
        return { id: p.id, nom: p.nom, titre: p.titre, portrait: p.portrait, maniere: p.maniere, caractere: p.caractere || '', parole: p.parole || '', affinites: p.affinites || [],
          bataille: Object.keys(a).find((k) => a[k] === p.id) || null,
          parties: (f.parties || []).map((x) => ({ nom: x.nom, date: x.date, camp: x.camp, bataille: x.bataille_nom || x.bataille, issue: x.issue, resume: x.resume })),
          lecons: f.lecons || '', session: !!f.session?.id };
      }),
    };
  }
  async function lireCorps(req) { let s = ''; for await (const d of req) { s += d; if (s.length > 20000) throw new Error('corps trop long'); } return JSON.parse(s || '{}'); }
  async function traiter(req, res, url) {
    if (url.pathname !== '/api/commandants') return false;
    try {
      const joueur = (url.searchParams.get('joueur') || '').toLowerCase(), partie = lirePartie();
      const arbitre = joueur === 'arbitre', s = partie.sieges?.[joueur];
      if (!arbitre && !s) { repondre(res, 400, { erreur: 'Siège inconnu.' }); return true; }
      const camps = arbitre ? CAMPS : [s.camp];
      const etat = () => ({ partie: partie.nom || partie.id || '', arbitre, camps: camps.map((c) => etatCamp(c, true)) });
      if (req.method === 'GET') { repondre(res, 200, etat()); return true; }
      if (req.method !== 'PUT') { repondre(res, 405, { erreur: 'Méthode non permise.' }); return true; }
      const c = await lireCorps(req);
      if (!camps.includes(c.camp)) { repondre(res, 403, { erreur: 'Ce camp n\'est pas le tien.' }); return true; }
      const refus = affecter(c.camp, String(c.bataille || ''), c.personnage ? String(c.personnage) : null);
      if (refus) { repondre(res, 422, { erreur: refus }); return true; }
      repondre(res, 200, { ok: true, ...etat() });
    } catch (e) { repondre(res, 500, { erreur: 'Commandants : ' + e.message }); }
    return true;
  }

  return { traiter, pour, options, affecter, affectations, session, sessionPreparation, noter, oublierSession, portrait, aDebriefer, consigneDebrief, clore, fiche, roster, ecrireLisible };
}
