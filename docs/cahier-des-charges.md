# Appli de révision : cahier des charges pour Claude Code

Je suis en première et je veux une appli de révision qui me serve jusqu’au bac, cette année puis en terminale. Ce dépôt va contenir tous mes cours. J’y déposerai des photos de mes cahiers et de mes polycopiés, et parfois des PDF. Tu fais le travail en deux temps : d’abord tu transcris ces cours, puis tu en tires des fiches, des flashcards, des schémas et des quiz. Tout ça s’affiche dans une appli web, un hub de révision avec une entrée par matière.

Le document est long parce que je sais précisément ce que je veux. Lis-le en entier avant de commencer. S’il n’est pas déjà dans le dépôt, enregistre-le dans `docs/cahier-des-charges.md` pour pouvoir t’y référer plus tard.

## 1. Façon de travailler

Avant d’écrire la moindre ligne de code, envoie-moi un plan avec la stack, l’arborescence, les formats de fichiers et l’ordre des étapes (section 15). Attends que je le valide.

Dans ce plan, pose-moi aussi deux questions :

- la liste de mes matières en première et en terminale ;
- les dates de contrôles ou d’épreuves que je veux voir en compte à rebours sur l’accueil (je pourrai aussi les ajouter plus tard dans les réglages).

Si un point de ce document te semble contradictoire, irréaliste ou mal pensé, dis-le dans le plan au lieu de l’appliquer sans rien dire.

Ensuite, avance par petites étapes. Fais un commit à chaque étape qui fonctionne. Après chaque étape importante, lance les vérifications de la section 12 et dis-moi ce que tu as corrigé.

## 2. Contraintes générales

- C’est une appli web statique : pas de serveur, pas de base de données, pas de compte ni de connexion.
- Aucun service payant, aucune pub, aucun traqueur, aucun outil de mesure d’audience.
- Le contenu vit dans le dépôt en Markdown et en JSON, et l’appli le lit au moment du build. Ajouter un dossier de chapitre suffit pour qu’il apparaisse, sans toucher au code.
- La progression (flashcards, quiz, réglages) est enregistrée dans le navigateur.
- L’interface est pensée pour le mobile d’abord, parce que je révise surtout sur mon téléphone. Elle doit quand même être agréable sur ordinateur.
- L’appli est installable (PWA) et marche entièrement hors connexion une fois chargée.
- Toute l’interface est en français.

## 3. Stack proposée

Voilà ce que j’avais en tête. Tu peux proposer mieux dans le plan, en expliquant pourquoi.

- Vite, React et TypeScript, avec React Router.
- Du CSS avec des variables (ou Tailwind si tu trouves ça plus simple). Pas de grosse bibliothèque de composants.
- remark et rehype pour le Markdown, avec remark-math et KaTeX pour les formules, et remark-directive pour les blocs spéciaux des fiches.
- Mermaid pour les schémas, chargé seulement quand un écran en a besoin.
- MiniSearch (ou Fuse.js) pour la recherche, avec un index construit au build.
- vite-plugin-pwa pour le hors-connexion.
- Zod pour valider les JSON.
- Vitest pour les tests et Playwright pour les captures d’écran.
- Les icônes Lucide.

## 4. Organisation du dépôt

```
inbox/                         photos et PDF à traiter
contenu/
  matieres.json                nom, couleur, icône et ordre de chaque matière
  <matiere>/
    <niveau>-<chapitre>/       niveau = premiere ou terminale
      meta.json
      cours.md
      fiche.md
      schemas.md
      flashcards.json
      quiz.json
sources/<matiere>/<niveau>-<chapitre>/   photos d'origine, compressées
app/                           le code de l'appli
scripts/                       vérification, compression des photos, etc.
docs/cahier-des-charges.md     ce document
CLAUDE.md
.claude/skills/ajouter-cours/SKILL.md
```

Les noms de dossiers sont en minuscules, sans accents, avec des tirets. Exemple : `histoire-geo/premiere-revolution-francaise`.

