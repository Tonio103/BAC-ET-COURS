// Vérification des schémas Mermaid sous Node, sans navigateur.
// Mermaid a besoin d'un DOM même pour analyser un schéma : on en simule un avec jsdom.
// À n'utiliser que dans un processus à part (le vérificateur), jamais dans le serveur Vite,
// parce que les variables globales window et document y gêneraient d'autres outils.

type Mermaid = typeof import('mermaid').default;

let chargement: Promise<Mermaid> | null = null;

function chargerMermaid(): Promise<Mermaid> {
  chargement ??= (async () => {
    const { JSDOM } = await import('jsdom');
    const { window } = new JSDOM('');
    const globales = globalThis as Record<string, unknown>;
    globales.window ??= window;
    globales.document ??= window.document;
    const { default: mermaid } = await import('mermaid');
    mermaid.initialize({ startOnLoad: false });
    return mermaid;
  })();
  return chargement;
}

export type VerificationMermaid =
  | { ok: true; type: string; elements: number | null }
  | { ok: false; erreur: string };

/** Quelques lignes utiles d'une erreur Mermaid (la première ligne seule est souvent trop vague). */
function resumerErreur(e: unknown): string {
  const texte = e instanceof Error ? e.message : String(e);
  if (/No diagram type detected/i.test(texte)) {
    return 'type de schéma inconnu (première ligne attendue : mindmap, timeline, flowchart…)';
  }
  return texte
    .split('\n')
    .map((l) => l.trimEnd())
    .filter(Boolean)
    .slice(0, 4)
    .join(' / ');
}

/** Nombre d'éléments du schéma (nœuds, événements), si on sait le compter pour ce type. */
function compterElements(diagramme: { type: string; db: Record<string, unknown> }): number | null {
  const db = diagramme.db as Record<string, (() => unknown) | undefined>;
  try {
    if (typeof db.getVertices === 'function') {
      const sommets = db.getVertices() as Map<string, unknown> | Record<string, unknown>;
      return sommets instanceof Map ? sommets.size : Object.keys(sommets).length;
    }
    if (typeof db.getMindmap === 'function') {
      type Noeud = { children?: Noeud[] };
      const compter = (n: Noeud | null | undefined): number =>
        n ? 1 + (n.children ?? []).reduce((s, e) => s + compter(e), 0) : 0;
      return compter(db.getMindmap() as Noeud);
    }
    if (typeof db.getTasks === 'function' && diagramme.type === 'timeline') {
      const taches = db.getTasks() as { events?: string[] }[];
      return taches.reduce((s, t) => s + 1 + (t.events?.length ?? 0), 0);
    }
  } catch {
    // Compter n'est qu'une aide : on s'abstient plutôt que d'échouer.
  }
  return null;
}

/** Analyse un schéma Mermaid : type reconnu et nombre d'éléments, ou message d'erreur. */
/**
 * Conseil pour le téléphone : un schéma large, réduit à la largeur de l'écran, devient illisible.
 * Les organigrammes et les frises se lisent mieux de haut en bas.
 */
export function conseilLargeur(code: string, elements: number | null): string | null {
  const entete = code.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('%%')) ?? '';
  const n = elements ?? 0;
  if (/^(flowchart|graph)\s+(LR|RL)\b/i.test(entete) && n > 3) {
    return 'organigramme de gauche à droite, trop large sur téléphone : écrire « flowchart TD »';
  }
  if (/^timeline(\s+LR)?\s*$/i.test(entete) && n > 4) {
    return 'frise horizontale, trop large sur téléphone : écrire « timeline TD »';
  }
  return null;
}

export async function verifierMermaid(code: string): Promise<VerificationMermaid> {
  const mermaid = await chargerMermaid();
  try {
    const diagramme = (await mermaid.mermaidAPI.getDiagramFromText(code)) as unknown as {
      type: string;
      db: Record<string, unknown>;
    };
    return { ok: true, type: diagramme.type, elements: compterElements(diagramme) };
  } catch (e) {
    return { ok: false, erreur: resumerErreur(e) };
  }
}
