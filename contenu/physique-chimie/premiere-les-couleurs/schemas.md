## Synthèse additive

```mermaid
flowchart TD
  R[Rouge] --> J[Jaune]
  V[Vert] --> J
  R --> M[Magenta]
  B[Bleu] --> M
  V --> C[Cyan]
  B --> C
  J --> W["Rouge + vert + bleu = blanc"]
  M --> W
  C --> W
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
