// En-tête collant des pages intérieures : bouton retour, titre, actions. Il se réduit au défilement.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { ArrowLeft } from 'lucide-react';
import { enTeteReduit } from '../outils/defilement';
import { useRetour } from '../outils/navigation';

/** Vrai quand l'en-tête `ref` doit être réduit (voir enTeteReduit : deux seuils, pour qu'il ne tremble pas). */
export function useDefilement(ref: RefObject<HTMLElement | null>): boolean {
  const [reduit, setReduit] = useState(false);
  useEffect(() => {
    let attente = 0;
    let etat = false;
    let hauteurOuvert = 0;
    const evaluer = () => {
      attente = 0;
      // Hauteur mesurée seulement quand l'en-tête est ouvert (pendant sa réduction, elle diminue).
      if (!etat && ref.current) hauteurOuvert = ref.current.offsetHeight;
      const suivant = enTeteReduit(etat, window.scrollY, hauteurOuvert);
      if (suivant !== etat) {
        etat = suivant;
        setReduit(suivant);
      }
    };
    const surDefilement = () => {
      if (!attente) attente = window.requestAnimationFrame(evaluer);
    };
    evaluer();
    window.addEventListener('scroll', surDefilement, { passive: true });
    return () => {
      window.removeEventListener('scroll', surDefilement);
      window.cancelAnimationFrame(attente);
    };
  }, [ref]);
  return reduit;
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
  /** Grande icône décorative en filigrane (bandeau des pages matière). */
  filigrane?: ReactNode;
}

export function EnTete({ titre, sousTitre, parent, actions, dessous, className = '', filigrane }: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduit = useDefilement(ref);
  // Hauteur de l'en-tête pour le défilement vers une partie (scroll-padding-top dans base.css) : la
  // partie arrive juste en dessous, qu'il soit ouvert ou réduit.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const racine = document.documentElement;
    const mesurer = () => racine.style.setProperty('--hauteur-en-tete', `${el.offsetHeight}px`);
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(el);
    return () => {
      observateur.disconnect();
      racine.style.removeProperty('--hauteur-en-tete');
    };
  }, []);
  return (
    <header ref={ref} className={`en-tete${reduit ? ' en-tete-reduit' : ''} ${className}`}>
      <div className="en-tete-ligne">
        {filigrane && (
          <span className="en-tete-filigrane" aria-hidden="true">
            {filigrane}
          </span>
        )}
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