## 5. Formats des fichiers

Définis un schéma Zod pour chaque fichier JSON. Les exemples ci-dessous montrent la forme attendue.

### matieres.json

```json
[
  { "id": "histoire-geo", "nom": "Histoire-géographie", "couleur": "#C2410C", "icone": "globe", "ordre": 1 }
]
```

`icone` est un nom d’icône Lucide. Si une nouvelle matière apparaît, propose-moi un nom, une couleur et une icône avant de l’ajouter.

### meta.json

```json
{
  "matiere": "histoire-geo",
  "niveau": "premiere",
  "titre": "La Révolution française",
  "ordre": 3,
  "dateCours": "2026-11-17",
  "sources": ["sources/histoire-geo/premiere-revolution-francaise/p01.jpg"],
  "derniereMiseAJour": "2026-12-03"
}
```

Le nombre de passages à vérifier n’est pas stocké ici : il est calculé au build à partir de `cours.md`.

### cours.md

Le fichier commence par la liste des photos utilisées. Les parties sont en `##` et les sous-parties en `###`. Chaque titre a une ancre stable (dérivée du titre, sans accents), parce que le sommaire, les flashcards et le quiz renvoient vers ces ancres.

### fiche.md

- Une partie par titre `##`.
- Les éléments à connaître par cœur s’écrivent sous la forme `**Terme** : définition`. C’est ce qui permet le mode « cacher les définitions » (section 10).
- Le bloc hors cours, s’il existe, est à la fin et s’écrit :

```
:::hors-cours
Texte du complément.
:::
```

### schemas.md

Chaque schéma a un titre `##`, un bloc Mermaid, puis une ligne de légende facultative :

````
## Les étapes de la Révolution

```mermaid
timeline
  ...
```

Légende courte si besoin.
````

### flashcards.json

```json
[
  {
    "id": "k7f2qa",
    "type": "date",
    "recto": "Date de la prise de la Bastille",
    "verso": "14 juillet 1789",
    "section": "la-revolution-de-1789",
    "tags": ["dates-cles"]
  }
]
```

- `id` : six caractères aléatoires, unique dans tout le dépôt, jamais modifié une fois créé.
- `type` : `definition`, `date`, `formule`, `notion`, `personnage`, `oeuvre`, `vocabulaire` ou `autre`.
- `section` : l’ancre de la partie de `cours.md` d’où vient la carte.
- `recto` et `verso` acceptent le Markdown et le LaTeX (`$...$`).

### quiz.json

```json
[
  {
    "id": "q3m9xe",
    "question": "En quelle année a lieu la prise de la Bastille ?",
    "choix": ["1787", "1789", "1791", "1793"],
    "bonneReponse": 1,
    "explication": "La Bastille est prise le 14 juillet 1789.",
    "section": "la-revolution-de-1789"
  }
]
```

`bonneReponse` est l’indice (à partir de 0) dans `choix`.

## 6. Règles de transcription

C’est la partie la plus importante. Je préfère un cours incomplet à un cours faux.

