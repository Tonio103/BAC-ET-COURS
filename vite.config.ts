import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pluginContenu } from './scripts/contenu/plugin-vite';
import { pluginsPwa } from './scripts/pwa';

const racine = path.dirname(fileURLToPath(import.meta.url));
const { version } = JSON.parse(readFileSync(path.join(racine, 'package.json'), 'utf8')) as { version: string };

export default defineConfig({
  root: path.join(racine, 'app'),
  publicDir: path.join(racine, 'app/public'),
  plugins: [react(), pluginContenu({ racine }), pluginsPwa()],
  define: {
    __VERSION__: JSON.stringify(version),
  },
  build: {
    outDir: path.join(racine, 'dist'),
    emptyOutDir: true,
    // Les gros fichiers sont des modules de Mermaid, téléchargés seulement à l'ouverture
    // d'un schéma (le moteur ELK, jamais utilisé par nos schémas, n'est jamais chargé).
    chunkSizeWarningLimit: 1600,
  },
  server: {
    fs: { allow: [racine] },
  },
});
