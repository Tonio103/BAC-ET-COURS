## I. Avant de commencer

Le programme de seconde compte cinq fonctions de référence : ==valeur absolue, carré, inverse, racine carrée et cube==. Il faut connaître, pour chacune, ==sa définition, l’allure de sa courbe, son signe et ses variations==. En première, on s’en sert sans cesse, et on apprend leurs dérivées.

### A. Fonction paire, fonction impaire

:::definition[Fonction paire]
Une fonction $f$ est ==paire== si, pour tout $x$ de son ensemble de définition, $-x$ en fait aussi partie et $f(-x) = f(x)$. Sa courbe est ==symétrique par rapport à l’axe des ordonnées==.
:::

:::definition[Fonction impaire]
Une fonction $f$ est ==impaire== si, pour tout $x$ de son ensemble de définition, $-x$ en fait aussi partie et $f(-x) = -f(x)$. Sa courbe est ==symétrique par rapport à l’origine du repère==.
:::

### B. Lire un tableau de variations

==Une flèche qui monte== : la fonction est croissante sur l’intervalle. ==Une flèche qui descend== : elle est décroissante. Une double barre ‖ sous une valeur : ==la fonction n’y est pas définie==.

## II. Les cinq fonctions de référence

### A. La fonction valeur absolue

:::definition[Valeur absolue]
Pour tout réel $x$ : $|x| = x$ si $x \geqslant 0$, et $|x| = -x$ si $x < 0$. ==C’est la distance entre== $x$ et 0.
:::

- Définie sur $\mathbb{R}$.
- Courbe : ==deux demi-droites qui forment un « V »==, de sommet l’origine.
- Signe : ==toujours positive ou nulle== ; nulle seulement en 0.
- Paire : $|-x| = |x|$.

| $x$ | $-\infty$ |  | 0 |  | $+\infty$ |
| --- | --- | --- | --- | --- | --- |
| $\lvert x \rvert$ |  | ↘ | 0 | ↗ |  |

:::exemple
$|-3| = 3$ et $|3| = 3$. La distance entre 2 et 7 est $|2 - 7| = |-5| = 5$.
:::

### B. La fonction carré

$f(x) = x^2$, définie sur $\mathbb{R}$.

- Courbe : ==une parabole de sommet l’origine==.
- Signe : ==toujours positive ou nulle== ; nulle seulement en 0.
- Paire : $(-x)^2 = x^2$.

| $x$ | $-\infty$ |  | 0 |  | $+\infty$ |
| --- | --- | --- | --- | --- | --- |
| $x^2$ |  | ↘ | 0 | ↗ |  |

### C. La fonction inverse

$f(x) = \dfrac{1}{x}$, définie sur $\mathbb{R}^*$, c’est-à-dire pour tout réel $x \neq 0$.

- Courbe : ==une hyperbole, en deux morceaux séparés==.
- Signe : celui de $x$, négative pour $x < 0$, positive pour $x > 0$.
- Impaire : $\dfrac{1}{-x} = -\dfrac{1}{x}$.

| $x$ | $-\infty$ |  | 0 |  | $+\infty$ |
| --- | --- | --- | --- | --- | --- |
| $\dfrac{1}{x}$ |  | ↘ | ‖ | ↘ |  |

