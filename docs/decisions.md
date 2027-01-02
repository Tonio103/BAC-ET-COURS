# Décisions prises en cours de route

Ce fichier garde les choix qui complètent `docs/cahier-des-charges.md`, avec leur raison. Les numéros de section renvoient au cahier des charges.

## Stack (section 3)

- Celle du cahier des charges, aux versions courantes de décembre 2026 : Vite 8, React 19, React Router 8, TypeScript 7, Zod 4, MiniSearch 7, Mermaid 12, KaTeX 0.19, Vitest 5, Playwright 1.63, icônes lucide-react.
- CSS à variables plutôt que Tailwind : peu d’écrans, un thème à deux modes et des couleurs de matière calculées ; des variables suffisent, sans étape de build de plus.
- Node 22.22 au minimum (exigé par React Router 8).

## Contenu compilé au build

- Le Markdown est converti en HTML au build (remark, rehype, KaTeX). L’appli ne télécharge ni remark ni KaTeX, seulement la feuille de style KaTeX quand un chapitre a des formules.
- Un module par chapitre (`virtual:contenu/chapitre/<clé>`), chargé à l’ouverture du chapitre. L’index (`virtual:contenu`) ne contient que ce qu’il faut pour l’accueil, la page matière et le calcul des cartes à revoir.
- Les icônes des matières sont importées une par une : seules celles de `matieres.json` sont dans l’appli.

## Ancres et identifiants (section 5)

- L’ancre d’un titre ignore la numérotation (« II. A. », « 1.2 », « Partie 1 : ») : renuméroter un cours ne casse pas les liens. Une année en tête (« 1789 : … ») n’est pas prise pour une numérotation. Les doublons reçoivent « -2 », « -3 ».
- Les identifiants de cartes et de questions forment un seul ensemble, unique dans tout le dépôt, et sont produits par `npm run id` (au moins une lettre, jamais à la main).

## Photos dans cours.md (sections 5 et 10)

- La liste des photos en tête de `cours.md` s’écrit `<!-- photos : p01.jpg, p02.jpg -->`, invisible à l’affichage.
- Un repère `<!-- photo : p02.jpg -->` avant le texte de chaque page permet de relier chaque passage `[illisible]` à la bonne photo.
- `meta.json` (`sources`) et la liste en tête doivent concorder : le vérificateur le contrôle.

## Vérificateur (section 12)

Erreurs (le build s’arrête) : JSON invalide, fichier `meta.json` ou `cours.md` manquant, identifiant en double, `section` qui n’est pas une ancre de `cours.md`, schéma Mermaid illisible, formule LaTeX illisible, photo introuvable ou au format HEIC, icône Lucide inconnue, nom de dossier invalide, matière inconnue, bloc `:::hors-cours` ailleurs que dans la fiche.

Avertissements : passages `[illisible]` / `[incertain]` (un par passage, avec sa ligne), nombres hors des repères de la section 7 (10 à 40 cartes, 5 à 15 questions, 3 schémas au plus, 15 éléments par schéma), réponse de carte de plus de 120 caractères (deux lignes de téléphone environ), recto en double, bonne réponse toujours à la même place, photos non déclarées.

## Répétition espacée (section 11)

- Jour de révision : date locale de l’instant moins 4 heures.
- Première révision d’une carte nouvelle : elle entre dans la boîte 1 et revient le lendemain, quelle que soit la réponse.
- Carte à revoir : « Su » la monte d’une boîte (5 au plus) et la fait revenir après l’intervalle de sa nouvelle boîte (1, 3, 7, 14 ou 30 jours) ; « Difficile » la laisse dans sa boîte et la fait revenir le lendemain ; « Raté » la renvoie en boîte 1, pour le lendemain.
- Carte revue en avance (révision libre) : « Raté » la renvoie en boîte 1 pour le lendemain, « Difficile » la fait revenir le lendemain, « Su » ne change rien (sinon on monterait les boîtes sans attendre).
- « Revoir les ratées maintenant » ne change pas les boîtes une seconde fois.
- Série de jours : un jour compte si au moins une carte ou une question de quiz a été faite.
- « À retravailler » : chapitres dont la moyenne des quiz est sous 60 %, ou dont au moins 30 % des cartes déjà vues ont « Raté » comme dernière réponse ; les trois à cinq plus faibles.

## Écrans (sections 9 et 10)

- Cartes du jour : les cartes à revoir (date atteinte, section 11) puis les nouvelles cartes jusqu’à la limite quotidienne. La pastille de l’onglet Réviser et celles des tuiles comptent les cartes du jour ; sinon, au début, elles resteraient à zéro alors qu’il y a des cartes à apprendre. Le bloc « Aujourd’hui » donne les deux nombres séparément.
- Le choix Première / Terminale / Tout de l’accueil filtre aussi les cartes du jour.
- Changer d’onglet dans un chapitre ne crée pas d’étape dans l’historique : le bouton retour ramène à la matière.
- La visionneuse de photos et le panneau d’un passage à vérifier s’ouvrent avec un paramètre d’adresse : le geste retour du téléphone les ferme.
- Affichage : espace insécable avant « : ; ! ? » et à l’intérieur des guillemets, seulement là où le cours a déjà une espace. Le texte ne change pas ; on évite un « : » seul en début de ligne.
- Une formule centrée trop large défile de côté et peut recevoir le focus clavier.

## Session de flashcards et écran Réviser (section 10, étape 5)

- Adresse `/session?mode=…`, avec `chapitre`, `chapitres` (liste) ou `matiere` ; sans eux, tous les chapitres du niveau choisi. Quatre modes :
  - `jour` : les cartes à revoir (les plus anciennes d’abord), puis les nouvelles jusqu’à la limite quotidienne ;
  - `tout` : toutes les cartes, dans l’ordre du cours ;
  - `ratees` : celles dont la dernière réponse est « Raté » ;
  - `libre` (révision libre) : à revoir, jamais vues, puis les autres des boîtes basses aux hautes, jusqu’au nombre choisi.
- Cartes du jour d’une matière : sa part des cartes du jour du niveau. La limite de nouvelles cartes est partagée entre les matières ; sans ce calcul, la session d’une matière pourrait contenir plus de cartes que sa pastille n’en annonce. Un chapitre ouvert, lui, prend ses propres nouvelles cartes dans ce qui reste de la limite.
- La liste des cartes est fixée au début : une carte répondue ne disparaît pas de la session en cours.
- « Annuler » rend à la carte son état d’avant et retire la réponse de l’activité du jour, sans écraser ce qui a pu être fait ailleurs entre-temps.
- Glissement : seulement une fois la carte retournée, à partir de 90 px ; un geste surtout vertical reste un défilement.
- Raccourcis clavier ignorés avec Ctrl, Alt ou Cmd, en touche maintenue, et quand le panneau du cours est ouvert.
- « Voir dans le cours » : le panneau montre la partie du cours de la carte. Les schémas y sont remplacés par une mention, pour ne pas charger Mermaid pendant une session. Le panneau s’ouvre avec un paramètre d’adresse (le geste retour le ferme).
- Session vide : l’écran dit pourquoi (prochaine date de révision, limite du jour atteinte, ou nouvelles cartes du jour prises dans d’autres matières) et propose de continuer : tout le chapitre, ou une révision libre de la matière.
- Écran Réviser : les choix de la révision libre ne montrent que les chapitres du niveau qui ont des cartes (ou des questions, pour un quiz). Nombre : 10, 20, 40 ou toutes les cartes ; 5, 10, 20 ou toutes les questions. Le quiz s’ouvre sur `/quiz`, écrit à l’étape 6.
- « À retravailler » mène à l’onglet Cartes si des cartes sont souvent ratées, sinon à la fiche.

## Quiz (section 10, étape 6)

- Adresse `/quiz`, avec `chapitre`, `chapitres` (révision libre), `matiere` ou `mode=melange`, et `nombre`. Les questions sont tirées au hasard à chaque tentative, et l’ordre des réponses est mélangé à chaque fois.
- Nombre de questions :
  - chapitre : 5, 10 ou toutes ; seuls les nombres plus petits que le total sont proposés ;
  - matière et quiz mélangé : dix, ou toutes s’il y en a moins ;
  - révision libre : le nombre choisi.
