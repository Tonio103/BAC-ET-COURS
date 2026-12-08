// Quiz : tirage des questions, ordre des réponses, scores et activité (cahier des charges, section 10).
// Rien ici ne dépend du contenu compilé ni de React : tout se teste avec Vitest.
import type { Activite, Progression, ScoreQuiz } from './progression';

export interface QuestionRef {
  id: string;
  /** Chapitre (« matiere/dossier »). */
  cle: string;
  matiere: string;
}

/** Nombre de questions d'un quiz de matière et du quiz mélangé (cahier des charges, section 10). */
export const QUESTIONS_PAR_QUIZ = 10;
/** Scores gardés par quiz : au-delà, les plus anciens sont oubliés. */
export const SCORES_GARDES = 100;

export type Aleatoire = () => number;

/** Mélange de Fisher-Yates, sans modifier la liste reçue. */
export function melanger<T>(liste: readonly T[], aleatoire: Aleatoire = Math.random): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(aleatoire() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/** Questions d'une tentative : tirées au hasard, `nombre` au plus (toutes sans nombre). */
export function choisirQuestions(pool: readonly QuestionRef[], nombre?: number, aleatoire?: Aleatoire): QuestionRef[] {
  const tirees = melanger(pool, aleatoire);
  return nombre && nombre > 0 ? tirees.slice(0, nombre) : tirees;
}

/** Ordre d'affichage des réponses : `ordre[i]` est l'indice d'origine de la réponse affichée en position i. */
export function ordreDesChoix(nombre: number, aleatoire?: Aleatoire): number[] {
  return melanger(
    Array.from({ length: nombre }, (_, i) => i),
    aleatoire,
  );
}

export function pourcentage(s: Pick<ScoreQuiz, 'score' | 'total'>): number {
  return s.total > 0 ? Math.round((s.score / s.total) * 100) : 0;
}

/** Enregistre le score d'une tentative sous la clé du quiz (chapitre, « matiere:<id> », « melange » ou « libre »). */
export function enregistrerScore(p: Progression, cle: string, score: number, total: number, jour: number): Progression {
  if (total <= 0) return p;
  const scores = [...(p.quiz[cle] ?? []), { jour, score, total }].slice(-SCORES_GARDES);
  return { ...p, quiz: { ...p.quiz, [cle]: scores } };
}

const ACTIVITE_VIDE: Activite = { cartes: 0, nouvelles: 0, questions: 0 };

/** Compte une question répondue dans l'activité du jour (série de jours, écran Progrès). */
export function compterQuestion(p: Progression, jour: number): Progression {
  const a = p.activite[jour] ?? ACTIVITE_VIDE;
  return { ...p, activite: { ...p.activite, [jour]: { ...a, questions: a.questions + 1 } } };
}

/** Meilleur score : le pourcentage le plus haut ; à égalité, celui qui porte sur le plus de questions. */
export function meilleurScore(scores: readonly ScoreQuiz[] | undefined): ScoreQuiz | null {
  let meilleur: ScoreQuiz | null = null;
  for (const s of scores ?? []) {
    if (
      !meilleur ||
      s.score / s.total > meilleur.score / meilleur.total ||
      (s.score / s.total === meilleur.score / meilleur.total && s.total > meilleur.total)
    ) {
      meilleur = s;
    }
  }
  return meilleur;
}

/** Dernier score enregistré (les scores sont gardés dans l'ordre où ils ont été faits). */
export function dernierScore(scores: readonly ScoreQuiz[] | undefined): ScoreQuiz | null {
  return scores?.at(-1) ?? null;
}
