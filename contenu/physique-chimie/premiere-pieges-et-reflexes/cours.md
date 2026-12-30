Cette rubrique a été rédigée par Claude à ta demande, à partir de tes cours de physique-chimie de première. Pour chaque notion : 1. en clair, 2. définition exacte, 3. formules et unités, 4. exemple, 5. dans un exercice, 6. erreurs à éviter, 7. réflexe en contrôle. Quand une notion n’est pas dans tes cours, c’est écrit. En cas de différence avec ton professeur, c’est son cours qui compte.

## A. Vecteurs et normes

### Un vecteur ou sa norme ?

Dans tes cours : chapitre 5 (Mouvement d’un système), chapitre 2 (forces).

**1. En clair.** Un vecteur, c’est une flèche : elle a ==une direction (la droite qui la porte), un sens (le côté de la pointe) et une longueur==. La norme, c’est ==seulement la longueur de la flèche== : un nombre, toujours positif ou nul, sans direction ni sens.

**2. Définition exacte.** Dans un repère orthonormé $(O\,;\vec{i}\,;\vec{j})$, le vecteur $\vec{u}$ a pour coordonnées $(u_x\,;u_y)$ avec $\vec{u} = u_x\vec{i} + u_y\vec{j}$. Sa norme est $\|\vec{u}\| = u = \sqrt{u_x^2 + u_y^2}$.

**3. Formules et unités.**

- La norme a l’unité de la grandeur : $\|\vec{v}\|$ en m.s⁻¹, $\|\vec{F}\|$ en N.
- Une coordonnée peut être négative ($\vec{P}(0\,;-P)$) ; ==une norme, jamais== ($P = m\,g > 0$).
- $\vec{v}$ (le vecteur vitesse) et $v = \|\vec{v}\|$ (la valeur de la vitesse) ==ne sont pas la même chose== : on écrit la flèche seulement sur un vecteur.

**4. Exemple.** $\vec{v}\begin{pmatrix} 3{,}0 \\ -4{,}0 \end{pmatrix}$ m.s⁻¹ : le vecteur va vers la droite et vers le bas ; sa norme vaut $v = \sqrt{3{,}0^2 + (-4{,}0)^2} = 5{,}0$ m.s⁻¹.

**5. Dans un exercice.** « Calculer la valeur de la vitesse » : ==on veut la norme==, donc un nombre positif avec son unité. « Représenter le vecteur vitesse » : ==on veut une flèche==, avec une échelle.

**6. Erreurs à éviter.**

- Écrire $\vec{v} = 5{,}0$ m.s⁻¹ : ==un vecteur n’est pas égal à un nombre==. On écrit $v = 5{,}0$ m.s⁻¹.
- Donner une norme négative.
- Additionner des normes au lieu d’additionner des vecteurs : $\|\vec{u} + \vec{v}\|$ n’est en général pas égal à $\|\vec{u}\| + \|\vec{v}\|$.

**7. Réflexe en contrôle.** Flèche au-dessus de la lettre = direction, sens et longueur. ==Pas de flèche = un nombre positif avec une unité==.

### Additionner et soustraire des vecteurs

Dans tes cours : chapitre 5 (propriétés des coordonnées, vecteur variation de vitesse).

**1. En clair.** Pour additionner deux flèches, ==on les met bout à bout==. Pour soustraire, ==on ajoute la flèche retournée==.

**2. Définition exacte.** $\vec{u} + \vec{v}$ a pour coordonnées $(u_x + v_x\,;u_y + v_y)$ ; $\vec{u} - \vec{v} = \vec{u} + (-\vec{v})$, et $-\vec{v}$ a la même direction et la même norme que $\vec{v}$, mais ==le sens opposé==.

**3. Formules et unités.** Les deux vecteurs doivent être ==de même nature== (deux vitesses, deux forces) : on n’additionne pas une force et une vitesse.

