// En-tête collant des pages intérieures : bouton retour, titre, actions. Il se réduit au défilement.
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useRetour } from '../outils/navigation';

export function useDefilement(seuil = 24): boolean {
  const [defile, setDefile] = useState(() => window.scrollY > seuil);
  useEffect(() => {
    let attente = 0;
    const surDefilement = () => {
      if (attente) return;
      attente = window.requestAnimationFrame(() => {
        attente = 0;
        setDefile(window.scrollY > seuil);
      });
    };
    window.addEventListener('scroll', surDefilement, { passive: true });
    return () => {
      window.removeEventListener('scroll', surDefilement);
      window.cancelAnimationFrame(attente);
    };
  }, [seuil]);
  return defile;
}

export function BoutonRetour({ parent, libelle = 'Retour' }: { parent: string; libelle?: string }) {
  const retour = useRetour(parent);
  return (
    <button type="button" className="bouton-icone" onClick={retour} aria-label={libelle}>
      <ArrowLeft size={24} aria-hidden="true" />
    </button>
  );
}

interface Props {
  titre: ReactNode;
  sousTitre?: ReactNode;
  /** Chemin où aller si l'on n'a pas d'historique (arrivée directe sur la page). */
  parent?: string;
  actions?: ReactNode;
  /** Contenu collé sous l'en-tête (rangée d'onglets). */
  dessous?: ReactNode;
  className?: string;
}

export function EnTete({ titre, sousTitre, parent, actions, dessous, className = '' }: Props) {
  const reduit = useDefilement();
  return (
    <header className={`en-tete${reduit ? ' en-tete-reduit' : ''} ${className}`}>
      <div className="en-tete-ligne">
        {parent !== undefined && <BoutonRetour parent={parent} />}
        <div className="en-tete-textes">
          <h1 className="en-tete-titre">{titre}</h1>
          {sousTitre && <p className="en-tete-sous-titre">{sousTitre}</p>}
        </div>
        {actions && <div className="en-tete-actions">{actions}</div>}
      </div>
      {dessous}
    </header>
  );
}
