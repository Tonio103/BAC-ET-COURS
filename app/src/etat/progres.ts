// Chiffres de l'écran Progrès (cahier des charges, section 10) : semaine en cours, calendrier
// des douze dernières semaines, niveaux d'activité. Fonctions pures, testées dans tests/progres.test.ts.
import { jourDeLaSemaine } from './jour';
import type { Activite } from './progression';

export const SEMAINES_CALENDRIER = 12;

/** Seuils des quatre niveaux de couleur du calendrier : 1 à 9 cartes, 10 à 24, 25 à 49, 50 et plus. */
export const PALIERS = [1, 10, 25, 50] as const;
export type NiveauActivite = 0 | 1 | 2 | 3 | 4;

export function niveauActivite(cartes: number): NiveauActivite {
  let niveau = 0;
  for (const seuil of PALIERS) if (cartes >= seuil) niveau++;
  return niveau as NiveauActivite;
}

/** Libellé d'un niveau pour la légende : « 0 », « 1 à 9 », … « 50 et plus ». */
export function libelleNiveau(niveau: NiveauActivite): string {
  if (niveau === 0) return '0';
  if (niveau === PALIERS.length) return `${PALIERS[niveau - 1]} et plus`;
  return `${PALIERS[niveau - 1]} à ${PALIERS[niveau] - 1}`;
}

/** Lundi de la semaine d'un jour. */
export function lundiDe(jour: number): number {
  return jour - jourDeLaSemaine(jour);
}

const activiteDu = (activite: Record<string, Activite>, jour: number): Activite =>
  activite[jour] ?? { cartes: 0, nouvelles: 0, questions: 0 };

/** Cartes revues depuis lundi (la semaine en cours, aujourd'hui compris). */
export function cartesDeLaSemaine(activite: Record<string, Activite>, jour: number): number {
  let total = 0;
  for (let j = lundiDe(jour); j <= jour; j++) total += activiteDu(activite, j).cartes;
  return total;
}

export interface CaseCalendrier {
  jour: number;
  cartes: number;
  questions: number;
  niveau: NiveauActivite;
  /** Jour encore à venir dans la semaine en cours : case vide, sans bouton. */
  futur: boolean;
}

/**
 * Calendrier : une colonne par semaine (de la plus ancienne à la semaine en cours),
 * sept cases chacune, du lundi au dimanche.
 */
export function calendrier(activite: Record<string, Activite>, jour: number, semaines = SEMAINES_CALENDRIER): CaseCalendrier[][] {
  const premierLundi = lundiDe(jour) - (semaines - 1) * 7;
  return Array.from({ length: semaines }, (_, s) =>
    Array.from({ length: 7 }, (_, d) => {
      const j = premierLundi + s * 7 + d;
      const a = activiteDu(activite, j);
      return { jour: j, cartes: a.cartes, questions: a.questions, niveau: niveauActivite(a.cartes), futur: j > jour };
    }),
  );
}

/** Bilan d'une période du calendrier : jours de révision, cartes revues, questions de quiz. */
export function bilan(cases: CaseCalendrier[][]): { jours: number; cartes: number; questions: number } {
  let jours = 0;
  let cartes = 0;
  let questions = 0;
  for (const c of cases.flat()) {
    if (c.cartes + c.questions > 0) jours++;
    cartes += c.cartes;
    questions += c.questions;
  }
  return { jours, cartes, questions };
}
