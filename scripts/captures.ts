// npm run captures : captures de chaque écran principal à 375 px et 1280 px, en clair et en sombre,
// dans captures/ (ignoré par git). Contrôle aussi l'accessibilité de chaque écran avec axe-core.
// Construit l'appli si dist/ n'existe pas, puis la sert avec « vite preview ».
//
// Options : --sans-build (utilise dist/ tel quel), --ecran=<nom> (un seul écran ; « controle* » : ceux
// dont le nom commence par « controle »).
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { preview } from 'vite';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dossier = path.join(racine, 'captures');
const options = new Set(process.argv.slice(2));
const ecranDemande = [...options].find((o) => o.startsWith('--ecran='))?.slice('--ecran='.length);
const demande = (nom: string) =>
  !ecranDemande || (ecranDemande.endsWith('*') ? nom.startsWith(ecranDemande.slice(0, -1)) : nom === ecranDemande);

interface Ecran {
  nom: string;
  url: string;
  /** Action avant la capture (ouvrir un panneau, faire défiler…). */
  preparer?: (page: Page) => Promise<void>;
  /** Capture de toute la hauteur de la page. */
  pleinePage?: boolean;
}

const CHAPITRE = '/m/demo/premiere-mode-d-emploi';
const QUIZ = `/quiz?chapitre=${encodeURIComponent('demo/premiere-mode-d-emploi')}`;