**4. Exemple.** $\vec{u}(2\,;1)$ et $\vec{v}(1\,;3)$ : $\vec{u} + \vec{v}(3\,;4)$ et $\vec{u} - \vec{v}(1\,;-2)$.

:::methode[Construire une somme ou une différence de vecteurs]
1. Tracer le premier vecteur.
2. À sa pointe, reporter le second vecteur (pour une somme) ou son opposé (pour une différence), avec la même direction, le même sens et la même longueur.
3. Le résultat va ==de l’origine du premier vecteur à la pointe du dernier==.
:::

**6. Erreurs à éviter.** Reporter le second vecteur à partir de l’origine du premier (on obtient alors une figure fausse) ; oublier de retourner le vecteur à soustraire.

**7. Réflexe en contrôle.** ==« Moins un vecteur » = « plus le vecteur retourné »==.

### Le vecteur variation de vitesse

Dans tes cours : chapitre 5, partie III.

**1. En clair.** $\Delta\vec{v}$ mesure comment ==le vecteur vitesse entier== a changé : sa valeur, mais aussi sa direction et son sens. Si le mobile tourne sans accélérer, $\Delta\vec{v}$ ==n’est pas nul==.

**2. Définition exacte.** Sur une chronophotographie : $\Delta\vec{v}(t_i) = \vec{v}(t_{i+1}) - \vec{v}(t_{i-1})$. Dans les autres cas : $\Delta\vec{v}(t) = \vec{v}(t+\Delta t) - \vec{v}(t)$, entre deux instants rapprochés.

**3. Formules et unités.** $\Delta\vec{v}$ est un vecteur ; sa norme $\|\Delta\vec{v}\|$ s’exprime en m.s⁻¹. Attention : $\|\Delta\vec{v}\|$ ==n’est pas la différence des valeurs== $v_{\text{final}} - v_{\text{initial}}$.

**4. Exemple.** Mouvement circulaire uniforme : $v$ reste la même, mais la direction de $\vec{v}$ tourne. Donc $\vec{v}$ change, $\Delta\vec{v} \neq \vec{0}$, et $\Delta\vec{v}$ est ==dirigé vers le centre du cercle== (schéma « deux instants très proches » de ton chapitre 5). Pourtant $v_{\text{final}} - v_{\text{initial}} = 0$.

:::methode[Construire $\Delta\vec{v}(t_2)$ sur une chronophotographie, sans coordonnées]
1. Tracer $\vec{v}(t_1)$ en $M_1$ et $\vec{v}(t_3)$ en $M_3$, à l’échelle donnée.
2. En $M_2$, reporter $\vec{v}(t_3)$ (même direction, même sens, même longueur).
3. À la pointe de ce vecteur, reporter $-\vec{v}(t_1)$ (même direction et même longueur que $\vec{v}(t_1)$, sens opposé).
4. $\Delta\vec{v}(t_2)$ va de $M_2$ à la pointe de $-\vec{v}(t_1)$.
5. Mesurer sa longueur en cm et la convertir avec l’échelle pour obtenir $\|\Delta\vec{v}(t_2)\|$.
:::

**6. Erreurs à éviter.** Calculer $\|\Delta\vec{v}\| = v_3 - v_1$ ; dire « $\Delta\vec{v} = \vec{0}$ car la vitesse est constante » sur un virage ; tracer $\Delta\vec{v}$ ailleurs qu’au point $M_2$.

**7. Réflexe en contrôle.** ==Valeur constante ne veut pas dire vecteur constant==. Je regarde aussi la direction.

### Lire et utiliser une échelle

Dans tes cours : pas de règle écrite ; elle sert dans les exercices de vecteurs (chapitres 2 et 5).

**1. En clair.** L’échelle dit ==combien vaut 1 cm de flèche==.

**3. Formules et unités.** ==valeur = longueur mesurée (cm) × échelle== ; ==longueur à tracer (cm) = valeur ÷ échelle==.

