## Quelle formule pour la lumière ?

```mermaid
flowchart TD
  Q1{Fréquence ν connue ?} -->|oui| A[E = h × ν]
  Q1 -->|non| Q2{Longueur d’onde λ connue ?}
  Q2 -->|oui| B[E = h × c / λ]
  Q2 -->|non : deux niveaux| C[E = écart entre Ef et Ei]
  C --> L[Puis λ = h × c / E, E en joules]
```

## Force ou champ ?

```mermaid
flowchart TD
  S[Source : masse ou charge] --> CH[Crée un champ autour d’elle]
  CH --> O[Un autre objet est placé dans ce champ]
  O --> F1[Masse m : F = m × champ gravitationnel]
  O --> F2[Charge q : F = q × E]
```