- Score enregistré à la fin d’une tentative, sous la clé du chapitre, `matiere:<id>`, `melange`, ou `libre` (plusieurs chapitres). On en garde cent par quiz.
- Meilleur score : le pourcentage le plus haut ; à égalité, celui qui porte sur le plus de questions.
- Chaque question répondue compte tout de suite dans l’activité du jour (série de jours, écran Progrès), même si on quitte avant la fin.
- « Refaire les erreurs » n’enregistre ni score ni activité : ces réponses ont déjà été comptées.
- « Voir dans le cours » ouvre la partie du cours dans un panneau, sans quitter le quiz ; à la fermeture, le focus revient sur le bouton.
- Clavier : 1 à 4 ou A à D, puis Entrée. Entrée passe aussi à la suite quand le focus est resté sur la réponse choisie.

## Recherche (section 10, étape 7)

- L’index est construit au build : titres des chapitres, passages du cours (un par partie ou sous-partie), passages des fiches (sans le bloc hors cours), cartes (recto et verso). Il n’est téléchargé qu’à l’ouverture de l’écran Rechercher (MiniSearch).
- Les accents, les majuscules et les ligatures (œ, æ) ne comptent pas. Les mots d’une lettre et les mots très courants sont ignorés : au, aux, ce, ces, dans, de, des, du, en, et, il, la, le, les, ne, ou, par, qu, que, qui, sa, se, ses, sur, un, une (et en anglais : an, and, in, is, of, on, the, to).
- Les formules sont indexées en texte simple (fraction écrite « (a) / (b) », lettres grecques en symboles). Le code des schémas Mermaid n’est pas indexé.
- Tous les mots tapés doivent se trouver dans le résultat. Le dernier mot peut être incomplet (la recherche se fait pendant la frappe). Une faute de frappe est tolérée à partir de 6 lettres, deux à partir de 9. Un mot du titre compte double.
- Résultats en trois groupes : chapitres (5 affichés), passages des cours et des fiches (8), cartes (8), avec « Afficher les autres ». Chaque résultat montre un extrait d’environ 160 caractères autour du premier mot trouvé.
- En ouvrant un résultat, la partie du cours ou de la fiche s’affiche avec les mots surlignés ; une carte s’ouvre dépliée dans l’onglet Cartes.
- Les cinq dernières recherches sont gardées dans la progression, avec un bouton pour les effacer.

## Progrès (section 10, étape 7)

- « Cette semaine » : du lundi à aujourd’hui.
- Les chiffres du haut et le calendrier portent sur tous les niveaux : l’activité de chaque jour n’est pas enregistrée par niveau. Le choix Première, Terminale ou Tout s’applique à la partie « Cartes et quiz » en dessous.
- Calendrier : une colonne par semaine, du lundi au dimanche, sans les jours à venir. Une seule teinte, de la plus claire à la plus foncée (l’inverse en thème sombre), en quatre niveaux : 1 à 9 cartes, 10 à 24, 25 à 49, 50 et plus. Ces seuils sont un choix de ma part, pas une règle du cahier des charges. Un toucher, le survol ou les flèches du clavier donnent le chiffre exact du jour.
- Répartition des cartes : mêmes couleurs de boîtes que l’onglet Cartes (boîte 1 en rouge, boîte 5 en vert), et le nombre au bout de chaque barre.
- Moyenne des quiz d’une matière : celle des cinq derniers quiz faits sur ses chapitres ou sur la matière entière.

## Réglages et sauvegarde (section 10, étape 7)

- Thème et taille du texte s’appliquent tout de suite, sans bouton « Enregistrer ».
- Nouvelles cartes par jour : de 0 à 100, par pas de 5 avec les boutons, ou au chiffre près dans le champ.
- Dates : un toucher sur une date ouvre sa modification, avec le bouton de suppression. Une date passée reste dans la liste (marquée « passée ») jusqu’à ce qu’on la supprime. Les dates de `contenu/dates.json` sont affichées à part et ne se modifient pas dans l’appli.
- Export : fichier `revisions-progression-AAAA-MM-JJ.json`, qui contient la progression telle qu’elle est enregistrée, avec une marque de format, la date d’export et la version de l’appli.
- Import :
  - accepte un fichier exporté ou une copie brute du stockage ; refuse tout autre JSON, un fichier de plus de 5 Mo et une sauvegarde d’une version plus récente de l’appli ;
  - les entrées abîmées sont écartées par la migration plutôt que de refuser tout le fichier ;
  - avant de remplacer, un tableau compare ce qui est enregistré et ce que contient le fichier (cartes révisées, quiz, jours de révision, dates). Les réglages sont remplacés aussi.
- Réinitialisation : efface les cartes, les scores de quiz, l’activité, le dernier chapitre ouvert et les recherches. Elle garde les réglages et les dates, qui ne sont pas de la progression. La fenêtre de confirmation dit que c’est définitif et propose d’exporter d’abord.

## Schémas (section 10)

- Mermaid n’est téléchargé qu’au premier schéma affiché. Les dessins se font un par un et restent en mémoire. La mise en page ELK n’est jamais chargée.
- Lisibilité sur téléphone : texte à 15 px et réglages plus serrés que ceux de Mermaid. Dans la page, le dessin s’ajuste à la largeur sans descendre sous 0,72 fois sa taille naturelle (texte d’environ 11 px). Au-delà, son cadre défile de côté, avec une indication. Le bouton « Agrandir » ouvre le plein écran : zoom au pincement, à la molette, aux boutons et au clavier.
- Le dessin prend aussi la marge intérieure de sa carte, ce qui suffit souvent pour qu’il tienne sans défiler.
- Orientation verticale : `flowchart TD` et `timeline TD`. Le vérificateur prévient pour un organigramme de gauche à droite de plus de 3 éléments et pour une frise horizontale de plus de 4. La frise verticale de Mermaid a une largeur fixe d’environ 600 px : sur téléphone, elle défile un peu.
- Couleurs : thème « base » de Mermaid avec les couleurs de la matière. Ce thème assombrit les couleurs de section des cartes mentales et des frises ; on les impose donc par CSS.
- Animations réduites : aucune transition, plutôt qu’une durée très courte. Mermaid mesure ses textes juste après avoir posé ses styles ; avec une transition, même brève, il lisait les anciennes valeurs et les schémas sortaient déformés.
- Un schéma qui ne s’affiche pas laisse une carte d’erreur avec son code et un bouton « Copier le code », jamais un espace vide.
- Si le module de dessin ne se télécharge pas (hors connexion), la carte le dit et propose « Réessayer » : le schéma n’est pas en cause. Les modules utiles à nos schémas sont gardés hors connexion dès la première visite (voir plus bas).

## Photos et skill /ajouter-cours (section 13)

- Le skill est écrit dès maintenant (`.claude/skills/ajouter-cours/SKILL.md`) pour que les premières photos puissent être traitées ; son essai sur de vraies photos reste l’étape 9.
- `npm run photos` (sharp) fait la partie mécanique : liste de `inbox/` avec la date de prise de vue, copies à regarder, compression et rangement, suppression des fichiers traités.
  - Les photos sont redressées, réduites à 1600 px de large et enregistrées en JPEG qualité 80.
  - Elles ne gardent aucune métadonnée, donc aucune position GPS : elles finissent sur un site.