**4. Exemple.** Échelle : 1 cm pour 0,5 m.s⁻¹. Une flèche de 3,2 cm représente $3{,}2 \times 0{,}5 = 1{,}6$ m.s⁻¹. Pour représenter 2,0 m.s⁻¹, on trace $2{,}0 \div 0{,}5 = 4{,}0$ cm.

**6. Erreurs à éviter.** Diviser au lieu de multiplier ; oublier l’unité ; mesurer avec la pointe de la flèche mal placée.

**7. Réflexe en contrôle.** J’écris l’échelle en haut de ma copie et je vérifie qu’==une flèche plus longue donne une valeur plus grande==.

## B. Mouvements et principe d’inertie

### Reconnaître un mouvement sur une chronophotographie

Dans tes cours : chapitre 5 ; le vocabulaire (uniforme, accéléré, ralenti) vient de seconde.

**1. En clair.** Sur une chronophotographie, les images sont prises à ==intervalles de temps égaux==. La forme de la trajectoire dit « droite ou courbe » ; l’écart entre les points dit « plus vite, pareil ou moins vite ».

**2. Définition exacte.**

- Trajectoire rectiligne : une droite ; circulaire : un cercle (ou un arc).
- Mouvement uniforme : ==la valeur de la vitesse est constante== (==points également espacés==).
- Accéléré : ==les points s’écartent== ; ralenti : ==ils se rapprochent==.

**3. Formules et unités.** Hors de tes cours, la formule usuelle de seconde : $v_i \approx \dfrac{M_iM_{i+1}}{\tau}$, avec $\tau$ la durée entre deux images (en s) ; certains professeurs utilisent $\dfrac{M_{i-1}M_{i+1}}{2\tau}$. ==Utilise celle de ton professeur==.

**4. Exemple.** Points également espacés sur une droite : ==mouvement rectiligne uniforme==, $\vec{v}$ constant. Points également espacés sur un cercle : ==mouvement circulaire uniforme==, $v$ constante mais $\vec{v}$ variable.

**6. Erreurs à éviter.** Dire « points réguliers, donc vecteur vitesse constant » sans regarder la trajectoire ; confondre ==« vitesse constante »== (la valeur) et ==« vecteur vitesse constant »== (valeur, direction et sens).

**7. Réflexe en contrôle.** Deux questions dans l’ordre : ==la trajectoire est-elle droite ?== ==les points sont-ils également espacés ?== Le vecteur vitesse n’est constant que si les deux réponses sont oui.

### Principe d’inertie et forces

Dans tes cours : chapitre 5 (référentiel galiléen, compatibilité avec le principe d’inertie). L’énoncé est dans le chapitre « Énoncés par cœur, méthodes et checklist ».

**1. En clair.** Si les forces se compensent, ==rien ne change== : le système reste immobile ou continue tout droit à la même vitesse. Si le vecteur vitesse change (en valeur ou en direction), c’est que ==les forces ne se compensent pas==.

**2. Définition exacte.** Relation approchée de ton cours : $m \times \Delta\vec{v} = \sum\vec{F} \times \Delta t$. Si $\sum\vec{F} = \vec{0}$, alors $\Delta\vec{v} = \vec{0}$, et inversement.

**3. Formules et unités.** $m$ en kg, $\Delta\vec{v}$ en m.s⁻¹, $\sum\vec{F}$ en N, $\Delta t$ en s. $\Delta\vec{v}$ et $\sum\vec{F}$ ==ont la même direction et le même sens== (approximativement, pour $\Delta t$ petit).

**4. Exemple.** Mouvement circulaire uniforme : $\Delta\vec{v} \neq \vec{0}$ et dirigé vers le centre, donc $\sum\vec{F} \neq \vec{0}$ et ==dirigée vers le centre==.

