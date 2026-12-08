// Moteur de recherche (MiniSearch), construit dans le navigateur à partir des textes préparés au build
// (module virtual:contenu/recherche). Chargé seulement par l'écran Rechercher, et tout marche hors connexion.
// Le dernier mot tapé est cherché comme un début de mot ; une faute de frappe est tolérée dans les mots longs.
import MiniSearch from 'minisearch';
import type { DocumentRecherche } from '../partage/types';
import { normaliser } from '../partage/texte';
import { LONGUEUR_MIN, mots, terme, termesDe } from './recherche';

export interface Resultat {
  doc: DocumentRecherche;
  /** Mots du document qui correspondent à la recherche (forme indexée), à surligner. */
  termes: string[];
  score: number;
}

export interface Resultats {
  chapitres: Resultat[];
  passages: Resultat[];
  cartes: Resultat[];
  total: number;
}

export interface Moteur {
  rechercher(requete: string): Resultats | null;
}

export function creerMoteur(documents: DocumentRecherche[]): Moteur {
  const index = new MiniSearch<DocumentRecherche>({
    fields: ['titre', 'texte'],
    tokenize: mots,
    processTerm: terme,
    searchOptions: {
      boost: { titre: 2 },
      prefix: (_t, i, tous) => i === tous.length - 1,
      // Une lettre de travers dès six lettres, deux (une inversion) dès neuf.
      fuzzy: (t) => (t.length >= 9 ? 2 : t.length >= 6 ? 1 : false),
      combineWith: 'AND',
    },
  });
  index.addAll(documents);
  const parId = new Map(documents.map((d) => [d.id, d]));

  return {
    /** Résultats regroupés par catégorie, ou null si la requête est trop courte pour chercher. */
    rechercher(requete) {
      if (normaliser(requete.trim()).length < LONGUEUR_MIN) return null;
      const resultats: Resultats = { chapitres: [], passages: [], cartes: [], total: 0 };
      // Que des petits mots (« de la ») : rien à chercher.
      if (termesDe(requete).length === 0) return resultats;
      for (const r of index.search(requete)) {
        const doc = parId.get(r.id as string);
        if (!doc) continue;
        const resultat = { doc, termes: r.terms, score: r.score };
        if (doc.type === 'chapitre') resultats.chapitres.push(resultat);
        else if (doc.type === 'carte') resultats.cartes.push(resultat);
        else resultats.passages.push(resultat);
        resultats.total++;
      }
      return resultats;
    },
  };
}
