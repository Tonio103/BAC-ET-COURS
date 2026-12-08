import { describe, expect, it } from 'vitest';
import type { Rollup } from 'vite';
import { fichiersEssentiels } from '../scripts/pwa';

const MERMAID = '/projet/node_modules/mermaid/dist';

function chunk(fileName: string, options: { entree?: boolean; facade?: string; imports?: string[]; dynamiques?: string[]; css?: string[] } = {}) {
  return {
    type: 'chunk',
    fileName,
    name: fileName,
    isEntry: options.entree ?? false,
    facadeModuleId: options.facade ?? null,
    imports: options.imports ?? [],
    dynamicImports: options.dynamiques ?? [],
    viteMetadata: { importedCss: new Set(options.css ?? []), importedAssets: new Set<string>() },
  };
}

function bundle(...chunks: ReturnType<typeof chunk>[]): Rollup.OutputBundle {
  return Object.fromEntries(chunks.map((c) => [c.fileName, c])) as unknown as Rollup.OutputBundle;
}

describe('fichiers gardés dès la première visite (hors connexion)', () => {
  const b = bundle(
    chunk('assets/index.js', {
      entree: true,
      imports: ['assets/react.js'],
      dynamiques: ['assets/chapitre.js', 'assets/mermaid.core.js', 'assets/katex.min.js'],
      css: ['assets/index.css'],
    }),
    chunk('assets/react.js'),
    chunk('assets/chapitre.js', { facade: '/projet/virtual:contenu/chapitre/demo' }),
    chunk('assets/katex.min.js', { facade: '/projet/node_modules/katex/dist/katex.min.css', css: ['assets/katex.css'] }),
    chunk('assets/mermaid.core.js', {
      facade: `${MERMAID}/mermaid.core.mjs`,
      imports: ['assets/index.js'],
      dynamiques: ['assets/flowDiagram.js', 'assets/ganttDiagram.js', 'assets/katex.js', 'assets/render.js'],
    }),
    chunk('assets/flowDiagram.js', { facade: `${MERMAID}/chunks/mermaid.core/flowDiagram-JAYNFW54.mjs`, imports: ['assets/commun.js'] }),
    chunk('assets/ganttDiagram.js', {
      facade: `${MERMAID}/chunks/mermaid.core/ganttDiagram-3PRQTZWP.mjs`,
      imports: ['assets/commun.js', 'assets/gantt-seul.js'],
    }),
    chunk('assets/commun.js'),
    chunk('assets/gantt-seul.js'),
    chunk('assets/katex.js', { facade: '/projet/node_modules/katex/dist/katex.mjs' }),
    chunk('assets/render.js', {
      facade: `${MERMAID}/chunks/mermaid.core/render-VIF2ZAQL.mjs`,
      dynamiques: ['assets/dagre.js', 'assets/elk.js'],
    }),
    chunk('assets/dagre.js', { facade: `${MERMAID}/chunks/mermaid.core/dagre-KIHZ2IZ3.mjs` }),
    chunk('assets/elk.js', { facade: `${MERMAID}/chunks/mermaid.core/elk-O5DQBFGD.mjs` }),
  );
  const gardes = fichiersEssentiels(b);

  it('garde l’appli, ses styles, les chapitres et la feuille de style des formules', () => {
    for (const f of ['assets/index.js', 'assets/index.css', 'assets/react.js', 'assets/chapitre.js', 'assets/katex.min.js', 'assets/katex.css']) {
      expect(gardes, f).toContain(f);
    }
  });

  it('garde les modules de Mermaid utiles à nos schémas, et ce qu’ils importent', () => {
    for (const f of ['assets/mermaid.core.js', 'assets/flowDiagram.js', 'assets/commun.js', 'assets/render.js', 'assets/dagre.js']) {
      expect(gardes, f).toContain(f);
    }
  });

  it('laisse de côté les autres types de diagrammes, ELK et KaTeX en JavaScript', () => {
    for (const f of ['assets/ganttDiagram.js', 'assets/gantt-seul.js', 'assets/elk.js', 'assets/katex.js']) {
      expect(gardes, f).not.toContain(f);
    }
  });
});
