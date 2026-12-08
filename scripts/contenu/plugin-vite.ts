// Plugin Vite : met le contenu lu au build à disposition de l'appli sous forme de modules virtuels,
// sert les photos de sources/ pendant le développement et les copie dans dist/ au build.
//
//   virtual:contenu                 index (matières, chapitres, passages à vérifier) + chargeurs
//   virtual:contenu/chapitre/<clé>  détail d'un chapitre, chargé seulement quand on l'ouvre
//   virtual:contenu/icones          icônes Lucide des matières (seulement celles utilisées)
//   virtual:contenu/recherche       textes indexés par la recherche, chargés à l'ouverture de Rechercher
//   virtual:contenu/bac             espace Bac (textes, œuvres, méthodes, formules), chargé à son ouverture
import { cpSync, createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { lireContenu, nomComposantIcone, type MessageFichier, type ResultatLecture } from './lire';

export const MODULE_INDEX = 'virtual:contenu';
export const MODULE_ICONES = 'virtual:contenu/icones';
export const MODULE_RECHERCHE = 'virtual:contenu/recherche';
export const MODULE_BAC = 'virtual:contenu/bac';
export const PREFIXE_CHAPITRE = 'virtual:contenu/chapitre/';
const RESOLU = '\0';

const TYPES_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
};

export function formaterMessage(m: MessageFichier): string {
  return `${m.fichier}${m.ligne ? `:${m.ligne}` : ''} : ${m.message}`;
}

/** Module JavaScript qui recrée une valeur JSON (JSON.parse est plus rapide qu'un littéral objet). */
function moduleJson(valeur: unknown): string {
  return `JSON.parse(${JSON.stringify(JSON.stringify(valeur))})`;
}

export function pluginContenu({ racine }: { racine: string }): Plugin {
  const dossierContenu = path.join(racine, 'contenu');
  const dossierSources = path.join(racine, 'sources');
  let lecture: ResultatLecture | null = null;
  let enBuild = false;

  const lire = (): ResultatLecture => (lecture ??= lireContenu(racine));

  return {
    name: 'revisions:contenu',

    configResolved(config) {
      enBuild = config.command === 'build';
    },

    buildStart() {
      lecture = null;
      const erreurs = lire().messages.filter((m) => m.niveau === 'erreur');
      if (erreurs.length === 0) return;
      const liste = erreurs.map(formaterMessage).join('\n');
      if (enBuild) {
        this.error(`le contenu a ${erreurs.length} erreur(s), le build s’arrête :\n${liste}\nDétail : npm run verifier`);
      }
      this.warn(`le contenu a ${erreurs.length} erreur(s) :\n${liste}`);
    },

    resolveId(id) {
      if ([MODULE_INDEX, MODULE_ICONES, MODULE_RECHERCHE, MODULE_BAC].includes(id) || id.startsWith(PREFIXE_CHAPITRE)) {
        return RESOLU + id;
      }
      return null;
    },

    load(id) {
      if (!id.startsWith(`${RESOLU}${MODULE_INDEX}`)) return null;
      const { index, details, recherche, bac } = lire();
      const nom = id.slice(RESOLU.length);
      if (nom === MODULE_RECHERCHE) return `export const documents = ${moduleJson(recherche)};\n`;
      if (nom === MODULE_BAC) return `export default ${moduleJson(bac)};\n`;
      if (nom === MODULE_INDEX) {
        const chargeurs = Object.keys(details)
          .map((cle) => `  ${JSON.stringify(cle)}: () => import(${JSON.stringify(PREFIXE_CHAPITRE + cle)}),`)
          .join('\n');
        return `export const index = ${moduleJson(index)};\nexport const charger = {\n${chargeurs}\n};\n`;
      }
      if (nom === MODULE_ICONES) {
        const noms = [...new Set(index.matieres.map((m) => m.icone))];
        const composants = noms.map(nomComposantIcone);
        const entrees = noms.map((n, i) => `  ${JSON.stringify(n)}: ${composants[i]},`).join('\n');
        const imports = composants.length ? `import { ${composants.join(', ')} } from 'lucide-react';\n` : '';
        return `${imports}export const icones = {\n${entrees}\n};\n`;
      }
      const cle = nom.slice(PREFIXE_CHAPITRE.length);
      const detail = details[cle];
      if (!detail) this.error(`chapitre inconnu : ${cle}`);
      return `export default ${moduleJson(detail)};\n`;
    },

    configureServer(server) {
      server.watcher.add([dossierContenu, dossierSources]);
      const surChangement = (fichier: string) => {
        if (!fichier.startsWith(dossierContenu + path.sep) && !fichier.startsWith(dossierSources + path.sep)) return;
        lecture = null;
        const graphe = server.environments.client.moduleGraph;
        for (const [id, module] of graphe.idToModuleMap) {
          if (id.startsWith(`${RESOLU}${MODULE_INDEX}`)) graphe.invalidateModule(module);
        }
        const erreurs = lire().messages.filter((m) => m.niveau === 'erreur');
        for (const m of erreurs) server.config.logger.warn(`[contenu] ${formaterMessage(m)}`);
        server.ws.send({ type: 'full-reload' });
      };
      for (const evenement of ['add', 'change', 'unlink', 'unlinkDir'] as const) {
        server.watcher.on(evenement, surChangement);
      }

      // Photos d'origine : /sources/<matiere>/<chapitre>/<fichier>
      server.middlewares.use('/sources', (req, res, next) => {
        try {
          const brut = decodeURIComponent((req.url ?? '/').split('?')[0]);
          const chemin = path.resolve(dossierSources, `.${brut}`);
          if (!chemin.startsWith(dossierSources + path.sep)) return next();
          const type = TYPES_MIME[path.extname(chemin).toLowerCase()];
          if (!type || !existsSync(chemin) || !statSync(chemin).isFile()) return next();
          res.setHeader('Content-Type', type);
          res.setHeader('Cache-Control', 'no-cache');
          createReadStream(chemin).pipe(res);
        } catch {
          next();
        }
      });
    },

    writeBundle(options) {
      if (!options.dir || !existsSync(dossierSources)) return;
      cpSync(dossierSources, path.join(options.dir, 'sources'), {
        recursive: true,
        filter: (source) => !path.basename(source).startsWith('.'),
      });
    },
  };
}
