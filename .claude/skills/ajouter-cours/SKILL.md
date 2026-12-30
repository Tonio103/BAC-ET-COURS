---
name: ajouter-cours
description: Traite les photos et PDF de cours déposés dans inbox/ (regroupement par chapitre, transcription mise au propre, fiche, schémas, flashcards, quiz, vérification, commit, récapitulatif ; les photos ne sont jamais gardées), ainsi que la liste des textes et des œuvres de français pour l'espace Bac. À lancer quand l'utilisateur tape /ajouter-cours ou demande d'ajouter ses photos de cours ou son récapitulatif de français.
---

# /ajouter-cours

Transforme le contenu de `inbox/` en chapitres de l'appli. Formats : `CLAUDE.md`. Détail : `docs/cahier-des-charges.md`, sections 5 à 7 et 13.

Règle d'or : un cours incomplet vaut mieux qu'un cours faux. Rien ne vient de tes connaissances : aucune date, aucun chiffre, aucune définition, aucun exemple absent du cours.

## 1. Regarder inbox/

- `npm run photos -- lister` donne les fichiers dans l'ordre des noms, avec leur date de prise de vue.
- Si `inbox/` est vide : dire « inbox/ est vide : dépose tes photos ou PDF dedans, puis relance /ajouter-cours. » et s'arrêter.
- Un format non pris en charge : le signaler et le laisser dans `inbox/`.
- `npm run photos -- apercu` fait une copie JPEG de chaque image hors du dépôt (HEIC compris), à ouvrir avec Read.
- Un PDF s'ouvre directement avec Read. S'il contient du texte, partir de ce texte plutôt que de l'image.

## 2. Regrouper par chapitre, sans rien écrire encore

