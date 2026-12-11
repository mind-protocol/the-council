// Les tirages secrets de mise en place (chapitre 3 de regles/livret.md).
//   node outils/tirages.mjs            ajoute « tirages » à etat/verite.json s'il n'y est pas
//   node outils/tirages.mjs --force    les refait (à ne faire qu'avec une partie neuve)
// N'AFFICHE AUCUN RÉSULTAT : on peut le lancer devant les joueurs. Le MJ les lit dans la vérité.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FICHIER = path.join(RACINE, 'etat', 'verite.json');
const force = process.argv.includes('--force');
const d = (n = 1, faces = 6) => Array.from({ length: n }, () => crypto.randomInt(1, faces + 1)).reduce((a, b) => a + b, 0);

if (!fs.existsSync(FICHIER)) {
  console.error("etat/verite.json n'existe pas : lancer d'abord « node outils/installer-partie.mjs ».");
  process.exit(1);
}
const verite = JSON.parse(fs.readFileSync(FICHIER, 'utf8'));
if (verite.tirages && !force) {
  console.log('Tirages déjà faits : rien de changé.');
  process.exit(0);
}

// Loyauté des semences : 2d6 + modificateur. 3 ou moins félon, 4 à 6 vénal, 7 et plus loyal.
const semences = { 'fumee-des-mers': 3, 'voleur-de-moutons': 2, vermithor: -1, 'aile-d-argent': -1 };
const loyautes = {};
for (const [dragon, mod] of Object.entries(semences)) {
  const total = d(2) + mod;
  loyautes[dragon] = { total, loyaute: total <= 3 ? 'felon' : total <= 6 ? 'venal' : 'loyal' };
}

// Où est Vhagar : 1d6. Délais en tours d'assaut d'une heure.
const v = d();
const vhagar = v === 1 ? { situation: 'à une demi-journée', corbeau_tours: 2, vol_tours: 2 }
  : v <= 3 ? { situation: 'en campagne dans le Conflans', corbeau_tours: 4, vol_tours: 2 }
  : v <= 5 ? { situation: 'à Harrenhal', corbeau_tours: 6, vol_tours: 4 }
  : { situation: 'introuvable', corbeau_tours: null, vol_tours: null };

const h = d(2);
const t = d();
const vent = { 1: 'nord', 2: 'est', 3: 'sud-est', 4: 'sud-est', 5: 'ouest', 6: 'calme' }[d()];

// L'ost du roi : 1d6 pour le premier jour possible, 1d6 pour le premier créneau (matin/soir).
// À partir de ce créneau, l'avant-garde ne peut arriver qu'après un jet horaire de 1d6 (5+).
// Les deux camps connaissent une fenêtre, pas l'heure d'arrivée effective.
const o = d(), o2 = d();
const ost = { jet: o, jour_avant_garde: o === 1 ? 4 : o <= 3 ? 5 : o <= 5 ? 6 : 7, demi_journee: o2 <= 3 ? 'matin' : 'soir', retards_demi_journees: 0 };
ost.jour_gens_de_pied = ost.jour_avant_garde + 2;

verite.tirages = {
  _: 'MJ SEUL. Tirages de mise en place, chapitre 3 du livret. jour_avant_garde et demi_journee fixent le premier créneau possible, pas une arrivée certaine. Dès ce créneau, un jet horaire de 1d6 réussit sur 5+. Ne change que vhagar.corbeau_parti_au_tour et ost.retards_demi_journees.',
  loyautes,
  vhagar: { jet: v, ...vhagar, corbeau_parti_au_tour: null },
  helaena: { jet: h, peut_monter: h >= 10, rejet_si_enfants_menaces: '8+' },
  tresor: { jet: t, part_presente: t === 1 ? 1 : t <= 3 ? 0.5 : 0.25 },
  ost,
  vent,
};
fs.writeFileSync(FICHIER, JSON.stringify(verite, null, 2) + '\n');
console.log('Tirages secrets faits et rangés dans etat/verite.json (non affichés).');
