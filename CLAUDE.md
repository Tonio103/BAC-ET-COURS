# Révisions : conventions du dépôt

Appli web statique de révision (PWA) construite à partir des cours d’un élève de première, puis de terminale.
Le détail de ce qui est attendu est dans `docs/cahier-des-charges.md` : le relire en cas de doute.
Les choix faits en cours de route sont dans `docs/decisions.md`.

## Règles absolues

- Un cours incomplet vaut mieux qu’un cours faux. Ne jamais inventer : aucune date, aucun chiffre, aucune définition, aucun exemple absent du cours.
- Cours d’après photos : on transcrit, puis on met au propre (cahier des charges, section 6, changée le 30 décembre 2026). Le fond ne change pas : rien d’ajouté, rien de retiré, et une erreur probable de fond reste telle quelle, signalée dans `:::hors-cours`. La forme est rendue la plus claire et précise possible : orthographe, accords et syntaxe corrigés, abréviations et symboles développés, notes télégraphiques rédigées en phrases, titres, listes, tableaux et encadrés. Les citations et les textes imprimés (extrait d’œuvre, document) sont recopiés à l’identique.
- Fautes d’orthographe des notes : corrigées directement, sans liste de fautes. Passage illisible ou incompris : agrandir la photo, chercher (texte de l’œuvre cité, source fiable en ligne) et trancher ; `[illisible]` ou `[incertain : …]` seulement si rien ne permet de trancher.
- Fiches, flashcards, schémas et quiz viennent uniquement du cours (section 7). Un complément, ou une erreur probable du cours, va dans le bloc `:::hors-cours` à la fin de la fiche, jamais ailleurs.
- Exception (demandes du 30 décembre 2026 et du 1er janvier 2027) : en histoire, en anglais, en physique-chimie, en enseignement scientifique, et pour le contexte historique et littéraire en français, des compléments absents du cours peuvent y entrer, dans un encadré `:::encadre[Pour aller plus loin : …]` (ou une sous-partie) qui nomme ses sources, toutes citées dans `references`. Ils viennent du programme, d’Éduscol ou de sources primaires réellement consultées ; fiche, cartes et quiz peuvent alors s’en servir.
- On écrit dans la langue du cours (un cours d’anglais reste en anglais).
- Programme officiel (`programmes/<matiere>.md`, quand l’utilisateur l’a fourni) : il sert à reconnaître la matière et le chapitre, et à signaler un écart dans `:::hors-cours` en citant la référence. Jamais à combler un trou de transcription ni à créer des cartes ou des questions.
- Pas de serveur, de compte, de pub, de traqueur ni de service payant. Interface en français, sans emoji, icônes Lucide.
- Ne jamais pousser sur la branche principale sans l’accord explicite de l’utilisateur.
- Le dépôt est public : les photos de cours ne sont jamais versionnées (`sources/` est ignoré par git, sauf la démo). Elles servent à transcrire, puis sont retirées d’`inbox/`. Aucun nom de personne ni d’établissement dans le contenu.

## Arborescence

```
inbox/                          photos et PDF à traiter (ignoré par git, sauf .gitkeep)
contenu/matieres.json           matières : id, nom, couleur, icône, ordre
contenu/dates.json              facultatif : dates du compte à rebours [{ "nom", "date" }]
contenu/bac/francais.json       facultatif : textes et œuvres du récapitulatif de français (espace Bac)
contenu/bac/maths.json          facultatif : matière et chapitres de maths de l’espace Bac
contenu/<matiere>/<niveau>-<chapitre>/
  meta.json  cours.md  fiche.md  schemas.md  flashcards.json  quiz.json  controle.json (facultatif)
sources/demo/                   photos factices de la démonstration (les photos de cours ne sont jamais versionnées)
programmes/<matiere>.md         programme officiel, fourni par l’utilisateur
app/                            l’appli (Vite, React, TypeScript)
app/public/_headers             en-têtes HTTP servis par Cloudflare
wrangler.jsonc                  déploiement sur Cloudflare (Workers, fichiers de dist/)
.github/workflows/pages.yml     mise en ligne sur GitHub Pages à chaque push sur main
scripts/                        vérificateur, lecture du contenu, outils
tests/                          tests Vitest
docs/                           cahier des charges, décisions, guide de déploiement
```

Noms de dossiers : minuscules, sans accents, avec des tirets ; niveau = `premiere` ou `terminale`.
Exemple : `contenu/histoire-geo/premiere-revolution-francaise/`.

