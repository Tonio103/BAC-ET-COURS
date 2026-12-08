/// <reference types="vite-plugin-pwa/react" />
/// <reference types="vite/client" />

// Modules virtuels fournis par scripts/contenu/plugin-vite.ts.
declare module 'virtual:contenu' {
  export const index: import('./partage/types').IndexContenu;
  export const charger: Record<string, () => Promise<{ default: import('./partage/types').ChapitreDetail }>>;
}

declare module 'virtual:contenu/recherche' {
  export const documents: import('./partage/types').DocumentRecherche[];
}

declare module 'virtual:contenu/bac' {
  const bac: import('./partage/types').DetailBac;
  export default bac;
}

declare module 'virtual:contenu/icones' {
  export const icones: Record<string, import('lucide-react').LucideIcon>;
}

/** Version de l'appli, lue dans package.json au build. */
declare const __VERSION__: string;