:::methode[Estimer la somme des forces à partir de $\Delta\vec{v}$]
1. Construire $\Delta\vec{v}$ et mesurer sa norme.
2. Écrire $\sum\vec{F} = \dfrac{m \times \Delta\vec{v}}{\Delta t}$ : même direction et même sens que $\Delta\vec{v}$.
3. Calculer la norme : $\|\sum\vec{F}\| = \dfrac{m \times \|\Delta\vec{v}\|}{\Delta t}$, avec $m$ en kg et $\Delta t$ en s.
4. Sur une chronophotographie, $\Delta\vec{v}(t_i)$ ==porte sur deux intervalles== : $\Delta t = 2\tau$.
:::

**6. Erreurs à éviter.** Penser qu’un mouvement demande une force dans le sens du mouvement : ==un mouvement rectiligne uniforme se fait avec des forces qui se compensent==. Oublier que $\Delta t$ vaut $2\tau$ avec la formule $\vec{v}(t_{i+1}) - \vec{v}(t_{i-1})$ (ce point est une déduction : vérifie avec ton professeur).

**7. Réflexe en contrôle.** $\Delta\vec{v}$ nul ⇔ ==forces qui se compensent==. $\Delta\vec{v}$ non nul ⇒ $\sum\vec{F}$ dans le même sens que $\Delta\vec{v}$.

## C. Forces et champs

### Qui agit sur qui ? Le point d’application

Dans tes cours : chapitre 2.

**1. En clair.** Dans $\vec{F}_{A/B}$, ==A agit et B subit==. ==La flèche part de B==, l’objet qui subit la force. « La force de l’électron sur le proton » part du proton.

**2. Définition exacte.** $\vec{F}_{1/2}$ est la force exercée par le corps 1 sur le corps 2 ; $\vec{F}_{1/2} = -\vec{F}_{2/1}$ : ==même direction, même valeur, sens opposés==, et chacune appliquée sur un corps différent.

**3. Formules et unités.** $F$ en N ; avec ton cours, $\vec{u}$ est unitaire et dirigé de 1 vers 2.

**4. Exemple.** Électron et proton : charges de signes opposés, donc attraction. La force exercée par l’électron sur le proton est appliquée au proton et dirigée vers l’électron. La force exercée par le proton sur l’électron est appliquée à l’électron et dirigée vers le proton. Même valeur.

**6. Erreurs à éviter.** Dessiner la flèche à partir de l’objet qui agit ; croire que l’objet le plus lourd (ou le plus chargé) exerce une force plus grande : ==les deux forces ont la même valeur==.

**7. Réflexe en contrôle.** Je lis « force exercée par … sur … » et ==je pose la flèche sur l’objet après « sur »==.

### Attraction ou répulsion

Dans tes cours : chapitre 2.

**1. En clair.** Gravitation : ==toujours attractive==. Électrique : ==signes contraires s’attirent, mêmes signes se repoussent==.

**3. Formules et unités.** $F = G\,\dfrac{m_1 m_2}{d^2}$ et $F = k\,\dfrac{|q_1 q_2|}{d^2}$ pour les valeurs ; $d$ en m ==(pas en cm ni en km)==, $m$ en kg, $q$ en C.

**4. Exemple.** Si $d$ est multipliée par 2, $F$ est ==divisée par== $2^2 = 4$.

**6. Erreurs à éviter.** Garder le signe de $q_1 q_2$ dans une valeur (==une valeur est positive==) ; ==oublier le carré de== $d$ ; laisser $d$ en km.

**7. Réflexe en contrôle.** Pour la valeur, j’utilise des ==valeurs absolues== ; pour le sens, j’utilise ==les signes==.

### Force ou champ ?

Dans tes cours : chapitre 2, partie II.

**1. En clair.** Le champ est une ==propriété de l’espace autour d’un corps== (une masse, une charge). ==La force n’apparaît que quand on y place un second corps==.

**2. Définition exacte.** $\vec{F}_{1/2} = m_2\,\vec{\mathcal{G}}_1$ et $\vec{F}_{1/2} = q_2\,\vec{E}_1$.

