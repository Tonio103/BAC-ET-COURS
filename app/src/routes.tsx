import { createBrowserRouter, isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { Cadre } from './composants/Cadre';
import { EtatVide } from './composants/Elements';
import { Accueil } from './ecrans/Accueil';
import { AVerifier } from './ecrans/AVerifier';
import { Chapitre } from './ecrans/Chapitre';
import { EnConstruction } from './ecrans/EnConstruction';
import { Introuvable } from './ecrans/Introuvable';
import { Matiere } from './ecrans/Matiere';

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
      {
        path: '/reviser',
        element: (
          <EnConstruction titre="Réviser" etape={5} description="Les cartes du jour, la révision libre et le quiz mélangé." />
        ),
      },
      {
        path: '/session',
        element: <EnConstruction titre="Session de flashcards" etape={5} description="La session de flashcards en plein écran." />,
      },
      { path: '/quiz', element: <EnConstruction titre="Quiz" etape={6} description="Le quiz, question par question." /> },
      {
        path: '/rechercher',
        element: <EnConstruction titre="Rechercher" etape={7} description="La recherche dans les cours, les fiches et les cartes." />,
      },
      {
        path: '/progres',
        element: <EnConstruction titre="Progrès" etape={7} description="Les statistiques de révision." />,
      },
      {
        path: '/reglages',
        element: <EnConstruction titre="Réglages" etape={7} description="Le thème, la taille du texte, les dates et la sauvegarde." />,
      },
      { path: '*', element: <Introuvable /> },
    ],
  },
]);
