// Essai de outils/verbes-commandant.mjs : node outils/essais/verbes-commandant.essai.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verbesDe, consigne, verifier, correction } from '../verbes-commandant.mjs';

const ICI = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const cfg = JSON.parse(fs.readFileSync(path.join(ICI, 'echelles', 'ville.json'), 'utf8'));
let ok = 0, ko = 0;
const dire = (nom, vrai) => { if (vrai) ok++; else { ko++; console.log('ÉCHEC : ' + nom); } };

const col = verbesDe(cfg, 'colonne');
dire('la colonne sait assaillir une porte', col.has('assaillir-porte'));
dire('la colonne sait toujours tenir, se porter, se replier', ['tenir', 'se-porter', 'se-replier'].every((v) => col.has(v)));
dire('la colonne ne sait pas brûler', !col.has('bruler-point'));

const cat = (o) => (o.unite === 'n-chev' ? 'cavalerie' : 'colonne');
const r = verifier([
  { bataille: 'centre', verbe: { id: 'assaillir-porte' }, but: 'x' },                       // identifiant du catalogue
  { unite: 'n-arcs', verbe: 'Tenir un rempart', but: 'x' },                                  // libellé exact, écrit en phrase
  { unite: 'n-armes', verbe: { id: 'autre', libelle: 'Se replier', libre: true }, but: 'x' }, // libre, mais c'est un verbe connu
  { unite: 'n-armes', verbe: 'Escorter les enfants royaux jusqu\'au quai', but: 'x' },       // vraiment hors catalogue
  { unite: 'n-chev', verbe: { id: 'assaillir-rempart' }, but: 'x' },                         // pas pour la cavalerie
  { bataille: 'centre', reorganisation: { action: 'detacher', troupe: 'n-arcs' } },          // laissé tel quel
], cfg, cat);
dire('identifiant gardé', r.ordres[0].verbe.id === 'assaillir-porte' && r.ordres[0].verbe.libre === false);
dire('libellé reconnu', r.ordres[1].verbe.id === 'tenir-rempart');
dire('verbe libre connu rangé', r.ordres[2].verbe.id === 'se-replier' && r.ordres[2].verbe.libre === false);
dire('deux ordres hors catalogue', r.hors.length === 2 && r.hors[0].rang === 4 && r.hors[1].rang === 5);
dire('l\'ordre hors catalogue repart en verbe libre, avec son libellé', r.ordres[3].verbe.libre === true && r.ordres[3].verbe.libelle.startsWith('Escorter'));
dire('un identifiant inconnu sans libellé garde de quoi passer', verifier([{ unite: 'n-armes', verbe: { id: 'charger' }, but: 'x' }], cfg, cat).ordres[0].verbe.libelle === 'charger');
dire('la réorganisation passe', !!r.ordres[5].reorganisation);
dire('la consigne nomme les verbes', consigne(cfg, ['colonne', 'cavalerie', 'colonne']).includes('`assaillir-porte`'));
dire('la correction cite la phrase', correction(r.hors, cfg).includes('Escorter les enfants'));

console.log(`${ok} essai(s) réussi(s), ${ko} échec(s)`);
process.exit(ko ? 1 : 0);
