## Tout passe par la quantité de matière

```mermaid
flowchart TD
  A["Absorbance A"] -->|"c = A / k"| C["Concentration c (mol/L)"]
  CM["Concentration en masse cm (g/L)"] -->|"c = cm / M"| C
  C -->|"n = c × V solution"| N["Quantité de matière n (mol)"]
  M["Masse m (g)"] -->|"n = m / M"| N
  G["Volume de gaz V (L)"] -->|"n = V / Vm"| N
  N -->|"N = n × NA"| E["Nombre d’entités N"]
```

M : masse molaire ; Vm : volume molaire du gaz ; NA : constante d’Avogadro ; k : coefficient de la loi de Beer-Lambert.

## Dosage par étalonnage

```mermaid
flowchart TD
  S["Solutions de concentrations connues : gamme étalon"] --> L["Spectrophotomètre réglé au maximum d’absorption"]
  L --> T["Mesurer A, tracer A = f(c)"]
  T --> D["Droite par l’origine : Beer-Lambert vérifiée"]
  D --> X["Mesurer A de la solution inconnue"]
  X --> R["Lire c sur la droite : report de point"]
```
