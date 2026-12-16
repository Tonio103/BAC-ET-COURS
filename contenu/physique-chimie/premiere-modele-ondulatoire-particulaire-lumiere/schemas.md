## Émission ou absorption

```mermaid
flowchart TD
  T["Transition entre deux niveaux"] --> E{"E final < E initial ?"}
  E -->|oui| EM["Émission : l’atome perd de l’énergie, flèche vers le bas"]
  E -->|non| AB["Absorption : l’atome gagne de l’énergie, flèche vers le haut"]
  EM --> R1["Raie colorée sur le spectre d’émission"]
  AB --> R2["Raie noire sur le spectre d’absorption"]
```

Dans les deux cas : E = ΔE = hν = hc/λ, avec ΔE = |E final − E initial|.

## De l’écart d’énergie à la longueur d’onde

```mermaid
flowchart TD
  A["Lire les deux niveaux en eV"] --> B["ΔE = |E final − E initial|"]
  B --> C["Convertir en J : × 1,60 × 10⁻¹⁹"]
  C --> D["ν = ΔE / h"]
  C --> L["λ = hc / ΔE"]
  L --> V["Visible si λ entre 400 et 800 nm"]
```