- Ordre des pages : celui des noms de fichier, puis la date de prise de vue si les noms ne suivent pas l'ordre.
- Si la numérotation du cours (I, A, 1…) ou la suite du texte contredit cet ordre, suivre le cours et le signaler.
- Page photographiée deux fois : garder la plus nette ; l'autre reste dans `inbox/` et on le signale.
- Matière : un `id` de `contenu/matieres.json`.
- Niveau : `premiere` pour l'année 2026-2027, `terminale` pour 2027-2028, sauf indication contraire.
- Programme officiel (`programmes/<matiere>.md`, s'il existe) : seulement pour reconnaître la matière et le chapitre.
- Chapitre existant : le chercher d'abord dans `contenu/<matiere>/`. Si les photos le complètent, c'est une mise à jour, pas un nouveau chapitre.
- Chapitre existant qui n'est pas un cours (`origine` : `fiche-claude` ou `sources`) : demander à l'utilisateur si les photos le remplacent. Si oui, il devient un cours ordinaire (sans `origine` ni `references`, avec ses photos) : `cours.md` transcrit des photos, puis fiche, cartes, quiz et schémas refaits d'après lui, en gardant l'`id` des cartes et des questions qui restent justes.
- Le récapitulatif de français (liste des textes et des œuvres étudiés dans l'année, pour l'oral) n'est pas un chapitre : il remplit l'espace Bac (section 9).
- Au moindre doute (matière, niveau, chapitre, suite d'un chapitre ou non, ordre des pages) : poser la question avec ta meilleure hypothèse, avant d'écrire quoi que ce soit.
- Nouvelle matière : proposer un nom, une couleur `#RRGGBB` distincte des autres et une icône Lucide qui existe (fichier dans `node_modules/lucide-react/dist/esm/icons/`). Attendre l'accord avant de l'ajouter à `contenu/matieres.json`.

## 3. Les photos ne sont pas gardées

Le dépôt est public : les photos servent seulement à transcrire. Elles ne vont ni dans `sources/` (ignoré par git) ni dans un commit, et sont retirées d'`inbox/` à la fin (étape 7). Ne pas utiliser `npm run photos -- ranger`.

Dossier d'un nouveau chapitre : `<niveau>-<chapitre>`, en minuscules, sans accents, avec des tirets, en trois à cinq mots (`premiere-revolution-francaise`).

## 4. Transcrire puis mettre au propre : cours.md (cahier des charges, section 6)

Deux temps : d'abord une transcription exacte (brouillon de travail, hors du dépôt), relue sur les photos ; puis la mise au propre, qui devient `cours.md`. L'utilisateur veut un cours organisé de la manière la plus claire et précise possible, pas une copie de ses notes (30 décembre 2026).

- Le fond ne change pas : chaque information du cours est gardée, rien n'est ajouté (aucune date, aucun chiffre, aucune définition, aucun exemple, aucune explication). Une erreur probable de fond reste telle quelle et va dans le bloc `:::hors-cours` de la fiche.
- La forme est mise au propre :
  - orthographe, accords, ponctuation et syntaxe corrigés ; un mot manifestement faux dont le sens est sûr est remplacé (« le diode » pour « le diiode ») ;
  - abréviations et symboles développés (« P » pour Perdican, « mᵗ » pour « ment », « ⇒ » pour « donc ») ;
  - notes télégraphiques rédigées en phrases complètes, sans idée nouvelle ;
  - titres clairs avec la numérotation du cours, listes, tableaux, encadrés ; une note en marge est intégrée à sa place, en remarque si besoin ;
  - l'ordre du cours est gardé ; regrouper seulement ce que le cours répète ou disperse.
- Les citations et les textes imprimés (extrait d'œuvre, document distribué) sont recopiés à l'identique, sans rien corriger.
- Les fautes des notes manuscrites sont corrigées directement, sans liste de fautes dans la fiche (demande du 30 décembre 2026).
- Marqueurs, seulement en dernier recours : d'abord agrandir la photo, chercher la citation ou le terme (texte de l'œuvre, source fiable en ligne) et trancher si une lecture est sûre.
  - un mot ou un passage illisible devient `[illisible]` ;
  - entre deux lectures possibles : `[incertain : lecture 1 / lecture 2]` ;
  - ce qui est rayé n'est pas recopié ;
  - une annotation en marge : `(en marge : …)`.
- Structure : parties en `##`, sous-parties en `###`, jamais de `#`. Garder la numérotation du cours. Encadrés : `:::a-retenir`, `:::definition[Terme]`, `:::exemple`, `:::methode`, `:::remarque`, `:::encadre[Titre]`.
- Une méthode que le cours présente comme telle va dans `:::methode`, avec son titre s'il est écrit (`:::methode[Titre]`) : l'espace Bac rassemble ces encadrés.
- Formules en LaTeX (`$…$`, `$$…$$`), tableaux en Markdown.
- Schéma dessiné sur la page : le redessiner en Mermaid si c'est possible, suivi de « Schéma redessiné d'après la photo ». Sinon, le décrire en une ou deux phrases.
- Repères de page : avant le texte de chaque page, `<!-- page 2 -->`. Pas de liste ni de repère de photo (`<!-- photos : … -->`, `<!-- photo : … -->`) : il n'y a pas de photo dans le dépôt.
- Aucun nom de personne (élève, professeur) ni d'établissement : ne pas les recopier.
- Mise à jour d'un chapitre : ajouter les nouvelles pages à leur place dans le cours, en général à la suite. Ne pas toucher au reste.
- Relecture : reprendre chaque photo et la comparer, ligne à ligne, à la transcription exacte, pour repérer les oublis et les erreurs de lecture ; puis vérifier que la mise au propre garde chaque information de la transcription, et rien de plus.
- Stabilo, après la relecture : entourer de `==…==` les mots importants (notions, termes définis, procédés, noms, dates, formules clés), peu par paragraphe, jamais dans un titre ni autour d'un marqueur. Ne rien changer d'autre : le texte sans les `==` doit rester identique à la mise au propre.

## 5. Fiche, schémas, flashcards, quiz, mini-contrôle (section 7)

Tout vient du cours, dans la langue du cours.

- `fiche.md` :
  - un ou deux écrans de téléphone, une partie `##` par partie du cours ;
  - à savoir par cœur : `**Terme** : définition` (définitions, dates, formules, notions, erreurs classiques si le cours en signale) ;
  - un complément ou une erreur probable du cours : seulement dans `:::hors-cours … :::`, à la fin. On y cite la référence du programme quand il sert ;
  - stabilo : quelques `==mots clés==` dans les définitions et les listes, comme dans le cours ; jamais sur le terme en gras (il doit rester `**Terme** :` pour se cacher en révision) ni dans `:::hors-cours`.
- `schemas.md` :
  - un à trois schémas : `mindmap`, `timeline` ou `flowchart` (un cycle : `flowchart` qui boucle) ;
  - 15 éléments au plus, étiquettes courtes, orientation verticale (`flowchart TD`, `timeline TD`).
- `flashcards.json` :
  - 10 à 40 cartes selon la densité du cours, chacune avec une question précise ;
  - réponse en deux lignes au plus ; pas de doublon ni de réponse qui se devine à la lecture de la question ;
  - `section` = ancre d'une partie de `cours.md` ;
  - en maths, chaque formule à connaître du cours a sa carte de type `formule` (recto : ce qu'elle donne, verso : la formule) : l'espace Bac en fait le formulaire.
- `quiz.json` :
  - 5 à 15 questions ; quatre propositions plausibles, une seule juste ;
  - `bonneReponse` répartie entre 0 et 3 ;
  - explication d'une ou deux phrases, tirée du cours.
- `controle.json` (questions rédigées des mini-contrôles, que l'appli mêle aux QCM du quiz et note sur 20) :
  - 4 à 12 questions selon la densité du cours, de types variés : `restitution` (une définition, une liste, une formule du cours), `explication` (dire pourquoi ou comment, avec les mots du cours), `application` (refaire un exemple ou un exercice du cours), `analyse` (commenter une citation du cours) ;
  - `consigne` précise, qui dit ce qu'on attend (« Cite… », « Explique… ») ; `attendus` : 1 à 5 éléments de réponse, un point chacun, courts et vérifiables, que l'élève cochera en comparant sa réponse ; `corrige` : la réponse rédigée, en Markdown (formules `$…$` permises), qui contient tous les attendus ; `section` : ancre de la partie de `cours.md` où se trouve la réponse ;
  - tout vient du cours, comme le quiz : une application reprend les données d'un exemple ou d'un exercice du cours, jamais un chiffre inventé ; une analyse porte sur une citation qui est dans le cours ; rien ne s'appuie sur un passage `[illisible]` ou `[incertain : …]`, ni sur le bloc `:::hors-cours` ;
  - pas de question qui répète une carte ou un QCM mot pour mot : on demande de rédiger, de relier ou d'expliquer ;
  - si le cours est trop court pour quatre questions honnêtes, pas de `controle.json` (le mini-contrôle n'aura que des QCM), et on le dit dans le récapitulatif.
- Identifiants : `npm run id -- <nombre>`, jamais à la main.
- Mise à jour d'un chapitre :
  - garder les identifiants existants (la progression y est attachée) ;
  - modifier une carte ou une question seulement si son contenu a changé, et ajouter les nouvelles ;
  - supprimer seulement si ce qu'elle contenait a disparu du cours, et le signaler ;
  - un titre modifié change son ancre : mettre à jour les `section`.

## 6. meta.json et vérification

- `meta.json` :
  - `matiere`, `niveau` ;
  - `titre` : le titre tel qu'il est écrit, sans « Chapitre 3 : » ;
  - `ordre` : numéro du chapitre dans le cours s'il est écrit, sinon à la suite des chapitres de la matière ;
  - `sources` : `[]` ;
  - `derniereMiseAJour` : la date du jour (`date +%F`) ;
  - `dateCours` : la date écrite en tête du cours. À défaut, la date de prise de vue de la première photo, puis la date du jour ; le dire dans le récapitulatif.
- `npm run verifier` : corriger toutes les erreurs, jamais en inventant (un passage illisible reste `[illisible]`).
- Lire les avertissements, en particulier les schémas trop larges.
- Puis `npm run typecheck` et `npm test`, qui doivent passer avant tout commit.

## 7. Commit, puis vider inbox/

- Un commit par chapitre, avec `contenu/` (et `contenu/matieres.json` si une matière a été ajoutée), jamais de photo : vérifier avec `git status` qu'aucune image n'est ajoutée. Message : « Cours : histoire-géo, La Révolution française (nouveau) » ou « (mis à jour) ».
- Jamais de push sur la branche principale sans l'accord explicite de l'utilisateur.
- Ensuite seulement : `npm run photos -- vider <fichiers transcrits>`. Les autres restent dans `inbox/`, et on dit pourquoi.

## 8. Récapitulatif, court, en français

- Chapitres créés ou mis à jour (matière, titre).
- Cartes, questions du quiz et du mini-contrôle ajoutées, modifiées, supprimées (avec la raison).
- Passages à vérifier : chaque `[illisible]` et `[incertain : …]` avec son fichier, sa ligne, sa partie et sa page (le vérificateur les liste).
- Ce qui reste à confirmer : ordre des pages changé, doublons, `dateCours` qui n'est pas écrite dans le cours, fichiers laissés dans `inbox/`.

## 9. Espace Bac : récapitulatif de français, maths

Formats : `CLAUDE.md`, « contenu/bac/ ». Rien n'est inventé : ni texte, ni œuvre, ni modalité d'épreuve (durée, barème, date, nombre de textes). Les dates d'épreuve, l'élève les ajoute dans Réglages.

### Récapitulatif de français : `contenu/bac/francais.json`

- Il porte souvent des noms (élève, professeur, établissement) : ne pas les recopier. Sa photo n'est pas gardée : `sources` vaut `[]`.
- `matiere` : l'`id` du français dans `contenu/matieres.json` (une nouvelle matière : section 2).
- `textes`, dans l'ordre du document, un objet par texte :
  - `numero` : celui du document ; s'il n'y en a pas, l'ordre du document, et le dire ;
  - `titre`, `auteur`, `oeuvre`, `objetEtude`, `parcours` : recopiés tels qu'ils sont écrits, un titre d'œuvre en italique (`*Titre*`), avec les marqueurs d'un cours (`[illisible]`, `[incertain : … / …]`). Un champ absent du document reste absent, jamais complété de mémoire ;
  - `chapitre` (`<matiere>/<dossier>`) et `section` (ancre de `cours.md` où le texte est expliqué) : seulement quand l'explication est dans un cours transcrit. Sinon, les ajouter quand ce cours arrive.
- `oeuvres`, dans l'ordre du document : `titre`, `auteur`, `objetEtude`, `parcours`, `nature` (ce que le document en dit, s'il le dit), `chapitre`, et `resume` :
  - l'ancre d'une partie `##` de la fiche du chapitre, si le cours résume l'œuvre ;
  - sinon, `hors-cours` : tout le bloc `:::hors-cours` de la fiche s'affiche comme résumé, sous le titre « Hors cours, à vérifier ». Seulement si ce bloc ne contient rien d'autre, et un résumé court de ce qui est sûr : ni citation, ni date ou chiffre douteux. Au moindre doute, pas de `resume` : l'appli dit qu'il n'y a pas de résumé dans les cours.
- Identifiants : `npm run id -- <nombre>`, un par texte et par œuvre. Jamais changés ensuite : l'état de chaque texte (à travailler, en cours, maîtrisé) y est attaché.
- Mise à jour : garder les identifiants, modifier ou ajouter ; supprimer seulement ce qui a disparu du document, et le signaler.
- Les méthodes viennent seules des encadrés `:::methode` des cours de la matière.

### Maths : `contenu/bac/maths.json`

- Avec le premier chapitre de maths : `{ "matiere": "<id>" }`. Sans autre champ, l'espace Bac prend tous les chapitres de première de la matière.
- `chapitres` (clés `<matiere>/<dossier>`, dans l'ordre voulu) : seulement si l'utilisateur veut choisir.
- Formulaire (cartes de type `formule`) et méthodes (encadrés `:::methode`) : rien d'autre à écrire.

### Vérifier, committer, résumer

- `npm run verifier` contrôle les clés de chapitre, les ancres et les identifiants ; puis `npm run typecheck` et `npm test`.
- Commit : « Bac : récapitulatif de français (nouveau) » ou « (mis à jour) ». `maths.json` part avec le premier chapitre de maths.
- Dans le récapitulatif de fin (section 8) : textes et œuvres ajoutés, textes sans explication dans les cours, œuvres sans résumé, résumés écrits hors cours.
