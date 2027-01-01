## I. Des noyaux instables

Certains noyaux atomiques sont ==instables== : ils finissent par se transformer d’eux-mêmes en un autre noyau, en émettant un rayonnement. C’est la ==désintégration radioactive==, ou radioactivité.

:::remarque[Trois formes de radioactivité]
Selon ce qui est émis, on distingue la radioactivité ==alpha (émission d’un noyau d’hélium)==, ==bêta (émission d’un électron)== et ==gamma (émission d’un photon)==.
:::

### A. Un phénomène aléatoire pour un noyau

:::a-retenir
L’instant où un noyau radioactif donné va se désintégrer ==est aléatoire : on ne peut pas le prévoir==.
:::

L’expérience montre deux choses :

- ==un noyau instable ne vieillit pas== : sa probabilité de se désintégrer pendant une durée donnée reste la même au cours du temps ;
- ==la désintégration d’un noyau ne change rien à celle des autres==.

### B. Une loi prévisible pour un échantillon

Un échantillon de matière contient un nombre immense de noyaux, de l’ordre de $6 \times 10^{23}$. À cette échelle, ==l’évolution devient prévisible== : sur une courte durée, le nombre de noyaux qui se désintègrent est ==proportionnel au nombre de noyaux présents et à la durée d’observation==.

:::exemple
On simule des noyaux avec des dés : chaque lancer représente une unité de temps, et un dé qui tombe sur 6 est un noyau qui se désintègre. On retire ces dés et on relance les autres. ==Pour un dé, on ne sait jamais quand sortira le 6== ; pour un grand nombre de dés, le nombre de dés restants diminue de façon régulière.
:::

## II. La demi-vie

### A. Définition

:::definition[Demi-vie]
La demi-vie d’un noyau radioactif est ==la durée nécessaire pour que la moitié des noyaux initialement présents dans un échantillon macroscopique se soit désintégrée==. Elle est ==caractéristique du noyau radioactif considéré==.
:::

On la note souvent $T_{1/2}$. Comme les noyaux ne vieillissent pas, ==elle ne dépend pas de l’instant où l’on commence à compter==.

### B. Des valeurs très différentes

| Noyau | Demi-vie |
| --- | --- |
| Uranium 238 | $4{,}5 \times 10^{9}$ ans |
| Plutonium 239 | $2{,}4 \times 10^{4}$ ans |
| Carbone 14 | ==5 730 ans== |
| Iode 131 | ==8 jours== |
| Radon 220 | 56 secondes |
| Polonium 213 | $4 \times 10^{-6}$ seconde |

### C. Nombre de noyaux restants au bout de n demi-vies

On part de $N_0$ noyaux. À chaque demi-vie, le nombre de noyaux restants est ==divisé par 2== :

| Durée écoulée | Noyaux restants | Proportion restante |
| --- | --- | --- |
| 0 | $N_0$ | 1 |
| 1 demi-vie | $\dfrac{N_0}{2}$ | 0,5 |
| 2 demi-vies | $\dfrac{N_0}{4}$ | 0,25 |
| 3 demi-vies | $\dfrac{N_0}{8}$ | 0,125 |

:::a-retenir
Au bout de $n$ demi-vies (avec $n$ entier), il reste $\dfrac{N_0}{2^n}$ noyaux.
:::

Les nombres de noyaux restants forment une ==suite géométrique== de raison $\dfrac{1}{2}$.

:::methode[Calculer le nombre de noyaux restants]
1. Calculer le nombre de demi-vies écoulées : $n = \dfrac{\text{durée}}{\text{demi-vie}}$, ==dans la même unité==.
2. Diviser $N_0$ par $2^n$.
:::

:::exemple
Un échantillon contient 8 000 noyaux d’iode 131 (demi-vie : 8 jours). Au bout de 24 jours, 3 demi-vies se sont écoulées : il reste $\dfrac{8\,000}{2^3} = \dfrac{8\,000}{8} = 1\,000$ noyaux.
:::

### D. Lire une demi-vie sur un graphique

:::methode[Déterminer une demi-vie sur une courbe]
1. Lire sur l’axe vertical le nombre initial $N_0$ (à la date 0).
2. Calculer $\dfrac{N_0}{2}$ et le repérer sur l’axe vertical.
3. Rejoindre la courbe, puis lire la date correspondante sur l’axe horizontal : ==c’est la demi-vie==.
:::

Pour vérifier : il faut ==la même durée== pour passer de $N_0$ à $\dfrac{N_0}{2}$ que de $\dfrac{N_0}{2}$ à $\dfrac{N_0}{4}$.

