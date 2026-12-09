## Oxydant et réducteur

```mermaid
mindmap
  root((Oxydoréduction))
    Oxydant
      Reçoit des électrons
      Est réduit
    Réducteur
      Donne des électrons
      Est oxydé
    Couple Ox / Red
      Oxydant écrit en premier
```

## Écrire une demi-équation

```mermaid
flowchart TD
  A[Les deux espèces du couple de part et d’autre du =] --> B[Équilibrer les éléments autres que H et O]
  B --> C[Équilibrer les O avec des H₂O]
  C --> D[Équilibrer les H avec des H⁺]
  D --> E[Équilibrer les charges avec des e⁻]
```

Exemple : MnO₄⁻ + 8H⁺ + 5e⁻ = Mn²⁺ + 4H₂O.

## Trouver le réactif limitant

```mermaid
flowchart TD
  A[Supposer chaque réactif limitant : quantité finale = 0] --> B[Calculer x_max pour chacun]
  B --> C[Garder le plus petit x_max]
  C --> D[Ce réactif est le réactif limitant]
  D --> E{x_f = x_max ?}
  E -->|oui| F[Transformation totale]
  E -->|non| G[Non totale : x_f mesuré à l’état final]
```
