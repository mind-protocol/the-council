const DATE = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/.~-]\d{1,2}[/.~-]\d{2,4})\b/g;
const NUMBER = /\b\d+(?:[.,]\d+)?\b/g;
const NAME = /\b[A-ZÀ-ÖØ-Ý][a-zà-öø-ÿ]{2,}(?:[- ][A-ZÀ-ÖØ-Ý][a-zà-öø-ÿ]{2,})*\b/g;
const OBJECT_WORDS = new Set([
  "fichier", "fichiers", "registre", "rapport", "prototype", "test", "tests",
  "url", "preuve", "preuves", "transaction", "message", "diagnostic", "code",
  "script", "donnée", "données", "mesure", "mesures", "document", "atlas",
  "planche", "entrée", "relevé", "relevés", "wallet", "mint"
]);
const PROMISE_WORDS = new Set([
  "ferai", "fera", "ferons", "voudrais", "souhaite", "souhaitons", "promets",
  "bientôt", "devrait", "pourrait", "envisage", "prévoit", "prévoir"
]);
const ACT_WORDS = new Set([
  "créé", "écrit", "exécuté", "vérifié", "mesuré", "publié", "reçu", "envoyé",
  "testé", "produit", "généré", "comparé", "observé", "conservé", "documenté"
]);
const FALSE_NAMES = new Set([
  "Aucun", "Aucune", "Cette", "Cet", "Ces", "Dans", "Avec", "Sans", "Pour",
  "Mais", "Selon", "Tout", "Toute", "Chaque", "Comme", "Une", "Un", "Le", "La", "Les", "Si"
]);

function words(text) {
  return text.normalize("NFC").toLowerCase().match(/[\p{L}\p{N}_'-]+/gu) ?? [];
}

function uniqueMatches(text, regex) {
  return [...new Set(text.match(regex) ?? [])];
}

export function analyseText(text) {
  const ws = words(text);
  const count = set => ws.filter(w => set.has(w)).length;
  const dates = uniqueMatches(text, DATE);
  const nombres = uniqueMatches(text, NUMBER).filter(n => !dates.some(d => d.includes(n)));
  const noms = uniqueMatches(text, NAME).filter(n => !FALSE_NAMES.has(n));
  const objets = [...new Set(ws.filter(w => OBJECT_WORDS.has(w)))];
  const promesses = count(PROMISE_WORDS);
  const actes = count(ACT_WORDS);
  const indices = dates.length + nombres.length + noms.length + objets.length + actes;
  const abstractions = promesses + ws.filter(w => /(?:tion|isme|ité)$/.test(w)).length;
  return {
    caracteres: text.length,
    mots: ws.length,
    objets, noms, nombres, dates, actes, promesses, abstractions,
    indice_ancrage: Number((indices / Math.max(1, indices + abstractions)).toFixed(3))
  };
}

export function diagnostiquer(dossier) {
  if (!dossier?.titre || !dossier?.texte) throw new Error("Chaque cas exige un titre et un texte.");
  const consentement = dossier.consentement ?? { publication: false, preuve: null };
  const analyse = analyseText(dossier.texte);
  return {
    protocole: "Planche I / 1.0",
    genere_le: new Date().toISOString(),
    cas: { titre: dossier.titre, auteur: dossier.auteur ?? "non déclaré", nature: dossier.nature ?? "inconnue" },
    consentement: {
      publication: consentement.publication === true,
      preuve: consentement.preuve ?? null,
      statut: consentement.publication === true && consentement.preuve ? "documenté" : "non publiable"
    },
    relevés: analyse,
    diagnostic: analyse.indice_ancrage >= 0.6
      ? "Production fortement ancrée dans des éléments vérifiables."
      : analyse.indice_ancrage >= 0.35
        ? "Production mixte : les éléments concrets ne dominent pas nettement."
        : "Production surtout abstraite ou promissoire selon ce protocole.",
    avertissement: "Mesure lexicale exploratoire : elle ne prouve ni vérité, ni qualité, ni santé d’une personne."
  };
}
