// LA TABLE DE PHILADELPHIE. Un petit serveur sans dépendance : il sert la page et tient la partie.
//
//   node serveur.mjs            puis http://localhost:8141/
//
//   GET  /api/etat              ce que le joueur voit (jamais les idées réelles des délégués)
//   POST /api/feuille           { ligne, motions, discours, rapport } : enregistre la feuille de la semaine
//   POST /api/pointage          { motion } : le vote tel que le joueur le prévoit
//   POST /api/entretien         { delegue, message, sonder?, offre? } : parler à un délégué
//   POST /api/clore             joue la semaine
//   POST /api/nouvelle          recommence une partie
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { RACINE, donnees, nouvellePartie, lirePartie, ecrirePartie, vueJoueur, ouvertes, LIMITES } from './outils/partie.mjs';
import { cloreSemaine, pointer } from './outils/semaine.mjs';
import { decider, refusDeParler, repliqueToute } from './outils/entretien.mjs';
import { creerIA } from './outils/ia.mjs';

const conf = JSON.parse(fs.readFileSync(path.join(RACINE, 'config.json'), 'utf8'));
const D = donnees(), ia = creerIA(conf.ia);
let P = lirePartie();
if (!P) { P = nouvellePartie(D); ecrirePartie(P); }
let occupe = null;      // ce que le serveur est en train de faire (une semaine qui se joue)
const journal = (m) => console.log(new Date().toISOString().slice(11, 19), m);

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };
const json = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
const corps = (req) => new Promise((ok, ko) => { let s = ''; req.on('data', (d) => { s += d; if (s.length > 200000) req.destroy(); }); req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { ko(e); } }); });
const vue = () => vueJoueur(P, D, { occupe, ia: !!ia });

/** Ne garde d'une motion venue de la page que ce qui est valable. */
function motionValable(m) {
  const ouv = new Set(ouvertes(P, D));
  if (m?.type === 'renvoi') return ouv.has(m.question) ? { type: 'renvoi', question: m.question } : null;
  if (m?.type !== 'adopter' || !Array.isArray(m.elements)) return null;
  const vus = new Set(), els = [];
  for (const e of m.elements.slice(0, 3)) {
    const q = D.regle.Q.get(e?.question);
    if (!q || !ouv.has(q.id) || vus.has(q.id) || !q.options.some((o) => o.id === e.option)) return null;
    vus.add(q.id); els.push({ question: q.id, option: e.option });
  }
  return els.length ? { type: 'adopter', elements: els } : null;
}

async function api(req, res, chemin) {
  if (req.method === 'GET' && chemin === '/api/etat') return json(res, 200, vue());
  if (req.method !== 'POST') return json(res, 405, { erreur: 'Méthode refusée.' });
  const b = await corps(req);

  if (chemin === '/api/nouvelle') {
    if (occupe) return json(res, 409, { erreur: 'Une semaine se joue.' });
    P = nouvellePartie(D, b.graine ? String(b.graine) : undefined); ecrirePartie(P);
    return json(res, 200, vue());
  }
  if (P.phase !== 'ordres') return json(res, 409, { erreur: 'La partie est finie.' });
  if (occupe) return json(res, 409, { erreur: 'La semaine se joue : patientez.' });

  if (chemin === '/api/feuille') {
    const ouv = new Set(ouvertes(P, D)), f = P.feuille;
    for (const [q, o] of Object.entries(b.ligne || {})) if (D.regle.Q.get(q)?.options.some((x) => x.id === o)) f.ligne[q] = o;
    if (Array.isArray(b.motions)) f.motions = b.motions.map(motionValable).filter(Boolean).slice(0, LIMITES.motions);
    if (Array.isArray(b.discours)) f.discours = b.discours.filter((d) => D.parId.get(d?.orateur)?.etat === 'va' && d.orateur !== 'washington' && ouv.has(d.question) && D.regle.Q.get(d.question).options.some((o) => o.id === d.option))
      .map((d) => ({ orateur: d.orateur, question: d.question, option: d.option })).slice(0, LIMITES.discours);
    if (typeof b.rapport === 'boolean') f.rapport = b.rapport;
    ecrirePartie(P);
    return json(res, 200, vue());
  }

  if (chemin === '/api/pointage') {
    const m = motionValable(b.motion);
    if (!m) return json(res, 400, { erreur: 'Motion illisible, ou question pas encore ouverte.' });
    return json(res, 200, pointer(P, D, m));
  }

  if (chemin === '/api/entretien') {
    const id = String(b.delegue || ''), refus = refusDeParler(P, D, id);
    if (refus) return json(res, 409, { erreur: refus });
    const message = String(b.message || '').slice(0, 1200);
    const { decision } = decider(P, D, id, { sonder: b.sonder, offre: b.offre });
    const fil = ((P.entretiens[P.semaine] ||= {})[id] ||= []);
    let texte = repliqueToute(D, id, decision);
    if (ia) { try { texte = await ia.replique(P, D, id, { message, decision, fil }); } catch (e) { journal(`entretien ${id} : l'IA n'a pas répondu (${e.message})`); } }
    fil.push({ de: 'vous', texte: message || decision.demande || '', demande: b.sonder ? { sonder: b.sonder } : b.offre ? { offre: b.offre } : null });
    fil.push({ de: 'lui', texte, decision: decision.type === 'causer' ? null : { type: decision.type, dit: decision.dit } });
    ecrirePartie(P);
    return json(res, 200, { ...vue(), reponse: { texte, decision } });
  }

  if (chemin === '/api/clore') {
    occupe = { quoi: 'semaine', depuis: Date.now() };
    try {
      const film = await cloreSemaine(P, D, { ia, journal });
      ecrirePartie(P);
      journal(`semaine ${film.semaine} jouée : ${film.votes.length} vote(s)`);
      return json(res, 200, { ...vueJoueur(P, D, { occupe: null, ia: !!ia }), film });
    } finally { occupe = null; }
  }
  return json(res, 404, { erreur: 'Inconnu.' });
}

http.createServer(async (req, res) => {
  const chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try {
    if (chemin.startsWith('/api/')) return await api(req, res, chemin);
    const rel = chemin === '/' ? 'index.html' : chemin.replace(/^\/+/, '');
    const fichier = path.join(RACINE, 'page', rel);
    if (!fichier.startsWith(path.join(RACINE, 'page')) || !fs.existsSync(fichier) || !fs.statSync(fichier).isFile()) { res.writeHead(404); return res.end('Introuvable'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(fichier)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(fichier));
  } catch (e) {
    journal('erreur : ' + (e.stack || e.message));
    if (!res.headersSent) json(res, 500, { erreur: e.message });
  }
}).listen(conf.port, () => journal(`Philadelphie 1787 : http://localhost:${conf.port}/  (IA ${ia ? 'active, ' + conf.ia.modele : 'éteinte'})`));
