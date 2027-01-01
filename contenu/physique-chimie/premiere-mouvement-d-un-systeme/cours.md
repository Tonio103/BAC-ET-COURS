<!-- page 1 -->

## I. Rappels sur les vecteurs

### 1. Définitions

:::definition[Repère orthonormé]
Dire que le repère $(O\,;\vec{i}\,;\vec{j})$ est ==orthonormé== signifie que $\vec{i}$ et $\vec{j}$ sont ==perpendiculaires et de norme 1==.
:::

En physique, $\vec{i}$ est le plus souvent associé à la droite orientée notée x, et $\vec{j}$ le plus souvent à la droite orientée notée y.

:::definition[Coordonnées d’un vecteur]
Pour un vecteur $\vec{u}$, il existe $(u_x\,;u_y) \in \mathbb{R}^2$ tel que $\vec{u} = u_x\vec{i} + u_y\vec{j}$.

Les nombres $u_x$ et $u_y$ sont les ==coordonnées du vecteur== $\vec{u}$. On les note $\vec{u}\begin{pmatrix} u_x \\ u_y \end{pmatrix}$ ou $\vec{u}(u_x\,;u_y)$ ; on préfère la première notation.
:::

### 2. Propriétés

:::a-retenir
Soient deux vecteurs $\vec{u}\begin{pmatrix} u_x \\ u_y \end{pmatrix}$ et $\vec{v}\begin{pmatrix} v_x \\ v_y \end{pmatrix}$. Alors :

- $\vec{u}+\vec{v}\begin{pmatrix} u_x+v_x \\ u_y+v_y \end{pmatrix}$ ;
- quel que soit $k \in \mathbb{R}$, $k\vec{u}\begin{pmatrix} k\,u_x \\ k\,u_y \end{pmatrix}$ ;
- $\vec{u}=\vec{v}$ si et seulement si $u_x = v_x$ et $u_y = v_y$.
:::

:::a-retenir
Soient deux points $A\begin{pmatrix} x_A \\ y_A \end{pmatrix}$ et $B\begin{pmatrix} x_B \\ y_B \end{pmatrix}$. Le vecteur $\vec{AB}$ a pour coordonnées $\begin{pmatrix} x_B - x_A \\ y_B - y_A \end{pmatrix}$.
:::

:::remarque
Rappel : $A\begin{pmatrix} x_A \\ y_A \end{pmatrix}$ signifie que $\vec{OA}\begin{pmatrix} x_A \\ y_A \end{pmatrix}$.
:::

:::definition[Norme d’un vecteur]
Soit un vecteur $\vec{u}\begin{pmatrix} u_x \\ u_y \end{pmatrix}$. ==La norme== de $\vec{u}$, notée $\|\vec{u}\|$, ou $u$ en physique, est :

$$\|\vec{u}\| = u = \sqrt{u_x^2 + u_y^2}$$

Cette formule se démontre à partir du ==théorème de Pythagore==.
:::

Exercices 1 et 2.

## II. Forces et coordonnées

En seconde, les caractéristiques d’une force étaient données par quatre informations : ==la direction, le sens, la norme (ou valeur) et le point d’origine==. C’est une méthode laborieuse, qui manque de précision.

:::a-retenir
En première et en terminale, pour caractériser une force, il sera plus intéressant de ==donner ses coordonnées dans un repère orthonormé==.
:::

:::exemple[Le poids d’un objet A de masse m]
| Caractéristique | Poids |
| --- | --- |
| Direction | ==verticale== |
| Sens | ==vers le bas== |
| Valeur | $P = m\,g$ |
| Origine | A |

Dans un repère orthonormé $(O\,;\vec{i}\,;\vec{j})$ (voir schéma), les coordonnées du poids sont : $\vec{P}(0\,;-P)$.

Schéma : un repère d’origine O, avec $\vec{i}$ horizontal vers la droite et $\vec{j}$ vertical vers le haut, et le point A placé au-dessus de l’axe des abscisses.
:::

Exercices 3 et 4.

## III. Vecteur variation de vitesse et forces

### 1. Approximation

:::a-retenir
Dans un ==référentiel galiléen==, la relation approchée entre le ==vecteur variation de la vitesse== $\Delta\vec{v}$ d’un système modélisé par un point matériel de masse m et la somme $\sum\vec{F}$ des forces appliquées à ce système, pendant une durée $\Delta t$ séparant deux ==instants voisins==, est la suivante :

$$m \times \Delta\vec{v} = \sum\vec{F} \times \Delta t$$
:::

<!-- page 2 (elle commence à « instants voisins », dans l’encadré ci-dessus) -->

Cette relation peut être utilisée de deux façons :

- elle permet d’==estimer le vecteur variation de la vitesse== du système entre deux instants rapprochés, lorsque les forces appliquées sur le système sont connues ;
- elle permet d’==estimer la somme des forces== s’appliquant sur le système, lorsque le vecteur variation de la vitesse du système entre deux instants rapprochés est connu.

