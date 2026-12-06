// Onglets prévus aux étapes suivantes du cahier des charges.
import { Workflow, ListChecks } from 'lucide-react';
import { EtatVide } from '../../composants/Elements';
import type { ChapitreDetail } from '../../partage/types';
import { pluriel } from '../../partage/texte';

export function OngletSchemas({ detail }: { detail: ChapitreDetail }) {
  return (
    <EtatVide Icone={Workflow} titre={`${pluriel(detail.schemas.length, 'schéma')} dans ce chapitre`}>
      <p>Leur affichage arrive à l’étape suivante (rendu Mermaid, plein écran et zoom).</p>
      <ul>
        {detail.schemas.map((s) => (
          <li key={s.ancre}>{s.titre}</li>
        ))}
      </ul>
    </EtatVide>
  );
}

export function OngletQuiz({ detail }: { detail: ChapitreDetail }) {
  return (
    <EtatVide Icone={ListChecks} titre={`${pluriel(detail.quiz.length, 'question')} ${detail.quiz.length > 1 ? 'disponibles' : 'disponible'}`}>
      <p>Le quiz arrive à l’étape 6 du cahier des charges.</p>
    </EtatVide>
  );
}
