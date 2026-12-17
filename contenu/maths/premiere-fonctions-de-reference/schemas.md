## Croissante ou décroissante ?

```mermaid
flowchart TD
  A["Valeur absolue et carré"] --> B["Décroissante sur ]−∞ ; 0], croissante sur [0 ; +∞["]
  B ~~~ C["Inverse"]
  C --> D["Décroissante sur ]−∞ ; 0[ et sur ]0 ; +∞["]
  D ~~~ E["Racine carrée"]
  E --> F["Croissante sur [0 ; +∞["]
  F ~~~ G["Cube"]
  G --> H["Croissante sur ℝ"]
```

## Comparer f(a) et f(b)

```mermaid
flowchart TD
  A["a et b dans un même intervalle où f est monotone ?"] -->|non| B["Calculer f(a) et f(b)"]
  A -->|oui| C["f croissante ?"]
  C -->|oui| D["Même ordre que a et b"]
  C -->|non| E["Ordre inversé"]
```

Exemple : −3 < −2 et la fonction carré décroît sur ]−∞ ; 0], donc 9 > 4.