**3. Formules et unités.** $\mathcal{G} = F/m$ en N.kg⁻¹ ; $E = F/|q|$ en N.C⁻¹ (unités déduites de ces formules).

**4. Exemple.** Dans un champ $\vec{E}$ : ==une charge positive== subit une force dans le sens de $\vec{E}$ ; une charge négative (un électron, $q = -e$), ==dans le sens opposé== : $\vec{F} = -e\,\vec{E}$.

**6. Erreurs à éviter.** Dire « le champ attire » (c’est la force qui s’exerce sur le second corps) ; ==oublier de retourner la force pour une charge négative==.

**7. Réflexe en contrôle.** $q > 0$ : $\vec{F}$ dans le sens de $\vec{E}$. $q < 0$ : $\vec{F}$ à l’opposé de $\vec{E}$.

## D. Calculs et unités

### Puissances de 10 et notation scientifique

**1. En clair.** La ==notation scientifique== écrit un nombre $a \times 10^n$ avec $1 \leq a < 10$.

**3. Règles.** $10^a \times 10^b = 10^{a+b}$ ; $\dfrac{10^a}{10^b} = 10^{a-b}$ ; $(10^a)^b = 10^{a \times b}$ ; $10^{-n} = \dfrac{1}{10^n}$.

**4. Exemple.** $\dfrac{6{,}63 \times 10^{-34} \times 3{,}00 \times 10^{8}}{600 \times 10^{-9}} = \dfrac{19{,}89}{600} \times 10^{-34+8+9} = 0{,}03315 \times 10^{-17} = 3{,}32 \times 10^{-19}$ J.

**5. À la calculatrice.** Taper les puissances avec la touche « ×10^x » (ou « EE ») et ==mettre le dénominateur entre parenthèses== : 6.63E-34 × 3.00E8 ÷ (600E-9).

**6. Erreurs à éviter.** Écrire 6,63 × 10 ^ −34 sans la touche dédiée (la calculatrice ne fait pas la même opération) ; ==oublier les parenthèses du dénominateur== ; se tromper de signe dans l’exposant.

**7. Réflexe en contrôle.** ==J’estime l’ordre de grandeur avant de taper== : ici environ $10^{-19}$ J, énergie typique d’un photon visible.

### Conversions

Valeurs tirées de tes cours ou des définitions des préfixes :

| Grandeur | Conversion |
| --- | --- |
| longueur | 1 nm = $10^{-9}$ m ; 1 µm = $10^{-6}$ m ; 1 km = $10^{3}$ m |
| volume | 1 mL = $10^{-3}$ L ; 1 L = 1 dm³ = $10^{-3}$ m³ |
| quantité de matière | 1 mmol = $10^{-3}$ mol |
| énergie | 1 eV = $1{,}60 \times 10^{-19}$ J ; 1 kJ = $10^{3}$ J |
| vitesse | 1 km.h⁻¹ = $\dfrac{1000}{3600}$ m.s⁻¹, donc ==on divise par 3,6== |
| fréquence | 1 Hz = 1 s⁻¹ ; 1 MHz = $10^{6}$ Hz |

**6. Erreurs à éviter.** Laisser $\lambda$ en nm dans $E = hc/\lambda$ ; laisser un volume en mL dans $n = c \times V$ ; ==mélanger eV et J dans le même calcul==.

**7. Réflexe en contrôle.** Avant chaque calcul : ==toutes les grandeurs dans les unités de la formule== (m, s, kg, J, mol, L).

### Isoler une inconnue

**1. En clair.** On fait ==la même opération des deux côtés de l’égalité== jusqu’à avoir l’inconnue seule.

**4. Exemples.**

- $v = \dfrac{d}{\Delta t}$ : $d = v \times \Delta t$ et $\Delta t = \dfrac{d}{v}$.
- $c = \dfrac{n}{V}$ : $n = c \times V$ et $V = \dfrac{n}{c}$.
- $E = \dfrac{hc}{\lambda}$ : $\lambda = \dfrac{hc}{E}$.