- HEIC (photos d’iPhone) : sharp ne lit pas ce format ; `heic-decode` (libheif compilé en WebAssembly) le décode, sur Windows comme sur Linux.
- Un PDF est rangé tel quel (`p03.pdf`) ; la visionneuse propose de l’ouvrir.
- Les photos sont rangées avant la transcription, pour que les repères `<!-- photo : … -->` aient leur nom définitif. `inbox/` n’est vidé qu’après le commit.
- Changement du 14 décembre 2026 : l’utilisateur veut rendre le dépôt GitHub public, et ne veut pas que ses photos y soient (« Je veux pas les photos »). Les photos de cours ne sont donc plus gardées : elles servent à transcrire, puis sont retirées d’`inbox/`. `sources/` est ignoré par git, sauf les photos factices de la démo ; `sources` vaut `[]` dans `meta.json` et dans `contenu/bac/francais.json`. `cours.md` marque chaque page par `<!-- page 2 -->`, sans liste ni repère de photo. Le vérificateur n’attend plus de liste de photos d’un cours qui n’en déclare pas. La visionneuse de photos ne sert plus qu’à la démo, ce qui s’écarte du cahier des charges (sections 5 et 13).
- Le dépôt n’a pas pu être rendu public depuis la session (réglages refusés par le proxy) : l’utilisateur le fait lui-même dans les réglages de GitHub.

## Hors connexion et mises à jour (sections 2 et 10, étape 8)

- vite-plugin-pwa (Workbox) produit le manifeste et le service worker (`scripts/pwa.ts`).
- Gardé dès la première visite : l’appli, tous les chapitres, l’index de recherche, le contenu de l’espace Bac, la feuille de style et les polices des formules (format woff2 seulement), les icônes, et les modules de Mermaid utiles aux organigrammes, cartes mentales et frises. Avec le chapitre de démonstration, cela fait environ 2,3 Mo avant compression.
- Pas gardés d’avance : les modules des autres types de diagrammes Mermaid, le moteur de mise en page ELK (1,5 Mo à lui seul) et KaTeX en JavaScript (il ne sert qu’aux formules dans les schémas ; celles des cours sont rendues au build). Ils sont gardés s’ils sont un jour téléchargés.
- Photos et PDF d’origine : gardés une fois affichés (500 au plus), pour ne pas télécharger des dizaines de mégaoctets à la première visite. Hors connexion, une photo jamais affichée laisse un message qui l’explique.
- « Nouvelle version disponible » avec « Recharger » : une carte au-dessus de la barre d’onglets. Elle attend la fin d’une session de cartes ou d’un quiz, et « Plus tard » la ferme jusqu’au prochain chargement. Une appli restée ouverte vérifie toutes les heures s’il y a une nouvelle version.
- À la première installation, un message dit que l’appli marche maintenant hors connexion.
- Icônes PNG produites par `scripts/icones.ts` à partir du dessin de `icone.svg` : 192 et 512 px, une version « masquable » (fond plein, dessin réduit à 80 % pour rester dans la zone sûre) et l’icône d’écran d’accueil d’iOS (180 px).
- Les captures se font sans service worker ; `npm run hors-ligne` vérifie le hors connexion et la mise à jour.
- `npm audit` signale des failles modérées dans des outils de build (glob et minimatch, utilisés par workbox-build ; KaTeX, utilisé par remark-math et rehype-katex pour nos propres cours) et aucune dans ce que l’appli télécharge (`npm audit --omit=dev`).

## Espace Bac (demande de l’utilisateur, hors cahier des charges)

- Demande : une partie spéciale pour préparer le bac de français et de maths de fin de première, avec les textes à apprendre et les œuvres avec un petit résumé. Dans la demande dictée, « toutes les heures » est compris comme « toutes les œuvres ».
- Rien n’y vient d’ailleurs que du récapitulatif de français (la liste des textes et des œuvres donnée par le professeur) et des cours. Les modalités des épreuves (durée, barème, nombre de textes, dates) n’ont pas pu être vérifiées sur une source officielle : l’appli n’en affiche aucune. Les dates d’épreuve s’ajoutent dans Réglages, comme les autres.
- Contenu : `contenu/bac/francais.json` et `contenu/bac/maths.json` (format dans `CLAUDE.md`), contrôlés au build avec le reste (clés de chapitre, ancres, identifiants). Le module `virtual:contenu/bac` n’est chargé que dans l’espace Bac.
- Accès : depuis l’accueil et l’écran Réviser, et dans la colonne de gauche sur ordinateur. La barre d’onglets du téléphone ne change pas.
- Français :
  - les textes sont rangés par objet d’étude, avec leur numéro du récapitulatif et un lien vers leur explication dans le cours ;
  - l’élève donne à chaque texte un état : à travailler, en cours, maîtrisé (icône et mot, jamais la couleur seule) ;
  - un tirage au sort propose un texte (on peut laisser de côté les textes maîtrisés), avec un chronomètre qui compte vers le haut : aucune durée n’est imposée, faute de l’avoir vérifiée ;
  - le résumé d’une œuvre est une partie de la fiche de son chapitre, ou son bloc hors cours, affiché sous « Hors cours, à vérifier ». Sans résumé, l’appli le dit ;
  - les méthodes sont les encadrés `:::methode` des cours de la matière, rangés par chapitre, avec un lien vers leur place dans le cours.
- Maths :
  - le formulaire réunit les cartes de type `formule` des chapitres retenus (par défaut, ceux de première) ; un interrupteur cache les formules pour s’interroger ;
  - les méthodes, comme en français ;
  - les chapitres, avec leur maîtrise, et de quoi réviser leurs cartes et faire leurs quiz.
- L’état des textes est dans la progression (version 2 ; la migration depuis la version 1 ajoute un état vide). Il est exporté, importé et effacé par la réinitialisation avec le reste.
- Les photos du récapitulatif vont dans `sources/bac/francais/` (`npm run photos -- ranger sources/bac/francais …`). Il porte souvent des noms : le skill ne les recopie pas et demande avant de publier la photo.

## Formules : une seule version de KaTeX

rehype-katex 7.0.1 rendait les formules avec sa propre copie de KaTeX (0.16.47), alors que la feuille de style de l’appli vient de KaTeX 0.19.1. Les classes de taille n’ont pas le même nom dans les deux versions (`sizing` et `katex-sizing`) : indices et exposants s’affichaient à la taille du texte. Un `overrides` dans `package.json` impose la version 0.19.1 à rehype-katex, et `tests/markdown.test.ts` vérifie que les deux versions sont identiques et que les classes produites existent dans la feuille de style.

Une formule `$$…$$` seule dans son paragraphe est centrée même écrite sur une ligne : remark-math en faisait une formule en ligne, que rien ne faisait défiler sur un écran étroit. Les formules centrées et les tableaux, qui peuvent défiler, reçoivent le focus pour qu’on les fasse défiler au clavier (règle `scrollable-region-focusable` d’axe-core).

## Déploiement (section 14)

- 14 décembre 2026 : l’utilisateur a activé GitHub Pages et choisi de l’utiliser (« Oui github ») plutôt que Cloudflare. L’appli est publique, comme le dépôt.
  - Le build prend une adresse de base (`BASE`, « / » par défaut) : Vite, routeur (`basename`, avec la barre finale pour que l’accueil reste dans la portée du service worker), manifeste (`id`, `start_url`, `scope`, icônes en chemins relatifs), service worker (expressions régulières préfixées), `sw.js`, `/connexion` et photos de la démo.
  - `404.html`, copie d’`index.html`, sert les liens directs : GitHub Pages n’a pas de réglage « appli d’une seule page ».
  - Versions des actions (`checkout@v4`, `setup-node@v4`, `upload-pages-artifact@v3`, `deploy-pages@v4`) : celles que je connaissais, non revérifiées (dépôts d’actions hors de la portée de la session, docs.github.com inaccessible).

Guide pour l’utilisateur : `docs/deploiement.md`, d’après la documentation de Cloudflare consultée les 8 et 9 décembre 2026.