// Réponses justes et fausses du quiz de démonstration, pour répondre sans dépendre de l'ordre (mélangé).
const quizDemo = JSON.parse(
  readFileSync(path.join(racine, 'contenu/demo/premiere-mode-d-emploi/quiz.json'), 'utf8'),
) as { choix: string[]; bonneReponse: number }[];
const sansMarkdown = (t: string) => t.replace(/`/g, '').trim();
const JUSTES = new Set(quizDemo.map((q) => sansMarkdown(q.choix[q.bonneReponse])));
async function repondre(page: Page, juste: boolean) {
  const boutons = page.locator('.choix-quiz');
  for (let i = 0; i < (await boutons.count()); i++) {
    const texte = sansMarkdown(await boutons.nth(i).locator('.choix-texte').innerText());
    if (JUSTES.has(texte) === juste) {
      await boutons.nth(i).click();
      return;
    }
  }
  throw new Error('réponse introuvable');
}
const SESSION = `/session?mode=tout&chapitre=${encodeURIComponent('demo/premiere-mode-d-emploi')}`;
const CONTROLE = `/controle?chapitre=${encodeURIComponent('demo/premiere-mode-d-emploi')}`;

/** Mini-contrôle : choisit une réponse juste ou fausse au QCM affiché (ordre des réponses mélangé). */
async function repondreControle(page: Page, juste: boolean) {
  const choix = page.locator('label.controle-choix');
  for (let i = 0; i < (await choix.count()); i++) {
    const texte = sansMarkdown(await choix.nth(i).locator('.controle-choix-texte').innerText());
    if (JUSTES.has(texte) === juste) {
      await choix.nth(i).click();
      return;
    }
  }
  throw new Error('réponse introuvable');
}

/**
 * Passe le mini-contrôle de démonstration jusqu'à la question `arret` (toutes sans arrêt) : un QCM
 * faux, les autres justes ; la deuxième question à écrire (question courte ou rédigée) laissée sans
 * réponse. Ordre de la copie : les QCM, puis les questions courtes, puis les questions rédigées.
 */
async function passerControle(page: Page, arret = Infinity) {
  // La copie de l'écran précédent est encore là (même navigateur) : on l'efface depuis une page sans
  // l'appli (qui la réenregistrerait en se fermant), puis on revient sur un départ neuf.
  const adresse = page.url();
  await page.goto(new URL('icone.svg', adresse).href);
  await page.evaluate(() => localStorage.removeItem('revisions.controle'));
  await page.goto(adresse, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Commencer', exact: true }).click();
  let ecrites = 0;
  for (let i = 0; i < 40 && i < arret; i++) {
    await page.locator('.controle-question').waitFor();
    if (await page.locator('label.controle-choix').count()) {
      await repondreControle(page, i !== 1);
    } else if (++ecrites !== 2) {
      await page
        .getByLabel('Ta réponse')
        .fill('On efface les dossiers contenu/demo/ et sources/demo/.\nUne carte de la boîte 4 revient au bout de 14 jours.');
    }
    const suivante = page.getByRole('button', { name: 'Suivante', exact: true });
    if (!(await suivante.count())) break;
    if (i + 1 < arret) await suivante.click();
  }
}

/** Rend la copie, puis coche le premier attendu de chaque question rédigée jusqu'à la question `arret`. */
async function corrigerControle(page: Page, arret = Infinity) {
  await page.getByRole('button', { name: 'Rendre ma copie', exact: true }).first().click();
  const confirmation = page.getByRole('dialog', { name: 'Rendre ta copie ?' });
  // Une confirmation s'il reste des questions sans réponse, sinon la correction tout de suite.
  await Promise.race([confirmation.waitFor(), page.locator('.controle-attendus, .controle-retour').first().waitFor()]);
  if (await confirmation.isVisible()) await confirmation.getByRole('button', { name: 'Rendre ma copie' }).click();
  for (let i = 0; i < 40 && i < arret; i++) {
    await page.locator('.controle-question').waitFor();
    const cases = page.locator('.controle-attendus:not(:disabled) input[type="checkbox"]');
    if (await cases.count()) await cases.first().check();
    const suivante = page.getByRole('button', { name: 'Suivante', exact: true });
    if (!(await suivante.count())) break;
    if (i + 1 < arret) await suivante.click();
  }
}
const ECRANS: Ecran[] = [
  { nom: 'accueil', url: '/', pleinePage: true },
  { nom: 'matiere', url: '/m/demo', pleinePage: true },
  { nom: 'chapitre-fiche', url: `${CHAPITRE}/fiche`, pleinePage: true },
  {
    nom: 'chapitre-fiche-cachee',
    url: `${CHAPITRE}/fiche`,
    preparer: async (page) => {
      await page.getByRole('switch', { name: 'Cacher les définitions' }).check();
    },
  },
  { nom: 'chapitre-cours', url: `${CHAPITRE}/cours`, pleinePage: true },
  {
    nom: 'chapitre-cours-passage',
    url: `${CHAPITRE}/cours`,
    preparer: async (page) => {
      await page.locator('mark.a-verifier').first().click();
      await page.getByRole('dialog').waitFor();
    },
  },
  {
    nom: 'chapitre-menu',
    url: `${CHAPITRE}/cours`,
    preparer: async (page) => {
      await page.getByRole('button', { name: 'Plus d’actions' }).click();
    },
  },
  { nom: 'chapitre-photo', url: `${CHAPITRE}/cours?photo=0` },
  { nom: 'chapitre-schemas', url: `${CHAPITRE}/schemas`, pleinePage: true },
  { nom: 'chapitre-schema-plein', url: `${CHAPITRE}/schemas?schema=2` },
  {
    nom: 'chapitre-schema-zoome',
    url: `${CHAPITRE}/schemas?schema=0`,
    preparer: async (page) => {
      await page.getByRole('button', { name: 'Zoomer', exact: true }).click();
      await page.getByRole('button', { name: 'Zoomer', exact: true }).click();
    },
  },
  { nom: 'chapitre-cartes', url: `${CHAPITRE}/cartes`, pleinePage: true },
  // Avant « session-fin », qui répond à toutes les cartes (la progression reste d'un écran à l'autre).
  { nom: 'reviser', url: '/reviser', pleinePage: true },
  {
    nom: 'reviser-choix',
    url: '/reviser',
    pleinePage: true,
    preparer: async (page) => {
      // La liste de la démonstration, pas la première de la page : les autres matières restent repliées.
      const bouton = page.getByRole('button', { name: 'Choisir des chapitres de Démonstration' });
      await bouton.click();
      const liste = await bouton.getAttribute('aria-controls');
      await page.locator(`[id="${liste}"] input`).first().check();
    },
  },
  { nom: 'session-recto', url: SESSION },
  {
    nom: 'session-verso',
    url: SESSION,
    preparer: async (page) => {
      await page.getByRole('button', { name: 'Afficher la réponse' }).click();
      await page.getByRole('group', { name: 'Ta réponse' }).waitFor();
      await page.waitForTimeout(400); // fin du fondu
    },
  },
  {
    nom: 'session-cours',
    url: SESSION,
    preparer: async (page) => {
      await page.getByRole('button', { name: 'Afficher la réponse' }).click();
      await page.getByRole('button', { name: 'Voir dans le cours' }).click();
      await page.getByRole('dialog').waitFor();
    },
  },
  {
    nom: 'session-fin',
    url: SESSION,
    preparer: async (page) => {
      // Répond à toutes les cartes au clavier : « Su », sauf une sur trois « Raté ».
      for (let i = 0; i < 60 && !(await page.locator('.session-fin').count()); i++) {
        await page.keyboard.press('Space');
        await page.keyboard.press(i % 3 === 1 ? 'Digit1' : 'Digit3');
      }
    },
  },
  {
    nom: 'reviser-apres-session',
    url: SESSION,
    pleinePage: true,
    preparer: async (page) => {
      // Une carte sur deux ratée : le chapitre passe dans « À retravailler ».
      for (let i = 0; i < 60 && !(await page.locator('.session-fin').count()); i++) {
        await page.keyboard.press('Space');
        await page.keyboard.press(i % 2 === 0 ? 'Digit1' : 'Digit3');
      }
      await page.goto(new URL('/reviser', page.url()).href, { waitUntil: 'networkidle' });
    },
  },
  { nom: 'chapitre-quiz', url: `${CHAPITRE}/quiz` },
  { nom: 'quiz-question', url: QUIZ },
  {
    nom: 'quiz-reponse',
    url: QUIZ,
    pleinePage: true,
    preparer: async (page) => {
      await repondre(page, false);
      await page.waitForSelector('.quiz-retour');
    },
  },
  {
    nom: 'quiz-cours',
    url: QUIZ,
    preparer: async (page) => {
      await repondre(page, false);
      await page.getByRole('button', { name: 'Voir dans le cours' }).click();
      await page.waitForSelector('dialog.feuille[open]');
    },
  },
  {
    nom: 'quiz-fin',
    url: QUIZ,
    pleinePage: true,
    preparer: async (page) => {
      // Deux erreurs, le reste juste.
      for (let i = 0; i < 20 && !(await page.locator('.quiz-fin').count()); i++) {
        await repondre(page, i >= 2);
        await page.waitForSelector('.quiz-retour');
        await page.keyboard.press('Enter');
      }
      await page.waitForSelector('.quiz-fin');
    },
  },
  // Mini-contrôle : départ, un QCM, une question rédigée, la copie, la correction et la note.
  { nom: 'controle-depart', url: CONTROLE, pleinePage: true },
  { nom: 'controle-matiere', url: '/controle?matiere=demo', pleinePage: true },
  {
    nom: 'controle-qcm',
    url: CONTROLE,
    preparer: async (page) => {
      await passerControle(page, 1);
    },
  },
  {
    nom: 'controle-courte',
    url: CONTROLE,
    preparer: async (page) => {
      // Les cinq QCM de la démonstration, puis au moins cinq questions courtes.
      await passerControle(page, 7);
    },
  },
  {
    nom: 'controle-redigee',
    url: CONTROLE,
    preparer: async (page) => {
      // La dernière question est toujours une question rédigée.
      await passerControle(page);
    },
  },
  {
    nom: 'controle-copie',
    url: CONTROLE,
    preparer: async (page) => {
      await passerControle(page, 4);
      if (await page.getByRole('button', { name: 'Voir toute la copie' }).isVisible()) {
        await page.getByRole('button', { name: 'Voir toute la copie' }).click();
        await page.getByRole('dialog').waitFor();
      }
    },
  },
  {
    nom: 'controle-rendre',
    url: CONTROLE,
    preparer: async (page) => {
      await passerControle(page);
      await page.getByRole('button', { name: 'Rendre ma copie', exact: true }).first().click();
      await page.getByRole('dialog').waitFor();
    },
  },
  {
    nom: 'controle-correction-qcm',
    url: CONTROLE,
    pleinePage: true,
    preparer: async (page) => {
      await passerControle(page);
      await corrigerControle(page, 2);
    },
  },
  {
    nom: 'controle-correction-courte',
    url: CONTROLE,
    pleinePage: true,
    preparer: async (page) => {
      await passerControle(page);
      await corrigerControle(page, 7);
    },
  },
  {
    nom: 'controle-correction',
    url: CONTROLE,
    pleinePage: true,
    preparer: async (page) => {
      await passerControle(page);
      await corrigerControle(page);
    },
  },
  {
    nom: 'controle-claude',
    url: CONTROLE,
    preparer: async (page) => {
      await passerControle(page);
      await corrigerControle(page);
      await page.getByRole('button', { name: 'Faire corriger cette réponse par Claude' }).click();
      await page.getByRole('dialog', { name: 'Faire corriger par Claude' }).waitFor();
    },
  },
  {
    nom: 'controle-cours',
    url: CONTROLE,
    preparer: async (page) => {
      await passerControle(page);
      await corrigerControle(page, 8);
      await page.getByRole('button', { name: 'Voir dans le cours' }).first().click();
      await page.waitForSelector('dialog.feuille[open]');
    },
  },
  {
    nom: 'controle-note',
    url: CONTROLE,
    pleinePage: true,
    preparer: async (page) => {
      await passerControle(page);
      await corrigerControle(page);
      await page.getByRole('button', { name: 'Voir ma note', exact: true }).first().click();
      await page.locator('.controle-note').waitFor();
    },
  },
  // Après le mini-contrôle : l'onglet Quiz et Progrès montrent la note.
  { nom: 'chapitre-quiz-controle', url: `${CHAPITRE}/quiz`, pleinePage: true },
  // Après les sessions et les quiz : Progrès montre leur activité.
  { nom: 'rechercher', url: '/rechercher' },
  {
    nom: 'rechercher-resultats',
    url: '/rechercher?q=cartes',
    pleinePage: true,
    preparer: async (page) => {
      await page.locator('#groupe-passages').waitFor();
    },
  },
  {
    nom: 'rechercher-arrivee',
    url: '/rechercher?q=cartes',
    preparer: async (page) => {
      await page.locator('section[aria-labelledby="groupe-passages"] .resultat').first().click();
      // Les résultats de la recherche ont aussi des <mark class="surlignage"> : attendre ceux du cours.
      await page.locator('.contenu-html mark.surlignage').first().waitFor();
    },
  },
  { nom: 'progres', url: '/progres', pleinePage: true },
  { nom: 'reglages', url: '/reglages', pleinePage: true },
  {
    nom: 'reglages-date',
    url: '/reglages',
    preparer: async (page) => {
      await page.getByRole('button', { name: 'Ajouter une date' }).click();
      await page.getByRole('dialog', { name: 'Nouvelle date' }).getByLabel('Nom').fill('Contrôle d’histoire');
    },
  },
  {
    nom: 'reglages-reinitialiser',
    url: '/reglages',
    preparer: async (page) => {
      await page.getByRole('button', { name: 'Réinitialiser la progression' }).click();
      await page.getByRole('dialog').waitFor();
    },
  },
  // Sans contenu/bac/ : les écrans disent ce qui les remplira.
  { nom: 'bac', url: '/bac', pleinePage: true },
  { nom: 'bac-francais', url: '/bac/francais', pleinePage: true },
  { nom: 'bac-maths', url: '/bac/maths', pleinePage: true },
  { nom: 'a-verifier', url: '/a-verifier', pleinePage: true },
  { nom: 'introuvable', url: '/m/inconnue' },
];

const FORMATS = [
  { nom: 'mobile', largeur: 375, hauteur: 812 },
  { nom: 'ordinateur', largeur: 1280, hauteur: 800 },
] as const;
const THEMES = ['clair', 'sombre'] as const;

if (!options.has('--sans-build') || !existsSync(path.join(racine, 'dist', 'index.html'))) {
  console.log('Build de l’appli…');
  execSync('npm run build --silent', { cwd: racine, stdio: 'inherit' });
}

// Avec --ecran, on garde les captures des autres écrans.
if (!ecranDemande) rmSync(dossier, { recursive: true, force: true });
mkdirSync(dossier, { recursive: true });

const serveur = await preview({
  configFile: path.join(racine, 'vite.config.ts'),
  preview: { port: 4317, strictPort: false, open: false },
  logLevel: 'silent',
});
const adresse = serveur.resolvedUrls?.local[0]?.replace(/\/$/, '') ?? 'http://localhost:4317';

const navigateur = await chromium.launch();
const rapport: string[] = [];
let problemes = 0;

try {
  for (const format of FORMATS) {
    for (const theme of THEMES) {
      const contexte = await navigateur.newContext({
        viewport: { width: format.largeur, height: format.hauteur },
        deviceScaleFactor: 1,
        colorScheme: theme === 'sombre' ? 'dark' : 'light',
        locale: 'fr-FR',
        reducedMotion: 'reduce',
        // Sans service worker : son annonce « marche hors connexion » changerait les captures (voir npm run hors-ligne).
        serviceWorkers: 'block',
      });
      // Hasard reproductible (ordre des questions et des réponses) : les captures ne changent pas d'une fois à l'autre.
      await contexte.addInitScript(() => {
        let x = 42;
        Math.random = () => {
          x = (x * 1_103_515_245 + 12_345) % 2_147_483_648;
          return x / 2_147_483_648;
        };
      });
      for (const ecran of ECRANS.filter((e) => demande(e.nom))) {
        const page = await contexte.newPage();
        const erreurs: string[] = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        page.on('console', (m) => {
          if (m.type() === 'error') erreurs.push(m.text());
        });
        await page.goto(`${adresse}${ecran.url}`, { waitUntil: 'networkidle' });
        // Les schémas Mermaid se dessinent après le chargement : on attend la fin du dessin.
        await page.waitForFunction(() => !document.querySelector('.schema-attente'), null, { timeout: 15000 });
        await ecran.preparer?.(page);
        await page.waitForTimeout(250);
        const fichier = `${ecran.nom}-${format.nom}-${theme}.png`;
        await page.screenshot({ path: path.join(dossier, fichier), fullPage: ecran.pleinePage ?? false });

        // Débordement horizontal : rien ne doit dépasser la largeur de l'écran.
        const deborde = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
        const lignes = [
          ...axe.violations.map(
            (v) => `axe ${v.id} (${v.impact}) : ${v.help} [${v.nodes.length}] ${v.nodes[0]?.target.join(' ')}`,
          ),
          ...(deborde ? ['la page déborde en largeur'] : []),
          ...erreurs.map((e) => `console : ${e}`),
        ];
        problemes += lignes.length;
        rapport.push(`${fichier}${lignes.length ? `\n  ${lignes.join('\n  ')}` : ' : ok'}`);
        await page.close();
      }
      await contexte.close();
    }
  }
} finally {
  await navigateur.close();
  await new Promise<void>((resolve) => serveur.httpServer.close(() => resolve()));
}

writeFileSync(path.join(dossier, 'rapport.txt'), `${rapport.join('\n')}\n`);
console.log(rapport.join('\n'));
console.log(`\nCaptures dans captures/ ; ${problemes === 0 ? 'aucun problème détecté.' : `${problemes} problème(s) à regarder.`}`);