**6. Erreurs à éviter.** Écrire $V = c \times n$ ; isoler en remplaçant d’abord par des nombres (plus d’erreurs).

**7. Réflexe en contrôle.** ==J’isole avec les lettres==, puis je vérifie l’unité du résultat (par exemple $\dfrac{\text{mol}}{\text{mol.L}^{-1}} = \text{L}$), et seulement après je remplace par les nombres.

### Chiffres significatifs et arrondis

Le programme officiel demande d’écrire le résultat « avec un nombre adapté de chiffres significatifs ».

**2. Règle usuelle.** Le résultat garde ==autant de chiffres significatifs que la donnée qui en a le moins==. ==Les zéros à gauche ne comptent pas== (0,050 a 2 chiffres significatifs) ; ==les zéros à droite comptent== (3,00 en a 3).

**4. Exemple.** $c_1 = 5{,}00 \times 10^{-2}$ mol.L⁻¹ (3 chiffres) et $V_E = 16{,}6$ mL (3 chiffres) : $n(\text{I}_2)_i = \dfrac{c_1 V_E}{2} = 4{,}15 \times 10^{-4}$ mol (3 chiffres), comme dans ton chapitre 7.

**6. Erreurs à éviter.** Recopier les 10 chiffres de la calculatrice ; ==arrondir trop tôt== dans un calcul en plusieurs étapes.

**7. Réflexe en contrôle.** Je garde tous les chiffres pendant le calcul, ==j’arrondis seulement le résultat final==.

## E. Concentration et quantité de matière

:::remarque[Pas dans les cours que tu m’as envoyés]
La relation $c = \dfrac{n}{V}$ n’est écrite dans aucun des cours envoyés, mais ton chapitre 7 l’utilise ($n = c_1 V_E$) et le programme officiel de première demande de « déterminer la quantité de matière d’un soluté à partir de sa concentration en mol∙L−1 ou en g∙L−1 et du volume de solution ».
:::

### La relation c = n/V

**1. En clair.** La concentration dit ==combien de soluté il y a dans chaque litre de solution==.

**2. Définition exacte.** Concentration en quantité de matière d’un soluté : $c = \dfrac{n}{V}$, quantité de matière de soluté divisée par le volume de la solution.

**3. Formules et unités.** $c$ en mol.L⁻¹, $n$ en mol, $V$ en L (==le volume de la solution, pas celui du solvant ajouté==).

**4. Exemple.** 20,0 mL d’une solution à $5{,}0 \times 10^{-2}$ mol.L⁻¹ contiennent $n = 5{,}0 \times 10^{-2} \times 20{,}0 \times 10^{-3} = 1{,}0 \times 10^{-3}$ mol.

**7. Réflexe en contrôle.** ==Le volume en L, toujours==. Et je me demande : de quelle solution je parle ?

### Quel volume ? Quelle quantité ?

**1. En clair.** Si je prélève une partie d’une solution, ==la concentration ne change pas== : chaque litre contient la même chose. ==Seule la quantité de matière diminue==, en proportion du volume prélevé.

**4. Exemple.** Une bouteille de 1,0 L à 0,10 mol.L⁻¹ contient 0,10 mol. J’en prélève 10,0 mL : le prélèvement est toujours à 0,10 mol.L⁻¹, mais il ne contient que $0{,}10 \times 10{,}0 \times 10^{-3} = 1{,}0 \times 10^{-3}$ mol.

**5. Dans un titrage (ton chapitre 7).**

- Réactif titrant : $n_{\text{versée}} = c_{\text{titrant}} \times V_E$, avec $V_E$ le volume lu sur la burette.
- Réactif titré : $n_{\text{titré}} = c_{\text{titré}} \times V_{\text{prélevé}}$, avec le volume prélevé à la pipette.
- Pour trouver la concentration de la solution d’origine, ==on utilise le volume prélevé, pas le volume total du bécher==.