:::remarque[Rappel]
Un référentiel galiléen est un référentiel dans lequel peut s’appliquer le ==principe d’inertie==. C’est le cas :

- du ==référentiel terrestre==, pour des durées d’expérience suffisamment petites (de l’ordre de la minute) ;
- du référentiel ==géocentrique==, pour des expériences de durée plus grande ;
- du référentiel ==héliocentrique==.

Cette relation est compatible avec le principe d’inertie. En effet, ==si la somme des forces est nulle==, alors la variation du vecteur vitesse est égale à $\vec{0}$, et inversement.
:::

À partir d’une ==chronophotographie==, la relation qui permet de déterminer la variation du vecteur vitesse au point $M_i$ est :

$$\Delta\vec{v}(t_i) = \vec{v}(t_{i+1}) - \vec{v}(t_{i-1})$$

:::exemple
Sur le schéma suivant, $\Delta\vec{v}(t_2) = \vec{v}(t_3) - \vec{v}(t_1)$.

Schéma : les positions $M_0$ à $M_4$ d’un mobile, sens du mouvement vers la droite ; $\vec{v}(t_1)$ est tracé en $M_1$, $\vec{v}(t_3)$ en $M_3$ ; en $M_2$, on ajoute $\vec{v}(t_3)$ et $-\vec{v}(t_1)$ pour obtenir $\Delta\vec{v}(t_2)$.
:::

Dans les autres cas, on utilise la relation suivante :

$$\Delta\vec{v}(t) = \vec{v}(t+\Delta t) - \vec{v}(t)$$

Mais cette relation ==n’est valable qu’entre deux instants rapprochés== dans le temps. Plus la différence entre ces instants est proche de zéro, plus la direction et le sens du vecteur variation de vitesse du système sont proches de ceux de la somme des forces exercées sur le système.

Deux schémas d’un système S sur une trajectoire circulaire de centre O, avec $\vec{v}(t)$, $\vec{v}(t+\Delta t)$, $-\vec{v}(t)$, $\Delta\vec{v}(t)$ et la force $\vec{F}$ dirigée vers O :

| Schéma | Ce que montre le schéma |
| --- | --- |
| « Cas d’une durée choisie trop grande » | $\Delta\vec{v}(t)$ ne pointe pas vers O : sa direction s’écarte de celle de $\vec{F}$. |
| « Cas pour deux instants très proches » | $\Delta\vec{v}(t)$ pointe vers O, comme $\vec{F}$. |

Exercices 5 et 6.

### 2. Vecteur vitesse et vecteur position

:::definition[Vecteur position]
Dans un repère orthonormé $(O\,;\vec{i}\,;\vec{j})$, le ==vecteur position== $\vec{OM}(t)$ d’un point M se déplaçant au cours du temps est donné en coordonnées cartésiennes par : $\vec{OM}(t)\begin{pmatrix} x(t) \\ y(t) \end{pmatrix}$.

x(t) et y(t) sont appelées les ==équations horaires du mouvement== du point M.
:::

:::definition[Vecteur vitesse]
Le vecteur vitesse $\vec{v}(t)$ est défini mathématiquement par ==la dérivée du vecteur position== $\vec{OM}(t)$ par rapport au temps :

$$\vec{v}(t) = \frac{d\,\overrightarrow{OM}(t)}{dt} = \begin{pmatrix} v_x(t) = \dfrac{dx(t)}{dt} \\[2mm] v_y(t) = \dfrac{dy(t)}{dt} \end{pmatrix}$$

$v_x(t)$ et $v_y(t)$ sont les ==équations horaires de la vitesse==.
:::

Exercice 7.

:::encadre[Pour aller plus loin : la relation approchée et la deuxième loi de Newton]
D’après le programme de physique-chimie de première (BO spécial n° 1 du 22 janvier 2019).

- Notions vues en seconde : « Référentiel, vecteur position, vecteur vitesse, variation du vecteur vitesse, exemples de forces, principe d’inertie. »
- Le programme présente le lien entre force et variation de vitesse comme une ==« formulation approchée de la deuxième loi de Newton »== ; ce lien est ensuite repris dans le thème « L’énergie : conversions et transferts », ==« en adoptant un point de vue énergétique »==.
- Il cite le **==rôle de la masse==**. Avec la relation du cours, $\Delta\vec{v} = \dfrac{\sum\vec{F} \times \Delta t}{m}$ : pour les mêmes forces pendant la même durée, plus la masse est grande, plus la variation de vitesse est petite.
- La relation sert dans les deux sens (ta partie III.1) : estimer la variation de vitesse quand les forces sont connues, ou ==estimer les forces quand le mouvement est connu==.
- Capacité mathématique : « Sommer et soustraire des vecteurs ». Capacité numérique : utiliser un langage de programmation pour étudier cette relation.
:::
