## Quel tableau choisir ?

```mermaid
flowchart TD
  A["Signe d’une expression → tableau de signes"]
  B["Inéquation → tableau de signes, puis intervalle solution"]
  C["Augmente ou diminue → tableau de variations"]
  D["Racines d’un trinôme → discriminant"]
  E["Minimum ou maximum d’un trinôme → sommet"]
  A ~~~ B ~~~ C ~~~ D ~~~ E
```

## Signe de ax² + bx + c

```mermaid
flowchart TD
  D["Calculer Δ = b² − 4ac"] --> P{Δ > 0 ?}
  P -->|oui| P1["Deux racines : signe de a à l’extérieur, contraire entre"]
  P -->|non| Z{Δ = 0 ?}
  Z -->|oui| Z1["Signe de a, 0 à la racine"]
  Z -->|non| N1["Δ < 0 : toujours le signe de a"]
```
