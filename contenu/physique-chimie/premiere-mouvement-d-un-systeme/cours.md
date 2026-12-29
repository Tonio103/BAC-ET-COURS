<!-- page 1 -->

## I Rappels sur les vecteurs

### 1. Définitions

Soit un repère orthonormé $(O\,;\vec{i}\,;\vec{j})$ cela signifie que $\vec{i}$ et $\vec{j}$ sont ==perpendiculaires et de norme 1==.
En physique, $\vec{i}$ est associé le plus souvent à la droite orientée notée x et $\vec{j}$ est associé le plus souvent à la droite orientée notée y.
Soit un vecteur $\vec{u}$, il existe $(u_x\,;u_y) \in \mathbb{R}^2$ tel que $\vec{u} = u_x\vec{i} + u_y\vec{j}$. $u_x$ et $u_y$ sont les ==coordonnées du vecteur== $\vec{u}$. On les note ainsi $\vec{u}\begin{pmatrix} u_x \\ u_y \end{pmatrix}$ ou $\vec{u}(u_x\,;u_y)$ (on préfère la première notation).

### 2. Propriétés

Soient deux vecteurs $\vec{u}\begin{pmatrix} u_x \\ u_y \end{pmatrix}$ et $\vec{v}\begin{pmatrix} v_x \\ v_y \end{pmatrix}$ alors $\vec{u}+\vec{v}\begin{pmatrix} u_x+v_x \\ u_y+v_y \end{pmatrix}$ ; quelque soit $k \in \mathbb{R}$, $k\vec{u}\begin{pmatrix} k\,u_x \\ k\,u_y \end{pmatrix}$ ; $\vec{u}=\vec{v}$ si et seulement si $u_x = v_x$ et $u_y = v_y$.

Soient deux points $A\begin{pmatrix} x_A \\ y_A \end{pmatrix}$ et $B\begin{pmatrix} x_B \\ y_B \end{pmatrix}$, le vecteur $\vec{AB}$ a pour coordonnées $\begin{pmatrix} x_B - x_A \\ y_B - y_A \end{pmatrix}$.

Rappel : $A\begin{pmatrix} x_A \\ y_A \end{pmatrix}$ signifie que $\vec{OA}\begin{pmatrix} x_A \\ y_A \end{pmatrix}$.

Soit un vecteur $\vec{u}\begin{pmatrix} u_x \\ u_y \end{pmatrix}$, ==la norme== de $\vec{u}$ notée $\|\vec{u}\|$ ou en physique u est : $\|\vec{u}\| = u = \sqrt{u_x^2 + u_y^2}$ (démonstration à partir de ==Pythagore==).

Exercice 1
Exercice 2

## II Forces et coordonnées

En seconde, les caractéristiques d’une force étaient données par le biais de quatre informations : ==la direction, le sens, la norme ou la valeur et le point d’origine==. C’est une méthode laborieuse et qui manque de précision.
En première et en terminale, il sera plus intéressant pour caractériser une force de ==donner ses coordonnées dans un repère orthonormé==.

:::exemple
Le poids d’un objet A de masse m

Caractéristiques :

- direction : ==verticale==
- sens : ==vers le bas==
- valeur : $P = m\,g$
- origine : A

Dans un repère orthonormé $(O\,;\vec{i}\,;\vec{j})$ (voir schéma), les coordonnées du poids sont : $\vec{P}(0\,;-P)$
:::

Schéma : un repère d’origine O, avec $\vec{i}$ horizontal vers la droite et $\vec{j}$ vertical vers le haut, et le point A placé au-dessus de l’axe des abscisses.

Exercice 3
Exercice 4

## III Vecteur variation de vitesse et forces

### 1. Approximation

Dans un ==référentiel galiléen==, la relation approchée entre le ==vecteur variation de la vitesse== $\Delta\vec{v}$ d’un système modélisé par un point matériel de masse m et la somme $\sum\vec{F}$ des forces appliquées à ce système pendant une durée $\Delta t$ séparant deux