**6. Erreurs à éviter.** Croire qu’un prélèvement change la concentration ; utiliser $V_E$ pour calculer la concentration du réactif titré ; utiliser le volume de la bouteille au lieu du volume prélevé.

**7. Réflexe en contrôle.** Pour chaque $n = c \times V$, je souligne à quelle solution appartiennent $c$ et $V$ : ==ils doivent être de la même solution==.

## F. Lumière : photon, transitions, laser

### Énergie d’un photon

Dans tes cours : chapitre 6.

**1. En clair.** La lumière transporte son énergie par paquets, les photons. ==Plus la longueur d’onde est courte, plus chaque photon transporte d’énergie==.

**2. Définition exacte.** $E = h\,\nu = \dfrac{h\,c}{\lambda}$, donc $\lambda = \dfrac{h\,c}{E}$ et $\nu = \dfrac{E}{h}$.

**3. Formules et unités.** $E$ en J ; $h = 6{,}63 \times 10^{-34}$ J.s ; $\nu$ en Hz ; $c = 3{,}00 \times 10^{8}$ m.s⁻¹ ; $\lambda$ en m. 1 Hz = 1 s⁻¹ : ==une fréquence compte un nombre d’oscillations par seconde==.

**4. Exemple.** $\lambda = 600$ nm $= 600 \times 10^{-9}$ m : $E = \dfrac{6{,}63 \times 10^{-34} \times 3{,}00 \times 10^{8}}{600 \times 10^{-9}} = 3{,}32 \times 10^{-19}$ J, soit $\dfrac{3{,}32 \times 10^{-19}}{1{,}60 \times 10^{-19}} = 2{,}07$ eV.

**5. Choisir la formule.** On donne $\nu$ : $E = h\nu$. On donne $\lambda$ : $E = hc/\lambda$. On cherche $\lambda$ : $\lambda = hc/E$, avec $E$ en J.

**6. Erreurs à éviter.** $\lambda$ en nm dans la formule ; $E$ en eV avec $h$ en J.s ; croire que $E$ augmente avec $\lambda$.

**7. Réflexe en contrôle.** $E$ et $\lambda$ ==varient en sens contraire== : un photon bleu (petite $\lambda$) est plus énergétique qu’un photon rouge.

### Transitions entre niveaux d’énergie

Dans tes cours : chapitre 6, partie III.

**1. En clair.** L’atome passe d’un niveau à un autre. ==S’il descend, il émet un photon ; s’il monte, il en absorbe un==. L’énergie du photon est ==l’écart entre les deux niveaux==.

**2. Définition exacte.** $E_{\text{photon}} = \Delta\mathcal{E} = |\mathcal{E}_{\text{final}} - \mathcal{E}_{\text{initial}}|$.

**3. Formules et unités.** ==Les niveaux sont souvent en eV== ; on convertit $\Delta\mathcal{E}$ en J ($\times 1{,}60 \times 10^{-19}$) avant d’utiliser $h$.

**4. Exemple.** Hydrogène, de $\mathcal{E}_3 = -1{,}51$ eV à $\mathcal{E}_2 = -3{,}39$ eV : descente, donc émission. $\Delta\mathcal{E} = |-3{,}39 - (-1{,}51)| = 1{,}88$ eV $= 3{,}01 \times 10^{-19}$ J ; $\lambda = \dfrac{hc}{\Delta\mathcal{E}} = 6{,}61 \times 10^{-7}$ m $= 661$ nm : dans le visible (rouge).

:::methode[Exploiter un diagramme de niveaux d’énergie]
1. Repérer ==le niveau de départ (initial) et le niveau d’arrivée (final)== dans l’énoncé.
2. ==Flèche vers le bas : émission ; vers le haut : absorption==.
3. Calculer $\Delta\mathcal{E} = |\mathcal{E}_{\text{final}} - \mathcal{E}_{\text{initial}}|$ en eV, attention aux signes moins.
4. Convertir en J.
5. Calculer $\nu = \Delta\mathcal{E}/h$ ou $\lambda = hc/\Delta\mathcal{E}$, puis ==comparer à 400–800 nm== pour savoir si c’est visible.
:::

**6. Erreurs à éviter.** $-3{,}39 - 1{,}51$ au lieu de $-3{,}39 - (-1{,}51)$ ; une énergie de photon négative (d’où la valeur absolue) ; ==inverser émission et absorption==.

**7. Réflexe en contrôle.** ==Je dessine la flèche sur le diagramme avant de calculer==.

### Puissance d’un laser et nombre de photons

:::remarque[Pas dans les cours que tu m’as envoyés]
La relation $P = N\,h\,\nu$ ne figure dans aucun de tes cours ni, mot pour mot, dans le programme officiel (qui demande d’« utiliser l’expression donnant l’énergie d’un photon »). Elle se déduit de $E = h\nu$ : ==à vérifier avec ton professeur==.
:::

**1. En clair.** Un laser envoie chaque seconde un grand nombre $N$ de photons identiques. ==Sa puissance est l’énergie envoyée chaque seconde== : $N$ fois l’énergie d’un photon.

**2. Formule.** $P = N \times h\,\nu = N \times \dfrac{h\,c}{\lambda}$, avec $N$ ==le nombre de photons émis par seconde==.

**3. Unités.** $P$ en W (1 W = 1 J.s⁻¹), $N$ en s⁻¹ (photons par seconde), $\nu$ en Hz (s⁻¹), $h$ en J.s.

**4. Exemple.** Laser de 1,0 mW à 650 nm : $E_{\text{photon}} = \dfrac{hc}{\lambda} = 3{,}06 \times 10^{-19}$ J ; $N = \dfrac{P}{E_{\text{photon}}} = \dfrac{1{,}0 \times 10^{-3}}{3{,}06 \times 10^{-19}} = 3{,}3 \times 10^{15}$ photons par seconde.

:::methode[Calculer un rapport comme $N_4/N_1$]
1. Écrire $N = \dfrac{P}{h\,\nu}$ pour chaque laser.
2. Diviser l’un par l’autre avec les lettres : $\dfrac{N_4}{N_1} = \dfrac{P_4}{P_1} \times \dfrac{\nu_1}{\nu_4}$ ($h$ se simplifie).
3. Remplacer : les unités se simplifient, ==le rapport n’a pas d’unité==.
4. Interpréter : « le laser 4 émet … fois plus de photons par seconde que le laser 1 ».
:::

**6. Erreurs à éviter.** Mettre la puissance en mW ; oublier que $N$ est un nombre par seconde ; écrire une unité pour un rapport.

**7. Réflexe en contrôle.** ==Puissance = énergie par seconde==. À puissance égale, plus $\lambda$ est grande, plus il faut de photons.

## G. Oxydoréduction : les réflexes

Dans tes cours : fiche du chapitre 4 (faite avec Claude).

**1. En clair.** Une oxydoréduction est ==un échange d’électrons== : ==le réducteur les donne, l’oxydant les reçoit==.

**2. Définition exacte.** Oxydant : espèce capable de capter un ou plusieurs électrons. Réducteur : espèce capable de céder un ou plusieurs électrons. Couple noté Ox/Red, ==l’oxydant en premier==.

**3. Repère dans une demi-équation.** ==Les électrons sont du côté de l’oxydant== : $\text{Cu}^{2+} + 2e^- = \text{Cu}$.

**6. Erreurs à éviter.** Dire ==« l’oxydant est oxydé » (il est réduit)== ; faire réagir l’oxydant et le réducteur du même couple ; oublier d’égaliser les électrons avant d’additionner les demi-équations ; laisser des électrons dans l’équation finale.

**7. Réflexe en contrôle.** Équation finale : je compte les atomes de chaque élément et la charge totale des deux côtés, et je vérifie qu’==il ne reste aucun e⁻==.
