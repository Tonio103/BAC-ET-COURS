// Types du contenu tel que l'appli le reçoit après le build.
import type { CouleursTheme, Theme } from './couleurs';

export type Niveau = 'premiere' | 'terminale';

export const TYPES_CARTE = [
  'definition',
  'date',
  'formule',
  'notion',
  'personnage',
  'oeuvre',
  'vocabulaire',
  'autre',
] as const;
export type TypeCarte = (typeof TYPES_CARTE)[number];

export const NOMS_TYPES_CARTE: Record<TypeCarte, string> = {
  definition: 'Définition',
  date: 'Date',
  formule: 'Formule',
  notion: 'Notion',
  personnage: 'Personnage',
  oeuvre: 'Œuvre',
  vocabulaire: 'Vocabulaire',
  autre: 'Autre',
};

export const NOMS_NIVEAUX: Record<Niveau, string> = { premiere: 'Première', terminale: 'Terminale' };

export interface MatiereIndex {
  id: string;
  nom: string;
  couleur: string;
  icone: string;
  ordre: number;
  couleurs: Record<Theme, CouleursTheme>;
  /** Clés des chapitres (« matiere/dossier »), triées par niveau puis par ordre. */
  chapitres: string[];
}

export interface PhotoSource {
  /** URL servie par l'appli, par exemple « /sources/histoire-geo/premiere-x/p01.jpg ». */
  src: string;
  /** Nom du fichier, par exemple « p01.jpg ». */
  nom: string;
  type: 'image' | 'pdf';
}

export interface ChapitreIndex {
  /** « matiere/dossier », par exemple « histoire-geo/premiere-revolution-francaise ». */
  cle: string;
  matiere: string;
  /** Nom du dossier, par exemple « premiere-revolution-francaise ». */
  dossier: string;
  niveau: Niveau;
  titre: string;
  ordre: number;
  dateCours: string;
  derniereMiseAJour: string;
  onglets: {
    fiche: boolean;
    cours: boolean;
    schemas: number;
    cartes: number;
    quiz: number;
  };
  /** Nombre de passages [illisible] ou [incertain] dans cours.md. */
  aVerifier: number;
  cartes: { id: string; type: TypeCarte }[];
  questions: string[];
  photos: PhotoSource[];
  /** Vrai pour le chapitre de démonstration. */
  demo: boolean;
}

export interface PassageAVerifier {
  cle: string;
  numero: number;
  marqueur: string;
  extrait: string;
  ancre: string | null;
  titreSection: string | null;
  photo: string | null;
}

export interface DateEvenement {
  nom: string;
  date: string;
}

/** Ce que la recherche indexe : titre d'un chapitre, partie du cours ou de la fiche, flashcard. */
export interface DocumentRecherche {
  /** « c:<clé> », « p:<clé>:<n> » (cours), « f:<clé>:<n> » (fiche) ou « k:<identifiant de la carte> ». */
  id: string;
  type: 'chapitre' | 'cours' | 'fiche' | 'carte';
  /** Clé du chapitre. */
  cle: string;
  /** Titre du chapitre, titre de la partie (vide avant le premier titre) ou recto de la carte. */
  titre: string;
  /** Texte de la partie ou verso de la carte (vide pour un chapitre). */
  texte: string;
  /** Ancre de la partie, ou identifiant de la carte. */
  ancre: string | null;
  /** Pour une sous-partie du cours : le titre de la partie au-dessus. */
  parent?: string;
}

export interface IndexContenu {
  genereLe: string;
  derniereMiseAJour: string | null;
  matieres: MatiereIndex[];
  chapitres: Record<string, ChapitreIndex>;
  aVerifier: PassageAVerifier[];
  dates: DateEvenement[];
  stats: { matieres: number; chapitres: number; cartes: number; questions: number };
}

export interface EntreeSommaire {
  niveau: 2 | 3;
  titre: string;
  ancre: string;
}

export interface PartieFiche {
  titre: string;
  ancre: string;
  html: string;
}

export interface SchemaDetail {
  titre: string;
  ancre: string;
  code: string;
  legende: string | null;
}

export interface CarteDetail {
  id: string;
  type: TypeCarte;
  recto: string;
  verso: string;
  section: string;
  tags: string[];
}

export interface QuestionDetail {
  id: string;
  question: string;
  choix: string[];
  bonneReponse: number;
  explication: string;
  section: string;
}

export interface ChapitreDetail {
  cle: string;
  cours: { html: string; sommaire: EntreeSommaire[] } | null;
  fiche: { intro: string | null; parties: PartieFiche[]; horsCours: string | null } | null;
  schemas: SchemaDetail[];
  cartes: CarteDetail[];
  quiz: QuestionDetail[];
  /** Vrai si le chapitre contient des formules (pour charger la feuille de style KaTeX). */
  formules: boolean;
}