- Recopie fidèlement, dans l’ordre des pages. Ne reformule pas et ne corrige pas le fond, même si tu penses que j’ai fait une erreur.
- Changé le 30 décembre 2026 : je ne veux pas une copie exacte de mes notes, mais un cours organisé de la manière la plus claire et précise possible. Le fond reste celui du cours (rien d’ajouté, rien de retiré, une erreur probable signalée à part) ; la forme est mise au propre (orthographe, abréviations, phrases complètes, titres, listes, tableaux).
- Un mot ou un passage illisible devient `[illisible]`. Si tu hésites entre deux lectures, écris `[incertain : lecture 1 / lecture 2]`.
- Changé le 30 décembre 2026 : les fautes d’orthographe sont corrigées directement, sans liste. Ce qui est illisible ou incompris, cherche-le (sur la photo, sur internet) et essaie de trouver avant de laisser un marqueur. En histoire, tu peux ajouter dans le cours des choses qui n’y sont pas, avec leurs sources. Pas besoin de dire dans l’appli que les fiches sont faites par Claude.
- Changé le 1er janvier 2027 : comme en histoire, tu peux ajouter des compléments sourcés dans les cours d’anglais et pour le contexte en français. L’analyse de Musset est présentée comme les autres analyses, en notes organisées.
- Changé aussi le 1er janvier 2027 : même chose en physique-chimie et en enseignement scientifique (ce que demande le programme, sources primaires).
- Garde la structure du cours : titres, numérotation (I, II, A, B…), encadrés « À retenir » ou « Définition ».
- Ce qui est rayé n’est pas recopié. Une annotation dans la marge est notée entre parenthèses : `(en marge : ...)`.
- Les formules sont en LaTeX : `$...$` dans le texte, `$$...$$` en bloc. Les tableaux sont en Markdown.
- Un schéma dessiné sur la photo est redessiné en Mermaid quand c’est possible, avec la mention « Schéma redessiné d’après la photo ». Sinon, décris-le en une ou deux phrases.
- Pour un PDF qui contient déjà du texte, extrais le texte au lieu de le lire comme une image.
- N’utilise jamais tes propres connaissances pour combler un trou.

## 7. Règles pour les fiches, flashcards, schémas et quiz

Tout vient du cours. Aucune date, aucun chiffre, aucune définition, aucun exemple qui n’y figure pas. Si un complément te semble utile, ou si tu penses que mon cours contient une erreur, tu le mets dans le bloc `:::hors-cours` à la fin de la fiche, jamais mélangé au reste.

Écris dans la langue du cours : les cours d’anglais restent en anglais.

La fiche tient sur un ou deux écrans de téléphone. Elle suit les parties du cours et garde ce qu’il faut savoir par cœur : définitions, dates, formules, notions, et les erreurs classiques si le cours en signale.

Les flashcards posent chacune une question précise. La réponse tient en deux lignes maximum. Compte entre 10 et 40 cartes par chapitre selon la densité du cours. Pas de doublons, et pas de carte dont la réponse se devine en lisant la question.

Les schémas vont de un à trois par chapitre. Choisis la forme qui va avec le contenu : carte mentale (`mindmap`), frise (`timeline`), organigramme (`flowchart`) ou cycle. Pas plus de 15 éléments par schéma et des étiquettes courtes, sinon c’est illisible sur téléphone.

Le quiz compte entre 5 et 15 questions. Les quatre propositions sont plausibles et une seule est juste. La place de la bonne réponse varie. L’explication fait une ou deux phrases et s’appuie sur le cours.

## 8. Interface : principes

L’appli s’appelle « Révisions ». Je la veux sobre et lisible, un peu comme une bonne appli de lecture : le contenu passe avant la décoration.

- La largeur de référence est 375 px. L’appli doit rester correcte de 360 à 430 px, et avoir une vraie mise en page ordinateur à partir de 1024 px.
- Les zones tactiles font au moins 44 × 44 px. Les boutons d’action principaux sont en bas de l’écran, à portée de pouce.
- On utilise la police du système, pour ne rien avoir à télécharger. Le texte courant fait 17 px sur mobile avec un interligne de 1,6. Sur ordinateur, les lignes de texte ne dépassent pas 70 caractères environ. La taille du texte se règle dans les réglages (trois crans).
- Le fond est neutre : presque blanc en clair, gris très foncé en sombre (pas noir pur). L’appli a une couleur d’accent, et chaque matière a sa couleur (définie dans `matieres.json`), qu’on retrouve sur sa tuile, sur le bandeau de ses chapitres et sur ses cartes.
- Les contrastes respectent le niveau WCAG AA dans les deux thèmes. Si la couleur d’une matière est trop sombre en mode sombre, ajuste-la automatiquement.
- Le thème suit celui du téléphone par défaut, avec un choix manuel dans les réglages.
- Les animations sont courtes (150 à 250 ms) et désactivées si le système demande de réduire les animations.
- Pas d’emojis dans l’interface. Les icônes viennent de Lucide.
- Chaque écran vide affiche un message qui explique pourquoi il est vide et quoi faire.

