import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { FournisseurAnnonces } from './composants/Annonce';
import { routeur } from './routes';
import './styles/variables.css';
import './styles/base.css';
import './styles/cadre.css';
import './styles/composants.css';
import './styles/ecrans.css';
import './styles/contenu.css';
import './styles/visionneuse.css';
import './styles/schemas.css';
import './styles/session.css';
import './styles/quiz.css';
import './styles/controle.css';
import './styles/recherche.css';
import './styles/progres.css';
import './styles/reglages.css';
import './styles/bac.css';
import './styles/impression.css';

createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <FournisseurAnnonces>
      <RouterProvider router={routeur} />
    </FournisseurAnnonces>
  </StrictMode>,
);
