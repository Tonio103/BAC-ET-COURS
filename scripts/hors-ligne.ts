// npm run hors-ligne : vérifie avec Playwright que l'appli construite marche sans réseau après une
// première visite (écrans, schémas, recherche, photo déjà vue) et que le message « Nouvelle version
// disponible » apparaît puis installe la nouvelle version. Simule aussi deux cas propres à Cloudflare
// (docs/deploiement.md) : un module disparu après une mise en ligne, qui reçoit index.html, et une
// session Cloudflare Access expirée. Code de sortie 1 si un point échoue.
//
// Option : --sans-build (utilise dist/ tel quel).
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview, type Plugin } from 'vite';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const options = new Set(process.argv.slice(2));
if (!options.has('--sans-build') || !existsSync(path.join(racine, 'dist', 'sw.js'))) {
  console.log('Build de l’appli…');
  execSync('npm run build --silent', { cwd: racine, stdio: 'inherit' });
}

const CHAPITRE = '/m/demo/premiere-mode-d-emploi';
let echecs = 0;
const noter = (nom: string, reussi: boolean, detail = '') => {
  if (!reussi) echecs++;
  console.log(`${reussi ? 'ok    ' : 'ÉCHEC '} ${nom}${detail ? ` (${detail})` : ''}`);
};

// Simulations de Cloudflare, sur le serveur local.
const simulation = { access: false, requetes: [] as string[] };
const PAGE_ACCESS = 'https://equipe-exemple.cloudflareaccess.com/cdn-cgi/access/login/revisions';
const simulerCloudflare: Plugin = {
  name: 'simuler-cloudflare',
  configurePreviewServer(serveurLocal) {
    serveurLocal.middlewares.use((requete, reponse, suite) => {
      // Session Access expirée : toute requête est renvoyée vers la page de connexion d'Access.
      if (simulation.access) {
        simulation.requetes.push(requete.url ?? '');
        reponse.statusCode = 302;
        reponse.setHeader('Location', PAGE_ACCESS);
        reponse.end();
        return;
      }
      // Appli d'une seule page (wrangler.jsonc) : un fichier absent reçoit index.html.
      if (requete.url?.startsWith('/assets/absent-')) {
        reponse.statusCode = 200;
        reponse.setHeader('Content-Type', 'text/html');
        reponse.end(readFileSync(path.join(racine, 'dist', 'index.html')));
        return;
      }
      suite();
    });
  },
};

const serveur = await preview({
  configFile: path.join(racine, 'vite.config.ts'),
  plugins: [simulerCloudflare],
  preview: { port: 4318, strictPort: false, open: false },
  logLevel: 'silent',
});
const adresse = serveur.resolvedUrls?.local[0]?.replace(/\/$/, '') ?? 'http://localhost:4318';
const navigateur = await chromium.launch();
const fichierSw = path.join(racine, 'dist', 'sw.js');
const swOriginal = readFileSync(fichierSw, 'utf8');