<!-- page 2 -->

==instants voisins== est la suivante : $m \times \Delta\vec{v} = \sum\vec{F} \times \Delta t$

Cette relation peut être utilisée de deux façons :

- elle permet d’==estimer le vecteur variation de la vitesse== du système entre deux instants rapprochés lorsque les forces appliquées sur le système sont connues.
- elle permet d’==estimer la somme des forces== s’appliquant sur le système lorsque le vecteur variation de la vitesse du système entre deux instants rapprochés est connu.

:::remarque
Rappel :
Un référentiel galiléen est un référentiel dans lequel peut s’appliquer le ==principe d’inertie==. C’est le cas du ==référentiel terrestre== pour des durées d’expérience suffisamment petite (de l’ordre de la minute), du référentiel ==géocentrique== (pour des expériences de durée plus grande) et ==héliocentrique==. Cette relation est compatible avec le principe d’inertie. En effet, ==si la somme des forces est nulle== alors la variation du vecteur vitesse est égale à $\vec{0}$ et inversement.
:::

A partir d’une ==chronophotographie==, la relation pour déterminer la variation du vecteur vitesse au point $M_i$ est : $\Delta\vec{v}(t_i) = \vec{v}(t_{i+1}) - \vec{v}(t_{i-1})$
Exemple : sur le schéma suivant, $\Delta\vec{v}(t_2) = \vec{v}(t_3) - \vec{v}(t_1)$.

Schéma : les positions $M_0$ à $M_4$ d’un mobile, sens du mouvement vers la droite ; $\vec{v}(t_1)$ est tracé en $M_1$, $\vec{v}(t_3)$ en $M_3$ ; en $M_2$, on ajoute $\vec{v}(t_3)$ et $-\vec{v}(t_1)$ pour obtenir $\Delta\vec{v}(t_2)$.

Dans les autres cas , on utilise la relation suivante : $\Delta\vec{v}(t) = \vec{v}(t+\Delta t) - \vec{v}(t)$. Mais cette relation ==n’est valable qu’entre deux instants rapprochés== dans le temps. Plus la différence entre ces instants est proche de zéro, plus la direction et le sens du vecteur variation de vitesse du système et de la somme des forces exercées sur le système sont proches.

Deux schémas d’un système S sur une trajectoire circulaire de centre O, avec $\vec{v}(t)$, $\vec{v}(t+\Delta t)$, $-\vec{v}(t)$, $\Delta\vec{v}(t)$ et la force $\vec{F}$ dirigée vers O. « Cas d’une durée choisie trop grande » : $\Delta\vec{v}(t)$ ne pointe pas vers O, sa direction s’écarte de celle de $\vec{F}$. « Cas pour deux instants très proches » : $\Delta\vec{v}(t)$ pointe vers O, comme $\vec{F}$.

Exercice 5
Exercice 6

### 2. Vecteur vitesse et vecteur position

Dans un repère orthonormé $(O\,;\vec{i}\,;\vec{j})$, le ==vecteur position== $\vec{OM}(t)$ d’un point M se déplaçant au cours du temps est donnée en coordonnées cartésiennes par : $\vec{OM}(t)\begin{pmatrix} x(t) \\ y(t) \end{pmatrix}$.

x(t) et y(t) sont appelées les ==équations horaires du mouvement== du point M.
Le vecteur vitesse $\vec{v}(t)$ est défini mathématiquement par ==la dérivée du vecteur position== $\vec{OM}(t)$ par rapport au temps :

$$\vec{v}(t) = \frac{d\,\overrightarrow{OM}(t)}{dt} = \begin{pmatrix} v_x(t) = \dfrac{dx(t)}{dt} \\[2mm] v_y(t) = \dfrac{dy(t)}{dt} \end{pmatrix}$$

$v_x(t)$ et $v_y(t)$ sont les ==équations horaires de la vitesse==.

Exercice 7