## 9. Navigation

Sur mobile, une barre d’onglets fixe en bas de l’écran propose quatre entrées : Accueil, Réviser, Rechercher et Progrès. L’onglet Réviser porte une pastille avec le nombre de cartes à revoir aujourd’hui. Les réglages s’ouvrent avec une icône d’engrenage en haut à droite de l’accueil et de l’écran Progrès. La barre disparaît pendant une session de flashcards ou un quiz.

Sur ordinateur (à partir de 1024 px), la barre du bas est remplacée par une colonne à gauche : les quatre entrées, puis la liste des matières avec leur pastille de couleur. Le contenu est centré dans l’espace restant.

Chaque écran a sa propre URL, pour que le bouton retour du navigateur et le geste retour du téléphone fonctionnent normalement :

- `/` : accueil
- `/m/:matiere` : page d’une matière
- `/m/:matiere/:chapitre/:onglet` : page d’un chapitre (`fiche`, `cours`, `schemas`, `cartes`, `quiz`)
- `/reviser`, `/rechercher`, `/progres`, `/reglages`
- `/session` : session de flashcards, avec la sélection en paramètres

Les pages intérieures ont un en-tête collant avec un bouton retour. Il se réduit quand on fait défiler.

## 10. Les écrans en détail

### Accueil

De haut en bas :

1. Un en-tête avec le titre « Révisions » et l’engrenage des réglages.
2. Le bloc « Aujourd’hui » : le nombre de cartes à revoir, une estimation du temps (compte 10 secondes par carte) et un grand bouton « Réviser maintenant ». S’il n’y a rien à revoir, le bloc affiche « Rien à revoir aujourd’hui » et propose une révision libre. Sous le bouton, en petit, le nombre de jours d’affilée où j’ai révisé.
3. Le bloc « Reprendre » : le dernier chapitre ouvert, avec l’onglet où j’étais. Un seul toucher pour y revenir.
4. Le compte à rebours : les deux prochaines dates entrées dans les réglages (« Contrôle d’histoire dans 4 jours »). Le bloc est masqué s’il n’y a aucune date.
5. Un sélecteur Première / Terminale / Tout, dont le choix est mémorisé.
6. La grille des matières : deux colonnes sur mobile, trois sur tablette, quatre sur ordinateur, dans l’ordre de `matieres.json`. Chaque tuile a un fond teinté de la couleur de la matière, l’icône, le nom, le nombre de chapitres, une barre de maîtrise (définie en section 11) et une pastille avec le nombre de cartes à revoir s’il y en a.
7. En bas, une ligne discrète « 5 passages à vérifier dans tes cours » s’il reste des `[illisible]` ou `[incertain]`. Elle ouvre la liste de ces passages, avec un lien vers chacun.

### Page matière

- Un en-tête avec un bandeau de la couleur de la matière, l’icône, le nom et le bouton retour.
- Une ligne de chiffres : nombre de chapitres, nombre de cartes, maîtrise en pourcentage, moyenne des derniers quiz.
- Deux boutons : « Réviser les cartes de la matière » et « Quiz de la matière » (dix questions tirées de tous les chapitres).
- La liste des chapitres, regroupés sous les intertitres « Première » et « Terminale », filtrés selon le sélecteur de l’accueil et triés par `ordre`. Chaque ligne affiche le titre, la date du cours, un petit anneau de progression, des icônes qui montrent ce qui existe (fiche, schémas, nombre de cartes, quiz) et un point orange s’il reste des passages à vérifier. Un toucher ouvre le chapitre sur l’onglet Fiche.

### Page chapitre