- Cloudflare Workers avec fichiers statiques et Workers Builds, plutôt que Pages. La documentation de Pages conseille Workers pour tout nouveau site. Sur un Worker, Access protège en une étape l’adresse `workers.dev`, les versions d’essai et les domaines. Sur Pages, protéger l’adresse de production `*.pages.dev` demande une manipulation à part.
- `wrangler.jsonc` minimal : nom, date de compatibilité (celle de la consultation), dossier `dist/`, `not_found_handling: "single-page-application"`. `html_handling` garde sa valeur par défaut : `/index.html` est redirigé vers `/`, et Workbox recopie les réponses redirigées qu’il met en cache d’avance (`copyRedirectedCacheableResponsesPlugin`, workbox-precaching 7.4.1).
- Une adresse sans fichier renvoie `index.html` avec le code 200, même sous `/assets/`. Après une mise en ligne, un ancien module disparu reviendrait donc sous forme de page HTML : le cache des modules (`revisions-modules`) n’accepte que des réponses 200 qui ne sont pas du HTML. Vérifié par `npm run hors-ligne`, qui simule cette réponse.
- `_headers` : `noindex` (cours personnels), pas de `Referer`, `nosniff`, pas d’affichage dans un cadre ; fichiers de `assets/` gardés un an (leur nom change avec leur contenu). Pas de Content-Security-Policy : Mermaid écrit ses styles dans le SVG et KaTeX dans des attributs `style`, qu’une politique stricte bloquerait.
- `.node-version` : Node 22, celle des tests (Cloudflare prend Node 24 par défaut). L’installation avec npm 10.9.2, la version par défaut de Cloudflare, a été essayée le 9 décembre 2026 (`npm ci` dans une copie de `package.json` et `package-lock.json`) : elle passe.
- Wrangler n’est pas dans `package.json` : son installation a été refusée pendant la session. La commande de déploiement par défaut (`npx wrangler deploy`) le télécharge, dans sa dernière version. La configuration n’a donc pas été essayée avec Wrangler.
- Cloudflare Access (offre gratuite de Zero Trust, 0 $ jusqu’à 50 utilisateurs ; moyen de paiement demandé à l’inscription, sans facturation). Quand la session expire, Access redirige les requêtes, mais le service worker continue d’ouvrir l’appli : les mises à jour échoueraient sans rien dire. L’appli demande donc `/sw.js` sans suivre les redirections, au démarrage, toutes les heures et au retour du réseau. Une redirection ou un code 401 ou 403 affiche « Connexion expirée ». Le bouton mène à `/connexion`, que le service worker laisse passer par le réseau (donc par Access) ; l’appli renvoie ensuite à l’accueil. Testé seulement sur une simulation (`npm run hors-ligne`), qui accepte une redirection comme un code 401 ou 403, faute de savoir lequel Access renvoie à une requête de ce type.
- Manifeste chargé avec `crossorigin="use-credentials"` (`useCredentials`) : derrière Access, il ne se charge qu’avec le cookie de session, et sans cet attribut l’appli ne s’installerait pas (MDN, « Web application manifest »).
- La branche `main` a été créée à la demande de l’utilisateur (« Met tout sur main »). La branche par défaut du dépôt n’a pas pu être changée depuis la session (réglages refusés par le proxy) : le guide fait choisir `main` dans Cloudflare.

## Chapitres qui ne viennent pas d’un cours (demande de l’utilisateur)

- Demande du 9 décembre 2026, faute de photos de ces cours : reprendre les fiches de révision que l’utilisateur a faites avec Claude sur claude.ai (« je t’autorise a mettre les fiches faites avec Claude »), et rédiger l’enseignement scientifique d’après le programme (« regarde le programme et débrouille toi »).
- Format : `origine` dans `meta.json` (`cours` par défaut, `fiche-claude`, `sources`) et `references` (voir `CLAUDE.md`). Le vérificateur refuse des photos sur un chapitre qui n’est pas un cours, et une origine `sources` sans référence.
- Affichage : l’encadré « Pas d’après ton cours » en tête de chaque onglet du chapitre, avec ses références ; dans les listes, « Fiche faite avec Claude, pas ton cours » ou « D’après des sources, pas ton cours » à la place de la date du cours.
- Fiches reprises : histoire « De Napoléon à 1848 », français *Discours de la servitude volontaire* (La Boétie), physique-chimie « Suivi et modélisation d’un système chimique », anglais LLCE *The Great Gatsby* et *The Importance of Being Earnest*.
  - Exportées en Markdown depuis claude.ai. `cours.md` est le texte de la fiche, sans son titre ni sa signature ; les blocs de LaTeX sont devenus des formules `$$…$$`.
  - La frise interactive de la fiche d’histoire ne s’exporte pas : une phrase la signale à sa place.
  - Le nom du professeur et celui de l’établissement ont été retirés de la fiche de français.
  - Fiche, cartes, quiz et schémas viennent de ces fiches seulement. Les erreurs qu’elles relèvent elles-mêmes (dans les notes de l’élève ou dans des documents distribués) sont reprises dans le bloc hors cours.
  - Les citations de la fiche sur *Earnest* n’ont pas pu être revérifiées sur le texte de la pièce : le site du projet Gutenberg n’est pas autorisé dans l’environnement de travail.
- Demande du 14 décembre 2026 (« les trois analyses linéaires que j’ai faites avec toi dans Claude ») : trois chapitres de français, même format (`fiche-claude`).
  - « La harangue » et « L’habitude » : fiches de révision « commentaire 1 » et « commentaire 2 » du Google Drive de l’utilisateur (2 novembre 2026), lues en Markdown ; leur titre est retiré, les listes et les titres sont remis au format de `cours.md`.
  - « L’amitié du tyran » : oral blanc rédigé sur claude.ai (1er décembre 2026), sans sa signature.
  - Les points « À vérifier avec ton prof » que ces fiches relèvent restent dans `cours.md` et sont repris dans le bloc hors cours. Aucune date de publication du *Discours* n’entre dans les cartes ni dans les quiz, puisqu’elle varie selon les documents.
- Enseignement scientifique : « La cellule vivante et la membrane plasmique » et « Fusion et fission : l’origine des éléments chimiques », rédigés d’après le programme de première (Bulletin officiel n° 25 du 22 juin 2023, parties 1.1 et 1.3) et des documents « L’essentiel sur… » d’Éduscol, cités dans leur `meta.json`. Rien n’est recopié des manuels, dont le texte est protégé.
- Points des sources laissés de côté ou tranchés :
  - fusion deutérium-tritium : un document Éduscol donne « ΔE = -28,4 MeV ». La valeur paraît erronée et n’a pas été recoupée pendant la session : elle n’est pas reprise ;
  - *Micrographia* de Hooke : 1667 selon Éduscol, 1665 selon la page Wikipédia anglaise « Cell theory » : pas de date ;
  - premières images de Robertson datées de 1950 par Éduscol, sans autre source pour recouper : pas de date ;
  - « En 1939, Theodor Schwann » dans un document Éduscol, 1839 dans un autre : 1839.
