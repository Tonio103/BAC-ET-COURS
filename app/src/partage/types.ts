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

/** Types de questions rédigées des mini-contrôles. */
export const TYPES_CONTROLE = ['restitution', 'explication', 'application', 'analyse'] as const;
export type TypeControle = (typeof TYPES_CONTROLE)[number];

export const NOMS_TYPES_CONTROLE: Record<TypeControle, string> = {
  restitution: 'Question de cours',
  explication: 'Expliquer',
  application: 'Application',
  analyse: 'Analyse',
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

/** D'où vient un chapitre : un cours en photos, une fiche faite avec Claude, ou des sources citées. */
export const ORIGINES = ['cours', 'fiche-claude', 'sources'] as const;
export type Origine = (typeof ORIGINES)[number];

export interface Reference {
  titre: string;
  auteur?: string;
  date?: string;
  url?: string;
  consulte?: string;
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
  origine: Origine;
  /** Absente pour un chapitre qui ne vient pas d'un cours. */
  dateCours: string | null;
  derniereMiseAJour: string;
  /** Sources citées (chapitre « sources ») ou fiche d'origine (chapitre « fiche-claude »). */
  references: Reference[];
  onglets: {
    fiche: boolean;
    cours: boolean;
    schemas: number;
    cartes: number;
    quiz: number;
    /** Nombre de questions rédigées de mini-contrôle. */
    controle: number;
  };
  /** Nombre de passages [illisible] ou [incertain] dans cours.md. */
  aVerifier: number;
  cartes: { id: string; type: TypeCarte }[];
  questions: string[];
  /** Questions rédigées de mini-contrôle, avec leurs points (un par attendu), pour composer un contrôle sans charger le chapitre. */
  controle: { id: string; points: number }[];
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
  /** Résumé de l'espace Bac (contenu/bac/) ; le détail est dans virtual:contenu/bac. */
  bac: ResumeBac;
}

// --- Espace Bac (contenu/bac/francais.json et contenu/bac/maths.json) ---

export interface ResumeBac {
  francais: { matiere: string; textes: string[]; oeuvres: number; methodes: number } | null;
  maths: { matiere: string; chapitres: string[]; formules: number; methodes: number } | null;
}

/** Un texte du récapitulatif de français, tel que l'élève l'a recopié de son document. */
export interface TexteBac {
  id: string;
  numero: number;
  /** HTML en ligne (italique possible). */
  titre: string;
  /** Même titre en texte brut (annonces, libellés). */
  titreTexte: string;
  auteur: string | null;
  oeuvre: string | null;
  objetEtude: string | null;
  parcours: string | null;
  /** Clé du chapitre où le texte est étudié. */
  chapitre: string | null;
  /** Ancre de la partie de cours.md consacrée au texte. */
  section: string | null;
  titreSection: string | null;
}

export interface ResumeOeuvre {
  html: string;
  /** Vrai si le résumé est le bloc « Compléments et points à vérifier » (:::hors-cours) de la fiche. */
  horsCours: boolean;
  /** Ancre de la partie de la fiche (null pour le bloc hors cours). */
  ancre: string | null;
}

export interface OeuvreBac {
  id: string;
  titre: string;
  titreTexte: string;
  auteur: string | null;
  objetEtude: string | null;
  parcours: string | null;
  /** Mention du document (« œuvre intégrale », « lecture cursive »…), recopiée telle quelle. */
  nature: string | null;
  chapitre: string | null;
  resume: ResumeOeuvre | null;
}

/** Encadré :::methode d'un cours. */
export interface MethodeBac {
  /** Clé du chapitre. */
  cle: string;
  /** Ancre de la partie du cours où se trouve l'encadré (null avant le premier titre). */
  ancre: string | null;
  titre: string;
  html: string;
}

export interface FormuleBac {
  id: string;
  recto: string;
  verso: string;
  section: string;
}

export interface BacFrancais {
  matiere: string;
  photos: PhotoSource[];
  textes: TexteBac[];
  oeuvres: OeuvreBac[];
  methodes: MethodeBac[];
}

export interface BacMaths {
  matiere: string;
  chapitres: string[];
  /** Cartes de type « formule », par chapitre, dans l'ordre des chapitres. */
  formules: { cle: string; cartes: FormuleBac[] }[];
  methodes: MethodeBac[];
}

export interface DetailBac {
  francais: BacFrancais | null;
  maths: BacMaths | null;
  /** Vrai s'il y a des formules (pour charger la feuille de style KaTeX). */
  formules: boolean;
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
  /** Mots-clés du verso, pour corriger une question courte (partage/correcteur.ts). */
  cles: string[];
}

/** Une question rédigée de mini-contrôle (contenu/<matiere>/<chapitre>/controle.json), rendue en HTML au build. */
export interface QuestionControleDetail {
  id: string;
  type: TypeControle;
  consigne: string;
  /** Un point par attendu : l'élève coche ceux que sa réponse contient. */
  attendus: string[];
  /** Mots-clés de chaque attendu, pour le correcteur automatique (partage/correcteur.ts). */
  cles: string[][];
  corrige: string;
  section: string;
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
  /** Questions rédigées du mini-contrôle (vide si le chapitre n'a pas de controle.json). */
  controle: QuestionControleDetail[];
  /** Vrai si le chapitre contient des formules (pour charger la feuille de style KaTeX). */
  formules: boolean;
}
