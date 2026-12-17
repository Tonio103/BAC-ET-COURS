## Les ensembles de nombres

```mermaid
flowchart TD
  N["ℕ : entiers naturels"] --> Z["ℤ : entiers relatifs"]
  Z --> D["𝔻 : décimaux"]
  D --> Q["ℚ : rationnels"]
  Q --> R["ℝ : réels"]
```

Chaque ensemble est contenu dans le suivant. Exemples : 1/3 est dans ℚ mais pas dans 𝔻 ; √2 et π sont dans ℝ mais pas dans ℚ.

## Calculer une probabilité avec un arbre

```mermaid
flowchart TD
  A["Écrire les probabilités sur les branches"] --> B["Vérifier : somme 1 à chaque nœud"]
  B --> C["Un chemin : multiplier"]
  C --> D["Un événement : additionner ses chemins"]
```
