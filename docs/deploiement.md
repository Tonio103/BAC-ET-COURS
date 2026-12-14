# Mettre l’appli en ligne

Depuis le 14 décembre 2026, l’appli est publiée sur **GitHub Pages** (choix de l’utilisateur). Le guide Cloudflare, plus bas, reste valable si un jour l’appli doit être réservée à toi.

## GitHub Pages

Adresse : `https://tonio103.github.io/BAC-ET-COURS/`. L’adresse `https://tonio103.github.io/` seule ne mène à rien : GitHub Pages publie chaque dépôt dans un sous-dossier à son nom.

**Ce qui est prêt dans le dépôt**

- `.github/workflows/pages.yml` : à chaque push sur `main`, GitHub vérifie le contenu, construit l’appli (`npm run build`) et publie `dist/`.
- Le build reçoit `BASE=/BAC-ET-COURS/` : l’appli, son manifeste et son service worker vivent dans ce sous-dossier, et l’appli marche hors connexion comme sur Cloudflare.
- `404.html` est une copie de l’appli : un lien direct vers un chapitre, ou un rechargement, affiche le bon écran.
- La page demande aux moteurs de recherche de ne pas l’indexer (`<meta name="robots">`). Sur GitHub Pages, `_headers` ne sert à rien : c’est un réglage de Cloudflare.

**À faire une fois, de ton côté**

1. Sur GitHub, dans le dépôt : **Settings**, puis **Pages**.
2. Sous **Build and deployment**, dans **Source**, choisis **GitHub Actions** (et non « Deploy from a branch », qui publie les fichiers bruts et donne une page 404).
3. Dans l’onglet **Actions**, relance « Mise en ligne (GitHub Pages) » si elle a échoué avant ce réglage (**Re-run all jobs**), ou attends le prochain push sur `main`.

**À savoir**

- L’appli est visible par toute personne qui a l’adresse, comme le dépôt public. GitHub Pages ne permet pas de la réserver à toi sur un compte gratuit ; Cloudflare Access le permet (voir plus bas).
- Les étapes ci-dessus et le comportement de `404.html` viennent de ce que je sais de GitHub Pages, pas d’une lecture de sa documentation : docs.github.com était inaccessible pendant la session du 14 décembre 2026. Le fonctionnement sous `/BAC-ET-COURS/` a été essayé avec un serveur qui imite GitHub Pages (sous-dossier, `404.html`), en ligne et hors connexion, pas sur GitHub lui-même.
- Sur Cloudflare, rien ne change : sans `BASE`, l’appli est construite pour la racine du site.

# Mettre l’appli en ligne sur Cloudflare

L’appli est un site statique : `npm run build` produit le dossier `dist/`, et Cloudflare le sert tel quel, sans serveur à nous. Une fois le dépôt relié, chaque push sur la branche `main` reconstruit l’appli et la remet en ligne.

Ce guide suit la documentation de Cloudflare consultée les 8 et 9 décembre 2026 (sources en bas). Les noms des boutons sont ceux de cette documentation, en anglais comme dans le tableau de bord. Ils peuvent changer.

## Ce qui est déjà prêt dans le dépôt

- `wrangler.jsonc` : nom du projet (`bac-et-cours`), fichiers à servir (`dist/`), et réglage « appli d’une seule page » (une adresse comme `/bac/francais` renvoie l’appli, qui affiche le bon écran).
- `app/public/_headers`, copié dans `dist/` : pas d’indexation par les moteurs de recherche, et quelques protections courantes.
- `.node-version` : le build utilise Node 22, la version avec laquelle l’appli est testée.
- La branche `main`, qui contient tout le travail.

Cloudflare propose deux produits pour un site : Pages et Workers. On utilise Workers. Sa documentation le conseille pour tout nouveau site, et l’accès s’y restreint en une seule étape (partie 2).

## 1. Relier le dépôt à Cloudflare (une seule fois)

1. Dans le tableau de bord de Cloudflare, ouvre **Workers & Pages**, puis **Create application**.
2. Choisis **GitHub**. Si Cloudflare le demande, autorise-le à accéder à GitHub en suivant les étapes affichées. Si GitHub te laisse choisir les dépôts, ne coche que `BAC-ET-COURS`.
3. Choisis le dépôt `Tonio103/BAC-ET-COURS`.
4. Règle le projet :
   - nom du projet : `bac-et-cours`, exactement comme dans `wrangler.jsonc`, sinon le build échoue ;
   - commande de build (**Build command**) : `npm run build` ;
   - commande de déploiement (**Deploy command**) : laisse `npx wrangler deploy`, la valeur par défaut ;
   - dossier racine (**Root directory**) : laisse vide ;
   - si le formulaire propose une branche, choisis `main`.
