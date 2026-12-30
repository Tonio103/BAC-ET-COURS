// « À retravailler » (écran Réviser) : les chapitres où les résultats sont les plus faibles.
// Règle dans docs/decisions.md : moyenne des quiz sous 60 %, au moins 30 % des cartes déjà
// vues avec « Raté » comme dernière réponse (dès 3 cartes vues, pour ne pas juger sur une seule),
// ou dernière note de mini-contrôle du chapitre sous 10 / 20.
import { moyenneQuiz } from '../ecrans/quiz-scores';
import type { ChapitreIndex } from '../partage/types';
import { derniereNote, noteSur20, SEUIL_NOTE } from './controle';
import { derniereReponse } from './leitner';
import type { Progression } from './progression';

export const SEUIL_QUIZ = 60;
export const SEUIL_RATEES = 30;
export const CARTES_VUES_MIN = 3;
export const MAX_A_RETRAVAILLER = 5;

export interface ChapitreFaible {
  cle: string;
  /** Moyenne des derniers quiz, en %, si elle est sous le seuil. */
  quiz: number | null;
  /** Part des cartes vues dont la dernière réponse est « Raté », en %, si elle atteint le seuil. */
  ratees: number | null;
  /** Dernière note de mini-contrôle du chapitre, sur 20, si elle est sous le seuil. */
  controle: number | null;
}

export function chapitresARetravailler(
  chapitres: Pick<ChapitreIndex, 'cle' | 'cartes'>[],
  p: Pick<Progression, 'cartes' | 'quiz'> & Partial<Pick<Progression, 'controles'>>,
  max = MAX_A_RETRAVAILLER,
): ChapitreFaible[] {
  const faibles: (ChapitreFaible & { gravite: number })[] = [];
  for (const c of chapitres) {
    const moyenne = moyenneQuiz(p.quiz, [c.cle]);
    const vues = c.cartes.filter((k) => p.cartes[k.id] !== undefined);
    const ratees = vues.filter((k) => derniereReponse(p.cartes[k.id]) === 'rate').length;
    const taux = vues.length >= CARTES_VUES_MIN ? Math.round((ratees / vues.length) * 100) : null;
    const derniere = derniereNote(p.controles ?? [], c.cle);
    const note = derniere ? noteSur20(derniere.points, derniere.total) : null;
    const quizFaible = moyenne !== null && moyenne < SEUIL_QUIZ;
    const cartesFaibles = taux !== null && taux >= SEUIL_RATEES;
    const controleFaible = note !== null && note < SEUIL_NOTE;
    if (!quizFaible && !cartesFaibles && !controleFaible) continue;
    // Le plus faible d'abord : le plus mauvais des résultats, ramené à un « taux de réussite ».
    const gravite = Math.min(quizFaible ? moyenne : 100, cartesFaibles ? 100 - taux : 100, controleFaible ? note * 5 : 100);
    faibles.push({
      cle: c.cle,
      quiz: quizFaible ? moyenne : null,
      ratees: cartesFaibles ? taux : null,
      controle: controleFaible ? note : null,
      gravite,
    });
  }
  return faibles
    .sort((a, b) => a.gravite - b.gravite)
    .slice(0, max)
    .map(({ cle, quiz, ratees, controle }) => ({ cle, quiz, ratees, controle }));
}
