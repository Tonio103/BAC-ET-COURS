## I. Calcul

- ==Identités remarquables== : $(a + b)^2 = a^2 + 2ab + b^2$ ; $(a - b)^2 = a^2 - 2ab + b^2$ ; $(a + b)(a - b) = a^2 - b^2$.
- ==Puissances== : $a^n a^m = a^{n+m}$ ; $\dfrac{a^n}{a^m} = a^{n-m}$ ; $(a^n)^m = a^{nm}$ ; $a^{-n} = \dfrac{1}{a^n}$.
- ==Racines carrées== : $\sqrt{ab} = \sqrt{a}\sqrt{b}$ ; $\sqrt{a^2} = \lvert a \rvert$.
- ==Évolution== : $t = \dfrac{V_2 - V_1}{V_1}$ ; $CM = 1 + t$.

## II. Second degré

Pour $f(x) = ax^2 + bx + c$ avec $a \neq 0$ :

| Notion | Formule |
| --- | --- |
| ==Discriminant== | $\Delta = b^2 - 4ac$ |
| Racines si $\Delta > 0$ | $x_1 = \dfrac{-b - \sqrt{\Delta}}{2a}$ et $x_2 = \dfrac{-b + \sqrt{\Delta}}{2a}$ |
| Racine si $\Delta = 0$ | $x_0 = \dfrac{-b}{2a}$ |
| ==Forme canonique== | $a(x - \alpha)^2 + \beta$, avec $\alpha = \dfrac{-b}{2a}$ et $\beta = f(\alpha)$ |
| ==Forme factorisée== ($\Delta > 0$) | $a(x - x_1)(x - x_2)$ |
| ==Somme et produit des racines== | $x_1 + x_2 = -\dfrac{b}{a}$ ; $x_1 x_2 = \dfrac{c}{a}$ |
| ==Sommet de la parabole== | $S(\alpha\,;\beta)$ |

Si $\Delta < 0$ : ==pas de racine réelle==, et $f(x)$ ==a toujours le signe de== $a$.

## III. Suites

### A. Suite arithmétique de raison r

- ==Relation== : $u_{n+1} = u_n + r$.
- ==Terme général== : $u_n = u_0 + nr$.
- ==Somme== : $1 + 2 + \dots + n = \dfrac{n(n + 1)}{2}$.

### B. Suite géométrique de raison q

- ==Relation== : $u_{n+1} = q\,u_n$.
- ==Terme général== : $u_n = u_0\,q^n$.
- ==Somme==, si $q \neq 1$ : $1 + q + \dots + q^n = \dfrac{1 - q^{n+1}}{1 - q}$.

Entre deux rangs $n$ et $p$ : $u_n = u_p + (n - p)r$ (arithmétique), $u_n = u_p\,q^{n-p}$ (géométrique).

## IV. Dérivation

### A. Tangente

==La tangente== à la courbe de $f$ au point d’abscisse $a$ a pour équation :

$$y = f(a) + f'(a)(x - a)$$

### B. Dérivées des fonctions usuelles

| $f(x)$ | $f'(x)$ | Valable pour |
| --- | --- | --- |
| $k$ (constante) | $0$ | $x \in \mathbb{R}$ |
| $mx + p$ | $m$ | $x \in \mathbb{R}$ |
| $x^2$ | $2x$ | $x \in \mathbb{R}$ |
| $x^3$ | $3x^2$ | $x \in \mathbb{R}$ |
| $x^n$ ($n$ entier) | $nx^{n-1}$ | $x \in \mathbb{R}$, et $x \neq 0$ si $n < 0$ |
| $\dfrac{1}{x}$ | $-\dfrac{1}{x^2}$ | $x \neq 0$ |
| $\sqrt{x}$ | $\dfrac{1}{2\sqrt{x}}$ | $x > 0$ |
| $e^x$ | $e^x$ | $x \in \mathbb{R}$ |
| $e^{ax}$ | $a\,e^{ax}$ | $x \in \mathbb{R}$ |

### C. Opérations

