// Onglets prévus aux étapes suivantes du cahier des charges.
import { ListChecks } from 'lucide-react';
import { EtatVide } from '../../composants/Elements';
import type { ChapitreDetail } from '../../partage/types';
import { pluriel } from '../../partage/texte';

export function OngletQuiz({ detail }: { detail: ChapitreDetail }) {
  return (
    <EtatVide Icone={ListChecks} titre={`${pluriel(detail.quiz.length, 'question')} ${detail.quiz.length > 1 ? 'disponibles' : 'disponible'}`}>
      <p>Le quiz arrive à l’étape 6 du cahier des charges.</p>
    </EtatVide>
  );
}
