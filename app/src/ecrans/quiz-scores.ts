import type { ScoreQuiz } from '../etat/progression';

/** Nombre de tentatives prises en compte dans « la moyenne des derniers quiz ». */
export const DERNIERS_QUIZ = 5;

/** Moyenne en pourcentage des derniers quiz faits sur ces clés, ou null s'il n'y en a pas. */
export function moyenneQuiz(quiz: Record<string, ScoreQuiz[]>, cles: string[]): number | null {
  const scores = cles
    .flatMap((cle) => quiz[cle] ?? [])
    .sort((a, b) => a.jour - b.jour)
    .slice(-DERNIERS_QUIZ);
  if (scores.length === 0) return null;
  return Math.round((scores.reduce((s, q) => s + q.score / q.total, 0) / scores.length) * 100);
}
