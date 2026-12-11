// CE QU'UN ENNEMI VOIT D'UNE POSTURE. La « posture » d'un pion est une note de l'arbitre : elle dit ce que fait la troupe,
// mais aussi ce qu'elle VEUT, qui elle vise, ce qu'on lui a ordonné (« revenus cachés au Crochet : le cavalier de Vhagar
// dort sous la garde des lances »). Montrée telle quelle à l'adversaire, elle lui livrait l'intention dès que le pion
// était vu. Ici on n'en garde que ce qu'un homme sur un rempart peut constater : une attitude, en deux ou trois mots.
//
//   postureVue(p, famille) → 'en marche' | 'sur le rempart' | … | null (rien à en dire)
//
// DES FAITS, PAS DE LA PROSE, pour ce qui pèse sur la décision de l'ennemi (une troupe : ni navire ni dragon) :
//   « à l'escalade »   seulement si le moteur l'a marquée ce tour (escalade_au_tour : l'outil `escalade`, ou un combat de
//                      passage « escalade ») ; fin-de-tour efface la marque du tour d'avant.
//   « sur le rempart » seulement sur `sur_rempart` (outils/remparts.mjs, posé par le suivi de l'horloge).
// Une posture qui PARLE d'échelles ou de rempart sans ce fait (« ira à l'escalade quand… », « au pied du rempart ») ne donne
// qu'une attitude neutre : en marche, en garde, au repos. Sinon 800 hommes en garde sur un quai se lisaient « à l'escalade ».
//
// L'arbitre peut dire lui-même ce qui se voit : "posture_vue": "…" sur le pion prime sur tout (« aucune » : rien).
// Module pur : ni lecture ni écriture.

const NAVIRES = [
  [/blocus/i, 'en blocus'],
  [/abord|[ée]peronn|combat|engag/i, 'au combat'],
  [/batterie|bombard|tir/i, 'en batterie'],
  [/quai|amarr/i, 'à quai'],
  [/mouill|ancre/i, 'au mouillage'],
  [/voile|route|croisi|remont|descend|fait force|cingl/i, 'sous voiles'],
];
const DRAGONS = [
  [/abattu|mort/i, 'abattu'],
  [/cha[iî]ne|encha[iî]n/i, 'à la chaîne'],
  [/vol|plane|survol|pique/i, 'en vol'],
  [/pos[ée]|au sol|repos|souffle|dort/i, 'posé'],
];
const TROUPES = [
  [/d[ée]route|fuit|fuite|d[ée]band/i, 'en fuite'],
  [/rendu|d[ée]pos[ée] les armes/i, 'rendus'],
  [/escalad|[ée]chelle/i, "à l'escalade"],
  [/sape|mine\b|creus/i, 'au travail de sape'],
  [/m[êe]l[ée]e|combat|assaut|charge|se bat|engag/i, 'au combat'],
  [/barricad|retranch/i, 'retranchés'],
  [/rempart|courtine|parapet|cr[ée]neau|chemin de ronde/i, 'sur le rempart'],
  [/batterie|en position de tir|tire\b|tirent/i, 'en batterie'],
  [/en marche|marche vers|se porte|avance|colonne|quitte|repli|recul|d[ée]croch/i, 'en marche'],
  [/pill|r[ée]quisition|incendi|met le feu/i, 'au pillage'],
  [/ralli|rang[ée]s? en bataille|en ligne|en bataille|d[ée]ploy/i, 'rangés en bataille'],
  [/garde|poste|faction|tient|tiennent/i, 'en garde'],
  [/repos|bivouac|campe|dort|dorment/i, 'au repos'],
];

const DE_FAIT = new Set(["à l'escalade", 'sur le rempart']), NEUTRES = new Set(['en fuite', 'rendus', 'en marche', 'en garde', 'au repos']);
export function sapeEnCours(p) {
  const t = String(p?.posture || '');
  return /sape|mine\b|creus/i.test(t) && !/interromp|cess|arr[êe]t|suspend|abandonn|termin|achev/i.test(t);
}

export function postureVue(p, famille) {
  if (!p) return null;
  if (typeof p.posture_vue === 'string') { const v = p.posture_vue.trim(); return !v || /^(aucune|rien|non)$/i.test(v) ? null : v.slice(0, 60); }
  const t = String(p.posture || '');
  if (famille !== 'dragons' && famille !== 'navires') {
    const escalade = Number.isFinite(p.escalade_au_tour), rempart = !!p.sur_rempart;
    if (/d[ée]route|fuit|fuite|d[ée]band/i.test(t) || /d[ée]route/i.test(String(p.etat || ''))) return 'en fuite';
    if (/rendu|d[ée]pos[ée] les armes/i.test(t)) return 'rendus';
    if (escalade) return "à l'escalade";
    if (/cach|embusqu|dissimul|tapi/i.test(t)) return 'dissimulés';
    // Une posture qui nomme la sape mais dit qu'elle est interrompue ne doit pas être publiée comme un chantier actif.
    // Le combat garde priorité s'il est également décrit : l'ouvrage peut être interrompu pendant que la troupe se bat.
    if (/(?:sape|mine\b|creus)/i.test(t) && !sapeEnCours(p)
      && !/m[êe]l[ée]e|combat|assaut|charge|se bat|engag/i.test(t)) return 'ouvrage interrompu';
    let prive = false;      // la prose disait escalade ou rempart, sans le fait
    for (const [re, dit] of TROUPES) {
      if (!re.test(t)) { if (dit === 'sur le rempart' && rempart) return dit; continue; }
      if (DE_FAIT.has(dit)) { if (dit === 'sur le rempart' && rempart) return dit; prive = true; continue; }
      if (prive && !NEUTRES.has(dit)) continue;
      return dit;
    }
    if (rempart) return 'sur le rempart';
    return prive ? (p.en_marche ? 'en marche' : 'en garde') : null;
  }
  if (!t.trim()) return null;
  // ce qui est caché ne montre pas ce qu'il fait : s'il est vu, on voit qu'il se cache
  if (famille !== 'dragons' && famille !== 'navires' && /cach|embusqu|dissimul|tapi/i.test(t)) return 'dissimulés';
  const table = famille === 'navires' ? NAVIRES : famille === 'dragons' ? DRAGONS : TROUPES;
  for (const [re, dit] of table) if (re.test(t)) return dit;
  return null;
}
