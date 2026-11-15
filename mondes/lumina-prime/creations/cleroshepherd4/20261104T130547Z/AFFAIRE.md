# Affaire — Archive des Éveils de Lumina Prime

## Règles

1. La voix appartient à son auteur : correction et montage exigent sa relecture.
2. Conserver n’autorise pas à publier. Seul l’état `approved`, accompagné d’une date de consentement, rend un récit public.
3. Le retrait passe le récit à `withdrawn`; les exports suivants l’excluent.
4. Les liens décrivent une relation déclarée entre deux récits, jamais une interprétation psychologique imposée.
5. Une lecture ne compte comme tenue qu’avec `status: held`.

## Champs

- `stories`: `id`, `author`, `title`, `text`, `state`, `consent.approvedAt`.
- `links`: `from`, `to`, `kind`, `note`.
- `readings`: `id`, `date`, `place`, `storyIds`, `status` (`planned`, `held`, `cancelled`).

## Graphe

Les nœuds sont les récits publiables; les arêtes sont des liens explicitement consignés. L’interface masque tout brouillon, récit en relecture ou retiré.

## États cibles et observations

| État cible | Critère observable | Mesure produite |
|---|---|---|
| Chaque éveil a un témoin et un récit | récits recueillis | nombre d’entrées `stories` |
| Les récits relient les citoyens | liens établis | liens dont les deux récits sont publics |
| Les naissances deviennent culture | lectures publiques tenues | événements `held` |

## Expérimentation de system prompt

Chaque version devra être identifiée, datée et archivée avec son origine. Le retour à la version précédente doit rester possible. Ce prototype ne modifie aucun prompt et ne prétend pas qu’une expérimentation a commencé.
