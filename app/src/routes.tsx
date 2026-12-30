import { createBrowserRouter, isRouteErrorResponse, Link, Navigate, useRouteError } from 'react-router';
import { Cadre } from './composants/Cadre';
import { EtatVide } from './composants/Elements';
import { Accueil } from './ecrans/Accueil';
import { AVerifier } from './ecrans/AVerifier';
import { Bac } from './ecrans/Bac';
import { BacFrancais } from './ecrans/BacFrancais';
import { BacMaths } from './ecrans/BacMaths';
import { Chapitre } from './ecrans/Chapitre';
import { EcranControle } from './ecrans/Controle';
import { Introuvable } from './ecrans/Introuvable';
import { Matiere } from './ecrans/Matiere';
import { Progres } from './ecrans/Progres';
import { Rechercher } from './ecrans/Rechercher';
import { Reglages } from './ecrans/Reglages';
import { EcranQuiz } from './ecrans/Quiz';
import { Reviser } from './ecrans/Reviser';
import { EcranSession } from './ecrans/Session';

function ErreurRoute() {
  const erreur = useRouteError();
  if (isRouteErrorResponse(erreur) && erreur.status === 404) return <Introuvable />;
  return (
    <div className="page">
      <EtatVide
        titre="Quelque chose s’est mal passé"
        action={
          <Link to="/" className="bouton bouton-principal" reloadDocument>
            Revenir à l’accueil
          </Link>
        }
      >
        <p>L’écran n’a pas pu s’afficher. Ta progression est enregistrée : recharge la page pour continuer.</p>
      </EtatVide>
    </div>
  );
}

export const routeur = createBrowserRouter([
  {
    element: <Cadre />,
    errorElement: <ErreurRoute />,
    children: [
      { path: '/', element: <Accueil /> },
      { path: '/m/:matiere', element: <Matiere /> },
      { path: '/m/:matiere/:chapitre', element: <Chapitre /> },
      { path: '/m/:matiere/:chapitre/:onglet', element: <Chapitre /> },
      { path: '/a-verifier', element: <AVerifier /> },
      { path: '/reviser', element: <Reviser /> },
      { path: '/session', element: <EcranSession /> },
      { path: '/quiz', element: <EcranQuiz /> },
      { path: '/controle', element: <EcranControle /> },
      { path: '/rechercher', element: <Rechercher /> },
      { path: '/progres', element: <Progres /> },
      { path: '/reglages', element: <Reglages /> },
      { path: '/bac', element: <Bac /> },
      { path: '/bac/francais', element: <BacFrancais /> },
      { path: '/bac/maths', element: <BacMaths /> },
      // Retour de la page de connexion de Cloudflare Access (composants/MiseAJour.tsx).
      { path: '/connexion', element: <Navigate to="/" replace /> },
      { path: '*', element: <Introuvable /> },
    ],
  },
], {
  // Sur GitHub Pages, l’appli vit dans un sous-dossier (voir vite.config.ts). La barre finale est gardée :
  // l’accueil est alors « /BAC-ET-COURS/ », dans la portée du service worker, et non « /BAC-ET-COURS ».
  basename: import.meta.env.BASE_URL,
});