5. Valide avec **Save and Deploy**. Cloudflare installe les dépendances, puis lance `npm run build` : le contenu est vérifié, l’appli est construite, puis mise en ligne.
6. Vérifie la branche de production dans **Settings** > **Build** > **Branch control**. Par défaut, Cloudflare prend la branche par défaut du dépôt GitHub, qui est encore `claude/zealous-heisenberg-hlbsnk` (je n’ai pas pu la changer depuis ma session). Choisis `main` dans la liste. Tu peux aussi faire de `main` la branche par défaut dans les réglages (**Settings**) du dépôt sur GitHub.

L’adresse a la forme `https://bac-et-cours.<ton-sous-domaine>.workers.dev`. Le sous-domaine est commun à toutes tes applis Cloudflare. Il se change dans **Workers & Pages**, avec **Change** à côté de **Your subdomain**.

Ensuite, rien à faire : chaque push sur `main` lance un build, puis la mise en ligne. L’historique des builds et leurs journaux sont sous l’onglet **Deployments** du projet, avec **View build history**.

Réglage facultatif : la case **Enable Preview Builds**, dans **Settings** > **Build** > **Branch control**. Si elle est cochée, chaque push sur une autre branche que `main` construit une version d’essai. Tu peux la décocher.

## 2. Réserver l’appli à toi (Cloudflare Access)

Sans protection, l’adresse `workers.dev` est publique : quelqu’un qui la connaît voit tes cours et tes photos. L’en-tête `noindex` empêche seulement les moteurs de recherche de la référencer.

### Ce que ça coûte

- Access fait partie de Cloudflare Zero Trust. L’offre gratuite de Zero Trust coûte 0 $, sans limite de durée, jusqu’à 50 utilisateurs. Tu seras le seul. L’offre payante suivante coûte 7 $ par utilisateur et par mois.
- À l’inscription à Zero Trust, Cloudflare demande de choisir une offre **et d’entrer un moyen de paiement**, même pour l’offre gratuite. Sa documentation précise que rien n’est facturé avec l’offre gratuite. Si tu n’as pas de carte, il faudra celle d’un parent, avec son accord.

### Mise en place

1. Active Zero Trust : dans le tableau de bord, ouvre **Zero Trust**. Choisis un nom d’équipe (un identifiant interne, qui doit être unique), puis l’offre **Free**, et entre le moyen de paiement.
2. Dans **Workers & Pages**, ouvre le projet `bac-et-cours`, onglet **Access**, puis **Protect this Worker behind Access**.
3. Choisis **All traffic**, pour protéger l’appli elle-même et pas seulement ses versions d’essai.
4. Dans **Authentication policy**, choisis **Cloudflare account** : seuls les membres de ton compte Cloudflare, donc toi, peuvent entrer.
5. Tu peux régler la durée de session à cette étape (voir plus bas).
6. Valide avec **Apply Access**.

Tu te connectes avec les identifiants de ton compte Cloudflare : c’est la méthode de connexion que Cloudflare installe d’office avec Zero Trust. Ce compte protège désormais tes cours : la documentation de Cloudflare demande d’y activer la double authentification.

Cette protection couvre toutes les adresses de l’appli : `workers.dev`, les versions d’essai et un éventuel nom de domaine à toi.

Autre façon de se connecter, facultative : un code reçu par e-mail (« One-time PIN »). La marche à suivre est dans la documentation (lien en bas).

### Te connecter moins souvent

Par défaut, la connexion dure 24 heures. Elle peut aller jusqu’à un mois, avec deux réglages :

- **Zero Trust** > **Access controls** > **Access settings** > **Set your global session duration** : combien de temps tu restes connecté à Cloudflare (de 15 minutes à un mois) ;
- **Zero Trust** > **Access controls** > **Applications** > ton appli > **Edit** > **Overview** > **Session Duration** : combien de temps l’appli t’est ouverte (jusqu’à un mois).

### Quand la connexion expire

