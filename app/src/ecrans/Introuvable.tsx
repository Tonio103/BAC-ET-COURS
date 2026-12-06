import { Link } from 'react-router';
import { MapPinOff } from 'lucide-react';
import { EtatVide } from '../composants/Elements';
import { EnTete } from '../composants/EnTete';

export function Introuvable({ quoi = 'Cette page' }: { quoi?: string }) {
  return (
    <div>
      <EnTete titre="Introuvable" parent="/" />
      <div className="page">
        <EtatVide
          Icone={MapPinOff}
          titre={`${quoi} n’existe pas ou plus.`}
          action={
            <Link to="/" className="bouton bouton-principal">
              Retour à l’accueil
            </Link>
          }
        >
          <p>Le lien est peut-être ancien, ou le contenu a été renommé ou supprimé.</p>
        </EtatVide>
      </div>
    </div>
  );
}