## Formats

- `matieres.json` : `icone` est un nom Lucide en minuscules avec tirets (voir lucide.dev/icons). Pour une nouvelle matière, proposer nom, couleur et icône à l’utilisateur et attendre son accord.
- `meta.json` : `matiere`, `niveau`, `titre`, `ordre`, `dateCours`, `sources` (`[]` : les photos ne sont pas gardées ; seule la démo en a), `derniereMiseAJour`. Dates au format AAAA-MM-JJ.
  - `origine` : `cours` par défaut (d’après les photos) ; `fiche-claude` (fiche faite avec Claude, reprise telle quelle) ; `sources` (rédigé d’après des sources citées). L’appli n’affiche aucun avertissement sur l’origine (décision du 30 décembre 2026) : la page matière dit « Fiche de révision » pour `fiche-claude`, et les références sont dans une liste « Sources » repliée en bas du chapitre.
  - Hors `cours` : pas de photos (`sources` vide, pas de liste de photos dans `cours.md`), `dateCours` facultative, et `references` : `[{ "titre", "auteur", "date", "url", "consulte" }]`, seul `titre` obligatoire (`date` en texte libre, `url` en http ou https, `consulte` en AAAA-MM-JJ). Au moins une référence pour `sources`.
- `cours.md` :
  - avant le texte de chaque page : `<!-- page 2 -->` (repère pour la relecture, sans effet dans l’appli), tant que la mise au propre suit l’ordre des pages ;
  - la liste `<!-- photos : … -->` et les repères `<!-- photo : … -->` ne servent qu’à un chapitre qui a des photos dans `sources/` (la démo) ;
  - parties en `##`, sous-parties en `###`, jamais de `#` ; on garde la numérotation du cours (I, A, 1…) ;
  - l’ancre d’un titre est calculée : titre sans numérotation, sans accents, minuscules et tirets (« II. Les causes » → `les-causes`), « -2 » en cas de doublon. Changer un titre change son ancre : mettre à jour les `section` des cartes et du quiz ;
  - marqueurs : `[illisible]`, `[incertain : lecture 1 / lecture 2]`, `(en marge : …)` ;
  - stabilo : `==mot important==` (vert dans l’appli, désactivable dans Réglages). On n’ajoute que les `==`, jamais un mot changé : le texte sans les `==` reste identique. Dans un même texte (`**==mot==**`, pas `==**mot**==`), jamais dans un titre ni autour d’un marqueur. Peu de mots, comme au stabilo : notions, termes définis, procédés, noms, dates et formules clés du cours ;
  - encadrés : `:::a-retenir`, `:::definition[Terme]`, `:::exemple`, `:::methode`, `:::remarque`, `:::encadre[Titre]`, fermés par `:::` ;
  - formules `$…$` et `$$…$$` (seule dans son paragraphe, même sur une ligne, une formule `$$…$$` est centrée), tableaux Markdown ;
  - schéma dessiné : bloc ` ```mermaid ` suivi de « Schéma redessiné d’après la photo », sinon une description en une ou deux phrases.
- `fiche.md` : une partie par `##` ; `**Terme** : définition` pour ce qui se cache en mode révision ; `:::hors-cours … :::` à la fin, et seulement là. Un ou deux écrans de téléphone. Stabilo permis comme dans `cours.md`, dans la définition ou les listes, jamais sur le terme en gras ni dans `:::hors-cours`.
- `schemas.md` : `## Titre`, un bloc ` ```mermaid `, une légende facultative. Un à trois schémas, 15 éléments au plus, étiquettes courtes. Types : `mindmap`, `timeline`, `flowchart` (un cycle s’écrit en `flowchart` qui boucle : `cycle` n’existe pas dans Mermaid). Orientation verticale pour le téléphone : `flowchart TD`, `timeline TD` (le vérificateur prévient sinon).
- `flashcards.json` : `id`, `type` (definition, date, formule, notion, personnage, oeuvre, vocabulaire, autre), `recto`, `verso`, `section` (ancre de `cours.md`), `tags` facultatifs. 10 à 40 cartes, réponse en deux lignes au plus, pas de doublon ni de réponse devinable.
- `quiz.json` : `id`, `question`, `choix` (4), `bonneReponse` (indice à partir de 0, place variée), `explication` (une ou deux phrases, tirée du cours), `section`. 5 à 15 questions.
- `controle.json` (facultatif, questions rédigées des mini-contrôles) : `id`, `type` (restitution, explication, application, analyse), `consigne`, `attendus` (1 à 5 éléments de réponse attendus, un point chacun : l'élève coche ceux que sa réponse contient), `corrige` (réponse rédigée, Markdown et formules permis), `section`. 4 à 12 questions. Tout vient du cours, comme le quiz : une application reprend les données d'un exemple ou d'un exercice du cours, jamais un chiffre inventé ; une analyse porte sur une citation du cours. Les mots-clés du correcteur automatique (`cles`, pour chaque attendu et chaque verso de carte) sont calculés au build par `app/src/partage/correcteur.ts` : un attendu précis, avec les mots et les valeurs du cours, se corrige mieux qu'une formule vague. Un mini-contrôle prend aussi des questions courtes : le recto d'une carte, à compléter.
- `contenu/bac/` (espace Bac ; `bac` ne peut pas être un `id` de matière). Rien n’y vient d’ailleurs que du récapitulatif et des cours, et aucune modalité d’épreuve (durée, barème, nombre de textes) n’est affichée.
  - `francais.json` : `matiere`, `sources` (`[]`), `textes` et `oeuvres`.
  - Un texte : `id`, `numero`, `titre`, et s’ils sont écrits `auteur`, `oeuvre`, `objetEtude`, `parcours`, `chapitre`, `section`.
  - Une œuvre : `id`, `titre`, et s’ils sont écrits `auteur`, `objetEtude`, `parcours`, `nature`, `chapitre`, `resume`.
  - `titre`, `auteur` et `oeuvre` acceptent le Markdown en ligne (`*titre d’œuvre*`, `$…$`). `chapitre` : clé `<matiere>/<dossier>`. `section` : ancre de son `cours.md`. `resume` : ancre d’une partie `##` de sa `fiche.md`, ou `hors-cours` pour tout son bloc `:::hors-cours`.
  - `maths.json` : `matiere`, et `chapitres` (clés, dans l’ordre) seulement pour choisir ; par défaut, les chapitres de première de la matière. Le formulaire vient des cartes de type `formule`, les méthodes des encadrés `:::methode` des cours.
- Identifiants : toujours avec `npm run id -- <nombre>`, jamais à la main ; uniques dans tout le dépôt ; jamais modifiés une fois créés (la progression y est attachée).

## Photos

`/ajouter-cours` (`.claude/skills/ajouter-cours/SKILL.md`) traite `inbox/` : regroupement par chapitre, transcription, génération, vérification, commit, puis photos retirées d’`inbox/` (elles ne sont jamais gardées). Un PDF qui contient du texte : extraire le texte au lieu de le lire comme une image.
Outil : `npm run photos -- lister`, `apercu` (copies JPEG hors du dépôt pour regarder les photos, HEIC compris), `vider <fichiers>`. `ranger` (compression dans `sources/`) n’est plus utilisé : ces fichiers seraient ignorés par git.

## Commandes

- `npm run dev` : appli en local.
- `npm run verifier` : contrôle tout `contenu/` ; code de sortie 1 s’il y a une erreur. Les avertissements (dont les passages à vérifier) ne bloquent pas.
- `npm test` : tests Vitest. `npm run typecheck` : TypeScript.
- `npm run build` : vérificateur puis build dans `dist/` (s’arrête si le contenu a une erreur).
- `npm run captures` : captures Playwright à 375 et 1280 px, clair et sombre, dans `captures/` (ignoré par git). Les regarder après chaque grosse étape. `npx tsx scripts/captures.ts --sans-build --ecran=controle*` : seulement les écrans dont le nom commence ainsi, sur le `dist/` existant.
- `npm run hors-ligne` : vérifie avec Playwright que l’appli construite marche sans réseau, que le message de mise à jour fonctionne, et simule Cloudflare (module disparu, session Access expirée). À lancer après un changement de `scripts/pwa.ts`, de `MiseAJour.tsx`, de Mermaid ou des types de schémas.
- `npm run id -- 12` : douze identifiants neufs.
- `npm run photos -- lister` : contenu de `inbox/` (voir « Photos »).

Avant chaque commit : `npm run typecheck`, `npm test` et `npm run verifier` sans erreur.

## Code