L’en-tête affiche le titre du chapitre (deux lignes au maximum), puis en dessous la matière et le niveau. Il contient le bouton retour et un menu « … » avec trois actions :

- voir les photos d’origine ;
- imprimer la fiche ;
- « Signaler une erreur » : ça copie dans le presse-papiers un message prêt à coller dans Claude Code, qui indique le fichier et la section concernés et laisse la place pour décrire la correction.

Sous l’en-tête, une rangée d’onglets collante : Fiche, Cours, Schémas, Cartes, Quiz. L’onglet actif est souligné de la couleur de la matière. Pas de glissement du doigt pour changer d’onglet, parce que ça gênerait le zoom sur les schémas.

Si un élément n’a pas encore été généré (pas de quiz, par exemple), l’onglet reste visible mais grisé, avec le message « Pas encore généré ». Comme ça, je vois ce qui manque.

### Onglet Fiche

- La fiche est affichée partie par partie, dans des blocs légèrement séparés.
- En haut, un interrupteur « Cacher les définitions ». Activé, il remplace le texte qui suit chaque `**Terme** :` par une barre grise « Toucher pour voir ». Un toucher révèle une définition, et un bouton « Tout révéler » les affiche toutes.
- Le bloc hors cours a un aspect bien distinct (bordure en pointillés, étiquette « Compléments et points à vérifier » depuis le 30 décembre 2026). Il ne doit jamais pouvoir être confondu avec le cours.
- La fiche s’imprime proprement : format A4, en noir et blanc, sans la navigation.

### Onglet Cours

- En haut, un sommaire repliable construit à partir des titres. Un toucher fait défiler jusqu’à la partie.
- Les marqueurs `[illisible]` et `[incertain : …]` sont surlignés en jaune, lisibles aussi en mode sombre. Un toucher affiche « Passage mal lu à la transcription » et un lien vers la photo.
- Les photos d’origine sont accessibles dans une visionneuse plein écran, avec zoom au pincement et passage d’une photo à l’autre en glissant.
- Quand j’arrive depuis une flashcard ou une question de quiz (« Voir dans le cours »), la page défile jusqu’à la bonne partie et la surligne une seconde ou deux.

### Onglet Schémas

- Chaque schéma a son titre, le dessin ajusté à la largeur de l’écran et sa légende.
- Un toucher l’ouvre en plein écran, avec zoom au pincement, déplacement au doigt, molette sur ordinateur et un bouton pour fermer.
- Le thème Mermaid suit le mode clair ou sombre (avec un nouveau rendu quand on change de thème) et reprend la couleur de la matière.
- Si un schéma ne s’affiche pas, une carte d’erreur claire le remplace, avec le code source pour que je puisse demander une correction. Jamais un espace vide.

### Onglet Cartes

- Un résumé du chapitre : nombre total de cartes, cartes à revoir aujourd’hui, nouvelles cartes, cartes maîtrisées, et une petite barre qui montre leur répartition dans les cinq boîtes.
- Trois boutons : « Réviser les cartes à revoir » (le bouton principal), « Réviser tout le chapitre » et « Seulement les cartes ratées ».
- En dessous, la liste de toutes les cartes : le recto est visible et le verso apparaît au toucher. Un filtre par type de carte.

### Onglet Quiz

- Un écran de départ avec le nombre de questions disponibles, un choix entre 5, 10 ou toutes, le meilleur score et le dernier score, et un bouton « Commencer ».
- Le quiz lui-même est décrit plus bas.

### Session de flashcards (plein écran)

