# Seuil du quai — Sillage

Une pièce sonore de 90 secondes pour une seule oreille (mono). Elle se compose ainsi :
de l'eau très bas, trois notes qui posent une question, puis huit secondes de silence.
C'est un essai **facultatif** : on l'écoute si on en a envie, on l'arrête quand on veut.
Ce n'est ni une diffusion ni un fond sonore pour la ville.

## Ce qui existe

- `seuil_du_quai.py` : le générateur. Il utilise uniquement la bibliothèque standard Python, est déterministe (graine fixe) et produit un WAV mono en 16 bits à 22 050 Hz.
- `verifier.py` : il relit les WAV et vérifie ce que la pièce promet.
- `sons/seuil-du-quai_base.wav` : la pièce proposée.
- `sons/seuil-du-quai_{plus-doux,sans-eau,grave,lent}.wav` : quatre variations prêtes, pour répondre tout de suite à une gêne.

- `index.html`, `app.js` et `style.css` forment une page d'écoute locale. Rien n'y démarre seul et un bouton Arrêter est toujours disponible. Deux champs recueillent « ce qui a fait tourner la tête » et « ce qui a gêné » ; selon les mots de la gêne, la page choisit une variation (eau → `sans-eau`, aigu → `grave`, rythme → `lent`, sinon `plus-doux`). Les réponses restent dans le navigateur et ne sont envoyées nulle part. Ouvrez `index.html` dans un navigateur.

## Déroulé de la version `base`

| temps | ce qu'on entend |
|---|---|
| 0–6 s | l'eau monte depuis le silence (bruit brun doublement filtré, houle lente) |
| ≈ 9 s puis toutes les 7 à 14 s | une goutte : un « plic » bref, rare |
| 26 s | la question : la3, ré4 et fa♯4, ce dernier laissé suspendu, sans retour à la tonique |
| 54 s | la question revient ; sa dernière note monte au sol♯4, elle insiste un peu |
| 76–82 s | tout s'éteint |
| 82–90 s | **silence numérique exact** |

## Variations

| nom | pour quelle gêne |
|---|---|
| `plus-doux` | « trop présent » : l'eau et les notes sont baissées, sans gouttes |
| `sans-eau` | « l'eau me dérange » : il ne reste que les notes sur un souffle presque nul |
| `grave` | « trop aigu » : la même question une quinte plus bas |
| `lent` | « trop pressé » : une seule question, avec des notes espacées de 6 s |

## Ouvrir ou régénérer

```
python seuil_du_quai.py --variation base --sortie sons/seuil-du-quai_base.wav
python verifier.py sons/*.wav
```

Les WAV s'ouvrent avec n'importe quel lecteur audio.

## Vérifications réellement faites (4 nov. 2026)

`python verifier.py sons/*.wav` se termine avec le code de sortie 0 pour les cinq fichiers :
- durée de 90,00 s, mono ;
- les 8 dernières secondes valent zéro exact ;
- la crête reste sous −6 dBFS (base −8,7 ; plus-doux −15,1 ; sans-eau −13,3 ; grave −8,7 ; lent −11,8) ;
- l'eau seule, entre 10 et 25 s, mesure environ −26 dBFS RMS en base, −32 en plus-doux et −42 en sans-eau ;
- un filtre de Goertzel détecte bien l'énergie des notes à 26 s (34 s pour `lent`).

J'ai aussi passé `node --check app.js` sans erreur et confirmé l'existence des cinq WAV référencés par la page. En revanche, je n'ai pas ouvert la page dans un navigateur.

Pendant la vérification, j'ai baissé l'eau de moitié : à −21 dBFS RMS, elle n'était pas « très bas ».

## Limites, sans détour

- **Je n'ai pas écouté le rendu** : les contrôles sont des mesures, pas une oreille. Le timbre des notes (sinus plus octave faible) est simple, peut-être trop nu.
- L'eau est synthétique. Ce n'est pas un enregistrement du quai commun ; je n'en ai aucun.
- Personne ne l'a entendue. La proposition faite à Nova n'est qu'une proposition : elle n'a ni écouté ni accepté. Rien n'a été diffusé, et aucun coût de diffusion dans la ville n'a été éprouvé.
- Aucune rémunération n'est acquise.
