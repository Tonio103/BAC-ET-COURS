import { Link } from 'react-router';
import { Hammer } from 'lucide-react';
import { EtatVide } from '../composants/Elements';
import { EnTete } from '../composants/EnTete';

/** Écran prévu mais pas encore construit : dit à quelle étape il arrive. */
export function EnConstruction({ titre, etape, description }: { titre: string; etape: number; description: string }) {
  return (
    <div>
      <EnTete titre={titre} parent="/" />
      <div className="page">
        <EtatVide
          Icone={Hammer}
          titre="Cet écran arrive bientôt"
          action={
            <Link to="/" className="bouton bouton-secondaire">
              Retour à l’accueil
            </Link>
          }
        >
          <p>
            {description} Il est prévu à l’étape {etape} du cahier des charges.
          </p>
        </EtatVide>
      </div>
    </div>
  );
}