try {
  const contexte = await navigateur.newContext({ viewport: { width: 375, height: 812 }, locale: 'fr-FR', reducedMotion: 'reduce' });
  const page = await contexte.newPage();
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(e.message));

  // Première visite : le service worker s'installe et garde les fichiers essentiels.
  await page.goto(`${adresse}/`, { waitUntil: 'networkidle' });
  noter(
    'annonce « marche hors connexion »',
    await page
      .locator('.annonce', { hasText: 'hors connexion' })
      .waitFor({ timeout: 20_000 })
      .then(() => true)
      .catch(() => false),
  );
  // Une photo affichée en ligne est gardée.
  await page.goto(`${adresse}${CHAPITRE}/cours?photo=0`, { waitUntil: 'networkidle' });
  await page.locator('.visionneuse img').waitFor();

  await contexte.setOffline(true);
  const ecrans: [string, string][] = [
    ['/', 'h1'],
    ['/m/demo', 'h1'],
    [`${CHAPITRE}/fiche`, '.contenu-html'],
    [`${CHAPITRE}/cours`, '.katex'],
    [`${CHAPITRE}/cartes`, '.liste-cartes'],
    ['/reviser', 'h1'],
    ['/progres', '.calendrier'],
    ['/reglages', '.reglages'],
    ['/bac', '.bac-tuiles'],
    // Liste des textes si contenu/bac/francais.json existe, message d'attente sinon.
    ['/bac/francais', '.bac-textes, .etat-vide'],
  ];
  for (const [chemin, selecteur] of ecrans) {
    await page.goto(`${adresse}${chemin}`, { waitUntil: 'load' }).catch(() => {});
    noter(
      `hors connexion : ${chemin}`,
      await page
        .locator(selecteur)
        .first()
        .waitFor({ timeout: 8_000 })
        .then(() => true)
        .catch(() => false),
    );
  }
  noter('bandeau « Hors ligne »', await page.locator('.bandeau-etat', { hasText: 'Hors ligne' }).isVisible());

  await page.goto(`${adresse}${CHAPITRE}/schemas`, { waitUntil: 'load' });
  // Le chapitre se charge, puis chaque schéma attend son dessin (ou affiche une erreur).
  await page.locator('.schema, .schema-attente, .schema-erreur').first().waitFor({ timeout: 10_000 }).catch(() => {});
  await page.waitForFunction(() => !document.querySelector('.schema-attente'), null, { timeout: 20_000 }).catch(() => {});
  const schemas = await page.evaluate(() => ({
    dessins: document.querySelectorAll('.schema svg').length,
    erreurs: document.querySelectorAll('.schema-erreur').length,
  }));
  noter('hors connexion : schémas dessinés', schemas.dessins > 0 && schemas.erreurs === 0, JSON.stringify(schemas));

  await page.goto(`${adresse}/rechercher?q=cartes`, { waitUntil: 'load' });
  noter(
    'hors connexion : recherche',
    await page
      .locator('.resultat')
      .first()
      .waitFor({ timeout: 8_000 })
      .then(() => true)
      .catch(() => false),
  );

  // Mini-contrôle : le sujet se compose et une réponse s'écrit sans réseau.
  await page.goto(`${adresse}/controle?chapitre=${encodeURIComponent('demo/premiere-mode-d-emploi')}`, {
    waitUntil: 'load',
  });
  const controle = await page
    .getByRole('button', { name: 'Commencer', exact: true })
    .click({ timeout: 8_000 })
    .then(() => page.locator('.controle-carte').first().waitFor({ timeout: 8_000 }))
    .then(() => true)
    .catch(() => false);
  noter('hors connexion : mini-contrôle', controle);
  await page.evaluate(() => localStorage.removeItem('revisions.controle')).catch(() => {});

  await page.goto(`${adresse}${CHAPITRE}/cours?photo=0`, { waitUntil: 'load' });
  const largeur = await page
    .locator('.visionneuse img')
    .evaluate(
      (img: HTMLImageElement) =>
        new Promise<number>((resolve) => {
          if (img.complete) resolve(img.naturalWidth);
          img.addEventListener('load', () => resolve(img.naturalWidth));
          img.addEventListener('error', () => resolve(0));
        }),
    )
    .catch(() => 0);
  noter('hors connexion : photo déjà affichée', largeur > 0);
  await contexte.setOffline(false);

  // Nouvelle version : un autre service worker est publié.
  await page.goto(`${adresse}/`, { waitUntil: 'networkidle' });
  writeFileSync(fichierSw, `${swOriginal}\n// essai de mise à jour ${Date.now()}\n`);
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration())?.update();
  });
  const message = page.locator('.mise-a-jour');
  noter(
    'message « Nouvelle version disponible »',
    await message
      .waitFor({ timeout: 20_000 })
      .then(() => true)
      .catch(() => false),
  );
  if (await message.isVisible()) {
    await Promise.all([page.waitForEvent('load', { timeout: 20_000 }), message.getByRole('button', { name: 'Recharger' }).click()]);
    await page.waitForLoadState('networkidle');
    const apres = await page.evaluate(async () => ({
      enAttente: Boolean((await navigator.serviceWorker.getRegistration())?.waiting),
      message: Boolean(document.querySelector('.mise-a-jour')),
    }));
    noter('« Recharger » installe la nouvelle version', !apres.enAttente && !apres.message, JSON.stringify(apres));
  }

  // Après une mise en ligne, un module disparu reçoit index.html : il ne doit pas être gardé à sa place.
  const moduleAbsent = await page.evaluate(async () => {
    const reponse = await fetch('/assets/absent-essai.js');
    const cache = await caches.open('revisions-modules');
    return { type: reponse.headers.get('content-type'), garde: Boolean(await cache.match('/assets/absent-essai.js')) };
  });
  noter('module disparu : index.html n’est pas gardé à sa place', !moduleAbsent.garde, JSON.stringify(moduleAbsent));

  // Session Cloudflare Access expirée : l'appli s'ouvre depuis le cache et propose de se reconnecter.
  simulation.access = true;
  await page.goto(`${adresse}/`, { waitUntil: 'load' });
  const carte = page.locator('.connexion-expiree');
  noter(
    'session Access expirée : message « Se reconnecter »',
    await carte
      .waitFor({ timeout: 10_000 })
      .then(() => true)
      .catch(() => false),
  );
  if (await carte.isVisible()) {
    // Le lien doit aller au réseau (donc à Access), pas au cache du service worker. La page de connexion
    // elle-même n'existe pas ici : le navigateur affiche une erreur, sans importance pour le test.
    simulation.requetes.length = 0;
    const versAccess = page
      .waitForRequest((r) => r.url().startsWith(PAGE_ACCESS), { timeout: 10_000 })
      .then(() => true)
      .catch(() => false);
    await carte.getByRole('link', { name: 'Se reconnecter' }).click();
    const parAccess = await versAccess;
    noter(
      '« Se reconnecter » passe par le réseau, donc par Access',
      simulation.requetes.includes('/connexion') && parAccess,
      JSON.stringify({ reseau: simulation.requetes.includes('/connexion'), pageAccess: parAccess }),
    );
  }
  // Après la connexion, Access ramène à /connexion, qui renvoie à l'accueil.
  simulation.access = false;
  await page.goto(`${adresse}/connexion`, { waitUntil: 'load' });
  await page.waitForURL(`${adresse}/`, { timeout: 10_000 }).catch(() => {});
  await page.locator('h1').first().waitFor({ timeout: 10_000 }).catch(() => {});
  const retour = await page.evaluate(() => ({
    chemin: location.pathname,
    message: Boolean(document.querySelector('.connexion-expiree')),
  }));
  noter('retour de connexion : accueil, sans message', retour.chemin === '/' && !retour.message, JSON.stringify(retour));

  noter('aucune erreur dans la page', erreurs.length === 0, erreurs.join(' | '));
  await contexte.close();
} finally {
  writeFileSync(fichierSw, swOriginal);
  await navigateur.close();
  await new Promise<void>((resolve) => serveur.httpServer.close(() => resolve()));
}

console.log(echecs === 0 ? '\nHors connexion : tout va bien.' : `\n${echecs} point(s) en échec.`);
process.exit(echecs === 0 ? 0 : 1);