L’appli continue de s’ouvrir avec ce qu’elle a gardé, comme hors connexion, mais elle ne reçoit plus les nouveaux cours. Elle affiche alors « Connexion expirée » avec un bouton **Se reconnecter**, qui passe par la page de connexion de Cloudflare puis revient à l’accueil.

## 3. Installer l’appli sur ton téléphone

Ouvre l’adresse de l’appli dans le navigateur du téléphone :

- iPhone : dans Safari, la commande d’ajout à l’écran d’accueil (« Add to Home Screen » en anglais) ;
- Android : dans Chrome, la commande d’installation, dans le menu du navigateur.

Une fois installée, l’appli marche hors connexion. Avec Access, installe-la après t’être connecté.

## Limites de l’offre gratuite

- Fichiers : 20 000 au plus par version de l’appli, 25 Mio au plus chacun. Les photos sont réduites à 1600 px de large, loin de cette limite.
- Les visites des fichiers sont gratuites et illimitées, et leur stockage ne coûte rien.
- Builds : 3 000 minutes par mois, 20 minutes au plus par build, un seul build à la fois.

## Si un build échoue

Le journal du build (**View build history**) donne le message d’erreur.

- « The name in your Wrangler configuration file (…) must match the name of your Worker » : le nom du projet dans Cloudflare doit être `bac-et-cours`.
- Erreur de contenu : `npm run build` lance d’abord le vérificateur, qui arrête tout si un chapitre a une erreur. `npm run verifier` donne le même message en local.
- « `npm ci` can only install packages when your package.json and package-lock.json … are in sync » : `package-lock.json` a été écrit par une version de npm plus récente que celle de Cloudflare (10.9.2 par défaut). J’ai vérifié le 9 décembre 2026 que l’installation passe avec npm 10.9.2. Si l’erreur apparaît plus tard, la documentation conseille d’ajouter dans `package.json` le champ `"packageManager": "npm@<version>"`, avec la version exacte que donne `npm -v` sur l’ordinateur qui a écrit `package-lock.json`.

## Publier une nouvelle version

Claude travaille sur une branche à lui (`claude/…`) et ne pousse sur `main` qu’avec ton accord. Pour mettre en ligne, demande-lui de « mettre sur main ».

## Ce qui n’a pas pu être vérifié

- Je n’ai pas accès à ton compte Cloudflare : ces étapes n’ont pas été faites pour de vrai, et les écrans peuvent différer un peu de la documentation.
- La configuration n’a pas été essayée avec Wrangler, l’outil de Cloudflare qui met l’appli en ligne : son installation dans le dépôt a été refusée pendant ma session. La commande de déploiement par défaut le télécharge elle-même.
- Le message « Connexion expirée » a été testé sur une simulation d’Access (`npm run hors-ligne`), pas avec Access lui-même.

## Sources

Documentation de Cloudflare (developers.cloudflare.com), consultée les 8 et 9 décembre 2026 :

- Cloudflare Pages (conseil de partir de Workers) : https://developers.cloudflare.com/pages/
- Builds (relier un dépôt, nom identique, historique) : https://developers.cloudflare.com/workers/ci-cd/builds/
- Configuration des builds (commandes, dossier racine) : https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
- Branches de build : https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/
- Image de build (Node, npm, `.node-version`, installation des dépendances) : https://developers.cloudflare.com/workers/ci-cd/builds/build-image/
- Dépannage des builds : https://developers.cloudflare.com/workers/ci-cd/builds/troubleshoot/
- Limites et prix des builds : https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/
- Appli d’une seule page : https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/
- En-têtes (`_headers`) : https://developers.cloudflare.com/workers/static-assets/headers/
- Facturation des fichiers statiques : https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- Limites de la plateforme : https://developers.cloudflare.com/workers/platform/limits/
- workers.dev : https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- Access pour Workers : https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- Mise en place de Zero Trust (nom d’équipe, moyen de paiement, double authentification) : https://developers.cloudflare.com/cloudflare-one/setup/
- Méthodes de connexion (identifiants Cloudflare par défaut) : https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/
- Connexion par code (One-time PIN) : https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/
- Durées de session : https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/

Tarifs de Zero Trust : https://www.cloudflare.com/plans/sase-zero-trust/ (consultée le 8 décembre 2026).

MDN, consultées les 8 et 9 décembre 2026 :

- Manifeste et `crossorigin="use-credentials"` : https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest
- Installation d’une appli web : https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing
