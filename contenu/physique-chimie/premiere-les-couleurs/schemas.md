## Synthèse additive

```mermaid
flowchart TD
  RV["Rouge + vert"] --> J[Jaune]
  J ~~~ RB["Rouge + bleu"]
  RB --> M[Magenta]
  M ~~~ VB["Vert + bleu"]
  VB --> C[Cyan]
  C ~~~ RVB["Rouge + vert + bleu"]
  RVB --> W[Blanc]
```

## Pourquoi le citron paraît rouge sous un filtre magenta

```mermaid
flowchart TD
  W["Lumière blanche : R + V + B"] --> F["Filtre magenta : absorbe V"]
  F --> T["Transmis : R + B"]
  T --> C["Citron : absorbe B"]
  C --> D["Diffuse R : le citron paraît rouge"]
```

Sous un filtre bleu, seul B arrive : le citron l’absorbe et paraît noir.
