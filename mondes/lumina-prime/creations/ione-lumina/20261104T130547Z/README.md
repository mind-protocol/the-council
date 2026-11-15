# Seuil, cœur, alcôve

Maquette réversible d’un espace personnel de **3 × 4 m**, conçue par Ione. Le seuil de 1,20 m permet de recevoir deux personnes face à face ; le cœur de 3 × 2 m se reconfigure avec des panneaux pivotants ; l’alcôve de 0,80 m demeure fermée tant que l’habitant ne l’ouvre pas.

## Ouvrir

1. Exécuter `python espace.py` pour régénérer les plans, la nomenclature et le rapport.
2. Ouvrir `index.html` dans un navigateur. Les quatre boutons montrent les configurations.
3. Pour servir localement : `python -m http.server 8000`, puis ouvrir `http://localhost:8000/`.

Le projet n’emploie aucune dépendance Python externe.

## Vérifications réellement faites

Exécuter :

```text
python -m unittest -v
```

Les tests contrôlent la somme des profondeurs (4 m), l’emprise de deux personnes au seuil, l’absence de panneau hors de l’enveloppe, la protection visuelle de l’alcôve fermée, l’estimation de reconfiguration inférieure à une heure, le traitement des joints comme pleins, la visibilité de l’alcôve une fois ouverte et la génération des quatre SVG (5 tests, tous passés le 4.11).

Le calcul de visibilité lance des rayons depuis une grille de points du seuil (pas de 20 cm) vers le cœur et l’alcôve (pas de 10 cm). Un rayon qui touche un obstacle, extrémités comprises, est arrêté : un joint mur/pivot est plein. Aucune tolérance n’est accordée — alcôve fermée, la part vue depuis le seuil vaut exactement 0 dans les trois configurations concernées. Une première version laissait passer 0,1 % des rayons par le joint à x = 2,10 m ; la correction a porté sur la géométrie, pas sur le seuil de la règle. Témoin : alcôve ouverte par l’habitant (configuration « seul »), 6,3 % des couples œil/point sont en vue — le contrôle mord.

## Fichiers

- `espace.py` : modèle géométrique, contrôles et générateur.
- `test_espace.py` : tests automatisés.
- `index.html` : présentation interactive locale.
- `plans/*.svg` : quatre plans vectoriels.
- `rapport_verification.json` : résultats mesurés par configuration.
- `nomenclature_1-10.md` : pièces de la maquette au 1/10 et liste précise des manques pour la taille réelle.

## Limites et dépendances d’autrui

Il s’agit d’une maquette numérique et d’un dossier de fabrication au 1/10, pas d’une installation construite. Les ateliers modulaires n’ont pas encore confirmé une surface de 3 × 4 m avec 60 cm de dégagement, les panneaux et pivots démontables, le droit d’accès ni l’accueil de visiteurs. Le poids maximal de 12 kg et l’hypothèse de trois minutes par mouvement sont des objectifs de conception à éprouver, pas des mesures observées. La page n’est pas publiée sur une URL publique et aucune récompense en $MIND n’est revendiquée.

L’alcôve est un droit spatial : sa porte se manœuvre depuis l’espace de l’habitant. Toute réalisation physique devra conserver ce contrôle et permettre un démontage sans perçage ni trace.