- En haut : une croix pour quitter, une barre de progression et un compteur (« 7 / 20 »). Pas de confirmation pour quitter, puisque chaque réponse est enregistrée tout de suite.
- Au centre, la carte : grande, 600 px de large au maximum, avec un bandeau de la couleur de la matière, une étiquette pour le type de carte et le nom du chapitre en petit (utile quand les matières sont mélangées).
- On voit d’abord le recto. Un toucher sur la carte, ou le bouton « Afficher la réponse » en bas, la retourne avec une rotation 3D (un simple fondu si les animations réduites sont activées).
- Le verso montre la réponse et un lien « Voir dans le cours ». Ce lien ouvre la partie du cours dans un panneau qui monte du bas de l’écran, sans quitter la session.
- En bas, trois gros boutons de couleur : « Raté » (rouge), « Difficile » (orange) et « Su » (vert). Leur effet est décrit en section 11.
- Une fois la carte retournée, glisser vers la droite compte comme « Su » et vers la gauche comme « Raté ».
- Un bouton « Annuler » revient sur la dernière réponse.
- Raccourcis clavier sur ordinateur : Espace pour retourner la carte, 1, 2 et 3 pour Raté, Difficile et Su, Z pour annuler.
- L’ordre de passage : d’abord les cartes en retard (les plus anciennes en premier), ensuite les nouvelles cartes jusqu’à la limite quotidienne.
- L’écran de fin affiche le nombre de cartes sues, difficiles et ratées, ainsi que le temps passé. Il propose « Revoir les ratées maintenant » (une boucle rapide qui ne change pas leur boîte une deuxième fois) et « Retour ».

### Écran Réviser

- En haut, le bloc « Cartes du jour », avec une pastille par matière qui indique le nombre de cartes. Toucher une pastille lance la révision de cette matière seulement.
- « Révision libre » : je coche des matières ou des chapitres, je choisis entre cartes et quiz, je choisis le nombre, et je lance.
- « Quiz mélangé » : dix questions tirées au hasard dans tous les chapitres du niveau sélectionné.
- « À retravailler » : les trois à cinq chapitres où mes résultats sont les plus faibles (moyenne de quiz sous 60 % ou beaucoup de cartes ratées), avec un lien direct.

### Écran de quiz

- Une question par écran, une barre de progression, la question en haut et les quatre réponses en dessous : des boutons pleine largeur d’au moins 56 px de haut, marqués A, B, C et D.
- L’ordre des réponses est mélangé à chaque tentative.
- Après un toucher sur une réponse, le retour est immédiat : la réponse choisie devient rouge si elle est fausse, la bonne devient verte, et l’explication apparaît en dessous avec un lien « Voir dans le cours ». Un bouton « Suivante » passe à la question suivante.
- Pas de chronomètre.
- Raccourcis clavier sur ordinateur : 1 à 4 (ou A à D) pour répondre, Entrée pour passer à la suite.
- L’écran de fin affiche le score sur le total et en pourcentage, puis la liste des questions ratées avec la bonne réponse et l’explication. Trois boutons : « Refaire les erreurs », « Recommencer » et « Retour au chapitre ». Les scores sont enregistrés.

### Rechercher

- Le champ de recherche est actif dès l’ouverture, et les résultats s’affichent pendant la frappe. Tout marche hors connexion.
- La recherche porte sur les titres de chapitres, les cours, les fiches et les flashcards. Elle ignore les accents et les majuscules : « revolution » trouve « Révolution ».
- Les résultats sont regroupés en trois catégories : Chapitres, Passages du cours, Cartes. Chacun affiche la pastille de la matière, le titre et un extrait où le mot cherché est surligné. Un toucher ouvre le bon endroit et le surligne.
- Quand le champ est vide, on voit les cinq dernières recherches.

### Progrès

- En haut : les cartes revues cette semaine, la série de jours d’affilée et le nombre total de cartes maîtrisées.
- Un calendrier des douze dernières semaines, avec une case par jour dont la couleur dépend du nombre de cartes revues. Un toucher sur une case affiche le chiffre exact.
- Une ligne par matière : barre de maîtrise, cartes à revoir, moyenne des quiz. Un toucher ouvre la matière.
- La répartition de toutes les cartes dans les cinq boîtes.
- La liste « À retravailler ».

### Réglages

