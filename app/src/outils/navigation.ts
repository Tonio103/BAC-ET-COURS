import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

/**
 * Bouton retour : revient à la page précédente de l'appli, comme le geste retour,
 * ou à la page « parente » si on est arrivé directement (lien, favori, rechargement).
 */
export function useRetour(parent: string): () => void {
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(() => {
    if (location.key !== 'default' && window.history.length > 1) navigate(-1);
    else navigate(parent, { replace: true });
  }, [location.key, navigate, parent]);
}

/** Page où revenir après une session ou un quiz lancés depuis l'espace Bac (« ?retour=/bac/maths »). */
export function retourDemande(params: URLSearchParams): string | null {
  const retour = params.get('retour');
  return retour && /^\/bac(?:\/(?:francais|maths))?$/.test(retour) ? retour : null;
}

/** Lit un paramètre entier positif de l'URL (index de photo, numéro de passage…). */
export function entierDeParametre(valeur: string | null): number | null {
  if (valeur === null || !/^\d+$/.test(valeur)) return null;
  return Number(valeur);
}

/**
 * Fenêtres par-dessus la page (visionneuse de photos, passage à vérifier…) ouvertes par un
 * paramètre d'URL : le geste retour du téléphone les ferme au lieu de quitter la page.
 */
export function useParametresFenetre() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const ouvrir = useCallback(
    (cle: string, valeur: string, autresARetirer: string[] = []) => {
      const p = new URLSearchParams(params);
      for (const a of autresARetirer) p.delete(a);
      p.set(cle, valeur);
      const dejaOuverte = (location.state as { fenetre?: boolean } | null)?.fenetre === true;
      // Une fenêtre qui en remplace une autre ne crée pas d'entrée d'historique de plus.
      setParams(p, { preventScrollReset: true, replace: dejaOuverte, state: { fenetre: true } });
    },
    [params, setParams, location.state],
  );
  const remplacer = useCallback(
    (cle: string, valeur: string) => {
      const p = new URLSearchParams(params);
      p.set(cle, valeur);
      setParams(p, { preventScrollReset: true, replace: true, state: location.state });
    },
    [params, setParams, location.state],
  );
  const fermer = useCallback(
    (...cles: string[]) => {
      if ((location.state as { fenetre?: boolean } | null)?.fenetre === true) {
        navigate(-1);
        return;
      }
      const p = new URLSearchParams(params);
      for (const c of cles) p.delete(c);
      setParams(p, { preventScrollReset: true, replace: true });
    },
    [location.state, navigate, params, setParams],
  );
  return { params, ouvrir, remplacer, fermer };
}