| Fonction | Dérivée |
| --- | --- |
| $u + v$ | $u' + v'$ |
| $k\,u$ | $k\,u'$ |
| $u\,v$ | $u'v + uv'$ |
| $\dfrac{1}{v}$ | $-\dfrac{v'}{v^2}$ |
| $\dfrac{u}{v}$ | $\dfrac{u'v - uv'}{v^2}$ |
| $g(ax + b)$ | $a\,g'(ax + b)$ |

:::a-retenir
Si $f' > 0$ sur un intervalle, $f$ y est ==strictement croissante== ; si $f' < 0$, ==strictement décroissante==. ==En un extremum== (à l’intérieur d’un intervalle), $f' = 0$.
:::

## V. Fonction exponentielle

- $\exp(0) = e^0 = 1$ et $\exp' = \exp$.
- $e^{x+y} = e^x e^y$ ; $e^{-x} = \dfrac{1}{e^x}$ ; $e^{x-y} = \dfrac{e^x}{e^y}$ ; $(e^x)^n = e^{nx}$.
- Pour tout réel $x$, $e^x > 0$ ; ==la fonction exponentielle est strictement croissante==.
- Pour tout réel $a$, la suite $(e^{na})$ est géométrique de raison $e^a$.

## VI. Trigonométrie

- $\pi$ ==radians correspondent à 180°==.
- Pour tout réel $x$ : $\cos^2 x + \sin^2 x = 1$, $\cos(-x) = \cos x$, $\sin(-x) = -\sin x$.
- Cosinus et sinus sont ==périodiques==, de période $2\pi$.

| $x$ | 0 | $\dfrac{\pi}{6}$ | $\dfrac{\pi}{4}$ | $\dfrac{\pi}{3}$ | $\dfrac{\pi}{2}$ |
| --- | --- | --- | --- | --- | --- |
| $\cos x$ | 1 | $\dfrac{\sqrt{3}}{2}$ | $\dfrac{\sqrt{2}}{2}$ | $\dfrac{1}{2}$ | 0 |
| $\sin x$ | 0 | $\dfrac{1}{2}$ | $\dfrac{\sqrt{2}}{2}$ | $\dfrac{\sqrt{3}}{2}$ | 1 |

## VII. Géométrie

### A. Dans un repère orthonormé

- ==Coordonnées de== $\overrightarrow{AB}$ : $(x_B - x_A\,;y_B - y_A)$.
- ==Distance== : $AB = \sqrt{(x_B - x_A)^2 + (y_B - y_A)^2}$.
- ==Milieu de== $[AB]$ : $\left(\dfrac{x_A + x_B}{2}\,;\dfrac{y_A + y_B}{2}\right)$.
- ==Déterminant== : $\det(\vec{u}, \vec{v}) = xy' - x'y$ ; ==il est nul si et seulement si les vecteurs sont colinéaires==.
- ==Pente de== $(AB)$ : $m = \dfrac{y_B - y_A}{x_B - x_A}$.
- Droite $ax + by + c = 0$ : ==vecteur directeur== $(-b\,;a)$, ==vecteur normal== $(a\,;b)$.
- ==Cercle de centre== $\Omega$ et de rayon $r$ : $(x - x_\Omega)^2 + (y - y_\Omega)^2 = r^2$.

### B. Produit scalaire

- ==Avec l’angle== : $\vec{u} \cdot \vec{v} = \|\vec{u}\| \times \|\vec{v}\| \times \cos(\vec{u}, \vec{v})$.
- ==Avec les coordonnées== : $\vec{u} \cdot \vec{v} = xx' + yy'$.
- ==Avec les normes== : $\vec{u} \cdot \vec{v} = \dfrac{1}{2}\left(\|\vec{u} + \vec{v}\|^2 - \|\vec{u}\|^2 - \|\vec{v}\|^2\right)$.
- Avec le ==projeté orthogonal== $H$ de $C$ sur $(AB)$ : $\overrightarrow{AB} \cdot \overrightarrow{AC} = \overrightarrow{AB} \cdot \overrightarrow{AH}$.
- ==Orthogonalité== : $\vec{u} \cdot \vec{v} = 0$.
- $\|\vec{u} + \vec{v}\|^2 = \|\vec{u}\|^2 + 2\,\vec{u} \cdot \vec{v} + \|\vec{v}\|^2$ et $\|\vec{u} - \vec{v}\|^2 = \|\vec{u}\|^2 - 2\,\vec{u} \cdot \vec{v} + \|\vec{v}\|^2$.
- ==Formule d’Al-Kashi==, dans un triangle $ABC$ : $BC^2 = AB^2 + AC^2 - 2\,AB \times AC \times \cos \widehat{A}$.

### C. Triangle rectangle

$\cos \alpha = \dfrac{\text{adjacent}}{\text{hypoténuse}}$ ; $\sin \alpha = \dfrac{\text{opposé}}{\text{hypoténuse}}$ ; $\tan \alpha = \dfrac{\text{opposé}}{\text{adjacent}}$.

## VIII. Probabilités et statistiques

- ==Contraire== : $P(\bar{A}) = 1 - P(A)$.
- ==Réunion== : $P(A \cup B) = P(A) + P(B) - P(A \cap B)$.
- ==Probabilité conditionnelle== : $P_A(B) = \dfrac{P(A \cap B)}{P(A)}$, si $P(A) \neq 0$.
- ==Intersection== : $P(A \cap B) = P(A) \times P_A(B)$.
- ==Indépendance== : $P(A \cap B) = P(A) \times P(B)$.
- ==Probabilités totales== : $P(B) = P(A \cap B) + P(\bar{A} \cap B)$.
- ==Espérance== : $E(X) = x_1 p_1 + x_2 p_2 + \dots + x_n p_n$.
- ==Variance== : $V(X) = \sum p_i \left(x_i - E(X)\right)^2 = E(X^2) - E(X)^2$.
- ==Écart type== : $\sigma(X) = \sqrt{V(X)}$.
- ==Linéarité== : $E(aX + b) = a\,E(X) + b$.
- ==Moyenne d’une série== : $\bar{x} = \dfrac{n_1 x_1 + \dots + n_p x_p}{N}$.
