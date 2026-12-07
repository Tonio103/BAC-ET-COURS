// Onglet Schémas : chaque schéma avec son titre, son dessin ajusté à la largeur et sa légende ;
// un toucher l'ouvre en plein écran (?schema=N, fermé par le geste retour).
import { lazy, Suspense } from 'react';
import { Schema } from '../../composants/Schema';
import { entierDeParametre, useParametresFenetre } from '../../outils/navigation';
import type { ChapitreDetail, ChapitreIndex, MatiereIndex } from '../../partage/types';

const SchemaPleinEcran = lazy(() => import('../../composants/SchemaPleinEcran'));

export function OngletSchemas({ detail, chapitre, matiere }: { detail: ChapitreDetail; chapitre: ChapitreIndex; matiere: MatiereIndex }) {
  const { params, ouvrir, fermer } = useParametresFenetre();
  const fichier = `contenu/${chapitre.cle}/schemas.md`;
  const plein = entierDeParametre(params.get('schema'));
  const schemaPlein = plein === null ? undefined : detail.schemas[plein];
  return (
    <div className="onglet-schemas">
      {detail.schemas.map((s, i) => (
        <section key={s.ancre} id={s.ancre} className="bloc bloc-schema" aria-labelledby={`titre-${s.ancre}`}>
          <h2 id={`titre-${s.ancre}`} className="schema-titre">
            {s.titre}
          </h2>
          <Schema
            code={s.code}
            titre={s.titre}
            couleurs={matiere.couleurs}
            fichier={fichier}
            onAgrandir={() => ouvrir('schema', String(i))}
          />
          {s.legende && <p className="schema-legende">{s.legende}</p>}
        </section>
      ))}
      {schemaPlein && (
        <Suspense fallback={null}>
          <SchemaPleinEcran
            code={schemaPlein.code}
            titre={schemaPlein.titre}
            couleurs={matiere.couleurs}
            fichier={fichier}
            onFermer={() => fermer('schema')}
          />
        </Suspense>
      )}
    </div>
  );
}
