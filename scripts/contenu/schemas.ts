// Schémas Zod des fichiers JSON de contenu/ (voir docs/cahier-des-charges.md, section 5).
import { z } from 'zod';
import { ORIGINES, TYPES_CARTE, TYPES_CONTROLE } from '../../app/src/partage/types';

const motCle = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'minuscules, chiffres et tirets seulement (ex. « histoire-geo »)');

const dateIso = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'date au format AAAA-MM-JJ')
  .refine((d) => {
    const [a, m, j] = d.split('-').map(Number);
    const date = new Date(Date.UTC(a, m - 1, j));
    return date.getUTCFullYear() === a && date.getUTCMonth() === m - 1 && date.getUTCDate() === j;
  }, 'date qui n’existe pas');

/** Six caractères aléatoires, en minuscules ou chiffres. */
export const identifiant = z.string().regex(/^[a-z0-9]{6}$/, 'six caractères en minuscules ou chiffres');

export const schemaMatiere = z.strictObject({
  id: motCle,
  nom: z.string().trim().min(1),
  couleur: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'couleur au format #RRGGBB'),
  icone: motCle,
  ordre: z.number().int(),
});
export const schemaMatieres = z.array(schemaMatiere);

/** Une source citée par un chapitre qui ne vient pas d'un cours (voir docs/decisions.md). */
export const schemaReference = z.strictObject({
  titre: z.string().trim().min(1),
  auteur: z.string().trim().min(1).optional(),
  /** Date de publication telle qu'elle est écrite (« septembre 2019 »). */
  date: z.string().trim().min(1).optional(),
  url: z
    .string()
    .regex(/^https?:\/\/\S+$/, 'adresse en http:// ou https://')
    .optional(),
  /** Date de consultation, AAAA-MM-JJ. */
  consulte: dateIso.optional(),
});

export const schemaMeta = z.strictObject({
  matiere: motCle,
  niveau: z.enum(['premiere', 'terminale']),
  titre: z.string().trim().min(1),
  ordre: z.number().int(),
  /** D'où vient le chapitre : un cours en photos (par défaut), une fiche faite avec Claude, ou des sources citées. */
  origine: z.enum(ORIGINES).default('cours'),
  dateCours: dateIso.optional(),
  sources: z.array(z.string().min(1)),
  references: z.array(schemaReference).default([]),
  derniereMiseAJour: dateIso,
});

export const schemaCarte = z.strictObject({
  id: identifiant,
  type: z.enum(TYPES_CARTE),
  recto: z.string().trim().min(1),
  verso: z.string().trim().min(1),
  section: motCle,
  tags: z.array(motCle).optional(),
});
export const schemaCartes = z.array(schemaCarte);

export const schemaQuestion = z.strictObject({
  id: identifiant,
  question: z.string().trim().min(1),
  choix: z.array(z.string().trim().min(1)).length(4, 'exactement quatre propositions'),
  bonneReponse: z.number().int().min(0).max(3),
  explication: z.string().trim().min(1),
  section: motCle,
});
export const schemaQuiz = z.array(schemaQuestion);

/** Une question rédigée de mini-contrôle : chaque attendu vaut un point, que l'élève coche en se corrigeant. */
export const schemaQuestionControle = z.strictObject({
  id: identifiant,
  type: z.enum(TYPES_CONTROLE),
  consigne: z.string().trim().min(1),
  attendus: z.array(z.string().trim().min(1)).min(1, 'au moins un attendu').max(5, 'cinq attendus au plus'),
  corrige: z.string().trim().min(1),
  section: motCle,
});
export const schemaControle = z.array(schemaQuestionControle);

export const schemaDates = z.array(
  z.strictObject({
    nom: z.string().trim().min(1),
    date: dateIso,
  }),
);

// --- Espace Bac : contenu/bac/francais.json et contenu/bac/maths.json ---

const texteFacultatif = z.string().trim().min(1).optional();
const cleChapitre = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\/(premiere|terminale)-[a-z0-9]+(?:-[a-z0-9]+)*$/, 'clé de chapitre « matiere/dossier »');

/** Un texte du récapitulatif, recopié du document de l'élève. */
export const schemaTexteBac = z.strictObject({
  id: identifiant,
  numero: z.number().int().min(1),
  titre: z.string().trim().min(1),
  auteur: texteFacultatif,
  oeuvre: texteFacultatif,
  objetEtude: texteFacultatif,
  parcours: texteFacultatif,
  chapitre: cleChapitre.optional(),
  section: motCle.optional(),
});

export const schemaOeuvreBac = z.strictObject({
  id: identifiant,
  titre: z.string().trim().min(1),
  auteur: texteFacultatif,
  objetEtude: texteFacultatif,
  parcours: texteFacultatif,
  nature: texteFacultatif,
  chapitre: cleChapitre.optional(),
  /** Ancre d'une partie « ## » de la fiche du chapitre, ou « hors-cours » pour le bloc de fin de fiche. */
  resume: motCle.optional(),
});

export const schemaBacFrancais = z.strictObject({
  matiere: motCle,
  sources: z.array(z.string().min(1)).optional(),
  textes: z.array(z.unknown()).optional(),
  oeuvres: z.array(z.unknown()).optional(),
});

export const schemaBacMaths = z.strictObject({
  matiere: motCle,
  /** Chapitres à revoir, dans l'ordre ; par défaut, tous les chapitres de première de la matière. */
  chapitres: z.array(cleChapitre).optional(),
});

export type Matiere = z.infer<typeof schemaMatiere>;
export type Meta = z.infer<typeof schemaMeta>;
export type Carte = z.infer<typeof schemaCarte>;
export type Question = z.infer<typeof schemaQuestion>;
export type QuestionControle = z.infer<typeof schemaQuestionControle>;

/** Message d'erreur Zod lisible, une ligne par problème. */
export function messagesZod(erreur: z.ZodError): string[] {
  return erreur.issues.map((i) => {
    const chemin = i.path.length ? i.path.join('.') : '(racine)';
    return `${chemin} : ${i.message}`;
  });
}