- `app/src/partage/` : code commun au build et à l’appli (types, texte, couleurs). `FONDS` dans `couleurs.ts` doit rester synchronisé avec les variables CSS.
- `scripts/contenu/` : lecture et contrôle du contenu (Zod, remark, rehype, KaTeX, Mermaid via jsdom) et plugin Vite. L’appli importe `virtual:contenu` (index), `virtual:contenu/chapitre/<clé>` (détail chargé à la demande), `virtual:contenu/icones`, et à la demande `virtual:contenu/recherche` (écran Rechercher) et `virtual:contenu/bac` (espace Bac).
- Le Markdown est converti en HTML au build : l’appli ne charge ni remark ni KaTeX (seulement la feuille de style KaTeX si un chapitre a des formules). rehype-katex doit produire le HTML de la même version de KaTeX que cette feuille de style : `overrides` dans `package.json`, contrôlé par `tests/markdown.test.ts`. Mermaid se charge seulement sur les écrans qui en ont besoin.
- Hors connexion : `scripts/pwa.ts` (vite-plugin-pwa, Workbox). Le service worker garde dès la première visite l’appli, les chapitres, l’index de recherche, l’espace Bac et les seuls modules de Mermaid utiles à `flowchart`, `mindmap` et `timeline` (liste `MERMAID_UTILES`). Un autre type de schéma n’est gardé qu’après avoir été affiché une fois en ligne : l’ajouter à la liste s’il devient courant.
- Progression : un seul objet versionné dans localStorage (`revisions.progression`), avec migration (version 2 : état des textes du bac ; version 3 : notes des mini-contrôles) ; chaque accès est dans un try/catch.
- Mini-contrôles : écran `/controle` (`?chapitre=<clé>`, `?matiere=<id>` ou `?chapitres=<clé>,<clé>`), `app/src/ecrans/Controle.tsx` ; niveaux, composition, notation sur 20 et copie dans `app/src/etat/controle.ts` ; correcteur automatique dans `app/src/partage/correcteur.ts` (commun au build et à l'appli), texte pour « Faire corriger par Claude » dans `app/src/outils/claude.ts` (l'appli copie, l'élève colle : aucun envoi) ; blocs d'accès (onglet Quiz, page matière, Réviser, Progrès) dans `app/src/composants/MiniControle.tsx`. La copie en cours est dans localStorage (`revisions.controle`), hors de la progression et de l'export.
- CSS à variables, sans bibliothèque de composants. Mobile d’abord (375 px), mise en page ordinateur à partir de 1024 px, zones tactiles d’au moins 44 px, contrastes AA.

## Chapitre de démonstration

`contenu/demo/`, `sources/demo/` et l’entrée `demo` de `matieres.json` forment un chapitre de démonstration qui décrit l’appli elle-même (photos factices). À supprimer quand l’utilisateur le demande.

## Commits

En français. Pour un cours : « Cours : histoire-géo, La Révolution française (nouveau) » ou « (mis à jour) ».

## Déploiement

GitHub Pages (depuis le 14 décembre 2026) : `.github/workflows/pages.yml` construit l’appli à chaque push sur `main`, avec `BASE=/BAC-ET-COURS/`, et publie `dist/` (plus `404.html`, copie de l’appli) à `https://tonio103.github.io/BAC-ET-COURS/`. Cloudflare Workers reste possible (build sans `BASE`, à la racine). Étapes du côté de l’utilisateur, Cloudflare Access, coût et sources : `docs/deploiement.md`.

- Pousser sur `main`, c’est mettre en ligne : seulement avec l’accord de l’utilisateur.
- Adresse de base : jamais de chemin absolu écrit en dur dans l’appli. `import.meta.env.BASE_URL` dans l’appli, `base` dans `scripts/pwa.ts` (le service worker ne doit contenir que des expressions régulières, pas de fonctions qui dépendent de `base`). Après un changement de ces fichiers, essayer aussi un build avec `BASE=/BAC-ET-COURS/`.
- `wrangler.jsonc` : `name` doit rester identique au nom du projet dans Cloudflare. `.node-version` : Node 22.
- `app/public/_headers` : pas d’indexation ; `assets/` gardé un an (noms avec empreinte).
- Une adresse sans fichier renvoie `index.html`, même sous `/assets/` : le service worker refuse de garder du HTML à la place d’un module.
- Derrière Access : le manifeste se charge avec le cookie (`useCredentials`). Session expirée : carte « Connexion expirée » (`MiseAJour.tsx`) ; `/connexion` passe par le réseau, donc par Access, puis l’appli renvoie à l’accueil.
