// Onglet Quiz : écran de départ (nombre de questions, meilleur et dernier score, « Commencer »).
import { useState } from 'react';
import { Link } from 'react-router';
import { Segments } from '../../composants/Elements';
import { formaterDate, jourVersIso } from '../../etat/jour';
import { useProgression } from '../../etat/progression';
import { dernierScore, meilleurScore, pourcentage } from '../../etat/quiz';
import type { ScoreQuiz } from '../../etat/progression';
import type { ChapitreDetail, ChapitreIndex } from '../../partage/types';
import { pluriel } from '../../partage/texte';

function texteScore(s: ScoreQuiz | null): string {
  return s ? `${s.score} / ${s.total}` : '—';
}

export function OngletQuiz({ detail, chapitre }: { detail: ChapitreDetail; chapitre: ChapitreIndex }) {
  const p = useProgression();
  const n = detail.quiz.length;
  // 5, 10 ou toutes (cahier des charges, section 10) : seulement les nombres plus petits que le total.
  const options = [
    ...[5, 10].filter((x) => x < n).map((x) => ({ valeur: String(x), libelle: String(x) })),
    { valeur: 'toutes', libelle: `Toutes (${n})` },
  ];
  const [nombre, setNombre] = useState(n > 10 ? '10' : 'toutes');
  const scores = p.quiz[chapitre.cle];
  const meilleur = meilleurScore(scores);
  const dernier = dernierScore(scores);
  const adresse = `/quiz?chapitre=${encodeURIComponent(chapitre.cle)}${nombre === 'toutes' ? '' : `&nombre=${nombre}`}`;

  return (
    <div className="onglet-quiz">
      <section className="bloc" aria-label="Résumé du quiz">
        <dl className="chiffres chiffres-compacts chiffres-3">
          <div>
            <dt>Questions</dt>
            <dd>{n}</dd>
          </div>
          <div>
            <dt>Meilleur score</dt>
            <dd>{texteScore(meilleur)}</dd>
          </div>
          <div>
            <dt>Dernier score</dt>
            <dd>{texteScore(dernier)}</dd>
          </div>
        </dl>
        {dernier ? (
          <p className="petit discret quiz-depart-note">
            Dernier quiz le {formaterDate(jourVersIso(dernier.jour), true)} : {pourcentage(dernier)} % de bonnes réponses ·{' '}
            {pluriel(scores?.length ?? 0, 'tentative')} en tout.
          </p>
        ) : (
          <p className="petit discret quiz-depart-note">Pas encore de score : ton premier quiz s’affichera ici.</p>
        )}
      </section>
      {options.length > 1 && (
        <div className="quiz-depart-nombre">
          <span className="libre-etiquette" aria-hidden="true">
            Questions
          </span>
          <Segments libelle="Nombre de questions" options={options} valeur={nombre} onChange={setNombre} />
        </div>
      )}
      <Link to={adresse} className="bouton bouton-principal bouton-large">
        Commencer
      </Link>
      <p className="petit discret">Les questions et l’ordre des réponses changent à chaque fois.</p>
    </div>
  );
}
