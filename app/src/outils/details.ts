// Détails de chapitres chargés à la demande (un fichier par chapitre), pour la session et le quiz.
import { useCallback, useEffect, useState } from 'react';
import { chargerChapitre } from '../contenu';
import type { ChapitreDetail } from '../partage/types';

/** Charge en parallèle les chapitres demandés ; `erreur` passe à vrai si l'un d'eux échoue (hors connexion). */
export function useDetails(cles: string[]) {
  const [details, setDetails] = useState<Record<string, ChapitreDetail>>({});
  const [erreur, setErreur] = useState(false);
  const [essai, setEssai] = useState(0);
  const cle = cles.join('|');
  useEffect(() => {
    let actif = true;
    for (const c of cle ? cle.split('|') : []) {
      chargerChapitre(c).then(
        (d) => {
          if (!actif) return;
          setDetails((x) => (x[c] ? x : { ...x, [c]: d }));
          // Feuille de style des formules, seulement si un chapitre en a.
          if (d.formules) void import('katex/dist/katex.min.css');
        },
        () => {
          if (actif) setErreur(true);
        },
      );
    }
    return () => {
      actif = false;
    };
  }, [cle, essai]);
  const reessayer = useCallback(() => {
    setErreur(false);
    setEssai((n) => n + 1);
  }, []);
  return { details, erreur, reessayer };
}
