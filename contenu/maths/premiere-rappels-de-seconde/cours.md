## I. Nombres et calculs

### A. Les ensembles de nombres

| Notation | Nom | Exemples |
| --- | --- | --- |
| $\mathbb{N}$ | ==entiers naturels== | 0 ; 1 ; 2 ; 17 |
| $\mathbb{Z}$ | ==entiers relatifs== | $-3$ ; 0 ; 5 |
| $\mathbb{D}$ | ==décimaux== | $-0{,}25$ ; 1,5 |
| $\mathbb{Q}$ | ==rationnels== (quotients d’entiers) | $\dfrac{1}{3}$ ; $-\dfrac{7}{2}$ |
| $\mathbb{R}$ | ==réels== (tous les points de la droite graduée) | $\sqrt{2}$ ; $\pi$ |

==Chaque ensemble est contenu dans le suivant== : $\mathbb{N} \subset \mathbb{Z} \subset \mathbb{D} \subset \mathbb{Q} \subset \mathbb{R}$.

:::remarque[Deux exemples à connaître]
$\dfrac{1}{3}$ ==est rationnel mais pas décimal==. $\sqrt{2}$ et $\pi$ sont ==irrationnels== : ils ne s’écrivent pas comme un quotient d’entiers.
:::

$a$ est un ==multiple== de $b$ s’il existe un entier $k$ tel que $a = kb$ ; on dit aussi que $b$ est un ==diviseur== de $a$. ==Un nombre premier a exactement deux diviseurs : 1 et lui-même==.

### B. Intervalles et valeur absolue

