## Retour d’une carte selon sa boîte

```mermaid
timeline TD
  Boîte 1 : 1 jour
  Boîte 2 : 3 jours
  Boîte 3 : 7 jours
  Boîte 4 : 14 jours
  Boîte 5 : 30 jours
```

Une nouvelle carte entre dans la boîte 1 après sa première révision.

## Les trois réponses

```mermaid
flowchart TD
  C[Carte] -->|Su| S[Boîte suivante]
  C -->|Difficile| D[Même boîte, demain]
  C -->|Raté| R[Boîte 1]
```

« Su » fait monter la carte jusqu’à la boîte 5 au plus.

## Plan du chapitre

```mermaid
mindmap
  root((Mode d’emploi))
    À quoi il sert
    Transcription
      Passages mal lus
      Formules et tableaux
    Révision
      Flashcards
      Quiz
```
