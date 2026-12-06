// Schémas Zod des fichiers JSON de contenu/ (voir docs/cahier-des-charges.md, section 5).
import { z } from 'zod';
import { TYPES_CARTE } from '../../app/src/partage/types';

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

export const schemaMeta = z.strictObject({
  matiere: motCle,
  niveau: z.enum(['premiere', 'terminale']),
  titre: z.string().trim().min(1),
  ordre: z.number().int(),
  dateCours: dateIso,
  sources: z.array(z.string().min(1)),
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

export const schemaDates = z.array(
  z.strictObject({
    nom: z.string().trim().min(1),
    date: dateIso,
  }),
);

export type Matiere = z.infer<typeof schemaMatiere>;
export type Meta = z.infer<typeof schemaMeta>;
export type Carte = z.infer<typeof schemaCarte>;
export type Question = z.infer<typeof schemaQuestion>;

/** Message d'erreur Zod lisible, une ligne par problème. */
export function messagesZod(erreur: z.ZodError): string[] {
  return erreur.issues.map((i) => {
    const chemin = i.path.length ? i.path.join('.') : '(racine)';
    return `${chemin} : ${i.message}`;
  });
}
