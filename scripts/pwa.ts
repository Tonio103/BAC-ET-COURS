// Appli installable et utilisable hors connexion (cahier des charges, sections 2 et 10, étape 8).
// vite-plugin-pwa produit le manifeste et le service worker (Workbox).
//
// Ce que le service worker garde dès la première visite : l'appli, tous les chapitres, l'index de
// recherche, la feuille de style et les polices des formules, et les modules de Mermaid utiles à nos
// schémas (organigramme, carte mentale, frise). Les autres modules de Mermaid (une quarantaine de
// types de diagrammes, le moteur ELK) pèsent plusieurs mégaoctets et ne servent pas : ils ne sont
// gardés que s'ils sont un jour téléchargés. Les photos d'origine sont gardées une fois affichées.
import type { Plugin, Rollup } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Modules de Mermaid chargés à la demande dont nos schémas ont besoin. */
const MERMAID_UTILES = /^(flowDiagram|mindmap-definition|timeline-definition|render|dagre|cose-bilkent)-/;
const MERMAID_A_LA_DEMANDE = /[\\/]node_modules[\\/]mermaid[\\/]dist[\\/]chunks[\\/]/;
/** KaTeX en JavaScript ne sert qu'aux formules dans les schémas : celles des cours sont rendues au build. */
const KATEX_JS = /[\\/]node_modules[\\/]katex[\\/].*\.m?js$/;

function aGarder(chunk: Rollup.OutputChunk): boolean {
  const module = chunk.facadeModuleId ?? '';
  if (MERMAID_A_LA_DEMANDE.test(module)) return MERMAID_UTILES.test(module.split(/[\\/]/).pop() ?? '');
  return !KATEX_JS.test(module);
}

/**
 * Fichiers JavaScript et CSS à garder dès la première visite : ceux que l'appli importe, directement
 * ou à la demande, sans les modules de Mermaid et de KaTeX écartés plus haut.
 */
export function fichiersEssentiels(bundle: Rollup.OutputBundle): Set<string> {
  const chunks = new Map<string, Rollup.OutputChunk>();
  for (const sortie of Object.values(bundle)) if (sortie.type === 'chunk') chunks.set(sortie.fileName, sortie);
  const gardes = new Set<string>();
  const visiter = (fichier: string) => {
    const chunk = chunks.get(fichier);
    if (!chunk || gardes.has(fichier)) return;
    gardes.add(fichier);
    for (const css of chunk.viteMetadata?.importedCss ?? []) gardes.add(css);
    for (const ressource of chunk.viteMetadata?.importedAssets ?? []) gardes.add(ressource);
    for (const importe of chunk.imports) visiter(importe);
    for (const importe of chunk.dynamicImports) {
      const cible = chunks.get(importe);
      if (cible && aGarder(cible)) visiter(importe);
    }
  };
  for (const chunk of chunks.values()) if (chunk.isEntry) visiter(chunk.fileName);
  return gardes;
}

/** Expression régulière qui reconnaît un texte tel quel. */
function litteral(texte: string): string {
  return texte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** `base` : adresse de base de l'appli (« / », ou « /BAC-ET-COURS/ » sur GitHub Pages). */
export function pluginsPwa(base = '/'): Plugin[] {
  const b = litteral(base);
  let essentiels: Set<string> | null = null;
  const listeEssentiels: Plugin = {
    name: 'revisions-fichiers-essentiels',
    apply: 'build',
    generateBundle(_options, bundle) {
      essentiels = fichiersEssentiels(bundle);
    },
  };
  const pwa = VitePWA({
    registerType: 'prompt',
    injectRegister: false,
    // Derrière Cloudflare Access (docs/deploiement.md), le manifeste ne se charge qu'avec le cookie de
    // session : sans crossorigin="use-credentials", l'appli ne s'installerait pas sur l'écran d'accueil.
    useCredentials: true,
    includeAssets: ['apple-touch-icon.png'],
    manifest: {
      id: base,
      name: 'Révisions',
      short_name: 'Révisions',
      description: 'Mes cours, fiches, flashcards, schémas et quiz, même hors connexion.',
      lang: 'fr',
      dir: 'ltr',
      start_url: base,
      scope: base,
      display: 'standalone',
      background_color: '#F7F7F5',
      theme_color: '#F7F7F5',
      categories: ['education'],
      icons: [
        { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icone-masquable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        { src: 'icone.svg', sizes: 'any', type: 'image/svg+xml' },
      ],
    },
    workbox: {
      // Polices : seulement le format woff2, que lisent tous les navigateurs récents. Le manifeste
      // et ses icônes sont ajoutés par le plugin lui-même (includeManifestIcons, includeAssets).
      globPatterns: ['**/*.{html,js,css,woff2}'],
      globIgnores: ['sources/**'],
      manifestTransforms: [
        async (entrees) => {
          if (!essentiels) throw new Error('La liste des fichiers essentiels n’a pas été calculée.');
          const liste = essentiels;
          const manifest = entrees.filter((e) => !/\.(js|css)$/.test(e.url) || liste.has(e.url));
          return { manifest, warnings: [] };
        },
      ],
      // Les plus gros modules gardés (Mermaid) font environ 700 ko.
      maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
      navigateFallback: 'index.html',
      // /connexion va toujours au réseau : derrière Cloudflare Access, c'est là que l'élève se reconnecte
      // quand sa session a expiré (composants/MiseAJour.tsx).
      navigateFallbackDenylist: [new RegExp(`^${b}sources/`), new RegExp(`^${b}connexion$`)],
      cleanupOutdatedCaches: true,
      runtimeCaching: [
        {
          // Un module de Mermaid non gardé d'avance : gardé à son premier téléchargement.
          // Une expression régulière plutôt qu'une fonction : la fonction serait recopiée sans `base`.
          urlPattern: new RegExp(`^[^:]+://[^/]+${b}assets/`),
          handler: 'CacheFirst',
          options: {
            cacheName: 'revisions-modules',
            expiration: { maxEntries: 60, purgeOnQuotaError: true },
            plugins: [
              {
                // Après une mise en ligne, un module qui n'existe plus reçoit index.html (appli d'une seule
                // page, voir wrangler.jsonc) : ne pas garder cette page à la place du module.
                cacheWillUpdate: async ({ response }) =>
                  response.status === 200 && !(response.headers.get('content-type') ?? '').includes('text/html')
                    ? response
                    : null,
              },
            ],
          },
        },
        {
          // Photos et PDF d'origine : gardés une fois affichés.
          urlPattern: new RegExp(`^[^:]+://[^/]+${b}sources/`),
          handler: 'CacheFirst',
          options: {
            cacheName: 'revisions-photos',
            expiration: { maxEntries: 500, purgeOnQuotaError: true },
            cacheableResponse: { statuses: [200] },
          },
        },
      ],
    },
  });
  return [listeEssentiels, ...pwa];
}