- Enseignement scientifique, demande du 16 décembre 2026 (« Pour l'es y'a aussi la désintégration du noyau ») : « La désintégration radioactive et la demi-vie », rédigé de la même façon d’après la partie 1.1 du programme, la ressource d’Éduscol « Les mathématiques de l’enseignement scientifique : la désintégration radioactive » (juin 2019) et « L’essentiel sur l’énergie nucléaire » pour les trois formes de radioactivité. Les usages médicaux et les précautions, demandés par le programme, ne sont pas détaillés dans ces sources : la fiche renvoie au cours. Éduscol écrit que les Curie ont découvert « le plutonium et le radium » : seul le radium est repris, l’écart est signalé dans `:::hors-cours`.
- Maths, demande du 16 décembre 2026 (« les maths rajoute les fonctions de référence »), sans cours ni fiche de l’utilisateur : « Les fonctions de référence » (origine `sources`), rédigé d’après les programmes de 2026 (Bulletin officiel n° 14 du 2 avril 2026) : seconde, partie « Fonctions » (valeur absolue, carré, inverse, racine carrée, cube) et spécialité de première, partie « Dérivation ». Les pages du ministère répondent 403 à la session : les deux PDF ont été lus dans la copie publiée par l’académie de Bordeaux, citée dans `meta.json`. Les propriétés des fonctions (signe, variations, parité, dérivées) sont des résultats de maths que le programme demande de connaître ; aucune n’est tirée d’un manuel.
- Matières créées pour ces chapitres, confirmées par l’utilisateur le 9 décembre 2026 : Français (#1D4ED8, `book-open`), Histoire-géographie (#B45309, `landmark`), Enseignement scientifique (#0F766E, `atom`), Physique-chimie (#BE123C, `flask-conical`), Anglais LLCE (#A21CAF, `languages`).
- Mathématiques (#15803D, `sigma`), créée le 16 décembre 2026 pour la fiche méthode « tableaux de signes et tableaux de variations » que l’utilisateur a envoyée dans la conversation (origine `fiche-claude`) ; confirmée par l’utilisateur le 17 décembre 2026. `contenu/bac/maths.json` ne donne que la matière : l’espace Bac prend ses chapitres de première. Les quatre encadrés `:::methode` portent un titre (`:::methode[…]`), sinon l’espace Bac les affichait tous sous le nom « Méthode ».
- Quand les photos d’un de ces cours arriveront, le chapitre deviendra un cours ordinaire, en gardant l’identifiant des cartes et des questions qui restent justes (voir `/ajouter-cours`).

## Stockage dans le navigateur

- Un seul objet versionné dans localStorage (clé `revisions.progression`), avec une fonction de migration. L’appli demande aussi un stockage persistant (`navigator.storage.persist()`).
- Sur iPhone, Safari peut effacer les données d’un site qu’on n’a pas ouvert depuis sept jours ; une appli ajoutée à l’écran d’accueil n’est pas concernée de la même façon (source : blog WebKit, « Full Third-Party Cookie Blocking and More », mars 2020). D’où le conseil d’installer l’appli et d’exporter sa progression de temps en temps.

## Programme officiel

Il sert à reconnaître la matière et le chapitre, et à signaler un écart dans `:::hors-cours` avec sa référence, jamais à remplir un cours. L’utilisateur fournit les PDF, rangés dans `programmes/`. Depuis le 9 décembre 2026, avec son accord, l’environnement de travail peut joindre www.education.gouv.fr et eduscol.education.fr : les PDF s’y téléchargent, certaines pages HTML restent refusées (code 403).

## Chapitre de démonstration (section 15)

Faute de photos dans `inbox/`, une matière « Démonstration » contient un chapitre qui décrit l’appli elle-même, avec deux photos factices marquées comme telles. Il ne contient que des affirmations vraies sur l’appli. À supprimer quand l’utilisateur le demande.

## En attente de l’utilisateur

- La liste des autres matières de première et de terminale (nom, couleur et icône seront proposés).
- Les dates à afficher en compte à rebours.
- La mise en place sur Cloudflare, de son côté (`docs/deploiement.md`), et le choix de restreindre ou non l’accès.
- Les PDF des programmes officiels, et les premières photos de cours.
- Pour l’espace Bac : le récapitulatif de français (textes et œuvres) et les cours de maths.
- 2026-12-17 : maths, « Rappels de seconde » (ordre 0) et « Formulaire de maths » (ordre 9), origine `sources`, d’après les programmes de seconde et de première spécialité de 2026 (copies de l’académie de Bordeaux, le site du ministère refusant l’accès). Les formules longues sont en listes, pas en tableaux, pour tenir sur un téléphone.
- 2026-12-17 : physique-chimie, « Rappels de seconde » (ordre 0, d’après le programme de seconde de 2019, qui liste les notions sans les formules) et « Formulaire de physique-chimie » (ordre 10, regroupement des formules des cours transcrits, deux formules venues de la rubrique des pièges étant signalées). Les autres chapitres de la matière sont décalés d’un rang.
- 2026-12-17 : histoire-géo et français, « Rappels de seconde » (ordre 0), d’après les programmes de seconde publiés par Éduscol (histoire-géographie : BO spécial n° 1 du 22 janvier 2019 ; français : même BO, modifié par le JORF du 8 octobre 2020). On s’en tient à ce que disent les programmes ; le sens des dates de périodisation et les explications de grammaire sont dans `:::hors-cours`. L’anglais LLCE et l’enseignement scientifique commencent en première : leurs rappels de seconde viennent des programmes dont ils prennent la suite.
- 2026-12-17 : anglais LLCE, « Rappels de seconde » d’après le programme d’anglais de 2025 (annexe 4, BO n° 22 du 29 mai 2025 ; six axes en seconde), avec les huit axes du programme de 2019 au cas où la seconde de l’élève l’a suivi (date d’application incertaine). Enseignement scientifique, « Rappels de seconde » d’après le programme de SVT de seconde (2019), sans les thèmes agrosystèmes et corps humain ; la physique renvoie aux rappels de physique-chimie.
- 2026-12-17 : le chapitre de physique-chimie « Suivi et modélisation d’un système chimique » (fiche faite avec Claude) est remplacé par la transcription des trois pages du vrai cours (chap 4, « Suivi et modélisation de l’évolution d’un système chimique »), dans le même dossier. Les cartes et questions encore appuyées par le cours gardent leur identifiant, donc leur progression ; les autres (vocabulaire de base, oxydation et réduction, n = m/M, pièges de l’ancienne fiche) sont retirées. La date du cours n’est écrite sur aucune page : `dateCours` est celle du jour de la transcription. Le formulaire de physique-chimie suit le cours pour l’avancement maximal.
- 2026-12-24 : espace Bac de français rempli sans récapitulatif de l’élève, à sa demande, d’après ses chapitres de français : les trois extraits de La Boétie qu’il a analysés et le *Discours de la servitude volontaire*. Les numéros 1 à 3 suivent ses analyses linéaires, pas forcément sa liste officielle. Seul ce qui est écrit dans les chapitres est repris : pas d’objet d’étude (écrit nulle part), le parcours seulement pour l’œuvre, la nature « essai » d’après la fiche de l’œuvre. À remplacer par le récapitulatif quand il l’enverra.
- 2026-12-26 : explication linéaire 1 de français (Musset, *On ne badine pas avec l’amour*, II, 5) transcrite d’après 22 pages de notes (pages 3 à 24) et les deux feuilles imprimées (le texte et l’extrait complémentaire de *La Confession d’un enfant du siècle*), placées après la page 24, comme dans le classeur. Le cours écrit seulement « I- » au début de la première partie : son titre reprend le plan de la page 5. `dateCours` : jour de la transcription (aucune date écrite). Espace Bac : la feuille du texte porte « Texte n°1 », donc Musset prend le numéro 1 et les trois textes de La Boétie passent de 1-3 à 2-4 (mêmes `id`, progression gardée) ; leurs numéros restent provisoires tant que l’utilisateur n’a pas envoyé son récapitulatif. Pas d’œuvre ajoutée pour Musset : le cours ne dit pas si la pièce est une œuvre intégrale.
- 2026-12-26 : textes des trois extraits de La Boétie, à la demande de l’élève (« tu trouves quel texte c’est »). Ses analyses citent une traduction moderne qui n’est pas dans le dépôt (et sans doute protégée) : chaque passage est donné, dans le bloc `:::hors-cours` de la fiche, d’après le texte établi par Paul Bonnefon (Bossard, 1922, domaine public, lu sur Wikisource), avec ses pages, une référence dans `meta.json` et les différences de mots relevées avec l’analyse. Début et fin déduits des premières et dernières citations de chaque analyse.
- 2026-12-29 : surlignage « stabilo » des mots importants, à la demande de l’élève. Syntaxe `==mot==` dans `cours.md` (aussi lue dans `fiche.md`), rendue en `<mark class="stabilo">` au build. Vert et non jaune : le jaune signale déjà les passages mal lus et les mots cherchés. Le choix des mots est fait par Claude, pas par le professeur : l’onglet Cours le dit, et un interrupteur de l’Apparence (réglage `stabilo`, activé par défaut) l’enlève. Seuls les `==` sont ajoutés ; un script compare le texte sans `==` à la version d’avant avant chaque commit. Le vérificateur prévient d’un `==` mal fermé et d’un surlignage dans un titre.
- 2026-12-29 : relecture des six chapitres de français, à la demande de l’élève (incohérences, grammaire, lexique). Corrigé dans ce que Claude a rédigé : fiches récap et analyses de La Boétie (fiches faites avec Claude), fiches, cartes et quiz. Pas de correction des citations de La Boétie, qui suivent la traduction de la classe, ni de la transcription des notes de Musset : ses fautes sont listées dans le bloc hors cours de la fiche, avec leur page. « Une cité d’hommes / un parc de bêtes » est rattaché à la comparaison Venise / Grand Seigneur, d’après le texte de 1922 et l’analyse de l’habitude ; « chose simple » (analyse) contre « chose sainte » (fiche récap, texte de 1922) est signalé sans être tranché. Non vérifié, donc laissé : l’âge de Musset en 1834, la date de 1776 donnée pour Marat.
- 2026-12-29 : stabilo aussi dans les fiches de français, à la demande de l’élève : dans les définitions et les listes, jamais sur le terme en gras (sinon « Cacher les définitions » ne le reconnaît plus) ni dans le bloc hors cours. L’onglet Fiche affiche la même mention que l’onglet Cours.
- 2026-12-29 : numéros des chapitres de physique-chimie dans les titres, à la demande de l’élève : « Chap 2 : … » à « Chap 7 : … », lus sur l’en-tête de chaque polycopié (Chap 2 B1, Chap 3 C1, Chap 4 A2, Chap 5 B2, Chap 6 C2, Chap 7 A3). Les codes de lettre ne sont pas repris. Le TP « Les couleurs » n’a pas de numéro sur sa feuille ; les rubriques faites avec Claude, les rappels et le formulaire n’en ont pas non plus. Les dossiers et les identifiants ne changent pas.
- 2026-12-29 : anglais LLCE, *The Great Gatsby* et *The Importance of Being Earnest* (fiches Claude). Les citations des `cours.md` ont été vérifiées par script puis à la main dans les éditions Project Gutenberg n° 64317 et n° 844 : toutes exactes pour *Earnest* ; quatre écarts pour *Gatsby* (deux virgules, « Coloured Empires », « orgiastic » au lieu de « orgastic »). L'édition Gutenberg ne dit pas quel imprimé elle suit : la forme de 1925 reste non vérifiée. Les écarts, le rattachement au programme de LLCE de première (thématique « Rencontres », axe « Relations entre l'individu et le groupe », axes indicatifs) et la ressource Éduscol sur *Earnest* (septembre 2019, deux erreurs de renvoi relevées) sont dans `:::hors-cours`. `cours.md`, cartes et quiz sont inchangés ; les sources sont dans `references`.
- 2026-12-29 : histoire-géo, « La Révolution française (1789-1799) » (ordre 1, origine `sources`), rédigé d'après le programme de première (annexe 2, BO spécial n° 1 du 22 janvier 2019) et deux ressources d'Éduscol (thème 1, septembre 2019 ; Abibac, septembre 2022). « De Napoléon à 1848 » passe à l'ordre 2 ; ces sources entrent dans ses `references`, et sa fiche reçoit dans `:::hors-cours` des compléments du programme (charte révisée de 1830, diplomatie, Mazzini, 1830 et 1848 en Europe, Delacroix) ainsi que les écarts avec ces sources (Grèce indépendante en 1829 selon Éduscol, en 1830 selon la fiche). Non repris : « l'armoire de fer » située à Versailles et le nom « Barrère », dont l'orthographe n'a pas été vérifiée ; la « levée en masse » comme déclencheur de la Vendée est reprise, mais signalée. Les sources ne disent ni ce qui a été décidé la nuit du 4 août, ni la date de la Déclaration, ni ce que change la charte de 1830 : la fiche renvoie au cours.
- 2026-12-29 : français, Musset (explication linéaire 1). Transcription revérifiée page par page sur les photos (pages 3 à 12 et 4 en entier par moi, 13 à 24 et les deux feuilles imprimées par deux agents) : une trentaine d'écarts de lecture corrigés, surtout des mots que j'avais corrigés à tort (« révéleur », « la foie », « dépis », « en mettent », « adressée »), des abréviations rétablies (« -mᵗ ») et des passages à l'encre rouge signalés. « sociable » (page 4) est bien écrit ainsi. Les fautes de l'élève restent dans `cours.md` ; la liste de `:::hors-cours` est complétée (accords des pages 14 à 24, troisième citation mal recopiée page 18).
- 2026-12-29 : physique-chimie, « Chap 1 : Composition du système initial (quantité de matière, masse molaire) » (dossier `premiere-quantite-de-matiere`, origine `sources`, ordre 3 ; les chap 2 à 7, le TP couleurs et le formulaire passent aux ordres 4 à 11), rédigé sans photos de l'élève d'après le programme de première (BO spécial n° 1 du 22 janvier 2019, partie « Constitution et transformations de la matière », 1, A : mole, masse molaire, volume molaire, concentrations, absorbance et loi de Beer-Lambert), le glossaire des programmes de chimie, cinq autres ressources d'Éduscol et deux sujets du bac 2024 (valeurs du volume molaire). Le rattachement au code « Chap 1 A1 » cité par le chap 4 est déduit des codes A2 (chap 4) et A3 (chap 7). Les relations M = m_entité × N_A (nommée par le programme sans être écrite) et c_m = c × M ne figurent pas telles quelles dans les sources : elles sont déduites et signalées dans `:::hors-cours`.
- 2026-12-29 : contexte historique ajouté dans le bloc `:::hors-cours` des quatre chapitres La Boétie (paragraphe « Contexte », différent pour chacun), d’après la seule introduction et les notes de Paul Bonnefon (Bossard, 1922, lues sur Wikisource), avec pages et URL ; la référence est ajoutée dans `meta.json`. Aucune date de publication du texte entier n’est donnée, car les sources ne s’accordent pas (1574, 1576, 1577, 1578).
- 2026-12-29 : Musset, contexte ajouté dans `:::hors-cours` d’après Paul de Musset (Notice et Biographie, Charpentier, 1888), la correspondance éditée par Decori (1904), Rocheblave (1897) et la *Confession* (1836), avec leurs `references` dans `meta.json` (le schéma les accepte pour un chapitre d’origine `cours`). Écarts signalés : « à 24 ans » (né le 11 décembre 1810, il a 23 ans en 1834), plan de la pièce antérieur au voyage, *Nuits* postérieures à la rupture, chapitre VI de la troisième partie de la *Confession*, lien avec George Sand non confirmé. Le cours n’est pas modifié.
- 2026-12-30 : mini-contrôles. Nouveau fichier facultatif `controle.json` par chapitre : des questions rédigées (`restitution`, `explication`, `application`, `analyse`), chacune avec 1 à 5 `attendus` qui valent un point et que l'élève coche en se corrigeant, et un `corrige`. Le vérificateur contrôle identifiants, sections, Markdown, attendus en double et le nombre de questions (4 à 12, avertissement). Un mini-contrôle mêle ces questions et le QCM du chapitre (corrigé automatiquement) ; il est noté sur 20. Comme pour le quiz, tout vient du cours : pas de chiffre inventé dans une application.
- 2026-12-30 : écran des mini-contrôles (`/controle`, `app/src/ecrans/Controle.tsx`, `app/src/etat/controle.ts`, `app/src/composants/MiniControle.tsx`, `app/src/styles/controle.css`), à la demande de l'élève (« fais des minis contrôles »).
  - Composition (`composerControle`) : un chapitre, toute une matière ou des chapitres choisis. Les chapitres sont servis à tour de rôle ; les questions rédigées prennent d'abord jusqu'à la moitié des 20 points (plus si les QCM manquent), les QCM complètent, puis des échanges rapprochent le total de 20 sans jamais le dépasser. Ordre : les QCM, puis les questions rédigées dans l'ordre de `controle.json`. Sans `controle.json`, le contrôle n'a que des QCM. Un total différent de 20 est ramené sur 20, au demi-point. Durée indicative : 45 s par QCM et 90 s par point de question rédigée, arrondie aux 5 minutes. Chronomètre facultatif, désactivé par défaut, qui ne compte que lorsque l'écran est visible et n'arrête jamais le contrôle.
  - Passage : aucune correction avant « Rendre ma copie », navigation libre, confirmation s'il reste des questions sans réponse. Pas de panneau du cours pendant le passage (ce serait un contrôle à livre ouvert). La copie en cours est gardée dans localStorage (clé `revisions.controle`, une seule copie) plutôt que sessionStorage : un téléphone qui ferme l'appli la garderait sinon perdue. Elle n'est ni dans la progression ni dans l'export. Au rechargement ou au retour arrière, la copie reprend directement ; ailleurs, l'écran de départ propose « Reprendre ma copie ».
  - Correction : QCM corrigés automatiquement ; pour chaque question rédigée, la réponse écrite, le corrigé, les attendus à cocher (un point chacun, seulement si une réponse a été écrite) et « Voir dans le cours ». La note s'enregistre avec « Voir ma note » ; puis les parties du cours où des points ont été perdus, les plus gros écarts d'abord.
  - Progression version 3 : `controles` (jour, clé, chapitres, points, total, durée facultative ; 200 notes au plus), migration depuis la version 2, export et import compris. Clé d'une note : la clé du chapitre, `matiere:<id>` pour toute une matière, `libre` pour un choix de chapitres (la dernière note d'un choix libre demande les mêmes chapitres). Les questions répondues comptent dans l'activité du jour comme des questions de quiz. « À retravailler » prend un chapitre dont le dernier mini-contrôle du seul chapitre est sous 10 / 20.
  - Accès : un bloc sous le quiz dans l'onglet Quiz (pas de sixième onglet, la barre est déjà pleine à 375 px), un lien sur la page matière, un bloc dans Réviser (une pastille par matière) ; Progrès montre les six dernières notes et la moyenne. Index : `ChapitreIndex.controle` (identifiant et points de chaque question) pour composer et annoncer la durée sans charger les chapitres.
  - Captures : `--ecran=controle*` prend tous les écrans dont le nom commence ainsi. `npm run hors-ligne` compose un mini-contrôle sans réseau ; son contrôle de `/bac/francais` attend maintenant la liste des textes (le récapitulatif n'est plus vide).
- 2026-12-30 : audit de l’appli sur les vrais chapitres (captures, axe, Playwright à 360, 375 et 1280 px, clair et sombre ; toutes les cartes, questions et schémas ouverts un par un), à la demande de l’élève (« carte libre »). Corrigé : l’en-tête collant qui tremblait entre ouvert et réduit quand on s’arrêtait un peu sous le haut de page (le navigateur compensait sa réduction et repassait sous le seuil) : seuils écartés de la hauteur de l’en-tête (`outils/defilement.ts`) ; le panneau « Voir dans le cours » coupé à droite par un tableau large (grille `minmax(0, 1fr)`) ; les tableaux et formules plus larges que l’écran signalés par un fondu sur le bord qui continue et, pour un tableau, une phrase « fais-le glisser » ; un seul `<main>` pendant une session ou un quiz, et un titre principal sur leurs écrans vides ; liens du sommaire à 44 px ; titre d’un schéma en plein écran sur deux lignes au lieu d’être coupé ; lien « Préparer le bac » de Réviser en ligne ; anneau à 0 % sans point de couleur ; arrivée sur une partie (sommaire, recherche, carte) juste sous l’en-tête, mesuré, au lieu de 140 px fixes. Outils de test : l’attente de la capture « rechercher-arrivee » (elle pouvait photographier l’écran en cours de chargement) et l’écran attendu hors connexion pour `/bac/francais`, qui a désormais du contenu. Ajouté : « Reprendre ta lecture » en haut du cours et de la fiche, et la partie dans le bloc Reprendre de l’accueil. Ces repères sont un confort d’interface : gardés à part (clé `revisions.lecture`, 60 au plus), ni exportés ni importés, effacés avec la progression ; ils pourront entrer dans la progression à sa prochaine version. Un bouton « Sommaire » apparaît quand on remonte dans un long cours. Laissé, faute de pouvoir y toucher en même temps que les mini-contrôles : cases à cocher sans libellé d’une liste de tâches (Markdown du build), `<th>` vides de quatre chapitres, virgule renvoyée seule à la ligne après une formule, cases du calendrier d’activité de 20 px, chargement des écrans par morceaux (le module principal fait 168 Ko compressé) et modules de chapitre chargés en entier par les sessions.
- 2026-12-30 : au build, une case de liste de tâches (« - [ ] ») devient un carré dessiné avec « À faire : » ou « Fait : » pour les lecteurs d’écran (et non une case désactivée sans libellé), et une cellule d’en-tête vide devient une cellule ordinaire (`rehypeAccessibilite`, `scripts/contenu/markdown.ts`). axe signale encore « empty-table-header » sur des en-têtes qui ne contiennent qu’une formule : leur texte est dans le MathML de KaTeX, lu par les lecteurs d’écran ; règle hors WCAG, laissée.

## 2026-12-30 : cours mis au propre, et non plus copiés à l’identique

- L’utilisateur : « quand je t’ai donné les photos c pas pour que tu recopies exactement le cours c’est pour que aussi tu l’organise de la manière la plus claire et précise possible ». La section 6 du cahier des charges, CLAUDE.md et `/ajouter-cours` sont changés en conséquence.
- Le fond ne change pas : rien d’ajouté ni de retiré, une erreur probable reste telle quelle et va dans `:::hors-cours`. La forme est mise au propre : orthographe et syntaxe, abréviations développées, phrases complètes, titres, listes, tableaux, encadrés. Citations et textes imprimés à l’identique.
- Les marqueurs `[illisible]` et `[incertain : …]` restent : la mise au propre ne tranche pas une lecture douteuse. Exception : un marqueur qui ne portait que sur l’orthographe ou l’accord est levé par la correction (Musset : « qui lui ont appris », « les *Nuits* », « conventions sociales »).
- Les huit chapitres d’origine `cours` (Musset ; physique-chimie chap 2 à 7 et TP couleurs) sont repris de cette façon. Leur transcription exacte reste dans l’historique git : commit `cc1115f`.

## 2026-12-30 : plus de mention « fait par Claude », orthographe corrigée sans liste, compléments dans le cours d’histoire

- L’utilisateur : « Dans mon cours d’histoire rajoute des choses qui ne sont pas dans mon cours + pas besoin de dire que les fiches sont faites par Claude et quand y’a des errerus d’orthographe u corrige direct et ce que tu ne comprend pas / illisible tu cherche sur internet et tu essaies de trouver ».
- Appli : plus d’encadré « Pas d’après ton cours » ni de mention « surlignés par Claude, pas par ton prof » (onglets Cours et Fiche, Réglages). La page matière dit « Fiche de révision » pour `fiche-claude`, « Cours » ou « Cours du … » sinon. Les références d’un chapitre sont dans une liste « Sources » repliée, en bas de chaque onglet (`MentionOrigine.tsx`). Le bloc `:::hors-cours` s’intitule « Compléments et points à vérifier ». Le champ `origine` reste dans `meta.json` (il dit d’où vient le chapitre ; le vérificateur s’en sert).
- Contenu : phrases « faite avec Claude », « rédigée par Claude », « ne vient pas de ton cours » retirées des fiches, des cours et des références (`auteur: "Claude"` supprimé).
- Orthographe : les listes « Fautes de tes notes » et les lignes « Orthographe » des blocs hors-cours sont supprimées ; la mise au propre corrige déjà. Les écarts de fond restent signalés.
- Passages illisibles : relus sur les photos agrandies et cherchés en ligne (texte de Musset sur Wikisource, loi de Coulomb du cours). Musset : onze passages tranchés ; reste « le Diable [illisible] » (page 8, on lit « og »). Chap 2 : la note en marge coupée par la photo est complétée d’après la loi de Coulomb du cours, en le disant. Chap 6 : youtube.com est inaccessible depuis la session ; les deux lectures du lien sont données (« l » ou « I »).
- Histoire, « De Napoléon à 1848 » : quatre encadrés « Pour aller plus loin » (projet napoléonien et Code civil ; congrès de Vienne et Metternich ; Chios et Mazzini ; Chartes de 1814 et 1830 comparées) et une sous-partie « De 1830 à 1848 en Europe ». Sources : programme (2019), ressource d’Éduscol thème 1 (2019), ressource Abibac (2022), et le texte des deux Chartes (édition de 1908, lu sur Wikisource). Les « Compléments du programme » du bloc hors-cours y sont passés ; les écarts restent dans le bloc. Trois cartes, trois questions de quiz et deux questions de mini-contrôle ajoutées sur ces parties.

## 2027-01-01 : Musset en notes organisées, compléments dans les cours d’anglais et de français

- L’utilisateur : « fais pareil pour l’anglais et le contexte en français, ET LE FRANCAIS L4ANALYSE DE MUSSET LE COURS DOIT ETRE PRESENT2 COMME LES AUTRES ANALYSES C’EST A DIRE EN NOTES ORGANISEES ».
- Musset : le cours suit le format des analyses de La Boétie (L’essentiel, Plan, puces par mouvement, Conclusion). Le fond est le même, les deux textes imprimés sont inchangés. « Introduction » devient « L’essentiel » : ancre `l-essentiel` dans les cartes, le quiz, le contrôle et l’espace Bac.
- L’exception de l’histoire (compléments sourcés dans un encadré « Pour aller plus loin ») vaut aussi pour l’anglais et pour le contexte historique et littéraire en français.
- Français : le contexte de Musset et des quatre chapitres de La Boétie passe du bloc hors cours de la fiche à des encadrés du cours ; le texte de l’édition Bonnefon (1922) de chaque extrait de La Boétie aussi. Les écarts avec le cours restent dans le bloc hors cours.
- Anglais : programme de LLCE (Gatsby, Earnest), page de titre de la pièce et ressource d’Éduscol (Earnest) en encadrés du cours ; ajout de la dédicace et de l’épigraphe de *The Great Gatsby* (édition Project Gutenberg n° 64317). Les vérifications de citations restent dans le bloc hors cours.
- Les encadrés du cours d’anglais sont en français, comme le reste de ces deux cours.

## 2027-01-01 : compléments sourcés en physique-chimie et en enseignement scientifique

- L’utilisateur : « fait pareil pour l’enseignement scientifique et la physique ». L’exception (compléments sourcés dans un encadré « Pour aller plus loin ») vaut aussi pour ces deux matières.
- Physique-chimie : chaque cours d’après photos (chap 2 à 7, TP couleurs) a un encadré « ce que demande le programme », fait de citations du programme de première (BO spécial n° 1 du 22 janvier 2019), ajouté à ses `references`. Aucune formule absente des sources : pour les ondes périodiques, la relation entre période, longueur d’onde et célérité est seulement nommée, comme dans le programme.
- Enseignement scientifique : encadrés d’après le programme (BO n° 25 du 22 juin 2023) : virus et molécules exogènes (cellule), savoir-faire et pistes (fusion et fission, radioactivité). Radioactivité : encadré d’après l’article de Marie Curie « Les nouvelles substances radioactives » (*Revue scientifique*, 1900), lu sur Wikisource ; il tranche « plutonium / polonium » (la ressource d’Éduscol dit « plutonium »).
- Les ressources d’Éduscol n’ont pas pu être relues ce jour-là (page de blocage du site, connexions coupées) : rien n’en est cité de nouveau.
- Les blocs hors cours d’enseignement scientifique et de maths ne disent plus « pas de ton cours » ni « liste en haut de la page » : les sources sont dans la liste repliée en bas du chapitre.


## 2027-01-02 : interface refaite, contrôles plus poussés et correcteur automatique

- L’utilisateur : « je veux que tu travailles l’interface elle doit être claire et hyper belle », « je veux des contrôles plus poussés et genre avec un vrai correcteur », « les animations des flashcards ça doit être mieux », « l’application doit vraiment ressembler à une très, très, très belle app de cours », « le fond noir ou blanc selon le thème est trop simple ».
- Interface : nouvelles variables (couleurs, ombres, rayons, typographie des titres), navigation et en-têtes translucides, accueil avec un bloc « Aujourd’hui » dégradé, tuiles de matières à pastille d’icône, encadrés du cours avec une icône Lucide par type, quiz et mini-contrôles au même dessin (carte à ombre, lettre des réponses dans un carré teinté de la matière, bonne réponse qui se soulève, mauvaise qui fait « non » de la tête).
- Fond : plus de fond uni. Trois lueurs pastel fixes (bleu pervenche et lavande en haut, pêche en bas ; versions sombres bleu nuit, violet, vert d’eau) et une trame de points qui s’efface vers le bas (`body::before` et `::after`, sous le contenu, masqués à l’impression). Sur les pages d’une matière, d’un chapitre et d’une session, une quatrième lueur prend la couleur de la matière (`--m-lueur`, calculée par `lueurLisible` dans `partage/couleurs.ts` pour que le texte garde au moins 7:1 et le texte discret 4,5:1 ; testé dans `tests/couleurs.test.ts`). `FONDS` a gagné `lueurs`, synchronisées avec les variables CSS.
- Cartes : retournement en 250 ms (le cahier des charges demande 150 à 250 ms), la carte répondue part à droite (Su), à gauche (Raté) ou retourne dans le paquet (Difficile), la suivante sort d’un paquet dessiné derrière ; boutons de réponse avec une icône et le délai de retour (« demain », « dans 3 jours »). Rien ne bouge si l’appareil demande moins d’animations.
- Correcteur automatique (`app/src/partage/correcteur.ts`, sans serveur ni modèle) : au build, chaque élément attendu d’une question rédigée et chaque verso de carte reçoit des mots-clés (`cles`) : racines des mots importants, hors mots vides, hors mots de la consigne et hors étiquette de tête (« Unité : mol » garde « mol ») ; nombres (dates exactes, décimaux à 2 % près, notation scientifique) ; formules (signature sans espaces ni états physiques, flèche lue comme « = »). Les mots présents dans au moins 15 % des éléments d’un chapitre comptent moitié. Dans l’appli, la réponse est comparée à ces clés : « Repéré » si la formule est là, ou si toutes les valeurs sont là et au moins 60 % du poids des mots (avec au moins deux mots ou une valeur) ; « À toi de voir » si une partie seulement ; « Pas repéré » sinon. Réglage mesuré sur les 816 attendus du dépôt : 89,6 % des corrigés reconnus par leurs propres attendus, 4,8 % de faux positifs contre le corrigé d’une autre question. Le correcteur coche d’office ce qu’il repère au moment de rendre la copie ; l’élève voit les passages reconnus surlignés dans sa réponse, l’avis sur chaque élément et les mots trouvés, et coche ou décoche lui-même : la note reste la sienne, et l’écran dit que le correcteur repère des mots, pas le sens.
- « Faire corriger par Claude » (`app/src/outils/claude.ts`) : pour une réponse ou pour toute la copie, l’appli copie un texte (consigne, éléments attendus, corrigé, réponse de l’élève, score des QCM) et propose d’ouvrir claude.ai ; l’élève colle le texte lui-même. Aucun envoi automatique, aucun compte, aucun service ajouté à l’appli. Si le navigateur refuse la copie, le texte est affiché pour être copié à la main.
- Contrôles plus poussés : trois niveaux (`NIVEAUX` dans `etat/controle.ts`). Express : 10 points, QCM et questions courtes. Classique (par défaut) : 20 points, la moitié en questions rédigées, un quart en questions courtes, un quart en QCM. Exigeant : 20 points, 70 % rédigées et 30 % courtes, aucun QCM tant qu’il y a de quoi rédiger. Question courte (nature `courte`, un point) : le recto d’une carte du chapitre, précédé de ce qu’on demande selon le type de la carte (« Donne la définition », « Donne la date », « Écris la formule »…) s’il n’est pas déjà une question ; la réponse du cours est le verso. Nommée « question courte » et non « question de cours », nom déjà pris par les questions rédigées de type `restitution`. La copie garde son niveau (`niveau`, classique pour une copie d’avant). La note s’affiche dans un anneau à la couleur de la matière, avec une appréciation (de « Contrôle à reprendre » sous 7 à « Très bon contrôle » à partir de 16), les points par type de question, un point fort et un point à travailler.