## III. Dater grâce à la radioactivité

### A. Le carbone 14

Le carbone 14, noté $^{14}\text{C}$, ==se forme dans la haute atmosphère==. Dans tout ce qui est en contact avec l’atmosphère, sa proportion est ==à peu près constante== : environ $1{,}3 \times 10^{-12}$ noyau de carbone 14 pour 1 noyau de carbone 12.

Tant qu’un être vivant vit, il renouvelle son carbone. ==À sa mort, ce renouvellement s’arrête== : le carbone 14 qu’il contient se désintègre, avec ==une demi-vie de 5 730 ans==. En mesurant le carbone 14 qui reste dans des os, des cheveux ou du bois, ==on retrouve la date de la mort==.

:::exemple
Un bois ancien contient 4 fois moins de carbone 14 qu’un bois actuel. Or $4 = 2^2$ : 2 demi-vies se sont écoulées depuis la mort de l’arbre, soit $2 \times 5\,730 = 11\,460$ ans.
:::

==Au-delà d’environ 30 000 ans==, il reste trop peu de carbone 14 pour le compter : cette méthode ne marche plus.

### B. L’âge de la Terre

Certains noyaux radioactifs présents dans les minéraux des roches ont permis de déterminer précisément ==l’âge de la Terre== : $4{,}57 \times 10^{9}$ ans.

## IV. Usages et précautions

En médecine, des noyaux radioactifs servent à la fois à ==établir des diagnostics et à soigner==.

==Les rayonnements émis sont dangereux==. Le radium, par exemple, a été très utilisé pour soigner jusque dans les années 1940 ; en raison des dangers de son rayonnement, il a été ==interdit en 1937== pour tous les usages non médicaux.

:::encadre[Pour aller plus loin : ce que demande le programme]
D’après le programme d’enseignement scientifique de première (Bulletin officiel n° 25 du 22 juin 2023), partie 1.1.

- Savoir-faire : ==« Expliquer l’utilisation de noyaux radioactifs dans un contexte médical »== et ==« Citer quelques précautions inhérentes à l’utilisation de substances radioactives »==.
- Pistes proposées : « Les usages de la radioactivité et leurs liens avec la santé » ; pour le projet, « Exploiter des données permettant la datation d’un échantillon » et « Simuler l’évolution d’une population de noyaux radioactifs ».
- Les sources consultées ne donnent pas d’exemple précis d’usage médical : prends ceux de ton professeur ou de ton manuel.
:::

## V. Repères historiques

- ==1896 : Henri Becquerel== découvre par hasard que des sels d’uranium impressionnent une plaque photographique, même dans l’obscurité. ==L’uranium émet son propre rayonnement==.
- ==1898 : Pierre et Marie Curie== nomment ce phénomène ==« radioactivité »== et découvrent d’autres substances radioactives naturelles, dont ==le radium==.
- ==1934 : Irène Curie et Frédéric Joliot== produisent une substance radioactive qui n’existe pas dans la nature : c’est la ==radioactivité artificielle==.

:::encadre[Pour aller plus loin : la découverte racontée par Marie Curie (1900)]
D’après Marie Curie, « Les nouvelles substances radioactives », *Revue scientifique*, 1900, p. 68-74.

- Point de départ : ==« la découverte des rayons uraniques faite par M. Becquerel en 1896 »==. « L’uranium et ses composés émettent spontanément des radiations qui impressionnent les plaques photographiques ».
- Ce n’est pas de la lumière stockée : Becquerel ==« a pu, en effet, conserver de l’uranium pendant des années dans l’obscurité complète sans lui faire perdre son activité »==.
- Le mot : « Pour abréger, ==j’appellerai radioactives les substances qui émettent des rayons de Becquerel== ».
- Le thorium aussi : « La radioactivité est donc une propriété qui accompagne l’uranium et le thorium à tous les états, — c’est ==une propriété atomique de ces éléments== ».
- Deux nouvelles substances tirées de la pechblende (des « minerais contenant de l’oxyde d’urane ») :
  - une substance qui accompagne le bismuth : ==« Nous avons appelé cette substance polonium »== ;
  - avec M. Bémont, une substance « très fortement radio-active » qui accompagne le baryum : ==« Nous avons donné à cette substance le nom de radium »==.
- En 1900, le polonium n’a pas encore été séparé du bismuth, mais pour le radium : « L’existence du radium ==comme élément nouveau== semble donc définitivement établie ».
:::