| Intervalle | Nombres $x$ tels que |
| --- | --- |
| $[a\,;b]$ | $a \leqslant x \leqslant b$ |
| $]a\,;b[$ | $a < x < b$ |
| $[a\,;+\infty[$ | $x \geqslant a$ |
| $]-\infty\,;a[$ | $x < a$ |

Le crochet est tourné ==vers l’intérieur quand la borne est comprise==, vers l’extérieur sinon. Du côté de $\infty$, ==il est toujours ouvert==.

:::a-retenir
$|a - b|$ ==est la distance entre== $a$ et $b$. Ainsi $|x - a| \leqslant r$ équivaut à $x \in [a - r\,;a + r]$.
:::

### C. Puissances et racines carrées

| Puissances ($a \neq 0$) | Racines carrées ($a, b \geqslant 0$) |
| --- | --- |
| $a^n \times a^m = a^{n+m}$ | $\sqrt{ab} = \sqrt{a}\,\sqrt{b}$ |
| $\dfrac{a^n}{a^m} = a^{n-m}$ | $\sqrt{\dfrac{a}{b}} = \dfrac{\sqrt{a}}{\sqrt{b}}$ si $b > 0$ |
| $(a^n)^m = a^{nm}$ | $(\sqrt{a})^2 = a$ |
| $a^{-n} = \dfrac{1}{a^n}$ ; $a^0 = 1$ | $\sqrt{a^2} = \lvert a \rvert$ pour tout réel $a$ |

:::remarque[Piège]
$\sqrt{a + b}$ ==n’est pas égal à== $\sqrt{a} + \sqrt{b}$ : pour $a$ et $b$ strictement positifs, $\sqrt{a + b} < \sqrt{a} + \sqrt{b}$. Exemple : $\sqrt{9 + 16} = 5$, alors que $\sqrt{9} + \sqrt{16} = 7$.
:::

### D. Identités remarquables

$$(a + b)^2 = a^2 + 2ab + b^2$$

$$(a - b)^2 = a^2 - 2ab + b^2$$

$$(a + b)(a - b) = a^2 - b^2$$

On les utilise dans les deux sens : ==pour développer, et pour factoriser==. Exemple : $x^2 - 9 = (x + 3)(x - 3)$.

### E. Équations et inéquations

:::a-retenir
Multiplier ou diviser les deux membres d’une inégalité ==par un nombre strictement négatif change le sens de l’inégalité==.
:::

:::exemple
$-2x + 6 > 0$ donne $-2x > -6$, puis, en divisant par $-2$ (négatif) : $x < 3$. Les solutions sont les $x$ de $]-\infty\,;3[$.
:::

:::a-retenir
==Équation produit nul== : $A(x) \times B(x) = 0$ équivaut à $A(x) = 0$ ou $B(x) = 0$.
:::

:::methode[Isoler une variable dans une formule]
1. Repérer la grandeur à isoler.
2. Faire passer de l’autre côté ce qui l’accompagne, ==avec l’opération inverse== : une multiplication devient une division, une addition une soustraction.
3. Exemples : $U = RI$ donne $I = \dfrac{U}{R}$ ; $d = vt$ donne $t = \dfrac{d}{v}$.
:::

## II. Proportions et évolutions

La proportion d’une partie dans un tout est $p = \dfrac{\text{effectif de la partie}}{\text{effectif du tout}}$. Pour une partie d’une partie, ==on multiplie les proportions== : 40 % de 50 % font $0{,}4 \times 0{,}5 = 0{,}2$, soit 20 %.

On note $V_1$ la valeur de départ et $V_2$ la valeur d’arrivée.

| Grandeur | Formule |
| --- | --- |
| ==Variation absolue== | $V_2 - V_1$ |
| ==Taux d’évolution== | $t = \dfrac{V_2 - V_1}{V_1}$ |
| ==Coefficient multiplicateur== | $CM = \dfrac{V_2}{V_1} = 1 + t$ |

:::a-retenir
- Augmenter de 5 %, c’est ==multiplier par 1,05== ; diminuer de 5 %, c’est ==multiplier par 0,95==.
- Évolutions successives : ==on multiplie les coefficients multiplicateurs==.
- Évolution réciproque : ==son coefficient multiplicateur est l’inverse==, $\dfrac{1}{CM}$.
:::

:::exemple
Une hausse de 20 % suivie d’une baisse de 20 % : $1{,}2 \times 0{,}8 = 0{,}96$, soit une baisse globale de 4 %, ==et non un retour au prix de départ==.
:::

## III. Géométrie

### A. Vecteurs

Un vecteur a ==une direction, un sens et une norme== (sa longueur).

- ==Relation de Chasles== : $\overrightarrow{AB} + \overrightarrow{BC} = \overrightarrow{AC}$.
- Coordonnées : si $A(x_A\,;y_A)$ et $B(x_B\,;y_B)$, alors $\overrightarrow{AB}\,(x_B - x_A\,;y_B - y_A)$.
- Norme dans un repère orthonormé : si $\vec{u}\,(x\,;y)$, alors $\|\vec{u}\| = \sqrt{x^2 + y^2}$.
- Milieu $I$ de $[AB]$ : $I\left(\dfrac{x_A + x_B}{2}\,;\dfrac{y_A + y_B}{2}\right)$.

:::a-retenir
==Déterminant== de $\vec{u}\,(x\,;y)$ et $\vec{v}\,(x'\,;y')$ : $\det(\vec{u}, \vec{v}) = xy' - x'y$. Les deux vecteurs sont ==colinéaires si et seulement si ce déterminant est nul==. Cela sert à montrer que ==des points sont alignés ou que des droites sont parallèles==.
:::

### B. Droites

- ==Équation réduite== : $y = mx + p$, où $m$ est ==la pente (coefficient directeur)== et $p$ ==l’ordonnée à l’origine==. Une droite parallèle à l’axe des ordonnées a une équation $x = c$.
- Pente de la droite $(AB)$ : $m = \dfrac{y_B - y_A}{x_B - x_A}$, si $x_A \neq x_B$.
- ==Équation cartésienne== : $ax + by + c = 0$ ; le vecteur $\vec{u}\,(-b\,;a)$ en est un ==vecteur directeur==.
- Deux droites d’équations réduites sont ==parallèles si et seulement si elles ont la même pente==.

### C. Trigonométrie dans le triangle rectangle

Dans un triangle rectangle, pour un ==angle aigu== $\alpha$ :

$$\cos \alpha = \frac{\text{adjacent}}{\text{hypoténuse}}$$

$$\sin \alpha = \frac{\text{opposé}}{\text{hypoténuse}}$$

$$\tan \alpha = \frac{\text{opposé}}{\text{adjacent}}$$

Et toujours : $\cos^2 \alpha + \sin^2 \alpha = 1$.

## IV. Statistiques

- ==Moyenne== : $\bar{x} = \dfrac{n_1 x_1 + n_2 x_2 + \dots + n_p x_p}{N}$, avec $N$ l’effectif total.
- ==Médiane== : la valeur qui ==partage la série ordonnée en deux moitiés de même effectif==.
- ==Quartiles== : au moins 25 % des valeurs sont inférieures ou égales à $Q_1$, au moins 75 % à $Q_3$. ==Écart interquartile== : $Q_3 - Q_1$.
- ==Écart type== : il mesure ==la dispersion autour de la moyenne==. Plus il est grand, plus les valeurs sont dispersées.

:::a-retenir
==Linéarité de la moyenne== : si on multiplie toutes les valeurs par $a$ puis qu’on ajoute $b$, la moyenne est multipliée par $a$ puis augmentée de $b$.
:::

## V. Probabilités

- Une probabilité est ==un nombre entre 0 et 1==.
- ==Événement contraire== : $P(\bar{A}) = 1 - P(A)$.
- $P(A \cup B) + P(A \cap B) = P(A) + P(B)$.
- ==Équiprobabilité== : $P(A) = \dfrac{\text{nombre d’issues favorables}}{\text{nombre total d’issues}}$.
- Probabilité de $B$ sachant $A$ (avec $P(A) \neq 0$) : $P_A(B) = \dfrac{P(A \cap B)}{P(A)}$.

:::methode[Utiliser un arbre pondéré]
1. Sur chaque branche, écrire la probabilité ; les branches issues d’un même nœud ont ==une somme égale à 1==.
2. La probabilité d’un chemin est ==le produit des probabilités de ses branches==.
3. La probabilité d’un événement est ==la somme des probabilités des chemins qui y mènent==.
:::

:::remarque[Piège]
Ne pas confondre $P_A(B)$ et $P_B(A)$ : « la probabilité d’être positif au test sachant qu’on est malade » ==n’est pas== « la probabilité d’être malade sachant qu’on est positif ».
:::

## VI. Fonctions

Les fonctions de référence (valeur absolue, carré, inverse, racine carrée, cube) ont leur propre chapitre. À retenir en plus :

- Fonction affine : $f(x) = mx + p$ ; ==sa courbe est une droite==. Elle est croissante si $m > 0$, décroissante si $m < 0$, constante si $m = 0$.
- Le point $A(x_A\,;y_A)$ est sur la courbe de $f$ ==si et seulement si== $y_A = f(x_A)$.
