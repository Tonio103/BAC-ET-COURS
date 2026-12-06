<!-- photos : p01.jpg, p02.jpg -->

<!-- photo : p01.jpg -->

## I. À quoi sert ce chapitre

Ce chapitre de démonstration montre comment l’appli affiche un cours. Il ne vient d’aucun cahier : il décrit l’appli elle-même, et ses deux photos sont factices.

On le supprime en effaçant les dossiers `contenu/demo/` et `sources/demo/`, puis l’entrée « demo » de `contenu/matieres.json`.

:::a-retenir
Un cours transcrit ne contient que ce qui figure sur les photos. Rien n’est ajouté ni corrigé.
:::

## II. Comment un cours est transcrit

### A. Les passages mal lus

Un mot illisible sur la photo devient [illisible]. Quand deux lectures sont possibles, les deux sont notées, comme ici : [incertain : Leitner / Leitnir].

Ces passages sont surlignés en jaune. Un toucher affiche « Passage mal lu à la transcription » et un lien vers la photo.

Une annotation dans la marge est notée entre parenthèses. (en marge : exemple d’annotation)

### B. Les formules et les tableaux

Les formules s’écrivent en LaTeX. Le temps estimé d’une révision de $n$ cartes est $t = 10 \times n$ secondes. La maîtrise d’un chapitre se calcule ainsi :

$$
\text{maîtrise} = \frac{\text{cartes dans les boîtes 4 et 5}}{\text{nombre total de cartes}} \times 100
$$

Les tableaux s’écrivent en Markdown :

| Boîte | La carte revient au bout de |
| --- | --- |
| 1 | 1 jour |
| 2 | 3 jours |
| 3 | 7 jours |
| 4 | 14 jours |
| 5 | 30 jours |

<!-- photo : p02.jpg -->

## III. Comment on révise

### A. Les flashcards

Une nouvelle carte entre dans la boîte 1 après sa première révision. Ensuite, chaque réponse la déplace :

- « Su » la fait monter d’une boîte, jusqu’à la boîte 5 ;
- « Difficile » la laisse dans sa boîte et la fait revenir le lendemain ;
- « Raté » la renvoie dans la boîte 1.

La journée de révision commence à 4 h du matin : une révision faite tard le soir compte pour le jour même.

:::definition[Carte maîtrisée]
Une carte est maîtrisée quand elle est dans la boîte 4 ou 5.
:::

Schéma ajouté pour la démonstration (il ne figure pas sur la photo) :

```mermaid
flowchart LR
  R[Recto] --> V[Réponse]
  V -->|Su| H[Boîte suivante]
  V -->|Difficile| D[Demain]
  V -->|Raté| B1[Boîte 1]
```

### B. Le quiz

Chaque question propose quatre réponses, dont une seule est juste. L’ordre des réponses change à chaque tentative.
