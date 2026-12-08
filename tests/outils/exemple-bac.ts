// Dépôt d'exemple pour l'espace Bac : deux matières, deux chapitres et les deux fichiers de contenu/bac/.
// Textes de remplissage, sans rapport avec un vrai cours : ils servent aux tests et aux essais
// d'affichage, jamais au dossier contenu/ du dépôt.

export const MATIERES_EXEMPLE = [
  { id: 'francais', nom: 'Français', couleur: '#B91C1C', icone: 'book-open', ordre: 1 },
  { id: 'maths', nom: 'Mathématiques', couleur: '#1D4ED8', icone: 'sigma', ordre: 2 },
];

export const CHAPITRE_FRANCAIS = 'francais/premiere-exemple-poesie';
export const CHAPITRE_MATHS = 'maths/premiere-exemple-suites';

const meta = (matiere: string, dossier: string, titre: string, ordre: number) => ({
  matiere,
  niveau: 'premiere',
  titre,
  ordre,
  dateCours: '2026-11-02',
  sources: [`sources/${matiere}/${dossier}/p01.jpg`],
  derniereMiseAJour: '2026-11-02',
});

const COURS_FRANCAIS = `<!-- photos : p01.jpg -->

<!-- photo : p01.jpg -->

## I. Présentation de l'œuvre d'exemple

Texte de remplissage pour la présentation de l'œuvre.

## II. Texte 1 : premier extrait d'exemple

### A. Premier mouvement

Texte de remplissage pour l'explication du premier extrait.

:::methode[L'explication d'exemple]
1. Lire le texte à voix haute.
2. Dégager le projet de lecture.
3. Expliquer le texte mouvement par mouvement.
:::

## III. Texte 2 : deuxième extrait d'exemple

Texte de remplissage pour le deuxième extrait.

:::methode
Une méthode sans titre propre, avec un mot [illisible].
:::
`;

const FICHE_FRANCAIS = `## Résumé de l'œuvre

**Œuvre d'exemple** : résumé de remplissage, tel qu'il figurerait dans la fiche du cours.

## Les extraits

**Premier extrait** : début de l'œuvre d'exemple.

:::hors-cours
Complément de remplissage, à vérifier.
:::
`;

const COURS_MATHS = `<!-- photos : p01.jpg -->

<!-- photo : p01.jpg -->

## I. Suites d'exemple

Texte de remplissage.

:::methode[Montrer qu'une suite d'exemple est croissante]
Étudier le signe de $u_{n+1} - u_n$.
:::
`;

const carte = (id: string, type: string, recto: string, verso: string, section: string) => ({ id, type, recto, verso, section });

export const BAC_FRANCAIS = {
  matiere: 'francais',
  sources: ['sources/bac/francais/p01.jpg'],
  textes: [
    {
      id: 'txt002',
      numero: 2,
      titre: 'Deuxième extrait d’exemple',
      auteur: 'Auteur A',
      oeuvre: '*Œuvre d’exemple*',
      objetEtude: 'Objet d’étude d’exemple',
      parcours: 'Parcours d’exemple',
      chapitre: CHAPITRE_FRANCAIS,
      section: 'texte-2-deuxieme-extrait-d-exemple',
    },
    {
      id: 'txt001',
      numero: 1,
      titre: 'Premier extrait d’exemple',
      auteur: 'Auteur A',
      oeuvre: '*Œuvre d’exemple*',
      objetEtude: 'Objet d’étude d’exemple',
      parcours: 'Parcours d’exemple',
      chapitre: CHAPITRE_FRANCAIS,
      section: 'texte-1-premier-extrait-d-exemple',
    },
    { id: 'txt003', numero: 3, titre: 'Extrait sans cours pour l’instant', auteur: 'Auteur B', objetEtude: 'Autre objet d’étude' },
  ],
  oeuvres: [
    {
      id: 'oeu001',
      titre: '*Œuvre d’exemple*',
      auteur: 'Auteur A',
      objetEtude: 'Objet d’étude d’exemple',
      parcours: 'Parcours d’exemple',
      nature: 'Œuvre intégrale',
      chapitre: CHAPITRE_FRANCAIS,
      resume: 'resume-de-l-oeuvre',
    },
    {
      id: 'oeu002',
      titre: '*Lecture d’exemple*',
      auteur: 'Auteur C',
      nature: 'Lecture cursive',
      chapitre: CHAPITRE_FRANCAIS,
      resume: 'hors-cours',
    },
    { id: 'oeu003', titre: '*Œuvre sans résumé*', auteur: 'Auteur D' },
  ],
};

export const BAC_MATHS = { matiere: 'maths' };

/** Fichiers du dépôt d'exemple, chemin → contenu (objet = JSON). */
export function fichiersExempleBac(): Record<string, string | object> {
  return {
    'contenu/matieres.json': MATIERES_EXEMPLE,
    [`contenu/${CHAPITRE_FRANCAIS}/meta.json`]: meta('francais', 'premiere-exemple-poesie', 'Poésie d’exemple', 1),
    [`contenu/${CHAPITRE_FRANCAIS}/cours.md`]: COURS_FRANCAIS,
    [`contenu/${CHAPITRE_FRANCAIS}/fiche.md`]: FICHE_FRANCAIS,
    [`sources/${CHAPITRE_FRANCAIS}/p01.jpg`]: 'photo',
    [`contenu/${CHAPITRE_MATHS}/meta.json`]: meta('maths', 'premiere-exemple-suites', 'Suites d’exemple', 1),
    [`contenu/${CHAPITRE_MATHS}/cours.md`]: COURS_MATHS,
    [`contenu/${CHAPITRE_MATHS}/flashcards.json`]: [
      carte('frm001', 'formule', 'Terme général d’une suite d’exemple', '$u_n = u_0 + nr$', 'suites-d-exemple'),
      carte('frm002', 'formule', 'Somme d’exemple', '$1 + 2 + \\dots + n = \\dfrac{n(n+1)}{2}$', 'suites-d-exemple'),
      carte('def001', 'definition', 'Suite d’exemple', 'Définition de remplissage.', 'suites-d-exemple'),
    ],
    [`sources/${CHAPITRE_MATHS}/p01.jpg`]: 'photo',
    'contenu/bac/francais.json': BAC_FRANCAIS,
    'contenu/bac/maths.json': BAC_MATHS,
    'sources/bac/francais/p01.jpg': 'photo',
  };
}