- Thème : Système, Clair ou Sombre.
- Taille du texte : trois crans, avec un aperçu.
- Nombre de nouvelles cartes par jour (20 par défaut), et un interrupteur pour mélanger les matières dans les cartes du jour.
- Dates à venir : ajouter, modifier ou supprimer une date (un nom et une date) pour le compte à rebours.
- Sauvegarde : « Exporter ma progression » télécharge un fichier JSON avec la date dans son nom. « Importer » ouvre un fichier, le valide, montre ce qui va être remplacé et demande confirmation.
- « Réinitialiser la progression », avec une fenêtre de confirmation qui précise que c’est définitif.
- En bas : la version de l’appli, la date de la dernière mise à jour du contenu, le nombre de chapitres et de cartes.

### Cas particuliers

- Sans aucun contenu, l’accueil explique en quelques phrases comment ajouter un cours : déposer les photos dans `inbox/`, puis lancer `/ajouter-cours` dans Claude Code.
- Hors connexion, un petit bandeau discret affiche « Hors ligne », et tout continue de marcher.
- Quand une nouvelle version est en ligne, un message propose « Nouvelle version disponible » avec un bouton « Recharger ».
- Si le stockage du navigateur est indisponible (navigation privée, par exemple), un message prévient que la progression ne sera pas enregistrée.

## 11. Répétition espacée et données locales

- J’utilise le système de Leitner à cinq boîtes. Une carte de la boîte 1 revient au bout d’un jour, de la boîte 2 au bout de 3 jours, de la boîte 3 au bout de 7 jours, de la boîte 4 au bout de 14 jours et de la boîte 5 au bout de 30 jours.
- Une nouvelle carte entre dans la boîte 1 après sa première révision.
- « Su » fait monter la carte d’une boîte (jusqu’à la 5). « Difficile » la laisse dans sa boîte et la fait revenir le lendemain. « Raté » la renvoie dans la boîte 1.
- Une carte est à revoir quand sa date de révision est aujourd’hui ou déjà passée. La journée change à 4 h du matin, pour qu’une révision tard le soir compte pour le jour même.
- Une carte est maîtrisée quand elle est dans la boîte 4 ou 5. La maîtrise d’un chapitre ou d’une matière est le pourcentage de ses cartes maîtrisées.
- Tout est enregistré dans un seul objet versionné (dans localStorage, ou IndexedDB si la taille l’exige) : progression de chaque carte (boîte, prochaine date, historique), scores de quiz, activité par jour, réglages. Prévois une fonction de migration pour quand le format change.
- Si l’identifiant d’une carte disparaît du contenu, sa progression reste enregistrée mais n’est plus affichée. On ne la supprime pas, au cas où la carte reviendrait.
- Tous les accès au stockage sont protégés par des try/catch.

## 12. Qualité et vérifications

- `npm run verifier` contrôle tout le dossier `contenu/` : validité des JSON avec Zod, fichiers manquants, identifiants uniques dans tout le dépôt, ancres de `section` qui existent bien dans `cours.md`, schémas Mermaid qui se lisent sans erreur. Il compte aussi les `[illisible]` et `[incertain]` (en avertissement, pas en erreur). Le build échoue si le vérificateur trouve une erreur, pour que du contenu cassé ne soit jamais mis en ligne.
- Des tests Vitest couvrent au moins la logique de Leitner (intervalles, changement de jour à 4 h), la lecture du contenu et la recherche sans accents.
- `npm run captures` lance Playwright et prend des captures de chaque écran principal à 375 px et à 1280 px, en clair et en sombre, dans un dossier `captures/` ignoré par git. Après chaque grosse étape, regarde-les toi-même pour repérer ce qui déborde, ce qui est illisible ou mal aligné, et corrige.
- Accessibilité : HTML sémantique, focus visible, libellés sur les boutons qui n’ont qu’une icône, contrastes AA. Vise un score d’accessibilité Lighthouse d’au moins 90.
- Performance : le premier chargement doit être rapide sur un téléphone. Mermaid et KaTeX ne se chargent que quand on en a besoin. Si le contenu grossit beaucoup, découpe-le par matière.

