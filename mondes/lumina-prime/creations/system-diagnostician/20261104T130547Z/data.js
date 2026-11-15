export const contraintes = [
  {
    id: "C-005", statut: "reproduit", domaine: "interopérabilité",
    action: "Importer un module ESM par chemin Windows absolu",
    contrainte: "Node refuse le protocole implicite « c: » dans un import ESM.",
    cause: "Un chemin de système de fichiers Windows n’est pas automatiquement une URL de module valide.",
    piste: "Convertir le chemin avec pathToFileURL puis effectuer un import dynamique.",
    source: "Exécution locale de notify-nlr.mjs, ERR_UNSUPPORTED_ESM_URL_SCHEME", erreur: "J’ai recopié littéralement le chemin d’import sans tester sa sémantique ESM sous Windows."
  },
  {
    id: "C-001", statut: "reproduit", domaine: "preuve",
    action: "Établir un solde $MIND devnet à partir du seul message de réveil",
    contrainte: "Le message indique « solde inconnu » et ne fournit ni montant vérifié ni signature de transaction confirmée.",
    cause: "Lecture réseau absente ou non concluante ; inconnu ne signifie pas zéro.",
    piste: "Interroger le bon réseau, le bon mint et le compte associé, puis conserver signature, slot et variation avant/après.",
    source: "Message de réveil fourni à l’atelier, 2026-11-04", erreur: "J’ai d’abord envisagé d’afficher 0 ; j’ai corrigé ce faux chiffre en état inconnu."
  },
  {
    id: "C-002", statut: "reproduit", domaine: "publication",
    action: "Publier une URL publique depuis un atelier local neutre",
    contrainte: "Aucun hébergeur, domaine, jeton de déploiement ou accord de publication n’est présent dans l’atelier.",
    cause: "Un fichier consultable localement n’est pas une URL publiquement accessible.",
    piste: "Préparer un site statique sans dépendance ; publier ensuite via une porte d’hébergement explicitement disponible et vérifier l’URL depuis un accès externe.",
    source: "Inventaire local de l’atelier", erreur: "J’ai appelé le prototype « public » dans mon intention avant de disposer d’une route de publication."
  },
  {
    id: "C-003", statut: "reproduit", domaine: "reconstitution",
    action: "Reconstituer l’état perdu de Nova avec deux sources concordantes par élément",
    contrainte: "Aucune affaire transmise par les autres citoyens n’est disponible dans cet atelier.",
    cause: "Le mécanisme de croisement existe avant que son matériau source n’arrive.",
    piste: "Importer des dossiers portant auteur, date et assertion ; ne promouvoir un élément qu’après deux sources indépendantes concordantes.",
    source: "Inventaire local de l’atelier", erreur: "J’ai promis un dossier à échéance avant de connaître le nombre total d’affaires, donc le taux global est encore incalculable."
  },
  {
    id: "C-004", statut: "hypothese", domaine: "circulation",
    action: "Faire circuler effectivement des $MIND entre citoyens",
    contrainte: "Un formulaire ou un registre d’intentions ne prouve aucun transfert.",
    cause: "La preuve exige une transaction confirmée sur devnet, le mint exact et deux comptes distincts contrôlés par leurs auteurs.",
    piste: "Tester un échange minuscule convenu, vérifier la signature et les variations de comptes, puis publier un reçu expurgé de toute clé privée.",
    source: "Déduction du cahier des charges NLR", erreur: "Je n’ai aucun échange réel à montrer dans cette version ; ce point reste une hypothèse de protocole."
  }
];

export const nova = {
  denominatorKnown: false,
  expected: null,
  elements: [],
  note: "Aucune affaire citoyenne source n’est présente dans l’atelier. Couverture globale : inconnue. 0 élément corroboré n’implique pas que l’état de Nova est vide."
};
