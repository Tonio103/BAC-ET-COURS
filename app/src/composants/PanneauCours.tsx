// « Voir dans le cours » pendant une session ou un quiz : la partie du cours dans un panneau,
// sans quitter l'écran en cours.
import { useRef } from 'react';
import { Link } from 'react-router';
import { urlChapitre } from '../contenu';
import { useIndicesDefilement } from '../outils/defilement';
import { extraireSection } from '../outils/extrait-cours';
import type { ChapitreDetail, ChapitreIndex } from '../partage/types';
import { Feuille } from './Feuille';

export function PanneauCours({
  detail,
  chapitre,
  ancre,
  quitte,
  onFermer,
}: {
  detail: ChapitreDetail | undefined;
  chapitre: ChapitreIndex | undefined;
  /** Ancre de la partie du cours (champ `section` de la carte ou de la question). */
  ancre: string;
  /** Ce que le lien vers le cours entier fait quitter : « la session », « le quiz ». */
  quitte: string;
  onFermer: () => void;
}) {
  const section = detail?.cours ? extraireSection(detail.cours.html, ancre) : null;
  const zone = useRef<HTMLDivElement>(null);
  useIndicesDefilement(zone, section?.html);
  return (
    <Feuille titre={section?.titre || 'Dans le cours'} onFermer={onFermer}>
      {section ? (
        <div ref={zone} className="contenu-html extrait-cours" dangerouslySetInnerHTML={{ __html: section.html }} />
      ) : (
        <p className="discret">Cette partie du cours est introuvable.</p>
      )}
      {chapitre && (
        <p className="petit">
          <Link to={`${urlChapitre(chapitre, 'cours')}#${ancre}`}>Ouvrir le cours en entier</Link> (quitte {quitte})
        </p>
      )}
    </Feuille>
  );
}