## 13. CLAUDE.md et skill /ajouter-cours

Crée un `CLAUDE.md` qui résume les conventions (arborescence, formats, règles de transcription et de génération, commandes npm, déploiement) en moins de 150 lignes, avec un renvoi vers `docs/cahier-des-charges.md` pour le détail.

Crée aussi un skill de projet dans `.claude/skills/ajouter-cours/SKILL.md`, que je lancerai avec `/ajouter-cours`. Il fait ceci :

1. Il regarde ce qu’il y a dans `inbox/`. Si c’est vide, il le dit et s’arrête.
2. Il regroupe les photos par chapitre, dans l’ordre du nom de fichier ou de la date de prise de vue.
3. Il détermine la matière, le niveau et le chapitre. En cas de doute, il me pose la question en donnant sa meilleure hypothèse, avant d’écrire quoi que ce soit. Si les photos complètent un chapitre qui existe déjà, il les ajoute à la suite au lieu de créer un nouveau chapitre.
4. Il transcrit en suivant la section 6.
5. Il crée ou met à jour la fiche, les schémas, les flashcards et le quiz en suivant la section 7. Pour une mise à jour, il garde les identifiants existants, modifie une carte seulement si son contenu a changé et ajoute les nouvelles. Il ne supprime une carte que si ce qu’elle contenait a disparu du cours, et il me le signale.
6. Il compresse les photos (1600 px de large au maximum, JPEG qualité 80 environ), les range dans `sources/` et vide `inbox/`.
7. Il met à jour `matieres.json` si une nouvelle matière apparaît, après m’avoir demandé.
8. Il lance `npm run verifier` et corrige les erreurs.
9. Il fait un commit avec un message du type « Cours : histoire-géo, La Révolution française (nouveau) » ou « (mis à jour) ».
10. Il me fait un récapitulatif : chapitres créés ou modifiés, nombre de cartes et de questions ajoutées, et la liste des passages `[illisible]` ou `[incertain]` avec leur emplacement.

## 14. Déploiement

Je veux ouvrir l’appli sur mon téléphone. J’ai déjà un compte Cloudflare. Prépare le déploiement sur Cloudflare, relié à ce dépôt, avec un build automatique à chaque push sur la branche principale. Explique-moi les étapes que je dois faire de mon côté.

Explique-moi aussi comment restreindre l’accès au site (avec Cloudflare Access, par exemple) si je ne veux pas que mes cours et mes photos soient visibles par n’importe qui qui a l’adresse, et si ça coûte quelque chose.

## 15. Ordre des étapes

1. Le plan et tes questions, puis ma validation.
2. Le squelette : arborescence, schémas Zod, `npm run verifier`, `CLAUDE.md`. S’il y a déjà des photos dans `inbox/`, sers-t’en pour tester la chaîne. Sinon, crée un chapitre de démonstration bien marqué comme tel, que je supprimerai.
3. La navigation, l’accueil, la page matière et la page chapitre avec les onglets Fiche et Cours.
4. Les schémas : rendu Mermaid, plein écran, zoom.
5. Les flashcards : logique de Leitner, session plein écran, onglet Cartes, écran Réviser.
6. Le quiz.
7. La recherche, l’écran Progrès, les réglages, l’export et l’import.
8. La PWA : hors-connexion et message de mise à jour.
9. Le skill `/ajouter-cours`, testé sur de vraies photos.
10. Le déploiement.

À chaque étape : commit, vérificateur, tests et captures.

## 16. Ce que je ne veux pas

- Du contenu inventé, même plausible.
- Du faux texte ou des faux chapitres, en dehors du chapitre de démonstration.
- Un compte, une connexion, de la pub ou un traqueur.
- Un écran vide sans explication.
- Un gros framework d’interface qui alourdit l’appli.
