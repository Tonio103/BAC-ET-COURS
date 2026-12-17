## Résoudre ax² + bx + c = 0

```mermaid
flowchart TD
  A["Calculer Δ = b² − 4ac"] --> B{"Signe de Δ ?"}
  B -->|"Δ > 0"| C["Deux racines : (−b ± √Δ) / 2a"]
  B -->|"Δ = 0"| D["Une racine : −b / 2a"]
  B -->|"Δ < 0"| E["Aucune racine réelle"]
```

## Calculer un produit scalaire

```mermaid
flowchart TD
  A{"Que connaît-on ?"} -->|coordonnées| B["xx' + yy'"]
  A -->|"normes et angle"| C["‖u‖ × ‖v‖ × cos"]
  A -->|"seulement des normes"| D["½ (‖u + v‖² − ‖u‖² − ‖v‖²)"]
  A -->|"un projeté orthogonal"| E["AB · AC = AB · AH"]
```
