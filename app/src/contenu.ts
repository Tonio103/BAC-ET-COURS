// Accès au contenu compilé au build (voir scripts/contenu/plugin-vite.ts).
import { charger, index } from 'virtual:contenu';
import type { FiltreNiveau } from './etat/progression';
import type { ChapitreDetail, ChapitreIndex, DetailBac, MatiereIndex } from './partage/types';

export { index };

const matieresParId = new Map(index.matieres.map((m) => [m.id, m]));

export function trouverMatiere(id: string | undefined): MatiereIndex | undefined {
  return id ? matieresParId.get(id) : undefined;
}

export function trouverChapitre(cle: string | undefined): ChapitreIndex | undefined {
  return cle ? index.chapitres[cle] : undefined;
}

export function filtrerNiveau(chapitres: ChapitreIndex[], niveau: FiltreNiveau): ChapitreIndex[] {
  return niveau === 'tout' ? chapitres : chapitres.filter((c) => c.niveau === niveau);
}

/** Chapitres d'une matière, dans l'ordre (niveau puis `ordre`), filtrés par niveau. */
export function chapitresDe(idMatiere: string, niveau: FiltreNiveau = 'tout'): ChapitreIndex[] {
  const m = matieresParId.get(idMatiere);
  if (!m) return [];
  return filtrerNiveau(
    m.chapitres.map((cle) => index.chapitres[cle]),
    niveau,
  );
}

/** Tous les chapitres, dans l'ordre des matières puis des chapitres. */
export function tousLesChapitres(niveau: FiltreNiveau = 'tout'): ChapitreIndex[] {
  return filtrerNiveau(
    index.matieres.flatMap((m) => m.chapitres.map((cle) => index.chapitres[cle])),
    niveau,
  );
}

export const contenuVide = index.stats.chapitres === 0;

export function urlChapitre(c: Pick<ChapitreIndex, 'matiere' | 'dossier'>, onglet = 'fiche'): string {
  return `/m/${c.matiere}/${c.dossier}/${onglet}`;
}

const promesses = new Map<string, Promise<ChapitreDetail>>();

/** Charge le détail d'un chapitre (un fichier par chapitre), une seule fois. */
export function chargerChapitre(cle: string): Promise<ChapitreDetail> {
  let promesse = promesses.get(cle);
  if (!promesse) {
    const chargeur = charger[cle];
    promesse = chargeur
      ? chargeur().then((m) => m.default)
      : Promise.reject(new Error(`Chapitre introuvable : ${cle}`));
    // Un échec (hors connexion, par exemple) pourra être retenté.
    promesse.catch(() => promesses.delete(cle));
    promesses.set(cle, promesse);
  }
  return promesse;
}

let promesseBac: Promise<DetailBac> | null = null;

/** Charge l'espace Bac (textes, œuvres, méthodes, formules), une seule fois. */
export function chargerBac(): Promise<DetailBac> {
  if (!promesseBac) {
    const promesse = import('virtual:contenu/bac').then((m) => m.default);
    promesse.catch(() => {
      promesseBac = null;
    });
    promesseBac = promesse;
  }
  return promesseBac;
}