:::remarque[Piège]
La fonction inverse est décroissante sur $]-\infty\,;0[$ et décroissante sur $]0\,;+\infty[$, mais ==on ne dit pas qu’elle est décroissante sur== $\mathbb{R}^*$ : $-1 < 1$ et pourtant $\dfrac{1}{-1} = -1 < \dfrac{1}{1} = 1$.
:::

### D. La fonction racine carrée

$f(x) = \sqrt{x}$, définie sur $[0\,;+\infty[$ ==seulement==.

- $\sqrt{x}$ est ==le nombre positif ou nul dont le carré vaut== $x$.
- Courbe : ==une demi-parabole couchée==, qui part de l’origine. Sur $[0\,;+\infty[$, c’est la symétrique de la courbe de la fonction carré par rapport à la droite d’équation $y = x$.
- Signe : positive ou nulle.
- ==Ni paire ni impaire== : elle n’est pas définie pour $x < 0$.

| $x$ | 0 |  | $+\infty$ |
| --- | --- | --- | --- |
| $\sqrt{x}$ | 0 | ↗ |  |

### E. La fonction cube

$f(x) = x^3$, définie sur $\mathbb{R}$.

- Signe : celui de $x$.
- Impaire : $(-x)^3 = -x^3$.

| $x$ | $-\infty$ |  | $+\infty$ |
| --- | --- | --- | --- |
| $x^3$ |  | ↗ |  |

### F. Tableau récapitulatif

| $f(x)$ | Définie sur | Signe | Sens |
| --- | --- | --- | --- |
| $\lvert x \rvert$ | $\mathbb{R}$ | $\geqslant 0$ | ↘ puis ↗ |
| $x^2$ | $\mathbb{R}$ | $\geqslant 0$ | ↘ puis ↗ |
| $\dfrac{1}{x}$ | $\mathbb{R}^*$ | de $x$ | ↘ ‖ ↘ |
| $\sqrt{x}$ | $[0\,;+\infty[$ | $\geqslant 0$ | ↗ |
| $x^3$ | $\mathbb{R}$ | de $x$ | ↗ |

Parité : ==la valeur absolue et la fonction carré sont paires== ; ==la fonction inverse et la fonction cube sont impaires== ; ==la fonction racine carrée n’est ni paire ni impaire==.

## III. Comparer deux images

:::a-retenir
Sur un intervalle où $f$ est croissante, $f$ ==garde l’ordre== : si $a < b$, alors $f(a) \leqslant f(b)$.
Sur un intervalle où $f$ est décroissante, $f$ ==inverse l’ordre== : si $a < b$, alors $f(a) \geqslant f(b)$.
:::

:::methode[Comparer f(a) et f(b) sans calculer]
1. Vérifier que $a$ et $b$ sont ==dans un même intervalle où== $f$ est monotone.
2. Lire le sens de variation sur cet intervalle.
3. Conclure : ==même ordre si== $f$ est croissante, ==ordre inversé si elle est décroissante==.
:::

:::exemple
Comparer $(-3)^2$ et $(-2)^2$ : $-3$ et $-2$ sont dans $]-\infty\,;0]$, où la fonction carré est décroissante. Comme $-3 < -2$, on a $(-3)^2 > (-2)^2$ (en effet $9 > 4$).
:::

## IV. Position des courbes de x, x² et x³ pour x positif

Pour $x \geqslant 0$ :

- si $0 \leqslant x \leqslant 1$, alors $x^3 \leqslant x^2 \leqslant x$ ;
- si $x \geqslant 1$, alors $x \leqslant x^2 \leqslant x^3$.

==Les trois courbes se coupent aux points d’abscisses 0 et 1==.

:::exemple
Pour $x = 0{,}5$ : $x^2 = 0{,}25$ et $x^3 = 0{,}125$, plus petits que $x$. Pour $x = 2$ : $x^2 = 4$ et $x^3 = 8$, plus grands que $x$.
:::

## V. Résoudre des équations et des inéquations

| Équation | Solutions |
| --- | --- |
| $x^2 = k$ | aucune si $k < 0$ ; $x = 0$ si $k = 0$ ; $x = -\sqrt{k}$ ou $x = \sqrt{k}$ si $k > 0$ |
| $\lvert x \rvert = k$ | aucune si $k < 0$ ; $x = 0$ si $k = 0$ ; $x = -k$ ou $x = k$ si $k > 0$ |
| $\sqrt{x} = k$ | aucune si $k < 0$ ; $x = k^2$ si $k \geqslant 0$ |
| $\dfrac{1}{x} = k$ | aucune si $k = 0$ ; $x = \dfrac{1}{k}$ si $k \neq 0$ |
| $x^3 = k$ | ==une seule solution, quel que soit== $k$ |

:::methode[Résoudre une inéquation avec une fonction de référence]
1. ==Résoudre d’abord l’équation== $f(x) = k$.
2. Tracer ou imaginer la courbe de $f$ et la droite horizontale $y = k$.
3. Lire les $x$ pour lesquels la courbe est ==sous la droite== (pour $<$) ou ==au-dessus== (pour $>$).
:::

:::exemple
$x^2 < 9$ : l’équation $x^2 = 9$ donne $x = -3$ ou $x = 3$. La parabole est sous la droite $y = 9$ entre ces deux valeurs : les solutions sont les $x$ de $]-3\,;3[$.
:::

## VI. En première : leurs dérivées

| Fonction | Dérivable sur | Dérivée |
| --- | --- | --- |
| $x^2$ | $\mathbb{R}$ | $2x$ |
| $x^3$ | $\mathbb{R}$ | $3x^2$ |
| $\dfrac{1}{x}$ | $]-\infty\,;0[$ et $]0\,;+\infty[$ | $-\dfrac{1}{x^2}$ |
| $\sqrt{x}$ | $]0\,;+\infty[$ | $\dfrac{1}{2\sqrt{x}}$ |

:::a-retenir
==La fonction racine carrée n’est pas dérivable en 0==, et ==la fonction valeur absolue non plus== : à gauche de 0, sa courbe a une pente de $-1$, à droite une pente de $1$.
:::
